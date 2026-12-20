import { useState, type FormEvent } from 'react'
import type { Card, Props } from './types'
import { isCorrect, type Miss } from './grading'

/** Independent practice: reads cards once, never writes box or due time. */
export function Quiz({ data, go, id }: Props & { id: string }) {
  const [cards] = useState<Card[]>(() => data.cards.filter(c => c.deckId === id))
  const [i, setI] = useState(0)
  const [text, setText] = useState('')
  const [checked, setChecked] = useState(false)
  const [right, setRight] = useState(0)
  const [misses, setMisses] = useState<Miss[]>([])
  const card = cards[i]
  const back = <button onClick={() => go({ name: 'decks' })}>بازگشت</button>

  if (!cards.length) return <section><p className="empty">این مجموعه کارتی برای آزمون ندارد.</p>{back}</section>
  if (!card) {
    return (
      <section className="result">
        <h1>نتیجه آزمون</h1>
        <p>درست: {right} · غلط: {misses.length}</p>
        <ul className="list">
          {misses.map((m, k) => (
            <li key={k}><div><b>{m.question}</b><small>پاسخ شما: {m.given || '—'}</small><small>پاسخ درست: {m.expected}</small></div></li>
          ))}
        </ul>
        <div className="row">
          <button className="primary" onClick={() => { setI(0); setRight(0); setMisses([]); setText(''); setChecked(false) }}>آزمون دوباره</button>{back}
        </div>
      </section>
    )
  }
  const ok = isCorrect(text, card.answer)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (checked) { setI(i + 1); setText(''); setChecked(false); return }
    if (ok) setRight(right + 1)
    else setMisses([...misses, { question: card.question, given: text, expected: card.answer }])
    setChecked(true)
  }
  return (
    <section className="study">
      <p className="stats">سوال {i + 1} از {cards.length}</p>
      <form onSubmit={submit} className="col" style={{ width: '100%' }}>
        <div className="flash"><p className="q">{card.question}</p></div>
        <input value={text} onChange={e => setText(e.target.value)} disabled={checked} placeholder="پاسخ را بنویسید" aria-label="پاسخ" autoFocus />
        {checked && <p role="status" className={ok ? '' : 'err'}>{ok ? 'درست است.' : `نادرست. پاسخ درست: ${card.answer}`}</p>}
        <button className="primary">{checked ? 'بعدی' : 'بررسی'}</button>
      </form>
      {back}
    </section>
  )
}
