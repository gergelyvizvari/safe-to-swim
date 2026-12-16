import { database, hasDatabase } from '../server/supabase.js'
import { checkWebcam, dueWebcams, webcamTargets } from '../server/webcamHealth.js'
import { authorized } from './source-checks.js'

// Cron-only: checks up to 10 cameras not seen for 20 hours, so the whole list is
// spread over the day instead of hitting every operator at once.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  if (!authorized(req.headers.authorization, process.env.CRON_SECRET)) return res.status(401).json({ error: 'Unauthorized' })
  try {
    if (!hasDatabase()) return res.status(503).json({ error: 'Database not configured' })
    const states = await database('webcam_state?select=*')
    const prior = new Map(states.map(state => [state.webcam_id, state]))
    const due = dueWebcams(webcamTargets(), states)
    const updates = await Promise.all(due.map(target => checkWebcam(target, prior.get(target.id))))
    if (updates.length) await database('webcam_state?on_conflict=webcam_id', { method: 'POST', body: updates, prefer: 'resolution=merge-duplicates' })
    return res.status(200).json({ checked: updates.length, results: updates.map(({ webcam_id, status, consecutive_failures }) => ({ webcam: webcam_id, status, consecutiveFailures: consecutive_failures })) })
  } catch { return res.status(503).json({ error: 'Webcam checks failed' }) }
}
