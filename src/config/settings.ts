/**
 * Central app configuration. Loaded once at startup, persisted to
 * localStorage on every change (see `SettingsContext.tsx`). Additive by
 * design: `loadSettings()` merges stored values over `DEFAULT_SETTINGS`, so
 * adding a new field here never breaks a settings blob saved by an older
 * build — it just fills in the new field's default.
 */

export type ThemeIntensity = 'oem-subtle' | 'sport' | 'show';

/** Only 'metric' is wired up today; the type already models the future so adding 'imperial' later isn't a breaking change. */
export type UnitsSystem = 'metric' | 'imperial';

/** Only 'mock' is implemented; the other two are real future hardware targets shown as visibly disabled options. */
export type TelemetrySourceId = 'mock' | 'can-emu-black' | 'obd';

export type DisplayProfileId = '1024x600' | '1280x720' | '1920x720';

export interface AppSettings {
  themeIntensity: ThemeIntensity;
  startupAnimationEnabled: boolean;
  units: UnitsSystem;
  telemetrySource: TelemetrySourceId;
  /** Reserved for future kiosk window sizing / per-profile layout tuning — not yet wired to live resizing. */
  displayProfile: DisplayProfileId;
  /** Placeholder — no real display hardware/backlight control exists yet. */
  brightnessPercent: number;
  /** Lets the mock telemetry provider's periodic fake warning be turned off during a demo. */
  demoWarningsEnabled: boolean;
  developerPanelEnabled: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  themeIntensity: 'sport',
  startupAnimationEnabled: true,
  units: 'metric',
  telemetrySource: 'mock',
  displayProfile: '1024x600',
  brightnessPercent: 80,
  demoWarningsEnabled: true,
  developerPanelEnabled: false,
};

const STORAGE_KEY = 'peacock-cockpit.settings';

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}
