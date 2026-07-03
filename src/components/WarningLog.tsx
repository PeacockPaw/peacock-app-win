import { useEffect, useRef, useState } from 'react';
import type { ErrorCode } from '../telemetry/telemetry.types';
import { ERROR_LABELS } from '../telemetry/warningRules';

interface LogEntry {
  id: string;
  time: string;
  label: string;
}

const MAX_LOG_ENTRIES = 8;

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
}

/**
 * Rolling log of fault occurrences. Purely reactive to `TelemetrySnapshot.errors`
 * transitions — it never invents, randomizes, or decides a warning itself; it
 * only records the moment an already-centrally-decided error code newly
 * appears, using `ERROR_LABELS` from `warningRules.ts` for display text.
 */
export function WarningLog({ errors }: { errors: ErrorCode[] }) {
  const [log, setLog] = useState<LogEntry[]>([]);
  const prevRef = useRef<Set<ErrorCode>>(new Set());

  useEffect(() => {
    const prev = prevRef.current;
    const newlyActive = errors.filter((e) => !prev.has(e));
    if (newlyActive.length > 0) {
      const now = Date.now();
      setLog((current) =>
        [
          ...newlyActive.map((code) => ({ id: `${code}-${now}`, time: formatTime(now), label: ERROR_LABELS[code] })),
          ...current,
        ].slice(0, MAX_LOG_ENTRIES),
      );
    }
    prevRef.current = new Set(errors);
  }, [errors]);

  if (log.length === 0) {
    return <p className="text-[13px] text-pc-text-muted">No warnings logged this session.</p>;
  }

  return (
    <ul className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
      {log.map((entry) => (
        <li key={entry.id} className="flex items-center justify-between gap-2 text-[12px]">
          <span className="text-pc-text-secondary">{entry.label}</span>
          <span className="tabular-nums text-pc-text-muted">{entry.time}</span>
        </li>
      ))}
    </ul>
  );
}
