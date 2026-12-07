import assert from 'node:assert/strict'
import test from 'node:test'
import { generateKeyPair, exportPKCS8, jwtVerify, SignJWT } from 'jose'
import { createStore } from '../server/database.mjs'
import { activeRequiredActivities, defaultState, DAYS, PLAN_DAYS, DRILL_BONUS_CENTS } from '../src/domain.ts'
import { createPrivateAccess } from '../server/private-access.mjs'
import { publicHomeworkResponse, publicHomeworkRoute } from '../server/public-homework.mjs'
import { familyOrigin, homeworkApi, studentOrigin } from '../site/student-gateway.mjs'
import site from '../site/worker.mjs'

test('required work totals exactly $20 and later, separately tracked drill bonuses remain payable after a payment', () => {
  let now = new Date('2026-11-30T23:00:00-08:00')
  const store = createStore(':memory:', { wallNow: () => now })
  try {
    const weekId = store.loadState().weekContext.weekId
    for (const day of DAYS) {
      for (const activity of activeRequiredActivities(day)) {
        store.setDailyCompletion({weekId, day, activityId:activity.id, completed:true, method:'parent-override'})
      }
    }
    let week = store.allowanceReport()[0]
    assert.equal(week.required, 2000)
    assert.ok(week.entries.every(entry => entry.date === '2026-11-30'))
    store.recordPayment({weekId, expectedEarned:2000, expectedPaid:0})
    assert.throws(() => store.recordPayment({weekId, expectedEarned:2000, expectedPaid:0}), {code:'balance_changed'})
    now = new Date('2026-12-01T01:00:00-08:00')
    function finish(key) {
      const timer = store.startSession({kind:'optional', activityId:'gym', sessionKey:key, label:'Gym', targetSeconds:1200})
      store.skipSession(timer.id)
      store.skipSession(timer.id)
      store.acknowledgeSession(timer.id)
    }
    for (const day of PLAN_DAYS) for (const slot of [1,2]) finish('drill:' + day + ':' + slot + ':gym')
    finish('drill:Sunday:extra:gym:6a814238-507c-42b2-ad69-cbfbafce4db5')
    finish('gym:0')
    week = store.allowanceReport()[0]
    assert.equal(week.bonus, 15 * DRILL_BONUS_CENTS)
    assert.equal(week.paid, 2000)
    assert.equal(store.loadState().weeklyBonusCents, week.bonus)
    assert.equal(week.entries.filter(e => e.kind === 'bonus' && e.date === '2026-12-01').length, 16)
    assert.equal(week.entries.find(e => e.day === 'Earlier practice').cents, 0)
    assert.equal(week.entries.filter(e => e.label.startsWith('Extra practice')).length, 1)
    store.recordPayment({weekId, expectedEarned:2000 + week.bonus, expectedPaid:2000})
    week = store.allowanceReport()[0]
    assert.equal(week.paid, week.required + week.bonus)
    now = new Date('2026-12-08T09:00:00-08:00')
    const [current, archived] = store.allowanceReport()
    assert.deepEqual(archived, week)
    assert.equal(current.required + current.bonus + current.paid, 0)
    assert.throws(() => store.setDailyCompletion({weekId, day:'Monday', activityId:'math', completed:false, method:'parent-override'}), {code:'stale_week'})
  } finally { store.close() }
})

test('school bonuses pay per achievement, preserve payments and survive retries and rollover', () => {
  let now = new Date('2026-12-07T12:00:00-08:00')
  const store = createStore(':memory:', {wallNow: () => now})
  try {
    const weekId = store.loadState().weekContext.weekId
    const award = (activityId, requestId = crypto.randomUUID()) => store.recordSchoolBonus({weekId, day: 'Monday', activityId, requestId, cents: 99999})
    const receipt = crypto.randomUUID()
    award('assignment-a', receipt)
    award('assignment-a', receipt)
    assert.throws(() => award('quiz-a', receipt))
    assert.throws(() => award('unknown'))
    store.recordPayment({weekId, expectedEarned: 61, expectedPaid: 0})
    award('quiz-a')
    award('final-a')
    const state = award('on-time')
    assert.equal(state.weeklyBonusCents, 722)
    assert.deepEqual(state.optionalCompleted, [])
    const [week] = store.allowanceReport()
    assert.deepEqual(week.entries.map(e => e.cents).sort((a,b) => a-b), [61,61,100,500])
    assert.ok(week.entries.every(e => e.kind === 'bonus' && e.date === '2026-12-07' && e.day === 'Monday'))
    assert.equal(week.required, 0)
    assert.equal(week.bonus - week.paid, 661)
    assert.equal(award('assignment-a').weeklyBonusCents, 783)
    now = new Date('2026-12-14T12:00:00-08:00')
    assert.throws(() => award('quiz-a'), {code: 'stale_week'})
    assert.equal(store.loadState().weeklyBonusCents, 0)
    assert.equal(store.allowanceReport()[1].bonus, 783)
  } finally { store.close() }
})

test('student gateway serves the homework page, restricts routes, and signs only a server-selected origin', async () => {
  const assets = { fetch: () => new Response('Homework') }
  const page = path => site.fetch(new Request(studentOrigin + path), {ASSETS:assets})
  assert.equal(await (await page('/')).text(), 'Homework')
  assert.equal((await page('/parent/')).headers.get('Location'), familyOrigin + '/parent/')
  for (const path of ['/api/parent/payments','/api/calendar/week','/api/audit','/api/guardian/lifecycle']) {
    assert.equal(publicHomeworkRoute('GET', path), false)
    assert.equal(publicHomeworkRoute('POST', path), false)
    assert.equal((await page(path)).status,403)
  }
  const key = await generateKeyPair('RS256', {extractable:true})
  const email = 'homework@quest.iam.gserviceaccount.com'
  const env = {IAP_GATEWAY_CREDENTIAL:JSON.stringify({client_email:email, private_key:await exportPKCS8(key.privateKey), private_key_id:'example'})}
  const result = await homeworkApi(new Request(studentOrigin + '/api/state', {headers:{Cookie:'untrusted', Authorization:'untrusted'}}), env, async (target, opts) => {
    assert.equal(target, familyOrigin + '/api/state')
    assert.equal(opts.redirect,'manual')
    assert.equal(opts.headers.Cookie, undefined)
    await jwtVerify(opts.headers.Authorization.slice(7), key.publicKey, {issuer:email, subject:email, audience:target})
    return Response.json({ok:true}, {headers:{'Set-Cookie':'private', 'X-Homework-Scope':'student'}})
  })
  assert.equal(result.headers.get('Set-Cookie'),null)
  assert.deepEqual(await result.json(), {ok:true})
  const wrongRole = await homeworkApi(new Request(studentOrigin + '/api/state'), env, async () => Response.json({familyData:true}))
  assert.equal(wrongRole.status,503)
  const crossOrigin = new Request(studentOrigin + '/api/sessions', {method:'POST',headers:{Origin:'https://different.example','Content-Type':'application/json'}})
  assert.equal((await homeworkApi(crossOrigin, env)).status,403)
  assert.equal((await homeworkApi(new Request(studentOrigin + '/api/state'), {})).status,503)
})

test('verified gateway identity is student-only and private account data is omitted from homework responses', async () => {
  const keys = await generateKeyPair('ES256')
  const email = 'homework@quest.iam.gserviceaccount.com'
  const config = {HOMEWORK_DEPLOYMENT_MODE:'google-iap', HOMEWORK_ACCESS_EMAILS:'parent@example.com',
    HOMEWORK_PARENT_EMAILS:'parent@example.com', HOMEWORK_PUBLIC_GATEWAY_EMAIL:email,
    HOMEWORK_PUBLIC_ORIGIN:familyOrigin, HOMEWORK_ACCESS_AUDIENCE:'saoirse-test'}
  const gate = createPrivateAccess({env:config, keys:keys.publicKey})
  const token = await new SignJWT({email}).setProtectedHeader({alg:'ES256'}).setIssuer('https://cloud.google.com/iap')
    .setAudience('saoirse-test').setSubject('gateway').setIssuedAt().setExpirationTime('2m').sign(keys.privateKey)
  const identity = await gate.authenticate({method:'GET', headers:{host:new URL(familyOrigin).host,'x-goog-iap-jwt-assertion':token}})
  assert.equal(identity.role,'public-homework')
  assert.throws(() => createPrivateAccess({env:{...config, HOMEWORK_PUBLIC_GATEWAY_EMAIL:'parent@example.com'}, keys:keys.publicKey}))
  const result = publicHomeworkResponse({state:{...defaultState,drafts:['private'],googleLive:{accountEmail:'private'},weeklyBonusCents:61},
    lifecycle:'private', meta:{database:'private',schemaVersion:30}}, defaultState)
  assert.equal(JSON.stringify(result).includes('private'),false)
  assert.equal(result.state.weeklyBonusCents,61)
  assert.equal(result.state.entered,true)
})

test('a timer finishing across Sunday rollover cannot change an archived balance', () => {
  let now = new Date('2026-12-13T03:59:50-08:00')
  let tick = 1000
  const store = createStore(':memory:', {wallNow:()=>now, monotonicNow:()=>tick, backgroundTimers:true})
  try {
    const timer = store.startSession({kind:'optional', activityId:'gym', sessionKey:'drill:Saturday:1:gym', label:'Gym', targetSeconds:1200})
    now = new Date('2026-12-13T04:19:50-08:00')
    tick += 1200000
    assert.equal(store.heartbeatSession(timer.id,true), null)
    assert.equal(store.loadState().activeTimer, null)
    assert.deepEqual(store.allowanceReport().map(week => week.bonus), [0,0])
    assert.equal(store.loadState().rewardCredits.length, 0)
  } finally { store.close() }
})
