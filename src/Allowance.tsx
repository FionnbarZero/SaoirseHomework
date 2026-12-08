import { useCallback, useEffect, useRef, useState } from 'react'
import { completedWeeklyRequiredCount, PLAN_DAYS, SCHOOL_BONUSES, type AppState, type LocalDayName } from './domain'
import { request } from './service'
import './allowance.css'

type Entry = { day: string; date: string; label: string; kind: 'required' | 'bonus'; source?: 'school'; cents: number }
type Week = { id: string; entries: Entry[]; required: number; bonus: number; paid: number }
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const money = (cents: number) => currency.format(cents / 100)
function dateLabel(date: string, options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' }) {
  return new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(new Date(date + 'T12:00:00Z'))
}

export function useAllowance(state: AppState | null, view: string) {
  const [weeks, setWeeks] = useState<Week[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [version, setVersion] = useState(0)
  const refresh = useCallback(() => setVersion(value => value + 1), [])
  const completed = state ? completedWeeklyRequiredCount(state) : 0
  useEffect(() => {
    let live = true
    setLoading(true)
    request<Week[]>('/api/allowance').then(result => {
      if (live) { setWeeks(result); setError('') }
    }).catch(() => { if (live) setError('Could not load earnings. Try again.') })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [version, completed, state?.weekContext.weekId, state?.optionalCompleted.length, state?.weeklyBonusCents, view])
  useEffect(() => {
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [refresh])
  return { weeks, loading, error, refresh }
}

export function SchoolBonuses({weekId, day, online, onSaved, report}: {
  report: ReturnType<typeof useAllowance>
  weekId: string; day: LocalDayName; online: boolean; onSaved: (state: AppState) => void
}) {
  const receipts = report.weeks.find(week => week.id === weekId)?.entries.filter(entry => entry.source === 'school') ?? []
  const [selection, setSelection] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const inFlight = useRef(false)
  async function record() {
    const activity = SCHOOL_BONUSES.find(item => item.id === selection)
    if (!activity || inFlight.current || !online) return
    inFlight.current = true
    setBusy(true)
    setMessage('')
    const receiptKey = ['quest-school-bonus', weekId, day, activity.id].join(':')
    try {
      const requestId = sessionStorage.getItem(receiptKey) ?? crypto.randomUUID()
      sessionStorage.setItem(receiptKey, requestId)
      const result = await request<{state: AppState}>('/api/school-bonuses', {
        method: 'POST', body: JSON.stringify({weekId, day, activityId: activity.id, requestId}),
      })
      onSaved(result.state)
      sessionStorage.removeItem(receiptKey)
      setSelection('')
      setMessage(activity.label + ' · ' + money(activity.cents) + ' added.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not confirm the bonus. Try again.')
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }
  return <section className="allowance-card" aria-label="Optional school bonuses">
    <h2>Optional school bonuses</h2>
    <p>Record each achievement once. These bonuses are extra money on top of the $20 weekly goal.</p>
    <label>Achievement for {day} <select aria-label="School achievement" value={selection} disabled={busy}
      onChange={event => {setSelection(event.target.value); setMessage('')}}>
      <option value="">Choose an achievement</option>
      {SCHOOL_BONUSES.map(item => <option key={item.id} value={item.id}>{item.label} · {money(item.cents)}</option>)}
    </select></label>{' '}
    <button className="primary-button" disabled={!online || busy || !selection} onClick={record}>{busy ? 'Saving…' : 'Record bonus'}</button>
    {message && <p role="status">{message}</p>}
    <h3>School bonuses recorded this week</h3>
    <ReportStatus report={report}/>
    <ul>{receipts.map((entry, index) =>
      <li key={index}>{entry.day} · {entry.label} · {money(entry.cents)} <small>(recorded {dateLabel(entry.date)})</small></li>)}</ul>
    {!report.loading && !report.error && !receipts.length && <p>No school bonuses recorded this week.</p>}
  </section>
}

export function WeekPicker({weeks, current, selected, choose}: {
  weeks: Week[]; current: string; selected: string; choose: (id: string) => void
}) {
  return <select className="week-picker" aria-label="Week of" value={selected} onChange={e => choose(e.target.value)}>
    {[...new Set([current, ...weeks.map(w => w.id)])].sort().reverse().map(id =>
      <option key={id} value={id}>{dateLabel(id)}{id === current ? ' · Current' : ''}</option>)}
  </select>
}

function ReportStatus({report}: {report: ReturnType<typeof useAllowance>}) {
  if (report.error) return <p role="alert">{report.error} <button onClick={report.refresh}>Retry</button></p>
  return report.loading ? <p role="status">Loading saved weeks…</p> : null
}

function Monthly({weeks}: {weeks: Week[]}) {
  const current = new Intl.DateTimeFormat('en-CA', {year:'numeric', month:'2-digit', timeZone:'America/Los_Angeles'}).format(new Date())
  const [month, setMonth] = useState(current)
  const entries = weeks.flatMap(w => w.entries)
  const months = [...new Set([current, ...entries.map(e => e.date.slice(0,7))])].sort().reverse()
  const days = new Map<string, {required:number; bonus:number}>()
  let total = 0
  for (const e of entries.filter(e => e.date.startsWith(month + '-'))) {
    const day = days.get(e.date) ?? {required:0, bonus:0}
    day[e.kind] += e.cents
    days.set(e.date, day)
    total += e.cents
  }
  return <><label>Month <select aria-label="Month" value={month} onChange={e => setMonth(e.target.value)}>{months.map(m =>
    <option key={m} value={m}>{dateLabel(m + '-01', { month:'long', year:'numeric' })}</option>)}</select></label>
    <p><strong>{money(total)}</strong> earned this month</p>
    {days.size ? <div className="ledger-scroll"><table><thead><tr><th>Day completed</th><th>Required</th><th>Bonuses</th><th>Total</th></tr></thead>
    <tbody>{[...days].sort(([a],[b]) => b.localeCompare(a)).map(([date, d]) => <tr key={date}><th>{dateLabel(date)}</th>
      <td>{money(d.required)}</td><td>{money(d.bonus)}</td><td>{money(d.required+d.bonus)}</td></tr>)}</tbody></table></div> : <p>No earnings recorded this month.</p>}</>
}

export function AllowanceView({mode, report, historyId, back}: {mode:'history' | 'earnings'; report: ReturnType<typeof useAllowance>; historyId:string; back:()=>void}) {
  const week = report.weeks.find(w => w.id === historyId)
  return <section className="page allowance-card"><button className="secondary-button" onClick={back}>Back to current week</button>
    <h1>{mode === 'history' ? 'Week of ' + dateLabel(historyId) : 'Monthly earnings'}</h1>
    <ReportStatus report={report}/>
    {mode === 'history' && week && <><p>Saved week · Read only · Required {money(week.required)} · Bonuses {money(week.bonus)}</p>
      {[...PLAN_DAYS, 'Earlier practice'].map(day => {
        const entries = week.entries.filter(e => e.day === day)
        if (day === 'Earlier practice' && !entries.length) return null
        return <section key={day}><h2>{day}</h2>{entries.length ? <ul>{entries.map((e,i) => <li key={i}>{e.label} · {money(e.cents)}</li>)}</ul> : <p>No activities recorded.</p>}</section>
      })}</>}
    {mode === 'earnings' && <Monthly weeks={report.weeks}/>}
  </section>
}
