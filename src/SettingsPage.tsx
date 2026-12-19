import { useState, type ChangeEvent } from 'react'
import type { Props } from './types'
import { exportJson, importJson } from './storage'

export function SettingsPage({ data, setData }: Props) {
  const [msg, setMsg] = useState('')
  function download() {
    const url = URL.createObjectURL(new Blob([exportJson(data)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url; a.download = 'leitner.json'; a.click()
    URL.revokeObjectURL(url)
  }
  async function upload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const lib = importJson(await file.text())
    if (!lib) return setMsg('فایل نامعتبر است؛ داده فعلی تغییر نکرد.')
    if (!window.confirm('داده فعلی با محتوای فایل جایگزین شود؟')) return
    setData(d => ({ ...d, ...lib, session: null }))
    setMsg(`وارد شد: ${lib.decks.length} مجموعه و ${lib.cards.length} کارت.`)
  }
  return (
    <section>
      <h1>تنظیمات</h1>
      <label><input type="checkbox" checked={data.settings.minutes} onChange={e => setData(d => ({ ...d, settings: { minutes: e.target.checked } }))} /> حالت آزمایشی: فاصله مرور به دقیقه (به جای روز)</label>
      <div className="row"><button onClick={download}>خروجی JSON</button>
        <label className="btn">ورود JSON<input type="file" accept="application/json,.json" onChange={upload} hidden /></label></div>
      {msg && <p role="status">{msg}</p>}
    </section>
  )
}
