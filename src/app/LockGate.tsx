import { useLiveQuery } from 'dexie-react-hooks'
import { useState, useSyncExternalStore, type ReactNode } from 'react'
import { Page } from '@/components/Page'
import { Problem, Solid } from '@/components/ui'
import {
  getLock,
  isUnlocked,
  markUnlocked,
  subscribeUnlock,
  verifyPin,
} from './lock'

/** Shows a PIN screen before the app when a lock is set. */
export function LockGate({ children }: { children: ReactNode }) {
  const lock = useLiveQuery(() => getLock(), [])
  const unlocked = useSyncExternalStore(subscribeUnlock, isUnlocked)

  if (lock === undefined) return null // still reading
  if (!lock || unlocked) return <>{children}</>

  return <LockScreen onUnlock={markUnlocked} />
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
    <Page>
      <form
        className="my-auto py-8"
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <h1 className="text-[2rem] leading-[1.1]">Apne</h1>
        <label className="mt-6 block">
          <span className="text-[15px] text-soft">Your PIN</span>
          <input
            type="password"
            inputMode="numeric"
            autoFocus
            autoComplete="current-password"
            value={pin}
            onChange={(e) => {
              setPin(e.target.value)
              setError(false)
            }}
            className="field text-[1.6rem]"
          />
        </label>
        <Problem>{error && 'That isn’t the PIN. Try again.'}</Problem>
        <Solid type="submit" className="mt-7" disabled={checking || !pin}>
          Open
        </Solid>
      </form>
    </Page>
  )
}
