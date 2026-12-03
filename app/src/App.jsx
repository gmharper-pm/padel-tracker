import { useEffect, useState } from 'react'
import { Menu } from 'lucide-react'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import Dashboard from '@/screens/Dashboard'
import LogMatch from '@/screens/LogMatch'
import Matches from '@/screens/Matches'
import Settings from '@/screens/Settings'
import { useStore } from '@/state/useStore'
import { makeBackup } from '@/lib/storage'

const TABS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'log', label: 'Log match' },
  { id: 'matches', label: 'Matches' },
]

export default function App() {
  // The app opens on the Dashboard (spec, Screens). Settings sits in the menu, not the tabs.
  const [screen, setScreen] = useState('dashboard') // 'dashboard' | 'log' | 'matches' | 'settings'
  const tab = TABS.some((t) => t.id === screen) ? screen : null
  const { state, setState, loadError, saveFailed } = useStore()
  const [logDraft, setLogDraft] = useState(null) // a half-typed match survives switching tabs
  const [logSaved, setLogSaved] = useState(null)
  // A half-typed match lives only in memory: ask before closing or reloading the tab.
  useEffect(() => {
    if (!logDraft) return
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [logDraft])
  const [range, setRange] = useState('all') // Dashboard time filter; kept while switching tabs
  const [showBackup, setShowBackup] = useState(0) // bumps to scroll Settings to the backup card

  // Save a backup: download the file, and mark now as the last backup (clears the nudge).
  const saveBackup = () => {
    const { state: next, fileName, text } = makeBackup(state)
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setState(next)
  }

  return (
    <div className="mx-auto max-w-[1200px] px-[18px] pb-16">
      <header className="flex items-center gap-8 border-b border-line">
        <h1 className="font-heading text-appname font-bold uppercase tracking-wide">Padel tracker</h1>

        <Tabs value={tab} onValueChange={setScreen} className="self-end">
          <TabsList variant="line" className="h-12 gap-6 p-0">
            {TABS.map((t) => (
              <TabsTrigger
                key={t.id}
                value={t.id}
                className="label h-full flex-none px-0 text-muted-foreground hover:text-foreground data-active:text-lime! after:bg-lime! after:bottom-[-1px]!"
              >
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Menu"
            className="ml-auto rounded-md p-2 text-muted-foreground hover:text-foreground"
          >
            <Menu className="size-5" strokeWidth={1.5} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-44 bg-line">
            <DropdownMenuItem onClick={() => setScreen('settings')}>Settings</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={saveBackup}>Save a backup</DropdownMenuItem>
            <DropdownMenuItem onClick={() => { setScreen('settings'); setShowBackup((n) => n + 1) }}>Restore from backup</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      {(loadError || saveFailed) && (
        <p role="alert" className="mt-[14px] rounded-card bg-surface px-4 py-3 text-loss">
          {saveFailed ? 'The browser wouldn’t save the last change. Save a backup before closing the app.' : loadError}
        </p>
      )}

      <main className="pt-[18px]">
        {screen === 'dashboard' && <Dashboard state={state} range={range} setRange={setRange} onLogMatch={() => setScreen('log')} onBackup={saveBackup} />}
        {screen === 'log' && (
          <LogMatch
            state={state}
            setState={setState}
            draft={logDraft}
            setDraft={setLogDraft}
            saved={logSaved}
            setSaved={setLogSaved}
            onShowMatches={() => setScreen('matches')}
          />
        )}
        {screen === 'matches' && <Matches state={state} setState={setState} />}
        {screen === 'settings' && <Settings state={state} setState={setState} onBackup={saveBackup} showBackup={showBackup} />}
      </main>
    </div>
  )
}
