import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSubmit } from '@/app/useSubmit'
import { Page } from '@/components/Page'
import { Problem, Quiet, Solid } from '@/components/ui'
import { repo } from '@/db'
import { seedDemoData } from '@/db/seed'

/** The very first time. Everyone else is described from you, so you come first. */
export function WelcomeScreen() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const { busy, error, run } = useSubmit()
  return (
    <Page foot={<Quiet disabled={busy} onClick={() => void run(() => seedDemoData())}>Look around with a made-up family</Quiet>}>
      <form
        className="my-auto py-8"
        onSubmit={(e) => {
          e.preventDefault()
          void run(async () => {
            await repo.people.createMe(name)
            navigate('/', { replace: true })
          })
        }}
      >
        <h1 className="text-[2.5rem] leading-[1.05]">Apne</h1>
        <p className="mt-4 text-[1.3rem] leading-snug">
          For the names you should know by heart. Quiet most of the year, ready the night before you see them.
        </p>
        <p className="mt-3 text-soft">Everything stays on this device.</p>
        <label className="mt-10 block">
          <span className="text-[15px] text-soft">Your name</span>
          <input
            className="field text-[1.3rem]"
            autoComplete="given-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <Problem>{error}</Problem>
        <Solid type="submit" disabled={busy} className="mt-7">
          Begin
        </Solid>
      </form>
    </Page>
  )
}
