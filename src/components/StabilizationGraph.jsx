import { HIDDEN_BENCHMARK, formatPercent } from "../lib/simulation.js";

function pathFor(points, width, height, yMin, yMax, key = "estimate") {
  if (!points?.length) return "";
  return points
    .map((point, index) => {
      const x = (index / Math.max(1, points.length - 1)) * width;
      const y = height - ((point[key] - yMin) / (yMax - yMin)) * height;
      return `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");
}

function bandFor(points, width, height, yMin, yMax) {
  if (!points?.length) return "";
  const top = points.map((point, index) => {
    const x = (index / Math.max(1, points.length - 1)) * width;
    const y = height - ((point.high - yMin) / (yMax - yMin)) * height;
    return `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
  });
  const bottom = [...points].reverse().map((point, reverseIndex) => {
    const index = points.length - 1 - reverseIndex;
    const x = (index / Math.max(1, points.length - 1)) * width;
    const y = height - ((point.low - yMin) / (yMax - yMin)) * height;
    return `L ${x.toFixed(2)} ${y.toFixed(2)}`;
  });
  return `${top.join(" ")} ${bottom.join(" ")} Z`;
}

export default function StabilizationGraph({ run, compact = false }) {
  const trace = run?.trace || [];
  const width = 760;
  const height = compact ? 190 : 320;
  const yMin = 0;
  const yMax = 1;
  const benchmarkY = height - ((HIDDEN_BENCHMARK - yMin) / (yMax - yMin)) * height;
  const sampleLabels = [
    { n: 10, label: "noisy guess" },
    { n: 100, label: "rough pattern" },
    { n: 1000, label: "stable estimate" },
    { n: 10000, label: "narrower band" },
  ];
  const maxN = Math.max(run?.stats?.target || 10000, 10000);

  return (
    <div className="readout scanlines relative flex min-h-0 flex-col overflow-hidden rounded-lg p-4">
      <div className="mb-3 flex shrink-0 items-center justify-between">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-stone-400">
            sample mean convergence
          </div>
          <div className="mt-1 text-sm text-stone-200">
            x = histories sampled, y = estimated escape probability
          </div>
        </div>
        <div className="text-right">
          <div className="terminal-text font-mono text-2xl">
            {run ? formatPercent(run.stats.escapeProbability, 1) : "--"}
          </div>
          <div className="amber-text font-mono text-xs">
            {run ? `± ${formatPercent(run.stats.uncertainty, 1)}` : "no samples"}
          </div>
        </div>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="min-h-0 flex-1">
        <defs>
          <linearGradient id="estimate-glow" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="#f4bf5e" />
            <stop offset="48%" stopColor="#62eaff" />
            <stop offset="100%" stopColor="#effcff" />
          </linearGradient>
          <filter id="soft-glow">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {Array.from({ length: 6 }).map((_, index) => {
          const y = (index / 5) * height;
          const value = 1 - index / 5;
          return (
            <g key={index}>
              <line x1="42" x2={width - 12} y1={y} y2={y} stroke="rgba(255,255,255,0.08)" />
              <text x="0" y={y + 4} fill="rgba(220,235,230,0.54)" fontSize="12">
                {formatPercent(value, 0)}
              </text>
            </g>
          );
        })}
        <line x1="42" x2="42" y1="0" y2={height - 24} stroke="rgba(255,255,255,0.16)" />
        <line x1="42" x2={width - 12} y1={height - 24} y2={height - 24} stroke="rgba(255,255,255,0.16)" />
        <line
          x1="42"
          x2={width - 12}
          y1={benchmarkY}
          y2={benchmarkY}
          stroke="rgba(255,105,105,0.7)"
          strokeDasharray="8 8"
          strokeWidth="2"
        />
        <text x={width - 190} y={benchmarkY - 8} fill="rgba(255,145,145,0.9)" fontSize="12">
          hidden observed benchmark: {formatPercent(HIDDEN_BENCHMARK, 0)}
        </text>
        <g transform="translate(42 0)">
          <path d={bandFor(trace, width - 54, height - 24, yMin, yMax)} fill="rgba(98,234,255,0.14)" />
          <path
            d={pathFor(trace, width - 54, height - 24, yMin, yMax)}
            fill="none"
            stroke="url(#estimate-glow)"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="3"
            filter="url(#soft-glow)"
          />
          {sampleLabels.map(({ n, label }) => {
            const x = (Math.log10(n) / Math.log10(maxN)) * (width - 54);
            return (
              <g key={n} transform={`translate(${x} ${height - 22})`}>
                <line y1="-8" y2="0" stroke="rgba(255,255,255,0.25)" />
                <text y="17" textAnchor="middle" fill="rgba(220,235,230,0.58)" fontSize="11">
                  n={n >= 1000 ? `${n / 1000}k` : n}
                </text>
                {!compact ? (
                  <text y="31" textAnchor="middle" fill="rgba(244,191,94,0.76)" fontSize="10">
                    {label}
                  </text>
                ) : null}
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
