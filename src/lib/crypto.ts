/**
 * WebCrypto helpers for the encrypted backup and the app lock.
 *
 * Backups use AES-GCM with a key derived from the passphrase via PBKDF2. The
 * encrypted file is a small envelope: magic "APN1" + 16-byte salt + 12-byte IV
 * + ciphertext. Everything stays on-device; nothing is sent anywhere.
 */

const MAGIC = new Uint8Array([0x41, 0x50, 0x4e, 0x31]) // "APN1"
const ITERATIONS = 200_000

export function randomBytes(n: number): Uint8Array {
  const b = new Uint8Array(n)
  crypto.getRandomValues(b)
  return b
}

export function toHex(bytes: Uint8Array): string {
  return [...bytes].map((x) => x.toString(16).padStart(2, '0')).join('')
}

export function fromHex(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2)
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  }
  return out
}

/**
 * Coerce a Uint8Array to an ArrayBuffer-backed view so it satisfies the
 * `BufferSource`/`BlobPart` types (which exclude SharedArrayBuffer-backed
 * views). Copies only when the backing buffer isn't a plain ArrayBuffer.
 */
export function asBufferSource(u: Uint8Array): Uint8Array<ArrayBuffer> {
  if (u.buffer instanceof ArrayBuffer) return u as Uint8Array<ArrayBuffer>
  const copy = new Uint8Array(u.byteLength)
  copy.set(u)
  return copy
}

async function deriveAesKey(
  passphrase: string,
  salt: Uint8Array,
): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey(
    'raw',
    asBufferSource(new TextEncoder().encode(passphrase)),
    'PBKDF2',
    false,
    ['deriveKey'],
  )
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: asBufferSource(salt), iterations: ITERATIONS, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export function isEncrypted(data: Uint8Array): boolean {
  return data.length > MAGIC.length && MAGIC.every((byte, i) => data[i] === byte)
}

export async function encryptBytes(
  data: Uint8Array,
  passphrase: string,
): Promise<Uint8Array> {
  const salt = randomBytes(16)
  const iv = randomBytes(12)
  const key = await deriveAesKey(passphrase, salt)
  const ct = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: asBufferSource(iv) },
      key,
      asBufferSource(data),
    ),
  )
  const out = new Uint8Array(MAGIC.length + salt.length + iv.length + ct.length)
  out.set(MAGIC, 0)
  out.set(salt, 4)
  out.set(iv, 20)
  out.set(ct, 32)
  return out
}

export async function decryptBytes(
  envelope: Uint8Array,
  passphrase: string,
): Promise<Uint8Array> {
  if (!isEncrypted(envelope)) {
    throw new Error('This is not an encrypted Apne backup')
  }
  const salt = envelope.slice(4, 20)
  const iv = envelope.slice(20, 32)
  const ct = envelope.slice(32)
  const key = await deriveAesKey(passphrase, salt)
  try {
    return new Uint8Array(
      await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: asBufferSource(iv) },
        key,
        asBufferSource(ct),
      ),
    )
  } catch {
    throw new Error('Wrong passphrase, or the file is corrupt')
  }
}

/** PBKDF2 hash of a PIN for the app lock. NB: a screen lock, not encryption. */
export async function hashPin(pin: string, salt: Uint8Array): Promise<string> {
  const base = await crypto.subtle.importKey(
    'raw',
    asBufferSource(new TextEncoder().encode(pin)),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: asBufferSource(salt), iterations: ITERATIONS, hash: 'SHA-256' },
    base,
    256,
  )
  return toHex(new Uint8Array(bits))
}
