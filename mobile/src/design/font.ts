import { StyleSheet, type StyleProp, type TextStyle } from 'react-native'

/** Allo (SIL Open Font License, see assets/fonts/OFL.txt). Each weight is its own family: Android needs that to pick the right one. */
export { FACES } from './font-files'

const NAMES: Record<string, string> = { '500': 'Allo-Medium', '600': 'Allo-SemiBold', '700': 'Allo-Bold', bold: 'Allo-Bold', '800': 'Allo-ExtraBold', '900': 'Allo-ExtraBold' }

/** Turns a weight into its Allo family. */
export const face = (weight?: TextStyle['fontWeight']) => ({ fontFamily: NAMES[String(weight)] ?? 'Allo-Regular', fontWeight: '400' as const })

/** Any text style, set in Allo. A style that names its own font keeps it. */
export function inAllo(style: StyleProp<TextStyle>): TextStyle {
  const s = StyleSheet.flatten(style) ?? {}
  return s.fontFamily ? s : { ...s, ...face(s.fontWeight) }
}
