import { moveName, speakTime } from './cues';
import { HIIT, PILATES } from './library/fitness';
import { YOGA_BY_ID } from './library/yoga';
import { allowed, mixWeight, moveGroups, MIX_GROUPS, type Constraints, type HiitStructure, type MixGroup, type MixValues } from './practice';
import { ph, tr, hasLang } from './phrases';
import { Rng } from './rng';
import type { Cue, FocusArea, InstructionLevel, Lang, Level, Move, Pace, PhaseLength, Segment, Session } from './types';
import { PACE_BREATH_SECONDS } from './types';
import { HOLD_STEP, PHASE_STEP } from './yoga';

export type FitnessFocus = 'full' | 'core' | 'lower' | 'upper' | 'posture' | 'cardio' | 'flexibility';
export const FITNESS_FOCUS: FitnessFocus[] = ['full', 'core', 'lower', 'upper', 'posture', 'cardio', 'flexibility'];

const FOCUS_MAP: Record<FitnessFocus, FocusArea[]> = {
  full: [],
  core: ['core', 'twists'],
  lower: ['legStrength', 'glutes', 'quads'],
  upper: ['armStrength', 'shoulders', 'chestOpening'],
  posture: ['lowerBack', 'spineMobility', 'neckUpperBack', 'backbends'],
  cardio: ['legStrength', 'core'],
  flexibility: ['flexibility', 'hamstrings', 'hipOpeners', 'spineMobility'],
};

export interface FitnessConfig {
  discipline: 'pilates' | 'hiit';
  minutes: number;
  level: Level;
  pace: Pace;
  focus: FitnessFocus;
  warmup: PhaseLength;
  cooldown: PhaseLength;
  /** HIIT */
  workSec: number;
  restSec: number;
  instruction: InstructionLevel;
  lang: Lang;
  likes: string[];
  dislikes: string[];
  /** HIIT structure from "Tipo di pratica"; plain interval circuit when absent. */
  structure?: HiitStructure;
  /** When set, replaces `focus` with per-group weights. */
  mix?: MixValues;
  constraints?: Constraints;
  /** Difficulty per body area, 0 (easiest) … 3: caps the level of moves that train that area. */
  regions?: RegionLevels;
  /** Fixed warm-up / cool-down length in minutes; `undefined` = chosen from the session length. */
  warmupMin?: number;
  cooldownMin?: number;
  /** 0…4 steps of the Pilates / Yoga settings sliders (2 = default). */
  warmupStep?: number;
  cooldownStep?: number;
  holdStep?: number;
  /** Final relaxation in minutes. */
  savasanaMin?: number;
}

export type BodyRegion = 'upper' | 'lower' | 'core';
export type RegionLevels = Record<BodyRegion, number>;
/** Highest move level allowed for each region level. */
export const REGION_CAP = [1, 2, 3, 5] as const;
export const regionsFromLevel = (level: number): RegionLevels => {
  const r = Math.round(((level - 1) * 3) / 4);
  return { upper: r, lower: r, core: r };
};
/** Overall level (drives target intensity) matching the per-region levels. */
export const levelFromRegions = (r: RegionLevels) => Math.max(1, Math.min(5, Math.round(1 + ((r.upper + r.lower + r.core) / 3) * (4 / 3)))) as Level;
const REGION_FOCUS: Record<BodyRegion, FocusArea[]> = {
  upper: ['armStrength', 'shoulders', 'chestOpening'],
  lower: ['legStrength', 'quads', 'glutes', 'hamstrings'],
  core: ['core', 'twists'],
};
export function levelOk(m: Move, cfg: FitnessConfig) {
  if (!cfg.regions) return m.level <= cfg.level;
  const caps = (Object.keys(REGION_FOCUS) as BodyRegion[]).filter((g) => REGION_FOCUS[g].some((f) => m.focus.includes(f))).map((g) => REGION_CAP[cfg.regions![g]] ?? 5);
  return m.level <= (caps.length ? Math.min(...caps) : Math.max(...Object.values(cfg.regions).map((x) => REGION_CAP[x] ?? 5)));
}

/** Auto warm-up / cool-down length in seconds, as used when no fixed minutes are set. */
export const autoPhaseSec = (minutes: number, phase: 'warmup' | 'cooldown') => Math.max(5, minutes) * 60 * (phase === 'warmup' ? 0.12 : 0.1);

export const DEFAULT_FITNESS = (discipline: 'pilates' | 'hiit'): FitnessConfig => ({
  discipline,
  minutes: discipline === 'hiit' ? 20 : 30,
  level: 2,
  pace: 3,
  focus: 'full',
  warmup: 'standard',
  cooldown: 'standard',
  workSec: 40,
  restSec: 20,
  instruction: 'default',
  lang: 'it',
  likes: [],
  dislikes: [],
});

const STRETCHES = ['uttanasana', 'lowLunge', 'pigeon', 'seatedFold', 'supineTwist', 'child', 'catCow', 'threadNeedle', 'butterfly'];
const LONG_STRETCHES = [...STRETCHES, 'happyBaby', 'lizard', 'headToKnee', 'seatedSideBend', 'sphinx', 'recliningBound', 'kneesToChest', 'prasarita', 'dragon', 'sleepingSwan'];
const STANDING_STRETCHES = ['uttanasana', 'prasarita', 'triangle', 'pyramid', 'urdhvaHastasana', 'goddess', 'tree', 'warrior2', 'reverseWarrior', 'tadasana'];
/** Standing poses that open Down Dog's HIIT & Yoga fusion yoga session, before it goes down to the mat. */
const FUSION_STANDING = ['warrior2', 'reverseWarrior', 'triangle', 'pyramid', 'lowLunge', 'chair', 'goddess', 'tree', 'downDog'];
/**
 * Down Dog's post-workout stretch, level by level (standing, hands and knees, seated, on the belly,
 * on the back): poses that open the hips, the hamstrings, the shoulders and a tight back.
 */
const STRETCH_FLOW = [
  ['ardhaUttanasana', 'uttanasana', 'yx_bambolaDiPezza', 'prasarita', 'yx_piegamentoInAvantiConIPiediIncrociati', 'malasana', 'yx_piegamentoInAvantiConLeManiDietroLaTesta'],
  ['child', 'threadNeedle', 'lowLunge', 'lizard', 'dragon', 'yx_mezzoHanuman', 'yx_posizioneDelBambinoConStiramentoLaterale', 'yx_stiramentoDelPolpaccioNelTavolo'],
  ['pigeon', 'sleepingSwan', 'seatedFold', 'headToKnee', 'butterfly', 'seatedTwist', 'yx_figuraAQuattroDaSeduti', 'yx_stiramentoDelTricipiteDaSeduti', 'yx_stiramentoConLeManiDietroLaSchienaDaSeduti', 'yx_piegamentoConLeGambeDivaricateDaSeduti'],
  ['sphinx', 'yx_mezzaRana'],
  ['supineTwist', 'happyBaby', 'kneesToChest', 'yx_figuraAQuattroDaSupini', 'recliningBound', 'yx_torsioneConGambeEsteseDaSupini'],
];
const STRETCH_AREAS = ['hipOpeners', 'hamstrings', 'shoulders', 'lowerBack', 'twists', 'hipFlexors'];
/** Yoga order from the feet to the floor: standing, hands and knees, seated, lying down. */
const LEVEL_RANK: Record<string, number> = { standing: 0, armBalance: 1, inverted: 1, kneeling: 1, seated: 2, prone: 3, supine: 4 };
const YOGA_WARMUP =['catCow', 'tableTop', 'downDog', 'lowLunge', 'tadasana', 'urdhvaHastasana', 'uttanasana', 'chair', 'warrior2', 'goddess'];


/**
 * Tempo of a HIIT move relative to the pace, as measured on Down Dog's classes: quick cardio moves
 * (butt kicks, high knees, jacks, mountain climbers) go about twice as fast as strength moves — a
 * kick every ~0.3 s — while warm-up moves run a little slower (~0.8 s a stroke).
 */
function hiitTempo(m: Move, phase: string): number {
  if (phase === 'warmup') return 1.15;
  const named = /\b(fast|quick|sprint|rapid|speed)\b/i.test(m.name.en ?? '');
  const quick = m.frames.length === 2 && ((m.met ?? 0) >= 7 || named) && (m.position === 'standing' || m.position === 'armBalance');
  return quick ? 0.55 : 1;
}

/**
 * Where the body works: Down Dog strings HIIT exercises together by it — a run on the feet, then a
 * run on the hands, then one on the mat — instead of getting up and down between every interval.
 */
const zoneOf = (m: Move): 'stand' | 'hands' | 'mat' =>
  m.position === 'standing' ? 'stand' : m.position === 'armBalance' || m.position === 'kneeling' || m.position === 'inverted' ? 'hands' : 'mat';
/** Stretches belong to the warm-up flow or the cool-down, never to a work interval. */
const isStretch = (m: Move) => /stretch|opener|\bfold\b|deep breath|knee hug/i.test(m.name.en ?? '');
/** Order of the zones round after round: back on the feet between floor blocks, as Down Dog does. */
const ZONES = ['stand', 'hands', 'stand', 'mat'] as const;

export function generateFitness(cfg: FitnessConfig, seed: number): Session {
  const r = new Rng(seed);
  const L = cfg.lang;
  const st = cfg.structure;
  const base = cfg.discipline === 'hiit' ? HIIT : PILATES;
  const fits = (m: Move) => allowed(m, cfg.constraints) && levelOk(m, cfg) && !cfg.dislikes.includes(m.id);
  // strict filters (only standing, no wrists…) can leave very few moves: borrow compatible ones from the other library
  const lib = base.filter(fits).length >= 5 ? base : [...base, ...(base === HIIT ? PILATES : HIIT).filter(fits)];
  const sav = Math.min((cfg.savasanaMin ?? 0) * 60, Math.max(5, cfg.minutes) * 60 * 0.3);
  // everything below fits the time before savasana
  const T = Math.max(5, cfg.minutes) * 60 - sav;
  const segs: Segment[] = [];
  const breath = PACE_BREATH_SECONDS[cfg.pace];
  const used = new Map<string, number>();
  const focus = FOCUS_MAP[cfg.focus];
  const ok = (m: Move) => levelOk(m, cfg) && !cfg.dislikes.includes(m.id) && allowed(m, cfg.constraints);
  /** When set, picks favour moves that train this Mix group (circuits / progression). */
  let only: MixGroup | undefined;
  const weight = (m: Move, target: number) => {
    if (!ok(m)) return 0;
    let w = 1;
    if (cfg.mix) w *= mixWeight(m, cfg.mix, only);
    else {
      if (focus.some((f) => m.focus.includes(f))) w *= 3.5;
      if (cfg.focus === 'cardio') w *= m.met / 5;
    }
    if (cfg.likes.includes(m.id)) w *= 2.5;
    w *= Math.pow(0.15, used.get(m.id) ?? 0);
    if (segs[segs.length - 1]?.moveId === m.id) w *= 0.02; // never the same move twice in a row
    w *= Math.exp(-Math.abs(m.intensity - target) / 1.6);
    return w;
  };
  const pick = (pool: Move[], target: number) => {
    const m = r.weighted(pool, (x) => weight(x, target));
    if (m) used.set(m.id, (used.get(m.id) ?? 0) + 1);
    return m;
  };
  const name = (m: Move) => moveName(m, { lang: L, sanskrit: false });
  const cueFor = (m: Move, dur: number, side?: 'right' | 'left'): Cue[] => {
    const sideTxt = side ? `, ${ph(side === 'right' ? 'rightSide' : 'leftSide', L)}` : '';
    const full = hasLang(m.cue, L) ? tr(m.cue, L) : ph('keepMoving', L);
    const cues: Cue[] = [];
    if (cfg.instruction === 'full') cues.push({ at: 0, text: `${name(m)}${sideTxt}. ${full}` });
    else if (cfg.instruction === 'least') cues.push({ at: 0, text: `${name(m)}${sideTxt}` });
    else cues.push({ at: 0, text: `${name(m)}${sideTxt}. ${hasLang(m.short, L) ? tr(m.short, L) : ''}`.trim() });
    // standard: after the name, how to do it (as Down Dog's teacher does), if it fits before the halfway call
    const hiit = cfg.discipline === 'hiit' && m.discipline !== 'yoga';
    let free = speakTime(cues[0].text) + 1.5;
    const mid = hiit && cfg.instruction !== 'defaultSilence' && dur >= 30 ? dur / 2 : dur;
    if (cfg.instruction === 'default' && hasLang(m.cue, L) && tr(m.cue, L) !== tr(m.short, L) && dur >= 20 && free + speakTime(full) < Math.min(mid, dur - 5)) {
      cues.push({ at: Math.round(free * 10) / 10, text: full });
      free += speakTime(full) + 1.5;
    }
    if (hiit) {
      // halfway: the call, or (every other move) a push to keep the form
      if (mid < dur && free <= mid) {
        cues.push({ at: mid, text: ph(segs.length % 2 ? 'halfway' : 'keepMoving', L) });
        // and the breath between halfway and the countdown
        if (dur >= 30) cues.push({ at: Math.round((mid + dur - 4) / 2), text: ph('breatheDeep', L) });
      }
      if (dur >= 10) cues.push({ at: dur - 4, text: ph('three', L) });
    } else if (cfg.instruction === 'full' && dur > 30) cues.push({ at: dur * 0.55, text: ph('keepMoving', L) });
    return cues;
  };
  const push = (m: Move, dur: number, phase: string, side?: 'right' | 'left', pre?: string) => {
    const cues = cueFor(m, dur, side);
    // the rest just said how to do it: the start only names it
    const prev = segs[segs.length - 1];
    if (prev?.kind === 'rest' && prev.moveId === m.id && prev.cues.length > 1) cues[0].text = `${name(m)}${side ? `, ${ph(side === 'right' ? 'rightSide' : 'leftSide', L)}` : ''}`;
    if (pre) cues[0].text = `${pre} ${cues[0].text}`;
    segs.push({
      kind: 'move',
      moveId: m.id,
      side,
      duration: Math.round(dur),
      phase,
      intensity: Math.min(1, m.intensity / 5),
      title: name(m),
      cues,
      repSeconds: m.frames.length > 1 ? (cfg.discipline === 'hiit' && m.discipline !== 'yoga' ? [0, 2.2, 1.8, 1.4, 1.1, 0.9][cfg.pace] * hiitTempo(m, phase) : breath * 1.6) * (m.frames.length > 2 ? m.frames.length / 2 : 1) : undefined,
    });
  };
  // the rest names the next move and, with time, says how to do it while the figure shows it
  const restCues = (dur: number, nextM?: Move): Cue[] => {
    if (!nextM) return [{ at: 0, text: ph('rest', L) }];
    const cues: Cue[] = [{ at: 0, text: `${ph('rest', L)}. ${ph('nextUp', L)}: ${name(nextM)}` }];
    const tip = hasLang(nextM.short, L) ? tr(nextM.short, L) : '';
    const at = speakTime(cues[0].text) + 1.5;
    if (tip && cfg.instruction !== 'least' && at + speakTime(tip) < dur - 3) cues.push({ at: Math.round(at * 10) / 10, text: tip });
    return cues;
  };
  const rest = (dur: number, nextM?: Move) =>
    segs.push({
      kind: 'rest',
      moveId: nextM?.id,
      duration: Math.round(dur),
      phase: 'rest',
      intensity: 0.25,
      title: ph('rest', L),
      cues: restCues(dur, nextM),
    });
  const total = () => segs.reduce((a, s) => a + s.duration, 0);
  const yogaMoves = (ids: string[]) => ids.map((id) => YOGA_BY_ID[id]).filter((m) => m && !cfg.dislikes.includes(m.id) && allowed(m, cfg.constraints));

  const wm = { none: 0, standard: 1, extended: 1.8 } as const;
  const stretchOnly = st === 'stretch';
  const fusion = st === 'hiitYoga';
  // fixed minutes win over the proportional default, but never eat more than 40% of the session
  const fixed = (min: number | undefined) => (min === undefined ? undefined : Math.min(min * 60, T * 0.4));
  const warmMul = cfg.warmupStep !== undefined ? PHASE_STEP[cfg.warmupStep] : wm[cfg.warmup];
  const coolMul = cfg.cooldownStep !== undefined ? PHASE_STEP[cfg.cooldownStep] : wm[cfg.cooldown];
  // Down Dog's fusion puts the intensity first: a short yoga warm-up, the HIIT, then a real yoga
  // session (about a third of the practice) to cool down, stretch and recover
  const warmBudget = stretchOnly ? 0 : fixed(cfg.warmupMin) ?? T * (fusion ? 0.1 * Math.max(1, warmMul) : 0.12 * warmMul);
  const coolBudget = stretchOnly ? T : fusion ? Math.max(T * 0.35, fixed(cfg.cooldownMin) ?? 0) : fixed(cfg.cooldownMin) ?? T * 0.1 * coolMul;
  const mainBudget = T - warmBudget - coolBudget;

  // warm-up: low intensity moves (a short yoga flow for the HIIT + Yoga fusion)
  let first = true;
  if (fusion) {
    // a few gentle poses, from the hands and knees up to the feet, ready for the intervals
    const warm = yogaMoves(YOGA_WARMUP.filter((id) => id !== 'tableTop'));
    const d = Math.min(30, Math.max(20, warmBudget / 4));
    for (const m of warm) {
      if (total() >= warmBudget - 10) break;
      const pre = first ? `${ph('welcomeWorkout', L)} ${ph('warmup', L)}.` : undefined;
      if (m.bilateral) {
        push(m, d / 2, 'warmup', 'right', pre);
        push(m, d / 2, 'warmup', 'left');
      } else push(m, d, 'warmup', undefined, pre);
      first = false;
    }
  } else {
    // Down Dog warms up on the feet with easy moves that keep going (marching, arm swings, squats,
    // reaches), 15–20 seconds each — no holds, no getting down to the floor
    const dynamic = lib.filter((m) => m.position === 'standing' && m.frames.length > 1 && !m.tags?.includes('jump') && m.intensity <= 3.4 && !isStretch(m));
    const warmPool = cfg.discipline === 'hiit' && dynamic.filter(ok).length >= 4 ? dynamic : lib.filter((m) => m.intensity <= 3.5);
    while (total() < warmBudget - 10) {
      const m = pick(warmPool, 2.5);
      if (!m) break;
      const d = cfg.discipline === 'hiit' ? 20 : Math.min(45, Math.max(25, warmBudget / 4));
      push(m, d, 'warmup', undefined, first ? `${ph('welcomeWorkout', L)} ${ph('warmup', L)}.` : undefined);
      first = false;
    }
  }

  // main
  const mainStart = total();
  if (stretchOnly) {
    // nothing here: the whole session is the stretching block below
  } else if (cfg.discipline === 'hiit') {
    const tabata = st === 'tabata';
    const work = tabata ? 20 : cfg.workSec;
    const restS = tabata ? 10 : cfg.restSec;
    const perRound = cfg.level >= 3 ? 5 : 4;
    const target = 3 + cfg.level * 0.4;
    /** Down Dog shows the first exercise of a block during a short break before it starts. */
    const intro = tabata ? 40 : 15;
    /** Break between two circuits, naming the first move of the next one. */
    const circuitBreak = 20;
    // groups the Mix asks for: rotations alternate them, progression works them in a fixed order
    const active = cfg.mix ? MIX_GROUPS.filter((g) => cfg.mix![g] > 0) : [];
    // plan all work blocks first, so every rest can announce what comes next
    const plan: { m: Move; round: number; first: boolean }[] = [];
    let t = intro;
    let slot = 0;
    const workLib = lib.filter((m) => !isStretch(m));
    const pickIn = (pool: Move[], tgt: number) => pick(pool, tgt) ?? pick(workLib, tgt);
    const pickGroup = (g: MixGroup | undefined, pool: Move[], tgt: number) => {
      only = g;
      // a move belongs to the group when that group is one of its main ones
      const top = g ? pool.filter((m) => { const w = moveGroups(m); return w[g] > 0.5 && MIX_GROUPS.every((k) => w[k] <= w[g]); }) : pool;
      const own = g ? pool.filter((m) => moveGroups(m)[g] >= 0.5) : pool;
      const m = (top.filter(ok).length >= 3 ? pick(top, tgt) : own.filter(ok).length >= 2 ? pick(own, tgt) : undefined) ?? pickIn(pool, tgt);
      only = undefined;
      return m;
    };
    if (tabata) {
      // Down Dog's tabata: blocks of up to six different moves, 20 on / 10 off, gone through twice,
      // with a longer break (naming the next block) between blocks
      for (let round = 1; round <= 20; round++) {
        const room = Math.floor((mainBudget - t) / ((work + restS) * 2));
        if (room < 2) break;
        const set: Move[] = [];
        for (let i = 0; i < Math.min(6, room); i++) {
          const m = pickGroup(active.length ? active[slot++ % active.length] : undefined, workLib, target + 0.5);
          if (m) set.push(m);
        }
        if (!set.length) break;
        [...set, ...set].forEach((m, i) => plan.push({ m, round, first: i === 0 }));
        t += set.length * 2 * (work + restS) + intro;
      }
    } else if (st === 'progression') {
      // Down Dog's progression: one group at a time, always cardio → legs → upper body → abs → glutes,
      // each worked out with different moves (as many as its share of the Mix) before the next
      const groups = active.length ? active : [...MIX_GROUPS];
      const n = Math.max(0, Math.floor((mainBudget - t) / (work + restS)));
      const wsum = groups.reduce((a, g) => a + (cfg.mix ? cfg.mix[g] : 1), 0);
      const share = groups.map((g) => (n * (cfg.mix ? cfg.mix[g] : 1)) / wsum);
      // every group gets at least one interval when there is room for all of them
      const count = share.map((x) => (n >= groups.length ? Math.max(1, Math.floor(x)) : Math.floor(x)));
      while (count.reduce((a, b) => a + b, 0) > n) count[count.indexOf(Math.max(...count))]--;
      // largest remainders get the intervals still free
      const order = share.map((x, i) => [x - Math.floor(x), i] as const).sort((a, b) => b[0] - a[0]);
      for (let k = 0, left = n - count.reduce((a, b) => a + b, 0); left > 0; k++, left--) count[order[k % order.length][1]]++;
      groups.forEach((g, gi) => {
        for (let i = 0; i < count[gi]; i++) {
          const m = pickGroup(g, workLib, target);
          if (m) plan.push({ m, round: gi + 1, first: i === 0 });
        }
      });
    } else if (st === 'cycles') {
      // Down Dog's circuits: a few complementary moves (alternating the Mix groups) gone through
      // several times — 6 moves twice, 4 three times, 3 four times — then a break before the next
      const zonePool = (round: number) => {
        const z = ZONES[(round - 1) % ZONES.length];
        const p = workLib.filter((m) => zoneOf(m) === z);
        return p.filter(ok).length >= 4 ? p : workLib;
      };
      for (let round = 1; round <= 20; round++) {
        const room = Math.floor((mainBudget - t) / (work + restS));
        if (room < 4) break;
        let k = r.pick([3, 4, 6]);
        let reps = k >= 6 ? 2 : k === 4 ? 3 : 4;
        // the last circuit fits what is left
        while (k * reps > room && reps > 2) reps--;
        while (k * reps > room && k > 2) k--;
        const set: Move[] = [];
        for (let i = 0; i < k; i++) {
          const m = pickGroup(active.length ? active[slot++ % active.length] : undefined, zonePool(round), target);
          if (m) set.push(m);
        }
        if (!set.length) break;
        for (let rep = 0; rep < reps; rep++) set.forEach((m, i) => plan.push({ m, round, first: rep === 0 && i === 0 }));
        t += set.length * reps * (work + restS) + circuitBreak;
      }
    } else {
      // rotations: a new move every interval, never repeated; each round
      // stays in one zone (on the feet, on the hands, on the mat), so the body changes level between
      // rounds, not between every exercise; a zone with too few moves left falls back to all of them
      const zonePool = (round: number) => {
        const z = ZONES[(round - 1) % ZONES.length];
        const p = workLib.filter((m) => zoneOf(m) === z);
        return p.filter(ok).length >= 3 ? p : workLib;
      };
      // Down Dog's rotations spread the Mix groups in proportion to their weight, interleaved so that
      // cardio keeps coming back between strength moves (smooth weighted round-robin), never twice in a row
      const credit = Object.fromEntries(active.map((g) => [g, 0])) as Record<MixGroup, number>;
      const wsum = active.reduce((a, g) => a + cfg.mix![g], 0);
      let lastG: MixGroup | undefined;
      const nextGroup = (): MixGroup | undefined => {
        if (!active.length) return undefined;
        for (const g of active) credit[g] += cfg.mix![g];
        const order = [...active].sort((a, b) => credit[b] - credit[a]);
        const g = order[0] === lastG && order.length > 1 ? order[1] : order[0];
        credit[g] -= wsum;
        return (lastG = g);
      };
      for (let round = 1; round <= 40 && t < mainBudget - (work + restS); round++) {
        let set: Move[] = [];
        const pool = zonePool(round);
        for (let i = 0; i < perRound; i++) {
          // no move is ever repeated in a rotation
          const fresh = pool.filter((m) => !used.has(m.id));
          const m = pickGroup(st === 'circuits' || fusion ? nextGroup() : undefined, fresh.filter(ok).length >= 3 ? fresh : pool, target);
          if (m) set.push(m);
        }
        if (!set.length) break;
        for (let i = 0; i < set.length && t < mainBudget - work; i++) {
          plan.push({ m: set[i], round, first: i === 0 });
          t += work + restS;
        }
      }
    }
    if (plan.length) rest(intro, plan[0].m);
    plan.forEach((p, k) => {
      push(p.m, work, `round${p.round}`, undefined, p.first && (tabata || st === 'cycles') ? `${ph('round', L)} ${p.round}. ${ph('go', L)}` : ph('go', L));
      const nx = plan[k + 1];
      if (st === undefined) rest(restS, nx?.m);
      // a tabata block or a circuit ends with a longer break; the last rest before the cool-down is dropped
      else if (nx) rest(nx.round !== p.round && (tabata || st === 'cycles') ? (tabata ? intro : circuitBreak) : restS, nx.m);
    });
  } else {
    const target = 2.2 + cfg.level * 0.4;
    while (total() - mainStart < mainBudget - 30) {
      const m = pick(lib, target);
      if (!m) break;
      const d = breath * (m.frames.length > 1 ? 10 : 6) * (1 + (cfg.level - 1) * 0.08) * HOLD_STEP[cfg.holdStep ?? 2];
      if (m.bilateral) {
        push(m, d, 'main', 'right');
        push(m, d, 'main', 'left', ph('repeatOther', L));
      } else push(m, d, 'main');
    }
  }

  // cool-down stretches (borrowed from yoga); with a structure they also fill whatever time the main block left
  const coolStart = total();
  const coolOff = cfg.cooldownMin !== undefined ? cfg.cooldownMin === 0 : cfg.cooldownStep !== undefined ? cfg.cooldownStep === 0 : cfg.cooldown === "none";
  const coolTarget = st && (!coolOff || stretchOnly || fusion) ? Math.max(coolBudget, T - coolStart) : coolBudget;
  const longList = stretchOnly || coolTarget > 400;
  let stretches = yogaMoves(r.shuffle(cfg.constraints?.standingOnly ? STANDING_STRETCHES : longList ? LONG_STRETCHES : STRETCHES));
  // Down Dog's yoga (the fusion's second half, the post-workout stretch) goes from the feet to the
  // floor and never gets back up, each pose once, taken in turn from every level so it always reaches the mat
  const flow = (fusion || stretchOnly) && !cfg.constraints?.standingOnly;
  // post-workout: held long enough to let go, not longer (slower pace, longer holds)
  const flowHold = stretchOnly ? Math.max(30, Math.min(60, 25 + (6 - cfg.pace) * 6)) : 40;
  if (flow) {
    let room = Math.max(4, Math.round(coolTarget / flowHold));
    const levels = (stretchOnly ? STRETCH_FLOW : [FUSION_STANDING, ...STRETCH_FLOW.slice(1)]).map((ids) => yogaMoves(r.shuffle(ids)));
    // hips, hamstrings, shoulders and back: each level gives a different area in turn
    const area = (m: Move) => (m.focus ?? []).find((f) => STRETCH_AREAS.includes(f)) ?? 'other';
    const seen = new Set<string>();
    const chosen: Move[] = [];
    for (let k = 0; room > 0 && levels.some((l) => l.length); k++) {
      const l = levels[k % levels.length];
      if (!l.length) continue;
      const i = Math.max(0, l.findIndex((m) => !seen.has(area(m))));
      const [m] = l.splice(i, 1);
      if (chosen.some((c) => c.id === m.id)) continue;
      seen.add(area(m));
      if (seen.size >= STRETCH_AREAS.length) seen.clear();
      chosen.push(m);
      room -= m.bilateral ? 2 : 1;
    }
    stretches = chosen.sort((a, b) => (LEVEL_RANK[a.position] ?? 0) - (LEVEL_RANK[b.position] ?? 0));
  }
  // a flow goes through its poses once, holding each long enough to fill its time; when there are too
  // few (a long session, a Mix that rules many out) each level is gone through again before moving down
  let units = stretches.reduce((a, m) => a + (m.bilateral ? 2 : 1), 0);
  for (let pass = 0; flow && units && units * (stretchOnly ? 75 : 60) < coolTarget && pass < 4; pass++) {
    const once = [...stretches];
    stretches = [...stretches, ...once].sort((a, b) => (LEVEL_RANK[a.position] ?? 0) - (LEVEL_RANK[b.position] ?? 0));
    units *= 2;
  }
  const hold = flow ? Math.max(30, Math.min(stretchOnly ? 75 : 60, coolTarget / Math.max(1, units))) : stretchOnly ? Math.max(30, Math.min(60, 25 + (6 - cfg.pace) * 6)) : Math.max(20, Math.min(40, coolTarget / 4));
  for (let i = 0; stretches.length && total() - coolStart < coolTarget - 10 && ((longList && !flow) || i < stretches.length) && i < 200; i++) {
    const m = stretches[i % stretches.length];
    const pre = i === 0 ? (stretchOnly ? ph('welcomeWorkout', L) : `${ph('cooldown', L)}.`) : undefined;
    // the session must end on time: shorten the last hold(s) to what is left
    const left = Math.max(coolTarget, T - coolStart) - (total() - coolStart);
    const h = Math.min(hold, left / (m.bilateral ? 2 : 1));
    if (h < 12) break;
    if (m.bilateral) {
      push(m, h, 'cooldown', 'right', pre);
      push(m, h, 'cooldown', 'left');
    } else push(m, h, 'cooldown', undefined, pre);
  }

  // fit exactly to T by scaling non-rest segments
  const restSum = segs.filter((s) => s.kind === 'rest').reduce((a, s) => a + s.duration, 0);
  const moveSum = total() - restSum;
  const f = moveSum > 0 ? (T - restSum) / moveSum : 1;
  if (f > 0.5 && f < 1.6 && cfg.discipline === 'pilates') {
    for (const s of segs) if (s.kind !== 'rest') {
      const nd = Math.round(s.duration * f);
      s.cues = s.cues.map((c) => ({ ...c, at: c.at * (nd / s.duration) }));
      s.duration = nd;
    }
  }
  // absorb the remainder in the final stretch so the session lasts exactly what was asked
  const tail = [...segs].reverse().find((x) => x.kind === 'move');
  const drift = T - total();
  if (tail && tail.duration + drift >= 10 && Math.abs(drift) < 120) tail.duration += drift;
  // final relaxation
  if (sav > 0 && !cfg.dislikes.includes('savasana')) push(YOGA_BY_ID.savasana, sav, 'savasana');
  const last = segs[segs.length - 1];
  last?.cues.push({ at: Math.max(0, last.duration - 5), text: ph('wellDone', L) });

  return {
    id: `${cfg.discipline}-${seed}-${Date.now()}`,
    seed,
    createdAt: Date.now(),
    discipline: cfg.discipline,
    variant: st ?? cfg.focus,
    title: cfg.discipline,
    lang: L,
    segments: segs,
    totalSeconds: total(),
    config: cfg,
  };
}
