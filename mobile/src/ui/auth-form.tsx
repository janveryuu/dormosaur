import { router } from 'expo-router'
import { useRef, useState } from 'react'
import { ActivityIndicator, Alert, KeyboardAvoidingView, Pressable, ScrollView, TextInput, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { fade, rise } from '@/design/motion'
import { elevation, radius, useTheme } from '@/design/theme'
import { authRedirect } from '@/lib/auth-link'
import { signInWithGoogle } from '@/lib/oauth'
import { supabase } from '@/lib/supabase'
import { PlaceCard } from './place'
import { DORMO } from './dormo'
import { AlertGlyph, EyeGlyph, HiddenGlyph, MailIcon } from './icons/dormo-icons'
import { GoogleIcon } from './icons/google'
import { Button, Field, NavHeader, Press, T, haptic } from './index'

const EMAIL = /^\S+@\S+\.\S+$/

function friendly(message: string) {
  const m = message.toLowerCase()
  if (m.includes('invalid login')) return 'Email or password is incorrect. If you joined with Google, tap Continue with Google.'
  if (m.includes('already registered')) return 'That email already has an account. Log in instead.'
  if (m.includes('confirmation email') || m.includes('rate limit')) return "We couldn't send the confirmation email. Try Google, or try again later."
  if (m.includes('not confirmed')) return 'Confirm your email first, then log in.'
  if (m.includes('network')) return 'No connection. Check your internet and try again.'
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
  const emailRef = useRef<React.ComponentRef<typeof TextInput>>(null)
  const passRef = useRef<React.ComponentRef<typeof TextInput>>(null)

  const valid = EMAIL.test(email.trim()) && password.length >= 8 && (!signUp || !!name.trim())

  async function submit() {
    if (!valid || busy) return
    setBusy('email'); setError(null); setInfo(null)
    const mail = email.trim().toLowerCase()
    if (signUp) {
      const res = await fetchAuthApi('/api/auth/signup', { email: mail, password, name: name.trim() }, 'We could not create your account. Please try again.')
      if (!res.ok) { setBusy(null); haptic.warn(); return setError(res.error ?? 'We could not create your account.') }
      if (res.requiresConfirmation !== false) {
        setBusy(null)
        haptic.success()
        setSentTo(mail)
        return
      }
    }
    const { error: e } = await supabase.auth.signInWithPassword({ email: mail, password })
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
    const mail = email.trim().toLowerCase()
    if (!EMAIL.test(mail)) {
      setError('Enter your email above first so we can send a reset link.')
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
    setBusy('google'); setError(null); setInfo(null)
    const r = await signInWithGoogle()
    setBusy(null)
    if (r.error) setError(friendly(r.error))
  }

  const googleButton = (
    <Press onPress={google} disabled={!!busy} accessibilityLabel="Continue with Google"
      style={[{ height: 56, borderRadius: radius.pill, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 }, elevation(c, 1)]}>
      {busy === 'google' ? <ActivityIndicator color={c.ink} /> : (<><GoogleIcon size={20} /><T v="headline">Continue with Google</T></>)}
    </Press>
  )

  if (sentTo) {
    // Supabase sends no email when this address already has an account (often one made with Google).
    // The copy covers both cases without revealing which one applies.
    return (
      <View style={{ flex: 1, backgroundColor: c.grouped, padding: 28, justifyContent: 'center', gap: 16 }}>
        <Animated.View entering={rise(0)} style={{ alignItems: 'center', gap: 14 }}>
          <MailIcon size={84} />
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
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 20, paddingBottom: insets.bottom + 16 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Animated.View entering={rise(0)} style={{ marginTop: 4 }}>
          <PlaceCard place={signUp ? 'gate' : 'desk'} art={signUp ? DORMO.welcome : DORMO.hi}>
            {({ ink, soft }) => (
              <>
                <T v="title1" color={ink} accessibilityRole="header" maxFontSizeMultiplier={1.15}>{signUp ? 'Join Dormosaur' : 'Welcome back'}</T>
                <T v="subhead" color={soft} maxFontSizeMultiplier={1.2} style={{ marginTop: 5, fontWeight: '600' }}>{signUp ? 'It’s free.' : 'Your week is waiting.'}</T>
              </>
            )}
          </PlaceCard>
        </Animated.View>

        <Animated.View entering={rise(1)} style={{ marginTop: 24, gap: 18 }}>
          {googleButton}

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
            <T v="footnote" color={c.ink2}>or with email</T>
            <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
          </View>

          {signUp && <Field label="Name" value={name} onChangeText={setName} placeholder="What should we call you?" autoComplete="name" returnKeyType="next" onSubmitEditing={() => emailRef.current?.focus()} />}
          <Field ref={emailRef} label="Email" value={email} onChangeText={t => { setEmail(t); setError(null); setInfo(null) }} placeholder="you@school.edu"
            autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" returnKeyType="next" onSubmitEditing={() => passRef.current?.focus()} />
          <View>
            <Field ref={passRef} label="Password" value={password} onChangeText={t => { setPassword(t); setError(null) }} secureTextEntry={!shown}
              placeholder={signUp ? 'At least 8 characters' : 'Your password'} autoCapitalize="none" autoComplete={signUp ? 'new-password' : 'current-password'}
              returnKeyType="go" onSubmitEditing={submit} style={{ paddingRight: 52 }} />
            <Pressable onPress={() => setShown(s => !s)} accessibilityRole="button" accessibilityLabel={shown ? 'Hide password' : 'Show password'}
              style={{ position: 'absolute', right: 4, bottom: 4, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              {shown ? <HiddenGlyph size={24} color={c.ink2} /> : <EyeGlyph size={24} color={c.ink2} />}
            </Pressable>
          </View>

          {!signUp && (
            <Pressable onPress={resetPassword} disabled={!!busy} hitSlop={8} accessibilityRole="button" style={{ alignSelf: 'flex-end', marginTop: -8 }}>
              <T v="footnote" color={c.green} style={{ fontWeight: '700' }}>{busy === 'reset' ? 'Sending reset link…' : 'Forgot password?'}</T>
            </Pressable>
          )}

          {info && (
            <Animated.View entering={fade(0, 200)} style={{ flexDirection: 'row', gap: 10, backgroundColor: c.greenSoft, borderRadius: radius.sm, padding: 12 }}>
              <MailIcon size={22} />
              <T v="footnote" color={c.greenInk} style={{ flex: 1 }}>{info}</T>
            </Animated.View>
          )}

          {error && (
            <Animated.View entering={fade(0, 200)} accessibilityRole="alert" style={{ gap: 8, backgroundColor: c.dangerSoft, borderRadius: radius.sm, padding: 12 }}>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <AlertGlyph size={20} color={c.danger} />
                <T v="footnote" color={c.danger} style={{ flex: 1 }}>{error}</T>
              </View>
              {error.toLowerCase().includes('confirm your email') && EMAIL.test(email.trim()) && (
                <Pressable onPress={() => resendConfirmation(email.trim().toLowerCase())} disabled={!!busy} hitSlop={8}>
                  <T v="footnote" color={c.green} style={{ fontWeight: '700' }}>{busy === 'resend' ? 'Sending confirmation link…' : 'Resend confirmation link'}</T>
                </Pressable>
              )}
            </Animated.View>
          )}

          <Button title={signUp ? 'Create account' : 'Log in'} disabled={!valid || !!busy} loading={busy === 'email'} onPress={submit} />
        </Animated.View>

        <View style={{ flex: 1, minHeight: 24 }} />
        <Pressable onPress={() => router.replace(signUp ? '/sign-in' : '/sign-up')} accessibilityRole="link" style={{ alignSelf: 'center', flexDirection: 'row', padding: 12 }}>
          <T v="subhead" color={c.ink2}>{signUp ? 'Already have an account? ' : 'New to Dormosaur? '}</T>
          <T v="subhead" color={c.green} style={{ fontWeight: '700' }}>{signUp ? 'Log in' : 'Create account'}</T>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
