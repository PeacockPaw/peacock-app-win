import { Stethoscope } from 'lucide-react';
import { ScreenPlaceholder } from '../components/ScreenPlaceholder';

export function DiagnosticsScreen() {
  return (
    <ScreenPlaceholder
      title="Diagnostics"
      icon={Stethoscope}
      description="Fault codes, warning history, and provider connection status."
    />
  );
}
