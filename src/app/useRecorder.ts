import { useRef, useState } from 'react'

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
  const chunks = useRef<Blob[]>([])
  const startedAt = useRef(0)

  const start = async () => {
    setError(undefined)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mr = new MediaRecorder(stream)
      chunks.current = []
      mr.ondataavailable = (e) => e.data.size && chunks.current.push(e.data)
      mr.onstop = () => {
        const mime = mr.mimeType || 'audio/webm'
        const blob = new Blob(chunks.current, { type: mime })
        setResult({ blob, mime, durationMs: Date.now() - startedAt.current })
        stream.getTracks().forEach((t) => t.stop())
      }
      startedAt.current = Date.now()
      mr.start()
      recRef.current = mr
      setRecording(true)
    } catch {
      setError('Microphone unavailable')
    }
  }

  const stop = () => {
    recRef.current?.stop()
    setRecording(false)
  }

  const reset = () => setResult(undefined)

  return { recording, result, error, start, stop, reset }
}
