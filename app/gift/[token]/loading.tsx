import s from '@/components/gift/gift.module.css'

/** An envelope-shaped placeholder in neutral paper, before the occasion is known. */
export default function Loading() {
  return (
    <div className={s.desk} style={{ background: '#E9EDE0' }} aria-busy="true">
      <span className="sr-only">Loading your gift</span>
      <div className={s.skeleton} style={{ width: 'min(88vw, 480px)', height: 'auto', aspectRatio: '3 / 2', borderRadius: 10, transform: 'rotate(-2.5deg)' }} />
    </div>
  )
}
