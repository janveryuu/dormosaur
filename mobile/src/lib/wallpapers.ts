/**
 * Wallpaper themes: two plain colours, then 15 full-bleed photo wallpapers (1440x3200).
 * artwork = share of the canvas height kept clear at the bottom for the illustration.
 */
export type WallpaperTheme = {
  id: string
  name: string
  image?: number
  bg: string
  text: string
  accent: string
  panel: string
  border: string
  artwork: number
}

// Photo wallpapers: the schedule sits on dark frosted glass so it reads on any image.
const GLASS = 'rgba(8,10,12,0.62)'
const GLASS_EDGE = 'rgba(255,255,255,0.16)'

export const WALLPAPER_THEMES: WallpaperTheme[] = [
  { id: 'forest', name: 'Forest', bg: '#123B29', text: '#FFFFFF', accent: '#F4C54A', panel: 'rgba(255,255,255,0.08)', border: 'rgba(255,255,255,0.14)', artwork: 0.12 },
  { id: 'paper', name: 'Paper', bg: '#F6F3EA', text: '#16211B', accent: '#1E5C40', panel: '#FFFFFF', border: '#E6E6DF', artwork: 0.12 },
  { id: 'night-eyes', name: 'Night Eyes', image: require('@/assets/wallpapers/night-eyes.jpg'), bg: '#020201', text: '#F5F7F6', accent: '#9BE15D', panel: GLASS, border: GLASS_EDGE, artwork: 0 },
  { id: 'blue-velocity', name: 'Blue Velocity', image: require('@/assets/wallpapers/blue-velocity.jpg'), bg: '#414c6a', text: '#F5F7F6', accent: '#7CC0FF', panel: GLASS, border: GLASS_EDGE, artwork: 0 },
  { id: 'shark-street', name: 'Shark Street', image: require('@/assets/wallpapers/shark-street.jpg'), bg: '#1e1f1e', text: '#F5F7F6', accent: '#5EC8F2', panel: GLASS, border: GLASS_EDGE, artwork: 0 },
  { id: 'orbital-red', name: 'Orbital Red', image: require('@/assets/wallpapers/orbital-red.jpg'), bg: '#363740', text: '#F5F7F6', accent: '#FF6A5C', panel: GLASS, border: GLASS_EDGE, artwork: 0 },
  { id: 'apex', name: 'Apex', image: require('@/assets/wallpapers/apex.jpg'), bg: '#443e44', text: '#F5F7F6', accent: '#FF7A52', panel: GLASS, border: GLASS_EDGE, artwork: 0 },
  { id: 'almost-touching', name: 'Almost Touching', image: require('@/assets/wallpapers/almost-touching.jpg'), bg: '#070707', text: '#F5F7F6', accent: '#E4E4E4', panel: GLASS, border: GLASS_EDGE, artwork: 0 },
  { id: 'sunset-courier', name: 'Sunset Courier', image: require('@/assets/wallpapers/sunset-courier.jpg'), bg: '#7f5f5e', text: '#F5F7F6', accent: '#FFB878', panel: GLASS, border: GLASS_EDGE, artwork: 0 },
  { id: 'forest-911', name: 'Forest 911', image: require('@/assets/wallpapers/forest-911.jpg'), bg: '#12170d', text: '#F5F7F6', accent: '#9AD98F', panel: GLASS, border: GLASS_EDGE, artwork: 0 },
  { id: 'mist-ridge', name: 'Mist Ridge', image: require('@/assets/wallpapers/mist-ridge.jpg'), bg: '#667678', text: '#F5F7F6', accent: '#BFE3CF', panel: GLASS, border: GLASS_EDGE, artwork: 0 },
  { id: 'neon-reach', name: 'Neon Reach', image: require('@/assets/wallpapers/neon-reach.jpg'), bg: '#542d36', text: '#F5F7F6', accent: '#FF6F8A', panel: GLASS, border: GLASS_EDGE, artwork: 0 },
  { id: 'kintsugi', name: 'Kintsugi', image: require('@/assets/wallpapers/kintsugi.jpg'), bg: '#3e3d3d', text: '#F5F7F6', accent: '#E6BC62', panel: GLASS, border: GLASS_EDGE, artwork: 0 },
  { id: 'glass-mind', name: 'Glass Mind', image: require('@/assets/wallpapers/glass-mind.jpg'), bg: '#1e232b', text: '#F5F7F6', accent: '#86CBFF', panel: GLASS, border: GLASS_EDGE, artwork: 0 },
  { id: 'bucket-cat', name: 'Bucket Cat', image: require('@/assets/wallpapers/bucket-cat.jpg'), bg: '#436070', text: '#F5F7F6', accent: '#A6DAF5', panel: GLASS, border: GLASS_EDGE, artwork: 0 },
  { id: 'pink-tide', name: 'Pink Tide', image: require('@/assets/wallpapers/pink-tide.jpg'), bg: '#983456', text: '#F5F7F6', accent: '#FF9AC2', panel: GLASS, border: GLASS_EDGE, artwork: 0 },
  { id: 'blue-hour', name: 'Blue Hour', image: require('@/assets/wallpapers/blue-hour.jpg'), bg: '#23292f', text: '#F5F7F6', accent: '#74C8FF', panel: GLASS, border: GLASS_EDGE, artwork: 0 },
]
