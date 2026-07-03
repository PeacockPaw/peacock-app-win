import { Wind } from 'lucide-react';
import { ScreenPlaceholder } from '../components/ScreenPlaceholder';

export function TurboScreen() {
  return (
    <ScreenPlaceholder
      title="Turbo / Boost"
      icon={Wind}
      description="G25-660 boost curve, target vs actual boost, and spool visualization."
    />
  );
}
