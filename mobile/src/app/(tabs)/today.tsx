import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { router } from 'expo-router'
import { Check, ChevronRight, ScanLine } from '@/ui/icons'
import { AlarmIcon, CopilotIcon, DoneIcon, FreeIcon, ScanIcon, TasksIcon, WidgetsIcon } from '@/ui/icons/dormo-icons'
import { useState, type ReactNode } from 'react'
import { Platform, RefreshControl, View } from 'react-native'
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { layout, rise } from '@/design/motion'
import { elevation, radius, useTheme } from '@/design/theme'
import { CapeHeader, SmashCard } from '@/event/pieces'
import { useSeason } from '@/event/season'
import { MEALS, type ClassEntry, type Deadline } from '@/lib/repo'
import { formatRecipeTime, recipeBySlug, recipes } from '@/lib/recipes'
import { changeKind, dateKey, resolveDay, type Change } from '@/lib/live'
import { friendStatus, useCircle } from '@/lib/circle'
import { AvatarStack } from '@/ui/friend-avatar'
import { useLife } from '@/state/life'
import { clockOf, dayOf, formatTime, minutesOf, nextClass, relativeDue } from '@/lib/time'
import { useApp } from '@/state/app'
import { Button, Press, Section, T, haptic } from '@/ui'
import { useNow } from '@/ui/blocks'
import { CampusStatusBar } from '@/ui/campus'
import { DormoPaws, HomeBanner } from '@/ui/home-banner'
import { NextCard } from '@/ui/next-card'
import { TAB_CLEARANCE } from '@/ui/tab-bar'
import { InstallBanner } from '@/ui/install-banner'

export default function Today() {
  const { c, doom } = useTheme()
  const insets = useSafeAreaInsets()
  const { profile, classes, deadlines, mealPlan, saveDeadline, refresh } = useApp()
  const { takeover } = useSeason()
  const [masked, setMasked] = useState(false)
  const [pulling, setPulling] = useState(false)
  const scroll = useSharedValue(0)
  const onScroll = useAnimatedScrollHandler(e => { scroll.set(e.contentOffset.y) })
  // Dormo ducks, or Doomosaur lowers his mask, while the latest comes in from your account.
  async function reload() {
    setPulling(true); setMasked(true)
    await Promise.allSettled([refresh(), new Promise(r => setTimeout(r, 700))])
    setPulling(false); setMasked(false)
  }
  const now = useNow()
  const today = dayOf(now)
  const { life } = useLife()
  const todays = resolveDay(classes, today, dateKey(now), life.changes)
  const next = nextClass(classes, now, life.changes)
  const changeFor = (id: string) => life.changes.find(x => x.id === id && (x.date === dateKey(now) || x.movedTo === dateKey(now)))
  const open = deadlines.filter(d => !d.completed)
  const due = open.slice(0, 3)
  const endOfDay = new Date(now); endOfDay.setHours(23, 59, 59, 999)
  const dueToday = open.filter(d => new Date(d.due) <= endOfDay).length
  // The meal the student is heading for: the one planned for this part of the day, or the next one after it.
  const hour = now.getHours() + now.getMinutes() / 60
  const mealtime = hour < 10.5 ? 'Breakfast' : hour < 15 ? 'Lunch' : 'Dinner'
  const meal = mealPlan.filter(m => m.day === today && MEALS.indexOf(m.meal) >= MEALS.indexOf(mealtime)).sort((a, b) => MEALS.indexOf(a.meal) - MEALS.indexOf(b.meal))[0]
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
  const allowed = filteredSuggested.length ? filteredSuggested : mainMeals
  const timely = allowed.filter(item => item.meal === mealtime)
  const suggestedRecipes = timely.length ? timely : allowed
  const recipe = (meal && recipeBySlug.get(meal.recipeSlug)) || suggestedRecipes[now.getDate() % suggestedRecipes.length]
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const left = todays.filter(t => minutesOf(t.end) > nowMin).length
  const first = profile?.name?.split(' ')[0]

  const dateLabel = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
  const dayLine = !todays.length ? 'No classes today' : left === 0 ? 'Classes done for today' : `${left} ${left === 1 ? 'class' : 'classes'} left today`

  const plain = !doom
  const nextUp = next ? <NextCard next={next} now={now} /> : (
    <View style={[{ borderRadius: radius.xl, backgroundColor: c.card, padding: 20, gap: 16, borderWidth: c.scheme === 'dark' ? 1 : 0, borderColor: c.line }, elevation(c, 3)]}>
      <View style={{ gap: 4, paddingRight: plain ? 24 : 0 }}>
        <T v="title2">Add your schedule</T>
        <T v="subhead" color={c.ink2}>Take a photo of your class schedule and it becomes your week here.</T>
      </View>
      <Button title="Scan my schedule" icon={ScanLine} size="md" onPress={() => router.push('/scan')} />
    </View>
  )

  return (
    <View style={{ flex: 1 }}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16}
        refreshControl={Platform.OS !== 'web' ? <RefreshControl refreshing={pulling} onRefresh={reload} tintColor={c.green} colors={[c.green]} progressBackgroundColor={c.card} progressViewOffset={insets.top} /> : undefined}
        contentContainerStyle={{ paddingTop: plain ? 0 : insets.top + 12, paddingBottom: TAB_CLEARANCE + insets.bottom, paddingHorizontal: 20, gap: 32 }} showsVerticalScrollIndicator={false}>
        {plain
          ? <HomeBanner name={first} now={now} line={dueToday ? `${dayLine} · ${dueToday} due` : dayLine} scroll={scroll} hiding={masked} />
          : <CapeHeader name={first} date={dateLabel} line={left ? `${left} ${left === 1 ? 'class' : 'classes'} left to conquer` : 'Nothing left to conquer'} scroll={scroll} masked={masked} onMask={() => setMasked(!masked)} />}

        {/* Next class: Dormo holds on to its top edge */}
        <View style={plain && { marginTop: -32 }}>
          <View collapsable={false}>{nextUp}</View>
          {plain && <DormoPaws />}
        </View>

        {takeover && <Animated.View entering={rise(2)} style={{ marginTop: -16 }}><SmashCard /></Animated.View>}

        <InstallBanner />

        <Animated.View entering={rise(1)} style={{ flexDirection: 'row' }}>
          <Shortcut icon={TasksIcon} label="Tasks" onPress={() => router.push('/tasks')} />
          <Shortcut icon={AlarmIcon} label="Alarms" onPress={() => router.push('/alarms')} />
          {Platform.OS !== 'web'
            ? <Shortcut icon={WidgetsIcon} label="Widgets" onPress={() => router.push('/widgets')} />
            : <Shortcut icon={ScanIcon} label="Scan" onPress={() => router.push('/scan')} />}
          <Shortcut icon={CopilotIcon} label="Copilot" onPress={() => router.push('/copilot')} />
        </Animated.View>

        <Animated.View entering={rise(2)}>
          <Section title="Today" action="Week" onAction={() => router.navigate('/schedule')}>
            <Panel>
              {todays.length
                ? todays.map((e, i) => <Slot key={e.id} entry={e} nowMin={nowMin} change={changeFor(e.id)} original={classes.find(x => x.id === e.id)} last={i === todays.length - 1} />)
                : <Quiet icon={FreeIcon} title="Free day" body="No classes today. Rest, cook, or get ahead." />}
            </Panel>
          </Section>
        </Animated.View>

        <FriendsNow />

        <Animated.View entering={rise(3)}>
          <Section title="Due soon" action="All tasks" onAction={() => router.push('/tasks')}>
            <Panel>
              {due.length
                ? due.map((d, i) => <DueRow key={d.id} task={d} now={now} last={i === due.length - 1} onDone={() => saveDeadline({ ...d, completed: true })} />)
                : <Quiet icon={DoneIcon} title="All caught up" body="Nothing due. New tasks show up here." />}
            </Panel>
          </Section>
        </Animated.View>

        {recipe && (
          <Animated.View entering={rise(4)}>
            <Section title={meal ? `${meal.meal} today` : `${mealtime} idea`} action="Kitchen" onAction={() => router.navigate('/kitchen')}>
              <Press onPress={() => router.push({ pathname: '/recipe/[slug]', params: { slug: recipe.slug } })} scale={0.98}
                accessibilityLabel={`${recipe.title}, ${formatRecipeTime(recipe.minutes)}, ${recipe.appliance}, ${recipe.cost}`}
                style={[{ height: 216, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: c.fill, justifyContent: 'flex-end' }, elevation(c, 1)]}>
                <Image source={recipe.image} placeholder={recipe.placeholder} style={{ position: 'absolute', inset: 0 }} contentFit="cover" transition={250} />
                <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.78)']} style={{ paddingHorizontal: 20, paddingTop: 56, paddingBottom: 18, gap: 2 }}>
                  <T v="title3" color="#FFFFFF" numberOfLines={2}>{recipe.title}</T>
                  <T v="subhead" color="rgba(255,255,255,0.88)">{formatRecipeTime(recipe.minutes)} · {recipe.appliance} · {recipe.cost}</T>
                </LinearGradient>
              </Press>
            </Section>
          </Animated.View>
        )}
      </Animated.ScrollView>
      {plain && <CampusStatusBar scroll={scroll} now={now} />}
    </View>
  )
}

/** One surface for a whole list, so a section reads as one thing. */
function Panel({ children }: { children: ReactNode }) {
  const { c } = useTheme()
  return <View style={[{ borderRadius: radius.lg, backgroundColor: c.card, borderWidth: c.scheme === 'dark' ? 1 : 0, borderColor: c.line }, elevation(c, 1)]}>{children}</View>
}

function Shortcut({ icon: Icon, label, onPress }: { icon: typeof TasksIcon; label: string; onPress: () => void }) {
  const { c, dark } = useTheme()
  return (
    <Press onPress={onPress} accessibilityLabel={label} scale={0.92} style={{ flex: 1, alignItems: 'center', gap: 8 }}>
      <View style={[{ width: 64, height: 64, borderRadius: radius.lg, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center', borderWidth: dark ? 1 : 0, borderColor: c.line }, elevation(c, 1)]}>
        <Icon size={36} />
      </View>
      <T v="footnote" numberOfLines={1} style={{ fontWeight: '600' }}>{label}</T>
    </Press>
  )
}

const CHANGE_LABEL = { cancel: 'Cancelled', move: 'Moved', room: 'New room', online: 'Online' }

/** One class on today's timeline. The subject colour is the thin bar; the class happening now is lit. */
function Slot({ entry: e, nowMin, change, original, last }: { entry: ClassEntry; nowMin: number; change?: Change; original?: ClassEntry; last: boolean }) {
  const { c, subject } = useTheme()
  const tone = subject(e.color)
  const past = minutesOf(e.end) <= nowMin
  const live = minutesOf(e.start) <= nowMin && !past
  const tag = live ? 'Now' : change ? CHANGE_LABEL[changeKind(change, original)] : null
  return (
    <Press onPress={() => router.push({ pathname: '/class', params: { id: e.id } })} scale={0.985}
      accessibilityLabel={`${e.code || e.subject}, ${formatTime(e.start)} to ${formatTime(e.end)}${e.room ? `, ${e.room}` : ''}${live ? ', happening now' : past ? ', finished' : ''}${change ? `, ${CHANGE_LABEL[changeKind(change, original)]}` : ''}`}
      style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 16 }}>
      <View style={{ width: 80 }}>
        <T v="subhead" color={past ? c.ink2 : c.ink} numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ fontWeight: '600', fontVariant: ['tabular-nums'] }}>{formatTime(e.start)}</T>
        <T v="footnote" color={c.ink2} numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ fontVariant: ['tabular-nums'] }}>{formatTime(e.end)}</T>
      </View>
      <View style={{ width: 4, alignSelf: 'stretch', marginVertical: 14, borderRadius: 2, backgroundColor: tone.bar, opacity: past ? 0.4 : 1 }} />
      <View style={{ flex: 1, minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: 10, marginLeft: 14, paddingRight: 16, paddingVertical: 12, borderBottomWidth: last ? 0 : 1, borderColor: c.line }}>
        <View style={{ flex: 1, gap: 1 }}>
          <T v="headline" color={past ? c.ink2 : c.ink} numberOfLines={1}>{e.code || e.subject}</T>
          <T v="footnote" color={c.ink2} numberOfLines={1}>{[e.code ? e.subject : '', e.room].filter(Boolean).join(' · ')}</T>
        </View>
        {tag ? (
          <View style={{ paddingHorizontal: 10, minHeight: 26, borderRadius: 13, backgroundColor: live ? tone.ink : tone.bg, justifyContent: 'center' }}>
            <T v="caption" color={live ? (c.scheme === 'dark' ? '#10150F' : '#FFFFFF') : tone.ink} style={{ fontWeight: '700' }}>{tag}</T>
          </View>
        ) : past ? <Check size={18} color={c.ink3} strokeWidth={2.4} /> : null}
      </View>
    </Press>
  )
}

/** A task you can finish from Home. The circle takes the subject colour; the date turns red only when it is late. */
function DueRow({ task, now, last, onDone }: { task: Deadline; now: Date; last: boolean; onDone: () => void }) {
  const { c, subject } = useTheme()
  const late = new Date(task.due) < now
  const when = relativeDue(task.due, now)
  return (
    <Animated.View layout={layout} style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Press onPress={() => { haptic.success(); onDone() }} haptics={false} scale={0.85} accessibilityRole="checkbox" accessibilityState={{ checked: false }} accessibilityLabel={`Mark ${task.title} as done`}
        style={{ paddingLeft: 16, paddingRight: 14, height: 64, justifyContent: 'center' }}>
        <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: subject(task.color).bar }} />
      </Press>
      <Press onPress={() => router.push({ pathname: '/task', params: { id: task.id } })} scale={0.985} accessibilityLabel={`${task.title}${task.code ? `, ${task.code}` : ''}, due ${when}, ${clockOf(task.due)}`}
        style={{ flex: 1, minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 12, paddingRight: 16, paddingVertical: 11, borderBottomWidth: last ? 0 : 1, borderColor: c.line }}>
        <View style={{ flex: 1, gap: 1 }}>
          <T v="headline" numberOfLines={1}>{task.title}</T>
          {task.code ? <T v="footnote" color={c.ink2} numberOfLines={1}>{task.code}</T> : null}
        </View>
        <View style={{ alignItems: 'flex-end', gap: 1 }}>
          <T v="subhead" color={late ? c.danger : c.ink} style={{ fontWeight: '600' }}>{when}</T>
          <T v="footnote" color={c.ink2} style={{ fontVariant: ['tabular-nums'] }}>{clockOf(task.due)}</T>
        </View>
      </Press>
    </Animated.View>
  )
}

function Quiet({ icon: Icon, title, body }: { icon: typeof TasksIcon; title: string; body: string }) {
  const { c } = useTheme()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 }}>
      <Icon size={34} />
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
    <Animated.View entering={rise(3)}><Section title="Friends" action="Circles" onAction={() => router.navigate('/circles')}>
      <Press onPress={() => router.navigate('/circles')} scale={0.98} accessibilityLabel={`${title}. ${body}`}
        style={[{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, paddingLeft: 16, borderRadius: radius.lg, backgroundColor: friends.length ? c.card : c.greenSoft }, elevation(c, 1)]}>
        {friends.length ? (
          <AvatarStack people={(free.length ? free : friends)} size={40} />
        ) : (
          <Image source={require('@/assets/mascots/dormosaur-greeting.webp')} style={{ width: 52, height: 52 }} contentFit="contain" accessible={false} />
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
    </Section></Animated.View>
  )
}
