import { useState } from "react";
import { Typography } from "@tetherto/mdk-react-devkit/primitives";

import { POWERMETER_CHART_COLORS, SENSOR_CHART_COLORS } from "./constants";
import { PowermeterChart } from "./PowermeterChart";
import { SensorChart } from "./SensorChart";
import type { Powermeter, Sensor, Thermostat } from "./types";

export function MonitoringPage({
  base,
  powermeters,
  sensors,
  thermostats = [],
  canControl = false,
  onThermostat,
}: {
  base: string;
  powermeters: Powermeter[];
  sensors: Sensor[];
  thermostats?: Thermostat[];
  canControl?: boolean;
  onThermostat?: (deviceId: string, command: string, params: Record<string, unknown>) => Promise<string>;
}) {
  const [unit, setUnit] = useState<"C" | "F">(() => (localStorage.getItem("site-temp-unit") === "F" ? "F" : "C"));
  const pickUnit = (u: "C" | "F") => {
    localStorage.setItem("site-temp-unit", u);
    setUnit(u);
  };
  return (
    <div className="site-stack-24">
      {powermeters.length > 0 && (
        <section className="site-stack-12">
          <Typography variant="heading3">Power meters</Typography>
          <div
            data-testid="powermeter-charts"
            className="site-grid-280"
          >
            {powermeters.map((meter, i) => (
              <PowermeterChart
                key={meter.deviceId}
                base={base}
                meter={meter}
                color={POWERMETER_CHART_COLORS[i % POWERMETER_CHART_COLORS.length]}
              />
            ))}
          </div>
        </section>
      )}

      {sensors.length > 0 && (
        <section className="site-stack-12">
          <Typography variant="heading3">Temperature sensors</Typography>
          <div
            data-testid="sensor-charts"
            className="site-grid-280"
          >
            {sensors.map((sensor, i) => (
              <SensorChart
                key={sensor.deviceId}
                base={base}
                sensor={sensor}
                color={SENSOR_CHART_COLORS[i % SENSOR_CHART_COLORS.length]}
              />
            ))}
          </div>
        </section>
      )}

      {thermostats.length > 0 && (
        <section className="site-stack-12">
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <Typography variant="heading3">Climate</Typography>
            <select aria-label="Temperature unit" value={unit} onChange={(e) => pickUnit(e.target.value as "C" | "F")}>
              <option value="C">°C</option>
              <option value="F">°F</option>
            </select>
          </div>
          <div data-testid="thermostat-cards" className="site-grid-280">
            {thermostats.map((t) => (
              <ThermostatCard key={t.deviceId} t={t} unit={unit} canControl={canControl} onThermostat={onThermostat} />
            ))}
          </div>
        </section>
      )}

      {powermeters.length === 0 && sensors.length === 0 && thermostats.length === 0 && (
        <Typography variant="caption">No power meters or sensors available.</Typography>
      )}
    </div>
  );
}

const toUnit = (c: number | undefined, unit: "C" | "F") =>
  c === undefined ? "–" : unit === "F" ? `${Math.round((c * 9) / 5 + 32)} °F` : `${c.toFixed(1)} °C`;
const toC = (v: number, unit: "C" | "F") => (unit === "F" ? ((v - 32) * 5) / 9 : v);
const fromC = (c: number | undefined, unit: "C" | "F") =>
  c === undefined ? "" : String(unit === "F" ? Math.round((c * 9) / 5 + 32) : Math.round(c * 2) / 2);

function ThermostatCard({
  t,
  unit,
  canControl,
  onThermostat,
}: {
  t: Thermostat;
  unit: "C" | "F";
  canControl: boolean;
  onThermostat?: (deviceId: string, command: string, params: Record<string, unknown>) => Promise<string>;
}) {
  const [heat, setHeat] = useState<string | null>(null);
  const [cool, setCool] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const send = async (command: string, params: Record<string, unknown>) => {
    if (!onThermostat) return;
    setMsg("Sending…");
    const err = await onThermostat(t.deviceId, command, params);
    setMsg(err ? `Failed: ${err}` : "Applied");
    if (!err) {
      setHeat(null);
      setCool(null);
    }
  };
  const applySetpoints = () => {
    const h = Number(heat ?? fromC(t.heatC, unit));
    const c = Number(cool ?? fromC(t.coolC, unit));
    if (!Number.isFinite(h) || !Number.isFinite(c)) return setMsg("Enter numeric setpoints");
    send("setSetpoints", { heat: Math.round(toC(h, unit) * 10) / 10, cool: Math.round(toC(c, unit) * 10) / 10 });
  };
  return (
    <div className="site-stack-12" style={{ border: "1px solid #333", borderRadius: 8, padding: 16 }}>
      <Typography variant="heading3">{t.label ?? t.deviceId}</Typography>
      {t.status !== "online" ? (
        <Typography variant="caption">Offline</Typography>
      ) : (
        <>
          <Typography variant="heading3">
            {toUnit(t.tempC, unit)} · {t.humidity}% RH
          </Typography>
          <Typography variant="caption">
            {t.state} · mode {t.mode} · fan {t.fan}
            {t.away ? " · away" : ""}
          </Typography>
          <Typography variant="caption">
            Heat {toUnit(t.heatC, unit)} · Cool {toUnit(t.coolC, unit)}
          </Typography>
          {t.alerts.length > 0 && <Typography variant="caption">⚠ {t.alerts.join(", ")}</Typography>}
          {canControl && (
            <div className="site-stack-12" data-testid={`thermostat-controls-${t.deviceId}`}>
              <label>
                Mode{" "}
                <select value={t.mode} onChange={(e) => send("setMode", { mode: e.target.value })}>
                  {["off", "heat", "cool", "auto"].map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </label>
              <label>
                Fan{" "}
                <select value={t.fan} onChange={(e) => send("setFan", { fan: e.target.value })}>
                  {["auto", "on"].map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </label>
              <label>
                <input type="checkbox" checked={!!t.away} onChange={(e) => send("setAway", { away: e.target.checked })} /> Away
              </label>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                Heat <input style={{ width: 64 }} value={heat ?? fromC(t.heatC, unit)} onChange={(e) => setHeat(e.target.value)} />
                Cool <input style={{ width: 64 }} value={cool ?? fromC(t.coolC, unit)} onChange={(e) => setCool(e.target.value)} />
                °{unit}
                <button onClick={applySetpoints}>Set</button>
              </div>
              {msg && <Typography variant="caption">{msg}</Typography>}
            </div>
          )}
        </>
      )}
    </div>
  );
}
