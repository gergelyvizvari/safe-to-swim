import { VERIFIED_WEBCAMS } from '../shared/webcamSources.js'

// Daily, LLM-free check of every listed camera's source page (and embed player, if any).
// It answers one question only: does the operator's page still answer? A 200 does not
// prove a live or current image; that is for the research task's browser review.
export const WEBCAM_RECHECK_MS = 20 * 60 * 60 * 1000
export const FLAG_AFTER_FAILURES = 3

export function webcamTargets(webcams = VERIFIED_WEBCAMS) {
  return webcams.map(webcam => ({
    id: webcam.id,
    urls: [webcam.pageUrl, ...(webcam.streams ?? []).map(stream => stream.embedUrl)].filter(Boolean),
  }))
}

export function dueWebcams(targets, states, now = Date.now(), limit = 10) {
  const checked = new Map(states.map(state => [state.webcam_id, Date.parse(state.checked_at)]))
  return targets
    .filter(target => !(checked.get(target.id) > now - WEBCAM_RECHECK_MS))
    .sort((a, b) => (checked.get(a.id) ?? 0) - (checked.get(b.id) ?? 0))
    .slice(0, limit)
}

async function probe(url, fetchImpl) {
  try {
    const response = await fetchImpl(url, {
      redirect: 'follow',
      headers: { 'User-Agent': 'SafeToSwimLinkCheck/1.0', Accept: 'text/html,*/*;q=0.8' },
      signal: AbortSignal.timeout(15000),
    })
    await response.body?.cancel()
    if (response.ok) return { status: 'reachable', http_status: response.status, error_code: null }
    // Only a definite "removed" answer counts as gone; 403/429/5xx can be bot blocking or an outage.
    const gone = response.status === 404 || response.status === 410
    return { status: gone ? 'gone' : 'unreachable', http_status: response.status, error_code: `http_${response.status}` }
  } catch (error) {
    return { status: 'unreachable', http_status: null, error_code: error?.name === 'TimeoutError' ? 'timeout' : 'network_failed' }
  }
}

// The worst result across the page and its players decides the camera's state.
const RANK = { reachable: 0, unreachable: 1, gone: 2 }
export async function checkWebcam(target, prior, fetchImpl = globalThis.fetch, now = new Date()) {
  const results = []
  for (const url of target.urls) results.push(await probe(url, fetchImpl))
  const worst = results.reduce((a, b) => (RANK[b.status] > RANK[a.status] ? b : a), { status: 'reachable', http_status: null, error_code: null })
  const checkedAt = now.toISOString()
  const ok = worst.status === 'reachable'
  return {
    webcam_id: target.id,
    ...worst,
    checked_at: checkedAt,
    succeeded_at: ok ? checkedAt : prior?.succeeded_at ?? null,
    consecutive_failures: ok ? 0 : (prior?.consecutive_failures ?? 0) + 1,
  }
}

// Public view: only flag a camera after repeated failures, so one bad night is not shown as broken.
export function publicWebcamState(state) {
  return {
    status: state.status,
    checkedAt: state.checked_at,
    lastReachableAt: state.succeeded_at,
    consecutiveFailures: state.consecutive_failures,
    flagged: state.status === 'gone' || state.consecutive_failures >= FLAG_AFTER_FAILURES,
  }
}
