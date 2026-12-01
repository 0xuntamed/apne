import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui'
import { getLock, isUnlocked, markUnlocked, verifyPin } from './lock'

/** Shows a PIN screen before the app when a lock is set. */
export function LockGate({ children }: { children: ReactNode }) {
  const lock = useLiveQuery(() => getLock(), [])
  const [unlocked, setUnlocked] = useState(isUnlocked())

  if (lock === undefined) return null // still reading
  if (!lock || unlocked) return <>{children}</>

  return (
    <LockScreen
      onUnlock={() => {
        markUnlocked()
        setUnlocked(true)
      }}
    />
  )
}

function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState(false)
  const [checking, setChecking] = useState(false)

  const submit = async () => {
    setChecking(true)
    const ok = await verifyPin(pin)
    setChecking(false)
    if (ok) onUnlock()
    else {
      setError(true)
      setPin('')
    }
  }

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col items-center justify-center px-6 text-center">
      <img src="/app-icon.svg" alt="" className="mb-5 h-16 w-16 rounded-3xl" />
      <h1 className="text-xl font-semibold">Apne is locked</h1>
      <p className="mt-1 text-sm text-muted">Enter your PIN to continue.</p>

      <input
        type="password"
        inputMode="numeric"
        autoFocus
        value={pin}
        onChange={(e) => {
          setPin(e.target.value)
          setError(false)
        }}
        onKeyDown={(e) => e.key === 'Enter' && submit()}
        className={`mt-6 w-48 rounded-xl border bg-surface px-4 py-3 text-center text-2xl tracking-[0.4em] outline-none ${
          error ? 'border-red-500' : 'border-line focus:border-brand'
        }`}
        placeholder="••••"
      />
      {error && <p className="mt-2 text-sm text-red-500">Wrong PIN, try again.</p>}

      <Button className="mt-6 w-48" onClick={submit} disabled={checking || !pin}>
        Unlock
      </Button>
    </div>
  )
}
