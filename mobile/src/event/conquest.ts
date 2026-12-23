import { HEROES, mason, name, type Block } from './sim'

/**
 * Conquest: fifteen fortresses, easiest to hardest. Each one teaches a single new trick, then the later
 * ones combine them. Scores stay on this phone, so nothing here has to match the server.
 * `gold` is the number of shots a three-mask win takes. tests/doomosaur.mjs proves every level can be won.
 */
export type Level = {
  title: string
  /** What is new here, in a few words. */
  tip: string
  shots: number
  gold: number
  /** Which of the four powers may be used. */
  powers: number[]
  lay: (m: ReturnType<typeof mason>) => void
}
const ALL = [0, 1, 2, 3]
const up = (dy: number, every: number, from = 0) => ({ dx: 0, dy, every, from })

export const LEVELS: Level[] = [
  { title: 'First period', tip: 'Pull back and let go', shots: 3, gold: 1, powers: ALL, lay: m => {
    m.item(444, m.hall(444, 0, [0], 0, 1), 0)
  } },
  { title: 'Group work', tip: 'Two towers, one of you', shots: 3, gold: 1, powers: ALL, lay: m => {
    m.item(390, m.hall(390, 0, [0], 1, 1), 0)
    m.item(516, m.hall(516, 0, [1], 0, 1), 0)
  } },
  { title: 'Chem lab', tip: 'Green cores explode', shots: 3, gold: 1, powers: ALL, lay: m => {
    const y = m.hall(360, 0, [0, 'core', 1], 0, 1)
    m.row(402, y, [0, 0], 1)
  } },
  { title: 'Bell schedule', tip: 'The bell is worth 500', shots: 3, gold: 1, powers: ALL, lay: m => {
    m.item(366, m.hall(366, 0, [1], 1, 1), 1)
    m.belfry(504, m.hall(504, m.hall(504, m.hall(504, 0, [1], 1, 1), ['core'], 1, 1), [1], 0, 1), 0)
  } },
  { title: 'The wall', tip: 'Iron never breaks. Go over it', shots: 3, gold: 2, powers: ALL, lay: m => {
    m.wall(322, 0, 150)
    m.row(420, m.hall(420, 0, [1, 1], 1, 1), [1, 1], 1)
  } },
  { title: 'Floating units', tip: 'Ledges hang on dark magic', shots: 3, gold: 2, powers: ALL, lay: m => {
    m.hall(486, 0, [1], 1, 1)
    m.row(352, m.ledge(394, -150, 180), [1, 0], 1)
    m.belfry(544, m.hall(544, m.ledge(544, -240, 96), [1], 0, 1), 0)
  } },
  { title: 'Perfect attendance', tip: 'Shields swallow the first hit', shots: 3, gold: 2, powers: ALL, lay: m => {
    const y = m.hall(360, 0, [[1], 1, 'core'], 1, 1)
    m.item(444, m.row(402, y, [1, [0]], 1), [1])
  } },
  { title: 'Rush hour', tip: 'Time it past the gate. No Storm here', shots: 3, gold: 2, powers: [0, 2, 3], lay: m => {
    m.gate(306, 0, 120, up(-190, 260))
    const y = m.hall(402, 0, [1, 'core'], 1, 1)
    m.belfry(402, m.row(402, m.row(402, y, [1, [1]], 1), [1, [1]], 1), 0)
  } },
  { title: 'Thesis defense', tip: 'Stone takes a real beating', shots: 3, gold: 2, powers: ALL, lay: m => {
    m.wall(292, 0, 90)
    const y = m.hall(360, 0, [2, 'core', 1], 1, 2)
    m.row(402, y, [1, [1]], 1)
  } },
  { title: 'Under the roof', tip: 'Nothing falls through iron', shots: 3, gold: 2, powers: [0, 1, 3], lay: m => {
    const y = m.hall(360, 0, [1, [2], 'core'], 2, 1)
    m.row(360, y, [[1], 1, [2]], 2)
    m.belfry(500, m.ledge(444, -262, 264), 1)
  } },
  { title: 'The bunker', tip: 'Find the way in', shots: 3, gold: 2, powers: ALL, lay: m => {
    m.wall(292, 0, 90)
    const y = m.hall(360, 0, [[1], 'core', 1], 1, 1)
    m.row(360, y, [1, [1], 0], 1)
    m.ledge(486, -262, 180)
  } },
  { title: 'Two gates', tip: 'They never open together', shots: 3, gold: 2, powers: [0, 2, 3], lay: m => {
    m.gate(270, 0, 120, up(-210, 230))
    m.gate(320, -200, 120, up(200, 230))
    const y = m.hall(402, 0, [[2], 1], 2, 1)
    m.belfry(486, m.hall(402, m.row(402, y, [1, [1]], 1), [1, 'core'], 1, 1), 1)
  } },
  { title: 'Hell week', tip: 'Every class, every day', shots: 4, gold: 3, powers: ALL, lay: m => {
    m.wall(300, 0, 120)
    const y = m.hall(360, 0, [2, 'core', [2]], 2, 2)
    const z = m.row(360, y, [[1], 2, [1]], 2)
    m.belfry(444, m.hall(402, z, [1, [1]], 1, 1), 1)
  } },
  { title: 'Finals', tip: 'A gate, a roof and stone', shots: 4, gold: 3, powers: ALL, lay: m => {
    m.gate(294, 0, 120, up(-230, 200))
    const y = m.hall(360, 0, [[2], 'core', 2], 2, 2)
    m.row(360, y, [1, [1], [1]], 2)
    m.row(402, m.ledge(444, -268, 264), [[1], 1], 1)
  } },
  { title: 'The last sem', tip: 'He built this one for you', shots: 4, gold: 4, powers: ALL, lay: m => {
    m.wall(306, 0, 120)
    m.gate(262, -90, 120, up(-200, 180))
    const y = m.hall(376, 0, [2, 'core', [2]], 2, 2)
    const z = m.row(376, y, [[2], 2, 1], 2)
    m.row(376, z, [2, [1]], 2)
    m.belfry(554, m.hall(554, m.ledge(554, -285, 96), [[2]], 2, 1), 1)
  } },
]

/** A level, with the student's own classes standing in it, joined by the ones everybody dreads. Later levels bring in new champions. */
export function conquestLevel(n: number, classes: { label: string; color: number }[]): Block[] {
  const m = mason()
  LEVELS[n].lay(m)
  const own = classes.filter((c, i) => classes.findIndex(x => x.label === c.label) === i)
  const level = name(m.out, [...own, ...DREAD])
  level.filter(b => b.kind === 'class').forEach((b, i) => { b.hero = (i + n * 2) % HEROES })
  return level
}
const DREAD = ['7 AM PE', 'THESIS', 'GROUP WORK', 'FINALS', 'POP QUIZ', '3 HR LAB', 'DEFENSE', 'REPORTING', '8 AM LEC', 'MIDTERMS', 'NSTP', 'RESEARCH'].map((label, i) => ({ label, color: 1 + i % 5 }))

export const masksFor = (n: number, cleared: boolean, used: number) => !cleared ? 0 : Math.max(1, 3 - Math.max(0, used - LEVELS[n].gold))
