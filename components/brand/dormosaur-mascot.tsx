import Image from 'next/image'

/** Dormo's website pictures, rendered by scripts/landing-3d/poses.py. The app keeps its own artwork in mobile/. */
const mascotAssets = {
  comfy: '/landing/pose/calm.webp',
  greeting: '/landing/pose/wave.webp',
  thinking: '/landing/pose/think.webp',
  welcome: '/landing/pose/cheer.webp',
  youGotThis: '/landing/pose/wink.webp',
} as const

export type DormosaurMascotVariant = keyof typeof mascotAssets

type DormosaurMascotProps = {
  variant: DormosaurMascotVariant
  alt: string
  width?: number
  height?: number
  className?: string
  priority?: boolean
  sizes?: string
}

export function DormosaurMascot({
  variant,
  alt,
  width = 220,
  height = 220,
  className,
  priority = false,
  sizes,
}: DormosaurMascotProps) {
  return (
    <Image
      src={mascotAssets[variant]}
      alt={alt}
      width={width}
      height={height}
      priority={priority}
      sizes={sizes}
      className={className}
    />
  )
}
