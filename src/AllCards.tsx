import { useState } from 'react'
import type { Props } from './types'
import { isDue } from './leitner'

type Filter = 'all' | 'due' | 'notdue'

export function AllCards({ data, now }: Props) {
  const [text, setText] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const needle = text.trim().toLocaleLowerCase()
  // derived on render — never stored, so clearing filters cannot lose data
  const shown = data.cards.filter(c =>
    (!needle || c.question.toLocaleLowerCase().includes(needle) || c.answer.toLocaleLowerCase().includes(needle)) &&
    (filter === 'all' || (filter === 'due') === isDue(c, now)))
  const deckName = (id: string) => data.decks.find(d => d.id === id)?.name ?? ''
  return (
    <section>
      <h1>همه کارت‌ها</h1>
      <div className="row">
        <input value={text} onChange={e => setText(e.target.value)} placeholder="جست‌وجو در سوال و پاسخ" aria-label="جست‌وجو" />
        <select value={filter} onChange={e => setFilter(e.target.value === 'due' ? 'due' : e.target.value === 'notdue' ? 'notdue' : 'all')} aria-label="فیلتر">
          <option value="all">همه</option><option value="due">سررسیدشده</option><option value="notdue">سررسیدنشده</option>
        </select>
      </div>
      {!shown.length && <p className="empty">کارتی با این شرایط پیدا نشد.</p>}
      <ul className="list">
        {shown.map(c => (
          <li key={c.id}><div><b>{c.question}</b><small>{c.answer} · {deckName(c.deckId)} · جعبه {c.box}</small></div>
            <small>{isDue(c, now) ? 'آماده مرور' : new Date(c.dueAt).toLocaleString('fa-IR')}</small></li>
        ))}
      </ul>
    </section>
  )
}
