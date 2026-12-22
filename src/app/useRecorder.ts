import { useEffect, useRef, useState } from 'react'

export interface Recording {
  blob: Blob
  mime: string
  durationMs: number
}

/**
 * Minimal voice recorder for pronunciation clips. Best-effort: browsers differ
 * on supported mime types, and permission may be denied — callers should treat
 * the text pronunciation as the reliable path.
 */
export function useRecorder() {
  const [recording, setRecording] = useState(false)
  const [result, setResult] = useState<Recording>()
  const [error, setError] = useState<string>()
  const recRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const mountedRef = useRef(true)
  const chunks = useRef<Blob[]>([])
  const startedAt = useRef(0)

  const stopTracks = (stream: MediaStream | null) => {
    stream?.getTracks().forEach((t) => t.stop())
  }

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      const mr = recRef.current
      if (mr) {
        mr.onstop = null
        mr.ondataavailable = null
        if (mr.state !== 'inactive') {
          try {
            mr.stop()
          } catch {
            /* ignore */
          }
        }
        recRef.current = null
      }
      stopTracks(streamRef.current)
      streamRef.current = null
    }
  }, [])

  const start = async () => {
    setError(undefined)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!mountedRef.current) {
        stopTracks(stream)
        return
      }
      stopTracks(streamRef.current)
      streamRef.current = stream
      const mr = new MediaRecorder(stream)
      chunks.current = []
      mr.ondataavailable = (e) => e.data.size && chunks.current.push(e.data)
      mr.onstop = () => {
        stopTracks(stream)
        if (streamRef.current === stream) streamRef.current = null
        if (recRef.current === mr) recRef.current = null
        if (!mountedRef.current) return
        const mime = mr.mimeType || 'audio/webm'
        const blob = new Blob(chunks.current, { type: mime })
        setResult({ blob, mime, durationMs: Date.now() - startedAt.current })
      }
      startedAt.current = Date.now()
      mr.start()
      recRef.current = mr
      setRecording(true)
    } catch {
      if (mountedRef.current) setError('Microphone unavailable')
    }
  }

  const stop = () => {
    if (recRef.current && recRef.current.state !== 'inactive') {
      recRef.current.stop()
    }
    setRecording(false)
  }

  const reset = () => setResult(undefined)

  return { recording, result, error, start, stop, reset }
}
