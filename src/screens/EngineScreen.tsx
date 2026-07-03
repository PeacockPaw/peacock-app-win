import { AlertOctagon, Flame, Gauge as GaugeIcon, History, ShieldAlert, Thermometer, Zap } from 'lucide-react';
import { useTelemetry } from '../telemetry/TelemetryContext';
import { useSettings } from '../config/SettingsContext';
import { WARNING_THRESHOLDS, batteryStatus, lambdaStatus, tileStatus } from '../telemetry/warningRules';
import { BoostGauge } from '../components/BoostGauge';
import { SectionCard } from '../components/SectionCard';
import { MetricRow } from '../components/MetricRow';
import { WarningBanner } from '../components/WarningBanner';
import { WarningLog } from '../components/WarningLog';
import { StatusPill } from '../components/StatusPill';

export function EngineScreen() {
  const telemetry = useTelemetry();
  const { settings } = useSettings();

  if (!telemetry) {
    return (
      <div className="flex h-full w-full items-center justify-center text-pc-text-muted">Connecting to telemetry…</div>
    );
  }

  const {
    coolantTempC,
    oilTempC,
    intakeTempC,
    oilPressureBar,
    fuelPressureBar,
    mapKpa,
    boostBar,
    boostTargetBar,
    lambda,
    afr,
    throttlePercent,
    batteryVoltage,
    celActive,
    warningLevel,
    errors,
  } = telemetry;

  const t = WARNING_THRESHOLDS;
  const ecuLinkLabel = settings.telemetrySource === 'mock' ? 'Simulated' : 'Connected';

  return (
    <div className="flex h-full w-full flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-sm font-semibold uppercase tracking-[0.2em] text-pc-text-secondary">Engine Telemetry</h1>
        <BoostGauge boostBar={boostBar} boostTargetBar={boostTargetBar} size={84} showTarget={false} />
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-4 gap-3">
        <SectionCard title="Temperatures" icon={Thermometer}>
          <MetricRow
            label="Coolant"
            value={coolantTempC.toFixed(0)}
            unit="°C"
            status={tileStatus(coolantTempC, t.coolantTempC.warning, t.coolantTempC.critical)}
          />
          <MetricRow
            label="Oil"
            value={oilTempC.toFixed(0)}
            unit="°C"
            status={tileStatus(oilTempC, t.oilTempC.warning, t.oilTempC.critical)}
          />
          <MetricRow
            label="Intake Air"
            value={intakeTempC.toFixed(0)}
            unit="°C"
            status={tileStatus(intakeTempC, t.intakeTempC.warning, t.intakeTempC.critical)}
          />
        </SectionCard>

        <SectionCard title="Pressures" icon={GaugeIcon}>
          <MetricRow
            label="Oil Pressure"
            value={oilPressureBar.toFixed(1)}
            unit="bar"
            status={tileStatus(oilPressureBar, t.oilPressureBarMin.warning, t.oilPressureBarMin.critical, true)}
          />
          <MetricRow
            label="Fuel Pressure"
            value={fuelPressureBar.toFixed(1)}
            unit="bar"
            status={fuelPressureBar <= t.fuelPressureBarMin.warning ? 'warn' : 'ok'}
          />
          <MetricRow label="MAP" value={mapKpa.toFixed(0)} unit="kPa" />
        </SectionCard>

        <SectionCard title="Combustion" icon={Flame}>
          <MetricRow label="Lambda" value={lambda.toFixed(2)} status={lambdaStatus(lambda)} />
          <MetricRow label="AFR" value={afr.toFixed(1)} status={lambdaStatus(lambda)} />
          <MetricRow label="Throttle" value={throttlePercent.toFixed(0)} unit="%" />
        </SectionCard>

        <SectionCard title="Electrical" icon={Zap}>
          <MetricRow label="Battery" value={batteryVoltage.toFixed(1)} unit="V" status={batteryStatus(batteryVoltage)} />
          <MetricRow label="ECU Link" value={ecuLinkLabel} />
        </SectionCard>
      </div>

      <div className="grid h-[130px] flex-shrink-0 grid-cols-2 gap-3">
        <SectionCard title="Active Faults" icon={ShieldAlert}>
          <div className="flex flex-1 flex-col justify-center gap-2 py-1">
            <div>
              <StatusPill label={`CEL ${celActive ? 'On' : 'Off'}`} tone="danger" icon={AlertOctagon} active={celActive} />
            </div>
            <WarningBanner warningLevel={warningLevel} errors={errors} />
          </div>
        </SectionCard>

        <SectionCard title="Warning Log" icon={History}>
          <WarningLog errors={errors} />
        </SectionCard>
      </div>
    </div>
  );
}
