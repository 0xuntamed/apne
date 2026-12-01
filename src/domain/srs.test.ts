import { describe, expect, it } from 'vitest'
import { INITIAL_SM2, schedule, type Sm2State } from './srs'

describe('schedule', () => {
  it('graduates a new card through good reviews', () => {
    const a = schedule(INITIAL_SM2, 2)
    expect(a).toMatchObject({ reps: 1, interval: 1 })
    const b = schedule(a, 2)
    expect(b).toMatchObject({ reps: 2, interval: 6 })
    const c = schedule(b, 2)
    expect(c.reps).toBe(3)
    expect(c.interval).toBe(Math.round(6 * c.ease))
  })

  it('resets and records a lapse on "again"', () => {
    const learned: Sm2State = { ease: 2.5, interval: 10, reps: 3, lapses: 0 }
    const after = schedule(learned, 0)
    expect(after).toMatchObject({ reps: 0, interval: 0, lapses: 1, intervalDays: 0 })
    expect(after.ease).toBeCloseTo(2.3)
  })

  it('never lets ease fall below 1.3', () => {
    let s: Sm2State = { ease: 1.3, interval: 1, reps: 1, lapses: 0 }
    for (let i = 0; i < 5; i++) s = schedule(s, 1)
    expect(s.ease).toBe(1.3)
  })

  it('rewards "easy" with a longer first interval and higher ease', () => {
    const easy = schedule(INITIAL_SM2, 3)
    expect(easy.interval).toBe(3)
    expect(easy.ease).toBeCloseTo(2.65)
  })

  it('"hard" lowers ease', () => {
    const hard = schedule(INITIAL_SM2, 1)
    expect(hard.ease).toBeCloseTo(2.35)
  })
})
