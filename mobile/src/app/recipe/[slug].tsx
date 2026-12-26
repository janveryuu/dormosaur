import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { router, useIsFocused, useLocalSearchParams } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useState, type ReactNode } from 'react'
import { View } from 'react-native'
import Animated, { interpolate, runOnJS, useAnimatedReaction, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { radius, useTheme } from '@/design/theme'
import { addGroceryIngredients, spokenAmount } from '@/lib/kitchen'
import { formatRecipeTime, recipeBySlug, type Recipe } from '@/lib/recipes'
import { useApp } from '@/state/app'
import { Empty, NavHeader, Press, T, haptic } from '@/ui'
import { Liquid } from '@/ui/liquid'
import { useColumnWidth } from '@/ui/campus'
import { useSheet } from '@/ui/docked-header'
import { Check, ChevronLeft } from '@/ui/icons'
import { BasketIcon, BowlGlyph, ClockGlyph, CoinGlyph, DoneIcon, KitchenTab, type DuoIcon } from '@/ui/icons/dormo-icons'
import { CookMode, displayCountdown, phaseText, StepTimer, useIngredientChecklist, useKitchenTimers } from '@/ui/kitchen-cook'

export default function RecipeDetail() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const { session } = useApp()
  const { c } = useTheme()
  const storageKey = `dormosaur:kitchen:${session?.user.id ?? 'local'}:${slug}`
  const recipe = recipeBySlug.get(slug)
  if (!recipe) return (
    <View style={{ flex: 1, backgroundColor: c.grouped }}>
      <NavHeader />
      <Empty title="Recipe not found" body="It may have been renamed. Try searching for the dish." action="Browse recipes" onAction={() => router.navigate('/kitchen')} />
    </View>
  )
  return <RecipeScreen key={storageKey} recipe={recipe} storageKey={storageKey} />
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const LIP = 28

function RecipeScreen({ recipe, storageKey }: { recipe: Recipe; storageKey: string }) {
  const { c, dark, doom } = useTheme()
  const insets = useSafeAreaInsets()
  const sheet = useSheet()
  const width = Math.min(useColumnWidth(), 700)
  const { saveGrocery } = useApp()
  const checklist = useIngredientChecklist(`${storageKey}:ingredients`)
  const timers = useKitchenTimers(`${storageKey}:timers`, recipe.title)
  const [cookStep, setCookStep] = useState<number | null>(null)
  const [grocery, setGrocery] = useState('')
  const cooking = cookStep !== null
  const missing = recipe.ingredients.filter((item, index) => item.name !== 'water' && !checklist.checked.has(index))
  // The step to come back to: whichever timer finishes, or finished, first.
  const active = recipe.steps.map((_, i) => ({ i, timer: timers.state(i) })).filter(x => x.timer?.running).sort((a, b) => a.timer!.seconds - b.timer!.seconds)[0]

  const photo = Math.round(Math.min(width * 0.92, 420)) + insets.top
  const edge = photo - LIP - insets.top - 52
  const reduce = useReducedMotion()
  const focused = useIsFocused()
  const scroll = useSharedValue(0)
  const onScroll = useAnimatedScrollHandler(e => { scroll.set(e.contentOffset.y) })
  // The photo drifts slower than the page, and stretches when pulled.
  const hero = useAnimatedStyle(() => {
    const y = scroll.get()
    if (reduce) return { transform: [{ translateY: 0 }, { scale: 1 }] }
    return { transform: [{ translateY: y < 0 ? y / 2 : y * 0.35 }, { scale: y < 0 ? 1 - y / photo : 1 }] }
  })
  const bar = useAnimatedStyle(() => ({ opacity: interpolate(scroll.get(), [edge - 24, edge + 16], [0, 1], 'clamp') }))
  const [past, setPast] = useState(false)
  useAnimatedReaction(() => scroll.get() > edge, (is, was) => { if (is !== was) runOnJS(setPast)(is) })

  async function addMissing() {
    let count = 0
    const saved = await saveGrocery(current => {
      const updated = addGroceryIngredients(current, missing, 'recipe')
      count = updated.length - current.length
      return updated
    })
    if (!saved) return
    if (count) haptic.success()
    setGrocery(count ? `Added ${count} ${count === 1 ? 'item' : 'items'} to Grocery` : 'Already on your grocery list')
  }

  const back = () => router.canGoBack() ? router.back() : router.navigate('/kitchen')
  const hidden = { accessibilityElementsHidden: cooking, importantForAccessibility: cooking ? 'no-hide-descendants' : 'auto', 'aria-hidden': cooking || undefined } as const
  const have = recipe.ingredients.filter((_, i) => checklist.checked.has(i)).length
  const settled = grocery || (missing.length ? '' : 'You have everything')

  return (
    <View style={{ flex: 1, backgroundColor: sheet }}>
      {focused && !cooking && <StatusBar style={!past || dark ? 'light' : 'dark'} />}
      <Animated.ScrollView {...hidden} onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false}
        style={{ width: '100%', maxWidth: 700, alignSelf: 'center' }} contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}>
        <Animated.View style={[{ height: photo, backgroundColor: c.fill }, hero]}>
          <Image source={recipe.image} placeholder={recipe.placeholder} style={{ width: '100%', height: '100%' }} contentFit="cover" placeholderContentFit="cover" transition={200} accessibilityLabel={recipe.title} />
          <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0.5)', 'rgba(0,0,0,0)']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: insets.top + 76 }} />
        </Animated.View>

        <View style={{ marginTop: -LIP, borderTopLeftRadius: doom ? 0 : LIP, borderTopRightRadius: doom ? 0 : LIP, backgroundColor: sheet, paddingHorizontal: 20, paddingTop: 24, gap: 34 }}>
          <View style={{ gap: 20 }}>
            <View style={{ gap: 6 }}>
              <T v="subhead" color={c.green} style={{ fontWeight: '700' }}>{recipe.meal === 'Snack' ? 'Merienda' : recipe.meal}, {recipe.appliance.toLowerCase()}</T>
              <T v="title1" accessibilityRole="header">{recipe.title}</T>
              <T v="callout" color={c.ink2}>{recipe.blurb}</T>
            </View>
            <View style={{ flexDirection: 'row', paddingVertical: 16, borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.line }}>
              <Fact icon={ClockGlyph} value={formatRecipeTime(recipe.minutes)} label="Total time" />
              <Fact icon={CoinGlyph} value={recipe.cost} label="Per serving" divided />
              <Fact icon={BowlGlyph} value={String(recipe.servings)} label={recipe.servings === 1 ? 'Serving' : 'Servings'} divided />
            </View>
            <TimeSplit recipe={recipe} />
          </View>

          <View>
            <Heading title="Ingredients" note={have ? `${have} of ${recipe.ingredients.length} ready` : 'Tick what you have'} />
            {recipe.ingredients.map((ingredient, index) => {
              const on = checklist.checked.has(index)
              return (
                <Press key={index} scale={0.98} disabled={!checklist.ready} onPress={() => { checklist.toggle(index); setGrocery('') }}
                  accessibilityRole="checkbox" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={`${ingredient.name}, ${spokenAmount(ingredient.amount, ingredient.unit)}`}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 52 }}>
                  <View style={{ width: 26, height: 26, borderRadius: doom ? 4 : 13, borderWidth: 2, borderColor: on ? c.green : c.ink3, backgroundColor: on ? c.jewel : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                    {on && <Check size={15} color={c.onGreen} strokeWidth={3.2} />}
                  </View>
                  <View style={{ flex: 1, minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: index === recipe.ingredients.length - 1 ? 0 : 1, borderColor: c.line }}>
                    <T v="body" color={on ? c.ink2 : c.ink} style={[{ flex: 1 }, on && { textDecorationLine: 'line-through' }]}>{cap(ingredient.name)}</T>
                    <T v="subhead" color={c.ink2} style={{ fontWeight: '600', fontVariant: ['tabular-nums'] }}>{spokenAmount(ingredient.amount, ingredient.unit)}</T>
                  </View>
                </Press>
              )
            })}
            <Press onPress={settled ? undefined : addMissing} haptics={!settled} disabled={!checklist.ready} scale={settled ? 1 : 0.98} accessibilityState={{ disabled: !!settled }} accessibilityLiveRegion="polite" accessibilityLabel={settled || `Add ${missing.length} missing to Grocery`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, marginTop: 12, paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.lg, backgroundColor: c.greenSoft }}>
              {settled ? <DoneIcon size={30} /> : <BasketIcon size={32} />}
              <T v="headline" color={c.greenInk} style={{ flex: 1 }}>{settled || `Add ${missing.length} missing to Grocery`}</T>
            </Press>
            {!!recipe.allergens.length && (
              <T v="footnote" color={c.ink2} style={{ marginTop: 14 }}>
                <T v="footnote" style={{ fontWeight: '700' }}>Contains {recipe.allergens.join(', ').toLowerCase()}.</T> Check the labels on packaged items.
              </T>
            )}
          </View>

          <View>
            <Heading title="Steps" note={`${recipe.steps.length} steps`} />
            <View style={{ marginTop: 8 }}>
              {recipe.steps.map((step, index) => {
                const end = index === recipe.steps.length - 1
                return (
                  <View key={index} style={{ flexDirection: 'row', gap: 14 }}>
                    <View style={{ alignItems: 'center' }}>
                      <Press accessibilityLabel={`Cook from step ${index + 1}`} onPress={() => setCookStep(index)} hitSlop={6} scale={0.9} style={{ width: 34, height: 34, borderRadius: doom ? 4 : 17, backgroundColor: c.greenSoft, alignItems: 'center', justifyContent: 'center' }}>
                        <T v="subhead" color={c.greenInk} maxFontSizeMultiplier={1.15} style={{ fontWeight: '800' }}>{index + 1}</T>
                      </Press>
                      {!end && <View style={{ flex: 1, width: 2, marginVertical: 6, borderRadius: 1, backgroundColor: c.fillStrong }} />}
                    </View>
                    <View style={{ flex: 1, gap: 6, paddingTop: 7, paddingBottom: end ? 0 : 28 }}>
                      <T v="footnote" color={c.ink2} style={{ fontWeight: '600' }}>{phaseText[step.phase]}, {formatRecipeTime(step.minutes)}</T>
                      <T v="body" style={{ lineHeight: 25 }}>{step.text}</T>
                      {step.timer && <View style={{ marginTop: 6 }}><StepTimer timers={timers} step={step} index={index} /></View>}
                    </View>
                  </View>
                )
              })}
            </View>
          </View>

          {!!recipe.tip && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: doom ? c.card : c.warnSoft, borderRadius: radius.xl, paddingVertical: 14, paddingLeft: 14, paddingRight: 18 }}>
              <Image source={require('@/assets/images/chef-dormosaur.webp')} style={{ width: 76, height: 76 }} contentFit="contain" accessible={false} />
              <View style={{ flex: 1, gap: 2 }}>
                <T v="headline">Dormo’s tip</T>
                <T v="subhead" color={c.ink2}>{recipe.tip}</T>
              </View>
            </View>
          )}
        </View>
      </Animated.ScrollView>

      {/* The dish's name takes over once its photo has scrolled away. */}
      <View {...hidden} pointerEvents={cooking ? 'none' : 'box-none'} style={{ position: 'absolute', width: '100%', maxWidth: 700, alignSelf: 'center', top: 0, height: insets.top + 60, paddingTop: insets.top }}>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', inset: 0, backgroundColor: sheet, borderBottomWidth: 1, borderColor: c.line, paddingTop: insets.top, paddingHorizontal: 72, justifyContent: 'center' }, bar]}>
          <T v="headline" center numberOfLines={1} maxFontSizeMultiplier={1.15} accessible={false}>{recipe.title}</T>
        </Animated.View>
        <Press onPress={back} accessibilityLabel="Back" hitSlop={6} scale={0.9}
          style={{ marginLeft: 16, marginTop: 8, width: 44, height: 44, borderRadius: doom ? 4 : 22, alignItems: 'center', justifyContent: 'center', backgroundColor: past ? c.fill : dark ? 'rgba(18,22,20,0.82)' : 'rgba(255,255,255,0.94)' }}>
          <ChevronLeft size={23} color={c.ink} strokeWidth={2.6} style={{ marginLeft: -2 }} />
        </Press>
      </View>

      <View {...hidden} pointerEvents={cooking ? 'none' : 'box-none'} style={{ position: 'absolute', width: '100%', maxWidth: 700, alignSelf: 'center', bottom: 0 }}>
        <LinearGradient pointerEvents="none" colors={[sheet + '00', sheet]} locations={[0, 0.42]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
        <Press onPress={() => setCookStep(active?.i ?? 0)} scale={0.97} accessibilityLabel={active ? `Back to step ${active.i + 1}` : 'Start cooking'}
          style={{ marginHorizontal: 20, marginTop: 26, marginBottom: Math.max(insets.bottom, 10) + 8, height: 58, borderRadius: radius.pill, backgroundColor: c.jewel, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          <Liquid />
          <KitchenTab size={24} color={c.onGreen} />
          <T v="headline" color={c.onGreen} maxFontSizeMultiplier={1.2} style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>{active ? `Back to step ${active.i + 1}, ${displayCountdown(active.timer!.seconds)}` : 'Start cooking'}</T>
        </Press>
      </View>

      {cooking && <CookMode recipe={recipe} timers={timers} initialStep={cookStep} onClose={() => setCookStep(null)} />}
    </View>
  )
}

function Heading({ title, note }: { title: string; note: string }) {
  const { c } = useTheme()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, marginBottom: 4 }}>
      <T v="title2" accessibilityRole="header" style={{ flex: 1 }}>{title}</T>
      <T v="subhead" color={c.ink2} style={{ fontVariant: ['tabular-nums'] }}>{note}</T>
    </View>
  )
}

function Fact({ icon: Icon, value, label, divided }: { icon: DuoIcon; value: string; label: string; divided?: boolean }): ReactNode {
  const { c } = useTheme()
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={{ flex: 1, alignItems: 'center', gap: 5, borderLeftWidth: divided ? 1 : 0, borderColor: c.line }}>
      <Icon size={25} color={c.green} />
      <View style={{ alignItems: 'center' }}>
        <T v="headline" maxFontSizeMultiplier={1.2} style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>{value}</T>
        <T v="caption" color={c.ink2} maxFontSizeMultiplier={1.2}>{label}</T>
      </View>
    </View>
  )
}

/** Where the time goes, so a long rest does not look like a long cook. */
function TimeSplit({ recipe }: { recipe: Recipe }) {
  const { c, subject } = useTheme()
  const parts = [
    { name: 'Prep', minutes: recipe.prepMinutes, color: subject(4).bar },
    { name: 'Cook', minutes: recipe.cookMinutes, color: c.green },
    { name: 'Rest', minutes: recipe.restMinutes, color: subject(1).bar },
  ].filter(p => p.minutes > 0)
  if (parts.length < 2) return null
  return (
    <View accessible accessibilityLabel={parts.map(p => `${p.name} ${formatRecipeTime(p.minutes)}`).join(', ')} style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 3, height: 8 }}>
        {parts.map(p => <View key={p.name} style={{ flex: Math.max(p.minutes, recipe.minutes * 0.05), borderRadius: 4, backgroundColor: p.color }} />)}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 4 }}>
        {parts.map(p => (
          <View key={p.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: p.color }} />
            <T v="footnote" color={c.ink2}>{p.name} <T v="footnote" style={{ fontWeight: '700' }}>{formatRecipeTime(p.minutes)}</T></T>
          </View>
        ))}
      </View>
    </View>
  )
}
