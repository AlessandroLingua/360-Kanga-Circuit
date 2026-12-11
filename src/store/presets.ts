import { disciplineOf, isPracticeType, MIX_PRESETS, practiceOfEntry, type PracticeType } from '../engine/practice';
import type { Lang } from '../engine/types';
import type { AppState, HistoryEntry } from './store';

/**
 * Down Dog's presets: a saved combination of practice settings (type, level, boosts or Mix, voice,
 * music, instructions, phases, holds, pace, final rest). A preset never fixes the length — that is
 * chosen each time — and never changes the normal settings: it only shapes the practice it starts.
 */
export interface PresetSnap {
  yoga: AppState['yoga'];
  nidra: AppState['nidra'];
  pilates: AppState['pilates'];
  hiit: AppState['hiit'];
  meditation: AppState['meditation'];
  practice: Omit<AppState['practice'], 'type'>;
  audio: Pick<AppState['audio'], 'teacherIdx' | 'genre'>;
}
export interface Preset {
  id: string;
  /** Own name; recommended presets name themselves through `nameKey`. */
  name: string;
  type: PracticeType;
  snap: PresetSnap;
  createdAt: number;
}

/** The current settings, as a preset would keep them. */
export function snapshot(s: AppState): PresetSnap {
  const { type: _t, ...practice } = s.practice;
  return {
    yoga: s.yoga,
    nidra: s.nidra,
    pilates: s.pilates,
    hiit: s.hiit,
    meditation: s.meditation,
    practice,
    audio: { teacherIdx: s.audio.teacherIdx, genre: s.audio.genre },
  };
}

/** The state a preset's practice is built from: the preset's settings, the length picked now. */
export function presetState(s: AppState, p: Pick<Preset, 'type' | 'snap'>, minutes: number): AppState {
  const d = disciplineOf(p.type);
  const merged: AppState = {
    ...s,
    yoga: { ...s.yoga, ...p.snap.yoga },
    nidra: { ...s.nidra, ...p.snap.nidra },
    pilates: { ...s.pilates, ...p.snap.pilates },
    hiit: { ...s.hiit, ...p.snap.hiit },
    meditation: { ...s.meditation, ...p.snap.meditation },
    practice: { ...s.practice, ...p.snap.practice, type: p.type },
    audio: { ...s.audio, ...p.snap.audio },
  };
  if (d === 'yoga') return p.type === 'nidra' ? { ...merged, nidra: { ...merged.nidra, minutes } } : { ...merged, yoga: { ...merged.yoga, minutes } };
  return { ...merged, [d]: { ...merged[d], minutes } } as AppState;
}

/** Length a preset opens with: the length last used for its kind of practice. */
export function presetMinutes(s: AppState, type: PracticeType) {
  const d = disciplineOf(type);
  if (d === 'yoga') return type === 'nidra' ? s.nidra.minutes : s.yoga.minutes;
  return s[d].minutes;
}

/** Length the snapshot was taken with (a history entry's planned minutes). */
export function snapMinutes(p: Pick<Preset, 'type' | 'snap'>) {
  const d = disciplineOf(p.type);
  if (d === 'yoga') return p.type === 'nidra' ? p.snap.nidra.minutes : p.snap.yoga.minutes;
  return p.snap[d].minutes;
}

/** Two presets are the same when they would build the same practice. */
const sig = (p: Pick<Preset, 'type' | 'snap'>) => {
  const d = disciplineOf(p.type);
  const own = d === 'yoga' ? (p.type === 'nidra' ? p.snap.nidra : { ...p.snap.yoga, minutes: 0 }) : { ...p.snap[d], minutes: 0 };
  return JSON.stringify([p.type, own, p.snap.practice, p.snap.audio]);
};
export const samePreset = (a: Pick<Preset, 'type' | 'snap'>, b: Pick<Preset, 'type' | 'snap'>) => sig(a) === sig(b);

/** Saving a preset equal to one already saved keeps a single copy (as Down Dog merges them). */
export function withPreset(list: Preset[], p: Preset): Preset[] {
  return [p, ...list.filter((x) => x.id !== p.id && !samePreset(x, p))];
}

/** Suggestions from the latest practices that recorded their settings, newest first, no duplicates. */
export function suggestedFromHistory(history: HistoryEntry[], max = 8): (Preset & { entry: HistoryEntry })[] {
  const out: (Preset & { entry: HistoryEntry })[] = [];
  for (const h of history) {
    if (!h.snap) continue;
    const type = isPracticeType(h.variant) ? h.variant : practiceOfEntry(h.discipline, h.variant);
    const p = { id: `h-${h.id}`, name: '', type, snap: h.snap, createdAt: new Date(h.date).getTime(), entry: h };
    if (out.some((x) => samePreset(x, p))) continue;
    out.push(p);
    if (out.length >= max) break;
  }
  return out;
}

type Six = [string, string, string, string, string, string];
const LANGS: Lang[] = ['it', 'en', 'es', 'fr', 'de', 'pt'];
export const pickName = (row: Six, lang: Lang) => row[Math.max(0, LANGS.indexOf(lang))] ?? row[1];

/** Kanga's own suggestions: a practice type and the few settings that make it what its name says. */
export const RECOMMENDED: { id: string; name: Six; type: PracticeType; edit: (s: PresetSnap) => PresetSnap }[] = [
  {
    id: 'rec-glutes', type: 'powerFlow',
    name: ['Flusso per glutei forti', 'Strong glutes flow', 'Flujo para glúteos fuertes', 'Flow fessiers toniques', 'Flow für starke Gesäßmuskeln', 'Fluxo para glúteos fortes'],
    edit: (s) => ({ ...s, yoga: { ...s.yoga, level: 1 }, practice: { ...s.practice, boostsYoga: ['glutes'] }, audio: { ...s.audio, genre: 'altBeats' } }),
  },
  {
    id: 'rec-psoas', type: 'gentle',
    name: ['Psoas in dolcezza', 'Gentle psoas release', 'Psoas con suavidad', 'Psoas en douceur', 'Sanft zum Psoas', 'Psoas com suavidade'],
    edit: (s) => ({ ...s, yoga: { ...s.yoga, level: 1 }, practice: { ...s.practice, boostsYoga: ['hipFlexors'] }, audio: { ...s.audio, genre: 'pianoStrings' } }),
  },
  {
    id: 'rec-morning-breath', type: 'medBreathRest',
    name: ['Respiro del mattino', 'Morning breath', 'Respiración de la mañana', 'Souffle du matin', 'Morgenatem', 'Respiração da manhã'],
    edit: (s) => ({ ...s, audio: { ...s.audio, genre: 'nature' } }),
  },
  {
    id: 'rec-core-cardio', type: 'yogaPilates',
    name: ['Core e cardio in flusso', 'Core and cardio flow', 'Core y cardio en flujo', 'Centre et cardio en flow', 'Core und Cardio im Flow', 'Core e cardio em fluxo'],
    edit: (s) => ({ ...s, practice: { ...s.practice, boostsPilates: ['aerobic', 'upperAbs'] }, audio: { ...s.audio, genre: 'electronic' } }),
  },
  {
    id: 'rec-desk', type: 'standingStretch',
    name: ['Pausa in piedi per anche e petto', 'Standing break for hips and chest', 'Pausa de pie para caderas y pecho', 'Pause debout hanches et poitrine', 'Pause im Stehen für Hüfte und Brust', 'Pausa em pé para quadris e peito'],
    edit: (s) => ({ ...s, practice: { ...s.practice, boostsYoga: ['hips', 'chestShoulders'] }, audio: { ...s.audio, genre: 'acoustic' } }),
  },
  {
    id: 'rec-wake', type: 'wakeUp',
    name: ['Risveglio con energia', 'Energising wake-up', 'Despertar con energía', 'Réveil énergisant', 'Energiegeladenes Aufwachen', 'Despertar com energia'],
    edit: (s) => ({ ...s, practice: { ...s.practice, boostsYoga: ['backbends'] }, audio: { ...s.audio, genre: 'lofi' } }),
  },
  {
    id: 'rec-tabata', type: 'tabata',
    name: ['Tabata a tutto corpo', 'Full-body tabata', 'Tabata de cuerpo completo', 'Tabata corps entier', 'Ganzkörper-Tabata', 'Tabata de corpo inteiro'],
    edit: (s) => {
      const mix = MIX_PRESETS.find((m) => m.id === 'fullBody') ?? MIX_PRESETS[0];
      return { ...s, practice: { ...s.practice, mixId: mix.id, mix: { ...mix.mix }, constraints: { ...(mix.constraints ?? {}) } }, audio: { ...s.audio, genre: 'hipHop' } };
    },
  },
  {
    id: 'rec-yin-sleep', type: 'yin',
    name: ['Yin della sera', 'Evening yin', 'Yin de la noche', 'Yin du soir', 'Abend-Yin', 'Yin da noite'],
    edit: (s) => ({ ...s, yoga: { ...s.yoga, savasanaMin: 5 }, practice: { ...s.practice, boostsYoga: ['lowerBack'] }, audio: { ...s.audio, genre: 'ambient' } }),
  },
];
export const recommendedPreset = (r: (typeof RECOMMENDED)[number], s: AppState, lang: Lang): Preset => ({
  id: r.id,
  name: pickName(r.name, lang),
  type: r.type,
  snap: r.edit(snapshot(s)),
  createdAt: 0,
});

// ───────── names for suggested presets ─────────
// Down Dog names each suggestion after what the practice is like ("a gentle recovery", "a jump
// circuit") rather than repeating the type. Ours: a noun from the practice type and an adjective
// from how hard the settings make it. Every noun is masculine, so the adjectives agree in each language.
type Noun = 'flow' | 'release' | 'core' | 'circuit' | 'cycle' | 'climb' | 'tabata' | 'fusion' | 'stretch' | 'blend' | 'breath' | 'sleep' | 'calm' | 'walk';
const NOUN: Record<Noun, Six> = {
  flow: ['Flusso', 'Flow', 'Flujo', 'Flow', 'Flow', 'Fluxo'],
  release: ['Rilascio', 'Unwind', 'Descanso', 'Relâchement', 'Ausgleich', 'Descanso'],
  core: ['Core', 'Core', 'Core', 'Gainage', 'Kern', 'Core'],
  circuit: ['Circuito', 'Circuit', 'Circuito', 'Circuit', 'Zirkel', 'Circuito'],
  cycle: ['Giro', 'Rotation', 'Ciclo', 'Cycle', 'Durchgang', 'Ciclo'],
  climb: ['Crescendo', 'Build', 'Crescendo', 'Crescendo', 'Aufbau', 'Crescendo'],
  tabata: ['Tabata', 'Tabata', 'Tabata', 'Tabata', 'Tabata', 'Tabata'],
  fusion: ['Mix yoga', 'Yoga mix', 'Mix de yoga', 'Mix yoga', 'Yoga-Mix', 'Mix de yoga'],
  stretch: ['Allungamento', 'Stretch', 'Estiramiento', 'Étirement', 'Stretch', 'Alongamento'],
  blend: ['Allenamento', 'Workout', 'Entrenamiento', 'Entraînement', 'Mix', 'Treino'],
  breath: ['Respiro', 'Breath', 'Respiro', 'Souffle', 'Atem', 'Respiro'],
  sleep: ['Sonno', 'Sleep', 'Sueño', 'Sommeil', 'Schlaf', 'Sono'],
  calm: ['Momento di Calma', 'Pause', 'Momento de Calma', 'Répit', 'Ruhemoment', 'Momento de Calma'],
  walk: ['Cammino', 'Walk', 'Paseo', 'Pas', 'Gang', 'Passeio'],
};
const nounOf = (t: PracticeType): Noun => {
  if (t === 'circuits') return 'circuit';
  if (t === 'cycles') return 'cycle';
  if (t === 'progression') return 'climb';
  if (t === 'tabata') return 'tabata';
  if (t === 'hiitYoga') return 'fusion';
  if (t === 'stretch' || t === 'standingStretch') return 'stretch';
  if (t === 'hiitAny') return 'blend';
  if (t === 'medSleep' || t === 'medSleepBreath' || t === 'nidra') return 'sleep';
  if (t === 'breathwork' || t === 'medBreathRest') return 'breath';
  if (t === 'medWalking') return 'walk';
  if (t === 'medGuided') return 'calm';
  if (disciplineOf(t) === 'pilates') return 'core';
  if (['restorative', 'yin', 'somatic', 'chairYoga', 'restorativeV1', 'yinV1', 'prenatalRestorative', 'postnatalRestorative'].includes(t)) return 'release';
  return 'flow';
};
/** Six steps from softest to hardest; meditation always takes the first. */
const ADJ: Six[] = [
  ['Sereno', 'Serene', 'Sereno', 'Serein', 'Ruhiger', 'Sereno'],
  ['Dolce', 'Gentle', 'Suave', 'Doux', 'Sanfter', 'Suave'],
  ['Agile', 'Nimble', 'Ágil', 'Agile', 'Lockerer', 'Ágil'],
  ['Costante', 'Steady', 'Constante', 'Régulier', 'Stetiger', 'Constante'],
  ['Potente', 'Powerful', 'Potente', 'Puissant', 'Kraftvoller', 'Potente'],
  ['Esplosivo', 'Explosive', 'Explosivo', 'Explosif', 'Explosiver', 'Explosivo'],
];
function intensityOf(type: PracticeType, snap: PresetSnap): number {
  const d = disciplineOf(type);
  const n = nounOf(type);
  if (d === 'meditation' || n === 'sleep') return 0;
  if (n === 'release' || n === 'stretch') return 1;
  if (d === 'pilates') return Math.min(5, Math.max(1, snap.pilates.level));
  if (d === 'hiit') {
    const h = snap.hiit;
    const r = h.regions ? (h.regions.upper + h.regions.lower + h.regions.core) / 3 : h.level - 1;
    const dense = h.workSec >= h.restSec * 3 ? 1 : 0;
    return Math.min(5, Math.max(2, Math.round(r) + 2 + dense));
  }
  return Math.min(5, Math.max(1, snap.yoga.level + (snap.yoga.pace >= 4 ? 1 : 0)));
}
/** Title case as in Down Dog: "Gentle Flow" in English and German, "Flusso Dolce" in the Romance languages. */
export function practiceName(type: PracticeType, snap: PresetSnap, lang: Lang): string {
  const noun = pickName(NOUN[nounOf(type)], lang);
  const adj = pickName(ADJ[intensityOf(type, snap)], lang);
  return lang === 'en' || lang === 'de' ? `${adj} ${noun}` : `${noun} ${adj}`;
}
