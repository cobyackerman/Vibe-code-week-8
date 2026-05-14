import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Dice5,
  FlaskConical,
  Gauge,
  GitBranch,
  Lock,
  PauseCircle,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Snowflake,
  Target,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import ParticleCanvas from "./components/ParticleCanvas.jsx";
import StabilizationGraph from "./components/StabilizationGraph.jsx";
import {
  DEFAULT_PARAMS,
  EVENT_META,
  HIDDEN_BENCHMARK,
  TRIAL_OPTIONS,
  VISUAL_HISTORY_LIMIT,
  VISUAL_SEGMENT_LIMIT,
  clamp,
  comparisonParams,
  createRng,
  createSingleHistoryState,
  emptyAggregate,
  formatPercent,
  getEventThresholds,
  judgeModel,
  mergeHistory,
  normalizeParams,
  runParticleMachine,
  simulateHistory,
  snapshotRun,
  stepSingleHistory,
} from "./lib/simulation.js";

const SCENES = [
  "Sealed",
  "Machine",
  "One History",
  "Many Histories",
  "Knowledge",
  "Calibrate",
  "Compare",
  "Reflect",
];

const sceneMotion = {
  initial: { opacity: 0, y: 18, filter: "blur(8px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: { opacity: 0, y: -18, filter: "blur(8px)" },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
};

function Scene({ sceneKey, className = "", children }) {
  return (
    <motion.div key={sceneKey} {...sceneMotion} className={`absolute inset-0 ${className}`}>
      {children}
    </motion.div>
  );
}

function Frame({ scene, setScene, running, onCancel, onReset, children }) {
  return (
    <main className="machine-shell relative h-screen w-screen overflow-hidden p-5 font-mono text-stone-100">
      <div className="pointer-events-none absolute inset-0 opacity-[0.08]">
        <div className="absolute left-0 top-1/2 h-px w-full bg-cyan-100" />
        <div className="absolute left-1/2 top-0 h-full w-px bg-cyan-100" />
      </div>
      <div className="relative z-10 flex h-full flex-col gap-4">
        <header className="metal-panel bolts flex h-[74px] shrink-0 items-center justify-between rounded-lg px-4">
          <div className="flex items-center gap-4">
            <div className="grid h-11 w-11 place-items-center rounded-full border border-cyan-100/20 bg-black/40 shadow-glow">
              <Snowflake className="h-5 w-5 text-cyan-100" strokeWidth={1.6} />
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.34em] text-stone-400">
                sealed computation reactor
              </div>
              <h1 className="terminal-text text-lg font-semibold tracking-[0.06em]">
                The Unseen Particle Machine
              </h1>
            </div>
          </div>
          <nav className="hidden min-w-[640px] max-w-[800px] flex-1 items-center px-8 xl:flex">
            {SCENES.map((label, index) => (
              <button
                key={label}
                type="button"
                disabled={running}
                onClick={() => setScene(index)}
                className="group flex min-w-0 flex-1 items-center"
              >
                <span
                  className={`h-2.5 w-2.5 rounded-full border ${
                    index === scene
                      ? "border-cyan-100 bg-cyan-100 shadow-glow"
                      : index < scene
                        ? "border-amber-200 bg-amber-200/80"
                        : "border-stone-500 bg-black"
                  }`}
                />
                <span
                  className={`ml-2 truncate text-[9px] uppercase tracking-[0.16em] ${
                    index === scene ? "text-cyan-100" : "text-stone-400"
                  }`}
                >
                  {label}
                </span>
                {index < SCENES.length - 1 ? <span className="mx-2 h-px flex-1 bg-stone-100/12" /> : null}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            {running ? (
              <button
                type="button"
                onClick={onCancel}
                className="control-button rounded-md p-3"
                title="Cancel running simulation"
              >
                <PauseCircle className="h-4 w-4 text-amber-100" />
              </button>
            ) : null}
            <button type="button" onClick={onReset} className="control-button rounded-md p-3" title="Reset Machine">
              <RotateCcw className="h-4 w-4 text-stone-200" />
            </button>
          </div>
        </header>
        <section className="relative min-h-0 flex-1 overflow-hidden rounded-lg border border-stone-100/10">
          <AnimatePresence mode="wait">{children}</AnimatePresence>
        </section>
      </div>
    </main>
  );
}

function ProbabilityGate({ params, draw, compact = false }) {
  const thresholds = getEventThresholds(params);
  const marker = draw ? clamp(draw.u, 0, 0.999) : null;

  return (
    <div className="readout scanlines relative overflow-hidden rounded-lg p-4">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-stone-400">
            probability gate
          </div>
          <div className="terminal-text mt-1 text-lg">random number {"->"} event</div>
        </div>
        <Dice5 className="h-5 w-5 text-cyan-100" strokeWidth={1.6} />
      </div>
      <div className="relative h-16 rounded-md border border-stone-100/14 bg-black/40 p-2">
        <div className="relative h-full overflow-hidden rounded bg-stone-950">
          {thresholds.ranges.map((range) => (
            <div
              key={range.event}
              className="absolute top-0 h-full"
              style={{
                left: `${range.start * 100}%`,
                width: `${Math.max(0.8, (range.end - range.start) * 100)}%`,
                background: EVENT_META[range.event].color,
                opacity: range.event === "continue" ? 0.32 : 0.72,
              }}
              title={`${EVENT_META[range.event].label}: ${formatPercent(range.end - range.start, 1)}`}
            />
          ))}
          {marker !== null ? (
            <motion.div
              initial={{ scaleY: 0.2, opacity: 0 }}
              animate={{ scaleY: 1, opacity: 1, left: `${marker * 100}%` }}
              className="absolute bottom-0 top-0 w-[3px] origin-bottom bg-white shadow-[0_0_18px_rgba(255,255,255,0.9)]"
            />
          ) : null}
        </div>
        <div className="absolute inset-x-2 bottom-[-18px] flex justify-between text-[9px] text-stone-500">
          <span>0</span>
          <span>1</span>
        </div>
      </div>
      <div className={`mt-6 grid ${compact ? "grid-cols-2" : "grid-cols-4"} gap-2`}>
        {thresholds.ranges.map((range) => (
          <div key={range.event} className="rounded border border-stone-100/10 bg-black/24 px-2 py-2">
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ background: EVENT_META[range.event].color }}
              />
              <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-stone-400">
                {EVENT_META[range.event].short}
              </span>
            </div>
            <div className="terminal-text mt-1 font-mono text-sm">
              {formatPercent(range.end - range.start, 1)}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 rounded border border-stone-100/10 bg-black/24 px-3 py-2 text-[10px] uppercase tracking-[0.18em] text-stone-400">
        Escape is checked after movement when a particle crosses the sealed boundary.
      </div>
    </div>
  );
}

function RandomStream({ draws = [] }) {
  const list = draws.slice(-8).reverse();
  return (
    <div className="metal-panel bolts rounded-lg p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-stone-400">
          random-number stream
        </div>
        <Dice5 className="h-4 w-4 text-cyan-100" />
      </div>
      <div className="space-y-2">
        {list.length === 0 ? (
          <div className="rounded border border-stone-100/10 bg-black/24 px-3 py-3 text-xs uppercase tracking-[0.18em] text-stone-500">
            waiting for draw
          </div>
        ) : (
          list.map((draw, index) => (
            <motion.div
              key={`${draw.u}-${index}`}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center justify-between rounded border border-stone-100/10 bg-black/26 px-3 py-2"
            >
              <span className="terminal-text font-mono text-sm">{draw.u.toFixed(3)}</span>
              <ArrowRight className="h-3.5 w-3.5 text-stone-500" />
              <span
                className="font-mono text-[10px] uppercase tracking-[0.18em]"
                style={{ color: EVENT_META[draw.event]?.color || EVENT_META.continue.color }}
              >
                {EVENT_META[draw.event]?.short || draw.event}
              </span>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}

function ControlDial({ label, value, min, max, step, onChange, tone = "cyan" }) {
  const ratio = (value - min) / (max - min);
  const angle = -132 + ratio * 264;
  const color = tone === "danger" ? "#ff6a64" : tone === "amber" ? "#f0ba5e" : "#8ff8ff";
  return (
    <div className="metal-panel bolts rounded-lg p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-stone-400">{label}</span>
        <span className="terminal-text font-mono text-sm">{value.toFixed(2)}</span>
      </div>
      <div className="flex items-center gap-4">
        <div className="relative grid h-20 w-20 shrink-0 place-items-center rounded-full border border-stone-100/15 bg-black/42">
          {Array.from({ length: 11 }).map((_, index) => (
            <span
              key={index}
              className="absolute left-1/2 top-1/2 h-[1px] w-2 origin-left bg-stone-100/24"
              style={{ transform: `rotate(${-132 + index * 26.4}deg) translateX(31px)` }}
            />
          ))}
          <div
            className="absolute left-1/2 top-1/2 h-[3px] w-[29px] origin-left rounded-full"
            style={{ transform: `rotate(${angle}deg)`, background: color, boxShadow: `0 0 16px ${color}` }}
          />
          <div className="h-4 w-4 rounded-full border border-stone-100/20 bg-stone-950" />
        </div>
        <input
          className="range-reset"
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
          title={label}
        />
      </div>
    </div>
  );
}

function MachineTuning({ params, setParams, disabled = false }) {
  const update = (key, value) => setParams({ ...params, [key]: value });
  return (
    <div className={disabled ? "pointer-events-none opacity-60" : ""}>
      <div className="grid grid-cols-2 gap-3">
        <ControlDial
          label="absorption"
          value={params.absorption}
          min={0}
          max={0.6}
          step={0.01}
          tone="danger"
          onChange={(value) => update("absorption", value)}
        />
        <ControlDial
          label="scattering"
          value={params.scattering}
          min={0}
          max={0.8}
          step={0.01}
          tone="amber"
          onChange={(value) => update("scattering", value)}
        />
        <ControlDial
          label="multiplication"
          value={params.multiplication}
          min={0}
          max={0.4}
          step={0.01}
          tone="danger"
          onChange={(value) => update("multiplication", value)}
        />
        <ControlDial
          label="medium density"
          value={params.density}
          min={0.5}
          max={2}
          step={0.01}
          onChange={(value) => update("density", value)}
        />
      </div>
      <div className="metal-panel bolts mt-3 rounded-lg p-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-stone-400">
            randomness seed
          </span>
          <span className="amber-text text-[10px] uppercase tracking-[0.18em]">reproducible</span>
        </div>
        <input
          type="number"
          value={params.seed}
          onChange={(event) => update("seed", Math.trunc(Number(event.target.value) || 0))}
          className="readout w-full rounded-md px-3 py-3 font-mono text-lg text-cyan-100 outline-none"
        />
      </div>
      {params.multiplication > 0.23 ? (
        <div className="danger-text mt-3 rounded border border-red-400/30 bg-red-950/30 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.2em]">
          chain instability risk
        </div>
      ) : null}
    </div>
  );
}

function TrialButtons({ onRun, running, activeTarget }) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {TRIAL_OPTIONS.map((count) => (
        <button
          key={count}
          type="button"
          disabled={running}
          onClick={() => onRun(count)}
          className={`control-button rounded-md px-3 py-3 text-left ${
            activeTarget === count ? "border-cyan-100/60 shadow-glow" : ""
          }`}
        >
          <span className="block font-mono text-[9px] uppercase tracking-[0.2em] text-stone-500">
            run
          </span>
          <span className="terminal-text block font-mono text-xl">{count.toLocaleString()}</span>
        </button>
      ))}
    </div>
  );
}

function StatGrid({ run }) {
  const stats = run?.stats;
  const cells = [
    ["histories", stats?.histories.toLocaleString() || "0", "cyan"],
    ["escaped histories", stats?.escapedHistories.toLocaleString() || "0", "cyan"],
    ["absorbed histories", stats?.absorbedHistories.toLocaleString() || "0", "danger"],
    ["with multiplication", stats?.historiesWithMultiplication.toLocaleString() || "0", "amber"],
    ["sample mean", stats ? formatPercent(stats.escapeProbability, 1) : "--", "cyan"],
    ["uncertainty", stats ? `± ${formatPercent(stats.uncertainty, 1)}` : "--", "amber"],
    ["avg descendants", stats ? stats.averageDescendants.toFixed(2) : "--", "cyan"],
    ["avg path length", stats ? stats.averagePathLength.toFixed(2) : "--", "cyan"],
  ];
  return (
    <div className="grid grid-cols-2 gap-3">
      {cells.map(([label, value, tone]) => (
        <div key={label} className="readout rounded-md p-3">
          <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-stone-400">{label}</div>
          <div
            className={`mt-1 truncate font-mono text-lg ${
              tone === "danger" ? "danger-text" : tone === "amber" ? "amber-text" : "terminal-text"
            }`}
          >
            {value}
          </div>
        </div>
      ))}
    </div>
  );
}

function CompactStats({ run }) {
  const stats = run?.stats;
  const cells = [
    ["histories", stats?.histories.toLocaleString() || "0"],
    ["sample mean", stats ? formatPercent(stats.escapeProbability, 1) : "--"],
    ["uncertainty", stats ? `± ${formatPercent(stats.uncertainty, 1)}` : "--"],
    ["escaped", stats?.escapedHistories.toLocaleString() || "0"],
  ];
  return (
    <div className="grid grid-cols-2 gap-3">
      {cells.map(([label, value]) => (
        <div key={label} className="readout rounded-md p-3">
          <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-stone-400">{label}</div>
          <div className="terminal-text mt-1 truncate font-mono text-lg">{value}</div>
        </div>
      ))}
    </div>
  );
}

function PunchProgress({ sampled = 0, target = 0 }) {
  const ratio = target ? sampled / target : 0;
  const filled = Math.round(ratio * 48);
  return (
    <div className="metal-panel rounded-lg p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-stone-400">
          punch cards sampled
        </div>
        <div className="terminal-text text-sm">
          {sampled.toLocaleString()} / {target.toLocaleString()}
        </div>
      </div>
      <div className="grid grid-cols-8 gap-2">
        {Array.from({ length: 48 }).map((_, index) => (
          <span
            key={index}
            className={`h-4 rounded-sm border ${
              index < filled
                ? "border-amber-100/40 bg-amber-200/20 shadow-amber"
                : "border-stone-100/10 bg-black/36"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

function OpeningScene({ onBegin }) {
  return (
    <Scene sceneKey="sealed">
      <div className="absolute inset-0">
        <ParticleCanvas mode="idle" className="rounded-none border-0" seed={1947} />
      </div>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,transparent_0%,rgba(2,3,4,0.2)_48%,rgba(2,3,4,0.9)_100%)]" />
      <div className="absolute left-1/2 top-1/2 h-[58vh] w-[64vw] -translate-x-1/2 -translate-y-1/2 animate-hum rounded-[34px] border border-cyan-100/20 shadow-glow" />
      <div className="absolute left-10 top-10 readout rounded-md px-4 py-3">
        <div className="terminal-text animate-flicker text-[10px] uppercase tracking-[0.28em]">
          chamber lock sealed
        </div>
      </div>
      <div className="absolute bottom-10 left-10 max-w-xl">
        <div className="mb-5 flex items-center gap-3">
          <Lock className="h-5 w-5 text-amber-100" strokeWidth={1.7} />
          <span className="amber-text font-mono text-[10px] uppercase tracking-[0.28em]">
            phenomenon inaccessible
          </span>
        </div>
        <div className="space-y-3 text-2xl font-light leading-tight text-stone-100">
          <p>The physical system is sealed.</p>
          <p>You cannot solve every interaction directly.</p>
          <p className="terminal-text">So you build a digital double and sample possible histories.</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onBegin}
        className="scene-button absolute bottom-12 right-12 rounded-lg px-7 py-4 text-lg font-semibold"
      >
        Build the Monte Carlo Machine
      </button>
    </Scene>
  );
}

function MachineScene({ params, setParams, recentDraws, onStep, onRun, running }) {
  return (
    <Scene sceneKey="machine" className="p-5">
      <div className="grid h-full grid-cols-[1.08fr_0.92fr] gap-5">
        <div className="flex min-h-0 flex-col gap-4">
          <ProbabilityGate params={params} draw={recentDraws.at(-1)} />
          <div className="grid min-h-0 flex-1 grid-cols-[1fr_0.68fr] gap-4">
            <div className="relative min-h-0 overflow-hidden rounded-[28px]">
              <ParticleCanvas mode="idle" seed={params.seed} />
              <div className="absolute left-5 top-5 readout rounded-md px-4 py-3">
                <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-stone-400">
                  monte carlo machine
                </div>
                <div className="terminal-text mt-1 text-lg">Draw u, choose event, repeat.</div>
              </div>
            </div>
            <RandomStream draws={recentDraws} />
          </div>
        </div>
        <div className="flex min-h-0 flex-col gap-4">
          <MachineTuning params={params} setParams={setParams} disabled={running} />
          <div className="metal-panel bolts rounded-lg p-4">
            <div className="mb-3 font-mono text-[10px] uppercase tracking-[0.24em] text-stone-400">
              choose sampling mode
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" disabled={running} onClick={onStep} className="scene-button rounded-lg px-4 py-4 text-left">
                <span className="block font-mono text-[10px] uppercase tracking-[0.24em] text-cyan-100/70">
                  learn the mechanism
                </span>
                <span className="mt-1 block text-xl font-semibold">Step One History</span>
              </button>
              <button type="button" disabled={running} onClick={() => onRun(1000)} className="scene-button rounded-lg px-4 py-4 text-left">
                <span className="block font-mono text-[10px] uppercase tracking-[0.24em] text-cyan-100/70">
                  estimate distribution
                </span>
                <span className="mt-1 block text-xl font-semibold">Run Many Histories</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </Scene>
  );
}

function SingleHistoryScene({ params, single, onStep, onResetSingle, onRunMany }) {
  const lastDraw = single.draws.at(-1);
  const visualRun = { params, visualSegments: single.segments, stats: { histories: 1 } };
  return (
    <Scene sceneKey="single" className="p-5">
      <div className="grid h-full grid-cols-[0.82fr_1.05fr_0.72fr] gap-5">
        <div className="flex min-h-0 flex-col gap-4">
          <ProbabilityGate params={params} draw={lastDraw} compact />
          <div className="metal-panel bolts rounded-lg p-4">
            <div className="mb-3 font-mono text-[10px] uppercase tracking-[0.24em] text-stone-400">
              step control
            </div>
            <button
              type="button"
              onClick={single.done ? onResetSingle : onStep}
              className="scene-button w-full rounded-lg px-5 py-4 text-left"
            >
              <span className="block font-mono text-[10px] uppercase tracking-[0.24em] text-cyan-100/70">
                draw next random number
              </span>
              <span className="mt-1 flex items-center gap-2 text-xl font-semibold">
                {single.done ? "Restart History" : "Draw Next Random Number"} <Dice5 className="h-4 w-4" />
              </span>
            </button>
            <button type="button" onClick={() => onRunMany(1000)} className="control-button mt-3 w-full rounded-lg px-5 py-3 text-left">
              <span className="terminal-text">Run many histories after this</span>
            </button>
          </div>
        </div>
        <div className="relative min-h-0 overflow-hidden rounded-[28px]">
          <ParticleCanvas run={visualRun} mode="static" />
          <div className="absolute left-5 top-5 readout rounded-md px-4 py-3">
            <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-stone-400">
              single history mode
            </div>
            <div className="terminal-text mt-1 text-lg">
              {lastDraw ? `${lastDraw.u.toFixed(3)} -> ${EVENT_META[lastDraw.finalEvent].short}` : "waiting for first draw"}
            </div>
          </div>
        </div>
        <div className="metal-panel bolts min-h-0 overflow-hidden rounded-lg p-4">
          <div className="mb-3 font-mono text-[10px] uppercase tracking-[0.24em] text-stone-400">
            path genealogy
          </div>
          <div className="space-y-2 overflow-hidden">
            {single.logs.slice(-14).map((entry, index) => (
              <motion.div
                key={`${entry}-${index}`}
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                className="rounded border border-stone-100/10 bg-black/24 px-3 py-2 font-mono text-xs uppercase tracking-[0.14em] text-stone-200"
              >
                {entry}
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </Scene>
  );
}

function ManyHistoriesScene({ params, run, running, onRun, onNext }) {
  const stats = run?.stats;
  return (
    <Scene sceneKey="many" className="p-5">
      <div className="scene-grid">
        <aside className="flex min-h-0 flex-col gap-4">
          <div className="metal-panel bolts rounded-lg p-4">
            <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-stone-400">
              many histories mode
            </div>
            <div className="terminal-text mt-2 text-xl">One path is random. Many paths become knowledge.</div>
          </div>
          <TrialButtons onRun={onRun} running={running} activeTarget={stats?.target || params.particles} />
          <PunchProgress sampled={stats?.histories || 0} target={stats?.target || params.particles} />
          <CompactStats run={run} />
        </aside>
        <div className="relative min-h-0 overflow-hidden rounded-[28px]">
          <ParticleCanvas run={run} mode={running ? "run" : "static"} />
          <div className="pointer-events-none absolute left-6 top-6 rounded border border-cyan-100/20 bg-black/50 px-4 py-3 backdrop-blur">
            <div className="terminal-text animate-flicker font-mono text-[10px] uppercase tracking-[0.26em]">
              visual sample capped at {VISUAL_HISTORY_LIMIT} histories / {VISUAL_SEGMENT_LIMIT} trails
            </div>
          </div>
        </div>
        <aside className="flex min-h-0 flex-col gap-4">
          <RandomStream draws={run?.recentDraws || []} />
          <div className="metal-panel bolts min-h-0 flex-1 rounded-lg p-4">
            <div className="mb-3 font-mono text-[10px] uppercase tracking-[0.24em] text-stone-400">
              selected history log
            </div>
            <div className="space-y-2 overflow-hidden">
              {(run?.selectedHistory?.logs || ["run histories to select a path"]).slice(-12).map((entry, index) => (
                <div
                  key={`${entry}-${index}`}
                  className="rounded border border-stone-100/10 bg-black/24 px-3 py-2 font-mono text-xs uppercase tracking-[0.14em] text-stone-200"
                >
                  {entry}
                </div>
              ))}
            </div>
          </div>
          <button type="button" disabled={running || !run} onClick={onNext} className="scene-button rounded-lg px-5 py-4 text-left">
            <span className="block font-mono text-[10px] uppercase tracking-[0.26em] text-cyan-100/70">
              sample mean over N
            </span>
            <span className="mt-1 flex items-center gap-2 text-xl font-semibold">
              Noise Becomes Knowledge <ArrowRight className="h-4 w-4" />
            </span>
          </button>
        </aside>
      </div>
    </Scene>
  );
}

function KnowledgeScene({ run, onNext, onRunBig, running }) {
  return (
    <Scene sceneKey="knowledge" className="p-5">
      <div className="grid h-full grid-cols-[1.28fr_0.72fr] gap-5">
        <div className="flex min-h-0 flex-col gap-4">
          <StabilizationGraph run={run} />
          <div className="readout rounded-lg p-5 text-center">
            <div className="terminal-text text-2xl font-semibold">
              Uncertainty does not disappear. It becomes measurable.
            </div>
          </div>
        </div>
        <aside className="flex min-h-0 flex-col gap-4">
          <div className="metal-panel bolts rounded-lg p-5">
            <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-stone-400">
              convergence checkpoints
            </div>
            {[
              ["n = 10", "noisy guess"],
              ["n = 100", "rough pattern"],
              ["n = 1,000", "stable estimate"],
              ["n = 10,000", "narrower uncertainty"],
            ].map(([n, label]) => (
              <div key={n} className="mt-4 flex items-center justify-between rounded border border-stone-100/10 bg-black/24 px-3 py-3">
                <span className="amber-text font-mono text-sm">{n}</span>
                <span className="text-xs uppercase tracking-[0.18em] text-stone-300">{label}</span>
              </div>
            ))}
          </div>
          <button type="button" disabled={running} onClick={() => onRunBig(10000)} className="control-button rounded-lg px-5 py-4 text-left">
            <span className="block font-mono text-[10px] uppercase tracking-[0.24em] text-stone-400">
              boost trials
            </span>
            <span className="terminal-text mt-1 block text-xl">Increase N to narrow the band</span>
          </button>
          <PunchProgress
            sampled={run?.stats.histories || 0}
            target={run?.stats.target || run?.target || 0}
          />
          <StatGrid run={run} />
          <button type="button" disabled={running || !run} onClick={onNext} className="scene-button mt-auto rounded-lg px-5 py-4 text-left">
            <span className="block font-mono text-[10px] uppercase tracking-[0.24em] text-cyan-100/70">
              model judgment
            </span>
            <span className="mt-1 flex items-center gap-2 text-xl font-semibold">
              Calibration Challenge <ArrowRight className="h-4 w-4" />
            </span>
          </button>
        </aside>
      </div>
    </Scene>
  );
}

function CalibrationScene({ params, setParams, run, running, onRun, onNext }) {
  const judgment = judgeModel(run);
  const toneClass =
    judgment.tone === "danger"
      ? "danger-text"
      : judgment.tone === "amber"
        ? "amber-text"
        : "terminal-text";
  return (
    <Scene sceneKey="calibrate" className="p-5">
      <div className="grid h-full grid-cols-[0.9fr_1.1fr] gap-5">
        <div className="flex min-h-0 flex-col gap-4">
          <div className="metal-panel bolts rounded-lg p-5">
            <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-stone-400">
              calibration challenge
            </div>
            <div className="terminal-text mt-2 text-2xl">Calibrate your digital double to match the sealed system.</div>
          </div>
          <MachineTuning params={params} setParams={setParams} disabled={running} />
          <TrialButtons onRun={onRun} running={running} activeTarget={run?.stats.target || params.particles} />
        </div>
        <div className="flex min-h-0 flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="metal-panel bolts rounded-lg p-6">
              <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-stone-400">
                observed escape rate
              </div>
              <div className="danger-text mt-2 text-5xl">{formatPercent(HIDDEN_BENCHMARK, 1)}</div>
            </div>
            <div className="metal-panel bolts rounded-lg p-6">
              <div className="font-mono text-[10px] uppercase tracking-[0.24em] text-stone-400">
                your model predicts
              </div>
              <div className="terminal-text mt-2 text-5xl">
                {run ? formatPercent(run.stats.escapeProbability, 1) : "--"}
              </div>
              <div className="amber-text mt-1 font-mono text-sm">
                {run ? `± ${formatPercent(run.stats.uncertainty, 1)}` : "run samples"}
              </div>
            </div>
          </div>
          <div className="readout rounded-lg p-5">
            <div className="mb-3 flex items-center gap-3">
              {judgment.code === "CLOSE" ? (
                <CheckCircle2 className="h-6 w-6 text-cyan-100" />
              ) : judgment.code === "WRONG" || judgment.code === "OVERFIT" ? (
                <XCircle className="h-6 w-6 text-red-300" />
              ) : (
                <AlertTriangle className="h-6 w-6 text-amber-100" />
              )}
              <div className={`${toneClass} font-mono text-2xl uppercase tracking-[0.16em]`}>
                {judgment.label}
              </div>
            </div>
            <p className="text-sm leading-6 text-stone-300">{judgment.detail}</p>
            <div className="mt-4 rounded border border-stone-100/10 bg-black/28 px-3 py-3 text-xs uppercase tracking-[0.18em] text-stone-400">
              A model is not judged true or false. It is judged good enough for the question.
            </div>
          </div>
          <StabilizationGraph run={run} compact />
          <button type="button" disabled={running || !run} onClick={onNext} className="scene-button mt-auto rounded-lg px-5 py-4 text-left">
            <span className="block font-mono text-[10px] uppercase tracking-[0.24em] text-cyan-100/70">
              non-unique explanations
            </span>
            <span className="mt-1 flex items-center gap-2 text-xl font-semibold">
              Two Models, Same Output <ArrowRight className="h-4 w-4" />
            </span>
          </button>
        </div>
      </div>
    </Scene>
  );
}

function EventBreakdown({ run }) {
  const total = Math.max(1, run.stats.scatterEvents + run.stats.absorbedHistories + run.stats.historiesWithMultiplication);
  const rows = [
    ["escape", run.stats.escapeProbability, EVENT_META.escape.color],
    ["absorb", run.stats.absorbedRate, EVENT_META.absorb.color],
    ["multiply", run.stats.multipliedRate, EVENT_META.multiply.color],
    ["scatter density", run.stats.scatterEvents / total, EVENT_META.scatter.color],
  ];
  return (
    <div className="space-y-3">
      {rows.map(([label, value, color]) => (
        <div key={label}>
          <div className="mb-1 flex justify-between font-mono text-[9px] uppercase tracking-[0.18em] text-stone-400">
            <span>{label}</span>
            <span>{label === "scatter density" ? Math.round(value * 100) : formatPercent(value, 1)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-black/60">
            <div className="h-full rounded-full" style={{ width: `${clamp(value, 0, 1) * 100}%`, background: color }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function CompareScene({ comparisonRuns, onNext }) {
  return (
    <Scene sceneKey="compare" className="p-5">
      <div className="grid h-full grid-cols-2 gap-5">
        <ModelCard label="Model A" subtitle="dense medium, lots of scattering, lower absorption" run={comparisonRuns.modelA} />
        <ModelCard label="Model B" subtitle="thinner medium, fewer collisions, higher absorption" run={comparisonRuns.modelB} />
      </div>
      <div className="absolute left-1/2 top-8 z-20 -translate-x-1/2 rounded-lg border border-amber-100/20 bg-black/68 px-8 py-4 text-center backdrop-blur">
        <div className="amber-text text-2xl font-semibold">Fit is not the same as truth.</div>
        <div className="mt-1 max-w-xl font-mono text-[10px] uppercase tracking-[0.24em] text-stone-300">
          Two models can match the same output while telling different stories about the hidden mechanism.
        </div>
      </div>
      <button type="button" onClick={onNext} className="scene-button absolute bottom-8 right-8 z-20 rounded-lg px-6 py-4 text-left">
        <span className="block font-mono text-[10px] uppercase tracking-[0.24em] text-cyan-100/70">
          final log
        </span>
        <span className="mt-1 flex items-center gap-2 text-xl font-semibold">
          Reflect <ArrowRight className="h-4 w-4" />
        </span>
      </button>
    </Scene>
  );
}

function ModelCard({ label, subtitle, run }) {
  return (
    <div className="relative overflow-hidden rounded-[28px] border border-stone-100/12 bg-black/40">
      <ParticleCanvas run={run} mode="static" seed={run.params.seed} />
      <div className="absolute left-5 top-5 readout rounded-md px-4 py-3">
        <div className="terminal-text text-xl font-semibold">{label}</div>
        <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] text-stone-400">{subtitle}</div>
      </div>
      <div className="absolute bottom-5 left-5 right-5 grid grid-cols-[0.72fr_1fr] gap-3">
        <div className="readout rounded-md p-4">
          <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-stone-400">output probability</div>
          <div className="terminal-text mt-1 text-3xl">{formatPercent(run.stats.escapeProbability, 1)}</div>
          <div className="amber-text mt-1 text-xs">± {formatPercent(run.stats.uncertainty, 1)}</div>
        </div>
        <div className="readout rounded-md p-4">
          <div className="mb-3 font-mono text-[9px] uppercase tracking-[0.18em] text-stone-400">
            different internal histories
          </div>
          <EventBreakdown run={run} />
        </div>
      </div>
    </div>
  );
}

function ReflectionScene() {
  return (
    <Scene sceneKey="reflect" className="p-5">
      <div className="absolute inset-0">
        <ParticleCanvas mode="idle" seed={2601} className="rounded-none border-0 opacity-60" />
      </div>
      <div className="absolute inset-0 bg-black/54" />
      <div className="relative grid h-full place-items-center">
        <div className="glass scanlines max-w-3xl rounded-[28px] p-8">
          <div className="mb-5 flex items-center gap-3">
            <FlaskConical className="h-6 w-6 text-cyan-100" strokeWidth={1.7} />
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.26em] text-stone-400">
                final reflection
              </div>
              <div className="terminal-text text-2xl font-semibold">
                Monte Carlo turns inaccessible systems into sampled histories.
              </div>
            </div>
          </div>
          <p className="text-lg leading-8 text-stone-100">
            This artifact makes Monte Carlo visible by showing the random draw, the event
            thresholds, a single particle history, and the many-history sample mean. The sealed
            chamber stands for a real system that cannot be opened or solved interaction by
            interaction. Instead, the user builds a digital double: a structured substitute with
            assumptions about absorption, scattering, multiplication, and density. One history is
            only a noisy story, because each step depends on a random number. When the machine runs
            hundreds or thousands of histories, the outcome counts become a distribution, and the
            escape estimate begins to stabilize. The graph shows that uncertainty is not erased; it
            is measured as a confidence band that narrows with larger N. The calibration challenge
            compares the model distribution with an observed benchmark and asks whether the model is
            good enough for the question. The final comparison shows why fit is not truth: two
            digital doubles can match the same output while telling different stories about the
            hidden mechanism.
          </p>
        </div>
      </div>
    </Scene>
  );
}

export default function App() {
  const [params, setParams] = useState(DEFAULT_PARAMS);
  const [scene, setScene] = useState(0);
  const [run, setRun] = useState(null);
  const [running, setRunning] = useState(null);
  const [single, setSingle] = useState(() => createSingleHistoryState(DEFAULT_PARAMS));
  const runnerRef = useRef(null);

  const comparisonRuns = useMemo(() => {
    const models = comparisonParams();
    return {
      modelA: runParticleMachine(models.modelA, 95),
      modelB: runParticleMachine(models.modelB, 95),
    };
  }, []);

  const cancelRun = () => {
    if (runnerRef.current) runnerRef.current.cancelled = true;
    setRunning(null);
  };

  const resetMachine = () => {
    cancelRun();
    setParams(DEFAULT_PARAMS);
    setSingle(createSingleHistoryState(DEFAULT_PARAMS));
    setRun(null);
    setScene(0);
  };

  const startRun = (target, nextScene = 3) => {
    cancelRun();
    const nextParams = normalizeParams({ ...params, particles: target });
    setParams(nextParams);
    const aggregate = emptyAggregate(target, nextParams);
    const rng = createRng(nextParams.seed + target * 17);
    const token = { cancelled: false };
    runnerRef.current = token;
    setRunning({ target, sampled: 0 });
    setRun(snapshotRun(aggregate, "running"));
    if (scene < nextScene) setScene(nextScene);

    const tick = () => {
      if (token.cancelled) return;
      const batchSize = target <= 100 ? 5 : target <= 1000 ? 35 : 220;
      const startedAt = performance.now();
      let batch = 0;

      while (
        aggregate.histories < target &&
        batch < batchSize &&
        performance.now() - startedAt < 13
      ) {
        const captureVisual =
          aggregate.histories < VISUAL_HISTORY_LIMIT &&
          aggregate.visualSegments.length < VISUAL_SEGMENT_LIMIT;
        const history = simulateHistory(nextParams, rng, { trace: captureVisual });
        mergeHistory(aggregate, history, captureVisual);
        batch += 1;
      }

      const complete = aggregate.histories >= target;
      const snapshot = snapshotRun(aggregate, complete ? "complete" : "running");
      setRun(snapshot);
      setRunning(complete ? null : { target, sampled: aggregate.histories });

      if (!complete) {
        window.setTimeout(tick, 0);
      }
    };

    window.setTimeout(tick, 40);
  };

  useEffect(() => () => cancelRun(), []);

  const resetSingle = () => {
    const next = createSingleHistoryState(params);
    setSingle(next);
  };

  const stepSingle = () => {
    setSingle((current) => stepSingleHistory(current));
  };

  const recentDraws =
    run?.recentDraws ||
    single.draws.map((draw) => ({ u: draw.u, event: draw.finalEvent || draw.event }));

  return (
    <Frame scene={scene} setScene={setScene} running={running} onCancel={cancelRun} onReset={resetMachine}>
      {scene === 0 ? <OpeningScene onBegin={() => setScene(1)} /> : null}
      {scene === 1 ? (
        <MachineScene
          params={params}
          setParams={setParams}
          recentDraws={recentDraws}
          onStep={() => {
            resetSingle();
            setScene(2);
          }}
          onRun={(target) => startRun(target, 3)}
          running={Boolean(running)}
        />
      ) : null}
      {scene === 2 ? (
        <SingleHistoryScene
          params={params}
          single={single}
          onStep={stepSingle}
          onResetSingle={resetSingle}
          onRunMany={(target) => startRun(target, 3)}
        />
      ) : null}
      {scene === 3 ? (
        <ManyHistoriesScene
          params={params}
          run={run}
          running={Boolean(running)}
          onRun={(target) => startRun(target, 3)}
          onNext={() => setScene(4)}
        />
      ) : null}
      {scene === 4 ? (
        <KnowledgeScene
          run={run}
          running={Boolean(running)}
          onRunBig={(target) => startRun(target, 4)}
          onNext={() => setScene(5)}
        />
      ) : null}
      {scene === 5 ? (
        <CalibrationScene
          params={params}
          setParams={setParams}
          run={run}
          running={Boolean(running)}
          onRun={(target) => startRun(target, 5)}
          onNext={() => setScene(6)}
        />
      ) : null}
      {scene === 6 ? <CompareScene comparisonRuns={comparisonRuns} onNext={() => setScene(7)} /> : null}
      {scene === 7 ? <ReflectionScene /> : null}
    </Frame>
  );
}
