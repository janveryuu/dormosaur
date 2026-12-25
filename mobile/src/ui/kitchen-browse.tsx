import { FlashList, type FlashListRef } from '@shopify/flash-list'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { router } from 'expo-router'
import { useCallback, useMemo, useState, type Ref } from 'react'
import { Modal, Platform, ScrollView, TextInput, View, useWindowDimensions, type ScrollViewProps } from 'react-native'
import Animated, { useAnimatedRef, useScrollOffset, type SharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { radius, type, useTheme } from '@/design/theme'
import { findRecipes, kitchenAppliances, mealtimeAt, recipesFor, type RecipeSort } from '@/lib/kitchen'
import { formatRecipeTime, RECIPE_MEALS, type Recipe } from '@/lib/recipes'
import { useApp } from '@/state/app'
import { Button, Chip, Empty, IconButton, Press, T } from '@/ui'
import { SHUT } from '@/ui/docked-header'
import { X } from '@/ui/icons'
import { SearchGlyph } from '@/ui/icons/dormo-icons'
import { TAB_CLEARANCE } from '@/ui/tab-bar'

const labels = { Breakfast: 'Breakfast', Lunch: 'Lunch', Dinner: 'Dinner', Snack: 'Merienda', Drink: 'Drinks', Dessert: 'Desserts' }
const sorts: RecipeSort[] = ['Recommended', 'Fastest', 'Lowest cost', 'Newest']

export function KitchenSearch({ query, onChange }: { query: string; onChange: (text: string) => void }) {
  const { c } = useTheme()
  return (
    <View style={{ flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 14, paddingRight: 4, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: radius.md }}>
      <SearchGlyph size={20} color={c.ink2} />
      <TextInput
        value={query} onChangeText={onChange} placeholder="Dish or ingredient"
        accessibilityLabel="Search dishes or ingredients" placeholderTextColor={c.ink2}
        autoCorrect={false} autoCapitalize="none" returnKeyType="search" selectionColor={c.green}
        style={[type.callout, { flex: 1, minWidth: 0, alignSelf: 'stretch', paddingVertical: 10, color: c.ink }, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object)]}
      />
      {!!query && <Press accessibilityLabel="Clear search" onPress={() => onChange('')} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><X size={17} color={c.ink2} /></Press>}
    </View>
  )
}

/** What the student is looking for. It lives above the list, because the docked header edits it too. */
export function useRecipeFinder() {
  const [query, setQuery] = useState('')
  const [meal, setMeal] = useState<Recipe['meal']>()
  const [equipment, setEquipment] = useState<Recipe['appliance'][]>([])
  const [costLimit, setCostLimit] = useState<number>()
  const [minuteLimit, setMinuteLimit] = useState<number>()
  const [sort, setSort] = useState<RecipeSort>('Recommended')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const filterCount = Number(!!equipment.length) + Number(costLimit !== undefined) + Number(minuteLimit !== undefined) + Number(sort !== 'Recommended')
  const list = useMemo(() => findRecipes({ query, meal, appliances: equipment, costLimit, minuteLimit, sort }), [query, meal, equipment, costLimit, minuteLimit, sort])
  function reset() {
    setEquipment([])
    setCostLimit(undefined)
    setMinuteLimit(undefined)
    setSort('Recommended')
  }
  return { query, setQuery, meal, setMeal, equipment, setEquipment, costLimit, setCostLimit, minuteLimit, setMinuteLimit, sort, setSort, filtersOpen, setFiltersOpen, filterCount, list, reset }
}
type Finder = ReturnType<typeof useRecipeFinder>

export function MealChips({ finder, onPick }: { finder: Finder; onPick: () => void }) {
  const pick = (value?: Recipe['meal']) => { finder.setMeal(value); onPick() }
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingVertical: 12 }}>
      <Chip label="All" on={!finder.meal} onPress={() => pick()} />
      {RECIPE_MEALS.map(value => <Chip key={value} label={labels[value]} on={finder.meal === value} onPress={() => pick(value)} />)}
    </ScrollView>
  )
}

/** FlashList listens to scrolling itself, so the header follows the scroll view directly, on the UI thread. */
function Follow({ offset, ref, ...props }: ScrollViewProps & { offset: SharedValue<number>; ref?: Ref<unknown> }) {
  const own = useAnimatedRef<Animated.ScrollView>()
  useScrollOffset(own, offset)
  const both = useCallback((node: Animated.ScrollView | null) => {
    if (node) own(node)
    if (typeof ref === 'function') ref(node)
    else if (ref) ref.current = node
  }, [own, ref])
  return <Animated.ScrollView {...props} ref={both} />
}

export function KitchenBrowse({ finder, scroll, top, now, ref }: { finder: Finder; scroll: SharedValue<number>; top: number; now: Date; ref: Ref<FlashListRef<Recipe>> }) {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const { height } = useWindowDimensions()
  const { profile } = useApp()
  const { query, setQuery, meal, setMeal, equipment, setEquipment, costLimit, setCostLimit, minuteLimit, setMinuteLimit, sort, setSort, filtersOpen, setFiltersOpen, filterCount, list, reset } = finder
  const mealtime = mealtimeAt(now)
  const quick = useMemo(() => recipesFor(profile).filter(item => item.meal === mealtime).sort((a, b) => a.minutes - b.minutes).slice(0, 8), [profile, mealtime])
  const browsing = !query && !meal && !filterCount
  const scroller = useCallback((props: ScrollViewProps) => <Follow {...props} offset={scroll} />, [scroll])

  return (
    <View style={{ flex: 1 }}>
      <FlashList
        ref={ref} data={list} keyExtractor={recipe => recipe.slug} numColumns={2} renderScrollComponent={scroller}
        contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: TAB_CLEARANCE + insets.bottom, minHeight: height + insets.top + insets.bottom + SHUT }}
        showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'web' ? 'none' : 'on-drag'}
        ListHeaderComponent={<View style={{ paddingTop: top, marginHorizontal: -14 }}>
          {browsing && (
            <View style={{ paddingTop: 20, gap: 12 }}>
              <T v="title3" accessibilityRole="header" style={{ paddingHorizontal: 20 }}>Quick {mealtime.toLowerCase()}</T>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" snapToInterval={252} contentContainerStyle={{ gap: 12, paddingHorizontal: 20 }}>
                {quick.map(recipe => <QuickCard key={recipe.slug} recipe={recipe} />)}
              </ScrollView>
            </View>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingTop: browsing ? 28 : 20, paddingBottom: 14 }}>
            <T v="title3" accessibilityRole="header" numberOfLines={1} style={{ flexShrink: 1 }}>{query.trim() ? 'Results' : meal ? labels[meal] : 'All recipes'}</T>
            <T v="subhead" color={c.ink2} accessibilityLiveRegion="polite" accessibilityLabel={`${list.length} ${list.length === 1 ? 'recipe' : 'recipes'}`} style={{ flex: 1, fontVariant: ['tabular-nums'] }}>{list.length}</T>
            <Press onPress={() => setFiltersOpen(true)} hitSlop={10} accessibilityLabel="Change recipe filters and sort"><T v="subhead" color={c.green} style={{ fontWeight: '600' }}>{filterCount ? 'Edit filters' : sort}</T></Press>
          </View>
        </View>}
        ListEmptyComponent={<Empty title="No matching recipes" body="Try another ingredient or clear your filters." action="Clear search and filters" onAction={() => { setQuery(''); setMeal(undefined); reset() }} />}
        renderItem={({ item }) => <RecipeCard recipe={item} />}
      />

      <Modal visible={filtersOpen} transparent animationType="fade" onRequestClose={() => setFiltersOpen(false)}>
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Press accessible={false} tabIndex={-1} aria-hidden haptics={false} onPress={() => setFiltersOpen(false)} style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.42)' }} />
          <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 680, alignSelf: 'center', maxHeight: '88%', backgroundColor: c.grouped, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, paddingBottom: insets.bottom + 12 }}>
            <ScrollView contentContainerStyle={{ padding: 20, gap: 18 }} keyboardShouldPersistTaps="handled">
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <T v="title2">What can I cook?</T>
                <IconButton icon={X} label="Close filters" onPress={() => setFiltersOpen(false)} />
              </View>
              <FilterGroup title="Appliances I have">
                {kitchenAppliances.map(value => <Chip key={value} label={value} on={equipment.includes(value)} onPress={() => setEquipment(current => current.includes(value) ? current.filter(item => item !== value) : [...current, value])} />)}
              </FilterGroup>
              <FilterGroup title="Budget per serving">
                <Chip label="Any" on={costLimit === undefined} onPress={() => setCostLimit(undefined)} />
                {[50, 75, 100].map(value => <Chip key={value} label={`₱${value} or less`} on={costLimit === value} onPress={() => setCostLimit(value)} />)}
              </FilterGroup>
              <FilterGroup title="Total time">
                <Chip label="Any" on={minuteLimit === undefined} onPress={() => setMinuteLimit(undefined)} />
                {[10, 20, 30].map(value => <Chip key={value} label={`${value} min or less`} on={minuteLimit === value} onPress={() => setMinuteLimit(value)} />)}
              </FilterGroup>
              <FilterGroup title="Sort by">
                {sorts.map(value => <Chip key={value} label={value} on={sort === value} onPress={() => setSort(value)} />)}
              </FilterGroup>
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                {filterCount > 0 && <Button kind="secondary" title="Reset" onPress={reset} />}
                <Button title={`Show ${list.length} ${list.length === 1 ? 'recipe' : 'recipes'}`} style={{ flex: 1 }} onPress={() => setFiltersOpen(false)} />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  )
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <T v="headline">{title}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>
    </View>
  )
}

/** The photo does the talking: no box around it, and the price where the eye lands last. */
function RecipeCard({ recipe }: { recipe: Recipe }) {
  const { c } = useTheme()
  return (
    <Press accessibilityLabel={`${recipe.title}, ${formatRecipeTime(recipe.minutes)}, ${recipe.appliance}, ${recipe.cost} per serving`}
      onPress={() => router.push({ pathname: '/recipe/[slug]', params: { slug: recipe.slug } })} scale={0.97} style={{ marginHorizontal: 6, marginBottom: 22, gap: 9 }}>
      <View style={{ aspectRatio: 1.08, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: c.fill }}>
        <Image source={recipe.image} placeholder={recipe.placeholder} placeholderContentFit="cover" contentFit="cover"
          cachePolicy="memory-disk" recyclingKey={recipe.slug} transition={150} style={{ width: '100%', height: '100%' }} />
      </View>
      <View style={{ paddingHorizontal: 2, gap: 2 }}>
        <T v="subhead" numberOfLines={2} style={{ fontWeight: '600' }}>{recipe.title}</T>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <T v="footnote" color={c.ink2} numberOfLines={1} style={{ flex: 1 }}>{formatRecipeTime(recipe.minutes)} · {recipe.appliance}</T>
          <T v="subhead" color={c.green} style={{ fontWeight: '700' }}>{recipe.cost}</T>
        </View>
      </View>
    </Press>
  )
}

function QuickCard({ recipe }: { recipe: Recipe }) {
  const { c } = useTheme()
  return (
    <Press accessibilityLabel={`${recipe.title}, ${formatRecipeTime(recipe.minutes)}, ${recipe.cost} per serving`}
      onPress={() => router.push({ pathname: '/recipe/[slug]', params: { slug: recipe.slug } })} scale={0.97}
      style={{ width: 240, height: 172, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: c.fill, justifyContent: 'flex-end' }}>
      <Image source={recipe.image} placeholder={recipe.placeholder} style={{ position: 'absolute', inset: 0 }} contentFit="cover" transition={200} />
      <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.8)']} style={{ paddingHorizontal: 14, paddingTop: 44, paddingBottom: 13, gap: 1 }}>
        <T v="headline" color="#FFFFFF" numberOfLines={1}>{recipe.title}</T>
        <T v="footnote" color="rgba(255,255,255,0.9)" numberOfLines={1}>{formatRecipeTime(recipe.minutes)} · {recipe.cost}</T>
      </LinearGradient>
    </Press>
  )
}
