import { db, clearDatabase, type ApneDB } from './db'
import { META } from './meta'
import { addDays } from '@/lib/date'
import { canonicalize } from './repositories/relationships'
import {
  newId,
  now,
  personSchema,
  relationshipSchema,
  householdSchema,
  circleSchema,
  lifeEventSchema,
  today,
  visitSchema,
  type Birth,
  type Gender,
  type Person,
  type Relationship,
  type RelationshipDraft,
} from '@/models'

/**
 * A realistic three-generation demo family plus two friend circles, so the app
 * has something warm to show on first open. Names and kinship vocabulary lean
 * South-Asian to match the "Bhai / Khala / Chacha" examples in the brief.
 *
 * The data is authored by stable string keys; real UUIDs are assigned once per
 * seed run and shared across people, edges, households and circles.
 */

const ids: Record<string, string> = {}
/** Stable id for an author key within a single seed run. */
function id(key: string): string {
  return (ids[key] ??= newId())
}

interface PersonSpec {
  key: string
  firstName: string
  lastName?: string
  gender?: Gender
  addressAs?: string
  birth?: Birth
  city?: string
  area?: string
  work?: string
  school?: string
  pronunciation?: string
  memoryHook?: string
  notes?: string
  nickname?: string
  lastMetAt?: string
}

const byDate = (date: string): Birth => ({ kind: 'date', date })
const byYear = (year: number): Birth => ({ kind: 'year', year })
const byApprox = (approxAge: number, asOf: string): Birth => ({
  kind: 'approx',
  approxAge,
  asOf,
})

// The last big family trip. Used for lastMetAt + "what changed since".
const LAST_TRIP = '2024-12-20'

const PEOPLE: PersonSpec[] = [
  // --- You ------------------------------------------------------------------
  {
    key: 'me',
    firstName: 'You',
    birth: byDate('1994-03-18'),
    city: 'London',
  },

  // --- Generation 1: grandparents ------------------------------------------
  {
    key: 'rashid',
    firstName: 'Rashid',
    lastName: 'Khan',
    gender: 'male',
    addressAs: 'Dada',
    birth: byYear(1946),
    city: 'Lahore',
    lastMetAt: LAST_TRIP,
    notes: 'Paternal grandfather. Loves his garden and old ghazals.',
  },
  {
    key: 'amina',
    firstName: 'Amina',
    lastName: 'Khan',
    gender: 'female',
    addressAs: 'Dadi',
    birth: byYear(1950),
    city: 'Lahore',
    lastMetAt: LAST_TRIP,
  },
  {
    key: 'karim',
    firstName: 'Karim',
    lastName: 'Butt',
    gender: 'male',
    addressAs: 'Nana',
    birth: byYear(1948),
    city: 'Multan',
    lastMetAt: LAST_TRIP,
  },
  {
    key: 'fatima',
    firstName: 'Fatima',
    lastName: 'Butt',
    gender: 'female',
    addressAs: 'Nani',
    birth: byApprox(74, '2026-01-01'),
    city: 'Multan',
    lastMetAt: LAST_TRIP,
  },

  // --- Generation 2: parents, aunts, uncles --------------------------------
  {
    key: 'tariq',
    firstName: 'Tariq',
    lastName: 'Khan',
    gender: 'male',
    addressAs: 'Abba',
    birth: byDate('1970-06-12'),
    city: 'Lahore',
    work: 'Retired civil engineer',
    lastMetAt: LAST_TRIP,
  },
  {
    key: 'rukhsana',
    firstName: 'Rukhsana',
    lastName: 'Khan',
    gender: 'female',
    addressAs: 'Ammi',
    birth: byDate('1973-09-05'),
    city: 'Lahore',
    lastMetAt: LAST_TRIP,
  },
  {
    key: 'saleem',
    firstName: 'Saleem',
    lastName: 'Khan',
    gender: 'male',
    addressAs: 'Chacha',
    birth: byYear(1975),
    city: 'Lahore',
    work: 'Runs a textile shop',
    lastMetAt: LAST_TRIP,
  },
  {
    key: 'nadia',
    firstName: 'Nadia',
    lastName: 'Khan',
    gender: 'female',
    addressAs: 'Chachi',
    birth: byYear(1977),
    city: 'Lahore',
    lastMetAt: LAST_TRIP,
  },
  {
    key: 'yasmin',
    firstName: 'Yasmin',
    lastName: 'Sheikh',
    gender: 'female',
    addressAs: 'Phupho',
    birth: byYear(1972),
    city: 'Lahore',
    lastMetAt: LAST_TRIP,
  },
  {
    key: 'imtiaz',
    firstName: 'Imtiaz',
    lastName: 'Sheikh',
    gender: 'male',
    addressAs: 'Phupha',
    birth: byYear(1969),
    city: 'Lahore',
    lastMetAt: LAST_TRIP,
  },
  {
    key: 'shaheen',
    firstName: 'Shaheen',
    lastName: 'Ahmed',
    gender: 'female',
    addressAs: 'Khala',
    birth: byYear(1976),
    city: 'Islamabad',
    lastMetAt: LAST_TRIP,
  },
  {
    key: 'javed',
    firstName: 'Javed',
    lastName: 'Ahmed',
    gender: 'male',
    addressAs: 'Khalu',
    birth: byYear(1974),
    city: 'Islamabad',
    lastMetAt: LAST_TRIP,
  },
  {
    key: 'faisal',
    firstName: 'Faisal',
    lastName: 'Butt',
    gender: 'male',
    addressAs: 'Mamu',
    birth: byYear(1979),
    city: 'Dubai',
    work: 'Accountant',
    notes: 'Moved to Dubai for work in 2021.',
  },
  {
    key: 'rabia',
    firstName: 'Rabia',
    lastName: 'Butt',
    gender: 'female',
    addressAs: 'Mami',
    birth: byYear(1981),
    city: 'Dubai',
  },

  // --- Generation 3: you, siblings, cousins, their partners ----------------
  {
    key: 'bilal',
    firstName: 'Bilal',
    lastName: 'Khan',
    gender: 'male',
    addressAs: 'Bhai',
    nickname: 'Billu',
    birth: byDate('1991-11-02'),
    city: 'Lahore',
    work: 'Architect',
    lastMetAt: LAST_TRIP,
  },
  {
    key: 'ayesha',
    firstName: 'Ayesha',
    lastName: 'Malik',
    gender: 'female',
    addressAs: 'Aapa',
    birth: byDate('1989-07-21'),
    city: 'Lahore',
    lastMetAt: LAST_TRIP,
  },
  {
    key: 'imran',
    firstName: 'Imran',
    lastName: 'Khan',
    gender: 'male',
    birth: byDate('1992-01-30'),
    city: 'Karachi',
    work: 'Software engineer',
    notes: 'Moved to Karachi in 2023.',
    lastMetAt: LAST_TRIP,
  },
  {
    key: 'zara',
    firstName: 'Zara',
    lastName: 'Khan',
    gender: 'female',
    birth: byYear(1996),
    city: 'Lahore',
    school: 'Doing her Masters',
    memoryHook: 'Zara, like the store.',
    lastMetAt: LAST_TRIP,
  },
  {
    key: 'hamza',
    firstName: 'Hamza',
    lastName: 'Sheikh',
    gender: 'male',
    birth: byYear(1998),
    city: 'Lahore',
    lastMetAt: LAST_TRIP,
  },
  {
    key: 'sana',
    firstName: 'Sana',
    lastName: 'Rauf',
    gender: 'female',
    birth: byDate('1995-10-12'),
    city: 'Islamabad',
    pronunciation: 'SAH-na',
    lastMetAt: LAST_TRIP,
  },
  {
    key: 'omar',
    firstName: 'Omar',
    lastName: 'Ahmed',
    gender: 'male',
    birth: byYear(1999),
    city: 'Islamabad',
    school: 'University of Engineering',
    lastMetAt: LAST_TRIP,
  },
  {
    key: 'hina',
    firstName: 'Hina',
    lastName: 'Butt',
    gender: 'female',
    birth: byYear(2000),
    city: 'Dubai',
  },
  {
    key: 'mariam',
    firstName: 'Mariam',
    lastName: 'Khan',
    gender: 'female',
    birth: byYear(1994),
    city: 'Karachi',
    lastMetAt: LAST_TRIP,
  },
  {
    key: 'sadia',
    firstName: 'Sadia',
    lastName: 'Khan',
    gender: 'female',
    birth: byYear(1993),
    city: 'Lahore',
    lastMetAt: LAST_TRIP,
  },
  {
    key: 'yusuf',
    firstName: 'Yusuf',
    lastName: 'Rauf',
    gender: 'male',
    birth: byYear(1992),
    city: 'Islamabad',
    lastMetAt: LAST_TRIP,
  },
  {
    key: 'danish',
    firstName: 'Danish',
    lastName: 'Malik',
    gender: 'male',
    birth: byYear(1987),
    city: 'Lahore',
    lastMetAt: LAST_TRIP,
  },

  // --- Generation 4: the little ones ---------------------------------------
  {
    key: 'zoya',
    firstName: 'Zoya',
    lastName: 'Khan',
    gender: 'female',
    birth: byDate('2022-04-10'),
    city: 'Karachi',
    memoryHook: 'Imran & Mariam’s first.',
    lastMetAt: LAST_TRIP,
  },
  {
    key: 'ibrahim',
    firstName: 'Ibrahim',
    lastName: 'Khan',
    gender: 'male',
    birth: byDate('2024-08-01'),
    city: 'Karachi',
    notes: 'Born after your last trip — you haven’t met him yet.',
  },
  {
    key: 'rayan',
    firstName: 'Rayan',
    lastName: 'Rauf',
    gender: 'male',
    birth: byDate('2026-10-05'),
    city: 'Islamabad',
    memoryHook: 'The newest — Sana’s baby boy, born Oct 2026.',
  },
  {
    key: 'alia',
    firstName: 'Alia',
    lastName: 'Rauf',
    gender: 'female',
    birth: byDate('2021-05-20'),
    city: 'Islamabad',
    lastMetAt: LAST_TRIP,
  },
  {
    key: 'musa',
    firstName: 'Musa',
    lastName: 'Khan',
    gender: 'male',
    birth: byDate('2023-02-14'),
    city: 'Lahore',
    lastMetAt: LAST_TRIP,
  },
  {
    key: 'noor',
    firstName: 'Noor',
    lastName: 'Malik',
    gender: 'female',
    birth: byDate('2020-12-01'),
    city: 'Lahore',
    lastMetAt: LAST_TRIP,
  },

  // --- Friends --------------------------------------------------------------
  {
    key: 'ali',
    firstName: 'Ali',
    lastName: 'Raza',
    gender: 'male',
    birth: byYear(1993),
    city: 'London',
    notes: 'College roommate.',
    lastMetAt: '2025-06-14',
  },
  {
    key: 'hafsa',
    firstName: 'Hafsa',
    lastName: 'Raza',
    gender: 'female',
    birth: byYear(1995),
    city: 'London',
  },
  {
    key: 'usman',
    firstName: 'Usman',
    lastName: 'Tariq',
    gender: 'male',
    birth: byYear(1994),
    city: 'Manchester',
    lastMetAt: '2025-06-14',
  },
  {
    key: 'priya',
    firstName: 'Priya',
    lastName: 'Nair',
    gender: 'female',
    birth: byYear(1990),
    city: 'London',
    work: 'Product designer, same team',
  },
  {
    key: 'kevin',
    firstName: 'Kevin',
    lastName: "O'Brien",
    gender: 'male',
    birth: byYear(1988),
    city: 'London',
    work: 'Engineering manager',
  },
]

/** parent -> child edges, authored as [parentKey, childKey]. */
const PARENTS: [string, string][] = [
  // gen1 -> gen2
  ['rashid', 'tariq'],
  ['amina', 'tariq'],
  ['rashid', 'saleem'],
  ['amina', 'saleem'],
  ['rashid', 'yasmin'],
  ['amina', 'yasmin'],
  ['karim', 'rukhsana'],
  ['fatima', 'rukhsana'],
  ['karim', 'shaheen'],
  ['fatima', 'shaheen'],
  ['karim', 'faisal'],
  ['fatima', 'faisal'],
  // gen2 -> gen3
  ['tariq', 'me'],
  ['rukhsana', 'me'],
  ['tariq', 'bilal'],
  ['rukhsana', 'bilal'],
  ['tariq', 'ayesha'],
  ['rukhsana', 'ayesha'],
  ['saleem', 'imran'],
  ['nadia', 'imran'],
  ['saleem', 'zara'],
  ['nadia', 'zara'],
  ['yasmin', 'hamza'],
  ['imtiaz', 'hamza'],
  ['shaheen', 'sana'],
  ['javed', 'sana'],
  ['shaheen', 'omar'],
  ['javed', 'omar'],
  ['faisal', 'hina'],
  ['rabia', 'hina'],
  // gen3 -> gen4
  ['imran', 'zoya'],
  ['mariam', 'zoya'],
  ['imran', 'ibrahim'],
  ['mariam', 'ibrahim'],
  ['sana', 'rayan'],
  ['yusuf', 'rayan'],
  ['sana', 'alia'],
  ['yusuf', 'alia'],
  ['bilal', 'musa'],
  ['sadia', 'musa'],
  ['ayesha', 'noor'],
  ['danish', 'noor'],
]

/** partner edges: [a, b, status, since]. */
const PARTNERS: [string, string, 'married' | 'engaged' | 'partner', string?][] =
  [
    ['tariq', 'rukhsana', 'married', '1988-11-01'],
    ['saleem', 'nadia', 'married', '1996-02-14'],
    ['yasmin', 'imtiaz', 'married', '1994-05-10'],
    ['shaheen', 'javed', 'married', '1998-03-22'],
    ['faisal', 'rabia', 'married', '2004-08-30'],
    ['bilal', 'sadia', 'married', '2019-12-05'],
    ['ayesha', 'danish', 'married', '2013-01-19'],
    ['imran', 'mariam', 'married', '2018-04-27'],
    ['sana', 'yusuf', 'married', '2019-10-02'],
    ['ali', 'hafsa', 'married', '2021-07-18'],
  ]

/** friend edges with you. */
const FRIENDS: [string, string][] = [
  ['me', 'ali'],
  ['me', 'usman'],
  ['me', 'priya'],
  ['me', 'kevin'],
]

interface HouseholdSpec {
  name: string
  city?: string
  members: string[]
}

const HOUSEHOLDS: HouseholdSpec[] = [
  { name: "Dada & Dadi's house", city: 'Lahore', members: ['rashid', 'amina'] },
  { name: "Nana & Nani's house", city: 'Multan', members: ['karim', 'fatima'] },
  {
    name: "Abba & Ammi's house",
    city: 'Lahore',
    members: ['tariq', 'rukhsana'],
  },
  {
    name: "Chacha's house",
    city: 'Lahore',
    members: ['saleem', 'nadia', 'zara'],
  },
  {
    name: "Phupho's house",
    city: 'Lahore',
    members: ['yasmin', 'imtiaz', 'hamza'],
  },
  {
    name: "Khala's house",
    city: 'Islamabad',
    members: ['shaheen', 'javed', 'omar'],
  },
  {
    name: "Mamu's house",
    city: 'Dubai',
    members: ['faisal', 'rabia', 'hina'],
  },
  {
    name: "Imran's family",
    city: 'Karachi',
    members: ['imran', 'mariam', 'zoya', 'ibrahim'],
  },
  {
    name: "Sana's family",
    city: 'Islamabad',
    members: ['sana', 'yusuf', 'rayan', 'alia'],
  },
  {
    name: "Bilal's flat",
    city: 'Lahore',
    members: ['bilal', 'sadia', 'musa'],
  },
  {
    name: "Ayesha's home",
    city: 'Lahore',
    members: ['ayesha', 'danish', 'noor'],
  },
]

const CIRCLES: { name: string; note?: string; members: string[] }[] = [
  {
    name: 'College friends',
    note: 'From your university days.',
    members: ['ali', 'hafsa', 'usman'],
  },
  {
    name: 'Office',
    note: 'The people you actually like at work.',
    members: ['priya', 'kevin'],
  },
]

interface LifeEventSpec {
  people: string[]
  type: 'born' | 'married' | 'moved' | 'job' | 'school' | 'other'
  date?: string
  note?: string
}

const EVENTS: LifeEventSpec[] = [
  {
    people: ['rayan'],
    type: 'born',
    date: '2026-10-05',
    note: 'Sana had a baby boy, Rayan.',
  },
  {
    people: ['ibrahim'],
    type: 'born',
    date: '2024-08-01',
    note: 'Imran & Mariam had a second child, Ibrahim.',
  },
  {
    people: ['imran', 'mariam'],
    type: 'moved',
    date: '2023-03-01',
    note: 'Moved to Karachi for a new job.',
  },
  {
    people: ['faisal', 'rabia', 'hina'],
    type: 'moved',
    date: '2021-09-01',
    note: 'Relocated to Dubai.',
  },
  {
    people: ['sana', 'yusuf'],
    type: 'married',
    date: '2019-10-02',
    note: 'Sana married Yusuf.',
  },
  {
    people: ['omar'],
    type: 'school',
    date: '2023-09-01',
    note: 'Started university.',
  },
]

function buildPerson(spec: PersonSpec): Person {
  const ts = now()
  return personSchema.parse({
    id: id(spec.key),
    firstName: spec.firstName,
    lastName: spec.lastName,
    nickname: spec.nickname,
    pronunciation: spec.pronunciation,
    addressAs: spec.addressAs,
    gender: spec.gender,
    birth: spec.birth,
    city: spec.city,
    area: spec.area,
    work: spec.work,
    school: spec.school,
    notes: spec.notes,
    memoryHook: spec.memoryHook,
    photoIds: [],
    lastMetAt: spec.lastMetAt,
    isMe: spec.key === 'me',
    createdAt: ts,
    updatedAt: ts,
  })
}

function edge(draft: RelationshipDraft): Relationship {
  return relationshipSchema.parse({ ...canonicalize(draft), id: newId() })
}

/** Replace all data with the demo dataset. */
export async function seedDemoData(database: ApneDB = db): Promise<void> {
  await clearDatabase(database)

  const people = PEOPLE.map(buildPerson)

  const relationships: Relationship[] = [
    ...PARENTS.map(([p, c]) =>
      edge({ type: 'parent', fromId: id(p), toId: id(c) }),
    ),
    ...PARTNERS.map(([a, b, status, since]) =>
      edge({ type: 'partner', fromId: id(a), toId: id(b), status, since }),
    ),
    ...FRIENDS.map(([a, b]) =>
      edge({ type: 'friend', fromId: id(a), toId: id(b) }),
    ),
  ]

  const households = HOUSEHOLDS.map((h) =>
    householdSchema.parse({
      id: newId(),
      name: h.name,
      city: h.city,
      memberIds: h.members.map(id),
    }),
  )

  const circles = CIRCLES.map((c) =>
    circleSchema.parse({
      id: newId(),
      name: c.name,
      note: c.note,
      memberIds: c.members.map(id),
    }),
  )

  const events = EVENTS.map((e) =>
    lifeEventSchema.parse({
      id: newId(),
      personIds: e.people.map(id),
      type: e.type,
      date: e.date,
      note: e.note,
      createdAt: now(),
    }),
  )

  // A visit a few days off, so the evening before, the visit and the way home
  // all come round while someone is looking at the demo.
  const homeId = (name: string) => households.filter((h) => h.name === name).map((h) => h.id)
  const visit = visitSchema.parse({
    id: newId(),
    title: 'Islamabad',
    place: 'Islamabad',
    date: addDays(today(), 3),
    householdIds: [...homeId("Khala's house"), ...homeId("Sana's family")],
    personIds: [],
    createdAt: now(),
    updatedAt: now(),
  })

  await database.transaction(
    'rw',
    [
      database.visits,
      database.people,
      database.relationships,
      database.households,
      database.circles,
      database.lifeEvents,
      database.meta,
    ],
    async () => {
      await database.people.bulkAdd(people)
      await database.relationships.bulkAdd(relationships)
      await database.households.bulkAdd(households)
      await database.circles.bulkAdd(circles)
      await database.lifeEvents.bulkAdd(events)
      await database.visits.add(visit)
      await database.meta.put({ key: META.meId, value: id('me') })
      await database.meta.put({ key: META.seededAt, value: now() })
    },
  )
}

