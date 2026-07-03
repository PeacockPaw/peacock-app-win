/**
 * Ambient backdrop behind every cockpit screen: the deep-black base fill plus
 * three soft, static peacock-hue glows (turquoise, red, emerald) at very low
 * opacity with a heavy blur. Deliberately static, not pulsing or drifting —
 * a real OEM instrument cluster doesn't have a breathing background, and
 * this project's explicit design bar rules out anything that reads as
 * "gamer RGB." The glow only becomes visible in the negative space around
 * `pc-panel` cards, since panels have their own opaque gloss background.
 */
export function PeacockGlowBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-pc-bg" aria-hidden>
      <div
        className="absolute -left-24 -top-32 h-[50vh] w-[50vh] rounded-full opacity-[0.08] blur-[110px]"
        style={{ background: 'var(--pc-turquoise-bright)' }}
      />
      <div
        className="absolute -bottom-32 -right-16 h-[46vh] w-[46vh] rounded-full opacity-[0.07] blur-[110px]"
        style={{ background: 'var(--pc-red-400)' }}
      />
      <div
        className="absolute left-1/2 top-1/2 h-[40vh] w-[40vh] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-[0.045] blur-[120px]"
        style={{ background: 'var(--pc-emerald-bright)' }}
      />
    </div>
  );
}
