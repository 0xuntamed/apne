/**
 * Client-side image compression. Photos never leave the device, so we shrink
 * them to a sensible size (max ~512px, WebP) before storing in IndexedDB.
 */

export interface CompressedImage {
  blob: Blob
  width: number
  height: number
}

export async function compressImage(
  file: Blob,
  maxEdge = 512,
  quality = 0.82,
): Promise<CompressedImage> {
  const bitmap = await createImageBitmap(file)
  try {
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height))
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D context unavailable')
    ctx.drawImage(bitmap, 0, 0, width, height)

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', quality),
    )
    if (!blob) throw new Error('Image encoding failed')
    return { blob, width, height }
  } finally {
    bitmap.close()
  }
}
