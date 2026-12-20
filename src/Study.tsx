import { useEffect, useRef, useState } from 'react'
import type { Props } from './types'
import { answer, applySnap, dueCards, endSession, startSession, type Snap } from './leitner'

const TIME = 15
const fmt = (t: number) => new Date(t).toLocaleString('fa-IR')

export function Study({ data, setData, go, now, id }: Props & { id: string }) {
  const deck = data.decks.find(d => d.id === id)
  const s = data.session
  const cur = s && s.deckId === id ? s : null
  const index = cur ? cur.index : -1
  const card = cur && cur.endedAt === null ? data.cards.find(c => c.id === cur.queue[cur.index]) : undefined
  const running = cur !== null && cur.endedAt === null && cur.timed
  const missing = cur !== null && cur.endedAt === null && !card
  const [shown, setShown] = useState(false)
  const [timed, setTimed] = useState(false)
  const [left, setLeft] = useState(TIME)
  const [past, setPast] = useState<Snap[]>([])
  const [future, setFuture] = useState<Snap[]>([])
  const ended = cur !== null && cur.endedAt !== null
  // history lives only in memory: gone on reload, and cleared when the session ends
  useEffect(() => { if (ended) { setPast([]); setFuture([]) } }, [ended])

  const deadline = useRef<number | null>(null)
  const submit = useRef<(ok: boolean, timeout: boolean) => void>(() => undefined)
  submit.current = (ok, timeout) => { setShown(false); setData(d => answer(d, index, ok, timeout, Date.now())) }

  useEffect(() => {
    if (!running) return
    const end = Date.now() + TIME * 1000
    deadline.current = end
    setLeft(TIME)
    const t = window.setInterval(() => {
      const r = Math.ceil((end - Date.now()) / 1000) // wall-clock based: correct after tab throttling
      if (r <= 0) { window.clearInterval(t); submit.current(false, true) } else setLeft(r)
    }, 250)
    return () => { window.clearInterval(t); deadline.current = null }
  }, [running, index])
  useEffect(() => { if (missing) submit.current(true, false) }, [missing, index])

  const grade = (ok: boolean) => {
    if (cur?.timed && deadline.current !== null && Date.now() >= deadline.current) {
      submit.current(false, true)
      return
    }
    if (cur && card && !cur.timed) { setPast([...past, { session: cur, card }]); setFuture([]) }
    submit.current(ok, false)
  }
  const move = (from: Snap[], to: Snap[], setFrom: (s: Snap[]) => void, setTo: (s: Snap[]) => void) => {
    const snap = from[from.length - 1]
    const r = snap ? applySnap(data, snap) : null
    if (!r) return
    setData(r.data); setFrom(from.slice(0, -1)); setTo([...to, r.inverse]); setShown(false)
  }

  if (!deck) return <p className="empty">مجموعه پیدا نشد.</p>
  if (s && !cur) return (
    <section><p className="empty">یک جلسه نیمه‌تمام در مجموعه دیگری دارید. ابتدا آن را تمام کنید.</p>
      <button className="primary" onClick={() => go({ name: 'study', id: s.deckId })}>رفتن به آن جلسه</button></section>
  )
  if (!cur) {
    const due = dueCards(data.cards, id, now)
    const next = Math.min(...data.cards.filter(c => c.deckId === id).map(c => c.dueAt))
    return (
      <section>
        <h1>مطالعه: {deck.name}</h1>
        {due.length ? (
          <>
            <p>{due.length} کارت آماده مرور است.</p>
            <label><input type="checkbox" checked={timed} onChange={e => setTimed(e.target.checked)} /> حالت زمان‌دار (۱۵ ثانیه برای هر کارت)</label>
            <button className="primary" onClick={() => {
              const ns = startSession(data, id, timed, Date.now())
              if (ns) { setShown(false); setData(d => (d.session ? d : { ...d, session: ns })) }
            }}>شروع جلسه</button>
          </>
        ) : Number.isFinite(next)
          ? <p className="empty">کارتی برای مرور نیست. نزدیک‌ترین مرور: {fmt(next)}</p>
          : <p className="empty">این مجموعه کارتی ندارد.</p>}
        <button onClick={() => go({ name: 'decks' })}>بازگشت</button>
      </section>
    )
  }
  if (cur.endedAt !== null) {
    const total = cur.correct + cur.wrong
    return (
      <section className="result">
        <h1>پایان جلسه</h1>
        <ul>
          <li>پاسخ درست: {cur.correct}</li><li>پاسخ غلط: {cur.wrong}</li>
          <li>درصد موفقیت: {total ? Math.round((cur.correct / total) * 100) : 0}٪</li>
          <li>مدت جلسه: {Math.round((cur.endedAt - cur.startedAt) / 1000)} ثانیه</li>
          <li>کارت‌های تغییرکرده‌ی جعبه: {cur.changed}</li>
          {cur.timed && <li>کارت‌های تمام‌شده‌ی زمان: {cur.timedOut}</li>}
        </ul>
        <button className="primary" onClick={() => { setData(d => ({ ...d, session: null })); go({ name: 'decks' }) }}>بستن</button>
      </section>
    )
  }
  if (!card) return null
  return (
    <section className="study">
      <p className="stats">کارت {cur.index + 1} از {cur.queue.length} · درست {cur.correct} · غلط {cur.wrong}</p>
      {cur.timed && <p className={left <= 5 ? 'timer warn' : 'timer'} role="timer">{left} ثانیه</p>}
      <div className="flash" key={card.id}>
        <p className="q">{card.question}</p>
        {shown && <p className="a">{card.answer}</p>}
      </div>
      {shown ? (
        <div className="row">
          <button className="primary" onClick={() => grade(true)}>بلد بودم</button>
          <button className="danger" onClick={() => grade(false)}>بلد نبودم</button>
        </div>
      ) : <button className="primary" onClick={() => setShown(true)}>نمایش پاسخ</button>}
      {!cur.timed && (
        <div className="row">
          <button disabled={!past.length} onClick={() => move(past, future, setPast, setFuture)}>بازگردانی</button>
          <button disabled={!future.length} onClick={() => move(future, past, setFuture, setPast)}>اعمال دوباره</button>
        </div>
      )}
      <button onClick={() => setData(d => endSession(d, Date.now()))}>پایان زودهنگام</button>
    </section>
  )
}
