import {
  Gauge,
  Home,
  Wind,
  Thermometer,
  Cog,
  Feather,
  Music,
  Stethoscope,
  Settings,
  Gamepad2,
  type LucideIcon,
} from 'lucide-react';

export interface ScreenRoute {
  path: string;
  label: string;
  icon: LucideIcon;
  /** Shown in the nav rail. Startup screen is intentionally excluded. */
  inNav: boolean;
}

export const SCREEN_ROUTES: ScreenRoute[] = [
  { path: '/home', label: 'Home', icon: Home, inNav: true },
  { path: '/performance', label: 'Performance', icon: Gauge, inNav: true },
  { path: '/engine', label: 'Engine', icon: Thermometer, inNav: true },
  { path: '/turbo', label: 'Turbo', icon: Wind, inNav: true },
  { path: '/transmission', label: 'Transmission', icon: Cog, inNav: true },
  { path: '/lighting', label: 'Lighting', icon: Feather, inNav: true },
  { path: '/media', label: 'Media', icon: Music, inNav: true },
  { path: '/buttons', label: 'Buttons', icon: Gamepad2, inNav: true },
  { path: '/diagnostics', label: 'Diagnostics', icon: Stethoscope, inNav: true },
  { path: '/settings', label: 'Settings', icon: Settings, inNav: true },
];
