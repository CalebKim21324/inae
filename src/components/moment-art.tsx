import { PALETTES, type MomentArt } from "@/lib/art"

// Fixed spots for the background sprinkles (percent of the scene), varied per moment by seed.
const SPOTS = [
  [12, 16], [82, 12], [70, 30], [22, 46], [88, 58], [8, 74], [56, 10], [36, 22], [92, 34], [16, 30],
] as const

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.codePointAt(0)!) >>> 0, 11)

/**
 * A little cartoon scene: the moment's emoji as stickers on a soft sky, floating gently.
 * Scales to its box (container query units), so it works as a card, a thumbnail or full size.
 */
export default function MomentArtView({
  art,
  seed,
  className = "",
  still = false,
}: {
  art: MomentArt
  seed: string
  className?: string
  still?: boolean
}) {
  const p = PALETTES[art.palette] ?? PALETTES.cozy
  const h = hash(seed)
  const spots = SPOTS.filter((_, i) => (h >> i) & 1 || i < 3).slice(0, 6)
  const style = {
    "--art-a": p.light[0],
    "--art-b": p.light[1],
    "--art-da": p.dark[0],
    "--art-db": p.dark[1],
  } as React.CSSProperties

  return (
    <div className={`art relative overflow-hidden [container-type:inline-size] ${still ? "art-still" : ""} ${className}`} style={style} aria-hidden>
      {/* sprinkles */}
      {spots.map(([x, y], i) => (
        <span
          key={i}
          className="art-sprinkle absolute"
          style={{ left: `${x}%`, top: `${y}%`, fontSize: `${5 + ((h >> (i * 2)) % 3)}cqw`, animationDelay: `${-i * 1.3}s`, opacity: 0.55 }}
        >
          {art.ambient}
        </span>
      ))}

      {/* ground */}
      <span className="absolute left-1/2 top-[74%] h-[7cqw] w-[46cqw] -translate-x-1/2 rounded-[50%] bg-ink/10 blur-[2px]" />

      {/* companions */}
      {art.companions[0] && (
        <span className="art-sticker art-float absolute left-[16%] top-[52%] text-[15cqw]" style={{ animationDelay: "-1.2s", rotate: "-10deg" }}>
          {art.companions[0]}
        </span>
      )}
      {art.companions[1] && (
        <span className="art-sticker art-float absolute right-[14%] top-[48%] text-[13cqw]" style={{ animationDelay: "-2.4s", rotate: "9deg" }}>
          {art.companions[1]}
        </span>
      )}

      {/* the moment itself */}
      <span className="art-sticker art-float absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 text-[30cqw] leading-none">{art.main}</span>
    </div>
  )
}
