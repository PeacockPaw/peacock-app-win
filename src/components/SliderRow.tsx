interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
  formatValue?: (value: number) => string;
}

/** Labelled range slider with a live value readout — brightness/speed/color-temp controls. */
export function SliderRow({ label, value, min, max, step = 1, unit, onChange, formatValue }: SliderRowProps) {
  const display = formatValue ? formatValue(value) : `${value}${unit ?? ''}`;

  return (
    <div className="flex flex-col gap-1 py-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[13px] text-pc-text-secondary">{label}</span>
        <span className="text-sm font-semibold tabular-nums text-pc-text-primary">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="pc-slider"
        aria-label={label}
      />
    </div>
  );
}
