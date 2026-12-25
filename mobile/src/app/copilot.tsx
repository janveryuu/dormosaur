import {useLife} from '@/state/life'
import { Image } from 'expo-image'
import { useEffect, useRef, useState } from 'react'
import { FlatList, Keyboard, KeyboardAvoidingView, Platform, TextInput, View } from 'react-native'
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { fade, rise } from '@/design/motion'
import { elevation, radius, type, useTheme } from '@/design/theme'
import { UpgradeError, askCopilot, type ChatMessage } from '@/lib/api'
import { openPaywall, pro } from '@/lib/pro'
import { ProLockCard, useMyPro } from '@/ui/pro-gate'
import { useApp } from '@/state/app'
import { NavHeader, Press, T } from '@/ui'
import { useNow } from '@/ui/blocks'
import { CampusScene, useSkyInk } from '@/ui/campus'
import { DinnerIcon, FreeIcon, NewChatGlyph, ResetGlyph, SendGlyph, StudyIcon, TasksIcon } from '@/ui/icons/dormo-icons'

type LocalMessage = ChatMessage & { id: string; retryText?: string }
const nextMsgId = () => `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`

const STARTERS = [
  { icon: TasksIcon, text: 'What’s due soon?' },
  { icon: FreeIcon, text: 'When am I free this week?' },
  { icon: DinnerIcon, text: 'Quick dinner idea' },
  { icon: StudyIcon, text: 'Help me plan a study session' },
]
const DORMO = require('@/assets/mascots/dormosaur-greeting.webp')

/** Same cleanup the server does, so stray Markdown never shows even on an older server. */
function plainText(text: string) {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/```[a-z]*\n?([\s\S]*?)```/gi, '$1')
    .replace(/`([^`\n]+)`/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/(^|[\s(])\*(?!\s)([^*\n]+?)\*(?=[\s).,!?:;]|$)/gm, '$1$2')
    .replace(/^[ \t]*[-*+][ \t]+/gm, '• ')
    .replace(/\*\*/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** Browsers open a text box two lines tall unless told otherwise. */
const oneLine = Platform.OS === 'web' ? ({ rows: 1 } as object) : undefined

/** True while the on-screen keyboard is up, when the home bar no longer needs room. */
function useKeyboardOpen() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const ios = Platform.OS === 'ios'
    const subs = [
      Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setOpen(true)),
      Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setOpen(false)),
    ]
    return () => subs.forEach(s => s.remove())
  }, [])
  return open
}

export default function Copilot() {
  const { c, doom } = useTheme()
  const insets = useSafeAreaInsets()
  const typing = useKeyboardOpen()
  const { demo, profile } = useApp()
  const {life}=useLife()
  const first = profile?.name?.trim().split(/\s+/)[0]
  const [messages, setMessages] = useState<LocalMessage[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [limited, setLimited] = useState(false)
  const { status, isPro, userId } = useMyPro()
  const copilotLimit = status?.usage.copilot.limit ?? 15
  const left = status ? Math.max(0, copilotLimit - status.usage.copilot.used) : null
  const shut = limited && !isPro
  const ready = !!input.trim() && !busy && !shut
  const list = useRef<FlatList<LocalMessage>>(null)

  async function send(text: string, isRetry = false) {
    const content = text.trim()
    if (!content || busy || (limited && !isPro)) return
    const cleanHistory = messages.filter(m => !m.retryText)
    const nextHistory: LocalMessage[] = isRetry
      ? cleanHistory
      : [...cleanHistory, { id: nextMsgId(), role: 'user', content }]
    setMessages(nextHistory); setInput(''); setBusy(true)
    try {
      const apiMessages: ChatMessage[] = nextHistory.slice(-12).map(({ role, content: msg }) => ({ role, content: msg }))
      const reply = demo ? 'I’m in preview mode right now. Sign in and I can read your real schedule and tasks.' : await askCopilot(apiMessages,life.changes)
      setMessages(m => [...m, { id: nextMsgId(), role: 'assistant', content: plainText(reply) || 'I blanked on that one. Could you ask again?' }])
      if (userId) pro.refresh(userId, demo)
    } catch (e) {
      if (e instanceof UpgradeError) {
        setLimited(true)
        setMessages(m => [...m, { id: nextMsgId(), role: 'assistant', content: e.message }])
        if (userId) pro.refresh(userId, demo)
      } else {
        setMessages(m => [...m, { id: nextMsgId(), role: 'assistant', content: 'I couldn’t connect. Check your internet and try again.', retryText: content }])
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.grouped }} behavior="padding">
      <NavHeader title="Ask Dormo" right={messages.length > 0 ? (
        <Press onPress={() => { setMessages([]); setLimited(false) }} disabled={busy} hitSlop={4} scale={0.9} accessibilityLabel="New chat" style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: c.fill }}>
          <NewChatGlyph size={23} color={c.ink2} />
        </Press>
      ) : undefined} />
      <FlatList
        ref={list}
        data={messages}
        keyExtractor={item => item.id}
        onContentSizeChange={() => { if (messages.length) list.current?.scrollToEnd({ animated: true }) }}
        onLayout={() => { if (messages.length) list.current?.scrollToEnd({ animated: false }) }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingTop: 8, gap: 22, flexGrow: 1 }}
        ListEmptyComponent={<Welcome name={first} onAsk={send} />}
        renderItem={({ item }) => item.role === 'user' ? (
          <Animated.View entering={fade(0, 220)} style={{ alignSelf: 'flex-end', maxWidth: '84%', backgroundColor: c.green, borderRadius: radius.lg, borderBottomRightRadius: 6, paddingHorizontal: 16, paddingVertical: 11 }}>
            <T v="callout" color={c.onGreen} selectable style={{ lineHeight: 23 }}>{item.content}</T>
          </Animated.View>
        ) : (
          <Animated.View entering={fade(0, 220)} style={{ flexDirection: 'row', gap: 12 }}>
            <Face />
            <View style={{ flex: 1, gap: 12, paddingTop: 5 }}>
              <T v="callout" selectable style={{ lineHeight: 24 }}>{item.content}</T>
              {item.retryText && (
                <Press onPress={() => void send(item.retryText!, true)} hitSlop={6} accessibilityLabel="Try again" style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 7, height: 38, paddingLeft: 12, paddingRight: 16, borderRadius: radius.pill, backgroundColor: c.fill }}>
                  <ResetGlyph size={18} color={c.ink2} />
                  <T v="subhead" style={{ fontWeight: '600' }}>Try again</T>
                </Press>
              )}
            </View>
          </Animated.View>
        )}
        ListFooterComponent={limited && !isPro ? (
          <Animated.View entering={fade()}>
            <ProLockCard reason="copilot" title="Keep chatting with Dormo" body="Pro gets 100 messages a day, study plans and exam catch-up." />
          </Animated.View>
        ) : busy ? (
          <Animated.View entering={fade()} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }} accessibilityLabel="Dormo is typing">
            <Face />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, height: 32 }}>{[0, 1, 2].map(i => <Dot key={i} i={i} />)}</View>
          </Animated.View>
        ) : undefined}
      />
      {!isPro && left !== null && !limited && (
        <Press onPress={() => openPaywall('copilot')} haptics={false} hitSlop={8} accessibilityLabel={`${left} free messages left today. See Pro`} style={{ alignSelf: 'center', paddingTop: 6 }}>
          <T v="footnote" color={left ? c.ink2 : c.danger}>{left} of {copilotLimit} free messages left today. <T v="footnote" color={c.green} style={{ fontWeight: '700' }}>Get Pro</T></T>
        </Press>
      )}
      <View style={[{ flexDirection: 'row', alignItems: 'flex-end', marginHorizontal: 16, marginTop: 10, marginBottom: typing ? 10 : Math.max(insets.bottom, 8) + 8, padding: 6, borderRadius: radius.xl, backgroundColor: c.card, borderWidth: c.scheme === 'dark' ? 1 : 0, borderColor: c.line, opacity: shut ? 0.6 : 1 }, elevation(c, 2)]}>
        <TextInput value={input} onChangeText={setInput} editable={!shut} placeholder={shut ? 'That’s all for today' : 'Ask about your day'} placeholderTextColor={c.ink2} multiline maxLength={2000} selectionColor={c.green}
          accessibilityLabel="Message Dormo" {...oneLine}
          style={[type.callout, { flex: 1, minHeight: 44, maxHeight: 132, color: c.ink, paddingLeft: 14, paddingRight: 10, paddingTop: 12, paddingBottom: 11 }, Platform.OS === 'web' && ({ outlineStyle: 'none', fieldSizing: 'content' } as object)]} />
        <Press onPress={() => send(input)} haptics={ready} accessibilityLabel="Send" accessibilityState={{ disabled: !ready }} scale={ready ? 0.88 : 1}
          style={{ width: 44, height: 44, borderRadius: doom ? radius.md : 22, backgroundColor: ready ? c.green : c.fill, alignItems: 'center', justifyContent: 'center' }}>
          <SendGlyph size={23} color={ready ? c.onGreen : c.ink3} />
        </Press>
      </View>
    </KeyboardAvoidingView>
  )
}

/** Dormo out on campus, under the sky of the hour, with a few ways to start. */
function Welcome({ name, onAsk }: { name?: string; onAsk: (text: string) => void }) {
  const { c, doom } = useTheme()
  const now = useNow(60000)
  const still = useSharedValue(0)
  const sky = useSkyInk(now)
  const { ink, soft } = doom ? { ink: c.ink, soft: c.ink2 } : sky
  const h = now.getHours()
  const hello = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
  return (
    <View style={{ gap: 14 }}>
      <Animated.View entering={rise(0)} style={[{ minHeight: doom ? 0 : 196, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: c.card, justifyContent: 'center' }, elevation(c, 2)]}>
        {!doom && <CampusScene now={now} scroll={still} far card />}
        {!doom && <Image source={DORMO} style={{ position: 'absolute', right: -4, bottom: -8, width: 168, height: 168 }} contentFit="contain" accessible={false} />}
        <View style={{ padding: 20, paddingRight: doom ? 20 : 158, gap: 2 }}>
          <T v="subhead" color={soft} maxFontSizeMultiplier={1.2} style={{ fontWeight: '600' }}>{name ? hello : 'Hello'}</T>
          <T v="title1" color={ink} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} maxFontSizeMultiplier={1.15}>{name ?? hello}</T>
          <T v="subhead" color={ink} maxFontSizeMultiplier={1.2} style={{ marginTop: 4, fontWeight: '600' }}>Ask me anything.</T>
        </View>
      </Animated.View>
      {[0, 2].map(at => (
        <Animated.View key={at} entering={rise(1 + at / 2)} style={{ flexDirection: 'row', gap: 14 }}>
          {STARTERS.slice(at, at + 2).map(({ icon: Icon, text }) => (
            <Press key={text} onPress={() => onAsk(text)} scale={0.96} accessibilityLabel={`Ask: ${text}`}
              style={[{ flex: 1, minHeight: 124, padding: 16, gap: 12, justifyContent: 'space-between', borderRadius: radius.lg, backgroundColor: c.card, borderWidth: c.scheme === 'dark' ? 1 : 0, borderColor: c.line }, elevation(c, 1)]}>
              <Icon size={36} />
              <T v="subhead" style={{ fontWeight: '600' }}>{text}</T>
            </Press>
          ))}
        </Animated.View>
      ))}
    </View>
  )
}

function Face() {
  const { c } = useTheme()
  return (
    <View style={{ width: 34, height: 34, borderRadius: radius.pill, backgroundColor: c.greenSoft, overflow: 'hidden' }}>
      <Image source={DORMO} style={{ position: 'absolute', left: -9, top: -2, width: 52, height: 52 }} contentFit="contain" accessible={false} />
    </View>
  )
}

function Dot({ i }: { i: number }) {
  const { c } = useTheme()
  const y = useSharedValue(0)
  useEffect(() => {
    y.value = withDelay(i * 140, withRepeat(withSequence(withTiming(-4, { duration: 260 }), withTiming(0, { duration: 260 })), -1, false, undefined, ReduceMotion.System))
  }, [i, y])
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }))
  return <Animated.View style={[{ width: 7, height: 7, borderRadius: 4, backgroundColor: c.ink3 }, style]} />
}
