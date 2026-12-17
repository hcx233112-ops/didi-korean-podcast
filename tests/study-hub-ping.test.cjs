require('./register-ts.cjs')
const test = require('node:test')
const assert = require('node:assert/strict')

process.env.NEXT_PUBLIC_STUDY_HUB_URL = 'https://hub.test'
process.env.NEXT_PUBLIC_STUDY_HUB_PING_TOKEN = 'ping'
const store = new Map()
global.window = {}
global.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) }
const { reportListening } = require('../lib/study-hub-ping.ts')
const flush = () => new Promise(r => setTimeout(r, 0))

test('failed pings stay queued and are resent with the same pingId; delivered ones are dropped', async () => {
  const bodies = []
  let online = false
  global.fetch = async (url, init) => {
    assert.equal(url, 'https://hub.test/api/podcast/ping')
    assert.match(init.headers['Content-Type'], /^text\/plain/)
    bodies.push(JSON.parse(init.body))
    if (!online) throw new Error('offline')
    return { ok: true, status: 200 }
  }
  reportListening('ep1', 'Episode 1', 15.4)
  await flush()
  assert.equal(JSON.parse(store.get('study-hub-pending-v1')).length, 1)

  online = true
  reportListening('ep1', 'Episode 1', 16)
  await flush()
  assert.equal(store.has('study-hub-pending-v1'), false)
  assert.equal(bodies.length, 3)
  assert.equal(bodies[0].pingId, bodies[1].pingId)
  assert.notEqual(bodies[1].pingId, bodies[2].pingId)
  assert.deepEqual(bodies.map(b => b.seconds), [15, 15, 16])
  assert.equal(bodies[0].token, 'ping')
})
