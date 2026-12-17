// Reports listening time to the personal study-hub. The token is ping-only: it can add listening records and nothing else.
const BASE = process.env.NEXT_PUBLIC_STUDY_HUB_URL
const TOKEN = process.env.NEXT_PUBLIC_STUDY_HUB_PING_TOKEN
const PENDING_KEY = 'study-hub-pending-v1'
const MAX_PENDING = 500
const MAX_PER_FLUSH = 20

interface Ping { pingId: string; episodeId: string; episodeTitle: string; seconds: number; at: number }

const inFlight = new Set<string>()

function readPending(): Ping[] {
  try {
    const value = JSON.parse(localStorage.getItem(PENDING_KEY) || '[]')
    return Array.isArray(value) ? value.filter(p => p && typeof p.pingId === 'string' && p.seconds > 0) : []
  } catch { return [] }
}

function writePending(list: Ping[]) {
  try {
    if (list.length) localStorage.setItem(PENDING_KEY, JSON.stringify(list.slice(-MAX_PENDING)))
    else localStorage.removeItem(PENDING_KEY)
  } catch {}
}

/** Queue a listening chunk and deliver everything queued; the server dedupes by pingId, so retries never double count. */
export function reportListening(episodeId: string, episodeTitle: string, seconds: number) {
  if (!BASE || !TOKEN || typeof window === 'undefined' || !(seconds >= 1)) return
  const ping: Ping = {
    pingId: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
    episodeId,
    episodeTitle: episodeTitle.slice(0, 120),
    seconds: Math.min(300, Math.round(seconds)),
    at: Date.now(),
  }
  const pending = [...readPending(), ping]
  writePending(pending)
  // A few per flush: a long offline backlog must not fire hundreds of keepalive requests at once
  // (the browser caps keepalive bodies in flight at 64 KB and drops the rest).
  let sent = 0
  for (const p of pending) {
    if (sent >= MAX_PER_FLUSH) break
    if (!inFlight.has(p.pingId)) { sent++; void send(p) }
  }
}

async function send(ping: Ping) {
  inFlight.add(ping.pingId)
  try {
    // text/plain keeps this a CORS "simple request": no preflight, so keepalive still fires on pagehide.
    const res = await fetch(`${BASE}/api/podcast/ping`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({ token: TOKEN, ...ping }),
      keepalive: true,
    })
    // 400: malformed, 429: the day's listening cap is reached. Neither gets better by retrying.
    if (res.ok || res.status === 400 || res.status === 429) writePending(readPending().filter(p => p.pingId !== ping.pingId))
  } catch {} finally { inFlight.delete(ping.pingId) }
}
