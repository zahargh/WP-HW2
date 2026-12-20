import { useEffect, useState } from 'react'
import type { AppData, View } from './types'
import { load, save } from './storage'
import { Decks } from './Decks'
import { DeckPage } from './DeckPage'
import { Study } from './Study'
import { Quiz } from './Quiz'
import { AllCards } from './AllCards'
import { SettingsPage } from './SettingsPage'

export default function App() {
  const [data, setData] = useState<AppData>(load)
  const [view, setView] = useState<View>(() => (data.session ? { name: 'study', id: data.session.deckId } : { name: 'decks' }))
  const [now, setNow] = useState(Date.now())
  useEffect(() => { save(data); setNow(Date.now()) }, [data])
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 5000)
    return () => window.clearInterval(t)
  }, [])
  const p = { data, setData, go: setView, now }
  const tabs: [View, string][] = [[{ name: 'decks' }, 'مجموعه‌ها'], [{ name: 'all' }, 'همه کارت‌ها'], [{ name: 'settings' }, 'تنظیمات']]
  return (
    <>
      <nav>
        <strong>جعبه لایتنر</strong>
        {tabs.map(([v, label]) => <button key={v.name} className={view.name === v.name ? 'on' : ''} onClick={() => setView(v)}>{label}</button>)}
      </nav>
      <main>
        {view.name === 'decks' && <Decks {...p} />}
        {view.name === 'deck' && <DeckPage {...p} id={view.id} />}
        {view.name === 'study' && <Study {...p} id={view.id} />}
        {view.name === 'quiz' && <Quiz {...p} id={view.id} />}
        {view.name === 'all' && <AllCards {...p} />}
        {view.name === 'settings' && <SettingsPage {...p} />}
      </main>
    </>
  )
}
