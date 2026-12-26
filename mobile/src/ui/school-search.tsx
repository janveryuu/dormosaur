import { useMemo, useState } from 'react'
import { Platform, Pressable, ScrollView, TextInput, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { inAllo } from '@/design/font'
import { fade } from '@/design/motion'
import { radius, useTheme } from '@/design/theme'
import { searchSchools, type School } from '@/lib/schools'
import { Press, T } from './index'
import { Check, X } from './icons'
import { PlusIcon, SchoolIcon, SearchGlyph } from './icons/dormo-icons'

/** Searchable school list with a "use what I typed" fallback. */
export function SchoolSearch({ query, setQuery, onPick, autoFocus = true }: { query: string; setQuery: (q: string) => void; onPick: (name: string) => void; autoFocus?: boolean }) {
  const { c } = useTheme()
  const results = useMemo(() => searchSchools(query), [query])
  const typed = query.trim()
  const exact = results.some(s => s.name.toLowerCase() === typed.toLowerCase())
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, paddingHorizontal: 16, borderRadius: radius.pill, backgroundColor: c.fill }}>
        <SearchGlyph size={21} color={c.ink2} />
        <TextInput value={query} onChangeText={setQuery} placeholder="Search your school" placeholderTextColor={c.ink2} autoFocus={autoFocus}
          autoCorrect={false} returnKeyType="search" accessibilityLabel="Search your school" selectionColor={c.green} maxLength={120}
          style={inAllo({ flex: 1, minWidth: 0, fontSize: 17, color: c.ink })} />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear search">
            <X size={18} color={c.ink2} strokeWidth={2.8} />
          </Pressable>
        ) : null}
      </View>
      {results.map((s, i) => <SchoolRow key={s.name} s={s} i={i} onPress={() => onPick(s.name)} />)}
      {typed.length > 1 && !exact && (
        <Press onPress={() => onPick(typed)} scale={0.98} accessibilityLabel={`Use ${typed} as my school`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.md }}>
          <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.greenSoft, alignItems: 'center', justifyContent: 'center' }}>
            <PlusIcon size={20} color={c.green} />
          </View>
          <T v="callout" color={c.green} style={{ flex: 1, fontWeight: '600' }} numberOfLines={2}>Use “{typed}”</T>
        </Press>
      )}
      {!query && <T v="footnote" color={c.ink2} center>Type a name or city. Not listed? You can use any name.</T>}
    </View>
  )
}

function SchoolRow({ s, i, onPress }: { s: School; i: number; onPress: () => void }) {
  const { c } = useTheme()
  return (
    <Animated.View entering={fade(i * 30, 200)}>
      <Press onPress={onPress} scale={0.98} accessibilityLabel={`${s.name}, ${s.city}`}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.md }}>
        <SchoolIcon size={40} />
        <View style={{ flex: 1 }}>
          <T v="callout" style={{ fontWeight: '600' }} numberOfLines={2}>{s.name}</T>
          <T v="footnote" color={c.ink2}>{s.city}</T>
        </View>
      </Press>
    </Animated.View>
  )
}

/** The full-screen school picker, for onboarding and Profile. */
export function SchoolSheet({ current, onPick, onClose }: { current: string; onPick: (name: string) => void; onClose: () => void }) {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const [query, setQuery] = useState('')
  return (
    <View style={{ flex: 1, backgroundColor: c.grouped }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: Platform.OS === 'ios' ? 20 : insets.top + 12, paddingBottom: 12 }}>
        <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button"><T v="body" color={c.green}>Cancel</T></Pressable>
        <T v="headline" center style={{ flex: 1 }}>Choose school</T>
        <View style={{ width: 50 }} />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 24 }} keyboardShouldPersistTaps="handled">
        {!!current && !query && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, marginBottom: 12, borderRadius: radius.md, backgroundColor: c.greenSoft }}>
            <Check size={18} color={c.green} strokeWidth={3} />
            <T v="callout" numberOfLines={2} style={{ flex: 1, fontWeight: '600' }}>{current}</T>
          </View>
        )}
        <SchoolSearch query={query} setQuery={setQuery} onPick={onPick} />
      </ScrollView>
    </View>
  )
}
