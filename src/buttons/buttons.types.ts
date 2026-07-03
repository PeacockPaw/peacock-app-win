/**
 * Data model for the physical button panel skeleton — reusing the old
 * Mazda navigation panel's buttons for custom cockpit functions. Mirrors
 * the role `telemetry.types.ts`/`lighting.types.ts` play for their
 * subsystems: the single typed shape every button input provider produces.
 *
 * Deliberately three separate layers, not one:
 *   ButtonId          — which physical button (hardware identity)
 *   ButtonActionId     — what it does (behavior)
 *   the mapping between them — reassignable config, not hardcoded per-button
 * A keyboard provider then maps *keys* to `ButtonId`s, one layer further
 * removed from what the button actually does.
 */

/** Physical buttons on the panel — six is this project's assumption about the old Mazda nav panel's layout. */
export type ButtonId = 'btn-1' | 'btn-2' | 'btn-3' | 'btn-4' | 'btn-5' | 'btn-6';

export type ButtonActionId =
  | 'next-screen'
  | 'previous-screen'
  | 'toggle-lighting-mode'
  | 'select-engine-map-demo'
  | 'select-transmission-mode-demo'
  | 'replay-startup-animation';

export interface ButtonActionDef {
  id: ButtonActionId;
  label: string;
  description: string;
}

export const BUTTON_ACTIONS: ButtonActionDef[] = [
  { id: 'next-screen', label: 'Next Screen', description: 'Advance to the next screen in the bottom nav order.' },
  {
    id: 'previous-screen',
    label: 'Previous Screen',
    description: 'Go back to the previous screen in the bottom nav order.',
  },
  {
    id: 'toggle-lighting-mode',
    label: 'Toggle Lighting Mode',
    description: 'Cycles the peacock roof to its next lighting mode (a real, working change).',
  },
  {
    id: 'select-engine-map-demo',
    label: 'Select Engine Map (Demo)',
    description: 'Cycles a local demo engine map selection shown on this screen only. Never touches the real ECU or TelemetrySnapshot.',
  },
  {
    id: 'select-transmission-mode-demo',
    label: 'Select Transmission Mode (Demo)',
    description: 'Cycles a local demo transmission mode selection shown on this screen only. Never controls any real gearbox.',
  },
  {
    id: 'replay-startup-animation',
    label: 'Replay Startup Animation',
    description: 'Replays the boot animation, same as Settings -> Replay Startup.',
  },
];

/** Physical-button-to-action mapping. Reassignable later — this is config, not hardcoded per-button behavior. */
export interface ButtonMapEntry {
  buttonId: ButtonId;
  actionId: ButtonActionId;
  /** Short physical label — what was printed on the old Mazda panel button, or its replacement. */
  physicalLabel: string;
  /** Keyboard key that simulates this physical button during development. */
  devKey: string;
}

export const DEFAULT_BUTTON_MAP: ButtonMapEntry[] = [
  { buttonId: 'btn-1', actionId: 'previous-screen', physicalLabel: 'NAV ◀', devKey: '1' },
  { buttonId: 'btn-2', actionId: 'next-screen', physicalLabel: 'NAV ▶', devKey: '2' },
  { buttonId: 'btn-3', actionId: 'toggle-lighting-mode', physicalLabel: 'LIGHT', devKey: '3' },
  { buttonId: 'btn-4', actionId: 'select-engine-map-demo', physicalLabel: 'MAP', devKey: '4' },
  { buttonId: 'btn-5', actionId: 'select-transmission-mode-demo', physicalLabel: 'MODE', devKey: '5' },
  { buttonId: 'btn-6', actionId: 'replay-startup-animation', physicalLabel: 'START', devKey: '6' },
];

export type ButtonInputSource = 'keyboard' | 'hardware';

export interface ButtonPressEvent {
  buttonId: ButtonId;
  actionId: ButtonActionId | null;
  timestamp: number;
  source: ButtonInputSource;
}

export interface ButtonInputState {
  lastPress: ButtonPressEvent | null;
}
