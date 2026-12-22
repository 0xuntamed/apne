import { useLayoutEffect, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { syncThemeColor } from '@/app/theme'

export type Ground = 'day' | 'eve' | 'room' | 'home'

/** Every screen: one column on one flat colour, with quiet links at the foot. */
export function Page({
  ground = 'day',
  title,
  back,
  corner,
  foot,
  children,
}: {
  ground?: Ground
  title?: ReactNode
  /** true goes back in history; a path is where to go when there is none. */
  back?: boolean | string
  corner?: ReactNode
  foot?: ReactNode
  children?: ReactNode
}) {
  const navigate = useNavigate()
  const { key, pathname } = useLocation()

  useLayoutEffect(() => {
    document.documentElement.dataset.m = ground
    syncThemeColor()
  }, [ground])

  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  const goBack = () => {
    // Opened directly from a link or a refresh: there is no page to go back to.
    if (key === 'default') navigate(typeof back === 'string' ? back : '/', { replace: true })
    else navigate(-1)
  }

  return (
    <main className="mx-auto flex min-h-full w-full max-w-md flex-col px-6 pb-[calc(var(--safe-bottom)+1.25rem)] pt-[calc(var(--safe-top)+1.25rem)]">
      {(back || corner) && (
        <div className="-mt-2 mb-2 flex min-h-11 items-center justify-between gap-4">
          {back ? (
            <button type="button" onClick={goBack} className="quiet">
              Back
            </button>
          ) : (
            <span />
          )}
          {corner}
        </div>
      )}
      {title && <h1 className="text-[2rem] leading-[1.1]">{title}</h1>}
      {children}
      {foot && (
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 pt-8">{foot}</div>
      )}
    </main>
  )
}
