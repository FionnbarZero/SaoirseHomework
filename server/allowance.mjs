import { activeRequiredActivities, OPTIONAL_ACTIVITIES, SCHOOL_BONUSES, parseDrill, weeklyMoneyCentsForCompletionCount } from '../src/domain.ts'

export function allowanceReport(db, timeZone) {
  const weeks = db.prepare('SELECT week_id FROM weekly_plan ORDER BY week_id DESC').all()
    .map(row => ({ id: row.week_id, entries: [], required: 0, bonus: 0, paid: 0 }))
  const byId = new Map(weeks.map(week => [week.id, week]))
  const dateFormat = new Intl.DateTimeFormat('en-CA', {timeZone, year:'numeric', month:'2-digit', day:'2-digit'})
  const dayOf = stamp => dateFormat.format(new Date(stamp))
  const counts = new Map()
  for (const row of db.prepare('SELECT * FROM weekly_daily_completion ORDER BY completed_at, day, activity_id').all()) {
    const week = byId.get(row.week_id)
    if (!week) continue
    const activity = activeRequiredActivities(row.day).find(item => item.id === row.activity_id)
    const count = counts.get(week.id) ?? 0
    const cents = activity ? weeklyMoneyCentsForCompletionCount(count+1) - weeklyMoneyCentsForCompletionCount(count) : 0
    if (activity) counts.set(week.id, count+1)
    week.entries.push({day:row.day, date:dayOf(row.completed_at), label:activity?.title ?? row.activity_id, kind:'required', cents})
    week.required += cents
  }
  for (const row of db.prepare('SELECT * FROM weekly_optional_completion ORDER BY completed_at, session_key').all()) {
    const week = byId.get(row.week_id)
    if (!week) continue
    const drill = parseDrill(row.session_key)
    const id = drill?.activityId ?? row.session_key.split(':')[0]
    const title = OPTIONAL_ACTIVITIES.find(activity => activity.id === id)?.title ?? id
    const slot = drill ? (drill.slot === 'extra' ? 'Extra practice' : 'Non-academic activities · Choice ' + drill.slot) : 'Earlier practice'
    const cents = row.bonus_cents
    week.entries.push({day:drill?.day ?? 'Earlier practice', date:dayOf(row.completed_at), label:slot + ' · ' + title, kind:'bonus', cents})
    week.bonus += cents
  }
  for (const row of db.prepare('SELECT * FROM school_bonus ORDER BY completed_at, request_id').all()) {
    const week = byId.get(row.week_id)
    const activity = SCHOOL_BONUSES.find(item => item.id === row.activity_id)
    week.entries.push({day: row.day, date: dayOf(row.completed_at), label: activity?.label ?? 'School bonus', source: 'school', kind: 'bonus', cents: row.cents})
    week.bonus += row.cents
  }
  for (const row of db.prepare('SELECT week_id, SUM(cents) AS paid FROM allowance_payment GROUP BY week_id').all()) {
    const week = byId.get(row.week_id)
    if (week) week.paid = row.paid
  }
  return weeks
}
