import test from 'node:test'
import assert from 'node:assert/strict'
import { approvedRooms } from '../src/eligibility.js'

// Neutral metadata fixture. No location, layout, or real door data.
const room = { id: 'fixture', revision: 'r2', doors: [{ id: 'example' }] }
const review = {
  id: room.id,
  revision: room.revision,
  decision: 'accepted',
  scope: 'eligible public interior',
  release: true,
  eligible: true,
  access: 'public',
  rights: 'cleared',
  layout: 'documented',
  evidence: ['reviewed'],
  reviewedAt: '2026-12-20',
}
const chunks = { room_fixture: { file: 'room_fixture-tested.mcl' } }
test('independent access, layout, rights, evidence and revision gates all fail closed', () => {
  const accept = (rooms = [room], rows = [review]) =>
    approvedRooms(rooms, { rooms: rows }, chunks, ['rooms_fixture.blend'], ['room_fixture-tested.mcl'])
  assert.deepEqual(accept(), [room])
  for (const change of [
    { scope: 'private exterior' },
    { release: false },
    { eligible: false },
    { access: 'staff' },
    { layout: 'inferred' },
    { evidence: [] },
    { rights: 'reference only' },
    { revision: 'r1' },
    { decision: 'closed' },
  ]) {
    assert.throws(() => accept([room], [{ ...review, ...change }]), /Unapproved/)
  }
  assert.throws(() => accept([room, room]), /Unapproved/)
  assert.throws(() => accept([room], [review, review]), /Unapproved/)
  assert.throws(() => accept([], []), /Orphan/)
})
test('stale scenes and compressed room files cannot enter the release', () => {
  assert.throws(() => approvedRooms([], null, {}, ['rooms_old.blend'], []), /scene/)
  assert.throws(() => approvedRooms([], null, {}, [], ['room_old-000.mcl']), /file/)
  assert.deepEqual(approvedRooms([], null, {}, ['rooms_car.blend', 'rooms_cockpit.blend'], []), [])
})
