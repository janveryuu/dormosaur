import { useLife } from '@/state/life'
import { dateKey, resolveDay } from '@/lib/live'
import { Image } from 'expo-image'
import { router } from 'expo-router'
import type { SFSymbol } from 'expo-symbols'
import { Settings, CheckCircle2, type LucideIcon } from 'lucide-react-native'
import { ScrollView, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { rise } from '@/design/motion'
import { elevation, radius, useTheme } from '@/design/theme'

import { formatRecipeTime, recipes } from '@/lib/recipes'
import { dayOf, formatTime, greeting, minutesOf, nextClass } from '@/lib/time'
import { useApp } from '@/state/app'
import { Press, Section, T } from '@/ui'
import { TaskRow, useNow } from '@/ui/blocks'

import { Sym } from '@/ui/symbol'
import { TAB_CLEARANCE } from '@/ui/tab-bar'

export default function Today() {
  const { c, dark } = useTheme()
  const insets = useSafeAreaInsets()
  const { profile, classes, deadlines, mealPlan, saveDeadline } = useApp()
  const now = useNow()
  const today = dayOf(now)
  const { life, ready } = useLife()
  const { loadFailed, refresh } = useApp()
  const todays = resolveDay(classes, today, dateKey(now), life.changes)
  const next = nextClass(classes, now, life.changes)
  const due = deadlines.filter((d) => !d.completed).slice(0, 3)
  const meal = mealPlan.find(
    (m) =>
      m.day === today &&
      m.meal === (now.getHours() < 11 ? 'Breakfast' : now.getHours() < 16 ? 'Lunch' : 'Dinner'),
  )
  const mainMeals = recipes.filter(
    (item) => item.meal === 'Breakfast' || item.meal === 'Lunch' || item.meal === 'Dinner',
  )
  const normKey = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '')
  const userApps = profile?.appliances?.length ? new Set(profile.appliances.map(normKey)) : null
  const diet = (profile?.dietary_preference || '').toLowerCase()
  const dietSafe = (item: (typeof recipes)[number]) => {
    if (!diet || diet === 'none' || diet === 'unspecified') return true
    const hay =
      `${item.title} ${item.allergens.join(' ')} ${item.ingredients.map((i) => i.name).join(' ')}`.toLowerCase()
    if (diet.includes('vegan'))
      return !/(egg|milk|cheese|butter|cream|meat|pork|beef|chicken|fish|tuna|sardine|shrimp)/.test(hay)
    if (diet.includes('vegetarian'))
      return !/(meat|pork|beef|chicken|fish|tuna|sardine|shrimp|bacon|ham|hotdog|corned)/.test(hay)
    if (diet.includes('pork') || diet.includes('halal'))
      return !/(pork|bacon|ham|chorizo|longganisa)/.test(hay)
    if (diet.includes('dairy') || diet.includes('lactose'))
      return !/(milk|cheese|butter|cream|yogurt)/.test(hay)
    return true
  }
  const filteredSuggested = mainMeals.filter((item) => {
    const appOk = !userApps || item.appliance === 'No cook' || userApps.has(normKey(item.appliance))
    return appOk && dietSafe(item)
  })
  const suggestedRecipes = filteredSuggested.filter(
    (item) => item.meal === (now.getHours() < 11 ? 'Breakfast' : now.getHours() < 16 ? 'Lunch' : 'Dinner'),
  )
  const recipe = meal
    ? filteredSuggested.find((item) => item.slug === meal.recipeSlug)
    : suggestedRecipes[now.getDate() % suggestedRecipes.length]
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const left = todays.filter((t) => minutesOf(t.end) > nowMin).length
  const first = profile?.name?.split(' ')[0]

  const dateLabel = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
  const remaining = todays.filter((e) => minutesOf(e.end) > nowMin && e.id !== next?.entry.id)
  const gap = next ? minutesOf(next.entry.start) - nowMin - life.travel : 0
  const same = next && dateKey(next.startsAt) === dateKey(now)
  const pause = same && !next.live && gap >= 15 && left < todays.length
  const tools = (mode = 'tools') => router.push({ pathname: '/life', params: { mode } })
  if (loadFailed || !ready)
    return (
      <Press style={{ padding: 40, paddingTop: insets.top + 48 }} onPress={() => refresh()}>
        <T>{loadFailed ? 'Schedule unavailable · Retry' : 'Loading your day…'}</T>
      </Press>
    )
  const dayLine = !todays.length
    ? 'No classes today'
    : left === 0
      ? 'Classes done for today'
      : `${left} ${left === 1 ? 'class' : 'classes'} left today`

  return (
    <ScrollView
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingBottom: TAB_CLEARANCE + insets.bottom,
        paddingHorizontal: 20,
        gap: 22,
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <Animated.View entering={rise(0)} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <T v="title2" accessibilityRole="header">
            {greeting(now)}
            {first ? `, ${first}` : ''}
          </T>
          <T v="subhead" color={c.ink2}>
            {dateLabel} · {dayLine}
          </T>
        </View>
        <Press
          onPress={() => router.navigate('/settings')}
          accessibilityLabel="Settings"
          scale={0.9}
          hitSlop={4}
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: dark ? c.fill : c.card,
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: 2,
            borderWidth: dark ? 0 : 0.5,
            borderColor: c.line,
          }}
        >
          <Sym name="gearshape" fallback={Settings} size={21} color={c.ink} />
        </Press>
      </Animated.View>

      <Press
        onPress={() =>
          !classes.length
            ? router.push('/scan')
            : pause
              ? tools('break')
              : next
                ? router.push({
                    pathname: '/life',
                    params: { mode: 'change', id: next.entry.id, date: dateKey(next.startsAt) },
                  })
                : router.push('/schedule')
        }
        style={{ backgroundColor: '#104B37', borderRadius: 18, padding: 20, gap: 8 }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1, gap: 6 }}>
            <T v="footnote" color="#ADE8C6">
              {!classes.length
                ? 'Start here'
                : next?.live
                  ? 'In class'
                  : pause
                    ? 'Your break'
                    : same
                      ? 'Up next'
                      : left
                        ? 'Schedule'
                        : 'Done for today'}
            </T>
            <T v="title1" color="white">
              {!classes.length
                ? 'Add your schedule'
                : !next
                  ? 'Open schedule'
                  : next.live
                    ? minutesOf(next.entry.end) - nowMin + ' min left'
                    : pause
                      ? gap + ' min free'
                      : same
                        ? life.travel
                          ? gap <= 0
                            ? 'Time to leave'
                            : 'Leave in ' + gap + ' min'
                          : 'In ' + gap + ' min'
                        : next.startsAt.toLocaleDateString('en-US', {
                            weekday: 'long',
                            month: 'short',
                            day: 'numeric',
                          })}
            </T>
          </View>
          <Image
            accessible={false}
            source={
              pause || !same
                ? require('@/assets/mascots/dormosaur-comfy-time.png')
                : require('@/assets/images/student-dormosaur.png')
            }
            style={{ width: 78, height: 78 }}
            contentFit="contain"
          />
        </View>
        {next && (
          <>
            <T color="white" v="headline">
              {[next.entry.code, next.entry.subject].filter(Boolean).join(' · ')}
            </T>
            <T color="#E3F6EB">
              {formatTime(next.entry.start)} – {formatTime(next.entry.end)}
              {next.entry.room ? '   /   ' + next.entry.room : ''}
            </T>
          </>
        )}
        {pause && (
          <T color="#ADE8C6" v="headline">
            Plan break →
          </T>
        )}
      </Press>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        {['Tasks', 'Alarms', 'Tools', 'Changes'].map((label, i) => (
          <Press
            key={label}
            style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 6 }}
            onPress={() =>
              i === 0
                ? router.push('/tasks')
                : i === 1
                  ? router.push('/alarms')
                  : tools(i === 2 ? 'tools' : 'change')
            }
          >
            <T color={c.green} v="headline">
              {label}
            </T>
          </Press>
        ))}
      </View>
      {remaining.length > 0 && (
        <Section title="Later today" action="Week" onAction={() => router.push('/schedule')}>
          {remaining.map((e) => (
            <Press
              key={e.id}
              onPress={() =>
                router.push({ pathname: '/life', params: { mode: 'change', id: e.id, date: dateKey(now) } })
              }
              style={{ flexDirection: 'row', gap: 12, paddingVertical: 12, alignItems: 'center' }}
            >
              <T v="subhead" style={{ width: 84 }}>
                {formatTime(e.start)}
              </T>
              <View style={{ flex: 1, borderLeftWidth: 3, borderColor: c.green, paddingLeft: 12 }}>
                <T v="headline">{e.code || e.subject}</T>
                <T color={c.ink2} v="subhead">
                  {e.room || e.subject}
                </T>
              </View>
            </Press>
          ))}
        </Section>
      )}

      <Animated.View entering={rise(4)}>
        <Section title="Due soon" action="All tasks" onAction={() => router.push('/tasks')}>
          {due.length ? (
            <View style={{ gap: 10 }}>
              {due.map((d) => (
                <TaskRow
                  key={d.id}
                  task={d}
                  onToggle={() => saveDeadline({ ...d, completed: !d.completed })}
                />
              ))}
            </View>
          ) : (
            <Quiet
              sf="checkmark.circle"
              icon={CheckCircle2}
              title="All caught up"
              body="Nothing due. New tasks show up here."
            />
          )}
        </Section>
      </Animated.View>

      {/* Meal */}
      {recipe && (
        <Animated.View entering={rise(5)}>
          <Section
            title={meal ? `${meal.meal} today` : 'Try today'}
            action="Kitchen"
            onAction={() => router.navigate('/kitchen')}
          >
            <Press
              onPress={() => router.push({ pathname: '/recipe/[slug]', params: { slug: recipe.slug } })}
              scale={0.98}
              style={[
                { borderRadius: radius.lg, overflow: 'hidden', backgroundColor: c.card },
                elevation(c, 1),
              ]}
            >
              <Image
                source={recipe.image}
                placeholder={recipe.placeholder}
                style={{ height: 150 }}
                contentFit="cover"
                transition={250}
              />
              <View style={{ padding: 16, gap: 4 }}>
                <T v="headline">{recipe.title}</T>
                <T v="footnote" color={c.ink2}>
                  {formatRecipeTime(recipe.minutes)} · {recipe.appliance} · {recipe.cost}
                </T>
              </View>
            </Press>
          </Section>
        </Animated.View>
      )}
    </ScrollView>
  )
}

function Quiet({ sf, icon, title, body }: { sf: SFSymbol; icon: LucideIcon; title: string; body: string }) {
  const { c, dark } = useTheme()
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        padding: 16,
        borderRadius: radius.lg,
        backgroundColor: c.card,
        borderWidth: dark ? 1 : 0,
        borderColor: c.line,
      }}
    >
      <Sym name={sf} fallback={icon} size={22} color={c.ink3} />
      <View style={{ flex: 1, gap: 2 }}>
        <T v="headline">{title}</T>
        <T v="footnote" color={c.ink2}>
          {body}
        </T>
      </View>
    </View>
  )
}
