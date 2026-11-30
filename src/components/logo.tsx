/**
 * Inae's mark: 인 taken apart into ㅇ ㅣ ㄴ, with the ㅇ rising like the sun.
 * `size` is the height in px. In a `group`, the ㅇ lifts a little more on hover.
 */
export default function Logo({ size = 20, className = "" }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 96 48" width={size * 2} height={size} className={className} role="img" aria-label="Inae">
      <circle
        cx="17"
        cy="19"
        r="10"
        fill="none"
        stroke="var(--rose)"
        strokeWidth="5"
        className="transition-transform duration-500 ease-out group-hover:-translate-y-[3px]"
      />
      <line x1="45" y1="13" x2="45" y2="37" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" />
      <path d="M64 13 V37 H86" fill="none" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
