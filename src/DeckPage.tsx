import { useState, type FormEvent } from 'react'
import type { Card, Props } from './types'
import { uid } from './leitner'
import { syncCloze } from './cloze'

type Mode = 'basic' | 'cloze'

export function DeckPage({ data, setData, go, id }: Props & { id: string }) {
  const deck = data.decks.find(d => d.id === id)
  const [mode, setMode] = useState<Mode>('basic')
  const [q, setQ] = useState('')
  const [a, setA] = useState('')
  const [src, setSrc] = useState('')
  const [editing, setEditing] = useState<Card | null>(null)
  const [err, setErr] = useState('')
  if (!deck) return <p className="empty">مجموعه پیدا نشد.</p>
  const cards = data.cards.filter(c => c.deckId === id)

  function reset() { setQ(''); setA(''); setSrc(''); setEditing(null); setErr('') }
  function submit(e: FormEvent) {
    e.preventDefault()
    const now = Date.now()
    if (mode === 'cloze') {
      const group = editing?.cloze?.group ?? uid()
      const out = syncCloze(data.cards.filter(c => c.cloze?.group === group), src, id, group, now)
      if (!out) return setErr('متن باید حداقل یک [[جای خالی]] کامل و بسته داشته باشد.')
      setData(d => ({ ...d, cards: [...d.cards.filter(c => c.cloze?.group !== group), ...out] }))
    } else {
      const qq = q.trim(), aa = a.trim()
      if (!qq || !aa) return setErr('سوال و پاسخ نباید خالی باشند.')
      const target = editing
      setData(d => target
        ? { ...d, cards: d.cards.map(c => (c.id === target.id ? { ...c, question: qq, answer: aa } : c)) }
        : { ...d, cards: [...d.cards, { id: uid(), deckId: id, question: qq, answer: aa, box: 1, dueAt: now }] })
    }
    reset()
  }
  function edit(c: Card) {
    setEditing(c); setErr('')
    if (c.cloze) { setMode('cloze'); setSrc(c.cloze.source) } else { setMode('basic'); setQ(c.question); setA(c.answer) }
  }
  function remove(c: Card) {
    if (window.confirm('این کارت حذف شود؟')) setData(d => ({ ...d, cards: d.cards.filter(x => x.id !== c.id) }))
  }

  return (
    <section>
      <button onClick={() => go({ name: 'decks' })}>بازگشت</button>
      <h1>{deck.name}</h1>
      <form onSubmit={submit} className="col">
        <label><input type="checkbox" checked={mode === 'cloze'} disabled={editing !== null} onChange={e => setMode(e.target.checked ? 'cloze' : 'basic')} /> کارت جای خالی</label>
        {mode === 'basic' ? (
          <>
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="سوال" aria-label="سوال" />
            <input value={a} onChange={e => setA(e.target.value)} placeholder="پاسخ" aria-label="پاسخ" />
          </>
        ) : (
          <textarea value={src} onChange={e => setSrc(e.target.value)} placeholder="پایتخت ایران [[تهران]] است" aria-label="متن جای خالی" />
        )}
        {err && <p className="err" role="alert">{err}</p>}
        <div className="row">
          <button className="primary">{editing ? 'ذخیره تغییرات' : 'افزودن کارت'}</button>
          {editing && <button type="button" onClick={reset}>انصراف</button>}
        </div>
      </form>
      {!cards.length && <p className="empty">این مجموعه کارتی ندارد. اولین کارت را بالا بسازید.</p>}
      <ul className="list">
        {cards.map(c => (
          <li key={c.id}>
            <div><b>{c.question}</b><small>{c.answer} · جعبه {c.box}</small></div>
            <div className="row"><button onClick={() => edit(c)}>ویرایش</button><button className="danger" onClick={() => remove(c)}>حذف</button></div>
          </li>
        ))}
      </ul>
    </section>
  )
}
