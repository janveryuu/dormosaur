import type { SFSymbol, SymbolWeight } from 'expo-symbols'
import type { LucideIcon } from '@/ui/icons'

export type SymProps = {
  name: SFSymbol
  fallback: LucideIcon
  size?: number
  color: string
  weight?: SymbolWeight
}

/**
 * One icon system for the app: a single-stroke Lucide icon on Android and web, an SF Symbol on
 * iOS (symbol.ios.tsx). Kept apart because expo-symbols brings a 1 MB icon font to Android and web.
 */
export function Sym({ fallback: Icon, size = 22, color, weight = 'medium' }: SymProps) {
  return <Icon size={size} color={color} strokeWidth={weight === 'semibold' || weight === 'bold' ? 2.2 : 1.9} />
}
