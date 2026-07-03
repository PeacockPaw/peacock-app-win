import { useTelemetry } from '../telemetry/TelemetryContext';
import { useSettings } from '../config/SettingsContext';
import { WARNING_THRESHOLDS, batteryStatus, tileStatus } from '../telemetry/warningRules';
import { Gauge } from '../components/Gauge';
import { RpmArc } from '../components/RpmArc';
import { BoostGauge } from '../components/BoostGauge';
import { GaugeCard } from '../components/GaugeCard';
import { ValueCard } from '../components/ValueCard';
import { TopStatusBar } from '../components/TopStatusBar';
import { LargeGearIndicator } from '../components/LargeGearIndicator';

export function HomeScreen() {
  const telemetry = useTelemetry();
  const { settings } = useSettings();

  if (!telemetry) {
    return (
      <div className="flex h-full w-full items-center justify-center text-pc-text-muted">Connecting to telemetry…</div>
    );
  }

  const {
    rpm,
    rpmLimit,
    speed,
    boostBar,
    boostTargetBar,
    gear,
    transmissionMode,
    engineMap,
    celActive,
    warningLevel,
    errors,
    coolantTempC,
    oilPressureBar,
    oilTempC,
    batteryVoltage,
  } = telemetry;

  const t = WARNING_THRESHOLDS;

  return (
    <div className="flex h-full w-full flex-col gap-3 p-4">
      <TopStatusBar
        warningLevel={warningLevel}
        errors={errors}
        celActive={celActive}
        engineMapName={engineMap.name}
        transmissionMode={transmissionMode}
        isDemoMode={settings.telemetrySource === 'mock'}
      />

      <div className="flex flex-1 items-center justify-center gap-8">
        <GaugeCard variant="hero">
          <BoostGauge boostBar={boostBar} boostTargetBar={boostTargetBar} size={140} showTarget={false} />
        </GaugeCard>
        <GaugeCard variant="hero">
          <RpmArc rpm={rpm} rpmLimit={rpmLimit} size={250} />
        </GaugeCard>
        <LargeGearIndicator gear={gear} label="Gear" size={120} />
        <GaugeCard variant="hero">
          <Gauge label="Speed" value={speed} min={0} max={290} unit="km/h" size={190} />
        </GaugeCard>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <ValueCard
          label="Coolant"
          value={coolantTempC.toFixed(0)}
          unit="°C"
          status={tileStatus(coolantTempC, t.coolantTempC.warning, t.coolantTempC.critical)}
          large
        />
        <ValueCard
          label="Oil Pressure"
          value={oilPressureBar.toFixed(1)}
          unit="bar"
          status={tileStatus(oilPressureBar, t.oilPressureBarMin.warning, t.oilPressureBarMin.critical, true)}
          large
        />
        <ValueCard
          label="Oil Temp"
          value={oilTempC.toFixed(0)}
          unit="°C"
          status={tileStatus(oilTempC, t.oilTempC.warning, t.oilTempC.critical)}
          large
        />
        <ValueCard label="Battery" value={batteryVoltage.toFixed(1)} unit="V" status={batteryStatus(batteryVoltage)} large />
      </div>
    </div>
  );
}
