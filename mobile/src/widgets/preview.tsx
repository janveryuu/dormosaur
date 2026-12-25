"use no memo"
import { isValidElement, type ReactElement, type ReactNode } from 'react'
import { Text, View, type TextStyle, type ViewStyle } from 'react-native'
import { OverlapWidget } from 'react-native-android-widget/src/widgets/OverlapWidget'
import { SvgWidget } from 'react-native-android-widget/src/widgets/SvgWidget'
import { TextWidget } from 'react-native-android-widget/src/widgets/TextWidget'
import { SvgXml } from 'react-native-svg'

/**
 * Draws widget JSX (FlexWidget, TextWidget, SvgWidget, OverlapWidget) with regular views,
 * so the in-app preview is the same design the home screen gets, on any phone.
 */
type AnyProps = Record<string, unknown> & { style?: Record<string, unknown>; children?: ReactNode }

const size = (v: unknown) => (v === 'match_parent' ? '100%' : v === 'wrap_content' ? undefined : (v as number))

function boxStyle(s: Record<string, unknown> = {}): ViewStyle {
  const { flexGap, width, height, backgroundGradient: _bg, flexGapColor: _fg, ...rest } = s
  return { ...(rest as ViewStyle), gap: flexGap as number, width: size(width) as ViewStyle['width'], height: size(height) as ViewStyle['height'] }
}

function render(node: ReactNode, key?: number | string): ReactNode {
  if (node === null || node === undefined || node === false || node === true) return null
  if (Array.isArray(node)) return node.map((n, i) => render(n, i))
  if (!isValidElement(node)) return null
  let el = node as ReactElement<AnyProps> & { type: { __name__?: string } & ((p: AnyProps) => ReactNode) }
  // Expand our own components until we reach a widget primitive.
  while (typeof el.type === 'function' && !el.type.__name__) {
    const out = el.type(el.props)
    if (!isValidElement(out)) return render(out, key)
    el = out as typeof el
  }
  // Compared with the components themselves: the library's internal names differ (OverlapWidget is a "FrameLayoutWidget").
  const kind: unknown = el.type
  const p = el.props
  const st = (p.style ?? {}) as Record<string, unknown>
  if (kind === TextWidget) {
    const t = p.text as string
    const ts: TextStyle = {
      fontSize: st.fontSize as number,
      color: st.color as string,
      fontWeight: st.fontWeight as TextStyle['fontWeight'],
      letterSpacing: st.letterSpacing as number,
      textShadowColor: st.textShadowColor as string,
      textShadowRadius: st.textShadowRadius as number,
      textShadowOffset: st.textShadowOffset as TextStyle['textShadowOffset'],
      includeFontPadding: false,
    }
    return <Text key={key} style={ts} numberOfLines={(p.maxLines as number) ?? 1} allowFontScaling={false}>{t}</Text>
  }
  if (kind === SvgWidget) {
    return <SvgXml key={key} xml={p.svg as string} width={st.width as number} height={st.height as number} />
  }
  if (kind === OverlapWidget) {
    const kids = ([] as ReactNode[]).concat(p.children ?? [])
    return (
      <View key={key} style={[boxStyle(st), { overflow: 'hidden' }]}>
        {kids.map((k, i) => <View key={i} style={{ position: 'absolute', left: 0, top: 0 }}>{render(k)}</View>)}
      </View>
    )
  }
  return <View key={key} style={boxStyle(st)}>{render(p.children)}</View>
}

export function WidgetCanvas({ children }: { children: ReactNode }) {
  return <>{render(children)}</>
}
