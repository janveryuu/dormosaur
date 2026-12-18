// Run with Node 24: node --test scripts/app-update.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { decideUpdate, parseRelease } from '../src/lib/app-update-core.ts'

const payload = (over = {}) => ({ android: { versionName: '1.2.0', versionCode: 3, minVersionCode: 1, downloadUrl: 'https://dormosaur.xyz/dormosaur.apk', notes: ['a', 'b', 'c', 'd', 'e'], ...over } })

test('parses the site payload and keeps at most four notes', () => {
  const r = parseRelease(payload())
  assert.equal(r.versionCode, 3)
  assert.deepEqual(r.notes, ['a', 'b', 'c', 'd'])
})

test('rejects malformed payloads and links off our own site', () => {
  for (const bad of [null, {}, { android: null }, payload({ versionCode: '3' }), payload({ minVersionCode: 1.5 }),
    payload({ downloadUrl: 'https://evil.example/dormosaur.apk' }), payload({ downloadUrl: 'http://dormosaur.xyz/dormosaur.apk' }),
    payload({ downloadUrl: 'https://dormosaur.xyz.evil.example/x' })]) {
    assert.equal(parseRelease(bad), null)
  }
})

test('current or newer installs see nothing', () => {
  const latest = parseRelease(payload())
  assert.equal(decideUpdate(3, latest, 0), null)
  assert.equal(decideUpdate(4, latest, 0), null)
  assert.equal(decideUpdate(2, null, 0), null)
  assert.equal(decideUpdate(0, latest, 0), null)
})

test('optional updates can be put off once per version', () => {
  const latest = parseRelease(payload())
  assert.deepEqual(decideUpdate(2, latest, 0), { latest, required: false })
  assert.equal(decideUpdate(2, latest, 3), null)
  // A later release shows again after "Later" on an earlier one.
  assert.deepEqual(decideUpdate(2, parseRelease(payload({ versionCode: 4 })), 3)?.required, false)
})

test('builds below the minimum must update, even after "Later"', () => {
  const latest = parseRelease(payload({ minVersionCode: 3 }))
  assert.deepEqual(decideUpdate(2, latest, 3), { latest, required: true })
})
