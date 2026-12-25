import type { ReactNode } from 'react'
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg'

/**
 * Dormosaur's own icons, drawn for this app.
 * Full colour for places you go (48 grid), two-tone for the tab bar (24 grid).
 */
type ColorIcon = (p: { size?: number }) => ReactNode
export type TabIcon = (p: { size?: number; color: string }) => ReactNode

function Fade({ id, from, to }: { id: string; from: string; to: string }) {
  return <LinearGradient id={id} x1="0" y1="0" x2="0.35" y2="1"><Stop offset="0" stopColor={from} /><Stop offset="1" stopColor={to} /></LinearGradient>
}
const Art = ({ size = 34, children }: { size?: number; children: ReactNode }) => <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">{children}</Svg>

export const TasksIcon: ColorIcon = ({ size }) => (
  <Art size={size}>
    <Defs><Fade id="di-task" from="#4FD08F" to="#0F7A49" /><Fade id="di-clip" from="#FFE08A" to="#F2A51D" /></Defs>
    <Rect x="7" y="6.5" width="34" height="38" rx="10" fill="url(#di-task)" />
    <Rect x="12" y="13" width="24" height="26.5" rx="5.5" fill="#FFFFFF" />
    <Path d="M16.4 21.6l2.2 2.2 4-4.6M16.4 31.4l2.2 2.2 4-4.6" stroke="#15834F" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M27 22h4.6M27 31.8h4.6" stroke="#B4DEC7" strokeWidth="2.8" strokeLinecap="round" />
    <Rect x="16" y="2.8" width="16" height="8.4" rx="4.2" fill="url(#di-clip)" />
  </Art>
)

export const AlarmIcon: ColorIcon = ({ size }) => (
  <Art size={size}>
    <Defs><Fade id="di-bell" from="#FFD873" to="#F0A01C" /><Fade id="di-alarm" from="#FF9C7C" to="#E2513B" /></Defs>
    <Path d="M13.4 38.4l-3.6 4.4M34.6 38.4l3.6 4.4" stroke="#B83B2A" strokeWidth="4" strokeLinecap="round" />
    <Circle cx="11.6" cy="11.4" r="7" fill="url(#di-bell)" /><Circle cx="36.4" cy="11.4" r="7" fill="url(#di-bell)" />
    <Circle cx="24" cy="25.6" r="18.2" fill="url(#di-alarm)" />
    <Circle cx="24" cy="25.6" r="13" fill="#FFF9EC" />
    <Path d="M24 18.4v7.4l5 3.2" stroke="#3B1B16" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
  </Art>
)

export const WidgetsIcon: ColorIcon = ({ size }) => (
  <Art size={size}>
    <Defs><Fade id="di-w1" from="#4FD08F" to="#0F7A49" /><Fade id="di-w2" from="#8CC8FF" to="#3E84E6" /><Fade id="di-w3" from="#FFE08A" to="#F2A51D" /><Fade id="di-w4" from="#FF9C7C" to="#E2513B" /></Defs>
    <Rect x="5" y="5" width="21" height="21" rx="6.5" fill="url(#di-w1)" /><Rect x="29" y="5" width="14" height="14" rx="5" fill="url(#di-w3)" />
    <Rect x="5" y="29" width="14" height="14" rx="5" fill="url(#di-w4)" /><Rect x="22" y="29" width="21" height="14" rx="5" fill="url(#di-w2)" />
    <Rect x="29" y="22" width="14" height="4" rx="2" fill="#C9E7D6" />
    <Path d="M10.6 15.8l3.6 3.4 6-7" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M27.4 36h10.2" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
  </Art>
)

export const ScanIcon: ColorIcon = ({ size }) => (
  <Art size={size}>
    <Defs><Fade id="di-page" from="#8CC8FF" to="#3478DE" /><Fade id="di-beam" from="#6BE3A6" to="#12905A" /></Defs>
    <Rect x="10.5" y="4" width="27" height="40" rx="7.5" fill="url(#di-page)" />
    <Path d="M17 13h14M17 19h9M17 35h11" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
    <Rect x="3" y="23.6" width="42" height="6.4" rx="3.2" fill="url(#di-beam)" />
    <Path d="M8 26.8h20" stroke="#D9FBE8" strokeWidth="1.8" strokeLinecap="round" />
  </Art>
)

/** Copilot is Dormo in a chat bubble. */
export const CopilotIcon: ColorIcon = ({ size }) => (
  <Art size={size}>
    <Defs><Fade id="di-skin" from="#8ADBC6" to="#358C79" /><Fade id="di-fin" from="#D7F07A" to="#8CC63B" /></Defs>
    <Path d="M11 15.6a5 5 0 0 1 7.4-6.4 6.2 6.2 0 0 1 11.2 0A5 5 0 0 1 37 15.6z" fill="url(#di-fin)" />
    <Path d="M18 10.4h12c8.3 0 14 5.7 14 13.4s-5.7 13.4-14 13.4h-7.4l-7.9 6.4c-1.2 1-2.9.1-2.9-1.4v-6.6C6.9 33.6 4 29.2 4 23.8 4 16.1 9.7 10.4 18 10.4z" fill="url(#di-skin)" />
    <Circle cx="16.4" cy="22" r="4.7" fill="#FFFFFF" /><Circle cx="31.6" cy="22" r="4.7" fill="#FFFFFF" />
    <Circle cx="17" cy="22.4" r="3" fill="#10261D" /><Circle cx="31" cy="22.4" r="3" fill="#10261D" />
    <Circle cx="18.1" cy="21.1" r="1.1" fill="#FFFFFF" /><Circle cx="32.1" cy="21.1" r="1.1" fill="#FFFFFF" />
    <Path d="M20.4 28.4a4.2 4.2 0 0 0 7.2 0z" fill="#E4535B" stroke="#10261D" strokeWidth="1.6" strokeLinejoin="round" />
    <Circle cx="10.8" cy="28" r="1.9" fill="#F9C2A0" /><Circle cx="37.2" cy="28" r="1.9" fill="#F9C2A0" />
  </Art>
)

export const FreeIcon: ColorIcon = ({ size }) => (
  <Art size={size}>
    <Defs><Fade id="di-sun" from="#FFE48F" to="#F5A623" /></Defs>
    {[0, 45, 90, 135, 180, 225, 270, 315].map(a => <Rect key={a} x="21.7" y="2.6" width="4.6" height="8.4" rx="2.3" fill="#FFC145" transform={`rotate(${a} 24 24)`} />)}
    <Circle cx="24" cy="24" r="10.8" fill="url(#di-sun)" />
  </Art>
)

export const DoneIcon: ColorIcon = ({ size }) => (
  <Art size={size}>
    <Defs><Fade id="di-done" from="#5BDB9B" to="#0F7A49" /></Defs>
    <Circle cx="24" cy="24" r="19.5" fill="url(#di-done)" />
    <Path d="M15.6 24.8l5.8 5.7 11.4-12.4" stroke="#FFFFFF" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
  </Art>
)

export const BasketIcon: ColorIcon = ({ size }) => (
  <Art size={size}>
    <Defs><Fade id="di-basket" from="#FFC98A" to="#D9822F" /><Fade id="di-green" from="#6BE3A6" to="#12905A" /><Fade id="di-red" from="#FF9C7C" to="#E2513B" /></Defs>
    <Path d="M12.5 22C12.5 12 17 5.5 24 5.5S35.5 12 35.5 22" stroke="#B5641F" strokeWidth="3.6" strokeLinecap="round" />
    <Circle cx="17.5" cy="19" r="6.5" fill="url(#di-red)" /><Circle cx="30" cy="18" r="7.5" fill="url(#di-green)" />
    <Path d="M6 21.5h36a2.6 2.6 0 0 1 2.5 3.2l-3 13.2a7 7 0 0 1-6.8 5.5H13.3a7 7 0 0 1-6.8-5.5l-3-13.2A2.6 2.6 0 0 1 6 21.5z" fill="url(#di-basket)" />
    <Path d="M16.5 28.5l1.2 8.5M24 28.5V37M31.5 28.5L30.3 37" stroke="#FFF3E0" strokeWidth="3" strokeLinecap="round" />
  </Art>
)

/** Pro: a gold crown. */
export const CrownIcon: ColorIcon = ({ size }) => (
  <Art size={size}>
    <Defs><Fade id="di-crown" from="#FFF0B8" to="#E3A92E" /></Defs>
    <Path d="M6.2 17.2l9 6.3a1.4 1.4 0 0 0 2-.4l5.6-10.5a1.4 1.4 0 0 1 2.4 0l5.6 10.5a1.4 1.4 0 0 0 2 .4l9-6.3a1.4 1.4 0 0 1 2.2 1.4l-3.3 16.2a3.4 3.4 0 0 1-3.3 2.7H10.6a3.4 3.4 0 0 1-3.3-2.7L4 18.6a1.4 1.4 0 0 1 2.2-1.4z" fill="url(#di-crown)" />
    <Circle cx="24" cy="8.6" r="3.7" fill="url(#di-crown)" /><Circle cx="4.6" cy="13.6" r="2.9" fill="url(#di-crown)" /><Circle cx="43.4" cy="13.6" r="2.9" fill="url(#di-crown)" />
    <Path d="M13.5 31.6h21" stroke="#A86F12" strokeWidth="3" strokeLinecap="round" opacity={0.55} />
  </Art>
)

export const WallpaperIcon: ColorIcon = ({ size }) => (
  <Art size={size}>
    <Defs><Fade id="di-dusk" from="#B79CFF" to="#5B4BD6" /><Fade id="di-hill" from="#6BE3A6" to="#0F7A49" /></Defs>
    <Rect x="9" y="3" width="30" height="42" rx="8.5" fill="url(#di-dusk)" />
    <Circle cx="29.5" cy="14.5" r="4.6" fill="#FFE08A" />
    <Path d="M9 33.4l7.6-8.2a3.4 3.4 0 0 1 5 0l5 5.4 2.4-2.4a3.4 3.4 0 0 1 4.8 0l5.2 5.2v3.1a8.5 8.5 0 0 1-8.5 8.5h-13A8.5 8.5 0 0 1 9 36.5z" fill="url(#di-hill)" />
  </Art>
)

export const HelpIcon: ColorIcon = ({ size }) => (
  <Art size={size}>
    <Defs><Fade id="di-help" from="#8CC8FF" to="#3478DE" /></Defs>
    <Circle cx="24" cy="24" r="19.5" fill="url(#di-help)" />
    <Path d="M17.9 19.2a6.2 6.2 0 1 1 9.3 5.4c-2 1.15-3.2 2.2-3.2 4.4" stroke="#FFFFFF" strokeWidth="4.2" strokeLinecap="round" />
    <Circle cx="24" cy="35.2" r="2.7" fill="#FFFFFF" />
  </Art>
)

export const FeedbackIcon: ColorIcon = ({ size }) => (
  <Art size={size}>
    <Defs><Fade id="di-mail" from="#FFE08A" to="#F2A51D" /><Fade id="di-flap" from="#FFF3CE" to="#FFD873" /><Fade id="di-love" from="#FF9C7C" to="#E2513B" /></Defs>
    <Rect x="4" y="9.5" width="40" height="30" rx="8.5" fill="url(#di-mail)" />
    <Path d="M5.2 15.6A8.5 8.5 0 0 1 12.5 9.5h23a8.5 8.5 0 0 1 7.3 6.1L27.6 26.8a6 6 0 0 1-7.2 0z" fill="url(#di-flap)" />
    <Path d="M36.5 43.6l-6-5.7a4.3 4.3 0 0 1 6-6.1 4.3 4.3 0 0 1 6 6.1z" fill="url(#di-love)" stroke="#FFFFFF" strokeWidth="2.2" strokeLinejoin="round" />
  </Art>
)

export const PrivacyIcon: ColorIcon = ({ size }) => (
  <Art size={size}>
    <Defs><Fade id="di-shield" from="#5BDB9B" to="#0F7A49" /></Defs>
    <Path d="M22.3 3.7a4.6 4.6 0 0 1 3.4 0l12.4 4.7a4.6 4.6 0 0 1 3 4.3v9.6c0 10.2-6.7 18-15.6 21.9a3.8 3.8 0 0 1-3 0C13.6 40.3 6.9 32.5 6.9 22.3v-9.6a4.6 4.6 0 0 1 3-4.3z" fill="url(#di-shield)" />
    <Path d="M18.6 21.8v-3.2a5.4 5.4 0 0 1 10.8 0v3.2" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
    <Rect x="15.4" y="21" width="17.2" height="12.8" rx="4.2" fill="#FFFFFF" /><Circle cx="24" cy="27.4" r="2.4" fill="#15834F" />
  </Art>
)

export const PhotoIcon: ColorIcon = ({ size }) => (
  <Art size={size}>
    <Defs><Fade id="di-sky" from="#A6DBFF" to="#4A93EC" /><Fade id="di-mount" from="#6BE3A6" to="#0F7A49" /></Defs>
    <Rect x="4" y="7" width="40" height="34" rx="9" fill="url(#di-sky)" />
    <Circle cx="15" cy="17.4" r="4.4" fill="#FFE08A" />
    <Path d="M4 34.6l9.4-9.2a3.6 3.6 0 0 1 5 0l4.8 4.7 5.6-6.6a3.6 3.6 0 0 1 5.4-.1L44 33.2A9 9 0 0 1 35 41H13a9 9 0 0 1-9-6.4z" fill="url(#di-mount)" />
  </Art>
)

export const FileIcon: ColorIcon = ({ size }) => (
  <Art size={size}>
    <Defs><Fade id="di-file" from="#FF9C7C" to="#DB4632" /></Defs>
    <Path d="M15.5 3.5H28L40 15.5v21a8 8 0 0 1-8 8H15.5a8 8 0 0 1-8-8v-25a8 8 0 0 1 8-8z" fill="url(#di-file)" />
    <Path d="M28 3.5L40 15.5h-7.6A4.4 4.4 0 0 1 28 11.1z" fill="#FFD9CC" />
    <Path d="M15.5 23.5h16.5M15.5 30h16.5M15.5 36.5h9" stroke="#FFFFFF" strokeWidth="3.1" strokeLinecap="round" />
  </Art>
)

export const CameraIcon: ColorIcon = ({ size }) => (
  <Art size={size}>
    <Defs><Fade id="di-cam" from="#7C8D9C" to="#33424F" /><Fade id="di-lens" from="#A6DBFF" to="#2F6FD0" /></Defs>
    <Path d="M16.7 8.9A5 5 0 0 1 21 6.4h6a5 5 0 0 1 4.3 2.5l1.5 2.6H36a8.5 8.5 0 0 1 8.5 8.5v13.5A8.5 8.5 0 0 1 36 42H12a8.5 8.5 0 0 1-8.5-8.5V20a8.5 8.5 0 0 1 8.5-8.5h3.2z" fill="url(#di-cam)" />
    <Circle cx="24" cy="26.2" r="10.6" fill="#FFFFFF" /><Circle cx="24" cy="26.2" r="7.6" fill="url(#di-lens)" />
    <Circle cx="21.4" cy="23.6" r="2.1" fill="#FFFFFF" opacity={0.9} /><Circle cx="37.6" cy="18.4" r="2" fill="#FFD873" />
  </Art>
)

export const PasteIcon: ColorIcon = ({ size }) => (
  <Art size={size}>
    <Defs><Fade id="di-board" from="#FFD08A" to="#D98A2B" /><Fade id="di-hold" from="#B9C6CF" to="#6E808D" /></Defs>
    <Rect x="7" y="6.5" width="34" height="38" rx="9" fill="url(#di-board)" /><Rect x="12" y="13" width="24" height="26.5" rx="4.5" fill="#FFFFFF" />
    <Path d="M17 21.4h14M17 27.4h14M17 33.4h8" stroke="#8FA39A" strokeWidth="2.9" strokeLinecap="round" />
    <Rect x="16" y="2.8" width="16" height="8.8" rx="4.4" fill="url(#di-hold)" />
  </Art>
)

export const DinnerIcon: ColorIcon = ({ size }) => (
  <Art size={size}>
    <Defs><Fade id="di-pot" from="#FF9C7C" to="#D8432F" /><Fade id="di-lid" from="#FFC2AC" to="#F07A5E" /></Defs>
    <Path d="M3.6 26.4h40.8" stroke="#A93423" strokeWidth="5" strokeLinecap="round" />
    <Path d="M8 23.6h32V34a9.6 9.6 0 0 1-9.6 9.6H17.6A9.6 9.6 0 0 1 8 34z" fill="url(#di-pot)" />
    <Path d="M7.6 21.4C8.6 14 15.4 9.6 24 9.6S39.4 14 40.4 21.4c.1 1-.7 1.9-1.7 1.9H9.3c-1 0-1.8-.9-1.7-1.9z" fill="url(#di-lid)" />
    <Circle cx="24" cy="7.6" r="3.6" fill="#FFD873" />
    <Path d="M14.4 30.4v3.4a4 4 0 0 0 2.4 3.6" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" opacity={0.65} />
  </Art>
)

export const StudyIcon: ColorIcon = ({ size }) => (
  <Art size={size}>
    <Defs><Fade id="di-bk1" from="#B79CFF" to="#5B4BD6" /><Fade id="di-bk2" from="#FFE08A" to="#F2A51D" /><Fade id="di-bk3" from="#5BDB9B" to="#0F7A49" /></Defs>
    <Rect x="9" y="5" width="29" height="12" rx="4" fill="url(#di-bk2)" /><Rect x="29" y="8.4" width="9" height="5.2" rx="1.6" fill="#FFF7E2" />
    <Rect x="4" y="18.4" width="34" height="12" rx="4" fill="url(#di-bk3)" /><Rect x="4" y="21.8" width="9" height="5.2" rx="1.6" fill="#E4FBEF" />
    <Rect x="8" y="31.8" width="36" height="12" rx="4" fill="url(#di-bk1)" /><Rect x="35" y="35.2" width="9" height="5.2" rx="1.6" fill="#EFEAFF" />
  </Art>
)

// ─── Tab bar ─────────────────────────────────────────────────────────────────

const SOFT = 0.34
const Two = ({ size = 25, children }: { size?: number; children: ReactNode }) => <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">{children}</Svg>

/** Eight soft teeth, worked out once. */
const COG = `M${Array.from({ length: 96 }, (_, i) => {
  const a = (i / 96) * Math.PI * 2
  const r = 9.15 + 1.25 * Math.tanh(1.9 * Math.cos(a * 8))
  return `${(12 + r * Math.sin(a)).toFixed(2)} ${(12 - r * Math.cos(a)).toFixed(2)}`
}).join('L')}Z`

export const HomeTab: TabIcon = ({ size, color }) => (
  <Two size={size}>
    <Path d="M4.6 9.8h14.8v7.7a3.8 3.8 0 0 1-3.8 3.8H8.4a3.8 3.8 0 0 1-3.8-3.8z" fill={color} opacity={SOFT} />
    <Path d="M3.2 10.9l7.3-6.5a2.25 2.25 0 0 1 3 0l7.3 6.5" stroke={color} strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M9.7 21.3v-4.5a2.3 2.3 0 0 1 4.6 0v4.5z" fill={color} />
  </Two>
)

export const CalendarTab: TabIcon = ({ size, color }) => (
  <Two size={size}>
    <Path d="M3 10.2h18v6.6a4.6 4.6 0 0 1-4.6 4.6H7.6A4.6 4.6 0 0 1 3 16.8z" fill={color} opacity={SOFT} />
    <Path d="M7.6 4.2h8.8A4.6 4.6 0 0 1 21 8.8v1.4H3V8.8a4.6 4.6 0 0 1 4.6-4.6z" fill={color} />
    <Path d="M7.9 2.9v2.6M16.1 2.9v2.6" stroke={color} strokeWidth="2.3" strokeLinecap="round" />
    <Rect x="6.6" y="13.2" width="5" height="4.8" rx="1.5" fill={color} />
    <Circle cx="15.9" cy="14.5" r="1.25" fill={color} />
  </Two>
)

export const KitchenTab: TabIcon = ({ size, color }) => (
  <Two size={size}>
    <Path d="M6.3 16.6v-3.3A4.7 4.7 0 0 1 7.1 4.7a5.7 5.7 0 0 1 9.8 0 4.7 4.7 0 0 1 .8 8.6v3.3z" fill={color} opacity={SOFT} />
    <Path d="M10.1 11.2v3M13.9 11.2v3" stroke={color} strokeWidth="1.9" strokeLinecap="round" />
    <Rect x="6.3" y="17" width="11.4" height="4.5" rx="1.9" fill={color} />
  </Two>
)

export const SettingsTab: TabIcon = ({ size, color }) => (
  <Two size={size}>
    <Path d={COG} fill={color} opacity={SOFT} />
    <Circle cx="12" cy="12" r="3.5" fill={color} />
  </Two>
)

// ─── Class status: in class, up next (another day uses the calendar) ──────────

export const BookGlyph: TabIcon = ({ size, color }) => (
  <Two size={size}>
    <Path d="M12 6.8C9.6 4.9 6.3 4.3 3.6 4.7A1.8 1.8 0 0 0 2 6.5v10.3c0 1.1 1 1.9 2.1 1.8 2.7-.3 5.6.3 7.9 2.1z" fill={color} />
    <Path d="M12 6.8c2.4-1.9 5.7-2.5 8.4-2.1A1.8 1.8 0 0 1 22 6.5v10.3c0 1.1-1 1.9-2.1 1.8-2.7-.3-5.6.3-7.9 2.1z" fill={color} opacity={0.45} />
  </Two>
)

export const ClockGlyph: TabIcon = ({ size, color }) => (
  <Two size={size}>
    <Circle cx="12" cy="12" r="9.5" fill={color} opacity={SOFT} />
    <Path d="M12 6.9V12l3.4 2.2" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </Two>
)

// ─── Schedule: find a class, change one, where it is and who teaches it ───────

export const SearchGlyph: TabIcon = ({ size, color }) => (
  <Two size={size}>
    <Circle cx="10.6" cy="10.6" r="6.9" fill={color} opacity={SOFT} />
    <Circle cx="10.6" cy="10.6" r="6.9" stroke={color} strokeWidth="2.5" />
    <Path d="M16 16l4.6 4.6" stroke={color} strokeWidth="3.1" strokeLinecap="round" />
  </Two>
)

/** A calendar day with an arrow through it: this class is moving. */
export const ChangesGlyph: TabIcon = ({ size, color }) => (
  <Two size={size}>
    <Path d="M3 9.6h18v7.2a4.6 4.6 0 0 1-4.6 4.6H7.6A4.6 4.6 0 0 1 3 16.8z" fill={color} opacity={SOFT} />
    <Path d="M7.6 3.6h8.8A4.6 4.6 0 0 1 21 8.2v1.4H3V8.2a4.6 4.6 0 0 1 4.6-4.6z" fill={color} />
    <Path d="M7.9 15.5h7.8M12.9 12.6l2.9 2.9-2.9 2.9" stroke={color} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
  </Two>
)

export const PinGlyph: TabIcon = ({ size, color }) => (
  <Two size={size}>
    <Path d="M12 2.2a8 8 0 0 1 8 8c0 4.6-4 8.6-6.4 10.9a2.3 2.3 0 0 1-3.2 0C8 18.8 4 14.8 4 10.2a8 8 0 0 1 8-8z" fill={color} opacity={0.42} />
    <Circle cx="12" cy="10.2" r="3.5" fill={color} />
  </Two>
)

export const TeacherGlyph: TabIcon = ({ size, color }) => (
  <Two size={size}>
    <Path d="M3.8 19.3c0-3.7 3.6-6 8.2-6s8.2 2.3 8.2 6c0 1.3-1 2.1-2.2 2.1H6c-1.2 0-2.2-.8-2.2-2.1z" fill={color} opacity={0.42} />
    <Circle cx="12" cy="7.3" r="4.7" fill={color} />
  </Two>
)

export const FilterGlyph: TabIcon = ({ size, color }) => (
  <Two size={size}>
    <Path d="M4 7.5h16M4 16.5h16" stroke={color} strokeWidth="2.8" strokeLinecap="round" opacity={SOFT} />
    <Circle cx="15.5" cy="7.5" r="3.3" fill={color} /><Circle cx="8.5" cy="16.5" r="3.3" fill={color} />
  </Two>
)

export const TrashGlyph: TabIcon = ({ size, color }) => (
  <Two size={size}>
    <Path d="M5.5 8.5h13l-.8 10a3 3 0 0 1-3 2.8H9.3a3 3 0 0 1-3-2.8z" fill={color} opacity={0.42} />
    <Path d="M4.2 6.3h15.6M9.3 5.8V4.7c0-.9.7-1.6 1.6-1.6h2.2c.9 0 1.6.7 1.6 1.6v1.1" stroke={color} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
  </Two>
)

// ─── Cooking: timers and what a recipe takes ──────────────────────────────────

export const TimerGlyph: TabIcon = ({ size, color }) => (
  <Two size={size}>
    <Circle cx="12" cy="13.4" r="8.4" fill={color} opacity={SOFT} />
    <Path d="M9.4 2.7h5.2" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
    <Path d="M12 8.9v4.7" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
    <Path d="M18.7 5.6l1.3 1.3" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
  </Two>
)

export const PlayGlyph: TabIcon = ({ size, color }) => (
  <Two size={size}><Path d="M7.2 5.3a2 2 0 0 1 3-1.7l9.4 6.6a2.2 2.2 0 0 1 0 3.6l-9.4 6.6a2 2 0 0 1-3-1.7z" fill={color} /></Two>
)

export const PauseGlyph: TabIcon = ({ size, color }) => (
  <Two size={size}><Rect x="5.4" y="4" width="4.8" height="16" rx="2.2" fill={color} /><Rect x="13.8" y="4" width="4.8" height="16" rx="2.2" fill={color} /></Two>
)

export const ResetGlyph: TabIcon = ({ size, color }) => (
  <Two size={size}>
    <Path d="M5.2 9.2A7.8 7.8 0 1 1 4.3 13.6" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
    <Path d="M4.6 4.2v5.2h5.2" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </Two>
)

export const BowlGlyph: TabIcon = ({ size, color }) => (
  <Two size={size}>
    <Path d="M8.6 3.2c-1.3 1.5 1.3 2.5 0 4.2M12.6 3.2c-1.3 1.5 1.3 2.5 0 4.2M16.6 3.2c-1.3 1.5 1.3 2.5 0 4.2" stroke={color} strokeWidth="1.9" strokeLinecap="round" opacity={0.5} />
    <Path d="M3.6 10.6h16.8c.7 0 1.2.6 1.1 1.3-.5 4-2.8 6.7-5.7 7.9v.3c0 .7-.6 1.3-1.3 1.3H9.5c-.7 0-1.3-.6-1.3-1.3v-.3c-2.9-1.2-5.2-3.9-5.7-7.9-.1-.7.4-1.3 1.1-1.3z" fill={color} />
  </Two>
)

export const CoinGlyph: TabIcon = ({ size, color }) => (
  <Two size={size}>
    <Circle cx="12" cy="12" r="9.5" fill={color} opacity={SOFT} />
    <Path d="M9.3 17.4V7h3.4a3.3 3.3 0 0 1 0 6.6H9.3M7.2 9.2h9.6M7.2 11.5h9.6" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
  </Two>
)

// ─── Tasks: what kind of work it is ───────────────────────────────────────────

export const HomeworkGlyph: TabIcon = ({ size, color }) => (
  <Two size={size}>
    <Path d="M8 2.6h5.8l5.6 5.6v9A4.2 4.2 0 0 1 15.2 21.4H8.8a4.2 4.2 0 0 1-4.2-4.2V6A3.4 3.4 0 0 1 8 2.6z" fill={color} opacity={SOFT} />
    <Path d="M8.6 12h6.8M8.6 16h4.2" stroke={color} strokeWidth="2.3" strokeLinecap="round" />
    <Path d="M13.8 2.6l5.6 5.6h-3.6a2 2 0 0 1-2-2z" fill={color} />
  </Two>
)

export const ExamGlyph: TabIcon = ({ size, color }) => (
  <Two size={size}>
    <Rect x="3.4" y="3.4" width="17.2" height="17.2" rx="5" fill={color} opacity={SOFT} />
    <Path d="M8 12.5l2.8 2.8 5.4-6" stroke={color} strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" />
  </Two>
)

export const QuizGlyph: TabIcon = ({ size, color }) => (
  <Two size={size}>
    <Circle cx="12" cy="12" r="9.5" fill={color} opacity={SOFT} />
    <Path d="M9.2 9.7a2.9 2.9 0 1 1 4.4 2.5c-1 .6-1.6 1.1-1.6 2" stroke={color} strokeWidth="2.3" strokeLinecap="round" />
    <Circle cx="12" cy="17.2" r="1.4" fill={color} />
  </Two>
)

export const ProjectGlyph: TabIcon = ({ size, color }) => (
  <Two size={size}>
    <Path d="M2.8 13.4l8-4.2a2.6 2.6 0 0 1 2.4 0l8 4.2c.8.4.8 1.5 0 1.9l-8 4.4a2.6 2.6 0 0 1-2.4 0l-8-4.4c-.8-.4-.8-1.5 0-1.9z" fill={color} opacity={SOFT} />
    <Path d="M2.8 8.2l8-4.2a2.6 2.6 0 0 1 2.4 0l8 4.2c.8.4.8 1.5 0 1.9l-8 4.4a2.6 2.6 0 0 1-2.4 0l-8-4.4c-.8-.4-.8-1.5 0-1.9z" fill={color} />
  </Two>
)

export const FlagGlyph: TabIcon = ({ size, color }) => (
  <Two size={size}>
    <Path d="M6 4.4c3.8-2 7 1.6 11.6.2.8-.2 1.6.4 1.6 1.2v7c0 .6-.4 1-.9 1.2-4.8 1.6-8-1.8-12.3.2z" fill={color} opacity={0.5} />
    <Path d="M5.6 3.4v17.4" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
  </Two>
)

// ─── Copilot ─────────────────────────────────────────────────────────────────

export const SendGlyph: TabIcon = ({ size, color }) => (
  <Two size={size}><Path d="M12 19.4V5.4M5.8 11.2L12 5l6.2 6.2" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></Two>
)

export const NewChatGlyph: TabIcon = ({ size, color }) => (
  <Two size={size}>
    <Path d="M8 4h8a5 5 0 0 1 5 5v4.6a5 5 0 0 1-5 5h-3.6l-3.7 2.9c-.7.5-1.6.1-1.6-.8v-2.2A5 5 0 0 1 3 13.6V9a5 5 0 0 1 5-5z" fill={color} opacity={SOFT} />
    <Path d="M12 8v6.6M8.7 11.3h6.6" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
  </Two>
)

export const PlusIcon: TabIcon = ({ size, color }) => (
  <Two size={size}><G stroke={color} strokeWidth="3" strokeLinecap="round"><Path d="M12 4.8v14.4M4.8 12h14.4" /></G></Two>
)
