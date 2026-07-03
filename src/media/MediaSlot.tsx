import { useLayoutEffect, useRef } from 'react';
import { useMediaSurface } from './MediaSurfaceContext';

/**
 * An invisible placeholder `MediaScreen` renders exactly where the real
 * player should visually appear. It never renders the player itself —
 * it only measures its own position/size and reports it up via
 * `useMediaSurface()`, so `PersistentMediaSurface` (mounted once, outside
 * the routed screen, so it survives navigation) can position the actual
 * always-alive player on top of this exact spot.
 */
export function MediaSlot() {
  const ref = useRef<HTMLDivElement>(null);
  const { setSlotRect } = useMediaSurface();

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    function update() {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setSlotRect({ top: rect.top, left: rect.left, width: rect.width, height: rect.height });
    }

    update();
    const resizeObserver = new ResizeObserver(update);
    resizeObserver.observe(el);
    window.addEventListener('resize', update);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', update);
      setSlotRect(null);
    };
  }, [setSlotRect]);

  return <div ref={ref} className="min-h-0 flex-1" />;
}
