// A room can only enter a package after a separate, affirmative public-space review.
// A closed audit row may still have an exterior stop. Stops never confer entry.
export function approvedRooms(rooms, review, chunks, sources, files) {
  const keys = new Set()
  for (const room of rooms) {
    const matches = review?.rooms?.filter((r) => r.id === room.id) || []
    const r = matches[0]
    if (
      !/^[a-z0-9_-]+$/.test(room.id) ||
      keys.has(room.id) ||
      matches.length !== 1 ||
      r.decision !== 'accepted' ||
      r.eligible !== true ||
      r.release !== true ||
      r.scope !== 'eligible public interior' ||
      r.access !== 'public' ||
      r.layout !== 'documented' ||
      r.rights !== 'cleared' ||
      !r.evidence?.length ||
      !r.reviewedAt ||
      !r.revision ||
      r.revision !== room.revision ||
      !room.doors?.length ||
      !chunks['room_' + room.id]
    )
      throw Error('Unapproved interior ' + room.id)
    keys.add(room.id)
  }
  const released = new Set([...keys].map((id) => chunks['room_' + id].file))
  for (const name of Object.keys(chunks))
    if (name.startsWith('room_') && !keys.has(name.slice(5))) throw Error('Orphan room chunk ' + name)
  for (const file of files)
    if (file.startsWith('room_') && !released.has(file)) throw Error('Unreleased room file ' + file)
  for (const src of sources) {
    const m = /^rooms_(.+)\.blend$/.exec(src)
    if (m && !['car', 'cockpit'].includes(m[1]) && !keys.has(m[1]))
      throw Error('Unreleased room scene ' + src)
  }
  return rooms
}
