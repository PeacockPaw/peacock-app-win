import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface SectionCardProps {
  title: string;
  icon?: LucideIcon;
  children: ReactNode;
}

/** Titled card grouping a handful of `MetricRow`s — the diagnostics screen's basic building block. */
export function SectionCard({ title, icon: Icon, children }: SectionCardProps) {
  return (
    <div className="pc-panel flex h-full min-h-0 flex-col gap-1 px-4 py-3">
      <div className="flex items-center gap-1.5 pb-1">
        {Icon && <Icon size={13} color="var(--pc-turquoise-bright)" />}
        <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-pc-text-muted">{title}</span>
      </div>
      <div className="flex min-h-0 flex-1 flex-col divide-y divide-pc-panel-border">{children}</div>
    </div>
  );
}
