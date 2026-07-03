import { useEffect } from 'react';
import { useSettings } from './SettingsContext';

/**
 * Applies `settings.themeIntensity` as a `data-theme-intensity` attribute on
 * the document root so plain CSS (see `index.css`) can key off it — e.g.
 * scaling ambient glow/pulse animation speed and the peacock-sweep accent's
 * saturation. Mounted once at the app root so it applies to every screen,
 * including Startup (which renders outside `AppShell`).
 */
export function ThemeIntensityEffect() {
  const { settings } = useSettings();

  useEffect(() => {
    document.documentElement.dataset.themeIntensity = settings.themeIntensity;
  }, [settings.themeIntensity]);

  return null;
}
