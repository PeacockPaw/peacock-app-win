import { DEFAULT_BUTTON_MAP, type ButtonId, type ButtonInputState } from './buttons.types';
import type { ButtonInputProvider } from './ButtonInputProvider';

const KEY_TO_BUTTON: Record<string, ButtonId> = Object.fromEntries(
  DEFAULT_BUTTON_MAP.map((entry) => [entry.devKey, entry.buttonId]),
);

function isTypingIntoField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
}

/**
 * Real, working keyboard-based button simulator for development — press
 * '1'-'6' to simulate the six physical panel buttons per
 * `DEFAULT_BUTTON_MAP`. This is the only provider actually running today;
 * `hardwareButtonProvider.ts` is the future-hardware placeholder.
 */
export class KeyboardButtonProvider implements ButtonInputProvider {
  private state: ButtonInputState = { lastPress: null };
  private listeners = new Set<(state: ButtonInputState) => void>();
  private started = false;

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (isTypingIntoField(event.target)) return;
    const buttonId = KEY_TO_BUTTON[event.key];
    if (!buttonId) return;

    const actionId = DEFAULT_BUTTON_MAP.find((entry) => entry.buttonId === buttonId)?.actionId ?? null;
    this.state = {
      lastPress: { buttonId, actionId, timestamp: Date.now(), source: 'keyboard' },
    };
    this.emit();
  };

  start(): void {
    if (this.started) return;
    this.started = true;
    window.addEventListener('keydown', this.handleKeyDown);
  }

  stop(): void {
    if (!this.started) return;
    this.started = false;
    window.removeEventListener('keydown', this.handleKeyDown);
  }

  subscribe(listener: (state: ButtonInputState) => void): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  getState(): ButtonInputState {
    return this.state;
  }

  private emit(): void {
    for (const listener of this.listeners) listener(this.state);
  }
}
