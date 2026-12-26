import type { ReactNode } from 'react'
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { radius, useTheme } from '@/design/theme'
import { Press, T } from './index'

/** Slide-up panel with a dimmed backdrop. Tap outside or swipe the system back to close. */
export function BottomSheet({ open, onClose, title, subtitle, children }: { open: boolean; onClose: () => void; title: string; subtitle?: string; children: ReactNode }) {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(5,20,12,0.45)' }} />
        <View style={{ backgroundColor: c.grouped, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, maxHeight: '88%', paddingBottom: insets.bottom + 12 }}>
          <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: c.fillStrong, marginTop: 8 }} />
          <View style={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 6, gap: 2 }}>
            <T v="title2">{title}</T>
            {subtitle ? <T v="subhead" color={c.ink2}>{subtitle}</T> : null}
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 12, gap: 14 }}>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

/** One choice in a sheet: a colour icon, what it does and a word on when to pick it. */
export function SheetOption({ icon, title, sub, danger, last, onPress }: { icon: ReactNode; title: string; sub?: string; danger?: boolean; last?: boolean; onPress: () => void }) {
  const { c } = useTheme()
  return (
    <Press onPress={onPress} scale={0.98} accessibilityLabel={sub ? `${title}. ${sub}` : title} style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingLeft: 18 }}>
      <View style={{ width: 36, alignItems: 'center' }}>{icon}</View>
      <View style={{ flex: 1, minHeight: 66, justifyContent: 'center', gap: 1, paddingVertical: 11, paddingRight: 16, borderBottomWidth: last ? 0 : 1, borderColor: c.line }}>
        <T v="headline" color={danger ? c.danger : c.ink}>{title}</T>
        {sub ? <T v="subhead" color={c.ink2}>{sub}</T> : null}
      </View>
    </Press>
  )
}
