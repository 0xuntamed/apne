import { usePhotoUrl } from '@/app/useObjectUrl'
import type { Person } from '@/models'

const SIZES = {
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-16 w-16 text-lg',
  xl: 'h-28 w-28 text-3xl',
} as const

export function Avatar({
  person,
  size = 'md',
  photoId,
}: {
  person?: Pick<Person, 'firstName' | 'lastName' | 'photoIds'>
  size?: keyof typeof SIZES
  photoId?: string
}) {
  const id = photoId ?? person?.photoIds?.[0]
  const url = usePhotoUrl(id)
  const initials =
    (person?.firstName?.[0] ?? '') + (person?.lastName?.[0] ?? '')

  return (
    <div
      className={`flex ${SIZES[size]} shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand/15 font-semibold text-brand`}
    >
      {url ? (
        <img src={url} alt="" className="h-full w-full object-cover" />
      ) : (
        <span>{initials || '·'}</span>
      )}
    </div>
  )
}
