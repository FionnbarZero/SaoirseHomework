const routes = {
  GET: new Set(['/api/state', '/api/security/status', '/api/allowance']),
  POST: new Set(['/api/learning-session/start', '/api/sessions', '/api/completions', '/api/school-bonuses']),
  PUT: new Set(['/api/state']),
}
export function publicHomeworkRoute(method, path) {
  return routes[method]?.has(path) === true || (method === 'POST' &&
    /^\/api\/sessions\/[a-zA-Z0-9-]{1,80}\/(heartbeat|skip|cancel|acknowledge)$/.test(path))
}

export function publicHomeworkResponse(value, defaults) {
  if (!value.state) return value
  const { requiredByDay, optionalCompleted, freeModeByDay, rewardCredits, weekContext, activeTimer } = value.state
  let timer = null
  if (activeTimer) {
    const { launchUrl, allowedOrigins, ...progress } = activeTimer
    timer = progress
    // Family configuration may contain a personal deep link.
    if (launchUrl && activeTimer.activityId === 'du-chinese') timer.launchUrl = 'https://duchinese.net/'
    if (launchUrl && activeTimer.kind === 'reward') timer.launchUrl = 'https://www.youtube.com/'
  }
  return {
    state: { ...defaults, entered: true, requiredByDay, optionalCompleted, freeModeByDay, weekContext,
      activeTimer: timer, weeklyBonusCents:value.state.weeklyBonusCents,
      rewardCredits: rewardCredits.map(({id, earnedAt, remainingSeconds}) => ({id, earnedAt, remainingSeconds, source:'Practice reward'})) },
    ...(Object.hasOwn(value, 'session') ? { session: timer } : {}),
    meta: { initialized: true, rewardMode:'honor', schemaVersion:value.meta.schemaVersion, database:'homework', lastWriteAt:value.meta.lastWriteAt },
  }
}
