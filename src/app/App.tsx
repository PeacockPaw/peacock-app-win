import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { TelemetryProviderRoot } from '../telemetry/TelemetryContext';
import { LightingProviderRoot } from '../lighting/LightingContext';
import { MediaProviderRoot } from '../media/MediaContext';
import { NetworkProviderRoot } from '../network/NetworkContext';
import { ButtonInputProviderRoot } from '../buttons/ButtonContext';
import { ButtonActionRouter } from '../buttons/ButtonActionRouter';
import { SettingsProvider } from '../config/SettingsContext';
import { ThemeIntensityEffect } from '../config/ThemeIntensityEffect';
import { AppShell } from '../layouts/AppShell';
import { StartupScreen } from '../screens/StartupScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { PerformanceScreen } from '../screens/PerformanceScreen';
import { EngineScreen } from '../screens/EngineScreen';
import { TurboScreen } from '../screens/TurboScreen';
import { TransmissionScreen } from '../screens/TransmissionScreen';
import { LightingScreen } from '../screens/LightingScreen';
import { MediaScreen } from '../screens/MediaScreen';
import { ButtonPanelScreen } from '../screens/ButtonPanelScreen';
import { DiagnosticsScreen } from '../screens/DiagnosticsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';

function App() {
  return (
    <SettingsProvider>
      <ThemeIntensityEffect />
      <TelemetryProviderRoot>
        <LightingProviderRoot>
          <MediaProviderRoot>
            <NetworkProviderRoot>
              <ButtonInputProviderRoot>
                <HashRouter>
                  <ButtonActionRouter />
                  <Routes>
                    <Route path="/" element={<StartupScreen />} />
                    <Route element={<AppShell />}>
                      <Route path="/home" element={<HomeScreen />} />
                      <Route path="/performance" element={<PerformanceScreen />} />
                      <Route path="/engine" element={<EngineScreen />} />
                      <Route path="/turbo" element={<TurboScreen />} />
                      <Route path="/transmission" element={<TransmissionScreen />} />
                      <Route path="/lighting" element={<LightingScreen />} />
                      <Route path="/media" element={<MediaScreen />} />
                      <Route path="/buttons" element={<ButtonPanelScreen />} />
                      <Route path="/diagnostics" element={<DiagnosticsScreen />} />
                      <Route path="/settings" element={<SettingsScreen />} />
                    </Route>
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </HashRouter>
              </ButtonInputProviderRoot>
            </NetworkProviderRoot>
          </MediaProviderRoot>
        </LightingProviderRoot>
      </TelemetryProviderRoot>
    </SettingsProvider>
  );
}

export default App;
