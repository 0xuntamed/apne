import { ZodError } from 'zod'

/** Format validation and runtime errors into a single user-facing message. */
export function formatError(err: unknown): string {
  if (err instanceof ZodError) {
    return err.issues.map((i) => i.message).join(', ') || 'Please check your input.'
  }
  return err instanceof Error ? err.message : 'Something went wrong.'
}
