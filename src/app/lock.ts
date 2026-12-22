import { getMeta, setMeta } from '@/db/meta'
import { fromHex, hashPin, randomBytes, toHex } from '@/lib/crypto'

/**
 * Optional app lock. This is a screen lock — it hashes a PIN and gates the UI.
 * It is NOT encryption at rest: someone with the unlocked device and dev tools
 * could still read IndexedDB. The Settings screen says so plainly.
 */
const LOCK_KEY = 'lock'
const UNLOCK_FLAG = 'apne-unlocked'

export interface LockConfig {
  salt: string
  hash: string
}

/** Resolves to the config, or `null` when no lock is set (never `undefined`,
 * so callers can tell "no lock" apart from "still loading"). */
export async function getLock(): Promise<LockConfig | null> {
  return (await getMeta<LockConfig | null>(LOCK_KEY)) ?? null
}

export async function setLockPin(pin: string): Promise<void> {
  const salt = randomBytes(16)
  const hash = await hashPin(pin, salt)
  await setMeta(LOCK_KEY, { salt: toHex(salt), hash })
  markUnlocked()
}

export async function removeLock(): Promise<void> {
  await setMeta(LOCK_KEY, null)
}

export async function verifyPin(pin: string): Promise<boolean> {
  const cfg = await getLock()
  if (!cfg) return true
  const hash = await hashPin(pin, fromHex(cfg.salt))
  return hash === cfg.hash
}

const listeners = new Set<() => void>()

/** Subscribe to unlock/lock state transitions in this tab. */
export function subscribeUnlock(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function notify(): void {
  for (const fn of listeners) fn()
}

export function isUnlocked(): boolean {
  try {
    return sessionStorage.getItem(UNLOCK_FLAG) === '1'
  } catch {
    return true
  }
}

export function markUnlocked(): void {
  try {
    sessionStorage.setItem(UNLOCK_FLAG, '1')
  } catch {
    /* ignore */
  }
  notify()
}

export function forgetUnlock(): void {
  try {
    sessionStorage.removeItem(UNLOCK_FLAG)
  } catch {
    /* ignore */
  }
  notify()
}
