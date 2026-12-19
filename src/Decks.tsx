import { useState, type FormEvent } from 'react'
import type { Props } from './types'
import { dueCards, uid } from './leitner'

export function Decks({ data, setData, go, now }: Props) {
  const [name, setName] = useState('')
  const [err, setErr] = useState('')
  const taken = (n: string, except?: string) => data.decks.some(d => d.id !== except && d.name.trim().toLocaleLowerCase() === n.trim().toLocaleLowerCase())

  function add(e: FormEvent) {
    e.preventDefault()
    const n = name.trim()
    if (!n) return setErr('نام مجموعه نباید خالی باشد.')
    if (taken(n)) return setErr('مجموعه‌ای با این نام وجود دارد.')
    setData(d => ({ ...d, decks: [...d.decks, { id: uid(), name: n }] }))
    setName(''); setErr('')
  }
  function rename(id: string, old: string) {
    const n = window.prompt('نام جدید مجموعه', old)?.trim()
    if (n === undefined || n === old) return
    if (!n || taken(n, id)) { window.alert('نام خالی یا تکراری است.'); return }
    setData(d => ({ ...d, decks: d.decks.map(x => (x.id === id ? { ...x, name: n } : x)) }))
  }
  function remove(id: string, n: string) {
    if (!window.confirm(`مجموعه «${n}» با همه کارت‌ها و جلسه نیمه‌تمامش حذف شود؟`)) return
    setData(d => ({ ...d, decks: d.decks.filter(x => x.id !== id), cards: d.cards.filter(c => c.deckId !== id), session: d.session?.deckId === id ? null : d.session }))
  }

  return (
    <section>
      <h1>مجموعه‌ها</h1>
      <form onSubmit={add} className="row">
        <input value={name} onChange={e => setName(e.target.value)} placeholder="نام مجموعه جدید" aria-label="نام مجموعه" />
        <button className="primary">افزودن مجموعه</button>
      </form>
      {err && <p className="err" role="alert">{err}</p>}
      {!data.decks.length && <p className="empty">هنوز مجموعه‌ای ندارید. یک نام وارد کنید و مجموعه اول را بسازید.</p>}
      <ul className="list">
        {data.decks.map(d => {
          const total = data.cards.filter(c => c.deckId === d.id).length
          return (
            <li key={d.id}>
              <div><b>{d.name}</b><small>{total} کارت · {dueCards(data.cards, d.id, now).length} آماده مرور</small></div>
              <div className="row">
                <button className="primary" onClick={() => go({ name: 'study', id: d.id })}>مطالعه</button>
                <button onClick={() => go({ name: 'quiz', id: d.id })}>آزمون نوشتاری</button>
                <button onClick={() => go({ name: 'deck', id: d.id })}>کارت‌ها</button>
                <button onClick={() => rename(d.id, d.name)}>ویرایش</button>
                <button className="danger" onClick={() => remove(d.id, d.name)}>حذف</button>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
