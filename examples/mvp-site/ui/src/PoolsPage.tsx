import { MiningPoolsPanel } from "@tetherto/mdk-react-devkit/domain";
import type { MiningPoolRow } from "@tetherto/mdk-react-devkit/domain";
import type { Pool } from "./types";

const fmtHs = (hs: number) => {
  if (!hs) return "0";
  const units = ["H/s", "kH/s", "MH/s", "GH/s", "TH/s", "PH/s"];
  let i = 0;
  let v = hs;
  while (v >= 1000 && i < units.length - 1) { v /= 1000; i++; }
  return `${v.toFixed(v >= 100 ? 0 : 2)} ${units[i]}`;
};
const fmtAge = (s: number | null) => {
  if (s == null) return "-";
  if (s < 90) return `${Math.round(s)}s`;
  if (s < 5400) return `${Math.round(s / 60)}m`;
  if (s < 172800) return `${Math.round(s / 3600)}h`;
  return `${Math.round(s / 86400)}d`;
};

function PoolWorkersTable({ pool }: { pool: Pool }) {
  const rows = pool.workers ?? [];
  const online = rows.filter((w) => w.online).length;
  const hasLong = rows.some((w) => w.hashrate1h || w.hashrate24h);
  const hasShare = rows.some((w) => w.lastShareAgeS != null);
  return (
    <section className="site-stack-12" data-testid={`pool-workers-${pool.deviceId}`} style={{ marginTop: 24 }}>
      <h3 style={{ margin: 0 }}>
        {pool.name} <small>({pool.poolType}): {online} of {rows.length} workers online</small>
      </h3>
      {rows.length === 0 ? (
        <small>No worker rows reported.</small>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
          <thead>
            <tr style={{ textAlign: "left", opacity: 0.7 }}>
              <th>Worker</th><th>Status</th><th>Hashrate</th>
              {hasLong && <th>1h</th>}{hasLong && <th>24h</th>}
              {hasShare && <th>Last share</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((w) => (
              <tr key={w.name} style={{ borderTop: "1px solid rgba(128,128,128,.25)" }}>
                <td>{w.name}</td>
                <td>{w.online ? "online" : "offline"}</td>
                <td>{fmtHs(w.hashrate)}</td>
                {hasLong && <td>{fmtHs(w.hashrate1h)}</td>}{hasLong && <td>{fmtHs(w.hashrate24h)}</td>}
                {hasShare && <td>{fmtAge(w.lastShareAgeS)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

// Overview is loaded before this renders — empty rows means no pool stats yet.
export function PoolsPage({ poolRows, pools = [] }: { poolRows: MiningPoolRow[]; pools?: Pool[] }) {
  return (
    <>
      <MiningPoolsPanel
        rows={poolRows}
        isLoading={false}
        emptyMessage="No pool stats yet — the pool worker reports once the configured pool account has activity."
      />
      {pools.map((p) => <PoolWorkersTable key={p.deviceId} pool={p} />)}
    </>
  );
}
