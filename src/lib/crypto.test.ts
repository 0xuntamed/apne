import { describe, expect, it } from 'vitest'
import {
  decryptBytes,
  encryptBytes,
  hashPin,
  isEncrypted,
  randomBytes,
} from './crypto'

const bytes = (s: string) => new TextEncoder().encode(s)
const str = (b: Uint8Array) => new TextDecoder().decode(b)

describe('encrypt / decrypt', () => {
  it('round-trips data with the right passphrase', async () => {
    const data = bytes('the whole family, remembered')
    const enc = await encryptBytes(data, 'correct horse')
    expect(isEncrypted(enc)).toBe(true)
    const dec = await decryptBytes(enc, 'correct horse')
    expect(str(dec)).toBe('the whole family, remembered')
  })

  it('fails with the wrong passphrase', async () => {
    const enc = await encryptBytes(bytes('secret'), 'right')
    await expect(decryptBytes(enc, 'wrong')).rejects.toThrow(/passphrase/i)
  })

  it('rejects non-encrypted data', async () => {
    await expect(decryptBytes(bytes('plain zip'), 'x')).rejects.toThrow(
      /not an encrypted/i,
    )
  })

  it('uses a fresh salt/iv each time', async () => {
    const a = await encryptBytes(bytes('same'), 'pw')
    const b = await encryptBytes(bytes('same'), 'pw')
    expect(toHexLocal(a)).not.toBe(toHexLocal(b))
  })
})

describe('hashPin', () => {
  it('is deterministic for the same pin + salt, and salted', async () => {
    const salt = randomBytes(16)
    const h1 = await hashPin('1234', salt)
    const h2 = await hashPin('1234', salt)
    const h3 = await hashPin('1234', randomBytes(16))
    expect(h1).toBe(h2)
    expect(h1).not.toBe(h3)
  })
})

function toHexLocal(b: Uint8Array): string {
  return [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
}
