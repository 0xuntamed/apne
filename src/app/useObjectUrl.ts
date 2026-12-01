import { useEffect, useState } from 'react'
import { getAudio, getPhoto } from '@/db/repositories/media'

/** Load a stored blob and expose it as an object URL, revoked on cleanup. */
function useBlobUrl(
  loader: (id: string) => Promise<{ blob: Blob } | undefined>,
  id?: string,
): string | undefined {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!id) {
      setUrl(undefined)
      return
    }
    let cancelled = false
    let created: string | undefined
    loader(id).then((rec) => {
      if (!rec || cancelled) return
      created = URL.createObjectURL(rec.blob)
      setUrl(created)
    })
    return () => {
      cancelled = true
      if (created) URL.revokeObjectURL(created)
      setUrl(undefined)
    }
    // loader is a stable module function
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])
  return url
}

export function usePhotoUrl(photoId?: string): string | undefined {
  return useBlobUrl(getPhoto, photoId)
}

export function useAudioUrl(audioId?: string): string | undefined {
  return useBlobUrl(getAudio, audioId)
}
