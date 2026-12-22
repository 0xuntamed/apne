import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import type { Part } from '@/domain/wording'
import { Page } from './Page'

/** The one main action on a screen. */
export function Solid({ className = '', type = 'button', ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type={type} className={`solid ${className}`} {...rest} />
}

/** Everything else you can press. */
export function Quiet({ className = '', type = 'button', ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type={type} className={`quiet ${className}`} {...rest} />
}

export function QuietLink({ className = '', ...rest }: LinkProps) {
  return <Link className={`quiet ${className}`} {...rest} />
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[15px] text-soft">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[15px] text-soft">{hint}</span>}
    </label>
  )
}

export const TextInput = (props: InputHTMLAttributes<HTMLInputElement>) => (
  <input autoComplete="off" className="field" {...props} />
)
export const TextArea = (props: TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea className="field min-h-20 resize-y" {...props} />
)
export const Select = (props: SelectHTMLAttributes<HTMLSelectElement>) => (
  <select className="field" {...props} />
)

export function SubHeading({ children }: { children: ReactNode }) {
  return <h2 className="mb-1 mt-9 text-[17px] font-normal text-soft">{children}</h2>
}

export function Problem({ children }: { children?: ReactNode }) {
  if (!children) return null
  return (
    <p role="alert" className="mt-4 text-danger">
      {children}
    </p>
  )
}

/** A sentence whose people you can tap. */
export function Sentence({ parts }: { parts: Part[] }) {
  return (
    <>
      {parts.map((p, i) =>
        typeof p === 'string' ? (
          p
        ) : (
          <Link key={i} to={`/p/${p.id}`} className="inline-name">
            {p.name}
          </Link>
        ),
      )}
    </>
  )
}

/** Shared shell for the forms. */
export function FormPage({
  title,
  onSave,
  busy,
  loading,
  notFound,
  error,
  foot,
  children,
}: {
  title: string
  onSave: () => void
  busy?: boolean
  loading?: boolean
  notFound?: boolean
  error?: string
  foot?: ReactNode
  children: ReactNode
}) {
  if (loading) return <Page back />
  if (notFound) return <Page back title="That’s no longer here." />
  return (
    <Page back title={title} foot={foot}>
      <form
        className="mt-6 space-y-6"
        onSubmit={(e) => {
          e.preventDefault()
          onSave()
        }}
      >
        {children}
        <Problem>{error}</Problem>
        <Solid type="submit" disabled={busy}>
          Save
        </Solid>
      </form>
    </Page>
  )
}
