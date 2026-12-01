import { compressImage } from '@/lib/image'
import { newId, now, type Audio, type Photo } from '@/models'
import { db, type ApneDB } from '../db'

// --- Photos -----------------------------------------------------------------

/** Compress a picked file and store it; returns the new photo id. */
export async function createPhoto(
  file: Blob,
  database: ApneDB = db,
): Promise<string> {
  const { blob, width, height } = await compressImage(file)
  const photo: Photo = { id: newId(), blob, width, height, createdAt: now() }
  await database.photos.add(photo)
  return photo.id
}

export function getPhoto(
  id: string,
  database: ApneDB = db,
): Promise<Photo | undefined> {
  return database.photos.get(id)
}

/** Attach a photo to a person (first photo becomes the primary one). */
export async function attachPhoto(
  personId: string,
  file: Blob,
  database: ApneDB = db,
): Promise<string> {
  const photoId = await createPhoto(file, database)
  const person = await database.people.get(personId)
  if (person) {
    await database.people.update(personId, {
      photoIds: [...person.photoIds, photoId],
      updatedAt: now(),
    })
  }
  return photoId
}

export async function removePhoto(
  personId: string,
  photoId: string,
  database: ApneDB = db,
): Promise<void> {
  const person = await database.people.get(personId)
  if (person) {
    await database.people.update(personId, {
      photoIds: person.photoIds.filter((p) => p !== photoId),
      updatedAt: now(),
    })
  }
  await database.photos.delete(photoId)
}

// --- Audio ------------------------------------------------------------------

export async function setPersonAudio(
  personId: string,
  blob: Blob,
  mime: string,
  durationMs: number | undefined,
  database: ApneDB = db,
): Promise<string> {
  const audio: Audio = { id: newId(), blob, mime, durationMs, createdAt: now() }
  const person = await database.people.get(personId)
  await database.transaction('rw', [database.audio, database.people], async () => {
    if (person?.audioId) await database.audio.delete(person.audioId)
    await database.audio.add(audio)
    if (person)
      await database.people.update(personId, {
        audioId: audio.id,
        updatedAt: now(),
      })
  })
  return audio.id
}

export function getAudio(
  id: string,
  database: ApneDB = db,
): Promise<Audio | undefined> {
  return database.audio.get(id)
}
