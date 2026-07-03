import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSettings } from '../config/SettingsContext';

const STARTUP_DURATION_MS = 2600;
/** When the animation is disabled, still pause briefly so a route change never feels like a crash/flash. */
const SKIP_DURATION_MS = 150;

/** Startup animation. Auto-advances to /home; tapping anywhere skips it. */
export function StartupScreen() {
  const navigate = useNavigate();
  const { settings } = useSettings();
  const animationEnabled = settings.startupAnimationEnabled;

  useEffect(() => {
    const timer = setTimeout(() => navigate('/home', { replace: true }), animationEnabled ? STARTUP_DURATION_MS : SKIP_DURATION_MS);
    return () => clearTimeout(timer);
  }, [navigate, animationEnabled]);

  if (!animationEnabled) {
    return <div className="h-full w-full bg-pc-bg" onClick={() => navigate('/home', { replace: true })} />;
  }

  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center gap-6 bg-pc-bg"
      onClick={() => navigate('/home', { replace: true })}
    >
      <div className="h-[2px] w-64 overflow-hidden rounded-full bg-pc-panel-border">
        <div className="pc-anim-sweep h-full w-full pc-peacock-sweep" />
      </div>
      <div className="pc-anim-fade-in flex flex-col items-center gap-2" style={{ animationDelay: '0.4s' }}>
        <span className="text-3xl font-semibold tracking-[0.35em] text-pc-text-primary">PEACOCK</span>
        <span className="text-sm font-medium tracking-[0.6em] text-pc-text-muted">COCKPIT</span>
      </div>
      <span className="pc-anim-fade-in-glow text-xs tracking-[0.3em] text-pc-text-muted">INITIALIZING SYSTEMS</span>
    </div>
  );
}
