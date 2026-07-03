import { useEffect, useState } from 'react';

/** Live-updating HH:MM clock. The only telemetry-adjacent component allowed to own its own timer. */
export function Clock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');

  return (
    <span className="tabular-nums font-medium text-pc-text-primary">
      {hh}:{mm}
    </span>
  );
}
