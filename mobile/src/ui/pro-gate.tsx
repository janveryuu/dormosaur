import { LinearGradient } from 'expo-linear-gradient'
import type { ReactNode } from 'react'
import { View, type StyleProp, type ViewStyle } from 'react-native'
import { radius } from '@/design/theme'
import { handleUpgrade, openPaywall, usePro } from '@/lib/pro'
import { useApp } from '@/state/app'
import { Press, T } from './index'
import { CrownIcon } from './icons/dormo-icons'
import { PRO, ProBadge } from './pro-badge'

/** Pro status for the signed-in student. */
export function useMyPro() {
  const { session, demo } = useApp()
  const userId = session?.user.id ?? (demo ? 'demo' : undefined)
  const p = usePro(userId, demo)
  return { ...p, userId, demo, onError: (e: unknown) => handleUpgrade(e, userId, demo) }
}

/** Pro mark for locked options. */
export const ProPill = ({ style }: { style?: StyleProp<ViewStyle> }) => <ProBadge small style={style} />

/** A card that replaces a locked section: what Pro adds, and one way in. `art` shows it rather than tells it. */
export function ProLockCard({ reason, title, body, art }: { reason: string; title: string; body: string; art?: ReactNode }) {
  const { status } = useMyPro()
  const offer = status?.trialAvailable === false ? 'See Pro plans' : `Try free for ${status?.trialDays ?? 7} days`
  return (
    <Press onPress={() => openPaywall(reason)} scale={0.98} accessibilityLabel={`${title}. ${body} ${offer}`}
      style={{ borderRadius: radius.xl, shadowColor: '#06291B', shadowOpacity: 0.28, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 6 }}>
      <LinearGradient colors={PRO.deep} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 1 }} style={{ borderRadius: radius.xl, borderWidth: 1, borderColor: PRO.edge, padding: 20, gap: 18, overflow: 'hidden' }}>
        {art}
        <View style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
            <CrownIcon size={24} />
            <T v="title3" color="#FFFFFF" style={{ flex: 1 }}>{title}</T>
          </View>
          <T v="subhead" color={PRO.soft}>{body}</T>
        </View>
        <LinearGradient colors={PRO.gold} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={{ minHeight: 48, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 }}>
          <T v="headline" color={PRO.onGold} style={{ fontWeight: '700' }}>{offer}</T>
        </LinearGradient>
      </LinearGradient>
    </Press>
  )
}
