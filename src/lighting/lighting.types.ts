/**
 * Data model for the peacock-eye fiber optic roof lighting system. Mirrors
 * the role `telemetry.types.ts` plays for vehicle data: the single typed
 * shape every lighting provider (mock today, ESP32 later) must produce, and
 * every screen reads via `useLighting()`.
 */

export type LightingModeId =
  | 'off'
  | 'door-welcome'
  | 'subtle-drive'
  | 'peacock-breathing'
  | 'startup-show'
  | 'service-white';

export interface LightingMode {
  id: LightingModeId;
  name: string;
  description: string;
}

export const LIGHTING_MODES: LightingMode[] = [
  { id: 'off', name: 'Off', description: 'All zones dark.' },
  { id: 'door-welcome', name: 'Door Welcome', description: 'Soft glow on entry as doors open.' },
  { id: 'subtle-drive', name: 'Subtle Drive', description: 'Low, steady accent light while driving.' },
  { id: 'peacock-breathing', name: 'Peacock Breathing', description: 'Slow ambient pulse across the peacock-eye rings.' },
  { id: 'startup-show', name: 'Startup Show', description: 'Full-brightness sweep on ignition.' },
  { id: 'service-white', name: 'Service White', description: 'Neutral white, full brightness, for maintenance.' },
];

export interface LightingZone {
  id: string;
  index: number;
  name: string;
  description: string;
  /** Fixed physical fiber/swatch color shown in the zone map and list — not user-selectable. */
  color: string;
}

export const LIGHTING_ZONES: LightingZone[] = [
  {
    id: 'zone-1',
    index: 1,
    name: 'Center Eye',
    description: 'Peacock-eye core fiber bundle.',
    color: 'var(--pc-text-primary)',
  },
  {
    id: 'zone-2',
    index: 2,
    name: 'Inner Emerald Ring',
    description: 'First ring around the center eye.',
    color: 'var(--pc-emerald-bright)',
  },
  {
    id: 'zone-3',
    index: 3,
    name: 'Blue/Turquoise Ring',
    description: 'Second ring, blue-to-turquoise sweep.',
    color: 'var(--pc-turquoise-bright)',
  },
  {
    id: 'zone-4',
    index: 4,
    name: 'Red/Bronze Feather Accents',
    description: 'Radiating feather-tip accent fibers.',
    color: 'var(--pc-red-400)',
  },
  {
    id: 'zone-5',
    index: 5,
    name: 'Outer Feather Glow',
    description: 'Soft diffused outer ring.',
    color: 'var(--pc-blue-bright)',
  },
  {
    id: 'zone-6',
    index: 6,
    name: 'Door-Open Soft Light',
    description: 'Perimeter light triggered by door state.',
    color: 'var(--pc-text-secondary)',
  },
  {
    id: 'zone-7',
    index: 7,
    name: 'Startup Animation Sync',
    description: 'Timing reference for the startup light show.',
    color: 'var(--pc-text-muted)',
  },
];

export type AccentColorId = 'emerald' | 'blue' | 'turquoise' | 'redBronze' | 'white';

export interface AccentColorOption {
  id: AccentColorId;
  name: string;
  color: string;
}

export const ACCENT_COLORS: AccentColorOption[] = [
  { id: 'emerald', name: 'Emerald', color: 'var(--pc-emerald-bright)' },
  { id: 'blue', name: 'Blue', color: 'var(--pc-blue-bright)' },
  { id: 'turquoise', name: 'Turquoise', color: 'var(--pc-turquoise-bright)' },
  { id: 'redBronze', name: 'Red / Bronze', color: 'var(--pc-red-400)' },
  { id: 'white', name: 'White', color: '#f2f1ee' },
];

export interface LightingState {
  /** ESP32 link state. Always false until a real transport exists. */
  connected: boolean;
  mode: LightingModeId;
  brightnessPercent: number;
  speedPercent: number;
  colorTempK: number;
  accentColor: AccentColorId;
  /** Manual per-zone override, independent of `mode`. */
  zoneEnabled: Record<string, boolean>;
}
