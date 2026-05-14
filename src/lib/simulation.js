export const TRIAL_OPTIONS = [10, 100, 1000, 10000];
export const PARTICLE_OPTIONS = [50, 100, 500, 1000, 5000, 10000];

export const DEFAULT_PARAMS = {
  particles: 1000,
  absorption: 0.24,
  scattering: 0.46,
  multiplication: 0.07,
  density: 1.12,
  seed: 1947,
};

export const HIDDEN_BENCHMARK = 0.44;
export const VISUAL_HISTORY_LIMIT = 120;
export const VISUAL_SEGMENT_LIMIT = 3000;

export const EVENT_META = {
  absorb: { label: "absorption", short: "absorb", color: "#ff5b57" },
  scatter: { label: "scattering", short: "scatter", color: "#f4bf5e" },
  multiply: { label: "multiplication", short: "multiply", color: "#69ef9d" },
  continue: { label: "continue", short: "continue", color: "#62eaff" },
  escape: { label: "escape", short: "escape", color: "#effcff" },
};

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function formatPercent(value, digits = 1) {
  if (!Number.isFinite(value)) return "--";
  return `${(value * 100).toFixed(digits)}%`;
}

export function normalizeParams(params = {}) {
  return {
    particles: clamp(Math.trunc(Number(params.particles) || DEFAULT_PARAMS.particles), 1, 10000),
    absorption: clamp(Number(params.absorption ?? DEFAULT_PARAMS.absorption), 0, 0.6),
    scattering: clamp(Number(params.scattering ?? DEFAULT_PARAMS.scattering), 0, 0.8),
    multiplication: clamp(Number(params.multiplication ?? DEFAULT_PARAMS.multiplication), 0, 0.4),
    density: clamp(Number(params.density ?? DEFAULT_PARAMS.density), 0.5, 2),
    seed: Math.trunc(Number(params.seed) || DEFAULT_PARAMS.seed),
  };
}

export function nextParticleOption(current) {
  const index = PARTICLE_OPTIONS.indexOf(current);
  return PARTICLE_OPTIONS[clamp(index + 1, 0, PARTICLE_OPTIONS.length - 1)];
}

function hashSeed(seed) {
  let value = Number.isFinite(Number(seed)) ? Number(seed) : 1;
  value = Math.trunc(value) >>> 0;
  value ^= value << 13;
  value ^= value >>> 17;
  value ^= value << 5;
  return value >>> 0;
}

export function createRng(seed) {
  let state = hashSeed(seed) || 0x9e3779b9;
  return function rng() {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getEventThresholds(params) {
  const normalized = normalizeParams(params);
  const densityFactor = 0.76 + normalized.density * 0.24;
  let absorb = normalized.absorption * 0.13 * densityFactor;
  let scatter = normalized.scattering * 0.2 * densityFactor;
  let multiply = normalized.multiplication * 0.16 * densityFactor;
  const total = absorb + scatter + multiply;

  if (total > 0.58) {
    const scale = 0.58 / total;
    absorb *= scale;
    scatter *= scale;
    multiply *= scale;
  }

  const absorbEnd = absorb;
  const scatterEnd = absorbEnd + scatter;
  const multiplyEnd = scatterEnd + multiply;
  return {
    absorb,
    scatter,
    multiply,
    continue: 1 - multiplyEnd,
    absorbEnd,
    scatterEnd,
    multiplyEnd,
    ranges: [
      { event: "absorb", start: 0, end: absorbEnd },
      { event: "scatter", start: absorbEnd, end: scatterEnd },
      { event: "multiply", start: scatterEnd, end: multiplyEnd },
      { event: "continue", start: multiplyEnd, end: 1 },
    ],
  };
}

export function classifyDraw(u, thresholds) {
  if (u < thresholds.absorbEnd) return "absorb";
  if (u < thresholds.scatterEnd) return "scatter";
  if (u < thresholds.multiplyEnd) return "multiply";
  return "continue";
}

function stepDistance(params, rng) {
  const density = clamp(params.density, 0.5, 2);
  return (0.052 / (0.88 + density * 0.08)) * (0.92 + rng() * 0.16);
}

function newParticle(rng, lineage = true) {
  return {
    x: -0.92,
    y: (rng() - 0.5) * 0.34,
    angle: (rng() - 0.5) * 0.18,
    depth: 0,
    lineage,
  };
}

function segment(x1, y1, x2, y2, event, depth, draw) {
  return { x1, y1, x2, y2, event, depth, draw };
}

function isOutside(particle) {
  return particle.x > 1 || particle.x < -1 || particle.y > 0.72 || particle.y < -0.72;
}

export function emptyAggregate(target = 0, params = DEFAULT_PARAMS) {
  return {
    target,
    params: normalizeParams(params),
    histories: 0,
    escapedHistories: 0,
    absorbedHistories: 0,
    historiesWithMultiplication: 0,
    escapedParticles: 0,
    absorbedParticles: 0,
    multipliedEvents: 0,
    scatterEvents: 0,
    continueEvents: 0,
    totalPathLength: 0,
    terminalParticles: 0,
    totalDescendants: 0,
    trace: [],
    recentDraws: [],
    selectedHistory: null,
    visualSegments: [],
  };
}

function shouldRecordTrace(historyCount) {
  if (historyCount <= 100) return historyCount % 5 === 0;
  if (historyCount <= 1000) return historyCount % 25 === 0;
  return historyCount % 125 === 0;
}

export function deriveStats(aggregate) {
  const histories = Math.max(aggregate.histories, 1);
  const terminalParticles = Math.max(aggregate.terminalParticles, 1);
  const escapeProbability = aggregate.escapedHistories / histories;
  const uncertainty =
    aggregate.histories > 0
      ? 1.96 * Math.sqrt(Math.max(escapeProbability * (1 - escapeProbability), 0.0001) / histories)
      : 0;

  return {
    target: aggregate.target,
    histories: aggregate.histories,
    escapedHistories: aggregate.escapedHistories,
    absorbedHistories: aggregate.absorbedHistories,
    historiesWithMultiplication: aggregate.historiesWithMultiplication,
    escapedParticles: aggregate.escapedParticles,
    absorbedParticles: aggregate.absorbedParticles,
    multiplied: aggregate.multipliedEvents,
    scatterEvents: aggregate.scatterEvents,
    continueEvents: aggregate.continueEvents,
    terminalParticles,
    averagePathLength: aggregate.totalPathLength / terminalParticles,
    escapeProbability,
    absorbedRate: aggregate.absorbedHistories / histories,
    multipliedRate: aggregate.historiesWithMultiplication / histories,
    averageDescendants: aggregate.totalDescendants / histories,
    uncertainty,
    uncertaintyLow: clamp(escapeProbability - uncertainty, 0, 1),
    uncertaintyHigh: clamp(escapeProbability + uncertainty, 0, 1),
    progress: aggregate.target ? aggregate.histories / aggregate.target : 0,
  };
}

function addTracePoint(aggregate) {
  const stats = deriveStats(aggregate);
  aggregate.trace.push({
    histories: stats.histories,
    estimate: stats.escapeProbability,
    low: stats.uncertaintyLow,
    high: stats.uncertaintyHigh,
  });
}

export function snapshotRun(aggregate, status = "complete") {
  if (aggregate.histories > 0) {
    const last = aggregate.trace[aggregate.trace.length - 1];
    if (!last || last.histories !== aggregate.histories) addTracePoint(aggregate);
  }

  return {
    status,
    params: aggregate.params,
    target: aggregate.target,
    stats: deriveStats(aggregate),
    trace: [...aggregate.trace],
    recentDraws: [...aggregate.recentDraws],
    selectedHistory: aggregate.selectedHistory,
    visualSegments: aggregate.visualSegments.slice(-VISUAL_SEGMENT_LIMIT),
  };
}

export function simulateHistory(paramsInput, rng, options = {}) {
  const params = normalizeParams(paramsInput);
  const thresholds = getEventThresholds(params);
  const maxSteps = Math.round(42 + params.density * 26);
  const maxDescendants = params.multiplication > 0.24 ? 12 : 20;
  const trace = Boolean(options.trace);
  const queue = [newParticle(rng, true)];
  const logs = ["entered"];
  const draws = [];
  const segments = [];
  let totalPath = 0;
  let escapedParticles = 0;
  let absorbedParticles = 0;
  let multipliedEvents = 0;
  let scatterEvents = 0;
  let continueEvents = 0;
  let descendants = 1;
  let terminalParticles = 0;
  let escapedHistory = false;
  let absorbedHistory = false;
  let lineageClosed = false;

  while (queue.length > 0) {
    const particle = queue.shift();

    for (let step = 0; step < maxSteps; step += 1) {
      const u = rng();
      let event = classifyDraw(u, thresholds);
      const before = { x: particle.x, y: particle.y };
      const drawRecord = {
        u,
        event,
        finalEvent: event,
        thresholds,
        step: draws.length + 1,
      };

      if (particle.lineage && !lineageClosed) {
        draws.push(drawRecord);
        logs.push(`draw ${u.toFixed(3)}`);
      }

      if (event === "absorb") {
        absorbedParticles += 1;
        terminalParticles += 1;
        absorbedHistory = true;
        if (particle.lineage && !lineageClosed) {
          logs.push("absorbed");
          lineageClosed = true;
        }
        if (trace) segments.push(segment(before.x, before.y, particle.x, particle.y, "absorb", particle.depth, u));
        break;
      }

      if (event === "scatter") {
        scatterEvents += 1;
        const direction = rng() > 0.5 ? 1 : -1;
        particle.angle += direction * (0.42 + rng() * 0.96);
        particle.angle *= 0.96;
        if (particle.lineage && !lineageClosed) logs.push("scattered");
      } else if (event === "multiply" && descendants < maxDescendants) {
        multipliedEvents += 1;
        descendants += 1;
        const turn = rng() > 0.5 ? 1 : -1;
        const spread = 0.34 + rng() * 0.72;
        queue.push({
          x: particle.x,
          y: particle.y,
          angle: particle.angle - turn * spread,
          depth: particle.depth + 1,
          lineage: false,
        });
        particle.angle += turn * spread * 0.42;
        if (particle.lineage && !lineageClosed) logs.push("multiplied");
      } else {
        continueEvents += 1;
        if (particle.lineage && !lineageClosed) logs.push("continued");
      }

      const distance = stepDistance(params, rng);
      particle.x += Math.cos(particle.angle) * distance;
      particle.y += Math.sin(particle.angle) * distance;
      totalPath += distance;

      if (isOutside(particle)) {
        event = "escape";
        drawRecord.finalEvent = "escape";
        escapedParticles += 1;
        escapedHistory = true;
        terminalParticles += 1;
        if (particle.lineage && !lineageClosed) {
          logs.push("escaped boundary");
          lineageClosed = true;
        }
        if (trace) segments.push(segment(before.x, before.y, particle.x, particle.y, "escape", particle.depth, u));
        break;
      }

      if (trace) segments.push(segment(before.x, before.y, particle.x, particle.y, event, particle.depth, u));
    }
  }

  return {
    escapedHistory,
    absorbedHistory: absorbedHistory && !escapedHistory,
    escapedParticles,
    absorbedParticles,
    multipliedEvents,
    scatterEvents,
    continueEvents,
    totalPath,
    descendants,
    terminalParticles: Math.max(terminalParticles, 1),
    logs,
    draws,
    segments,
  };
}

function scoreHistory(history) {
  return (
    history.logs.length +
    history.multipliedEvents * 4 +
    history.scatterEvents * 1.5 +
    (history.escapedHistory ? 1 : 0)
  );
}

export function mergeHistory(aggregate, history, captureVisual = false) {
  aggregate.histories += 1;
  aggregate.escapedHistories += history.escapedHistory ? 1 : 0;
  aggregate.absorbedHistories += history.absorbedHistory ? 1 : 0;
  aggregate.historiesWithMultiplication += history.multipliedEvents > 0 ? 1 : 0;
  aggregate.escapedParticles += history.escapedParticles;
  aggregate.absorbedParticles += history.absorbedParticles;
  aggregate.multipliedEvents += history.multipliedEvents;
  aggregate.scatterEvents += history.scatterEvents;
  aggregate.continueEvents += history.continueEvents;
  aggregate.totalPathLength += history.totalPath;
  aggregate.terminalParticles += history.terminalParticles;
  aggregate.totalDescendants += history.descendants;

  for (const draw of history.draws.slice(0, 3)) {
    aggregate.recentDraws.push({
      u: draw.u,
      event: draw.finalEvent,
      gateEvent: draw.event,
    });
  }
  aggregate.recentDraws = aggregate.recentDraws.slice(-12);

  if (
    !aggregate.selectedHistory ||
    scoreHistory(history) > scoreHistory(aggregate.selectedHistory)
  ) {
    aggregate.selectedHistory = {
      logs: history.logs.slice(0, 18),
      draws: history.draws.slice(0, 12),
      escaped: history.escapedHistory,
      multiplied: history.multipliedEvents > 0,
    };
  }

  if (captureVisual && aggregate.visualSegments.length < VISUAL_SEGMENT_LIMIT) {
    aggregate.visualSegments.push(...history.segments);
    if (aggregate.visualSegments.length > VISUAL_SEGMENT_LIMIT) {
      aggregate.visualSegments = aggregate.visualSegments.slice(0, VISUAL_SEGMENT_LIMIT);
    }
  }

  if (shouldRecordTrace(aggregate.histories) || aggregate.histories === aggregate.target) {
    addTracePoint(aggregate);
  }
}

export function runParticleMachine(paramsInput, visualLimit = VISUAL_HISTORY_LIMIT) {
  const params = normalizeParams(paramsInput);
  const aggregate = emptyAggregate(params.particles, params);
  const rng = createRng(params.seed);
  for (let index = 0; index < params.particles; index += 1) {
    const captureVisual = index < visualLimit && aggregate.visualSegments.length < VISUAL_SEGMENT_LIMIT;
    mergeHistory(aggregate, simulateHistory(params, rng, { trace: captureVisual }), captureVisual);
  }
  return snapshotRun(aggregate);
}

export function createSingleHistoryState(paramsInput) {
  const params = normalizeParams(paramsInput);
  const rng = createRng(params.seed + 777);
  return {
    params,
    rng,
    thresholds: getEventThresholds(params),
    queue: [newParticle(rng, true)],
    active: null,
    done: false,
    escaped: false,
    absorbed: false,
    descendants: 1,
    step: 0,
    logs: ["entered"],
    draws: [],
    segments: [],
  };
}

function getActiveParticle(state) {
  if (!state.active && state.queue.length > 0) {
    state.active = state.queue.shift();
  }
  return state.active;
}

export function stepSingleHistory(stateInput) {
  const state = {
    ...stateInput,
    queue: [...stateInput.queue],
    logs: [...stateInput.logs],
    draws: [...stateInput.draws],
    segments: [...stateInput.segments],
  };
  if (state.done) return state;

  const particle = getActiveParticle(state);
  if (!particle) {
    state.done = true;
    return state;
  }

  const u = state.rng();
  const gateEvent = classifyDraw(u, state.thresholds);
  let finalEvent = gateEvent;
  const before = { x: particle.x, y: particle.y };
  state.step += 1;
  state.draws.push({ u, event: gateEvent, finalEvent, thresholds: state.thresholds, step: state.step });
  state.logs.push(`draw ${u.toFixed(3)}`);

  if (gateEvent === "absorb") {
    state.absorbed = true;
    state.done = true;
    state.logs.push("absorbed");
    state.segments.push(segment(before.x, before.y, particle.x, particle.y, "absorb", particle.depth, u));
    return state;
  }

  if (gateEvent === "scatter") {
    const direction = state.rng() > 0.5 ? 1 : -1;
    particle.angle += direction * (0.42 + state.rng() * 0.96);
    particle.angle *= 0.96;
    state.logs.push("scattered");
  } else if (gateEvent === "multiply" && state.descendants < 8) {
    const turn = state.rng() > 0.5 ? 1 : -1;
    const spread = 0.34 + state.rng() * 0.72;
    state.queue.push({
      x: particle.x,
      y: particle.y,
      angle: particle.angle - turn * spread,
      depth: particle.depth + 1,
      lineage: false,
    });
    particle.angle += turn * spread * 0.42;
    state.descendants += 1;
    state.logs.push("multiplied");
  } else {
    state.logs.push("continued");
  }

  const distance = stepDistance(state.params, state.rng);
  particle.x += Math.cos(particle.angle) * distance;
  particle.y += Math.sin(particle.angle) * distance;

  if (isOutside(particle)) {
    finalEvent = "escape";
    state.escaped = true;
    state.done = true;
    state.logs.push("escaped boundary");
    state.draws[state.draws.length - 1].finalEvent = "escape";
  }

  state.segments.push(segment(before.x, before.y, particle.x, particle.y, finalEvent, particle.depth, u));
  if (!state.done) state.active = particle;
  return state;
}

export function judgeModel(run, benchmark = HIDDEN_BENCHMARK) {
  if (!run || run.stats.histories === 0) {
    return {
      code: "WAITING",
      label: "AWAITING SAMPLE",
      tone: "amber",
      detail: "The digital double has not sampled any histories yet.",
    };
  }

  const { stats, params } = run;
  const overlaps = stats.uncertaintyLow <= benchmark && stats.uncertaintyHigh >= benchmark;
  const suspicious =
    params.multiplication > 0.23 ||
    stats.averageDescendants > 1.55 ||
    (params.scattering < 0.1 && params.absorption > 0.42);

  if (stats.histories < 250 || stats.uncertainty > 0.055) {
    return {
      code: "NOISY",
      label: "TOO NOISY",
      tone: "amber",
      detail: "The sample mean is still moving too much. Increase N before judging the model.",
    };
  }

  if (overlaps && suspicious) {
    return {
      code: "OVERFIT",
      label: "OVERFIT WARNING",
      tone: "danger",
      detail: "The output overlaps the benchmark, but the internal history looks suspiciously unstable.",
    };
  }

  if (overlaps) {
    return {
      code: "CLOSE",
      label: "CLOSE ENOUGH",
      tone: "terminal",
      detail: "The predicted distribution overlaps the observed benchmark within measurable uncertainty.",
    };
  }

  return {
    code: "WRONG",
    label: "WRONG ASSUMPTIONS",
    tone: "danger",
    detail: "The prediction misses the observed benchmark outside its uncertainty band.",
  };
}

export function comparisonParams() {
  return {
    modelA: {
      particles: 5000,
      absorption: 0.18,
      scattering: 0.76,
      multiplication: 0.05,
      density: 1.88,
      seed: 3171,
    },
    modelB: {
      particles: 5000,
      absorption: 0.24,
      scattering: 0.16,
      multiplication: 0.08,
      density: 0.76,
      seed: 8639,
    },
  };
}
