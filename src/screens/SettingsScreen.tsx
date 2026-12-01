import { useLiveQuery } from 'dexie-react-hooks'
import { Download, Lock, LockOpen, Palette, ShieldCheck, Upload } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { useData } from '@/app/DataProvider'
import { getLock, removeLock, setLockPin } from '@/app/lock'
import { getTheme, setTheme, type Theme } from '@/app/theme'
import { TopBar } from '@/components/TopBar'
import { Button, Field, TextInput } from '@/components/ui'
import { exportBackup, importBackup } from '@/lib/backup'
import { prettyDay } from '@/lib/date'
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
  const { people, households, circles } = useData()
  const lock = useLiveQuery(() => getLock(), [])

  const [theme, setThemeState] = useState<Theme>(getTheme())
  const [exportPass, setExportPass] = useState('')
  const [importPass, setImportPass] = useState('')
  const [pin, setPin] = useState('')
  const [status, setStatus] = useState<string>()
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const chooseTheme = (t: Theme) => {
    setThemeState(t)
    setTheme(t)
  }

  const doExport = async () => {
    setBusy(true)
    setStatus(undefined)
    try {
      const blob = await exportBackup(exportPass || undefined)
      download(blob, `apne-backup-${today()}.apne`)
      setStatus('Backup saved to your downloads.')
    } catch (e) {
      setStatus(`Export failed: ${(e as Error).message}`)
    } finally {
      setBusy(false)
    }
  }

  const doImport = async (file: File) => {
    if (
      !confirm(
        'Restoring replaces ALL current data on this device with the backup. Continue?',
      )
    )
      return
    setBusy(true)
    setStatus(undefined)
    try {
      const res = await importBackup(file, importPass || undefined)
      setStatus(`Restored ${res.people} people from the backup.`)
    } catch (e) {
      setStatus(`Restore failed: ${(e as Error).message}`)
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const enableLock = async () => {
    if (pin.length < 4) {
      setStatus('Choose a PIN of at least 4 digits.')
      return
    }
    await setLockPin(pin)
    setPin('')
    setStatus('App lock is on.')
  }

  const disableLock = async () => {
    await removeLock()
    setStatus('App lock removed.')
  }

  return (
    <div className="mx-auto min-h-full w-full max-w-md px-4 pb-12">
      <TopBar back="/" title="Settings" />

      {status && (
        <p className="mb-4 rounded-xl bg-accent/10 px-3 py-2 text-sm text-accent">
          {status}
        </p>
      )}

      {/* Appearance */}
      <Section icon={<Palette size={16} />} title="Appearance">
        <div className="flex gap-1.5">
          {(['light', 'dark', 'system'] as Theme[]).map((t) => (
            <button
              key={t}
              onClick={() => chooseTheme(t)}
              className={`flex-1 rounded-full py-2 text-sm capitalize ${
                theme === t ? 'bg-brand text-white' : 'bg-surface-muted text-muted'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </Section>

      {/* Backup */}
      <Section icon={<Download size={16} />} title="Backup">
        <p className="mb-3 text-sm text-muted">
          Save everything — people, photos and all — as one file. Add a
          passphrase to encrypt it.
        </p>
        <Field label="Passphrase (optional)">
          <TextInput
            type="password"
            value={exportPass}
            onChange={(e) => setExportPass(e.target.value)}
            placeholder="Leave blank for no encryption"
          />
        </Field>
        <Button className="mt-3 w-full" onClick={doExport} disabled={busy}>
          <Download size={16} /> Export backup
        </Button>
      </Section>

      {/* Restore */}
      <Section icon={<Upload size={16} />} title="Restore">
        <p className="mb-3 text-sm text-muted">
          Replace everything on this device with a backup file.
        </p>
        <Field label="Passphrase (if encrypted)">
          <TextInput
            type="password"
            value={importPass}
            onChange={(e) => setImportPass(e.target.value)}
          />
        </Field>
        <input
          ref={fileRef}
          type="file"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void doImport(f)
          }}
        />
        <Button
          variant="soft"
          className="mt-3 w-full"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
        >
          <Upload size={16} /> Choose a backup file
        </Button>
      </Section>

      {/* App lock */}
      <Section icon={<Lock size={16} />} title="App lock">
        {lock ? (
          <>
            <p className="mb-3 text-sm text-muted">
              A PIN is required to open Apne on this device.
            </p>
            <Button variant="danger" className="w-full" onClick={disableLock}>
              <LockOpen size={16} /> Remove PIN
            </Button>
          </>
        ) : (
          <>
            <Field label="Set a PIN">
              <TextInput
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="At least 4 digits"
              />
            </Field>
            <Button className="mt-3 w-full" onClick={enableLock}>
              <Lock size={16} /> Turn on app lock
            </Button>
          </>
        )}
        <p className="mt-2 text-xs text-muted">
          This is a screen lock, not encryption — it hides the app but doesn’t
          encrypt the data on your device. Use an encrypted backup for that.
        </p>
      </Section>

      {/* About */}
      <Section icon={<ShieldCheck size={16} />} title="About">
        <p className="text-sm text-muted">
          Everything lives on this device. No servers, no accounts, no tracking.
          {people.length > 0 && (
            <>
              {' '}
              You’re remembering <b>{people.length}</b> people across{' '}
              {households.length} households and {circles.length} circles.
            </>
          )}
        </p>
        <p className="mt-2 text-xs text-muted/70">Apne · {prettyDay(today())}</p>
      </Section>
    </div>
  )
}

function Section({
  icon,
  title,
  children,
}: {
  icon: ReactNode
  title: string
  children: ReactNode
}) {
  return (
    <section className="mb-5 rounded-card border border-line bg-surface p-4">
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
        <span className="text-brand">{icon}</span>
        {title}
      </h2>
      {children}
    </section>
  )
}
