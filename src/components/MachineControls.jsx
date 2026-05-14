import { Gauge, Power, RotateCw, Shuffle, SlidersHorizontal, Zap } from "lucide-react";
import { PARTICLE_OPTIONS, clamp, nextParticleOption } from "../lib/simulation.js";

function NumberReadout({ value, suffix = "" }) {
  return (
    <span className="terminal-text font-mono text-sm tracking-[0.16em]">
      {value}
      {suffix}
    </span>
  );
}

function ControlShell({ title, icon: Icon, children, warning }) {
  return (
    <div className="metal-panel bolts relative overflow-hidden rounded-lg p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {Icon ? <Icon className="h-4 w-4 text-cyan-200/80" strokeWidth={1.7} /> : null}
          <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-stone-300/72">
            {title}
          </span>
        </div>
        {warning ? (
          <span className="danger-text animate-flicker rounded border border-red-400/25 px-2 py-1 font-mono text-[9px] tracking-[0.2em]">
            RISK
          </span>
        ) : null}
      </div>
      {children}
    </div>
  );
}

function CartridgeSelector({ value, onChange }) {
  return (
    <ControlShell title="Particle cartridge" icon={Zap}>
      <div className="grid grid-cols-3 gap-2">
        {PARTICLE_OPTIONS.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => onChange(option)}
            title={`${option.toLocaleString()} histories per run`}
            className={`control-button rounded-md px-2 py-3 font-mono text-xs tracking-[0.08em] ${
              option === value
                ? "border-cyan-200/70 text-cyan-100 shadow-glow"
                : "text-stone-300/72"
            }`}
          >
            {option >= 1000 ? `${option / 1000}K` : option}
          </button>
        ))}
      </div>
      <div className="mt-4 flex items-center gap-3">
        <div className="h-16 w-4 rounded-full border border-stone-200/20 bg-black/40 p-1">
          <div
            className="w-full rounded-full bg-cyan-200 shadow-glow"
            style={{
              height: `${18 + PARTICLE_OPTIONS.indexOf(value) * 14}%`,
              marginTop: "auto",
            }}
          />
        </div>
        <div className="min-w-0">
          <div className="text-xs uppercase tracking-[0.22em] text-stone-400">loaded</div>
          <div className="font-mono text-xl text-cyan-100">{value.toLocaleString()}</div>
        </div>
      </div>
    </ControlShell>
  );
}

function DialControl({ title, value, min, max, step, onChange, icon, color = "cyan" }) {
  const ratio = (value - min) / (max - min);
  const angle = -132 + ratio * 264;
  const glow = color === "amber" ? "shadow-amber" : color === "danger" ? "shadow-danger" : "shadow-glow";
  return (
    <ControlShell title={title} icon={icon}>
      <div className="flex items-center gap-4">
        <div className="relative grid h-24 w-24 shrink-0 place-items-center rounded-full border border-stone-100/15 bg-black/40">
          <div className={`absolute inset-3 rounded-full border border-cyan-100/10 ${glow}`} />
          {Array.from({ length: 13 }).map((_, index) => (
            <span
              key={index}
              className="absolute left-1/2 top-1/2 h-[1px] w-2 origin-left bg-stone-100/24"
              style={{ transform: `rotate(${-132 + index * 22}deg) translateX(37px)` }}
            />
          ))}
          <div
            className="absolute left-1/2 top-1/2 h-[3px] w-[34px] origin-left rounded-full bg-cyan-100"
            style={{ transform: `rotate(${angle}deg) translateX(0)` }}
          />
          <div className="h-5 w-5 rounded-full border border-stone-100/20 bg-stone-950" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="mb-3 flex items-baseline justify-between">
            <NumberReadout value={value.toFixed(2)} />
            <span className="text-[10px] uppercase tracking-[0.2em] text-stone-500">
              {min.toFixed(1)}-{max.toFixed(1)}
            </span>
          </div>
          <input
            className="range-reset"
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(event) => onChange(Number(event.target.value))}
            title={title}
          />
        </div>
      </div>
    </ControlShell>
  );
}

function SeedWheel({ value, onChange }) {
  const angle = (Math.abs(value) % 360) - 180;
  return (
    <ControlShell title="Randomness seed" icon={Shuffle}>
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => onChange(Math.trunc(Math.random() * 99999))}
          className="control-button relative h-24 w-24 shrink-0 overflow-hidden rounded-full border-cyan-200/20"
          title="Spin a new seed"
        >
          <div className="absolute inset-3 rounded-full border border-cyan-100/15" />
          <div
            className="absolute left-1/2 top-1/2 h-[2px] w-10 origin-left bg-amber-200 shadow-amber"
            style={{ transform: `rotate(${angle}deg)` }}
          />
          {Array.from({ length: 10 }).map((_, index) => (
            <span
              key={index}
              className="absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-full bg-cyan-100/50"
              style={{
                transform: `rotate(${index * 36}deg) translateX(32px)`,
              }}
            />
          ))}
        </button>
        <div className="flex-1">
          <input
            type="number"
            className="readout w-full rounded-md px-3 py-3 font-mono text-lg text-cyan-100 outline-none"
            value={value}
            onChange={(event) => onChange(Math.trunc(Number(event.target.value) || 0))}
            title="Seeded pseudo-random stream"
          />
          <div className="mt-2 text-[10px] uppercase tracking-[0.18em] text-stone-500">
            same seed, same histories
          </div>
        </div>
      </div>
    </ControlShell>
  );
}

function PunchStack({ value, onBoost }) {
  const active = PARTICLE_OPTIONS.indexOf(value) + 1;
  return (
    <ControlShell title="Punch-card stack" icon={SlidersHorizontal}>
      <div className="grid grid-cols-6 gap-2">
        {Array.from({ length: 30 }).map((_, index) => (
          <span
            key={index}
            className={`punch-hole h-5 rounded-sm border ${
              index < active * 5
                ? "border-amber-200/35 bg-amber-200/14"
                : "border-stone-100/10 bg-black/36"
            }`}
          />
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <div>
          <div className="text-[10px] uppercase tracking-[0.2em] text-stone-500">trial count</div>
          <div className="amber-text font-mono text-lg">{value.toLocaleString()}</div>
        </div>
        <button type="button" onClick={onBoost} className="control-button rounded-md px-3 py-2">
          <RotateCw className="h-4 w-4 text-amber-100" />
        </button>
      </div>
    </ControlShell>
  );
}

export default function MachineControls({ params, onChange, onRun }) {
  const update = (key, value) => onChange({ ...params, [key]: value });
  const instability = params.multiplication >= 0.24;

  return (
    <div className="grid h-full grid-cols-2 gap-4 overflow-hidden">
      <CartridgeSelector value={params.particles} onChange={(value) => update("particles", value)} />
      <DialControl
        title="Absorption probability"
        icon={Gauge}
        value={params.absorption}
        min={0}
        max={0.6}
        step={0.01}
        onChange={(value) => update("absorption", value)}
        color="danger"
      />
      <DialControl
        title="Scattering probability"
        icon={RotateCw}
        value={params.scattering}
        min={0}
        max={0.8}
        step={0.01}
        onChange={(value) => update("scattering", value)}
        color="amber"
      />
      <div className="relative">
        {instability ? (
          <div className="danger-text absolute right-3 top-3 z-10 animate-flicker rounded border border-red-400/30 bg-red-950/40 px-2 py-1 font-mono text-[9px] tracking-[0.2em]">
            CHAIN INSTABILITY RISK
          </div>
        ) : null}
        <DialControl
          title="Multiplication probability"
          icon={Power}
          value={params.multiplication}
          min={0}
          max={0.4}
          step={0.01}
          onChange={(value) => update("multiplication", value)}
          color="danger"
        />
      </div>
      <DialControl
        title="Medium density"
        icon={Gauge}
        value={params.density}
        min={0.5}
        max={2}
        step={0.01}
        onChange={(value) => update("density", value)}
        color="cyan"
      />
      <SeedWheel value={params.seed} onChange={(value) => update("seed", value)} />
      <PunchStack
        value={params.particles}
        onBoost={() => update("particles", nextParticleOption(params.particles))}
      />
      <button
        type="button"
        onClick={onRun}
        className="scene-button relative overflow-hidden rounded-lg px-6 py-5 text-left"
      >
        <span className="block font-mono text-[10px] uppercase tracking-[0.32em] text-cyan-100/70">
          sealed computation
        </span>
        <span className="mt-2 block text-2xl font-semibold tracking-normal text-white">
          Run Histories
        </span>
      </button>
    </div>
  );
}
