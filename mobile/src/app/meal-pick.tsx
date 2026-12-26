import { Image } from 'expo-image'
import { router, useLocalSearchParams } from 'expo-router'
import { useMemo, useState } from 'react'
import { FlatList, Platform, ScrollView, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { inAllo } from '@/design/font'
import { radius, type, useTheme } from '@/design/theme'
import { findRecipes, recipesFor } from '@/lib/kitchen'
import { formatRecipeTime, recipeBySlug, recipeMatchesMeal } from '@/lib/recipes'
import type { Meal } from '@/lib/repo'
import { useApp } from '@/state/app'
import { Chip, Empty, IconButton, Press, T, haptic } from '@/ui'
import { X } from '@/ui/icons'
import { SearchGlyph } from '@/ui/icons/dormo-icons'
import { RecipeCard } from '@/ui/kitchen-browse'
import { DAY_NAMES } from '@/ui/schedule-header'

const QUICK = [
  { key: 'cheap', label: '₱50 or less' },
  { key: 'fast', label: '15 min or less' },
  { key: 'raw', label: 'No cooking' },
] as const
type Quick = (typeof QUICK)[number]['key']

/** Choose a dish for one meal. One tap plans it and closes. */
export default function MealPick() {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const { day, meal } = useLocalSearchParams<{ day: string; meal: Meal }>()
  const { mealPlan, setMeal, profile } = useApp()
  const [query, setQuery] = useState('')
  const [quick, setQuick] = useState<Quick[]>([])
  const [every, setEvery] = useState(false)
  // Shown as chosen on the tap itself, while it saves.
  const [saving, setSaving] = useState<string | null>(null)
  const planned = mealPlan.find(m => m.day === day && m.meal === meal)?.recipeSlug
  const current = planned ? recipeBySlug.get(planned) : undefined
  const mealName = meal === 'Snack' ? 'Merienda' : meal ?? 'Meal'
  const dayName = DAY_NAMES[day as keyof typeof DAY_NAMES] ?? ''

  const list = useMemo(() => {
    // A search looks through everything; otherwise it stays with dishes made for this meal.
    const found = findRecipes({ query, meal: every || query.trim() ? undefined : meal, costLimit: quick.includes('cheap') ? 50 : undefined, minuteLimit: quick.includes('fast') ? 15 : undefined })
      .filter(r => !quick.includes('raw') || r.appliance === 'No cook')
    const fits = new Set(recipesFor(profile))
    const rank = (r: (typeof found)[number]) => Number(recipeMatchesMeal(r, meal)) * 2 + Number(fits.has(r))
    return found.sort((a, b) => rank(b) - rank(a))
  }, [query, quick, every, meal, profile])

  const back = () => router.canGoBack() ? router.back() : router.navigate('/kitchen')
  async function select(slug: string | null) {
    if (!day || !meal || saving !== null) return
    if (slug && slug === planned) { back(); return }
    setSaving(slug ?? '')
    if (await setMeal(day, meal, slug)) { haptic.success(); back() }
    else setSaving(null)
  }
  const toggle = (key: Quick) => { haptic.select(); setQuick(q => q.includes(key) ? q.filter(k => k !== key) : [...q, key]) }

  return (
    <View style={{ flex: 1, width: '100%', alignSelf: 'center', maxWidth: 650, backgroundColor: c.grouped, paddingTop: Platform.OS === 'web' ? insets.top + 14 : 26 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20 }}>
        <View style={{ flex: 1 }}>
          <T v="subhead" color={c.ink2} style={{ fontWeight: '600' }}>{dayName}</T>
          <T v="title1" accessibilityRole="header" numberOfLines={1}>{mealName}</T>
        </View>
        <IconButton icon={X} label="Close" onPress={back} size={44} />
      </View>

      <View style={{ height: 48, marginHorizontal: 20, marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 9, borderRadius: radius.pill, backgroundColor: c.fill, paddingLeft: 16, paddingRight: 8 }}>
        <SearchGlyph size={20} color={c.icon2} />
        <TextInput value={query} onChangeText={setQuery} placeholder="Dish or ingredient" accessibilityLabel="Search dishes or ingredients" placeholderTextColor={c.ink2} selectionColor={c.green} returnKeyType="search" autoCorrect={false} autoCapitalize="none"
          style={inAllo([type.callout, { flex: 1, minWidth: 0, color: c.ink, height: '100%', paddingVertical: 0 }, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object)])} />
        {!!query && <Press onPress={() => setQuery('')} hitSlop={8} accessibilityLabel="Clear search" style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}><X size={17} color={c.ink2} strokeWidth={2.6} /></Press>}
      </View>

      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingVertical: 12 }}>
          {QUICK.map(q => <Chip key={q.key} label={q.label} on={quick.includes(q.key)} onPress={() => toggle(q.key)} />)}
          <Chip label="Any meal" on={every} onPress={() => setEvery(!every)} />
        </ScrollView>
      </View>
      <View style={{ height: 1, backgroundColor: c.line }} />

      <FlatList
        data={list} keyExtractor={recipe => recipe.slug} numColumns={2} initialNumToRender={8} windowSize={7} maxToRenderPerBatch={8}
        style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 14, paddingTop: 18, paddingBottom: insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'web' ? 'none' : 'on-drag'} showsVerticalScrollIndicator={false}
        ListHeaderComponent={current && !query ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginHorizontal: 6, marginBottom: 22, padding: 10, borderRadius: radius.lg, backgroundColor: c.greenSoft }}>
            <Image source={current.image} placeholder={current.placeholder} style={{ width: 62, height: 62, borderRadius: radius.md }} contentFit="cover" />
            <View style={{ flex: 1 }}>
              <T v="caption" color={c.greenInk}>Planned</T>
              <T v="headline" numberOfLines={2}>{current.title}</T>
              <T v="footnote" color={c.ink2} numberOfLines={1}>{formatRecipeTime(current.minutes)} · {current.cost}</T>
            </View>
            <Press onPress={() => select(null)} disabled={saving !== null} hitSlop={6} accessibilityLabel={`Remove ${current.title}`} style={{ height: 44, paddingHorizontal: 12, justifyContent: 'center' }}>
              <T v="subhead" color={c.danger} style={{ fontWeight: '700' }}>Remove</T>
            </Press>
          </View>
        ) : undefined}
        ListEmptyComponent={<Empty title="No matching recipes" body="Try another dish, or clear your filters." action="Show everything" onAction={() => { setQuery(''); setQuick([]); setEvery(true) }} />}
        renderItem={({ item }) => (
          <View style={{ width: '50%' }}>
            <RecipeCard recipe={item} picked={saving !== null ? saving === item.slug : planned === item.slug} disabled={saving !== null} onPick={() => { void select(item.slug) }} />
          </View>
        )}
      />
    </View>
  )
}
