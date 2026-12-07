import { importPKCS8, SignJWT } from 'jose'
import { publicHomeworkRoute } from '../server/public-homework.mjs'

export const familyOrigin = 'https://saoirse-homework-417461782805.us-west1.run.app'
export const studentOrigin = 'https://saoirsequest.meghangames.com'

function failure(status, error) {
  return Response.json({error}, {status, headers:{'Cache-Control':'no-store'}})
}

export async function homeworkApi(request, env, upstreamFetch = fetch) {
  const url = new URL(request.url)
  if (url.origin !== studentOrigin || url.search || !publicHomeworkRoute(request.method, url.pathname)) return failure(403, 'Use the protected family entrance for this feature.')
  const writing = request.method !== 'GET'
  if (writing && (request.headers.get('Origin') !== studentOrigin || !request.headers.get('Content-Type')?.startsWith('application/json'))) return failure(403, 'Open the homework website to save changes.')
  try {
    const credential = JSON.parse(env.IAP_GATEWAY_CREDENTIAL)
    const key = await importPKCS8(credential.private_key, 'RS256')
    const target = familyOrigin + url.pathname
    const jwt = await new SignJWT({}).setProtectedHeader({alg:'RS256', kid:credential.private_key_id})
      .setIssuer(credential.client_email).setSubject(credential.client_email).setAudience(target)
      .setIssuedAt().setExpirationTime('2m').sign(key)
    const upstream = await upstreamFetch(target, {
      method:request.method, redirect:'manual',
      headers:{'Authorization':'Bearer ' + jwt, 'Origin':familyOrigin, 'Content-Type':'application/json'},
      ...(writing && request.body ? {body:request.body} : {}),
    })
    if (upstream.headers.get('X-Homework-Scope') !== 'student' ||
        !upstream.headers.get('Content-Type')?.includes('application/json') || upstream.status >= 500) {
      return failure(503, 'Homework is temporarily unavailable. Try again shortly.')
    }
    return new Response(upstream.body, {status:upstream.status, headers:{'Content-Type':'application/json', 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff'}})
  } catch {
    return failure(503, 'The homework connection is unavailable. Try again shortly.')
  }
}
