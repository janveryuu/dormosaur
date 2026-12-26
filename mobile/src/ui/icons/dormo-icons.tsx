import type { ReactNode } from 'react'
import Svg, { Circle, G, Path, Rect } from 'react-native-svg'
import { useTheme, type Palette } from '@/design/theme'

/**
 * One two-tone set for the whole app, on a 24 grid: a main tone and a quieter one worked out from it.
 * Many shapes come from Shipbits (https://shipbits.dev, MIT, © 2026 Jansen Cadorna, see SHIPBITS-LICENSE.txt).
 * The rest are drawn for Dormosaur in the same style.
 */
export type DuoIcon = (p: { size?: number; color?: string; /** Overrides the quieter tone. */ quiet?: string }) => ReactNode

function rgb(color: string) {
  if (color[0] !== '#') return (color.match(/[\d.]+/g) ?? ['0', '0', '0']).slice(0, 3).map(Number)
  const hex = color.length === 4 ? [...color.slice(1)].map(x => x + x).join('') : color.slice(1)
  return [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16))
}

/** The quieter tone: the main one mixed halfway into what it most likely sits on. */
function soften(color: string, c: Palette) {
  const a = rgb(color)
  const pale = (a[0] * 0.3 + a[1] * 0.59 + a[2] * 0.11) > 150
  const night = c.scheme === 'dark'
  const under = rgb(color === c.onGreen ? c.jewel : pale ? (night ? c.card : c.greenInk) : night ? c.jewel : '#FFFFFF')
  const keep = night && !pale ? 0.62 : 0.46
  return `rgb(${a.map((v, i) => Math.round(v * keep + under[i] * (1 - keep))).join(',')})`
}

const duo = (draw: (a: string, b: string) => ReactNode): DuoIcon => function Duo({ size = 26, color, quiet }) {
  const { c } = useTheme()
  const main = color ?? c.green
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">{draw(main, quiet ?? soften(main, c))}</Svg>
}
const Line = ({ d, color, w = 2 }: { d: string; color: string; w?: number }) => <Path d={d} stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />

// ─── Places and tools ────────────────────────────────────────────────────────

export const HomeTab = duo((a, b) => <>
  <Path d="M4 10.14c0-.71.37-1.37.99-1.72l5.92-3.45a2 2 0 0 1 2-.01l6.07 3.46c.63.36 1.02 1.02 1.02 1.74V17.5a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5z" fill={a} />
  <Path d="M9.25 13.46a2.75 2.75 0 0 1 5.5 0V20h-5.5z" fill={b} />
  <Line d="M2.9 9.9l8-5.2a2 2 0 0 1 2.2 0l8 5.2" color={b} w={1.7} />
</>)

export const CalendarTab = duo((a, b) => <>
  <Rect x="4.7" y="2.3" width="2.2" height="4" rx="1.1" fill={a} /><Rect x="17.1" y="2.3" width="2.2" height="4" rx="1.1" fill={a} />
  <Rect x="2.6" y="4.5" width="18.8" height="16.7" rx="3" fill={a} />
  <Path d="M2.6 7.5a3 3 0 0 1 3-3h12.8a3 3 0 0 1 3 3v1H2.6z" fill={b} />
  {[11, 14.6].map(y => [5.7, 9.3, 12.9, 16.5].map(x => <Rect key={`${x}-${y}`} x={x} y={y} width="1.9" height="1.9" rx="0.6" fill={b} />))}
  <Rect x="5.7" y="18" width="5.5" height="1.1" rx="0.55" fill={b} />
</>)

export const KitchenTab = duo((a, b) => <>
  <Path d="M6.4 15.8v-3A4.6 4.6 0 0 1 7.2 4.2a5.9 5.9 0 0 1 9.6 0 4.6 4.6 0 0 1 .8 8.6v3z" fill={a} />
  <Line d="M9.8 11.6v2M14.2 11.6v2" color={b} w={1.6} />
  <Rect x="6" y="16.6" width="12" height="4.8" rx="1.8" fill={b} />
</>)

export const SettingsTab = duo((a, b) => <>
  <Path d="M9.41 3.52c1.14-2 4.03-2 5.17 0a3 3 0 0 0 2.6 1.5c2.3-.01 3.74 2.49 2.58 4.48a3 3 0 0 0 0 2.99c1.16 1.99-.28 4.49-2.58 4.48a3 3 0 0 0-2.6 1.5c-1.14 2-4.03 2-5.17 0a3 3 0 0 0-2.6-1.5c-2.300.01-3.74-2.49-2.58-4.48a3 3 0 0 0 0-2.99C3.07 7.51 4.51 5.01 6.81 5.02a3 3 0 0 0 2.6-1.5z" fill={a} transform="translate(0 1)" />
  <Circle cx="12" cy="12" r="4.7" fill={b} /><Circle cx="12" cy="12" r="2" fill={a} />
</>)

const Board = ({ a, b, children }: { a: string; b: string; children: ReactNode }) => <>
  <Rect x="4" y="4.2" width="16" height="17.4" rx="2.8" fill={a} />
  <Path fillRule="evenodd" d="M9.5 3.7a2.58 2.58 0 0 1 5 0h1.25c.83 0 1.500.67 1.5 1.5V7a1 1 0 0 1-1 1h-8.5a1 1 0 0 1-1-1V5.2c0-.83.67-1.5 1.5-1.5zM12.7 3.95a.7.7 0 1 0-1.4 0 .7.7 0 1 0 1.4 0z" fill={b} />
  {children}
</>
export const TasksIcon = duo((a, b) => <Board a={a} b={b}><Line d="M8.2 14.4l2.7 2.7 5-5.3" color={b} w={2.2} /></Board>)
export const PasteIcon = duo((a, b) => <Board a={a} b={b}><Rect x="7.8" y="11" width="8.4" height="1.9" rx="0.95" fill={b} /><Rect x="7.8" y="15" width="5.55" height="1.9" rx="0.95" fill={b} /></Board>)

export const AlarmIcon = duo((a, b) => <>
  <Circle cx="5.5" cy="5.6" r="3.2" fill={b} /><Circle cx="18.5" cy="5.6" r="3.2" fill={b} />
  <Line d="M6.2 19.4l-1.5 1.9M17.8 19.4l1.5 1.9" color={b} w={2.2} />
  <Circle cx="12" cy="12.9" r="8.5" fill={a} />
  <Line d="M12 8.6v4.5l2.9 1.9" color={b} w={1.9} />
</>)

export const TimerGlyph = duo((a, b) => <>
  <Path d="M9.18 3.79c-.16-.7.27-1.390.86-1.39h3.91c.59 0 1.020.690.86 1.39l-.190.84c-.090.36-.310.64-.6.75-.17.07-.350.02-.53-.02a6 6 0 0 0-2.99 0c-.18.04-.360.09-.540.02-.28-.11-.5-.39-.59-.75z" fill={b} />
  <Path d="M17.41 6.29a1.49 1.49 0 0 1 2.11 2.11l-.120.12c-.17.17-.450.11-.56-.09-.34-.65-.73-1.04-1.48-1.45-.2-.12-.25-.39-.08-.55z" fill={b} />
  <Circle cx="12" cy="13.9" r="8.1" fill={a} /><Line d="M12 9.6v4.3l2.7 2.6" color={b} w={1.7} />
</>)

export const ClockGlyph = duo((a, b) => <><Circle cx="12" cy="12" r="9.5" fill={a} /><Line d="M12 6.7V12l3.5 2.3" color={b} w={2.1} /></>)
export const TimeIcon = ClockGlyph

export const WidgetsIcon = duo((a, b) => <>
  <Rect x="3" y="3" width="8.3" height="8.3" rx="2.5" fill={a} /><Rect x="12.7" y="3" width="8.3" height="8.3" rx="2.5" fill={b} />
  <Rect x="3" y="12.7" width="8.3" height="8.3" rx="2.5" fill={b} /><Rect x="12.7" y="12.7" width="8.3" height="8.3" rx="2.5" fill={a} />
</>)

export const ScanIcon = duo((a, b) => <>
  <Rect x="6.3" y="5.3" width="11.4" height="13.4" rx="2.2" fill={b} />
  <Line d="M3 7.4V6a3 3 0 0 1 3-3h1.4M16.6 3H18a3 3 0 0 1 3 3v1.4M21 16.6V18a3 3 0 0 1-3 3h-1.4M7.4 21H6a3 3 0 0 1-3-3v-1.4" color={a} w={2.2} />
  <Line d="M4 12h16" color={a} w={2.2} />
</>)
export const ScanGlyph = ScanIcon

export const CopilotIcon = duo((a, b) => <>
  <Path d="M8.35 9.2c0-2.24 1.78-4.05 4-4.05h5.35a4.5 4.5 0 0 1 4.5 4.5v7.2l.55 2.95c.130.72-.62 1.24-1.250.86l-3.35-2.01h-5.8a4 4 0 0 1-4-4z" fill={b} />
  <Path d="M1.9 7.15a4.5 4.5 0 0 1 4.5-4.5h6.1a4.5 4.5 0 0 1 4.5 4.5v4.3a4.5 4.5 0 0 1-4.5 4.5H8.1l-3.9 3c-.630.48-1.48-.09-1.28-.87l.68-2.86a4.46 4.46 0 0 1-1.7-3.52z" fill={a} />
  <Circle cx="6.15" cy="9.3" r="1.05" fill={b} /><Circle cx="9.45" cy="9.3" r="1.05" fill={b} /><Circle cx="12.75" cy="9.3" r="1.05" fill={b} />
</>)

export const CameraIcon = duo((a, b) => <>
  <Path d="M3 8.5v-.9A1.6 1.6 0 0 1 4.6 6h2.18l1.3-2a2.1 2.1 0 0 1 1.76-.95h4.02c.7 0 1.360.35 1.750.93L17 6h2.4A1.6 1.6 0 0 1 21 7.6v.9z" fill={b} />
  <Rect x="1.8" y="7.4" width="20.4" height="13.25" rx="2.7" fill={a} />
  <Circle cx="11.6" cy="13.8" r="4.6" fill={b} /><Circle cx="11.6" cy="13.8" r="2.45" fill={a} /><Rect x="17.5" y="9.35" width="2.5" height="1.55" rx="0.77" fill={b} />
</>)

export const PhotoIcon = duo((a, b) => <>
  <Rect x="2.4" y="3.8" width="19.2" height="16.4" rx="3.2" fill={a} />
  <Circle cx="7.7" cy="8.9" r="1.9" fill={b} />
  <Path d="M4.9 17.7l3.7-4a1.3 1.3 0 0 1 1.9 0l1.4 1.5 3-3.6a1.3 1.3 0 0 1 2 0l2.8 4.1c.6.9 0 2-1 2H4.9z" fill={b} />
</>)

export const FileIcon = duo((a, b) => <>
  <Rect x="4" y="3" width="16" height="15" rx="2.2" fill={b} />
  <Rect x="6.2" y="4.7" width="11.6" height="1.5" rx="0.75" fill={a} /><Rect x="6.2" y="7.3" width="5.6" height="1.5" rx="0.75" fill={a} />
  <Path d="M2 13a2 2 0 0 1 2-2h7.27l1.15-2A2 2 0 0 1 14.16 8H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z" fill={a} />
</>)

export const PencilIcon = duo((a, b) => <>
  <Path d="M9.01 8.15a1 1 0 0 1 .75-.82l7.55-1.91a1 1 0 0 1 1.250.97V14a1 1 0 0 1-.670.94L9.03 18.1a1 1 0 0 1-1.32-1.09z" fill={a} />
  <Circle cx="13.89" cy="10.9" r="1.59" fill={b} />
  <Rect x="15.07" y="2.84" width="8.74" height="4" rx="1" transform="rotate(40.13 15.07 2.84)" fill={b} />
  <Rect x="13.34" y="10.58" width="1.3" height="9.03" rx="0.65" transform="rotate(40.13 13.34 10.58)" fill={b} />
  <Rect x="2.8" y="18.6" width="6" height="1.5" rx="0.75" fill={b} />
</>)

export const WallpaperIcon = duo((a, b) => <>
  <Rect x="5.3" y="1.9" width="13.4" height="20.2" rx="3.4" fill={a} />
  <Rect x="10" y="4" width="4" height="1.2" rx="0.6" fill={b} />
  <Rect x="7.6" y="7" width="8.8" height="5" rx="1.4" fill={b} /><Rect x="7.6" y="13.6" width="8.8" height="1.8" rx="0.9" fill={b} /><Rect x="7.6" y="16.8" width="5.4" height="1.8" rx="0.9" fill={b} />
</>)

export const CrownIcon = duo((a, b) => <>
  <Path d="M2.9 8c-.2-1 .9-1.7 1.7-1.1l3.5 2.5 2.8-5.5a1.2 1.2 0 0 1 2.2 0l2.8 5.5 3.5-2.5c.8-.6 1.900.1 1.7 1.1l-1.8 8.7H4.7z" fill={a} />
  <Circle cx="12" cy="12.9" r="1.7" fill={b} /><Rect x="4.6" y="17.9" width="14.8" height="3.1" rx="1.55" fill={b} />
</>)

export const HelpIcon = duo((a, b) => <>
  <Circle cx="12" cy="12" r="9.7" fill={a} />
  <Line d="M9.2 9.5a2.9 2.9 0 1 1 4.4 2.5c-1 .6-1.6 1.1-1.6 2" color={b} w={2} /><Circle cx="12" cy="17.2" r="1.3" fill={b} />
</>)
export const QuizGlyph = HelpIcon

export const FeedbackIcon = duo((a, b) => <>
  <Path d="M6.1 12.7l3.5-.65 1.6 6.2a1.75 1.75 0 0 1-1.2 2.11l-.550.16a1.7 1.7 0 0 1-2.1-1.22z" fill={b} />
  <Path d="M4.75 8.45h2.7c3.35 0 6.18-1.85 9.02-4.180.67-.55 1.68-.06 1.680.81v12.38c0 .87-.99 1.36-1.670.82-2.8-2.23-5.7-3.91-9.03-3.91h-2.7a2.5 2.5 0 0 1-2.5-2.5v-.92a2.5 2.5 0 0 1 2.5-2.5z" fill={a} />
  <Rect x="16.5" y="3.4" width="2.45" height="15.8" rx="1.22" fill={b} /><Line d="M21 9.05q1.35 2.2 0 4.4" color={b} w={1.55} />
</>)

export const PrivacyIcon = duo((a, b) => <>
  <Path d="M11.3 2.3a2 2 0 0 1 1.4 0l6.3 2.3c.8.3 1.3 1 1.3 1.9v4.9c0 4.9-3.3 8.5-7.6 10.2a2 2 0 0 1-1.4 0C7 19.9 3.7 16.3 3.7 11.4V6.5c0-.9.5-1.6 1.3-1.9z" fill={a} />
  <Line d="M8.3 12l2.6 2.6 4.9-5.2" color={b} w={2.2} />
</>)

export const HeartIcon = duo((a, b) => <>
  <Path d="M12 20.7c-.5 0-.9-.2-1.3-.5C6.5 16.8 2.4 13.3 2.4 8.9A5.2 5.2 0 0 1 12 6.2a5.2 5.2 0 0 1 9.6 2.7c0 4.4-4.1 7.9-8.3 11.3-.4.3-.8.5-1.300.5z" fill={a} />
  <Line d="M5.9 9.3a2.3 2.3 0 0 1 1.9-2.4" color={b} w={1.8} />
</>)

export const LogoutIcon = duo((a, b) => <>
  <Rect x="3" y="2.8" width="11" height="18.4" rx="3" fill={b} /><Line d="M9.6 12h10.8M16.9 8.3l3.7 3.7-3.7 3.7" color={a} w={2.4} />
</>)

export const MailIcon = duo((a, b) => <>
  <Rect x="2" y="4.5" width="20" height="15.5" rx="2.6" fill={a} />
  <Path d="M3 7.5v-.4C3 6.2 3.7 5.5 4.6 5.5h14.8c.9 0 1.600.7 1.6 1.6v.4l-7.74 6.17a2 2 0 0 1-2.52 0z" fill={b} />
</>)

export const LockGlyph = duo((a, b) => <>
  <Line d="M7.15 10.5V7.85a4.85 4.85 0 0 1 9.7 0v2.65" color={b} w={2.7} />
  <Rect x="3.75" y="9.25" width="16.5" height="12.2" rx="2.8" fill={a} />
  <Path d="M13.9 14.1a1.9 1.9 0 1 0-2.96 1.58l-.36 2.02c-.060.360.210.680.570.68h1.7c.36 0 .63-.320.57-.68l-.36-2.02c.51-.340.84-.920.84-1.58z" fill={b} />
</>)

export const KeyIcon = duo((a, b) => <>
  <Path d="M12.95 9.2L16 12.25l-8.2 8.2c-.310.31-.730.48-1.170.48H3.45a.8.8 0 0 1-.8-.8v-2.05c0-.420.17-.830.47-1.13l2.09-2.09h1.95v-1.95h1.95v-1.65z" fill={b} />
  <Path fillRule="evenodd" d="M21.8 7.95a5.95 5.95 0 1 1-11.9 0 5.95 5.95 0 1 1 11.9 0zm-2.95-1.3a1.65 1.65 0 1 0-3.3 0 1.65 1.65 0 1 0 3.3 0z" fill={a} />
</>)

export const ReceiptIcon = duo((a, b) => <>
  <Path d="M4.6 5A2.5 2.5 0 0 1 7.1 2.5h9.8A2.5 2.5 0 0 1 19.4 5v15.4c0 .8-.9 1.3-1.600.8l-1.2-.8a1 1 0 0 0-1.2 0l-2.2 1.5a2 2 0 0 1-2.4 0l-2.2-1.5a1 1 0 0 0-1.2 0l-1.200.8c-.7.5-1.6 0-1.6-.8z" fill={a} />
  <Rect x="7.8" y="6.5" width="8.4" height="1.9" rx="0.95" fill={b} /><Rect x="7.8" y="10.3" width="8.4" height="1.9" rx="0.95" fill={b} /><Rect x="7.8" y="14.1" width="4.6" height="1.9" rx="0.95" fill={b} />
</>)

export const DoneIcon = duo((a, b) => <><Circle cx="12" cy="12" r="9.7" fill={a} /><Line d="M7.5 12.3l3.1 3.1 6-6.5" color={b} w={2.5} /></>)
export const CancelIcon = duo((a, b) => <><Circle cx="12" cy="12" r="9.7" fill={a} /><Line d="M8.7 8.7l6.6 6.6M15.3 8.7l-6.6 6.6" color={b} w={2.4} /></>)
export const AlertGlyph = duo((a, b) => <><Circle cx="12" cy="12" r="9.7" fill={a} /><Line d="M12 7v5.7" color={b} w={2.5} /><Circle cx="12" cy="16.7" r="1.5" fill={b} /></>)

// ─── Campus life ─────────────────────────────────────────────────────────────

export const StudyIcon = duo((a, b) => <>
  <Path d="M4 6a3.5 3.5 0 0 1 3.5-3.5H18a2 2 0 0 1 2 2V19.5a2 2 0 0 1-2 2H7A3 3 0 0 1 4 18.5z" fill={a} />
  <Path d="M7.2 2.5h4.2v6.3c0 .6-.6.9-1 .5L9.3 8.2 8.2 9.3c-.4.4-1 .1-1-.5z" fill={b} />
  <Path d="M7.42 17.2H20v2.9H7.42a1.45 1.45 0 0 1 0-2.9z" fill={b} />
</>)
export const BookGlyph = StudyIcon

export const DinnerIcon = duo((a, b) => <>
  <Line d="M8.3 2.9c-1.2 1.4 1.2 2.4 0 4M12.3 2.9c-1.2 1.4 1.2 2.4 0 4M16.3 2.9c-1.2 1.4 1.2 2.4 0 4" color={b} w={1.7} />
  <Path d="M3.3 11.5h17.4c-.3 4.2-2.5 7.2-5.6 8.5v.2c0 .7-.6 1.3-1.3 1.3h-3.6c-.7 0-1.3-.6-1.3-1.3V20c-3.1-1.3-5.3-4.3-5.6-8.5z" fill={a} />
  <Rect x="2" y="9.7" width="20" height="2.9" rx="1.45" fill={b} />
</>)
export const BowlGlyph = DinnerIcon

export const FreeIcon = duo((a, b) => <>
  <Path d="M5.19 7.18A2 2 0 0 1 7.19 5h9.61a2 2 0 0 1 2 2.18l-1.19 13a2 2 0 0 1-2 1.82H8.38a2 2 0 0 1-2-1.82z" fill={a} />
  <Path d="M8.66 2h6.67C16.8 2 18 3.19 18 4.66V5a2 2 0 0 1 2 2 1 1 0 0 1-1 1H5a1 1 0 0 1-1-1 2 2 0 0 1 2-2v-.34C6 3.19 7.19 2 8.66 2z" fill={b} />
  <Path d="M5.69 12.5h12.62l-.39 4.2H6.08z" fill={b} />
</>)

export const HangoutIcon = duo((a, b) => <>
  <Circle cx="16.7" cy="8.2" r="3.4" fill={b} /><Path d="M15.4 12.9c3.9-.3 7 1.5 7 4.5 0 1.1-.9 1.9-2 1.9h-5z" fill={b} />
  <Circle cx="8.7" cy="8.3" r="4" fill={a} /><Path d="M1.6 18.5c0-3.3 3.2-5.2 7.1-5.2s7.1 1.9 7.1 5.2c0 1.2-.9 2-2.1 2h-10c-1.2 0-2.1-.8-2.1-2z" fill={a} />
</>)

export const InviteIcon = duo((a, b) => <>
  <Circle cx="9.4" cy="7.7" r="4.5" fill={a} /><Path d="M1.8 19.3c0-3.5 3.3-5.6 7.6-5.6s7.6 2.1 7.6 5.6c0 1.2-.9 2-2.1 2h-11c-1.2 0-2.1-.8-2.1-2z" fill={a} />
  <Line d="M19 6.3v6.4M15.8 9.5h6.4" color={b} w={2.4} />
</>)
export const AddFriendGlyph = InviteIcon

export const TeacherGlyph = duo((a, b) => <>
  <Circle cx="12" cy="12" r="10" fill={a} /><Path d="M4.66 18.79a9 9 0 0 1 14.68 0 10 10 0 0 1-14.68 0z" fill={b} /><Circle cx="12" cy="9.8" r="4" fill={b} />
</>)

export const SchoolIcon = duo((a, b) => <>
  <Rect x="4.8" y="9.4" width="2.7" height="8.6" fill={b} /><Rect x="10.65" y="9.4" width="2.7" height="8.6" fill={b} /><Rect x="16.5" y="9.4" width="2.7" height="8.6" fill={b} />
  <Path d="M11 2.7a2.2 2.2 0 0 1 2 0l8.1 4.3c1.300.7.8 2.7-.7 2.7H3.6c-1.5 0-2-2-.7-2.7z" fill={a} />
  <Rect x="2.5" y="17.7" width="19" height="3.4" rx="1.6" fill={a} /><Circle cx="12" cy="6.5" r="1.2" fill={b} />
</>)

export const DormIcon = duo((a, b) => <>
  <Rect x="2" y="4.4" width="2.7" height="16" rx="1.35" fill={b} /><Rect x="19.3" y="14" width="2.7" height="6.4" rx="1.35" fill={b} />
  <Rect x="5.9" y="7.8" width="6.4" height="4.6" rx="1.9" fill={b} />
  <Path d="M3.3 12.2h14.9a3.8 3.8 0 0 1 3.8 3.8v1.7H3.3z" fill={a} />
</>)

export const CommuteIcon = duo((a, b) => <>
  <Rect x="5" y="16" width="3.4" height="5.6" rx="1.5" fill={b} /><Rect x="15.6" y="16" width="3.4" height="5.6" rx="1.5" fill={b} />
  <Rect x="3.2" y="2.7" width="17.6" height="16.4" rx="3.6" fill={a} />
  <Rect x="5.6" y="6" width="12.8" height="5.7" rx="1.5" fill={b} /><Circle cx="7.3" cy="15.3" r="1.25" fill={b} /><Circle cx="16.7" cy="15.3" r="1.25" fill={b} />
</>)

export const ChangesGlyph = duo((a, b) => <>
  <Rect x="4.7" y="2.3" width="2.2" height="4" rx="1.1" fill={a} /><Rect x="17.1" y="2.3" width="2.2" height="4" rx="1.1" fill={a} />
  <Rect x="2.6" y="4.5" width="18.8" height="16.7" rx="3" fill={a} /><Path d="M2.6 7.5a3 3 0 0 1 3-3h12.8a3 3 0 0 1 3 3v1H2.6z" fill={b} />
  <Line d="M7.8 14.8h8M13.2 11.9l2.9 2.9-2.9 2.9" color={b} w={2} />
</>)
export const ClassChangeIcon = ChangesGlyph

export const RoomIcon = duo((a, b) => <>
  <Path d="M4.3 5.2a2.7 2.7 0 0 1 2.7-2.7h10a2.7 2.7 0 0 1 2.7 2.7v15H4.3z" fill={b} />
  <Rect x="6.9" y="5" width="10.2" height="15.6" rx="1.3" fill={a} /><Circle cx="14.4" cy="13" r="1.2" fill={b} />
  <Rect x="2" y="19.4" width="20" height="2.3" rx="1.15" fill={a} />
</>)

export const OnlineIcon = duo((a, b) => <>
  <Rect x="3.6" y="3.7" width="16.8" height="12.6" rx="2.5" fill={a} />
  <Path d="M10 7.8c0-.6.7-1 1.2-.7l3.5 2.2c.500.300.5 1 0 1.3l-3.5 2.2c-.5.3-1.2 0-1.2-.7z" fill={b} />
  <Rect x="1.7" y="17.4" width="20.6" height="2.9" rx="1.45" fill={b} />
</>)

export const PinGlyph = duo((a, b) => <>
  <Rect x="5" y="16.6" width="14" height="5" rx="2.5" fill={b} />
  <Path d="M19 9c0 3.5-3.2 7.6-5.7 10.3a1.8 1.8 0 0 1-2.6 0C8.2 16.6 5 12.5 5 9a7 7 0 0 1 14 0z" fill={a} /><Circle cx="12" cy="8.9" r="2.8" fill={b} />
</>)

export const FlagGlyph = duo((a, b) => <>
  <Path d="M12.5 6.6c2.800.7 5.15 1.2 7.85-.050.65-.3 1.230.370.860.96l-1.95 3.1 2.02 2.78c.320.450.06 1.08-.48 1.2-3.130.7-5.84-.03-8.3-.78z" fill={b} />
  <Path d="M5.7 4.6c3.64-2.23 6.75-2.25 9.87-.820.540.250.880.790.88 1.39v7.08c0 .64-.69 1.02-1.250.74-3.09-1.55-5.93-1.32-9.500.72z" fill={a} />
  <Rect x="3.8" y="2.6" width="2.45" height="18.8" rx="1.22" fill={b} />
</>)

// ─── Kitchen ─────────────────────────────────────────────────────────────────

export const BasketIcon = duo((a, b) => <>
  <Line d="M7.6 10.4l2.7-6.3M16.4 10.4l-2.7-6.3" color={b} w={2.2} />
  <Path d="M4 11.5h16l-1.4 7.7a2.7 2.7 0 0 1-2.7 2.2H8.1a2.7 2.7 0 0 1-2.7-2.2z" fill={a} />
  <Rect x="2.2" y="9.3" width="19.6" height="3.3" rx="1.65" fill={b} /><Line d="M9.4 15.3v3M14.6 15.3v3" color={b} w={1.8} />
</>)

export const CoinGlyph = duo((a, b) => <><Circle cx="12" cy="12" r="9.7" fill={a} /><Line d="M9.5 17.3V7.1h3.2a3.2 3.2 0 0 1 0 6.4H9.5M7.5 9.2h9.2M7.5 11.4h9.2" color={b} w={1.6} /></>)

// ─── Tasks: what kind of work it is ──────────────────────────────────────────

export const HomeworkGlyph = duo((a, b) => <>
  <Path d="M4.6 5.5a3 3 0 0 1 3-3h6.2l5.6 5.6v10.4a3 3 0 0 1-3 3H7.6a3 3 0 0 1-3-3z" fill={a} /><Path d="M13.8 2.5l5.6 5.6h-3.7a1.9 1.9 0 0 1-1.9-1.9z" fill={b} />
  <Rect x="7.9" y="11.3" width="8.2" height="1.9" rx="0.95" fill={b} /><Rect x="7.9" y="15.3" width="5.2" height="1.9" rx="0.95" fill={b} />
</>)
export const ExamGlyph = duo((a, b) => <><Rect x="3" y="3" width="18" height="18" rx="4.5" fill={a} /><Line d="M7.9 12.3l2.9 2.9 5.5-6" color={b} w={2.4} /></>)
export const ProjectGlyph = duo((a, b) => <>
  <Path d="M2.8 14.3l8-4.2a2.6 2.6 0 0 1 2.4 0l8 4.2c.8.400.8 1.5 0 1.9l-8 4.4a2.6 2.6 0 0 1-2.4 0l-8-4.4c-.8-.4-.8-1.5 0-1.9z" fill={b} />
  <Path d="M2.8 8.2l8-4.2a2.6 2.6 0 0 1 2.4 0l8 4.2c.8.400.8 1.5 0 1.9l-8 4.4a2.6 2.6 0 0 1-2.4 0l-8-4.4c-.8-.4-.8-1.5 0-1.9z" fill={a} />
</>)

// ─── Actions ─────────────────────────────────────────────────────────────────

export const SearchGlyph = duo((a, b) => <><Line d="M15.6 15.6l5 5" color={a} w={3.1} /><Circle cx="10.2" cy="10.2" r="7.7" fill={a} /><Circle cx="10.2" cy="10.2" r="5" fill={b} /></>)
export const FilterGlyph = duo((a, b) => <><Line d="M4 7.5h16M4 16.5h16" color={b} w={2.6} /><Circle cx="15.5" cy="7.5" r="3.3" fill={a} /><Circle cx="8.5" cy="16.5" r="3.3" fill={a} /></>)
export const TrashGlyph = duo((a, b) => <>
  <Line d="M9 6V4.4c0-.870.7-1.57 1.57-1.57h2.86c.87 0 1.570.7 1.57 1.57V6" color={a} w={2.1} />
  <Path d="M5.5 7.5h13l-.88 11.58a2.45 2.45 0 0 1-2.45 2.27H8.83a2.45 2.45 0 0 1-2.45-2.27z" fill={a} />
  <Line d="M9.5 10.8l.4 6.75M14.5 10.8l-.4 6.75" color={b} w={1.4} /><Rect x="3.55" y="5.55" width="16.9" height="2.6" rx="1.3" fill={b} />
</>)
export const BellGlyph = duo((a, b) => <>
  <Path d="M10 5V4a2 2 0 0 1 4 0v1z" fill={b} /><Path d="M6 10a6 6 0 0 1 12 0v7H6z" fill={a} />
  <Rect x="4.6" y="15.7" width="14.8" height="2.3" rx="1.15" fill={b} /><Path d="M9 19h6v.33A1.67 1.67 0 0 1 13.33 21h-2.66A1.67 1.67 0 0 1 9 19.33z" fill={a} />
</>)
export const NewChatGlyph = duo((a, b) => <>
  <Path d="M7.8 3.5h8.4a5 5 0 0 1 5 5v5.2a5 5 0 0 1-5 5h-3.7l-3.9 2.9c-.7.5-1.600.1-1.6-.8v-2.2a5 5 0 0 1-4.2-4.9V8.5a5 5 0 0 1 5-5z" fill={a} /><Line d="M12 7.7v6.8M8.6 11.1h6.8" color={b} w={2.2} />
</>)
export const ShareGlyph = duo((a, b) => <><Rect x="4" y="9.6" width="16" height="11.8" rx="3" fill={b} /><Line d="M12 15V3.5M7.9 7.4L12 3.3l4.1 4.1" color={a} w={2.5} /></>)
export const SaveGlyph = duo((a, b) => <><Path d="M3.6 14h16.8v3.3a4 4 0 0 1-4 4H7.6a4 4 0 0 1-4-4z" fill={b} /><Line d="M12 3.3v11.6M7.6 10.6l4.4 4.5 4.4-4.5" color={a} w={2.5} /></>)
export const CopyGlyph = duo((a, b) => <><Rect x="2.8" y="2.8" width="13" height="13" rx="3.4" fill={b} /><Rect x="8.2" y="8.2" width="13" height="13" rx="3.4" fill={a} /></>)
export const QrGlyph = duo((a, b) => <>
  {[[3, 3], [13.5, 3], [3, 13.5]].map(([x, y]) => <G key={`${x}-${y}`}><Rect x={x} y={y} width="7.5" height="7.5" rx="2.2" fill={a} /><Rect x={x + 2.2} y={y + 2.2} width="3.1" height="3.1" rx="0.9" fill={b} /></G>)}
  <Rect x="13.5" y="13.5" width="3.3" height="3.3" rx="1" fill={a} /><Rect x="17.7" y="17.7" width="3.3" height="3.3" rx="1" fill={a} /><Rect x="17.7" y="13.5" width="3.3" height="3.3" rx="1" fill={b} /><Rect x="13.5" y="17.7" width="3.3" height="3.3" rx="1" fill={b} />
</>)
const EYE = 'M1.9 12.9a2 2 0 0 1 0-1.8C3.7 7.7 7.5 5 12 5s8.3 2.7 10.1 6.1c.3.600.3 1.2 0 1.8C20.3 16.3 16.5 19 12 19S3.7 16.3 1.9 12.9z'
export const HiddenGlyph = duo((a, b) => <><Path d={EYE} fill={b} /><Circle cx="12" cy="12" r="3.6" fill={a} /><Line d="M4.5 3.7l15 16.6" color={a} w={2.3} /></>)
export const OfflineGlyph = duo((a, b) => <><Line d="M2.8 9.6a13.6 13.6 0 0 1 18.4 0M6.4 13.7a8.4 8.4 0 0 1 11.2 0" color={b} w={2.5} /><Circle cx="12" cy="18.4" r="2.1" fill={a} /><Line d="M4.4 3.6l15.4 16.6" color={a} w={2.5} /></>)
export const SparkleGlyph = duo((a, b) => <>
  <Path d="M10 3.6a.9.9 0 0 1 1.7 0l1.5 4.6a3 3 0 0 0 1.9 1.9l4.6 1.5a.9.9 0 0 1 0 1.7l-4.6 1.5a3 3 0 0 0-1.9 1.9l-1.5 4.6a.9.9 0 0 1-1.7 0l-1.5-4.6a3 3 0 0 0-1.9-1.9L2 13.3a.9.9 0 0 1 0-1.7l4.6-1.5a3 3 0 0 0 1.9-1.9z" fill={a} /><Path d="M19.6 2.2l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill={b} />
</>)

// Plain marks: one tone, because they are read at a glance.
export const PlayGlyph = duo(a => <Path d="M7.2 5.3a2 2 0 0 1 3-1.7l9.4 6.6a2.2 2.2 0 0 1 0 3.6l-9.4 6.6a2 2 0 0 1-3-1.7z" fill={a} />)
export const PauseGlyph = duo(a => <><Rect x="5.4" y="4" width="4.8" height="16" rx="2.2" fill={a} /><Rect x="13.8" y="4" width="4.8" height="16" rx="2.2" fill={a} /></>)
export const ResetGlyph = duo((a, b) => <><Line d="M5.2 9.2A7.8 7.8 0 1 1 4.3 13.6" color={b} w={2.6} /><Line d="M4.6 4.2v5.2h5.2" color={a} w={2.6} /></>)
export const SendGlyph = duo(a => <Line d="M12 19.4V5.4M5.8 11.2L12 5l6.2 6.2" color={a} w={2.9} />)
export const MoreGlyph = duo(a => <><Circle cx="5" cy="12" r="2.2" fill={a} /><Circle cx="12" cy="12" r="2.2" fill={a} /><Circle cx="19" cy="12" r="2.2" fill={a} /></>)
export const PlusIcon = duo(a => <Line d="M12 4.8v14.4M4.8 12h14.4" color={a} w={2.8} />)
