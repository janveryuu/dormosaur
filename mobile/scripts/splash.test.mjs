// Run with Node 24: node --test scripts/splash.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { coverScale, launchMode, poseAt, QUICK, STORY } from '../src/ui/splash-timing.ts'

test('root launches play once, then take the short path', () => {
  for (const url of [null, 'dormosaur://', 'https://example.org/', 'exp://localhost:8081/--/']) {
    assert.equal(launchMode(false, url, false), 'story')
    assert.equal(launchMode(true, url, false), 'quick')
  }
  assert.equal(STORY.intro + STORY.reveal, 3500)
  assert.ok(QUICK.intro + QUICK.reveal <= 1000)
})

test('alarm taps, deep links and authentication callbacks bypass both timelines', () => {
  for (const seen of [true, false]) {
    assert.equal(launchMode(seen, null, true), 'direct')
    for (const url of ['dormosaur://alarms', 'dormosaur://auth/callback?code=example', 'https://example.org/tasks']) {
      assert.equal(launchMode(seen, url, false), 'direct')
    }
  }
})

test('clock jumps use the correct pose and hold the cap aligned until navigation is ready', () => {
  for (const quick of [false, true]) {
    const { intro } = quick ? QUICK : STORY
    const sequence = []
    for (let ms = 0; ms <= intro; ms += 33) {
      const pose = poseAt(ms, quick)
      if (pose !== sequence.at(-1)) sequence.push(pose)
    }
    assert.deepEqual(sequence, quick ? ['sleep', 'wake', 'wave'] :
      ['sleep', 'wake', 'tip', 'jump', 'tip', 'wave', 'wink', 'wave'])
    assert.equal(poseAt(intro, quick), 'wave')
    assert.equal(poseAt(6000, quick), 'wave')
  }
})

test('the D opening clears every corner before the overlay unmounts', () => {
  for (const [width, height] of [[320, 568], [390, 844], [430, 932], [768, 1024], [540, 360]]) {
    const unit = Math.min(width * 0.59, height * 0.31, 252) * 5 / 1254
    const scale = coverScale(width, height, unit)
    assert.ok(28 * unit * scale > width)
    assert.ok(48 * unit * scale > height)
  }
})
