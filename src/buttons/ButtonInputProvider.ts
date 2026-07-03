import type { ButtonInputState } from './buttons.types';

/**
 * Contract every button input source implements: a keyboard simulator for
 * development today, real panel hardware (GPIO/serial/CAN — undecided)
 * later. Screens/routers depend only on this interface, never on a
 * concrete provider.
 *
 * Read-only by design, like `TelemetryProvider`: a button input source only
 * ever reports "this button was pressed" — it has no setters, and nothing
 * consuming it may treat a button press as authorization to write to any
 * other subsystem's hardware. What a press *does* is decided entirely in
 * `ButtonActionRouter.tsx`/`ButtonPanelScreen.tsx`, not here.
 */
export interface ButtonInputProvider {
  start(): void;
  stop(): void;
  subscribe(listener: (state: ButtonInputState) => void): () => void;
  getState(): ButtonInputState;
}
