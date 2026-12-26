import type { CSSProperties, ReactNode } from 'react'
import css from './splash.module.css'

/**
 * The drawings on the splash screen: the wordmark, cut into letters that can fall one at a time, and the loading trail.
 * The second o of the word is missing here. The egg takes its place.
 */

const CREAM = '#FFFCEF', INK = '#104E3F', SHADE = '#1D8262', SHINE = '#FFFDE1'

const SHAPES: Record<string, string> = {
  spike: 'M0 0C-2 -5 3 -24 11 -33C14 -37 19 -37 22 -34C30 -27 36 -8 36 0Z',
  D: 'M7 16C7 -5 26 -19 56 -19C107 -19 144 3 144 57C144 108 112 134 61 134H30C14 134 7 125 7 111V74C-13 72 -25 60 -25 42C-25 25 -12 16 7 16ZM56 30V91H64C86 91 98 80 98 58C98 37 86 30 63 30Z',
  o: 'M52 28C84 28 105 48 105 80C105 112 83 133 52 133C21 133 0 113 0 81C0 49 21 28 52 28ZM52 60C41 60 36 69 36 80C36 94 42 101 52 101C63 101 69 93 69 80C69 68 63 60 52 60Z',
  r: 'M1 49C1 36 7 30 18 30C28 30 34 35 35 44C42 33 53 27 64 29C76 30 80 38 79 49C78 60 72 65 60 65C45 65 38 72 38 86V114C38 126 31 132 19 132C7 132 1 126 1 114Z',
  m: 'M0 49C0 37 6 30 17 30C27 30 32 35 34 42C40 33 50 28 62 28C76 28 84 34 89 43C96 34 106 28 120 28C144 28 155 42 155 69V114C155 125 149 132 137 132C125 132 119 125 119 114V78C119 67 117 61 108 61C101 61 96 67 96 78V114C96 125 90 132 78 132C66 132 60 125 60 114V78C60 67 57 61 49 61C41 61 36 67 36 78V114C36 125 30 132 18 132C6 132 0 125 0 114Z',
  s: 'M44 27C65 27 85 34 85 47C85 56 79 63 70 62C63 61 55 55 44 55C38 55 35 57 35 60C35 69 87 63 87 98C87 120 70 134 43 134C22 134 0 126 0 112C0 102 7 96 16 97C24 98 32 106 45 106C51 106 54 104 54 101C54 91 2 97 2 62C2 40 20 27 44 27Z',
  a: 'M43 28C56 28 65 32 71 40C73 32 79 29 89 29C101 29 107 36 107 48V113C107 125 101 132 89 132C79 132 73 128 71 121C65 129 55 133 43 133C18 133 0 113 0 81C0 49 18 28 43 28ZM54 60C43 60 36 68 36 81C36 93 43 101 54 101C65 101 72 93 72 81C72 68 65 60 54 60Z',
  u: 'M0 48C0 36 6 29 18 29C30 29 37 36 37 48V84C37 95 41 100 50 100C60 100 66 93 66 82V48C66 36 73 29 85 29C97 29 103 36 103 48V114C103 126 97 132 86 132C76 132 70 128 68 120C61 129 51 134 38 134C14 134 0 119 0 92Z',
  tail: 'M1 49C1 36 7 30 18 30C28 30 34 35 35 44C42 33 53 27 64 29C76 30 80 38 79 49C78 60 72 65 60 65C45 65 38 72 38 86V95C83 110 114 92 139 60C144 54 152 57 151 65C144 109 107 138 61 138C48 138 39 136 29 131C14 135 1 129 1 114Z',
}

/** Numbers drawn as single fat strokes, so they come out as the same bubble lettering. Each sits in a 40 by 60 box. */
const DIGITS = [
  'M20 7C32 7 36 18 36 30S32 53 20 53S4 42 4 30S8 7 20 7Z', 'M10 15L23 7V53', 'M6 17C8 2 36 3 35 20C34 33 14 40 6 53H36', 'M7 11C16 3 34 5 33 18C32 28 22 29 18 29C25 29 36 31 35 41C34 56 14 57 5 47',
  'M27 53V7L4 39H38', 'M33 7H11L8 27C18 21 36 24 35 39C34 56 12 57 5 47', 'M29 7C14 11 5 24 5 38C5 48 12 53 20 53S35 48 35 39S28 26 20 26S7 31 5 38', 'M5 7H35C26 20 18 36 15 53',
  'M20 28C11 28 7 22 7 17S12 7 20 7S33 12 33 17S29 28 20 28C9 28 4 34 4 41S10 53 20 53S36 48 36 41S31 28 20 28Z', 'M11 53C26 49 35 36 35 22C35 12 28 7 20 7S5 12 5 21S12 34 20 34S33 29 35 22',
]

const shine = (d: string, width = 5, opacity = 0.56) => <path key={d} fill="none" d={d} stroke={SHINE} strokeWidth={width} opacity={opacity} />
const spots = (...list: [number, number, number][]) => list.map(([x, y, r]) => <circle key={x + y * 200} cx={x} cy={y} r={r} fill="#187E5D" />)

type Letter = {
  /** Where this letter is in the word, in the word's own units: left, top, width, height. */
  box: [number, number, number, number]
  /** Its shapes and where each one goes. The last is the letter itself. */
  parts: [string, string][]
  /** Which half of the word it belongs to. The two halves are stretched differently. */
  half: 'translate(50 0) scale(.94 1)' | 'translate(49 0) scale(1.055 1)'
  /** Fills small gaps in the outlines. */
  cream?: ReactNode; ink?: ReactNode
  detail: ReactNode
  /** Degrees it is turned while falling. */
  spin: number
}
const DORM = 'translate(50 0) scale(.94 1)', SAUR = 'translate(49 0) scale(1.055 1)'

const LETTERS: Letter[] = [
  {
    box: [2, -71, 205, 238], half: DORM, spin: -16, cream: <ellipse cx="62" cy="64" rx="26" ry="39" />,
    parts: [['spike', 'translate(47 -11) rotate(-17) scale(1 .833)'], ['spike', 'translate(83 -14) rotate(9) scale(1.222 1.139)'], ['spike', 'translate(114 -6) rotate(32) scale(1.056 .917)'], ['D', 'translate(0 2) rotate(-6 60 70)']],
    detail: (
      <>
        <path fill="url(#sw-belly)" d="M-23 48C-12 46 5 45 22 53C33 59 37 68 37 82V133H30C14 133 8 125 8 111V73C-10 72 -21 63 -23 48Z" />
        <path fill="none" d="M-22 50Q1 66 22 49" stroke="#103F37" strokeWidth="4.4" />
        <path fill="#FFFDE7" d="M-9 57L-4 65Q-2 68 0 65L4 57Z" stroke="#103F37" strokeWidth="2" />
        <path fill="none" d="M18 47Q23 47 25 53" stroke="#103F37" strokeWidth="3.8" />
        <ellipse cx="-11" cy="34" rx="3.9" ry="4.9" fill="#103F37" transform="rotate(25 -11 34)" />
        <g transform="translate(32 21) scale(1.03)">
          <g className={css.eye}>
            <ellipse rx="11.7" ry="15" fill="#FFFDEA" /><ellipse cx="-1" rx="8.5" ry="11.5" fill="#103833" />
            <path fill="#70B75A" d="M-8 4Q-1 12 6 4C4 12 -5 13 -8 4Z" /><circle cx="-3.7" cy="-5" r="3.3" fill="#fff" /><circle cx="3" cy="3" r="1.55" fill="#fff" />
          </g>
        </g>
        <ellipse cx="38" cy="42" rx="8" ry="4.5" fill="#FFB284" transform="rotate(-6 38 42)" />
        {shine('M15 5Q24 -11 57 -10', 6.4)}{shine('M-14 29L-10 27', 4)}{shine('M46 118L67 118', 4, 0.28)}
        {spots([109, 20, 7], [122, 34, 4.5], [103, 32, 3.5], [106, 103, 6], [119, 93, 3.2])}
      </>
    ),
  },
  { box: [175, -5, 140, 153], half: DORM, spin: 14, cream: <circle cx="206" cy="69" r="26" />, parts: [['o', 'translate(154 -12) rotate(-6 52 70)']], detail: <>{shine('M14 61Q22 42 43 39', 6)}<circle cx="54" cy="38" r="3" fill="#E3FBC5" /></> },
  { box: [286, -12, 110, 145], half: DORM, spin: -20, parts: [['r', 'translate(269 -23) rotate(-3 38 70)']], detail: <>{shine('M11 62V49Q11 40 19 40')}{shine('M48 45Q55 39 65 39', 4)}</> },
  { box: [369, -21, 181, 147], half: DORM, spin: 11, parts: [['m', 'translate(358 -30) rotate(-2 77 70)']], detail: <>{shine('M10 61V48Q10 40 18 40')}{shine('M42 47Q52 36 68 39')}{shine('M100 47Q111 35 128 40')}{spots([135, 104, 5.4], [144, 94, 3.2], [133, 90, 2.5])}</> },
  { box: [701, -18, 131, 151], half: SAUR, spin: -13, parts: [['s', 'translate(638 -26) rotate(4 44 70)']], detail: <>{shine('M14 55Q22 35 53 38', 5.5)}{shine('M13 110L19 114', 4.5, 0.36)}</> },
  { box: [804, -12, 152, 150], half: SAUR, spin: 18, cream: <circle cx="789" cy="61" r="26" />, ink: <circle cx="812" cy="22" r="10" />, parts: [['a', 'translate(735 -20) rotate(4 54 70)']], detail: <>{shine('M13 63Q21 40 41 39')}{shine('M82 48Q83 39 91 39')}</> },
  { box: [926, -1, 152, 153], half: SAUR, spin: -17, parts: [['u', 'translate(853 -9) rotate(6 51 70)']], detail: <>{shine('M10 67V47Q10 39 18 39')}{shine('M76 54V47Q76 39 84 39')}{spots([23, 103, 5], [36, 113, 3.8], [36, 103, 2.5])}</> },
  {
    box: [1043, 15, 202, 162], half: SAUR, spin: 15, ink: <circle cx="1008" cy="97" r="11" />,
    parts: [['spike', 'translate(1009 113) rotate(9) scale(1 1.083)'], ['spike', 'translate(1042 114) rotate(-12) scale(.972 .889)'], ['spike', 'translate(1070 103) rotate(-30) scale(.722 .667)'], ['tail', 'translate(963 6) rotate(6 37 70)']],
    detail: <><path fill="url(#sw-belly)" d="M36 116Q112 133 150 64C144 108 107 137 61 137C48 137 39 135 29 130Q34 125 36 116Z" />{spots([61, 109, 5], [75, 115, 3.5], [81, 106, 3])}{shine('M11 58V49Q11 39 19 39')}{shine('M48 46Q56 39 65 40', 4.5)}</>,
  },
]
export const LETTER_COUNT = LETTERS.length

/** Colours and shapes shared by every drawing below. */
export function SplashDefs() {
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <defs>
        <linearGradient id="sw-face" x2="0" y2="1"><stop offset="0" stopColor="#91E6A0" /><stop offset=".5" stopColor="#4AC485" /><stop offset="1" stopColor="#20A777" /></linearGradient>
        <linearGradient id="sw-crest" x2="0" y2="1"><stop offset="0" stopColor="#F6F48F" /><stop offset=".5" stopColor="#B2E158" /><stop offset="1" stopColor="#8ECC4D" /></linearGradient>
        <linearGradient id="sw-belly" x2="0" y2="1"><stop offset="0" stopColor="#FFFADB" /><stop offset="1" stopColor="#FFDF8D" /></linearGradient>
        <linearGradient id="sw-digit" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="60"><stop offset="0" stopColor="#FBF7A0" /><stop offset=".5" stopColor="#C6EA62" /><stop offset="1" stopColor="#86CB4C" /></linearGradient>
        {Object.entries(SHAPES).map(([k, d]) => <path key={k} id={`sw-${k}`} d={d} fillRule="evenodd" />)}
        {DIGITS.map((d, i) => <path key={d} id={`sw-n${i}`} d={d} />)}
        <path id="sw-splat" d="M6 25C-4 17 12 12 22 15C22 6 38 8 44 12C52 2 66 4 70 10C82 3 98 6 96 14C110 9 124 15 112 22C126 27 112 36 98 32C94 41 78 40 72 35C62 43 48 41 46 35C34 42 20 38 24 31C14 33 2 31 6 25Z" />
        {/* A three-toed dinosaur track, walking right. */}
        <path id="sw-print" d="M0 15C0 7 6 3 13 4C16 0 22 -4 29 -4C34 -4 35 1 31 4C28 6 26 7 24 9C30 8 37 10 41 13C43 14.5 43 15.5 41 17C37 20 30 22 24 21C26 23 28 24 31 26C35 29 34 34 29 34C22 34 16 30 13 26C6 27 0 23 0 15Z" />
      </defs>
    </svg>
  )
}

const place = ([x, y, w, h]: Letter['box']): CSSProperties => ({ left: `${x / 12.5}%`, top: `${(y + 80) / 2.7}%`, width: `${w / 12.5}%`, height: `${h / 2.7}%` })

/** One layer of one letter. The pale rims go under every letter, so a letter never gets its neighbour's rim across it. */
function Layer({ at, rim }: { at: number; rim?: boolean }) {
  const l = LETTERS[at], copy = (color: string, width: number, y = 0) => (
    <g fill={color} stroke={color} strokeWidth={width} transform={`translate(0 ${y})`}>{l.parts.map(([id, t]) => <use key={t} href={`#sw-${id}`} transform={t} />)}</g>
  )
  return (
    <div data-letter={at} className={css.letter} style={{ ...place(l.box), '--spin': `${l.spin}deg`, '--from': at < 4 ? 3 - at : at - 4, '--side': at < 4 ? -1 : 1 } as CSSProperties}>
      <svg viewBox={l.box.join(' ')} strokeLinejoin="round" strokeLinecap="round" className="block size-full overflow-visible">
        <g transform={l.half}>
          {rim ? <><g fill={CREAM}>{l.cream}</g>{copy(CREAM, 26, 7)}{copy(CREAM, 26)}</> : (
            <>
              <g fill={INK}>{l.ink}</g>{copy(INK, 13, 7)}{copy(INK, 12)}{copy(SHADE, 3, 6)}
              {l.parts.map(([id, t]) => id === 'spike'
                ? <g key={t} transform={t}><use href="#sw-spike" fill="url(#sw-crest)" />{shine('M8 -15Q11 -25 15 -28', 3.6, 0.5)}</g>
                : <g key={t} transform={t}><use href={`#sw-${id}`} fill="url(#sw-face)" />{l.detail}</g>)}
            </>
          )}
        </g>
      </svg>
    </div>
  )
}

/** Bits thrown up by a landing: sideways and upward reach, size (all in % of the word's width), and colour. */
const DROPS: [number, number, number, string][] = [[-10.5, 5, 1.6, '#4AC485'], [-7.6, 10, 1.1, '#C6EA62'], [-3.4, 14.5, 1.3, '#4AC485'], [2.6, 16, 1, '#C6EA62'], [7.4, 11, 1.3, '#4AC485'], [10.8, 6, 1.7, '#91E6A0']]
const TWIGS: [number, number, number, string][] = [[-13, 7, 2.6, '#C98A45'], [-9, 12, 2, '#6CC04A'], [-5, 9, 2.8, '#A8692F'], [5.5, 13, 2.2, '#C98A45'], [9.5, 8, 2, '#6CC04A'], [13.5, 10, 2.8, '#A8692F']]

export function Splashes({ list, className }: { list: 'drops' | 'twigs'; className?: string }) {
  return (list === 'drops' ? DROPS : TWIGS).map(([x, y, size, color]) => (
    <i key={x} className={`${css.drop} ${className ?? ''}`} style={{ '--x': x, '--y': y, '--size': size, background: color } as CSSProperties} />
  ))
}

export function Word() {
  const all = LETTERS.map((_, i) => i)
  return (
    <div className={css.word}>
      {LETTERS.map(({ box: [x, y, w, h] }, i) => (
        <div key={x} data-letter={i} className={css.ground} style={{ left: `${(x + w / 2) / 12.5}%`, top: `${(y + h + 62) / 2.7}%`, '--w': w / 12.5 } as CSSProperties}>
          <i className={css.shade} />
          <svg viewBox="0 0 120 44" className={css.splat} strokeLinejoin="round">
            <use href="#sw-splat" fill={CREAM} stroke={CREAM} strokeWidth="13" /><use href="#sw-splat" fill="#3DBA7C" stroke={INK} strokeWidth="5.5" />
            <path d="M34 18Q50 11 66 15" fill="none" stroke={SHINE} strokeWidth="3.4" strokeLinecap="round" opacity=".6" />
          </svg>
          <Splashes list="drops" />
        </div>
      ))}
      {all.map(i => <Layer key={i} at={i} rim />)}
      {all.map(i => <Layer key={i} at={i} />)}
    </div>
  )
}

/** How many prints the trail has. */
export const STEPS = 12
const NUMBER: [string, number, string][] = [[CREAM, 35, 'translate(0 2)'], [INK, 26, 'translate(0 3)'], [INK, 25, ''], ['#5E9F3B', 15.5, 'translate(0 2.6)'], ['url(#sw-digit)', 15, '']]

/** The loading readout: prints appear across the grass and the number walks along with them. The splash moves it. */
export function Trail() {
  return (
    <div aria-hidden className={css.trail}>
      <div data-p className={css.walker}>
        <svg data-walker viewBox="-21 -20 224 100" className="block w-full overflow-visible" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <g data-number transform="translate(-47 0)">
            {NUMBER.map(([color, width, move], i) => (
              <g key={i} stroke={color} strokeWidth={width} transform={move || undefined}>
                {[0, 1, 2].map(n => <use key={n} data-digit={n} href="#sw-n0" x={n * 47} visibility={n < 2 ? 'hidden' : undefined} />)}
                <path d="M176 9L154 51" strokeWidth={width - 5} /><circle cx="152" cy="17" r="6.5" strokeWidth={width - 5} /><circle cx="178" cy="43" r="6.5" strokeWidth={width - 5} />
              </g>
            ))}
            <g stroke={SHINE} strokeWidth="3.4" opacity=".75" strokeDasharray="13 999" transform="translate(-2.5 -3)">
              {[0, 1, 2].map(n => <use key={n} data-digit={n} href="#sw-n0" x={n * 47} visibility={n < 2 ? 'hidden' : undefined} />)}
            </g>
          </g>
        </svg>
      </div>
      <div className={css.prints}>
        {Array.from({ length: STEPS }, (_, i) => (
          <svg key={i} viewBox="-7 -11 57 52" className={css.step} style={{ translate: `0 ${i % 2 ? 34 : -20}%`, rotate: `${i % 2 ? 9 : -9}deg` }}>
            <use href="#sw-print" className={css.dent} />
            <g data-step className={css.print}><use href="#sw-print" fill={CREAM} stroke={CREAM} strokeWidth="12" /><use href="#sw-print" fill={INK} stroke={INK} strokeWidth="6" /><use href="#sw-print" fill="url(#sw-crest)" /></g>
          </svg>
        ))}
      </div>
      <p data-says className={css.says}>Warming up the egg</p>
    </div>
  )
}
