import { SymbolView } from 'expo-symbols'
import type { SymProps } from './symbol'

/** iOS draws SF Symbols: native weight and optical alignment, with the Lucide icon as the fallback. */
export function Sym({ name, fallback: Fallback, size = 22, color, weight = 'medium' }: SymProps) {
  return (
    <SymbolView name={name} size={size} tintColor={color} weight={weight} resizeMode="scaleAspectFit" style={{ width: size, height: size }}
      fallback={<Fallback size={size} color={color} strokeWidth={weight === 'semibold' || weight === 'bold' ? 2.2 : 1.9} />} />
  )
}
