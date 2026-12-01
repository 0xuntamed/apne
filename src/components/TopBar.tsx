import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'

export function TopBar({
  title,
  back,
  right,
}: {
  title?: ReactNode
  /** true -> history back; a string -> navigate to that path. */
  back?: boolean | string
  right?: ReactNode
}) {
  const navigate = useNavigate()
  return (
    <header className="sticky top-0 z-10 -mx-4 mb-2 flex items-center gap-2 border-b border-line/60 bg-paper/80 px-4 pb-3 pt-[calc(var(--safe-top)+0.75rem)] backdrop-blur">
      {back && (
        <button
          aria-label="Back"
          onClick={() => (typeof back === 'string' ? navigate(back) : navigate(-1))}
          className="-ml-2 flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-surface-muted"
        >
          <ChevronLeft size={22} />
        </button>
      )}
      <h1 className="flex-1 truncate text-lg font-semibold">{title}</h1>
      {right}
    </header>
  )
}
