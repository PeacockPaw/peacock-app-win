import type { LightingModeId } from '../lighting/lighting.types';
import { LIGHTING_ZONES } from '../lighting/lighting.types';

interface PeacockEyeMapProps {
  mode: LightingModeId;
  brightnessPercent: number;
  speedPercent: number;
  zoneEnabled: Record<string, boolean>;
  size?: number;
}

const SERVICE_WHITE = '#f2f1ee';

function zoneColor(id: string, serviceWhite: boolean): string {
  if (serviceWhite) return SERVICE_WHITE;
  return LIGHTING_ZONES.find((zone) => zone.id === id)?.color ?? SERVICE_WHITE;
}

/**
 * Visual placeholder for the peacock-eye fiber optic roof — a concentric
 * ring diagram standing in for the real fiber layout until the ESP32-S3
 * lighting link exists. Purely decorative/illustrative: it renders from
 * `LightingState`, it never generates or decides lighting values itself.
 */
export function PeacockEyeMap({ mode, brightnessPercent, speedPercent, zoneEnabled, size = 190 }: PeacockEyeMapProps) {
  const center = size / 2;
  const scale = size / 200;
  const isOff = mode === 'off';
  const isServiceWhite = mode === 'service-white';
  const isBreathing = mode === 'peacock-breathing';
  const isStartupShow = mode === 'startup-show';

  const baseOpacity = isOff ? 0.12 : 0.35 + 0.65 * (brightnessPercent / 100);
  const breathingDuration = 3.6 - (speedPercent / 100) * 2.6;

  const accents = Array.from({ length: 8 }, (_, i) => {
    const angleDeg = i * 45;
    const angleRad = (angleDeg * Math.PI) / 180;
    const r = 84 * scale;
    return {
      x: center + r * Math.cos(angleRad),
      y: center + r * Math.sin(angleRad),
      deg: angleDeg,
    };
  });

  const zone1On = zoneEnabled['zone-1'] !== false;
  const zone2On = zoneEnabled['zone-2'] !== false;
  const zone3On = zoneEnabled['zone-3'] !== false;
  const zone4On = zoneEnabled['zone-4'] !== false;
  const zone5On = zoneEnabled['zone-5'] !== false;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      style={{
        opacity: baseOpacity,
        animation: isBreathing ? `pc-pulse-glow ${breathingDuration}s ease-in-out infinite` : undefined,
      }}
    >
      <defs>
        <linearGradient id="pc-eye-sweep-gradient" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="var(--pc-turquoise-bright)" stopOpacity="0" />
          <stop offset="100%" stopColor="var(--pc-turquoise-bright)" stopOpacity="0.9" />
        </linearGradient>
      </defs>

      {/* zone 5: outer feather glow */}
      <circle
        cx={center}
        cy={center}
        r={92 * scale}
        fill="none"
        stroke={zoneColor('zone-5', isServiceWhite)}
        strokeWidth={12 * scale}
        opacity={zone5On ? 0.32 : 0.05}
      />

      {/* zone 4: red/bronze feather accents */}
      {zone4On &&
        accents.map((accent, i) => (
          <ellipse
            key={i}
            cx={accent.x}
            cy={accent.y}
            rx={4.5 * scale}
            ry={13 * scale}
            fill={zoneColor('zone-4', isServiceWhite)}
            opacity={0.85}
            transform={`rotate(${accent.deg} ${accent.x} ${accent.y})`}
          />
        ))}

      {/* zone 3: blue/turquoise ring */}
      <circle
        cx={center}
        cy={center}
        r={68 * scale}
        fill="none"
        stroke={zoneColor('zone-3', isServiceWhite)}
        strokeWidth={9 * scale}
        opacity={zone3On ? 0.9 : 0.15}
      />

      {/* zone 2: inner emerald ring */}
      <circle
        cx={center}
        cy={center}
        r={48 * scale}
        fill="none"
        stroke={zoneColor('zone-2', isServiceWhite)}
        strokeWidth={9 * scale}
        opacity={zone2On ? 0.9 : 0.15}
      />

      {/* zone 1: center eye */}
      <circle cx={center} cy={center} r={24 * scale} fill={zoneColor('zone-1', isServiceWhite)} opacity={zone1On ? 0.95 : 0.15} />

      {isStartupShow && (
        <g style={{ transformOrigin: `${center}px ${center}px`, animation: 'pc-eye-rotate 2.2s linear infinite' }}>
          <path
            d={`M ${center} ${center} L ${center} ${4 * scale} A ${center - 4 * scale} ${center - 4 * scale} 0 0 1 ${size - 4 * scale} ${center} Z`}
            fill="url(#pc-eye-sweep-gradient)"
            opacity={0.55}
          />
        </g>
      )}
    </svg>
  );
}
