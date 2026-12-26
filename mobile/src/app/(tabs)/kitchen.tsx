import type { FlashListRef } from '@shopify/flash-list'
import { Image } from 'expo-image'
import { router } from 'expo-router'
import { useDeferredValue, useEffect, useRef, useState, type ReactNode } from 'react'
import { Platform, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native'
import Animated, { useAnimatedScrollHandler, useSharedValue, type SharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { fade, layout } from '@/design/motion'
import { radius, type, useTheme } from '@/design/theme'
import { addGroceryIngredients, findRecipes, groceryAisle, ingredientAisles, ingredientsFromPlan, plannedCost, suggestMeals } from '@/lib/kitchen'
import { openPaywall } from '@/lib/pro'
import { formatPesos, recipeBySlug, recipes, type Recipe } from '@/lib/recipes'
import { DAYS, MEALS, uid } from '@/lib/repo'
import { dayOf } from '@/lib/time'
import { useApp } from '@/state/app'
import { Button, Press, Segmented, T, haptic } from '@/ui'
import { useNow } from '@/ui/blocks'
import { CampusStatusBar } from '@/ui/campus'
import { DockSearch, DockedHeader, RoundButton, SHUT, useSheet } from '@/ui/docked-header'
import { Check, ChevronRight } from '@/ui/icons'
import { BasketIcon, CalendarTab, FilterGlyph, PlusIcon, SearchGlyph, SparkleGlyph, TrashGlyph } from '@/ui/icons/dormo-icons'
import { KitchenBrowse, MealChips, useRecipeFinder } from '@/ui/kitchen-browse'
import { KitchenScene, useKitchenInk } from '@/ui/kitchen-scene'
import { ProLockCard, ProPill, useMyPro } from '@/ui/pro-gate'
import { DAY_NAMES } from '@/ui/schedule-header'
import { TAB_CLEARANCE } from '@/ui/tab-bar'

/** Free plans today and the next 2 days (wrapping past Sunday). Pro plans the whole week. */
const FREE_PLAN_DAYS = 3
function freeDays(today = dayOf()) {
  const start = DAYS.indexOf(today)
  return new Set<string>(Array.from({ length: FREE_PLAN_DAYS }, (_, i) => DAYS[(start + i) % DAYS.length]))
}

type Tab = 'recipes' | 'plan' | 'grocery'
const noOutline = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : undefined

export default function Kitchen() {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const sheet = useSheet()
  const now = useNow(60000)
  const ink = useKitchenInk(now)
  const { mealPlan, grocery } = useApp()
  const finder = useRecipeFinder()
  const [picked, setPicked] = useState<Tab>('recipes')
  // The highlight moves on the tap itself; the page behind it follows a moment later.
  const tab = useDeferredValue(picked)
  const [searching, setSearching] = useState(false)
  // Kept apart: the meal chips make the Recipes header taller, and a hidden list should not lay out again for the others.
  const [recipesTop, setRecipesTop] = useState(insets.top + SHUT + 121)
  const [pageTop, setPageTop] = useState(insets.top + SHUT + 75)
  const list = useRef<FlashListRef<Recipe>>(null)
  // Each tab remembers its own place; the header follows whichever one is open.
  const browsed = useSharedValue(0)
  const other = useSharedValue(0)
  const scroll = tab === 'recipes' ? browsed : other
  const [start, setStart] = useState(0)

  /** Back to the first result, without bringing the banner back if it was already away. */
  const toTop = () => { if (browsed.get() > SHUT) list.current?.scrollToOffset({ offset: SHUT, animated: false }) }
  function open(next: Tab) {
    const at = scroll.get() >= SHUT ? SHUT : 0
    if (next === 'recipes') { if (at && browsed.get() < SHUT) list.current?.scrollToOffset({ offset: SHUT, animated: false }) }
    else { setStart(at); other.set(at) }
    setPicked(next)
  }
  function find() {
    setSearching(true)
    if (browsed.get() < SHUT) list.current?.scrollToOffset({ offset: SHUT, animated: true })
  }

  const toBuy = grocery.filter(item => !item.checked).length
  const line = tab === 'recipes' ? `${recipes.length} recipes` : tab === 'plan'
    ? (mealPlan.length ? `${mealPlan.length} ${mealPlan.length === 1 ? 'meal' : 'meals'}, ${formatPesos(plannedCost(mealPlan))}` : 'Nothing planned yet')
    : toBuy ? `${toBuy} to buy` : grocery.length ? 'All bought' : 'Nothing to buy'

  return (
    <View style={{ flex: 1, backgroundColor: sheet }}>
      <View pointerEvents={tab === 'recipes' ? 'auto' : 'none'} accessibilityElementsHidden={tab !== 'recipes'} importantForAccessibility={tab === 'recipes' ? 'auto' : 'no-hide-descendants'}
        style={[StyleSheet.absoluteFill, tab !== 'recipes' && { opacity: 0 }, Platform.OS === 'web' && tab !== 'recipes' && ({ visibility: 'hidden' } as object)]}>
        <KitchenBrowse ref={list} finder={finder} scroll={browsed} top={recipesTop} now={now} />
      </View>
      {tab !== 'recipes' && (
        <Page key={tab} scroll={other} start={start} top={pageTop}>
          {tab === 'plan' ? <Plan now={now} /> : <Grocery onPlan={() => open('plan')} />}
        </Page>
      )}

      <DockedHeader title="Kitchen" eyebrow="Dorm meals" line={line} {...ink} scene={<KitchenScene now={now} />} scroll={scroll} onHeight={tab === 'recipes' ? setRecipesTop : setPageTop}
        art={require('@/assets/images/chef-dormosaur.webp')} artLabel="Dormo, cooking an egg. Tap to make him duck.">
        <View pointerEvents="box-none" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20 }}>
          {searching && tab === 'recipes' ? (
            <DockSearch q={finder.query} onChange={q => { finder.setQuery(q); toTop() }} onClose={() => { finder.setQuery(''); setSearching(false) }} placeholder="Dish or ingredient" label="Search dishes or ingredients" />
          ) : (
            <>
              <View style={{ flex: 1 }}><Segmented tall value={picked} onChange={open} options={[{ value: 'recipes', label: 'Recipes' }, { value: 'plan', label: 'Plan' }, { value: 'grocery', label: 'Grocery' }]} /></View>
              {tab === 'recipes' && (
                <>
                  <RoundButton icon={SearchGlyph} label="Search dishes or ingredients" onPress={find} />
                  <RoundButton icon={FilterGlyph} count={finder.filterCount} label={finder.filterCount ? `Filters, ${finder.filterCount} active` : 'Filters'} onPress={() => finder.setFiltersOpen(true)} />
                </>
              )}
            </>
          )}
        </View>
        {tab === 'recipes' ? <MealChips finder={finder} onPick={toTop} /> : <View style={{ height: 14 }} />}
        <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.line }} />
      </DockedHeader>
      <CampusStatusBar scroll={scroll} now={now} edge={SHUT} color={sheet} />
    </View>
  )
}

/** A tab under the docked header. It opens docked if the last tab was. */
function Page({ scroll, start, top, children }: { scroll: SharedValue<number>; start: number; top: number; children: ReactNode }) {
  const insets = useSafeAreaInsets()
  const { height } = useWindowDimensions()
  const page = useRef<Animated.ScrollView>(null)
  const onScroll = useAnimatedScrollHandler(e => { scroll.set(e.contentOffset.y) })
  useEffect(() => { if (start) page.current?.scrollTo({ y: start, animated: false }) }, [start])
  return (
    <Animated.ScrollView ref={page} entering={fade(0, 200)} onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled"
      contentOffset={{ x: 0, y: start }} style={{ flex: 1 }}
      contentContainerStyle={{ paddingTop: top + 20, paddingHorizontal: 20, paddingBottom: TAB_CLEARANCE + insets.bottom, minHeight: height + insets.top + insets.bottom + SHUT }}>
      {children}
    </Animated.ScrollView>
  )
}

// ─── Meal plan ───────────────────────────────────────────────────────────────

function Plan({ now }: { now: Date }) {
  const { c } = useTheme()
  const { mealPlan, fillMealPlan } = useApp()
  const { isPro, loaded } = useMyPro()
  const [budget, setBudget] = useState('1000')
  const [status, setStatus] = useState('')
  const [saving, setSaving] = useState(false)
  const today = dayOf(now)
  const free = freeDays(today)
  const limited = loaded && !isPro
  // Today first, so the next meal is never at the bottom of the week.
  const days = DAYS.map((_, i) => { const date = new Date(now); date.setDate(now.getDate() + i); return { day: dayOf(date) as string, date, i } })
  const openDays = days.filter(d => !limited || free.has(d.day))
  const lockedDays = days.filter(d => limited && !free.has(d.day))

  async function fillWeek() {
    const limit = Number(budget)
    if (!Number.isSafeInteger(limit) || limit < 1) {
      setStatus('Enter a weekly budget in pesos.')
      return
    }
    const { added, message } = suggestMeals(mealPlan, limit)
    if (!added.length) {
      setStatus(message)
      return
    }
    setSaving(true)
    const saved = await fillMealPlan(added)
    if (saved) {
      haptic.success()
      setStatus(message)
    }
    setSaving(false)
  }

  const row = ({ day, date, i }: (typeof days)[number], locked: boolean) => {
    const cost = plannedCost(mealPlan.filter(entry => entry.day === day))
    return (
      <View key={day} style={{ gap: 12, opacity: locked ? 0.6 : 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <T v="title3" accessibilityRole="header">{i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : DAY_NAMES[day]}</T>
          <T v="subhead" color={c.ink2} style={{ flex: 1 }}>{date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</T>
          {locked ? <ProPill /> : cost > 0 && <T v="subhead" color={c.green} style={{ fontWeight: '700' }}>{formatPesos(cost)}</T>}
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {MEALS.slice(0, 3).map(meal => {
            const entry = mealPlan.find(value => value.day === day && value.meal === meal)
            const recipe = entry ? recipeBySlug.get(entry.recipeSlug) : undefined
            return (
              <Press key={meal} onPress={() => locked ? openPaywall('meal_plan') : router.push({ pathname: '/meal-pick', params: { day, meal } })} scale={0.95}
                accessibilityLabel={recipe ? `${DAY_NAMES[day]} ${meal}, ${recipe.title}. Change` : `Add ${DAY_NAMES[day]} ${meal}`} style={{ flex: 1, gap: 7 }}>
                <View style={{ aspectRatio: 1, borderRadius: radius.md, overflow: 'hidden', backgroundColor: c.fill, alignItems: 'center', justifyContent: 'center' }}>
                  {recipe ? <Image source={recipe.image} placeholder={recipe.placeholder} style={{ width: '100%', height: '100%' }} contentFit="cover" placeholderContentFit="cover" transition={150} /> : <PlusIcon size={24} color={c.green} />}
                </View>
                <View style={{ gap: 1, minHeight: 52 }}>
                  <T v="caption" color={c.ink2}>{meal}</T>
                  <T v="footnote" color={recipe ? c.ink : c.green} numberOfLines={2} style={{ fontWeight: '600', lineHeight: 17 }}>{recipe ? recipe.title : 'Add'}</T>
                </View>
              </Press>
            )
          })}
        </View>
      </View>
    )
  }

  return (
    <View style={{ gap: 26 }}>
      {isPro && <View style={{ backgroundColor: c.greenSoft, borderRadius: radius.xl, padding: 18, gap: 14 }}>
        <View style={{ gap: 3 }}>
          <T v="title3">Fill my week</T>
          <T v="subhead" color={c.ink2}>Set a budget for one serving per meal. Meals you already planned stay.</T>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', width: 112, height: 48, paddingHorizontal: 16, borderRadius: radius.pill, backgroundColor: c.card, gap: 5 }}>
            <T v="headline" color={c.ink2}>₱</T>
            <TextInput value={budget} onChangeText={value => { setBudget(value.replace(/[^0-9]/g, '')); setStatus('') }}
              accessibilityLabel="Weekly meal budget" inputMode="numeric" placeholder="1000" placeholderTextColor={c.ink2} maxLength={5}
              style={[type.headline, { flex: 1, minWidth: 45, color: c.ink, paddingVertical: 0, height: '100%' }, noOutline]} />
          </View>
          <Button title="Suggest meals" icon={SparkleGlyph} size="md" loading={saving} onPress={fillWeek} style={{ flex: 1 }} />
        </View>
        {!!status && <T v="footnote" color={c.ink2} accessibilityLiveRegion="polite">{status}</T>}
      </View>}
      {openDays.map(d => row(d, false))}
      {limited && <ProLockCard reason="meal_plan" title="Plan your whole week" body="Fill every day within your budget, with one grocery list for all of it." art={<WeekPreview days={lockedDays} />} />}
      {lockedDays.filter(d => mealPlan.some(entry => entry.day === d.day)).map(d => row(d, true))}
    </View>
  )
}

/** The days Pro opens, already full of food. */
function WeekPreview({ days }: { days: { day: string }[] }) {
  const dishes = findRecipes({ meal: 'Dinner' })
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', gap: 8 }}>
      {days.map(({ day }, i) => (
        <View key={day} style={{ flex: 1, gap: 6, alignItems: 'center' }}>
          <Image source={dishes[i * 3]?.image} placeholder={dishes[i * 3]?.placeholder} style={{ width: '100%', aspectRatio: 1, borderRadius: radius.md, borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)' }} contentFit="cover" placeholderContentFit="cover" />
          <T v="caption" color="#CDE3D7" style={{ fontWeight: '600' }}>{day}</T>
        </View>
      ))}
    </View>
  )
}

// ─── Grocery ─────────────────────────────────────────────────────────────────

function Grocery({ onPlan }: { onPlan: () => void }) {
  const { c } = useTheme()
  const { grocery, saveGrocery, mealPlan } = useApp()
  const [text, setText] = useState('')
  const add = () => {
    const name = text.trim()
    if (!name) return
    haptic.tap()
    void saveGrocery(current => [{ id: uid(), name, checked: false, custom: true }, ...current])
    setText('')
  }
  const { isPro } = useMyPro()
  const fromPlan = () => {
    // Free syncs ingredients from its 3 open days; Pro from the whole week.
    const open = freeDays()
    const ingredients = ingredientsFromPlan(isPro ? mealPlan : mealPlan.filter(e => open.has(e.day)))
    if (!ingredients.length) { if (!isPro) openPaywall('meal_plan'); return }
    haptic.success()
    void saveGrocery(current => addGroceryIngredients(current, ingredients, 'plan'))
  }
  const checked = grocery.filter(item => item.checked)
  const groups = ingredientAisles
    .map(aisle => ({ title: aisle as string, items: grocery.filter(item => !item.checked && groceryAisle(item) === aisle) }))
    .filter(group => group.items.length > 0)
  const sections = checked.length ? [...groups, { title: 'In your basket', items: checked }] : groups

  return (
    <View style={{ gap: 22 }}>
      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', height: 52, borderRadius: radius.pill, backgroundColor: c.fill, paddingLeft: 18, paddingRight: 5 }}>
          <TextInput value={text} onChangeText={setText} onSubmitEditing={add} submitBehavior="submit" placeholder="Add an item" accessibilityLabel="Grocery item" placeholderTextColor={c.ink2} returnKeyType="done" selectionColor={c.green}
            style={[type.body, { flex: 1, height: '100%', color: c.ink, paddingVertical: 0 }, noOutline]} />
          <Press onPress={add} accessibilityLabel="Add item" hitSlop={5} scale={0.9} style={{ width: 42, height: 42, borderRadius: radius.pill, backgroundColor: c.green, alignItems: 'center', justifyContent: 'center' }}>
            <PlusIcon size={20} color={c.onGreen} />
          </Press>
        </View>
        {mealPlan.length > 0 && (
          <Press onPress={fromPlan} scale={0.98} accessibilityLabel={isPro ? 'Add ingredients from this week’s meal plan' : 'Add ingredients from the next 3 days of your meal plan'}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, paddingVertical: 10, paddingHorizontal: 18, borderRadius: radius.lg, backgroundColor: c.greenSoft }}>
            <CalendarTab size={27} color={c.green} />
            <View style={{ flex: 1, gap: 1 }}>
              <T v="headline">Add from your meal plan</T>
              <T v="footnote" color={c.ink2}>{isPro ? 'Ingredients for the whole week' : 'Ingredients for the next 3 days'}</T>
            </View>
            <ChevronRight size={20} color={c.ink2} />
          </Press>
        )}
      </View>
      {grocery.length === 0 && (
        <View style={{ alignItems: 'center', gap: 8, paddingVertical: 28, paddingHorizontal: 20 }}>
          <BasketIcon size={64} />
          <T v="title3" center style={{ marginTop: 6 }}>Your grocery list is empty</T>
          <T v="subhead" color={c.ink2} center>Add an item, or plan some meals and pull in what they need.</T>
          {!mealPlan.length && <Button title="Plan meals" size="md" kind="secondary" onPress={onPlan} style={{ marginTop: 10 }} />}
        </View>
      )}
      {sections.map(({ title, items }) => (
        <View key={title}>
          <T v="subhead" color={c.ink2} accessibilityRole="header" style={{ fontWeight: '600', paddingBottom: 4 }}>{title}</T>
          {items.map((item, index) => {
            // "Eggs · 2 pc" comes from the meal plan: what to get, then how much.
            const [name, ...amount] = item.name.split(' · ')
            return (
              <Animated.View key={item.id} layout={layout} style={{ flexDirection: 'row', alignItems: 'center', marginRight: -12 }}>
                <Press onPress={() => saveGrocery(current => current.map(row => row.id === item.id ? { ...row, checked: !row.checked } : row))} scale={0.98} accessibilityRole="checkbox" accessibilityState={{ checked: item.checked }} aria-checked={item.checked} accessibilityLabel={item.name.replace(' · ', ', ')}
                  style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 54 }}>
                  <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: item.checked ? c.green : c.ink3, backgroundColor: item.checked ? c.green : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                    {item.checked && <Check size={15} color={c.onGreen} strokeWidth={3.2} />}
                  </View>
                  <View style={{ flex: 1, minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: index === items.length - 1 ? 0 : 1, borderColor: c.line }}>
                    <T v="body" color={item.checked ? c.ink2 : c.ink} style={[{ flex: 1 }, item.checked && { textDecorationLine: 'line-through' }]}>{name}</T>
                    {amount.length > 0 && <T v="subhead" color={c.ink2} style={{ fontVariant: ['tabular-nums'] }}>{amount.join(' · ')}</T>}
                  </View>
                </Press>
                <Press onPress={() => saveGrocery(current => current.filter(row => row.id !== item.id))} accessibilityLabel={`Remove ${name}`} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
                  <TrashGlyph size={20} color={c.ink2} />
                </Press>
              </Animated.View>
            )
          })}
        </View>
      ))}
    </View>
  )
}
