import { useCallback, useState } from 'react'
import { formatError } from '@/lib/error'

/** Manage busy/error state around an async form submission or action. */
export function useSubmit() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  const clearError = useCallback(() => setError(undefined), [])

  const run = useCallback(async (fn: () => Promise<void>) => {
    setBusy(true)
    setError(undefined)
    try {
      await fn()
    } catch (e) {
      setError(formatError(e))
    } finally {
      setBusy(false)
    }
  }, [])

  return { busy, error, clearError, run }
}
