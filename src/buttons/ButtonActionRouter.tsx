import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useButtonInput } from './ButtonContext';
import { useLighting } from '../lighting/LightingContext';
import { LIGHTING_MODES } from '../lighting/lighting.types';
import { SCREEN_ROUTES } from '../app/routes';

/**
 * Dispatches the button actions that have a real, cross-screen effect:
 * screen navigation, lighting mode cycling, and replaying the startup
 * animation. Mounted once at the app root so physical/keyboard buttons work
 * regardless of which screen is currently showing — the same way real
 * steering-wheel or nav-panel buttons would in a car.
 *
 * The two demo-only actions (`select-engine-map-demo`,
 * `select-transmission-mode-demo`) are deliberately NOT handled here — they
 * only do something while `ButtonPanelScreen` is mounted and watching for
 * them itself, so a "demo" action can never be mistaken for a global
 * effect. See `buttons.types.ts` for why that split exists.
 */
export function ButtonActionRouter() {
  const { lastPress } = useButtonInput();
  const navigate = useNavigate();
  const location = useLocation();
  const { state: lightingState, setMode } = useLighting();

  useEffect(() => {
    if (!lastPress || !lastPress.actionId) return;

    const navRoutes = SCREEN_ROUTES.filter((route) => route.inNav);

    switch (lastPress.actionId) {
      case 'next-screen': {
        const currentIndex = navRoutes.findIndex((route) => route.path === location.pathname);
        const next = navRoutes[(currentIndex + 1 + navRoutes.length) % navRoutes.length];
        navigate(next.path);
        break;
      }
      case 'previous-screen': {
        const currentIndex = navRoutes.findIndex((route) => route.path === location.pathname);
        const prev = navRoutes[(currentIndex - 1 + navRoutes.length) % navRoutes.length];
        navigate(prev.path);
        break;
      }
      case 'toggle-lighting-mode': {
        const currentIndex = LIGHTING_MODES.findIndex((mode) => mode.id === lightingState.mode);
        const next = LIGHTING_MODES[(currentIndex + 1) % LIGHTING_MODES.length];
        setMode(next.id);
        break;
      }
      case 'replay-startup-animation': {
        navigate('/');
        break;
      }
      default:
        break;
    }
    // Intentionally depends only on `lastPress`: this must fire exactly once per press
    // event, not re-run just because navigating changes `location` or `lightingState`.
  }, [lastPress]);

  return null;
}
