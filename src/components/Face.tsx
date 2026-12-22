import { usePhotoUrl } from '@/app/useObjectUrl'
import type { Person } from '@/models'

const SIZES = { sm: 'size-10', md: 'size-14', lg: 'size-40' } as const

/** Someone's photo, or nothing at all. No initials standing in for a face. */
export function Face({
  person,
  size = 'md',
  alt = '',
  className = '',
}: {
  person: Pick<Person, 'photoIds'>
  size?: keyof typeof SIZES
  alt?: string
  className?: string
}) {
  const url = usePhotoUrl(person.photoIds[0])
  if (!person.photoIds.length) return null
  return (
    <span className={`block shrink-0 overflow-hidden rounded-full bg-line ${SIZES[size]} ${className}`}>
      {url && <img src={url} alt={alt} className="h-full w-full object-cover" />}
    </span>
  )
}
