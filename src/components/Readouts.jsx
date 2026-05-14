import { Activity, Crosshair, GitBranch, Sigma, Target, Waves } from "lucide-react";
import { formatPercent } from "../lib/simulation.js";

function StatCell({ label, value, icon: Icon, tone = "terminal" }) {
  const toneClass =
    tone === "amber" ? "amber-text" : tone === "danger" ? "danger-text" : "terminal-text";
  return (
    <div className="readout rounded-md p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-stone-400">
          {label}
        </span>
        {Icon ? <Icon className="h-3.5 w-3.5 text-stone-300/60" strokeWidth={1.7} /> : null}
      </div>
      <div className={`${toneClass} truncate font-mono text-lg`}>{value}</div>
    </div>
  );
}

export function RunReadouts({ run }) {
  if (!run) {
    return (
      <div className="grid grid-cols-2 gap-3">
        {["Histories", "Absorbed", "Escaped", "Uncertainty"].map((label) => (
          <StatCell key={label} label={label} value="--" icon={Activity} />
        ))}
      </div>
    );
  }

  const { stats } = run;
  return (
    <div className="grid grid-cols-2 gap-3">
      <StatCell label="Histories sampled" value={stats.histories.toLocaleString()} icon={Sigma} />
      <StatCell label="Absorbed" value={stats.absorbed.toLocaleString()} icon={Target} tone="danger" />
      <StatCell
        label="Escaped"
        value={stats.escapedParticles.toLocaleString()}
        icon={Crosshair}
      />
      <StatCell
        label="Multiplied"
        value={stats.multiplied.toLocaleString()}
        icon={GitBranch}
        tone="amber"
      />
      <StatCell
        label="Avg path length"
        value={stats.averagePathLength.toFixed(2)}
        icon={Waves}
      />
      <StatCell
        label="Escape estimate"
        value={formatPercent(stats.escapeProbability, 1)}
        icon={Activity}
      />
      <StatCell
        label="Uncertainty band"
        value={`± ${formatPercent(stats.uncertainty, 1)}`}
        icon={Waves}
        tone="amber"
      />
      <StatCell
        label="Avg descendants"
        value={stats.averageDescendants.toFixed(2)}
        icon={GitBranch}
      />
    </div>
  );
}

export function AggregateBars({ run }) {
  if (!run) return null;
  const { stats } = run;
  const bars = [
    { label: "absorbed", value: stats.absorbedRate, color: "bg-red-400" },
    { label: "escaped", value: stats.escapeProbability, color: "bg-cyan-200" },
    { label: "multiplied", value: stats.multipliedRate, color: "bg-emerald-300" },
  ];

  return (
    <div className="space-y-4">
      {bars.map((bar) => (
        <div key={bar.label}>
          <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-stone-400">
            <span>{bar.label}</span>
            <span className="terminal-text">{formatPercent(bar.value, 1)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-stone-950/80">
            <div
              className={`h-full rounded-full ${bar.color}`}
              style={{ width: `${Math.max(2, bar.value * 100)}%` }}
            />
          </div>
        </div>
      ))}
      <div className="readout rounded-md p-3">
        <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-stone-400">
          average descendants
        </div>
        <div className="terminal-text mt-1 font-mono text-2xl">
          {stats.averageDescendants.toFixed(2)}
        </div>
      </div>
    </div>
  );
}
