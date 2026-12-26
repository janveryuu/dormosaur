import { router } from 'expo-router'
import { Image } from 'expo-image'
import { useRef, useState, type ReactNode, type Ref } from 'react'
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View, type TextInputProps } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { inAllo } from '@/design/font'
import { fade, rise } from '@/design/motion'
import { elevation, radius, type, useTheme } from '@/design/theme'
import { authRedirect } from '@/lib/auth-link'
import { signInWithGoogle } from '@/lib/oauth'
import { supabase } from '@/lib/supabase'
import { AlertGlyph, LockGlyph, MailIcon, TeacherGlyph, type DuoIcon } from './icons/dormo-icons'
import { GoogleIcon } from './icons/google'
import { Button, NavHeader, Press, T, haptic } from './index'

const EMAIL = /^\S+@\S+\.\S+$/
type Input = React.ComponentRef<typeof TextInput>

/**
 * What a field really holds. A browser can fill in remembered details without telling the page,
 * so ask the field itself. Phones always tell us.
 */
const held = (ref: { current: Input | null }, known: string) => (Platform.OS === 'web' && (ref.current as unknown as HTMLInputElement | null)?.value) || known

function friendly(message: string) {
  const m = message.toLowerCase()
  if (m.includes('invalid login')) return 'Email or password is incorrect. If you joined with Google, tap Continue with Google.'
  if (m.includes('already registered')) return 'That email already has an account. Log in instead.'
  if (m.includes('confirmation email') || m.includes('rate limit')) return "We couldn't send the confirmation email. Try Google, or try again later."
  if (m.includes('not confirmed')) return 'Confirm your email first, then log in.'
  if (m.includes('network') || m.includes('failed to fetch') || m.includes('load failed')) return 'No connection. Check your internet and try again.'
  return message
}

const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'https://dormosaur.xyz').replace(/\/$/, '')

async function fetchAuthApi(path: string, body: Record<string, unknown>, fallback: string): Promise<{ ok: boolean; error?: string; requiresConfirmation?: boolean }> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 15_000)
  try {
    const res = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    })
    const json = await res.json().catch(() => ({}))
    if (res.ok) return { ok: true, requiresConfirmation: json.requiresConfirmation !== false }
    return { ok: false, error: typeof json.error === 'string' ? json.error : fallback }
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') return { ok: false, error: 'Request timed out. Check your connection and try again.' }
    return { ok: false, error: 'No connection. Check your internet and try again.' }
  } finally {
    clearTimeout(timer)
  }
}

export function AuthForm({ mode }: { mode: 'sign-in' | 'sign-up' }) {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const signUp = mode === 'sign-up'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [shown, setShown] = useState(false)
  const [busy, setBusy] = useState<'email' | 'google' | 'resend' | 'reset' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const nameRef = useRef<Input>(null)
  const emailRef = useRef<Input>(null)
  const passRef = useRef<Input>(null)

  /** Take in anything the browser filled for you, before a redraw puts our older copy back. */
  function keep() {
    if (Platform.OS !== 'web') return
    setName(n => held(nameRef, n)); setEmail(e => held(emailRef, e)); setPassword(p => held(passRef, p))
  }

  async function submit() {
    if (busy) return
    keep()
    const who = held(nameRef, name).trim()
    const mail = held(emailRef, email).trim().toLowerCase()
    const pass = held(passRef, password)
    const missing = signUp && !who ? { at: nameRef, text: 'Enter your name.' }
      : !EMAIL.test(mail) ? { at: emailRef, text: mail ? 'That email doesn’t look right. Check it and try again.' : 'Enter your email.' }
      : !pass ? { at: passRef, text: signUp ? 'Choose a password.' : 'Enter your password.' }
      : signUp && pass.length < 8 ? { at: passRef, text: 'Use at least 8 characters for your password.' } : null
    if (missing) { haptic.warn(); setInfo(null); setError(missing.text); missing.at.current?.focus(); return }
    setBusy('email'); setError(null); setInfo(null)
    if (signUp) {
      const res = await fetchAuthApi('/api/auth/signup', { email: mail, password: pass, name: who }, 'We could not create your account. Please try again.')
      if (!res.ok) { setBusy(null); haptic.warn(); return setError(res.error ?? 'We could not create your account.') }
      if (res.requiresConfirmation !== false) {
        setBusy(null)
        haptic.success()
        setSentTo(mail)
        return
      }
    }
    const { error: e } = await supabase.auth.signInWithPassword({ email: mail, password: pass })
    setBusy(null)
    if (e) { haptic.warn(); return setError(friendly(e.message)) }
    haptic.success()
  }

  async function resendConfirmation(targetEmail: string) {
    if (busy) return
    setBusy('resend')
    const res = await fetchAuthApi('/api/auth/resend-confirmation', { email: targetEmail }, 'Could not resend confirmation email.')
    setBusy(null)
    if (!res.ok) {
      haptic.warn()
      Alert.alert('Could not resend link', res.error ?? 'Try again in a minute.')
      return
    }
    haptic.success()
    Alert.alert('Confirmation email sent', `If ${targetEmail} needs confirmation, a new link is on its way. Check your inbox and spam folder.`)
  }

  async function resetPassword() {
    if (busy) return
    keep()
    const mail = held(emailRef, email).trim().toLowerCase()
    if (!EMAIL.test(mail)) {
      setError('Enter your email first, so we know where to send the reset link.')
      emailRef.current?.focus()
      return
    }
    setBusy('reset'); setError(null); setInfo(null)
    try {
      const { error: e } = await supabase.auth.resetPasswordForEmail(mail, { redirectTo: authRedirect() })
      if (e) {
        haptic.warn()
        setError(friendly(e.message))
      } else {
        haptic.success()
        setInfo(`If ${mail} has an account, we sent a password reset link. Check your inbox and spam folder.`)
      }
    } catch {
      haptic.warn()
      setError('No connection. Check your internet and try again.')
    } finally {
      setBusy(null)
    }
  }

  async function google() {
    if (busy) return
    keep()
    setBusy('google'); setError(null); setInfo(null)
    const r = await signInWithGoogle()
    setBusy(null)
    if (r.error) setError(friendly(r.error))
  }

  const googleButton = (
    <Press onPress={google} disabled={!!busy} accessibilityLabel="Continue with Google"
      style={[{ height: 56, borderRadius: radius.pill, backgroundColor: c.scheme === 'dark' ? 'transparent' : c.card, borderWidth: 1, borderColor: c.scheme === 'dark' ? 'rgba(255,255,255,0.2)' : c.fillStrong, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 }]}>
      {busy === 'google' ? <ActivityIndicator color={c.ink} /> : (<><GoogleIcon size={20} /><T v="headline">Continue with Google</T></>)}
    </Press>
  )

  if (sentTo) {
    // Supabase sends no email when this address already has an account (often one made with Google).
    // The copy covers both cases without revealing which one applies.
    return (
      <View style={{ flex: 1, backgroundColor: c.grouped, padding: 28, justifyContent: 'center', gap: 16 }}>
        <Animated.View entering={rise(0)} style={{ alignItems: 'center', gap: 14 }}>
          <MailIcon size={64} />
          <T v="title1" center>Check your email</T>
          <T v="callout" color={c.ink2} center>If {sentTo} is new to Dormosaur, we sent it a confirmation link. Open the link first, then log in.</T>
        </Animated.View>
        <Button title="Resend confirmation link" kind="secondary" loading={busy === 'resend'} disabled={!!busy} onPress={() => resendConfirmation(sentTo)} />
        <Animated.View entering={rise(1)} style={{ gap: 12, marginTop: 8 }}>
          <T v="footnote" color={c.ink2} center>No email? If you signed up with Google before, your account is ready. Continue with Google instead.</T>
          {googleButton}
        </Animated.View>
        {info && (
          <Animated.View entering={fade(0, 200)} style={{ flexDirection: 'row', gap: 10, backgroundColor: c.greenSoft, borderRadius: radius.sm, padding: 12 }}>
            <MailIcon size={22} />
            <T v="footnote" color={c.greenInk} style={{ flex: 1 }}>{info}</T>
          </Animated.View>
        )}
        {error && (
          <Animated.View entering={fade(0, 200)} accessibilityRole="alert" style={{ flexDirection: 'row', gap: 10, backgroundColor: c.dangerSoft, borderRadius: radius.sm, padding: 12 }}>
            <AlertGlyph size={20} color={c.danger} />
            <T v="footnote" color={c.danger} style={{ flex: 1 }}>{error}</T>
          </Animated.View>
        )}
        <Button title="Back to log in" kind="ghost" disabled={!!busy} onPress={() => router.replace('/sign-in')} />
      </View>
    )
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.grouped }} behavior="padding">
      <NavHeader onBack={() => (router.canGoBack() ? router.back() : router.replace('/welcome'))} />
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingBottom: insets.bottom + 12 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Animated.View entering={rise(0)} style={{ marginTop: 18 }}>
          <Image source={require('@/assets/images/dormosaur-logo.png')} style={{ width: 56, height: 56, borderRadius: 14 }} contentFit="cover" accessible={false} />
          <T v="largeTitle" accessibilityRole="header" maxFontSizeMultiplier={1.15} style={{ marginTop: 26 }}>{signUp ? 'Create your account' : 'Welcome back'}</T>
          <T v="callout" color={c.ink2} style={{ marginTop: 6 }}>{signUp ? 'It’s free, and takes a minute.' : 'Log in to see your week.'}</T>
        </Animated.View>

        <Animated.View entering={rise(1)} style={{ marginTop: 30 }}>
          <View style={[{ borderRadius: radius.lg, backgroundColor: c.card, borderWidth: 1, borderColor: c.scheme === 'dark' ? 'rgba(255,255,255,0.12)' : c.fillStrong }, elevation(c, 1)]}>
            {signUp && (
              <>
                <Row ref={nameRef} onFocus={keep} onBlur={keep} icon={TeacherGlyph} label="Name" value={name} onChangeText={t => { setName(t); setError(null) }} placeholder="Your first name" maxLength={40} autoCapitalize="words"
                  autoComplete="name" textContentType="name" returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => emailRef.current?.focus()} />
                <Rule />
              </>
            )}
            <Row ref={emailRef} onFocus={keep} onBlur={keep} icon={MailIcon} label="Email" value={email} onChangeText={t => { setEmail(t); setError(null); setInfo(null) }} placeholder="you@school.edu"
              autoCapitalize="none" autoCorrect={false} keyboardType="email-address" inputMode="email" autoComplete="email" textContentType="emailAddress" returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => passRef.current?.focus()} />
            <Rule />
            <Row ref={passRef} onFocus={keep} onBlur={keep} icon={LockGlyph} label="Password" value={password} onChangeText={t => { setPassword(t); setError(null) }} secureTextEntry={!shown}
              placeholder={signUp ? 'At least 8 characters' : 'Your password'} autoCapitalize="none" autoCorrect={false} autoComplete={signUp ? 'new-password' : 'current-password'} textContentType={signUp ? 'newPassword' : 'password'}
              returnKeyType="go" onSubmitEditing={submit}
              right={(
                <Pressable onPress={() => { haptic.select(); keep(); setShown(s => !s) }} accessibilityRole="button" accessibilityLabel={shown ? 'Hide password' : 'Show password'} hitSlop={6}
                  style={{ height: 48, paddingHorizontal: 18, justifyContent: 'center' }}>
                  <T v="subhead" color={c.green} maxFontSizeMultiplier={1.15} style={{ fontWeight: '600' }}>{shown ? 'Hide' : 'Show'}</T>
                </Pressable>
              )} />
          </View>

          {!signUp && (
            <Pressable onPress={resetPassword} disabled={!!busy} hitSlop={8} accessibilityRole="button" style={{ alignSelf: 'flex-end', paddingVertical: 12, paddingHorizontal: 4 }}>
              <T v="subhead" color={c.ink2} style={{ fontWeight: '500' }}>{busy === 'reset' ? 'Sending the link' : 'Forgot password?'}</T>
            </Pressable>
          )}

          {info && (
            <Animated.View entering={fade(0, 200)} accessibilityLiveRegion="polite" style={{ marginTop: signUp ? 14 : 2, flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: c.greenSoft, borderRadius: radius.md, padding: 14 }}>
              <MailIcon size={24} />
              <T v="footnote" color={c.greenInk} style={{ flex: 1 }}>{info}</T>
            </Animated.View>
          )}
          {error && (
            <Animated.View entering={fade(0, 200)} accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ marginTop: signUp ? 14 : 2, gap: 8, backgroundColor: c.dangerSoft, borderRadius: radius.md, padding: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
                <AlertGlyph size={24} color={c.danger} />
                <T v="footnote" color={c.danger} style={{ flex: 1, fontWeight: '500' }}>{error}</T>
              </View>
              {error.toLowerCase().includes('confirm your email') && EMAIL.test(email.trim()) && (
                <Pressable onPress={() => resendConfirmation(email.trim().toLowerCase())} disabled={!!busy} hitSlop={8} accessibilityRole="button" style={{ marginLeft: 35 }}>
                  <T v="footnote" color={c.green} style={{ fontWeight: '700' }}>{busy === 'resend' ? 'Sending the link' : 'Resend confirmation link'}</T>
                </Pressable>
              )}
            </Animated.View>
          )}

          <Button title={signUp ? 'Create account' : 'Log in'} loading={busy === 'email'} disabled={!!busy && busy !== 'email'} onPress={submit} style={{ marginTop: info || error || signUp ? 20 : 8 }} />

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginVertical: 22 }}>
            <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
            <T v="footnote" color={c.ink2}>or</T>
            <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
          </View>
          {googleButton}
        </Animated.View>

        <View style={{ flex: 1, minHeight: 20 }} />
        <Pressable onPress={() => router.replace(signUp ? '/sign-in' : '/sign-up')} accessibilityRole="link" style={{ alignSelf: 'center', flexDirection: 'row', padding: 14 }}>
          <T v="subhead" color={c.ink2}>{signUp ? 'Already have an account? ' : 'New here? '}</T>
          <T v="subhead" color={c.green} style={{ fontWeight: '600' }}>{signUp ? 'Log in' : 'Create account'}</T>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

/** The line between two rows, starting where the words do. */
function Rule() {
  const { c } = useTheme()
  return <View style={{ height: 1, marginLeft: 58, backgroundColor: c.line }} />
}

/** One detail in the card. The label stays put, and lights up with its icon while you type. */
function Row({ icon: Icon, label, right, ref, ...rest }: TextInputProps & { icon: DuoIcon; label: string; right?: ReactNode; ref?: Ref<Input> }) {
  const { c } = useTheme()
  const [focus, setFocus] = useState(false)
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 18 }}>
      <Icon size={24} color={focus ? c.icon : c.icon2} />
      <View style={{ flex: 1, marginLeft: 16 }}>
        <T v="caption" color={focus ? c.green : c.ink2} maxFontSizeMultiplier={1.15} style={{ position: 'absolute', top: 12 }} accessibilityElementsHidden importantForAccessibility="no">{label}</T>
        <TextInput ref={ref} accessibilityLabel={label} placeholderTextColor={c.ink3} selectionColor={c.green} maxFontSizeMultiplier={1.2} {...rest}
          onFocus={e => { setFocus(true); rest.onFocus?.(e) }} onBlur={e => { setFocus(false); rest.onBlur?.(e) }}
          style={inAllo([type.body, { fontWeight: '500', color: c.ink, height: 70, paddingTop: 26, paddingBottom: 8, paddingHorizontal: 0 }, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object)])} />
      </View>
      {right}
    </View>
  )
}
