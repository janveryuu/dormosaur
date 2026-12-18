import { Image } from 'expo-image'
import { StyleSheet } from 'react-native'
import Animated, { Extrapolation, interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated'
import Svg, { Ellipse, Path } from 'react-native-svg'
import { T } from '@/ui'
import { coverScale, poseAt } from './splash-timing'

const art = {
  sleep: require('@/assets/splash/sleep.png'),
  wake: require('@/assets/splash/wake.webp'),
  tip: require('@/assets/splash/tip.webp'),
  jump: require('@/assets/splash/jump.webp'),
  wink: require('@/assets/splash/wink.webp'),
  wave: require('@/assets/splash/wave.webp'),
}

type Pose = keyof typeof art
const story: Pose[] = ['sleep', 'wake', 'tip', 'jump', 'wink', 'wave']
const quickPoses: Pose[] = ['sleep', 'wake', 'wave']
export const frameCount = (quick: boolean) => (quick ? quickPoses : story).length
type Props = {
  time: SharedValue<number>
  reveal: SharedValue<number>
  quick: boolean
  width: number
  height: number
  dark: boolean
  onLoad: (name: Pose) => void
  onError: () => void
}

function tween(t: number, times: number[], values: number[]) {
  'worklet'
  return interpolate(t, times, values, Extrapolation.CLAMP)
}

function Cel({ name, time, quick, onLoad, onError }: Pick<Props, 'time' | 'quick' | 'onLoad' | 'onError'> & { name: Pose }) {
  const visible = useAnimatedStyle(() => ({ opacity: poseAt(time.get(), quick) === name ? 1 : 0 }))
  return (
    <Animated.View style={[StyleSheet.absoluteFill, visible]}>
      <Image source={art[name]} style={StyleSheet.absoluteFill} contentFit="contain"
        onLoad={() => onLoad(name)} onError={onError} transition={0} />
    </Animated.View>
  )
}

function Alarm({ time, size, dark }: Pick<Props, 'time' | 'dark'> & { size: number }) {
  const ring = useAnimatedStyle(() => {
    const t = time.get()
    const shake = Math.sin((t - 490) * 0.065)
    return {
      opacity: tween(t, [400, 485, 940, 1070], [0, 1, 1, 0]),
      transform: [
        { translateY: tween(t, [400, 520, 610, 920, 1070], [14, -4, 0, 0, 12]) },
        { rotate: `${shake * 12 - 9}deg` },
      ],
    }
  })
  return (
    <Animated.View style={[{ position: 'absolute', left: size * 0.79, top: size * 0.18 }, ring]}>
      <Svg width={size * 0.29} height={size * 0.29} viewBox="0 0 32 32">
        <Path fill={dark ? '#FFE497' : '#C76A20'} d="M1 5H3V9H1ZM3 1H7V3H3ZM29 5H31V9H29ZM25 1H29V3H25Z" />
        <Path fill="#163F32" d="M4 7H6V5H12V7H14V10H18V7H20V5H26V7H28V13H25V16H27V23H25V25H23V27H25V30H21V28H11V30H7V27H9V25H7V23H5V16H7V13H4Z" />
        <Path fill="#FFB727" d="M6 8H8V7H12V9H10V11H6ZM20 7H24V8H26V11H22V9H20ZM8 16H10V14H12V12H20V14H22V16H24V22H22V24H20V26H12V24H10V22H8Z" />
        <Path fill="#FFF8E9" d="M10 16H12V14H20V16H22V22H20V24H12V22H10Z" />
        <Path fill="#163F32" d="M15 15H17V19H20V21H15Z" />
      </Svg>
    </Animated.View>
  )
}

// Hand-traced from the 1254px wave cel. The counter is a real opening onto the
// mounted route. Scaling a single static vector avoids rebuilding masks per frame.
const emblem = 'M-72 -58H37V-51L91 -60L61 -20L123 -2L61 18L101 64L41 47V58H-72V34H-60V-32H-72Z'
const opening = 'M-22 -31H10L26 -15V18L12 34H-22Z'
// Both layers follow the same optical zoom through the overlap.
function zoomAt(t: number) {
  'worklet'
  return Math.pow(5, tween(t, [0, 0.55], [0, 1]) ** 1.5)
}

function Portal({ width, height, dark, reveal, unit, focus }: Pick<Props, 'width' | 'height' | 'dark' | 'reveal'> & { unit: number; focus: number }) {
  const end = coverScale(width, height + 2 * Math.abs(focus), unit)
  const scale = useAnimatedStyle(() => {
    const t = reveal.get()
    const magnification = t < 0.55 ? zoomAt(t) : 5 * Math.pow(end / 5, tween(t, [0.55, 1], [0, 1]))
    return { transform: [{ translateY: focus }, { scale: magnification }] }
  })
  const w = width / unit
  const h = height / unit
  const field = `M${-w} ${-h}H${w}V${h}H${-w}Z`
  return (
    <Animated.View style={[StyleSheet.absoluteFill, scale]}>
      <Svg width={width} height={height} viewBox={`${-w / 2} ${-h / 2} ${w} ${h}`}>
        <Path fill={dark ? '#0C241C' : '#FFF8E9'} fillRule="evenodd" d={field + emblem} />
        <Path fill={dark ? '#9BE4B9' : '#003F1B'} fillRule="evenodd" d={emblem + opening} />
      </Svg>
    </Animated.View>
  )
}

export function SplashScene(props: Props) {
  const { width, height, time, quick, dark, reveal } = props
  const size = Math.min(width * 0.59, height * 0.31, 252)
  const lift = quick ? 0 : size * 0.13
  const focus = -height * 0.145
  const backgroundColor = dark ? '#0C241C' : '#FFF8E9'
  const scene = useAnimatedStyle(() => ({ opacity: tween(reveal.get(), [0.36, 0.55], [1, 0]) }))
  const camera = useAnimatedStyle(() => {
    const p = tween(reveal.get(), [0, 0.36], [0, 1])
    const zoom = zoomAt(reveal.get())
    // Keep the optical centre of the D (643,196) in frame throughout the push-in.
    return { transform: [
      { translateX: -16 / 1254 * size * zoom * p },
      { translateY: -lift * (1 - p) + (focus + 431 / 1254 * size * zoom) * p },
      { scale: zoom },
    ] }
  })
  const body = useAnimatedStyle(() => {
    const t = time.get()
    const start = Math.min(180, size) / size
    const grow = quick ? tween(t, [0, 300], [start, 1]) : tween(t, [0, 600, 1100], [start, start, 1])
    const flight = Math.max(0, Math.min(1, (t - 1320) / 420))
    const arc = quick ? 0 : 4 * flight * (1 - flight)
    const squash = quick ? 1 : tween(t,
      [0, 360, 670, 755, 890, 1120, 1280, 1370, 1470, 1690, 1780, 1900, 2020],
      [1, 1.025, 1, 1.05, 1, 1, 0.89, 1.06, 1, 1, 0.87, 1.035, 1])
    const tilt = quick ? 0 : tween(t, [0, 720, 790, 920, 1290, 1530, 1750, 1900, 2040], [0, 0, -5, 0, -3, 6, -2, 2, 0])
    return { transform: [
      { translateY: lift * tween(t, [0, 1040], [1, 0]) + size * (0.44 * (1 - squash) - arc * 0.28) },
      { rotate: `${tilt}deg` },
      { scaleX: grow * (1 + (1 - squash) * 0.48) },
      { scaleY: grow * squash },
    ] }
  })
  const shadow = useAnimatedStyle(() => {
    const t = time.get()
    return {
      opacity: tween(t, [0, 500, 1280, 1530, 1760], [0, 0.12, 0.14, 0.045, 0.13]),
      transform: [{ scaleX: tween(t, [1280, 1530, 1760, 1950], [1, 0.56, 1.09, 1]) }],
    }
  })
  const title = useAnimatedStyle(() => {
    const p = tween(time.get(), [1770, 2140], [0, 1])
    return { opacity: (1 - (1 - p) ** 3) * tween(reveal.get(), [0, 0.22], [1, 0]), transform: [{ translateY: 16 * (1 - p) ** 3 }] }
  })
  return (
    <>
      <Portal {...props} unit={size / 1254} focus={focus} />
      <Animated.View style={[StyleSheet.absoluteFill, styles.center, { backgroundColor }, scene]}>
        <Animated.View style={[{ width: size, height: size }, camera]}>
          {!quick && (
            <Animated.View style={[styles.shadow, shadow]}>
              <Svg width="100%" height="100%"><Ellipse cx="50%" cy="50%" rx="50%" ry="50%" fill={dark ? '#000' : '#17432D'} /></Svg>
            </Animated.View>
          )}
          <Animated.View style={[StyleSheet.absoluteFill, body]}>
            {(quick ? quickPoses : story).map(name => <Cel key={name} {...props} name={name} />)}
          </Animated.View>
          {!quick && <Alarm time={time} dark={dark} size={size} />}
        </Animated.View>
        {!quick && (
          <Animated.View style={[{ position: 'absolute', top: height / 2 + size * 0.44 }, title]}>
            <T allowFontScaling={false} color={dark ? '#FFF8E9' : '#0D3927'} style={styles.title}>Dormosaur</T>
          </Animated.View>
        )}
      </Animated.View>
    </>
  )
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  shadow: { position: 'absolute', width: '62%', left: '19%', bottom: '1%', height: '6%', borderRadius: 100 },
  title: { fontSize: 38, lineHeight: 48, fontWeight: '900', letterSpacing: -1.6 },
})
