import Image from 'next/image'
import type { CSSProperties } from 'react'
import css from './scenes.module.css'

/** Hand-drawn for Dormosaur, in the same rounded clay as the 3D: soft light from the top left, no outlines. */
const at = (s: number, more?: Record<string, string>) => ({ '--at': `${s}s`, ...more }) as CSSProperties
const Soft = ({ id, from, to }: { id: string; from: string; to: string }) => <linearGradient id={id} x1="0" y1="0" x2="0.35" y2="1"><stop stopColor={from} /><stop offset="1" stopColor={to} /></linearGradient>
const word = { fontFamily: 'inherit', fontWeight: 700 } as const

/** A question, Dormo typing, and the gap in Maya's Thursday. */
export function AskScene() {
  return (
    <div className="relative h-full">
      <div className="absolute left-5 right-[34%] top-5 flex flex-col gap-2.5 text-[14.5px] font-medium leading-[1.35] sm:left-7 sm:top-7 sm:text-[15.5px]">
        <p className={`${css.rise} self-end rounded-[18px] rounded-br-[6px] bg-[#0E7A4A] px-4 py-2.5 text-white shadow-[0_10px_18px_-12px_#0b3f27]`} style={at(0.2)}>When am I free today?</p>
        <div className="relative">
          <p className={`${css.rise} rounded-[18px] rounded-bl-[6px] bg-white px-4 py-2.5 text-[#13241A] shadow-[0_12px_22px_-16px_#0b3f27]`} style={at(2.1)}>From 10:20 AM to 1:00 PM. That’s enough time to cook lunch.</p>
          <span className={`${css.dots} absolute left-0 top-0 flex gap-1.5 rounded-[18px] rounded-bl-[6px] bg-white px-4 py-4`}>{[0, 0.2, 0.4].map(d => <i key={d} className={`${css.dot} size-2 rounded-full bg-[#7FB99A]`} style={at(d)} />)}</span>
        </div>
        <svg viewBox="0 0 300 58" className="mt-1 w-full max-w-[330px]" role="presentation">
          <defs><Soft id="as1" from="#F9AEC2" to="#EE7F9D" /><Soft id="as2" from="#FBC57F" to="#EF9F40" /><Soft id="as3" from="#FFE07A" to="#FFC93A" /></defs>
          <rect y="8" width="300" height="30" rx="12" fill="#0E7A4A" opacity=".13" />
          <rect x="4" y="12" width="66" height="22" rx="8" fill="url(#as1)" /><rect x="194" y="12" width="82" height="22" rx="8" fill="url(#as2)" />
          <g className={css.grow}><rect x="74" y="6" width="116" height="34" rx="11" fill="url(#as3)" /><rect x="80" y="9" width="104" height="5" rx="2.5" fill="#fff" opacity=".5" /><text x="132" y="29" textAnchor="middle" fontSize="13" fill="#4A3500" style={word}>Free</text></g>
          {['9 AM', '10:20', '1 PM'].map((t, i) => <text key={t} x={[4, 74, 192][i]} y="54" fontSize="11" fill="#2D5441" style={{ ...word, fontWeight: 600 }}>{t}</text>)}
        </svg>
      </div>
      <Image src="/landing/pose/wave.webp" alt="" width={1440} height={1312} sizes="260px" className="absolute -bottom-9 -right-8 w-[46%] max-w-[270px] sm:-right-4" />
    </div>
  )
}

/** The beam finds each due date in a syllabus, and out pops a flag for it. */
export function SyllabusScene() {
  return (
    <svg viewBox="0 0 280 210" className="h-full w-full" role="presentation">
      <defs><Soft id="sy1" from="#FFFFFF" to="#F0EADB" /><Soft id="sy2" from="#FF9A7E" to="#EB6748" /><Soft id="sy3" from="#8FB6F8" to="#5F8FE6" /><Soft id="sy4" from="#7FD8A6" to="#3FAE76" /></defs>
      <ellipse cx="112" cy="201" rx="82" ry="7" fill="#7A3B12" opacity=".13" />
      <g transform="rotate(-4 100 110)"><path d="M46 22h82l30 30v132a12 12 0 0 1-12 12H46a12 12 0 0 1-12-12V34a12 12 0 0 1 12-12Z" fill="url(#sy1)" /><path d="M128 22l30 30h-20a10 10 0 0 1-10-10Z" fill="#DCD2BB" />
        <rect x="50" y="42" width="56" height="9" rx="4.500" fill="#26362C" />
        {[70, 86, 118, 150].map((y, i) => <rect key={y} x="50" y={y} width={[88, 74, 80, 66][i]} height="6" rx="3" fill="#D8D0BE" />)}
        {[[102, 74, '#F58B70'], [134, 88, '#7AA4F0'], [166, 62, '#5CC48D']].map(([y, w, c], i) => <g key={y}><rect x="50" y={y} width={w} height="7" rx="3.500" fill="#BDB49F" /><rect className={css.found} style={at(1.15 + i * 0.55)} x="46" y={Number(y) - 4} width={Number(w) + 8} height="15" rx="6" fill={String(c)} opacity=".5" /></g>)}
        <g className={css.beam}><rect x="24" y="34" width="144" height="5" rx="2.500" fill="#1FBF6B" /><rect x="34" y="16" width="124" height="20" fill="#1FBF6B" opacity=".12" /></g></g>
      {[['Quiz 1', 'sy2', 46], ['Midterm', 'sy3', 98], ['Final', 'sy4', 150]].map(([t, c, y], i) => (
        <g key={t} className={css.flag} style={at(1.35 + i * 0.55)}><rect x="182" y={Number(y) + 3} width="88" height="38" rx="13" fill="#7A3B12" opacity=".12" /><rect x="180" y={y} width="88" height="38" rx="13" fill={`url(#${c})`} /><rect x="188" y={Number(y) + 4} width="72" height="5" rx="2.500" fill="#fff" opacity=".35" /><text x="224" y={Number(y) + 25} textAnchor="middle" fontSize="15" fill="#fff" style={word}>{t}</text></g>
      ))}
    </svg>
  )
}

/** What's missing for tonight's rice hops into the bag. */
export function GroceryScene() {
  return (
    <svg viewBox="0 0 280 210" className="h-full w-full" role="presentation">
      <defs><Soft id="gr1" from="#E9BE86" to="#CF9552" /><Soft id="gr2" from="#D9A766" to="#B97F3F" /><Soft id="gr3" from="#FFF9EC" to="#F2DDBB" /><Soft id="gr4" from="#FFAE6B" to="#F07F32" /><Soft id="gr5" from="#FF8B7A" to="#DE4B3B" /></defs>
      <ellipse cx="104" cy="200" rx="78" ry="7" fill="#5B3A10" opacity=".15" />
      <g className={css.bag}>
        <path d="M44 92h120v24H44z" fill="#A87237" />
        <g className={css.drop} style={at(0.2, { '--x': '-18px' })}><path d="M76 118c-14 0-22-10-22-24s10-31 22-31 22 17 22 31-8 24-22 24Z" fill="url(#gr3)" /><ellipse cx="69" cy="80" rx="5" ry="9" fill="#fff" opacity=".8" transform="rotate(18 69 80)" /></g>
        <g className={css.drop} style={at(0.95, { '--x': '10px' })}><path d="M96 124V56" stroke="#DDF0C8" strokeWidth="9" strokeLinecap="round" /><path d="M96 74c-2-18-12-26-16-40M96 74c0-18 2-30 0-44M96 74c2-18 14-24 18-36" fill="none" stroke="#3FA76A" strokeWidth="7.500" strokeLinecap="round" /></g>
        <g className={css.drop} style={at(1.7, { '--x': '18px' })}><circle cx="128" cy="92" r="24" fill="url(#gr5)" /><path d="M128 70c-5-2-10-1-13 1 4 1 7 4 13 4s10-3 14-4c-4-2-9-3-14-1Z" fill="#3B8F57" /><ellipse cx="119" cy="84" rx="5" ry="7" fill="#fff" opacity=".45" transform="rotate(30 119 84)" /></g>
        <g className={css.drop} style={at(2.45, { '--x': '26px' })}><path d="M150 124c-2-22-3-40 4-56 9 14 10 34 8 56Z" fill="url(#gr4)" /><path d="M154 70c-6-8-8-14-6-24 5 4 7 9 7 14 3-6 7-9 12-10-1 9-5 16-13 20Z" fill="#3FA76A" /></g>
        <path d="M40 100h128l-7 88a12 12 0 0 1-12 11H59a12 12 0 0 1-12-11Z" fill="url(#gr1)" /><path d="M40 100h128l-1.500 17H41.500Z" fill="url(#gr2)" opacity=".55" />
        <path d="M80 134c0 30 48 30 48 0" fill="none" stroke="#8E5D28" strokeWidth="7" strokeLinecap="round" /><path d="M52 126l5 56" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".25" />
      </g>
      <g transform="rotate(4 224 110)"><rect x="188" y="52" width="76" height="116" rx="13" fill="#5B3A10" opacity=".1" transform="translate(3 6)" /><rect x="188" y="52" width="76" height="116" rx="13" fill="#FFFEFA" /><rect x="188" y="52" width="76" height="17" rx="8" fill="#3E9F6B" />
        {[86, 107, 128, 149].map((y, i) => <g key={y}><rect x="197" y={y - 6} width="13" height="13" rx="4" fill="#E5F3EA" /><path className={css.tick} style={at(0.85 + i * 0.75)} d={`M199.500 ${y + 0.5}l3 3.500 6-7.500`} fill="none" stroke="#1D8A53" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /><rect x="216" y={y - 2.5} width={[30, 38, 26, 34][i]} height="6" rx="3" fill="#D5DED7" /></g>)}</g>
    </svg>
  )
}

/** The signal goes, the week stays. */
export function OfflineScene() {
  return (
    <svg viewBox="0 0 280 210" className="h-full w-full" role="presentation">
      <defs><Soft id="of1" from="#2B4B3B" to="#12251B" /><Soft id="of2" from="#FFFFFF" to="#EAF3EE" /><Soft id="of3" from="#9CBEFA" to="#6C97EA" /><Soft id="of4" from="#86D9AA" to="#4DB67F" /><Soft id="of5" from="#F9AEC2" to="#EC7B9A" /><Soft id="of6" from="#FBC57F" to="#EF9F40" /></defs>
      <ellipse cx="96" cy="202" rx="62" ry="6" fill="#143A5C" opacity=".15" />
      <rect x="46" y="20" width="100" height="180" rx="21" fill="url(#of1)" /><rect x="52" y="26" width="88" height="168" rx="16" fill="url(#of2)" /><rect x="82" y="32" width="28" height="6" rx="3" fill="#12251B" />
      <rect x="62" y="48" width="38" height="8" rx="4" fill="#26362C" />
      {[['M62 68', 'of3', 62, 68, 20, 30], ['', 'of5', 86, 80, 20, 34], ['', 'of3', 110, 68, 20, 30], ['', 'of4', 62, 104, 20, 38], ['', 'of4', 110, 104, 20, 38], ['', 'of6', 86, 134, 20, 40], ['', 'of6', 110, 150, 20, 28]].map(([, c, x, y, w, h], i) => <rect key={i} className={css.stay} style={at(i * 0.07)} x={x} y={y} width={w} height={h} rx="6" fill={`url(#${c})`} />)}
      <g transform="translate(212 104)">
        {[[46, 0], [31, 0.22], [16, 0.44]].map(([r, d]) => <path key={r} className={css.lose} style={at(d)} d={`M${-r * 0.72} ${-r * 0.72}A${r * 1.02} ${r * 1.02} 0 0 1 ${r * 0.72} ${-r * 0.72}`} fill="none" stroke="#4C7FB8" strokeWidth="10" strokeLinecap="round" />)}
        <circle className={css.lose} style={at(0.6)} cy="6" r="7.500" fill="#4C7FB8" /><path className={css.cut} d="M-40 -56L40 24" stroke="#F0735B" strokeWidth="10" strokeLinecap="round" />
      </g>
      <g className={css.badge}><circle cx="146" cy="176" r="21" fill="#0E7A4A" /><circle cx="146" cy="176" r="21" fill="none" stroke="#fff" strokeWidth="4" /><path d="M136.500 176.500l6.500 7 12.500-14.500" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></g>
    </svg>
  )
}

/** Classes leave the old phone, pass through the cloud and land on the new one. */
export function BackupScene() {
  const phone = (x: number, tilt: number, old: boolean) => (
    <g transform={`rotate(${tilt} ${x + 38} 130)`}><rect x={x} y="66" width="76" height="132" rx="17" fill={old ? '#8E9AA6' : 'url(#ba1)'} /><rect x={x + 5} y="71" width="66" height="122" rx="13" fill={old ? '#E6EAEE' : '#FFFFFF'} /><rect x={x + 27} y="76" width="22" height="5" rx="2.500" fill={old ? '#8E9AA6' : '#12251B'} />{old && <path d="M20 190l16-22-6-12 18-16" transform={`translate(${x - 14} 3)`} fill="none" stroke="#A7B1BB" strokeWidth="2.500" strokeLinejoin="round" />}</g>
  )
  return (
    <svg viewBox="0 0 280 210" className="h-full w-full" role="presentation">
      <defs><Soft id="ba1" from="#2B4B3B" to="#12251B" /><Soft id="ba2" from="#FFFFFF" to="#CFE0F4" /><Soft id="ba3" from="#9CBEFA" to="#6C97EA" /><Soft id="ba4" from="#86D9AA" to="#4DB67F" /><Soft id="ba5" from="#F9AEC2" to="#EC7B9A" /></defs>
      <ellipse cx="68" cy="202" rx="44" ry="5.500" fill="#4B2B6B" opacity=".1" /><ellipse cx="212" cy="202" rx="44" ry="5.500" fill="#4B2B6B" opacity=".14" />
      {phone(30, -5, true)}{phone(174, 0, false)}
      {[['ba3', 94, 0], ['ba4', 119, 0.32], ['ba5', 144, 0.64]].map(([c, y, d]) => <rect key={c} className={css.carry} style={at(Number(d), { '--mx': '72px', '--my': `${40 - Number(y)}px`, '--tx': '144px' })} x="45" y={y} width="46" height="21" rx="7" fill={`url(#${c})`} />)}
      <g className={css.puff}><path d="M104 64a19 19 0 0 1 2-38 30 30 0 0 1 56-8 23 23 0 0 1 12 46Z" fill="#4B5F8A" opacity=".13" transform="translate(2 7)" /><path d="M104 64a19 19 0 0 1 2-38 30 30 0 0 1 56-8 23 23 0 0 1 12 46Z" fill="url(#ba2)" /><path d="M126 42l10 10 19-21" fill="none" stroke="#2FA96C" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" /></g>
    </svg>
  )
}

const ROWS = [['8:30', 'MATH 101', 'Sci Hall 204', '#7FA9F2', '#DFEAFE', '#22396B'], ['10:15', 'CHEM 120', 'Lab B-12', '#69C792', '#DDF3E6', '#1C4633'], ['3:00', 'PSY 110', 'West Wing 22', '#5FC4C6', '#D9F2F2', '#1A4447']] as const
/** Tomorrow's classes, by day and by night. The visitor flips the switch. */
export function NightScene({ dark }: { dark: boolean }) {
  return (
    <div className="absolute inset-x-5 bottom-0 top-5 sm:inset-x-auto sm:bottom-0 sm:right-7 sm:top-7 sm:w-[min(52%,330px)]">
      <div className={`h-full rounded-t-[26px] p-5 shadow-[0_-10px_40px_-18px_rgb(4_14_26/0.5)] transition-colors duration-500 ${dark ? 'bg-[#0E1A16] text-white' : 'bg-white text-[#0A1710]'}`}>
        <p className="text-[19px] font-bold tracking-[-0.02em]">Tomorrow</p>
        <ul className="mt-3 space-y-2">
          {ROWS.map(([t, c, r, bar, light, night]) => (
            <li key={c} className="relative flex items-center gap-3 overflow-hidden rounded-[14px] py-2.5 pl-4 pr-3 text-[14px] transition-colors duration-500" style={{ backgroundColor: dark ? night : light }}>
              <i className="absolute inset-y-0 left-0 w-1.5" style={{ background: bar }} /><span className="w-10 font-semibold tabular-nums">{t}</span><span className="font-bold">{c}</span><span className={`ml-auto text-[13px] max-[380px]:hidden ${dark ? 'text-white/80' : 'text-[#2D4538]'}`}>{r}</span>
            </li>
          ))}
        </ul>
        <p className={`mt-3 flex items-center gap-2.5 rounded-[14px] px-4 py-3 text-[14px] font-semibold transition-colors duration-500 ${dark ? 'bg-white/10' : 'bg-[#FFF1CC]'}`}><i className={`size-2.5 rounded-full ${dark ? 'bg-[#FFD24A]' : 'bg-[#E89A1C]'}`} />Alarm set for 8:15 AM</p>
      </div>
    </div>
  )
}
