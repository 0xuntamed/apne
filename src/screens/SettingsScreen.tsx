import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useData } from '@/app/dataContext'
import { forgetUnlock, getLock, removeLock, setLockPin } from '@/app/lock'
import { getTheme, setTheme, type Theme } from '@/app/theme'
import { useSubmit } from '@/app/useSubmit'
import { Page } from '@/components/Page'
import { Field, Problem, Quiet, QuietLink, Select, SubHeading, TextInput } from '@/components/ui'
import { clearDatabase, getMeta, META, setMeta } from '@/db'
import { exportBackup, importBackup } from '@/lib/backup'
import { today } from '@/models'

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function SettingsScreen() {
  const navigate = useNavigate()
  const { me } = useData()
  const lock = useLiveQuery(() => getLock(), [])
  const dailyOff = useLiveQuery(async () => Boolean(await getMeta<boolean>(META.dailyOff)), [])

  const [theme, setThemeState] = useState<Theme>(getTheme())
  const [exportPass, setExportPass] = useState('')
  const [importPass, setImportPass] = useState('')
  const [pin, setPin] = useState('')
  const [said, setSaid] = useState<string>()
  const { busy, error, run } = useSubmit()
  const fileRef = useRef<HTMLInputElement>(null)

  const act = (fn: () => Promise<string>) => {
    setSaid(undefined)
    void run(async () => setSaid(await fn()))
  }

  const restore = (file: File) => {
    if (!confirm('Restoring replaces everything in Apne on this device. Continue?')) return
    act(async () => {
      const res = await importBackup(file, importPass || undefined)
      return `Restored ${res.people} people.`
    })
  }

  const startOver = () => {
    if (!confirm('Erase everyone, every visit and every photo on this device? This can’t be undone. Save a backup first if you’re unsure.')) return
    void run(async () => {
      await clearDatabase()
      navigate('/', { replace: true })
    })
  }

  return (
    <Page back="/everyone" title="Settings" foot={<Quiet onClick={startOver}>Start over</Quiet>}>
      <div role="status">{said && <p className="mt-4">{said}</p>}</div>
      <Problem>{error}</Problem>

      {me && (
        <QuietLink to={`/p/${me.id}/edit`} className="mt-4">
          About you
        </QuietLink>
      )}

      <div className="mt-4 space-y-6">
        <Field label="Colours">
          <Select
            value={theme}
            onChange={(e) => {
              const next = e.target.value as Theme
              setThemeState(next)
              setTheme(next)
            }}
          >
            <option value="system">Same as this device</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </Select>
        </Field>
        {dailyOff !== undefined && (
          <Field label="On ordinary days">
            <Select
              value={dailyOff ? 'off' : 'on'}
              onChange={(e) => void run(() => setMeta(META.dailyOff, e.target.value === 'off'))}
            >
              <option value="on">One person to remember</option>
              <option value="off">Nothing</option>
            </Select>
          </Field>
        )}
      </div>

      <SubHeading>Backup</SubHeading>
      <p>Everything lives only on this device, so keep a copy somewhere else.</p>
      <form
        className="mt-3"
        onSubmit={(e) => {
          e.preventDefault()
          act(async () => {
            download(await exportBackup(exportPass || undefined), `apne-backup-${today()}.apne`)
            return 'Backup saved to your downloads.'
          })
        }}
      >
        <Field label="Passphrase, if you want it locked">
          <TextInput
            type="password"
            autoComplete="new-password"
            value={exportPass}
            onChange={(e) => setExportPass(e.target.value)}
          />
        </Field>
        <Quiet type="submit" disabled={busy} className="mt-1">
          Save a backup
        </Quiet>
      </form>

      <SubHeading>Restore</SubHeading>
      <Field label="Passphrase, if the backup has one">
        <TextInput
          type="password"
          autoComplete="off"
          value={importPass}
          onChange={(e) => setImportPass(e.target.value)}
        />
      </Field>
      <input
        ref={fileRef}
        type="file"
        className="hidden"
        aria-label="Backup file"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) restore(file)
        }}
      />
      <Quiet disabled={busy} className="mt-1" onClick={() => fileRef.current?.click()}>
        Choose a backup file
      </Quiet>

      <SubHeading>App lock</SubHeading>
      {lock ? (
        <div className="flex flex-wrap gap-x-7">
          <Quiet onClick={forgetUnlock}>Lock now</Quiet>
          <Quiet
            onClick={() => {
              if (confirm('Remove the PIN? Anyone holding this device can then open Apne.'))
                act(async () => {
                  await removeLock()
                  return 'The PIN is off.'
                })
            }}
          >
            Remove the PIN
          </Quiet>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            act(async () => {
              if (pin.length < 4) throw new Error('Choose a PIN of at least 4 digits.')
              await setLockPin(pin)
              setPin('')
              return 'The PIN is on.'
            })
          }}
        >
          <Field label="PIN, at least 4 digits">
            <TextInput
              type="password"
              inputMode="numeric"
              autoComplete="new-password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
            />
          </Field>
          <Quiet type="submit" disabled={busy} className="mt-1">
            Turn on the PIN
          </Quiet>
        </form>
      )}
      <p className="mt-1 text-[15px] text-soft">
        A PIN hides Apne from someone picking up your phone. It doesn’t encrypt what’s stored; a
        backup with a passphrase does.
      </p>
    </Page>
  )
}
