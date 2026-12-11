import { moveCues, moveName, speakTime, type CueCtx } from './cues';
import { CIRCUIT_COUNT, HALF_LINES, LAST_ROUND, LAST_TEN, NEXT_AGAIN, NEXT_FIRST, PUSH_LINES, REST_LINES, ROUND_LINES, rotate, TO_FEET, TO_FLOOR } from './coach';
import { FITNESS_BY_ID, HIIT, PILATES } from './library/fitness';
import { YOGA_BY_ID } from './library/yoga';
import { allowed, mixWeight, moveGroups, MIX_GROUPS, type Constraints, type HiitStructure, type MixGroup, type MixValues } from './practice';
import { ph, tr, hasLang } from './phrases';
import { Rng } from './rng';
import { gearEquipment, type Cue, type Equipment, type FocusArea, type InstructionLevel, type Lang, type Level, type Move, type Pace, type PhaseLength, type Segment, type Session } from './types';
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
  /** HIIT equipment (Down Dog's "Equipment"): its exercises join the workout and are favoured. */
  equipment?: Equipment;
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
  instruction: 'full',
  lang: 'it',
  likes: [],
  dislikes: [],
});

const STRETCHES = ['uttanasana', 'lowLunge', 'pigeon', 'seatedFold', 'supineTwist', 'child', 'catCow', 'threadNeedle', 'butterfly'];
const LONG_STRETCHES = [...STRETCHES, 'happyBaby', 'lizard', 'headToKnee', 'seatedSideBend', 'sphinx', 'recliningBound', 'kneesToChest', 'prasarita', 'dragon', 'sleepingSwan'];
/**
 * Down Dog's Pilates cool-down: short, on the floor — child's pose or a shoulder stretch lying on the belly
 * (thread the needle), then on the back (happy baby, hips, twists, knees in); a seated stretch now and then.
 */
const PILATES_STRETCHES = ['child', 'threadNeedle', 'happyBaby', 'yx_figuraAQuattroDaSupini', 'supineTwist', 'yx_torsioneConGinocchiaUniteDaSupini', 'kneesToChest', 'butterfly', 'seatedFold'];
/** Down Dog's HIIT cool-down: a few still stretches on the feet, about fifty seconds each. */
const HIIT_STRETCHES = ['x_standingHamstringStretch', 'x_pyramidStretch', 'x_standingQuadStretch', 'x_wideLegFold', 'x_standingSideBodyStretch', 'x_shoulderOpeningForwardFold', 'x_rotatedShoulderStretch', 'x_deepSumoStretch'];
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
/** Spoken start of the Pilates savasana. */
const PILATES_SAVASANA = {
  en: 'Great work. Lie down on your back and hug the knees in to the chest. Take one last deep breath in, then breathe out, let the arms and legs go long and relax completely.',
  it: 'Ottimo lavoro. Sdraiati sulla schiena e abbraccia le ginocchia al petto. Fai un\'ultima inspirazione profonda, poi espira, distendi braccia e gambe e rilassati completamente.',
  es: 'Buen trabajo. Túmbate boca arriba y abraza las rodillas hacia el pecho. Haz una última inhalación profunda, luego exhala, estira brazos y piernas y relájate por completo.',
  fr: 'Beau travail. Allongez-vous sur le dos et serrez les genoux contre la poitrine. Prenez une dernière grande inspiration, puis expirez, allongez les bras et les jambes et relâchez-vous complètement.',
  de: 'Gute Arbeit. Leg dich auf den Rücken und zieh die Knie zur Brust. Atme ein letztes Mal tief ein, dann atme aus, streck Arme und Beine lang und entspann dich ganz.',
  pt: 'Ótimo trabalho. Deite-se de costas e abrace os joelhos junto ao peito. Faça uma última inspiração profunda, depois expire, estenda braços e pernas e relaxe completamente.',
};
/** Pilates moves done lying on the side (Down Dog runs them as a series, one side then the other). */
const SIDE_LYING = /fianco|^sideKick$|^clam$/i;
/** Base positions that open each Pilates block (sitting, on the back, hands and knees, on the belly…). */
export const PILATES_BASE_POSITIONS = new Set(['px_posizioneSeduta', 'px_posizioneSupinaConGinocchiaPiegate', 'px_tavolo', 'px_posizioneProna', 'px_preparazionePosizioneSulFianco', 'px_panca']);
const PILATES_ANCHORS = PILATES_BASE_POSITIONS;
const PILATES_WARM: { anchor: string; positions: Move['position'][]; n: number }[] = [
  { anchor: 'px_posizioneSeduta', positions: ['seated'], n: 3 },
  { anchor: 'px_tavolo', positions: ['kneeling'], n: 3 },
  { anchor: '', positions: ['inverted'], n: 1 },
];
const PILATES_BLOCKS: { anchor: string; positions: Move['position'][]; share: number; side?: boolean }[] = [
  { anchor: 'px_posizioneSeduta', positions: ['seated'], share: 0.1 },
  { anchor: 'px_posizioneSupinaConGinocchiaPiegate', positions: ['supine'], share: 0.14 },
  { anchor: 'px_tavolo', positions: ['kneeling'], share: 0.12 },
  { anchor: 'px_posizioneSupinaConGinocchiaPiegate', positions: ['supine'], share: 0.2 },
  { anchor: 'px_posizioneProna', positions: ['prone'], share: 0.1 },
  { anchor: 'px_preparazionePosizioneSulFianco', positions: [], share: 0.24, side: true },
  { anchor: 'px_panca', positions: ['armBalance', 'inverted'], share: 0.1 },
];

/** Order of the zones round after round: back on the feet between floor blocks, as Down Dog does. */
const ZONES = ['stand', 'hands', 'stand', 'mat'] as const;

export function generateFitness(cfg: FitnessConfig, seed: number): Session {
  const r = new Rng(seed);
  const L = cfg.lang;
  const st = cfg.structure;
  const base = cfg.discipline === 'hiit' ? HIIT : PILATES;
  const equip = cfg.equipment ?? 'none';
  /** Equipment exercises only with that equipment; the chair moves only with the chair. */
  const gearOf = (m: Move) => (m.gear ? gearEquipment(m.gear) : m.prop === 'chair' ? 'chair' : undefined);
  const equipOk = (m: Move) => { const g = gearOf(m); return !g || g === equip; };
  const fits = (m: Move) => equipOk(m) && allowed(m, cfg.constraints) && levelOk(m, cfg) && !cfg.dislikes.includes(m.id);
  // strict filters (only standing, no wrists…) can leave very few moves: borrow compatible ones from the other library
  const lib = base.filter(fits).length >= 5 ? base : [...base, ...(base === HIIT ? PILATES : HIIT).filter(fits)];
  // (Down Dog's Pilates adds its savasana, two minutes by default, after the length chosen: 20 minutes
  // last 22; the HIIT keeps it inside)
  const pilSav = cfg.discipline === 'pilates' && !st;
  const sav = pilSav ? Math.min((cfg.savasanaMin ?? 2) * 60, 15 * 60) : Math.min((cfg.savasanaMin ?? 0) * 60, Math.max(5, cfg.minutes) * 60 * 0.3);
  // everything below fits the time before savasana
  const T = Math.max(5, cfg.minutes) * 60 - (pilSav ? 0 : sav);
  const segs: Segment[] = [];
  const breath = PACE_BREATH_SECONDS[cfg.pace];
  const used = new Map<string, number>();
  const focus = FOCUS_MAP[cfg.focus];
  const ok = (m: Move) => equipOk(m) && levelOk(m, cfg) && !cfg.dislikes.includes(m.id) && allowed(m, cfg.constraints);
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
    // with equipment chosen, most of the workout uses it (as in Down Dog)
    if (equip !== 'none' && gearOf(m) === equip) w *= 5;
    w *= Math.pow(0.15, used.get(m.id) ?? 0);
    if (segs[segs.length - 1]?.moveId === m.id) w *= 0.02; // never the same move twice in a row
    w *= Math.exp(-Math.abs(m.intensity - target) / 1.6);
    return w;
  };
  /** Set during the work block: with equipment chosen, most picks come from its exercises (as in Down Dog). */
  let equipPool: Move[] = [];
  const pick = (pool: Move[], target: number) => {
    const share = equip === 'chair' ? 0.85 : 0.7;
    const own = equipPool.length && r.chance(share) ? r.weighted(equipPool, (x) => weight(x, target)) : undefined;
    const m = own ?? r.weighted(pool, (x) => weight(x, target));
    if (m) used.set(m.id, (used.get(m.id) ?? 0) + 1);
    return m;
  };
  const name = (m: Move) => moveName(m, { lang: L, sanskrit: false });
  const said: CueCtx = { seen: new Map() };
  const cueFor = (m: Move, dur: number, side?: 'right' | 'left', pre?: string): Cue[] => {
    // Pilates and the yoga poses of a workout are taught like a yoga class (cues.ts)
    if (!(cfg.discipline === 'hiit' && m.discipline !== 'yoga')) return moveCues(m, dur, { lang: L, instruction: cfg.instruction, sanskrit: false, breathSec: breath }, side, false, pre, said);
    const sideTxt = side ? `, ${ph(side === 'right' ? 'rightSide' : 'leftSide', L)}` : '';
    const full = hasLang(m.cue, L) ? tr(m.cue, L) : ph('keepMoving', L);
    const cues: Cue[] = [];
    if (cfg.instruction === 'least') cues.push({ at: 0, text: `${name(m)}${sideTxt}` });
    else cues.push({ at: 0, text: `${name(m)}${sideTxt}. ${hasLang(m.short, L) ? tr(m.short, L) : ''}`.trim() });
    // after the name, how to do it (as Down Dog's teacher does), if it fits before the halfway call
    let free = speakTime(cues[0].text) + 1.5;
    const mid = cfg.instruction !== 'defaultSilence' && dur >= 30 ? dur / 2 : dur;
    if (cfg.instruction !== 'least' && hasLang(m.cue, L) && tr(m.cue, L) !== tr(m.short, L) && dur >= 20 && free + speakTime(full) < Math.min(mid, dur - 5)) {
      cues.push({ at: Math.round(free * 10) / 10, text: full });
      free += speakTime(full) + 1.5;
    }
    {
      // halfway, then a push or two (a different one every exercise), the last ten seconds and the countdown
      const k = segs.filter((x) => x.kind === 'move').length;
      if (mid < dur && free <= mid) {
        const half = tr(HALF_LINES[k % HALF_LINES.length], L);
        cues.push({ at: mid, text: half });
        const lastTen = dur >= 30 ? dur - 10 : dur - 4;
        let at = mid + speakTime(half) + 4;
        for (const line of rotate(PUSH_LINES, k).slice(0, cfg.instruction === 'full' ? 2 : 0).map((x) => tr(x, L))) {
          if (at + speakTime(line) > lastTen - 1.5) break;
          cues.push({ at: Math.round(at * 10) / 10, text: line });
          at += speakTime(line) + 5;
        }
        if (dur >= 30 && k % 2 === 0) cues.push({ at: dur - 10, text: tr(LAST_TEN, L) });
      }
      if (dur >= 10) cues.push({ at: dur - 4, text: ph('three', L) });
    }
    return cues;
  };
  let lastPos: string | undefined;
  const push = (m: Move, dur: number, phase: string, side?: 'right' | 'left', pre?: string) => {
    const hiitMove = cfg.discipline === 'hiit' && m.discipline !== 'yoga';
    const cues = cueFor(m, dur, side, pre);
    // the rest just said how to do it: the start only names it
    const prev = segs[segs.length - 1];
    if (hiitMove && prev?.kind === 'rest' && prev.moveId === m.id && prev.cues.length > 1) cues[0].text = `${name(m)}${side ? `, ${ph(side === 'right' ? 'rightSide' : 'leftSide', L)}` : ''}`;
    if (pre && hiitMove) cues[0].text = `${pre} ${cues[0].text}`;
    // getting down to the mat or back up, said as the exercise starts
    if (cfg.discipline === 'hiit' && m.discipline !== 'yoga' && lastPos && cfg.instruction !== 'least') {
      const floor = (p: string) => p !== 'standing';
      if (floor(m.position) !== floor(lastPos)) cues[0].text += ` ${tr(floor(m.position) ? TO_FLOOR : TO_FEET, L)}`;
    }
    lastPos = m.position;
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
    const k = segs.length;
    const again = segs.some((x) => x.kind === 'move' && x.moveId === nextM.id);
    const next = `${tr((again ? NEXT_AGAIN : NEXT_FIRST)[k % 2], L)}: ${name(nextM)}`;
    // a short rest just names what comes; a longer one breathes first, then announces it and says how
    const cues: Cue[] = [];
    let at = 0;
    if (dur >= 15 && cfg.instruction !== 'least') {
      const line = tr(REST_LINES[k % REST_LINES.length], L);
      cues.push({ at: 0, text: line });
      at = speakTime(line) + 2;
    }
    cues.push({ at: Math.round(at * 10) / 10, text: cues.length ? next : `${ph('rest', L)}. ${next}` });
    at += speakTime(cues[cues.length - 1].text) + 1.5;
    const tip = hasLang(nextM.short, L) ? tr(nextM.short, L) : '';
    if (tip && !again && cfg.instruction !== 'least' && at + speakTime(tip) < dur - 3) cues.push({ at: Math.round(at * 10) / 10, text: tip });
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
  // (Down Dog's short Pilates has no warm-up: from the seated breath straight into the work)
  const pilShort = pilSav && cfg.minutes < 15 && cfg.warmupMin === undefined && (cfg.warmupStep ?? 2) <= 2;
  const warmBudget = stretchOnly || pilShort ? 0 : fixed(cfg.warmupMin) ?? T * (fusion ? 0.1 * Math.max(1, warmMul) : 0.12 * warmMul);
  // (its cool-down is a minute or two on the floor: about 6% of the practice)
  const coolBudget = stretchOnly ? T : fusion ? Math.max(T * 0.35, fixed(cfg.cooldownMin) ?? 0) : fixed(cfg.cooldownMin) ?? T * (pilSav ? 0.065 : 0.1) * coolMul;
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
  } else if (cfg.discipline === 'pilates' && !cfg.constraints?.standingOnly) {
    // Down Dog's Pilates warms up sitting (body circles, head tilts, rotations), then on the hands and
    // knees (puppy, cat, wrists, hips) and ends with the calves in down dog: each part opens with its base position
    const d = Math.min(40, Math.max(20, warmBudget / 8));
    for (const part of PILATES_WARM) {
      if (total() >= warmBudget - 10) break;
      const anchor = FITNESS_BY_ID[part.anchor];
      const pool = lib.filter((m) => ok(m) && part.positions.includes(m.position) && m.intensity <= 2.2 && !PILATES_ANCHORS.has(m.id) && !SIDE_LYING.test(m.id));
      const picks: Move[] = [];
      for (let i = 0; i < part.n; i++) {
        const m = pick(pool.filter((x) => !picks.includes(x)), 1.5);
        if (m) picks.push(m);
      }
      if (!picks.length) continue;
      if (anchor && ok(anchor)) push(anchor, Math.min(15, d), 'warmup', undefined, first ? `${ph('welcomeWorkout', L)} ${ph('warmup', L)}.` : undefined);
      for (const m of picks) {
        const pre = first && !(anchor && ok(anchor)) ? `${ph('welcomeWorkout', L)} ${ph('warmup', L)}.` : undefined;
        if (m.bilateral) {
          push(m, d * 0.7, 'warmup', 'right', pre);
          push(m, d * 0.7, 'warmup', 'left', ph('repeatOther', L));
        } else push(m, d, 'warmup', undefined, pre);
        first = false;
      }
      first = false;
    }
  } else {
    // Down Dog warms up on the feet with easy moves that keep going (marching, arm swings, squats,
    // reaches), 15–20 seconds each — no holds, no getting down to the floor
    const dynamic = lib.filter((m) => !gearOf(m) && m.position === 'standing' && m.frames.length > 1 && !m.tags?.includes('jump') && m.intensity <= 3.4 && !isStretch(m));
    const warmPool = cfg.discipline === 'hiit' && dynamic.filter(ok).length >= 4 ? dynamic : lib.filter((m) => !gearOf(m) && m.intensity <= 3.5);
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
    // groups the Mix asks for: rotations alternate them, progression works them in a fixed order
    const active = cfg.mix ? MIX_GROUPS.filter((g) => cfg.mix![g] > 0) : [];
    // plan all work blocks first, so every rest can announce what comes next
    const plan: { m: Move; round: number; first: boolean }[] = [];
    let t = intro;
    let slot = 0;
    const workLib = lib.filter((m) => !isStretch(m));
    equipPool = equip === 'none' ? [] : workLib.filter((m) => gearOf(m) === equip && ok(m));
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
      t = 0;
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
        t += set.length * reps * (work + restS) + 5 + 4 * set.length;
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
    /**
     * Down Dog opens each circuit with a preview: "let's start your circuit", then every move of it
     * shown for a few seconds in order ("first move", "second move", …).
     */
    const preview = (round: number) => {
      const ms = [...new Map(plan.filter((x) => x.round === round).map((x) => [x.m.id, x.m])).values()];
      const ords = ph('moveOrd', L).split('|');
      segs.push({ kind: 'rest', moveId: ms[0]?.id, duration: 5, phase: 'rest', intensity: 0.25, preview: true, title: ph('startCircuit', L), cues: [{ at: 0, text: `${ph('startCircuit', L)}. ${tr(CIRCUIT_COUNT, L).replace('{n}', String(ms.length))}` }] });
      ms.forEach((m, i) =>
        segs.push({ kind: 'rest', moveId: m.id, duration: 4, phase: 'rest', intensity: 0.25, preview: true, title: ords[i] ?? ph('nextUp', L), cues: [{ at: 0, text: `${ords[i] ?? ph('nextUp', L)}: ${name(m)}` }] }),
      );
    };
    if (plan.length) {
      if (st === 'cycles') preview(plan[0].round);
      else rest(intro, plan[0].m);
    }
    const lastRound = Math.max(...plan.map((x) => x.round));
    plan.forEach((p, k) => {
      const go = p.first && (tabata || st === 'cycles') ? `${ph('round', L)} ${p.round}. ${ph('go', L)}` : ph('go', L);
      const lead = p.first && p.round > plan[0].round && cfg.instruction !== 'least' ? `${tr(p.round === lastRound ? LAST_ROUND : ROUND_LINES[p.round % ROUND_LINES.length], L)} ` : '';
      push(p.m, work, `round${p.round}`, undefined, `${lead}${go}`);
      const nx = plan[k + 1];
      if (st === undefined) rest(restS, nx?.m);
      // a tabata block or a circuit ends with a longer break; the last rest before the cool-down is dropped
      else if (nx && nx.round !== p.round && st === 'cycles') preview(nx.round);
      else if (nx) rest(nx.round !== p.round && tabata ? intro : restS, nx.m);
    });
  } else {
    const target = 2.2 + cfg.level * 0.4;
    // (Down Dog's Pilates keeps each exercise about 30 to 45 seconds a side)
    const pil = cfg.discipline === 'pilates';
    const holdOf = (m: Move) => breath * (m.frames.length > 1 ? (pil ? 7 : 10) : 6) * (1 + (cfg.level - 1) * (pil ? 0.05 : 0.08)) * HOLD_STEP[cfg.holdStep ?? 2];
    if (cfg.discipline === 'pilates' && !cfg.constraints?.standingOnly) {
      // Down Dog's Pilates works one position at a time — sitting, hands and knees, on the back, on the
      // belly, on the side, plank — each block opening with its base position. The side-lying series is
      // done whole on one side, then whole on the other.
      const wsum = PILATES_BLOCKS.reduce((a, b) => a + b.share, 0);
      for (const blk of PILATES_BLOCKS) {
        // short practices: as many blocks as fit, in order
        const left = mainBudget - (total() - mainStart);
        if (left < 40) break;
        const budget = Math.min((mainBudget * blk.share) / wsum, left);
        const pool = lib.filter(
          (m) => ok(m) && !isStretch(m) && !PILATES_ANCHORS.has(m.id) && (blk.side ? SIDE_LYING.test(m.id) : blk.positions.includes(m.position) && !SIDE_LYING.test(m.id)),
        );
        if (pool.length < 2) continue;
        const picks: Move[] = [];
        let t = 0;
        // (the side series runs twice: its time per side is half the block)
        const room = blk.side ? budget / 2 : budget;
        while (t < room * 0.85 && picks.length < 12) {
          const fresh = pool.filter((x) => !picks.includes(x) && !used.has(x.id));
          const m = pick(fresh.length ? fresh : pool.filter((x) => !picks.includes(x)), target);
          if (!m) break;
          const d = holdOf(m) * (m.bilateral && !blk.side ? 2 : 1);
          if (picks.length && t + d > room * 1.15) break;
          if (!picks.length && d * (blk.side ? 2 : 1) > left * 1.1) break;
          picks.push(m);
          t += d;
        }
        if (!picks.length) continue;
        const anchor = FITNESS_BY_ID[blk.anchor];
        const opening = (side?: 'right' | 'left', pre?: string) => {
          if (!anchor || !ok(anchor)) return;
          // (with no warm-up the class opens here: a welcome and a few breaths to switch the core on)
          const start = total() === 0;
          push(anchor, start ? Math.max(25, breath * 5) : Math.max(10, breath * 2), 'main', side, start ? `${ph('welcomeWorkout', L)}${pre ? ' ' + pre : ''}` : pre);
        };
        if (blk.side) {
          for (const side of ['right', 'left'] as const) {
            opening(side, side === 'left' ? ph('repeatOther', L) : undefined);
            for (const m of picks) push(m, holdOf(m), 'main', m.bilateral ? side : undefined);
          }
        } else {
          // (Down Dog does the one-sided exercises of a block on the right first, then the two-sided ones,
          // then the same one-sided ones on the left: bird dog right, knee to triceps, bird dog left)
          opening();
          const one = picks.filter((m) => m.bilateral), both = picks.filter((m) => !m.bilateral);
          for (const m of one) push(m, holdOf(m), 'main', 'right');
          for (const m of both) push(m, holdOf(m), 'main');
          one.forEach((m, k) => push(m, holdOf(m), 'main', 'left', k === 0 ? ph('repeatOther', L) : undefined));
        }
      }
    }
    // (whatever time is left after the Pilates blocks stays in the last block's position)
    const lastPos = cfg.discipline === 'pilates' ? (segs[segs.length - 1]?.moveId ? FITNESS_BY_ID[segs[segs.length - 1].moveId!]?.position : undefined) : undefined;
    const filler = lastPos ? lib.filter((m) => m.position === lastPos && !SIDE_LYING.test(m.id) && !isStretch(m) && !PILATES_ANCHORS.has(m.id)) : [];
    while (total() - mainStart < mainBudget - 30) {
      const m = pick(filler.filter(ok).length >= 2 ? filler : lib, target);
      if (!m) break;
      const d = breath * (m.frames.length > 1 ? 10 : 6) * (1 + (cfg.level - 1) * 0.08) * HOLD_STEP[cfg.holdStep ?? 2];
      if (m.bilateral) {
        push(m, d, 'main', 'right');
        push(m, d, 'main', 'left', ph('repeatOther', L));
      } else push(m, d, 'main');
    }
  }

  equipPool = [];
  // cool-down stretches (borrowed from yoga); with a structure they also fill whatever time the main block left
  const coolStart = total();
  const coolOff = cfg.cooldownMin !== undefined ? cfg.cooldownMin === 0 : cfg.cooldownStep !== undefined ? cfg.cooldownStep === 0 : cfg.cooldown === "none";
  const coolTarget = st && (!coolOff || stretchOnly || fusion) ? Math.max(coolBudget, T - coolStart) : coolBudget;
  const longList = stretchOnly || coolTarget > 400;
  let stretches = yogaMoves(r.shuffle(cfg.constraints?.standingOnly ? STANDING_STRETCHES : longList ? LONG_STRETCHES : STRETCHES));
  const hiitCool = cfg.discipline === 'hiit' && !fusion && !stretchOnly;
  if (hiitCool) {
    const hs = HIIT_STRETCHES.map((id) => FITNESS_BY_ID[id]).filter((m): m is Move => !!m && ok(m));
    if (hs.length >= 3) stretches = r.shuffle(hs);
  }
  // Pilates stays on the mat to the end: the floor stretches go from the hands and knees down to the
  // back (one-sided ones first, as a series per side below), never back up to stand
  if (cfg.discipline === 'pilates' && !cfg.constraints?.standingOnly) {
    // (Down Dog's Pilates cool-down is seated, then lying on the back to the end)
    const low = yogaMoves(r.shuffle(PILATES_STRETCHES));
    const floor = stretches.filter((m) => m.position !== 'standing');
    if (low.length >= 4) stretches = longList ? [...low, ...floor.filter((m) => !low.includes(m) && m.position !== 'kneeling')] : low;
    else if (floor.length >= 3) stretches = floor;
    stretches.sort((a, b) => (LEVEL_RANK[a.position] ?? 0) - (LEVEL_RANK[b.position] ?? 0) || Number(!!b.bilateral) - Number(!!a.bilateral));
  }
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
  const hold = hiitCool ? Math.max(30, Math.min(55, coolTarget / 3)) : flow ? Math.max(30, Math.min(stretchOnly ? 75 : 60, coolTarget / Math.max(1, units))) : stretchOnly ? Math.max(30, Math.min(60, 25 + (6 - cfg.pace) * 6)) : Math.max(20, Math.min(40, coolTarget / 4));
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

  // Down Dog's Pilates cool-down takes the one-sided stretches as a series: all of them on the right,
  // then all of them on the left (pigeon, lizard, half frog… then the same on the other leg)
  // (Down Dog's post-workout stretch does the same, in chains of up to four poses)
  if (cfg.discipline === 'pilates' || stretchOnly) {
    const cs = segs.findIndex((x) => x.phase === 'cooldown');
    if (cs >= 0) {
      const cool = segs.splice(cs);
      const pairs: Segment[][] = [];
      for (let i = 0; i < cool.length; i++) {
        const a = cool[i], b = cool[i + 1];
        if (a.side === 'right' && b?.side === 'left' && b.moveId === a.moveId) pairs.push([a, b]), i++;
        else pairs.push([a]);
      }
      const posOf = (g: Segment[]) => (g[0].moveId ? YOGA_BY_ID[g[0].moveId]?.position ?? FITNESS_BY_ID[g[0].moveId]?.position : undefined);
      const out: Segment[] = [];
      for (let i = 0; i < pairs.length; ) {
        let j = i;
        while (j < pairs.length && pairs[j].length === 2 && posOf(pairs[j]) === posOf(pairs[i]) && (!stretchOnly || j - i < 4)) j++;
        if (j - i >= 2) {
          const run = pairs.slice(i, j);
          const lefts = run.map((g) => g[1]);
          for (const l of lefts) l.cues = l.cues.map((c) => ({ ...c, text: c.text.replace(`${ph('repeatOther', L)} `, '') }));
          lefts[0].cues[0] = { ...lefts[0].cues[0], text: `${ph('repeatOther', L)} ${lefts[0].cues[0].text}` };
          out.push(...run.map((g) => g[0]), ...lefts);
          i = j;
        } else out.push(...pairs[i++]);
      }
      segs.push(...out);
    }
  }

  // fit exactly to T by scaling non-rest segments
  // (the short base positions between Pilates blocks keep their length)
  const fixedSeg = (s: Segment) => s.kind === 'rest' || (!!s.moveId && PILATES_ANCHORS.has(s.moveId));
  const restSum = segs.filter(fixedSeg).reduce((a, s) => a + s.duration, 0);
  const moveSum = total() - restSum;
  const f = moveSum > 0 ? (T - restSum) / moveSum : 1;
  if (f > 0.5 && f < 1.6 && cfg.discipline === 'pilates') {
    for (const s of segs) if (!fixedSeg(s)) {
      const nd = Math.round(s.duration * f);
      s.cues = s.cues.map((c) => ({ ...c, at: c.at * (nd / s.duration) }));
      s.duration = nd;
    }
  }
  // absorb the remainder in the final stretch so the session lasts exactly what was asked
  const tail = [...segs].reverse().find((x) => x.kind === 'move');
  const drift = T - total();
  if (tail && tail.duration + drift >= 10 && Math.abs(drift) < 120) tail.duration += drift;
  else if (cfg.discipline === 'pilates' && drift) {
    // (a short last stretch cannot take it: spread it over the exercises, a second at a time)
    const flex = segs.filter((x) => x.kind === 'move' && !fixedSeg(x) && x.duration > 15);
    for (let k = 0, left = Math.round(drift); left && flex.length && k < 10000; k++) {
      const x = flex[k % flex.length];
      const d = Math.sign(left);
      x.cues = x.cues.map((c) => ({ ...c, at: c.at * ((x.duration + d) / x.duration) }));
      x.duration += d;
      left -= d;
    }
  }
  // final relaxation
  if (sav > 0 && !cfg.dislikes.includes('savasana')) {
    push(YOGA_BY_ID.savasana, sav, 'savasana');
    // (Down Dog's Pilates savasana: lie back, hug the knees, a last breath, then silence until the wake-up)
    if (pilSav) {
      const sv = segs[segs.length - 1];
      sv.cues = [
        { at: 0, text: tr(PILATES_SAVASANA, L) },
        ...(sav >= 60 ? [{ at: sav - 28, text: ph('wakeUp', L) }] : []),
        { at: Math.max(sav - 8, 1), text: ph('namaste', L) },
      ];
    }
  }
  const last = segs[segs.length - 1];
  if (!(pilSav && last?.phase === 'savasana')) last?.cues.push({ at: Math.max(0, last.duration - 5), text: ph('wellDone', L) });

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
