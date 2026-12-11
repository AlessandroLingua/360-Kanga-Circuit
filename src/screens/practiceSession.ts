import { generateFitness } from '../engine/fitness';
import { generateMeditation, generateNidra } from '../engine/mind';
import { categoryOf, disciplineOf, isPracticeType, MED_GOAL_OF, MIX_PRESETS, pilatesMix, practiceOfEntry, surpriseOfDay, usesTheme, yogaBoostFocus, yogaModeOf, yogaStyleOf, type HiitStructure, type PracticeType, isFocusBoost, CHAIR_LEG_MOVES } from '../engine/practice';
import type { Pace, Session, Level, YogaMode } from '../engine/types';
import { generateYoga, type YogaConfig } from '../engine/yoga';
import { setState, type AppState } from '../store/store';
import { snapshot } from '../store/presets';

export const RANGE: Record<ReturnType<typeof disciplineOf>, [number, number]> = { hiit: [5, 60], pilates: [5, 60], yoga: [5, 90], meditation: [3, 60] };
/** Length range of one practice: Yoga Nidra needs at least 8 minutes for its stages. */
export const rangeOf = (type: PracticeType): [number, number] => (type === 'nidra' ? [8, 90] : RANGE[disciplineOf(type)]);

/** The selected practice; older saves stored a whole discipline ('yoga' / 'meditation') instead of a catalog entry. */
export function currentType(s: AppState): PracticeType {
  const t = s.practice.type as string;
  if (isPracticeType(t)) return t;
  if (t === 'yoga') return isPracticeType(s.yoga.style) ? s.yoga.style : 'vinyasa';
  if (t === 'meditation') return practiceOfEntry('meditation', s.meditation.goal);
  return 'hiitAny';
}

export function minutesOf(s: AppState, type: PracticeType) {
  const d = disciplineOf(type);
  if (d === 'yoga') return type === 'nidra' ? s.nidra.minutes : s.yoga.minutes;
  return s[d].minutes;
}
export function setMinutes(type: PracticeType, v: number) {
  const d = disciplineOf(type);
  setState((s) => {
    if (d === 'yoga') return type === 'nidra' ? { nidra: { ...s.nidra, minutes: v } } : { yoga: { ...s.yoga, minutes: v } };
    return { [d]: { ...s[d], minutes: v } } as Partial<AppState>;
  });
}

/** Store the practice and align the yoga style / meditation goal its settings screen shows. */
export function selectPractice(type: PracticeType) {
  setState((s) => {
    const c = categoryOf(type);
    const style = yogaStyleOf(type);
    if (disciplineOf(type) === 'yoga' && style) return { practice: { ...s.practice, type }, yoga: { ...s.yoga, style } };
    if (c === 'meditation') return { practice: { ...s.practice, type }, meditation: { ...s.meditation, goal: MED_GOAL_OF[type as keyof typeof MED_GOAL_OF] } };
    return { practice: { ...s.practice, type } };
  });
}

const PRESET = (id: string) => MIX_PRESETS.find((p) => p.id === id)!;

/** Build the session for the current practice settings. */
export function buildPractice(s: AppState, seed: number): Session {
  const type = currentType(s);
  const { mix, constraints } = s.practice;
  const { lang, likes, dislikes } = s;
  const cat = disciplineOf(type);
  let session: Session;
  if (cat === 'yoga') {
    session = type === 'nidra'
      ? generateNidra(s.nidra.minutes, s.nidra.sleep, lang, seed)
      : generateYoga({ ...s.yoga, style: yogaStyleOf(type) ?? 'vinyasa', ...yogaFocus(s), ...yogaOverrides(s, type), lang, likes, dislikes: type === 'chairYoga' && s.practice.boostsYoga?.includes('chairNoLegs') ? [...dislikes, ...CHAIR_LEG_MOVES] : dislikes }, seed);
  } else if (cat === 'meditation') {
    const cfg = { ...s.meditation, lang, guidance: s.meditation.guidance ?? 2, theme: usesTheme(type) ? s.practice.medTheme ?? 'any' : ('none' as const) };
    if (type === 'medBreathRest' || type === 'medSleepBreath') {
      // breathing first, then a guided meditation (relaxation or sleep)
      const b = Math.max(1, Math.round(cfg.minutes * 0.4));
      const a = generateMeditation({ ...cfg, goal: 'breath', minutes: b, pattern: type === 'medSleepBreath' ? 'calm' : cfg.pattern }, seed);
      const z = generateMeditation({ ...cfg, goal: type === 'medSleepBreath' ? 'sleep' : 'stress', minutes: Math.max(1, cfg.minutes - b) }, seed + 1);
      session = { ...z, segments: [...a.segments, ...z.segments], totalSeconds: a.totalSeconds + z.totalSeconds };
    } else session = generateMeditation({ ...cfg, goal: MED_GOAL_OF[type as keyof typeof MED_GOAL_OF] }, seed);
  } else if (cat === 'pilates') {
    const fixed = type === 'pilatesCore' ? PRESET('coreDay').mix : type === 'pilatesGlutes' ? PRESET('perfectGlutes').mix : undefined;
    session = generateFitness({ ...s.pilates, discipline: 'pilates', lang, likes, dislikes, structure: type === 'yogaPilates' ? 'hiitYoga' : undefined, mix: fixed ?? pilatesMix(s.practice.boostsPilates ?? []) }, seed);
  } else {
    const structure = type === 'hiitAny' ? surpriseOfDay() : (type as HiitStructure);
    session = generateFitness({ ...s.hiit, discipline: 'hiit', lang, likes, dislikes, structure, mix: structure === 'stretch' ? undefined : mix, constraints: structure === 'stretch' ? undefined : constraints }, seed);
  }
  // the journal, "Recent" and "Most used" key on the catalog entry
  return { ...session, variant: type, snap: snapshot(s) };
}

/** Highest level and pace a practice allows (the engine clamps to them; the settings hide the rest). */
export function yogaCaps(type: PracticeType): { level: Level; pace: Pace } {
  if (type === 'wakeUp') return { level: 5, pace: 2 };
  switch (yogaModeOf(type)) {
    case 'somatic':
      return { level: 5, pace: 2 };
    case 'chair':
    case 'prenatal':
      return { level: 5, pace: 3 };
    case 'postnatal':
      return { level: 3, pace: 3 };
    default:
      return { level: 5, pace: 5 };
  }
}

/** Final rest of the modes that do not lie in savasana: default minutes and slider maximum. */
export const MODE_REST: Partial<Record<YogaMode, { def: number; max: number }>> = {
  standing: { def: 1, max: 2 },
  chair: { def: 2, max: 4 },
  prenatal: { def: 3, max: 10 },
};
/** Final-rest minutes of a yoga practice: its own setting for those modes, else the shared Savasana. */
export function restMinutesOf(y: YogaConfig, mode: YogaMode | undefined) {
  const r = mode && MODE_REST[mode];
  return r ? Math.min(y.restMin?.[mode!] ?? r.def, r.max) : y.savasanaMin;
}

/**
 * Per-practice adjustments of the yoga settings. `mode` is always set (undefined for plain styles)
 * so a mode never leaks from one practice into another through s.yoga.
 */
function yogaOverrides(s: AppState, type: PracticeType): Partial<YogaConfig> {
  const mode = yogaModeOf(type);
  const caps = yogaCaps(type);
  const capped = { mode, wake: type === 'wakeUp', pace: Math.min(s.yoga.pace, caps.pace) as Pace, level: Math.min(s.yoga.level, caps.level) as Level, savasanaMin: restMinutesOf(s.yoga, mode) };
  // Down Dog's wake-up yoga: a longer warm-up and a shorter cool-down than the plain vinyasa
  // Down Dog's previous-version flows: the same vinyasa, shaped by what each one promises
  if (type === 'cardioFlow') return { ...capped, pace: Math.max(capped.pace, 4) as Pace, level: Math.max(capped.level, 2) as Level };
  if (type === 'flexFlow') return { ...capped, holdStep: Math.max(s.yoga.holdStep ?? 2, 4) };
  if (type === 'quickFlow') return { ...capped, warmup: 'none', warmupStep: 0, cooldown: 'none', cooldownStep: 0 };
  if (type === 'noWarmup') return { ...capped, warmup: 'none', warmupStep: 0 };
  if (type === 'wakeUp') return { ...capped, warmup: 'extended', warmupStep: Math.max(s.yoga.warmupStep ?? 2, 3), cooldownStep: Math.min(s.yoga.cooldownStep ?? 2, 1) };
  return capped;
}

/** "Incrementa" areas become the yoga engine's primary / secondary focus. */
function yogaFocus(s: AppState) {
  // the chair adaptations are not focus areas: they only narrow the pool (see buildPractice)
  const b = (s.practice.boostsYoga ?? []).filter(isFocusBoost);
  if (!b.length) return {};
  return { focusPrimary: yogaBoostFocus(b[0]), focusSecondary: b[1] ? yogaBoostFocus(b[1]) : ('none' as const) };
}
