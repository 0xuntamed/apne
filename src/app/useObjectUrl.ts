import { useEffect, useState } from 'react'
import { getAudio, getPhoto } from '@/db/repositories/media'

/**
 * Resolve an object URL for either a stored media record (`photo` / `audio`)
 * or a local `Blob`/`File`, revoking it cleanly on change or unmount.
 */
function useStoredBlobUrl(
  kind: 'photo' | 'audio',
  id?: string,
): string | undefined {
  const [entry, setEntry] = useState<{ key: string; url: string }>()
  const key = id ? `${kind}:${id}` : undefined

  useEffect(() => {
    if (!id || !key) return
    let cancelled = false
    let created: string | undefined
    const load = kind === 'photo' ? getPhoto : getAudio
    load(id)
      .then((rec) => {
        if (!rec || cancelled) return
        created = URL.createObjectURL(rec.blob)
        setEntry({ key, url: created })
      })
      .catch(() => {
        /* ignore missing/unreadable blob */
      })
    return () => {
      cancelled = true
      if (created) URL.revokeObjectURL(created)
    }
  }, [kind, id, key])

  return key && entry?.key === key ? entry.url : undefined
}

export function usePhotoUrl(photoId?: string): string | undefined {
  return useStoredBlobUrl('photo', photoId)
}

export function useAudioUrl(audioId?: string): string | undefined {
  return useStoredBlobUrl('audio', audioId)
}

export function useBlobPreview(blob: Blob | null | undefined): string | undefined {
  const [entry, setEntry] = useState<{ blob: Blob; url: string }>()

  useEffect(() => {
    if (!blob) return
    let cancelled = false
    let created: string | undefined
    Promise.resolve().then(() => {
      if (cancelled) return
      created = URL.createObjectURL(blob)
      setEntry({ blob, url: created })
    })
    return () => {
      cancelled = true
      if (created) URL.revokeObjectURL(created)
    }
  }, [blob])

  return blob && entry?.blob === blob ? entry.url : undefined
}
