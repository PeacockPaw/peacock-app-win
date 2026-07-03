import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { ButtonInputState } from './buttons.types';
import type { ButtonInputProvider } from './ButtonInputProvider';
import { KeyboardButtonProvider } from './keyboardButtonProvider';

const ButtonInputContext = createContext<ButtonInputProvider | null>(null);

interface ButtonInputProviderRootProps {
  provider?: ButtonInputProvider;
  children: ReactNode;
}

const FALLBACK_STATE: ButtonInputState = { lastPress: null };

/** Wires a ButtonInputProvider (keyboard today, real panel hardware later) into the React tree. */
export function ButtonInputProviderRoot({ provider, children }: ButtonInputProviderRootProps) {
  const instance = useMemo(() => provider ?? new KeyboardButtonProvider(), [provider]);

  useEffect(() => {
    instance.start();
    return () => instance.stop();
  }, [instance]);

  return <ButtonInputContext.Provider value={instance}>{children}</ButtonInputContext.Provider>;
}

/** Live button-press state. `lastPress` is null until the first press. */
export function useButtonInput(): ButtonInputState {
  const provider = useContext(ButtonInputContext);
  const [state, setState] = useState<ButtonInputState>(() => provider?.getState() ?? FALLBACK_STATE);

  useEffect(() => {
    if (!provider) return;
    return provider.subscribe(setState);
  }, [provider]);

  if (!provider) {
    throw new Error('useButtonInput() must be used within a <ButtonInputProviderRoot>');
  }

  return state;
}
