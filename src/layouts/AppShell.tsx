import { Outlet } from 'react-router-dom';
import { useSettings } from '../config/SettingsContext';
import { DeveloperPanel } from '../components/DeveloperPanel';
import { NavBar } from '../components/NavBar';
import { PeacockGlowBackground } from '../components/PeacockGlowBackground';
import { PersistentMediaSurface } from '../components/PersistentMediaSurface';
import { MediaSurfaceProvider } from '../media/MediaSurfaceContext';

/**
 * Top-level shell: screen content on top, a touch-friendly bottom nav bar
 * below — the layout automotive touchscreens (wide, short) favor over a
 * side rail, since it doesn't eat into already-limited vertical space.
 * Sized for 1024x600 up to 1920x720 landscape displays.
 *
 * `PeacockGlowBackground` sits at z-0 behind everything; the sweep strip,
 * routed content, and nav bar are lifted to z-10 so the ambient glow only
 * ever shows through the negative space around `pc-panel` cards, never
 * competing with their own opaque surfaces.
 */
export function AppShell() {
  const { settings } = useSettings();

  return (
    <MediaSurfaceProvider>
      <div className="relative flex h-full w-full flex-col overflow-hidden text-pc-text-primary">
        <PeacockGlowBackground />
        <div className="relative z-10 h-[2px] w-full flex-shrink-0 pc-peacock-sweep" />
        <main className="relative z-10 min-h-0 flex-1 overflow-hidden">
          <Outlet />
        </main>
        {settings.developerPanelEnabled && <DeveloperPanel />}
        <div className="relative z-10">
          <NavBar />
        </div>
        {/* Mounted once here, never inside a routed screen, so YouTube playback
            survives navigating away from /media — see PersistentMediaSurface. */}
        <PersistentMediaSurface />
      </div>
    </MediaSurfaceProvider>
  );
}
