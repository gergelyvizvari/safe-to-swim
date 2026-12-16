import { database, hasDatabase } from '../server/supabase.js'
import { publicWebcamState } from '../server/webcamHealth.js'
import { VERIFIED_WEBCAMS } from '../shared/webcamSources.js'

// GET /api/webcams: the server's latest source-page check per listed camera.
// "reachable" means the page answered, not that the picture is live.
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  try {
    if (!hasDatabase()) return res.status(503).json({ error: 'Database not configured' })
    const listed = new Set(VERIFIED_WEBCAMS.map(webcam => webcam.id))
    const states = (await database('webcam_state?select=*')).filter(state => listed.has(state.webcam_id))
    res.setHeader('Cache-Control', 'public, max-age=600')
    return res.status(200).json({ webcams: Object.fromEntries(states.map(state => [state.webcam_id, publicWebcamState(state)])) })
  } catch {
    res.setHeader('Cache-Control', 'no-store')
    return res.status(503).json({ error: 'Webcam status unavailable' })
  }
}
