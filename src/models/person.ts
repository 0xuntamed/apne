import { z } from 'zod'
import {
  daySchema,
  genderSchema,
  idSchema,
  timestampSchema,
} from './common'

/**
 * Birth information, stored in whichever precision you actually know.
 * The age engine (domain/age.ts) handles all three variants and "unknown".
 */
export const birthSchema = z.discriminatedUnion('kind', [
  /** Exact birthday. */
  z.object({ kind: z.literal('date'), date: daySchema }),
  /** Year of birth only ("born around 1992"). */
  z.object({ kind: z.literal('year'), year: z.number().int().min(1).max(3000) }),
  /** "Was about 2, as of this day." We anchor the age to a reference day. */
  z.object({
    kind: z.literal('approx'),
    approxAge: z.number().int().min(0).max(130),
    asOf: daySchema,
  }),
])
export type Birth = z.infer<typeof birthSchema>

export const personSchema = z.object({
  id: idSchema,
  firstName: z.string().min(1, 'A first name is the one thing we need'),
  lastName: z.string().optional(),
  nickname: z.string().optional(),
  /** How the name sounds, written out, e.g. "ZAH-ra". */
  pronunciation: z.string().optional(),
  /** Id of a recorded pronunciation clip (audio table). */
  audioId: idSchema.optional(),
  /** What YOU call them: "Bhai", "Aapa", "Khala", "Chacha". */
  addressAs: z.string().optional(),
  /** Optional, used only to pick relation words (son/daughter, aunt/uncle). */
  gender: genderSchema.optional(),
  birth: birthSchema.optional(),
  city: z.string().optional(),
  area: z.string().optional(),
  work: z.string().optional(),
  school: z.string().optional(),
  notes: z.string().optional(),
  /** A hook to remember the name by: "Zara, like the store". */
  memoryHook: z.string().optional(),
  photoIds: z.array(idSchema).default([]),
  /** The last calendar day you saw them in person. */
  lastMetAt: daySchema.optional(),
  /** Manual relation label that overrides the computed one. */
  relationOverride: z.string().optional(),
  /** They have died. Apne keeps them, but never quizzes or lists them for a visit. */
  passed: z.boolean().optional(),
  /** Exactly one person has this set to true: you. */
  isMe: z.boolean().default(false),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
})
export type Person = z.infer<typeof personSchema>

/** Shape for creating a person; ids/timestamps are filled in by the repo. */
export const personDraftSchema = personSchema
  .omit({ id: true, createdAt: true, updatedAt: true })
  .partial({ photoIds: true, isMe: true })
export type PersonDraft = z.infer<typeof personDraftSchema>
