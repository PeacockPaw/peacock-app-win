import type { LucideIcon } from 'lucide-react';

interface ScreenPlaceholderProps {
  title: string;
  icon: LucideIcon;
  description: string;
}

/**
 * Placeholder for screens not yet built out. Renders a real, styled screen
 * (not a crash or blank page) so navigation is fully usable while each
 * screen is implemented in a later step.
 */
export function ScreenPlaceholder({ title, icon: Icon, description }: ScreenPlaceholderProps) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4 p-8 text-center">
      <div className="pc-panel flex h-20 w-20 items-center justify-center rounded-full">
        <Icon size={36} strokeWidth={1.5} color="var(--pc-turquoise-bright)" />
      </div>
      <h1 className="text-2xl font-semibold text-pc-text-primary">{title}</h1>
      <p className="max-w-sm text-sm text-pc-text-secondary">{description}</p>
    </div>
  );
}
