import { Image } from 'expo-image'
import { router } from 'expo-router'
import type { SFSymbol } from 'expo-symbols'
import { AlarmClock, CheckCircle2, ChevronRight, LayoutGrid, ListChecks, ScanLine, Settings, Sparkles, Sun, type LucideIcon } from 'lucide-react-native'
import { useState } from 'react'
import { Platform, RefreshControl, View } from 'react-native'
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { rise } from '@/design/motion'
import { elevation, radius, useTheme } from '@/design/theme'
import { CapeHeader, SmashCard } from '@/event/pieces'
import { useSeason } from '@/event/season'
import type { ClassEntry } from '@/lib/repo'
import { formatRecipeTime, recipeBySlug, recipes } from '@/lib/recipes'
import { changeKind, dateKey, resolveDay, type Change } from '@/lib/live'
import { friendStatus, useCircle } from '@/lib/circle'
import { AvatarStack } from '@/ui/friend-avatar'
import { useLife } from '@/state/life'
import { dayOf, formatTime, greeting, minutesOf, nextClass } from '@/lib/time'
import { useApp } from '@/state/app'
import { Press, Section, T } from '@/ui'
import { TaskRow, useNow } from '@/ui/blocks'
import { NextCard } from '@/ui/next-card'
import { Sym } from '@/ui/symbol'
import { TAB_CLEARANCE } from '@/ui/tab-bar'
import { InstallBanner } from '@/ui/install-banner'

export default function Today() {
  const { c, dark, doom } = useTheme()
  const insets = useSafeAreaInsets()
  const { profile, classes, deadlines, mealPlan, saveDeadline, refresh } = useApp()
  const { phase } = useSeason()
  const [masked, setMasked] = useState(false)
  const [pulling, setPulling] = useState(false)
  const scroll = useSharedValue(0)
  const onScroll = useAnimatedScrollHandler(e => { scroll.set(e.contentOffset.y) })
  // Doomosaur lowers his mask while he fetches the latest from your account.
  async function reload() {
    setPulling(true); setMasked(true)
    await Promise.all([refresh(), new Promise(r => setTimeout(r, 700))])
    setPulling(false); setMasked(false)
  }
  const now = useNow()
  const today = dayOf(now)
  const { life } = useLife()
  const todays = resolveDay(classes, today, dateKey(now), life.changes)
  const next = nextClass(classes, now, life.changes)
  const changeFor = (id: string) => life.changes.find(x => x.id === id && (x.date === dateKey(now) || x.movedTo === dateKey(now)))
  const due = deadlines.filter(d => !d.completed).slice(0, 3)
  const meal = mealPlan.find(m => m.day === today)
  const mainMeals = recipes.filter(item => item.meal === 'Breakfast' || item.meal === 'Lunch' || item.meal === 'Dinner')
  const normKey = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '')
  const userApps = profile?.appliances?.length ? new Set(profile.appliances.map(normKey)) : null
  const diet = (profile?.dietary_preference || '').toLowerCase()
  const dietSafe = (item: (typeof recipes)[number]) => {
    if (!diet || diet === 'none' || diet === 'unspecified') return true
    const hay = `${item.title} ${item.allergens.join(' ')} ${item.ingredients.map(i => i.name).join(' ')}`.toLowerCase()
    if (diet.includes('vegan')) return !/(egg|milk|cheese|butter|cream|meat|pork|beef|chicken|fish|tuna|sardine|shrimp)/.test(hay)
    if (diet.includes('vegetarian')) return !/(meat|pork|beef|chicken|fish|tuna|sardine|shrimp|bacon|ham|hotdog|corned)/.test(hay)
    if (diet.includes('pork') || diet.includes('halal')) return !/(pork|bacon|ham|chorizo|longganisa)/.test(hay)
    if (diet.includes('dairy') || diet.includes('lactose')) return !/(milk|cheese|butter|cream|yogurt)/.test(hay)
    return true
  }
  const filteredSuggested = mainMeals.filter(item => {
    const appOk = !userApps || item.appliance === 'No cook' || userApps.has(normKey(item.appliance))
    return appOk && dietSafe(item)
  })
  const suggestedRecipes = filteredSuggested.length ? filteredSuggested : mainMeals
  const recipe = (meal && recipeBySlug.get(meal.recipeSlug)) || suggestedRecipes[now.getDate() % suggestedRecipes.length]
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const left = todays.filter(t => minutesOf(t.end) > nowMin).length
  const first = profile?.name?.split(' ')[0]

  const dateLabel = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
  const dayLine = !todays.length ? 'No classes today' : left === 0 ? 'Classes done for today' : `${left} ${left === 1 ? 'class' : 'classes'} left today`

  return (
    <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16}
      refreshControl={doom && Platform.OS !== 'web' ? <RefreshControl refreshing={pulling} onRefresh={reload} tintColor={c.green} colors={[c.green]} progressBackgroundColor={c.card} progressViewOffset={insets.top} /> : undefined}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: TAB_CLEARANCE + insets.bottom, paddingHorizontal: 20, gap: 32 }} showsVerticalScrollIndicator={false}>
      {/* Header */}
      {doom ? <CapeHeader name={first} date={dateLabel} line={left ? `${left} ${left === 1 ? 'class' : 'classes'} left to conquer` : 'Nothing left to conquer'} scroll={scroll} masked={masked} onMask={() => setMasked(!masked)} /> : <Animated.View entering={rise(0)} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <T v="largeTitle" accessibilityRole="header">{greeting(now)}{first ? `,\n${first}` : ''}</T>
          <T v="subhead" color={c.ink2}>{dateLabel} · {dayLine}</T>
        </View>
        <Press onPress={() => router.navigate('/settings')} accessibilityLabel="Settings" scale={0.9} hitSlop={4}
          style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: dark ? c.fill : c.card, alignItems: 'center', justifyContent: 'center', marginTop: 2, borderWidth: dark ? 0 : 0.5, borderColor: c.line }}>
          <Sym name="gearshape" fallback={Settings} size={21} color={c.ink} />
        </Press>
      </Animated.View>}

      <InstallBanner />

      {/* Next class */}
      <Animated.View entering={rise(1)}>
        {next ? <NextCard next={next} now={now} /> : (
          <Press onPress={() => router.push('/scan')} scale={0.98} accessibilityLabel="Scan your schedule"
            style={[{ borderRadius: radius.lg, backgroundColor: c.card, padding: 20, gap: 14 }, elevation(c, 2)]}>
            <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: c.greenSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Sym name="viewfinder" fallback={ScanLine} size={22} color={c.green} />
            </View>
            <View style={{ gap: 4 }}>
              <T v="title3">Add your schedule</T>
              <T v="subhead" color={c.ink2}>Take a photo of your class schedule and it becomes your week here.</T>
            </View>
          </Press>
        )}
      </Animated.View>

      {phase === 'live' && <Animated.View entering={rise(2)} style={{ marginTop: -16 }}><SmashCard /></Animated.View>}

      {/* Shortcuts */}
      <Animated.View entering={rise(2)} style={{ flexDirection: 'row', gap: 10 }}>
        <Shortcut sf="checklist" icon={ListChecks} label="Tasks" onPress={() => router.push('/tasks')} />
        <Shortcut sf="alarm" icon={AlarmClock} label="Alarms" onPress={() => router.push('/alarms')} />
        {Platform.OS !== 'web' && <Shortcut sf="square.grid.2x2" icon={LayoutGrid} label="Widgets" onPress={() => router.push('/widgets')} />}
        <Shortcut sf="sparkles" icon={Sparkles} label="Copilot" onPress={() => router.push('/copilot')} />
      </Animated.View>

      {/* Today */}
      <Animated.View entering={rise(3)}>
        <Section title="Today" action="Week" onAction={() => router.navigate('/schedule')}>
          {todays.length ? (
            <View style={{ gap: 8 }}>
              {todays.map(e => <Slot key={e.id} entry={e} nowMin={nowMin} change={changeFor(e.id)} original={classes.find(x => x.id === e.id)} />)}
            </View>
          ) : (
            <Quiet sf="sun.max" icon={Sun} title="Free day" body="No classes today. Rest, cook, or get ahead." />
          )}
        </Section>
      </Animated.View>

      {/* Friends */}
      <Animated.View entering={rise(4)}>
        <FriendsNow />
      </Animated.View>

      {/* Deadlines */}
      <Animated.View entering={rise(4)}>
        <Section title="Due soon" action="All tasks" onAction={() => router.push('/tasks')}>
          {due.length ? (
            <View style={{ gap: 10 }}>
              {due.map(d => <TaskRow key={d.id} task={d} onToggle={() => saveDeadline({ ...d, completed: !d.completed })} />)}
            </View>
          ) : (
            <Quiet sf="checkmark.circle" icon={CheckCircle2} title="All caught up" body="Nothing due. New tasks show up here." />
          )}
        </Section>
      </Animated.View>

      {/* Meal */}
      {recipe && (
        <Animated.View entering={rise(5)}>
          <Section title={meal ? `${meal.meal} today` : 'Try today'} action="Kitchen" onAction={() => router.navigate('/kitchen')}>
            <Press onPress={() => router.push({ pathname: '/recipe/[slug]', params: { slug: recipe.slug } })} scale={0.98}
              style={[{ borderRadius: radius.lg, overflow: 'hidden', backgroundColor: c.card }, elevation(c, 1)]}>
              <Image source={recipe.image} placeholder={recipe.placeholder} style={{ height: 150 }} contentFit="cover" transition={250} />
              <View style={{ padding: 16, gap: 4 }}>
                <T v="headline">{recipe.title}</T>
                <T v="footnote" color={c.ink2}>{formatRecipeTime(recipe.minutes)} · {recipe.appliance} · {recipe.cost}</T>
              </View>
            </Press>
          </Section>
        </Animated.View>
      )}
    </Animated.ScrollView>
  )
}

/** Quiet tile: one tint for every glyph, the label carries the meaning. */
function Shortcut({ sf, icon, label, onPress }: { sf: SFSymbol; icon: LucideIcon; label: string; onPress: () => void }) {
  const { c, dark } = useTheme()
  return (
    <Press onPress={onPress} accessibilityLabel={label} scale={0.94}
      style={[{ flex: 1, height: 80, borderRadius: radius.md, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: dark ? 1 : 0, borderColor: c.line }, elevation(c, 1)]}>
      <Sym name={sf} fallback={icon} size={22} color={c.green} />
      <T v="footnote" style={{ fontWeight: '600' }}>{label}</T>
    </Press>
  )
}

/** One class in today's list, washed in the subject's colour. */
const CHANGE_LABEL = { cancel: 'Cancelled', move: 'Moved', room: 'New room', online: 'Online' }

function Slot({ entry: e, nowMin, change, original }: { entry: ClassEntry; nowMin: number; change?: Change; original?: ClassEntry }) {
  const { subject } = useTheme()
  const tone = subject(e.color)
  const past = minutesOf(e.end) <= nowMin
  const live = minutesOf(e.start) <= nowMin && !past
  return (
    <Press onPress={() => router.push({ pathname: '/class', params: { id: e.id } })} scale={0.985}
      accessibilityLabel={`${e.code || e.subject}, ${formatTime(e.start)} to ${formatTime(e.end)}${e.room ? `, ${e.room}` : ''}${live ? ', happening now' : past ? ', finished' : ''}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 14, borderRadius: radius.md, backgroundColor: tone.bg, borderWidth: live ? 1.5 : 0, borderColor: tone.bar, opacity: past ? 0.55 : 1 }}>
      <View style={{ width: 76 }}>
        <T v="subhead" color={tone.ink} numberOfLines={1} style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>{formatTime(e.start)}</T>
        <T v="caption" color={tone.ink} numberOfLines={1} style={{ opacity: 0.7, fontVariant: ['tabular-nums'] }}>{formatTime(e.end)}</T>
      </View>
      <View style={{ flex: 1 }}>
        <T v="headline" color={tone.ink} numberOfLines={1}>{e.code || e.subject}</T>
        <T v="footnote" color={tone.ink} numberOfLines={1} style={{ opacity: 0.75 }}>{[e.code ? e.subject : '', e.room].filter(Boolean).join(' · ')}</T>
      </View>
      {change && !live && (
        <View style={{ paddingHorizontal: 9, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: tone.ink, justifyContent: 'center' }}>
          <T v="caption" color={tone.ink} style={{ fontWeight: '700' }}>{CHANGE_LABEL[changeKind(change, original)]}</T>
        </View>
      )}
      {live && (
        <View style={{ paddingHorizontal: 9, height: 24, borderRadius: 12, backgroundColor: tone.ink, justifyContent: 'center' }}>
          <T v="caption" color={tone.bg} style={{ fontWeight: '700' }}>Now</T>
        </View>
      )}
    </Press>
  )
}

function Quiet({ sf, icon, title, body }: { sf: SFSymbol; icon: LucideIcon; title: string; body: string }) {
  const { c, dark } = useTheme()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: radius.lg, backgroundColor: c.card, borderWidth: dark ? 1 : 0, borderColor: c.line }}>
      <Sym name={sf} fallback={icon} size={22} color={c.ink3} />
      <View style={{ flex: 1, gap: 2 }}>
        <T v="headline">{title}</T>
        <T v="footnote" color={c.ink2}>{body}</T>
      </View>
    </View>
  )
}

/** Who's free right now, one tap from Circles. */
function FriendsNow() {
  const { c } = useTheme()
  const { me, snap, status, now } = useCircle()
  if (!me || status === 'offline' || !snap) return null
  const friends = snap.friends
  const free = friends.filter(f => friendStatus(f, now).free)
  const pending = snap.plans.filter(p => p.recipient === me && p.accepted === null).length
  const title = !friends.length
    ? 'Find breaks with friends'
    : pending
      ? `${pending} new ${pending === 1 ? 'invite' : 'invites'}`
      : free.length
        ? `${free.slice(0, 2).map(f => f.name).join(' and ')}${free.length > 2 ? ` +${free.length - 2}` : ''} ${free.length === 1 ? 'is' : 'are'} free`
        : 'No friends free right now'
  const body = !friends.length
    ? 'Add a classmate in Circles and see when you are both free.'
    : pending
      ? 'Tap to accept or decline.'
      : free.length
        ? 'Plan lunch, study or a quick hangout.'
        : friends.map(f => friendStatus(f, now)).find(s => s.text.startsWith('Free'))?.text ?? 'Shared free time shows up here.'
  return (
    <Section title="Friends" action="Circles" onAction={() => router.navigate('/circles')}>
      <Press onPress={() => router.navigate('/circles')} scale={0.98} accessibilityLabel={`${title}. ${body}`}
        style={[{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, paddingLeft: 16, borderRadius: radius.lg, backgroundColor: friends.length ? c.card : c.greenSoft }, elevation(c, 1)]}>
        {friends.length ? (
          <AvatarStack people={(free.length ? free : friends)} size={40} />
        ) : (
          <Image source={require('@/assets/mascots/dormosaur-greeting.png')} style={{ width: 52, height: 52 }} contentFit="contain" accessible={false} />
        )}
        <View style={{ flex: 1, gap: 2 }}>
          <T v="headline" numberOfLines={1}>{title}</T>
          <T v="footnote" color={c.ink2} numberOfLines={2}>{body}</T>
        </View>
        {pending ? (
          <View style={{ minWidth: 24, height: 24, paddingHorizontal: 7, borderRadius: 12, backgroundColor: c.danger, alignItems: 'center', justifyContent: 'center' }}>
            <T v="caption" color="#FFFFFF" style={{ fontWeight: '800' }}>{pending}</T>
          </View>
        ) : (
          <ChevronRight size={20} color={c.ink3} />
        )}
      </Press>
    </Section>
  )
}
