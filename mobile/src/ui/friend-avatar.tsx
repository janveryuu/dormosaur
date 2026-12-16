import { View } from 'react-native'
import { useTheme } from '@/design/theme'
import { T } from './index'

const toneOf = (key: string) => {
  let h = 0
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return (h % 5) + 1
}

/** Initial on a soft subject tone; a green ring means "free now". */
export function FriendAvatar({ name, id, size = 48, free, ring }: { name: string; id: string; size?: number; free?: boolean; ring?: string }) {
  const { c, subject } = useTheme()
  const tone = subject(toneOf(id))
  const initial = (name.trim()[0] || '?').toUpperCase()
  return (
    <View
      accessible={false}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        padding: 2.5,
        borderWidth: 2.5,
        borderColor: free ? c.greenBright : ring ?? 'transparent',
      }}
    >
      <View style={{ flex: 1, borderRadius: size, backgroundColor: tone.bg, alignItems: 'center', justifyContent: 'center' }}>
        <T style={{ fontSize: size * 0.38, lineHeight: size * 0.46, fontWeight: '800', color: tone.ink }}>{initial}</T>
      </View>
      {free && (
        <View
          style={{
            position: 'absolute',
            right: -1,
            bottom: -1,
            width: size * 0.3,
            height: size * 0.3,
            borderRadius: size,
            backgroundColor: c.greenBright,
            borderWidth: 2.5,
            borderColor: c.card,
          }}
        />
      )}
    </View>
  )
}

/** Overlapping avatars for "who's free then". */
export function AvatarStack({ people, size = 28 }: { people: { id: string; name: string }[]; size?: number }) {
  const { c } = useTheme()
  const shown = people.slice(0, 3)
  return (
    <View style={{ flexDirection: 'row' }}>
      {shown.map((p, i) => (
        <View key={p.id} style={{ marginLeft: i ? -size * 0.32 : 0, borderRadius: size, backgroundColor: c.card }}>
          <FriendAvatar name={p.name} id={p.id} size={size} ring={c.card} />
        </View>
      ))}
      {people.length > 3 && (
        <View style={{ marginLeft: -size * 0.32, width: size, height: size, borderRadius: size, backgroundColor: c.fillStrong, alignItems: 'center', justifyContent: 'center' }}>
          <T v="caption" style={{ fontWeight: '700' }}>+{people.length - 3}</T>
        </View>
      )}
    </View>
  )
}
