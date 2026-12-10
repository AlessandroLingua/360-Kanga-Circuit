import { moveCues, moveName } from './cues';
import { YOGA, YOGA_BY_ID } from './library/yoga';
import { ph, tr } from './phrases';
import { Rng } from './rng';
import {
  FOCUS_AREAS,
  PACE_BREATH_SECONDS,
  type FocusArea,
  type InstructionLevel,
  type L10n,
  type Lang,
  type Level,
  type Move,
  type Pace,
  type PhaseLength,
  type Position,
  type Segment,
  type Session,
  type YogaMode,
  type YogaStyle,
} from './types';

export interface YogaConfig {
  style: YogaStyle;
  minutes: number;
  savasanaMin: number;
  warmup: PhaseLength;
  cooldown: PhaseLength;
  level: Level;
  pace: Pace;
  focusPrimary: FocusArea | 'auto' | 'none';
  focusSecondary: FocusArea | 'none';
  instruction: InstructionLevel;
  sanskrit: boolean;
  lang: Lang;
  likes: string[];
  dislikes: string[];
  /** Yoga Nidra only: end asleep, without the wake-up section. */
  nidraSleep?: boolean;
  /** 0 (none) … 4 (super extended), 2 = default; replaces `warmup` / `cooldown` when set. */
  warmupStep?: number;
  cooldownStep?: number;
  /** 0 (shortest holds) … 4 (longest), 2 = default. */
  holdStep?: number;
  /**
   * Practice modifier on top of `style` (power flow, somatic, standing only, chair, prenatal,
   * postnatal). Not a user setting: buildPractice sets it from the practice type every time, so a
   * value never leaks from one practice into another; absent = the plain style.
   */
  mode?: YogaMode;
  /**
   * Final-rest minutes of the modes that rest standing, on the chair or sitting supported (see
   * REST_DEFAULT in practiceSession), kept apart from the Savasana minutes the other practices share.
   */
  restMin?: Partial<Record<YogaMode, number>>;
}

/** Phase-length multiplier and hold multiplier for each 0…4 step of the settings sliders. */
export const PHASE_STEP = [0, 0.5, 1, 1.8, 2.6];
export const HOLD_STEP = [0.6, 0.8, 1, 1.3, 1.6];

export const DEFAULT_YOGA: YogaConfig = {
  style: 'vinyasa',
  minutes: 30,
  savasanaMin: 3,
  warmup: 'standard',
  cooldown: 'standard',
  level: 2,
  pace: 3,
  focusPrimary: 'auto',
  focusSecondary: 'none',
  instruction: 'default',
  sanskrit: false,
  lang: 'it',
  likes: [],
  dislikes: [],
};

type Phase = 'centering' | 'warmup' | 'salutations' | 'standing' | 'floor' | 'cooldown';

const SPLIT: Record<Exclude<YogaStyle, 'nidra'>, Record<Phase, number>> = {
  vinyasa: { centering: 0.04, warmup: 0.12, salutations: 0.18, standing: 0.38, floor: 0.16, cooldown: 0.12 },
  hatha: { centering: 0.05, warmup: 0.12, salutations: 0.06, standing: 0.37, floor: 0.25, cooldown: 0.15 },
  gentle: { centering: 0.06, warmup: 0.18, salutations: 0, standing: 0.26, floor: 0.32, cooldown: 0.18 },
  ashtanga: { centering: 0.03, warmup: 0, salutations: 0.27, standing: 0.33, floor: 0.27, cooldown: 0.1 },
  sunSalutation: { centering: 0.05, warmup: 0.06, salutations: 0.72, standing: 0.07, floor: 0, cooldown: 0.1 },
  yin: { centering: 0.06, warmup: 0.06, salutations: 0, standing: 0, floor: 0.78, cooldown: 0.1 },
  restorative: { centering: 0.08, warmup: 0, salutations: 0, standing: 0, floor: 0.82, cooldown: 0.1 },
};

/** Phase split of the practice modes, replacing the style's own (0 removes a phase). */
const MODE_SPLIT: Partial<Record<YogaMode, Record<Phase, number>>> = {
  power: { centering: 0.03, warmup: 0.08, salutations: 0.2, standing: 0.5, floor: 0.11, cooldown: 0.08 },
  somatic: { centering: 0.08, warmup: 0.12, salutations: 0, standing: 0, floor: 0.68, cooldown: 0.12 },
  standing: { centering: 0.05, warmup: 0.15, salutations: 0.1, standing: 0.55, floor: 0, cooldown: 0.15 },
  chair: { centering: 0.06, warmup: 0.2, salutations: 0, standing: 0, floor: 0.6, cooldown: 0.14 },
  hot26: { centering: 0.03, warmup: 0, salutations: 0, standing: 0.5, floor: 0.47, cooldown: 0 },
};

/**
 * Hot 26: always the same series, each pose twice (the second set shorter) — standing poses first,
 * then the floor, with a short rest lying down between floor poses, closing with a seated breath.
 */
const HOT26_STANDING = ['yx_stiramentoLateraleInPiedi', 'chair', 'eagle', 'yx_ginocchioSollevato', 'dancer', 'warrior3', 'prasarita', 'triangle', 'pyramid', 'tree'];
const HOT26_FLOOR = ['kneesToChest', 'cobra', 'locust', 'yx_locustaConBacinoSollevato', 'bow', 'saddle', 'child', 'camel', 'yx_posizioneDelBambinoConBracciaLungoIFianchi', 'headToKnee', 'seatedTwist'];

function hot26Sequence(b: Builder) {
  const set = (id: string, phase: Phase, second: boolean) => {
    const m = YOGA_BY_ID[id];
    if (!m) return;
    const d = b.breath * (second ? 4 : 6);
    if (m.bilateral) {
      b.add(m, d, phase, { side: 'right' });
      b.add(m, d, phase, { side: 'left', pre: ph('repeatOther', b.cfg.lang) });
    } else b.add(m, d, phase);
  };
  // a breath of rest between the two sets: standing in mountain, on the floor lying down (or in child's pose when kneeling)
  const pause = (id: string, phase: Phase) => {
    const kneel = YOGA_BY_ID[id]?.position === 'kneeling';
    const r = phase === 'standing' ? 'tadasana' : kneel ? 'child' : 'savasana';
    if (r !== id) b.add(r, b.breath * 2, phase, { flex: false });
  };
  for (const id of HOT26_STANDING) {
    set(id, 'standing', false);
    pause(id, 'standing');
    set(id, 'standing', true);
  }
  b.add('savasana', b.breath * 8, 'floor');
  HOT26_FLOOR.forEach((id, i) => {
    set(id, 'floor', false);
    pause(id, 'floor');
    set(id, 'floor', true);
    // a short rest on the back between floor poses (not between the kneeling ones at the end)
    if (i < 6) b.add('savasana', b.breath * 3, 'floor', { flex: false });
  });
  b.add('easySeat', b.breath * 6, 'floor');
}

const POS_ORDER: Position[] = ['standing', 'armBalance', 'kneeling', 'prone', 'seated', 'inverted', 'supine'];
const ALL_POS: Position[] = POS_ORDER;
/**
 * The warm-up climbs instead (as on Down Dog): on from the seated centering, then lying, onto the
 * hands and knees, and up to the feet for the salutations — never back down to sit in between.
 */
const WARM_ORDER: Position[] = ['seated', 'supine', 'prone', 'kneeling', 'inverted', 'armBalance', 'standing'];

// ───────── practice modes: which poses each one may use ─────────
/** Down dog variants allowed in pregnancy (hips up, belly free, short holds). */
const DOG_FAMILY = new Set(['downDog', 'yx_caneInGiu', 'yx_caneInGiuMovimentoNelCane']);
/** Twists that open away from the belly instead of closing over it. */
const OPEN_TWISTS = new Set(['threadNeedle', 'yx_filoNellaCrunaNelTavolo', 'yx_tavoloConBraccioSollevato', 'yx_rotazioneDelBustoDaSeduti']);
const DEEP_BACKBENDS = new Set([
  'wheel', 'bow', 'camel', 'upDog', 'dancer', 'yx_ballerino', 'saddle', 'yx_mezzaSellaReclinata', 'yx_mezzoArco', 'locust', 'yx_locustaConBacinoSollevato',
  'yx_cammelloConLeManiNelleTaschePosteriori', 'yx_mezzoCammelloConLeManiNelleTaschePosteriori',
]);
const FULL_INVERSIONS = new Set(['headstand', 'shoulderStand', 'plow', 'dolphin']);
/** Strong abdominal work: planks, boats, crunches and leg lowering lying on the back. */
const INTENSE_CORE = new Set([
  'boat', 'plank', 'forearmPlank', 'sidePlank', 'chaturanga', 'crow', 'yx_vinyasa', 'yx_deadBugDaSupini', 'yx_camminataDaSupini', 'yx_camminataAlternataDaSupini',
  'yx_ginocchiaUniteDaSupini', 'yx_aperturaDelleGambeDaSupiniConSollevamento', 'yx_oscillazioneDelleGambeDaSupini', 'yx_rotazioneDellaCavigliaDaSupini', 'yx_bastoneConSollevamentoDelTallone',
]);
const intenseCore = (m: Move) =>
  INTENSE_CORE.has(m.id) || /crunch|barca|plank|panca/i.test(m.id) ||
  (m.focus.includes('core') && (m.intensity >= 3 || ((m.position === 'supine' || m.position === 'seated') && m.intensity >= 1.8)));
/** Belly-loading moves the focus tags miss: knee-to-nose crunches on all fours, reverse tables. */
const PRENATAL_LOADED = /ginocchioAlNaso|ginocchioAlTricipite|spintaConUnaGamba|tavoloInvertito/i;
/** Standing stretch: stretching shapes only, no strength pulses or hard balances. */
const STRETCH_FOCUS: FocusArea[] = ['flexibility', 'hamstrings', 'hipOpeners', 'hipFlexors', 'shoulders', 'spineMobility', 'chestOpening', 'neckUpperBack'];
const standingStretchOk = (m: Move) =>
  m.intensity <= 3 && m.focus.some((f) => STRETCH_FOCUS.includes(f)) && !/impulsi|affondiDiCortesia/i.test(m.id) && !(m.focus.includes('balance') && m.level >= 3);
/** Standing poses that start from the floor, out of place in an all-standing practice. */
const NOT_STANDING_ONLY = new Set(['yx_camminareConIPiediVersoLeMani']);
/** Standing balances that stay safe in pregnancy (low, easy to step out of). */
const SAFE_BALANCE = new Set(['tree', 'yx_alberoConPiedeSulPolpaccio', 'highLunge', 'yx_ginocchioSollevato']);
/** Rebuilding poses favoured after birth: pelvic tilts, bridges, cat-cow, gentle hip openers. */
const POSTNATAL_FAVOURITES = new Set([
  'bridge', 'catCow', 'yx_gattoEMucca', 'yx_gattoEMuccaDaSeduti', 'kneesToChest', 'yx_posizioneSupinaConGinocchiaPiegate', 'boundAngle', 'butterfly', 'yx_figuraAQuattroDaSupini',
  'happyBaby', 'child', 'yx_estensioneDegliArtiOppostiAlternatiInTavolo', 'yx_cerchiConIFianchiATavolo', 'recliningBound', 'yx_angoloLegatoDaSupini',
]);
const PRENATAL_FAVOURITES = new Set(['catCow', 'yx_gattoEMucca', 'goddess', 'malasana', 'boundAngle', 'butterfly', 'warrior2', 'child', 'yx_cerchiConIFianchiATavolo', 'yx_cavallo', 'yx_stella', 'tree']);

/** Whether a practice mode admits a pose (independent of style, level and likes). */
export function yogaModeAllows(m: Move, mode: YogaMode | undefined): boolean {
  if (mode === 'chair') return m.prop === 'chair';
  if (m.prop === 'chair') return false;
  if (m.tags?.includes('jump') && (mode === 'prenatal' || mode === 'postnatal')) return false;
  switch (mode) {
    case 'standing':
      return m.position === 'standing' && !NOT_STANDING_ONLY.has(m.id);
    case 'somatic':
      // slow body awareness: no core drills, no deep backbends
      return ['supine', 'seated', 'kneeling', 'prone'].includes(m.position) && m.intensity <= 2.2 &&
        !intenseCore(m) && !DEEP_BACKBENDS.has(m.id) && !(m.focus.includes('core') && m.frames.length > 1);
    case 'prenatal':
      if (m.position === 'prone' || m.position === 'armBalance') return false;
      if (m.position === 'inverted' && !DOG_FAMILY.has(m.id)) return false;
      // catalog moves often lack the 'twists' tag: their names say it
      if ((m.focus.includes('twists') || /torsione|ruotat/i.test(m.id)) && !OPEN_TWISTS.has(m.id)) return false;
      if (PRENATAL_LOADED.test(m.id)) return false;
      if (m.focus.includes('balance') && m.level >= 2 && m.position === 'standing' && !SAFE_BALANCE.has(m.id)) return false;
      return !DEEP_BACKBENDS.has(m.id) && !FULL_INVERSIONS.has(m.id) && !intenseCore(m) && m.intensity <= 4;
    case 'postnatal':
      if (m.position === 'armBalance') return false;
      if (m.position === 'inverted' && !DOG_FAMILY.has(m.id)) return false;
      if (m.focus.includes('balance') && m.level >= 3) return false;
      if (/ginocchioAlNaso|ginocchioAlTricipite/i.test(m.id)) return false;
      return !DEEP_BACKBENDS.has(m.id) && !FULL_INVERSIONS.has(m.id) && !intenseCore(m) && m.intensity <= 3;
    default:
      return true;
  }
}

/** Chair-seated rest pose (chair yoga centering and final rest): 'chairSeat', else the calmest chair pose. */
const chairRest = (): Move =>
  YOGA_BY_ID.chairSeat ?? YOGA.find((m) => m.prop === 'chair' && m.frames.length === 1 && m.intensity <= 1.2) ?? YOGA.find((m) => m.prop === 'chair') ?? YOGA_BY_ID.easySeat;
/** Final rest pose of each mode: never lying down for standing / chair, reclined (or on the side) when pregnant. */
export function yogaRestMove(mode: YogaMode | undefined): Move {
  if (mode === 'standing') return YOGA_BY_ID.tadasana;
  if (mode === 'chair') return chairRest();
  if (mode === 'prenatal') return YOGA_BY_ID.wallSupportedRest;
  return YOGA_BY_ID.savasana;
}

/** Whether a yoga practice (base style + mode) may pick a pose at this level; used by the engine and the pose lists. */
export function yogaAllows(m: Move, cfg: { style: YogaStyle; mode?: YogaMode; level: Level; dislikes?: string[] }): boolean {
  if (m.id === 'savasana' || m.id === yogaRestMove(cfg.mode).id) return false;
  if (cfg.dislikes?.includes(m.id)) return false;
  if (m.level > cfg.level) return false;
  if (!yogaModeAllows(m, cfg.mode)) return false;
  // (flow steps of the standing half salutation only need yogaModeAllows)
  if (cfg.mode === 'standing' && !standingStretchOk(m)) return false;
  // long passive holds after birth: not on the belly
  if (cfg.mode === 'postnatal' && cfg.style === 'restorative' && m.position === 'prone') return false;
  if (cfg.mode === 'chair') return true;
  const st: YogaStyle[] =
    cfg.mode === 'somatic' ? ['gentle', 'restorative', 'yin'] : cfg.style === 'sunSalutation' ? ['sunSalutation', 'vinyasa'] : [cfg.style];
  return !!m.styles?.some((s) => st.includes(s));
}
/** Every pose a yoga practice may pick (style + mode + level), e.g. for "view all poses" and the pool count. */
export const yogaPool = (cfg: { style: YogaStyle; mode?: YogaMode; level: Level; dislikes?: string[] }) => YOGA.filter((m) => yogaAllows(m, cfg));

/** Spoken intro of the final rest for the modes that do not lie down in savasana. */
const REST_INTRO: Partial<Record<YogaMode, L10n>> = {
  standing: {
    en: 'Final rest, standing. Let the arms hang, soften the knees and close the eyes if you feel steady. Simply feel the body breathing.',
    it: 'Riposo finale, in piedi. Lascia pendere le braccia, ammorbidisci le ginocchia e chiudi gli occhi se ti senti stabile. Senti semplicemente il corpo che respira.',
    es: 'Descanso final, de pie. Deja colgar los brazos, suaviza las rodillas y cierra los ojos si te sientes estable. Siente simplemente cómo respira el cuerpo.',
    fr: 'Repos final, debout. Laissez pendre les bras, détendez les genoux et fermez les yeux si vous vous sentez stable. Sentez simplement le corps qui respire.',
    de: 'Abschlussruhe im Stehen. Lass die Arme hängen, lockere die Knie und schließe die Augen, wenn du sicher stehst. Spüre einfach, wie der Körper atmet.',
    pt: 'Descanso final, em pé. Deixe os braços soltos, suavize os joelhos e feche os olhos se estiver estável. Apenas sinta o corpo respirando.',
  },
  chair: {
    en: 'Final rest on the chair. Feet flat, hands resting on the thighs, let the back lean on the chair. Close the eyes and let the body grow heavy.',
    it: 'Riposo finale sulla sedia. Piedi ben appoggiati, mani sulle cosce, lascia che la schiena si appoggi alla sedia. Chiudi gli occhi e lascia il corpo diventare pesante.',
    es: 'Descanso final en la silla. Pies apoyados, manos sobre los muslos, deja que la espalda se apoye en la silla. Cierra los ojos y deja que el cuerpo pese.',
    fr: "Repos final sur la chaise. Pieds à plat, mains sur les cuisses, laissez le dos s'appuyer sur la chaise. Fermez les yeux et laissez le corps devenir lourd.",
    de: 'Abschlussruhe auf dem Stuhl. Füße flach, Hände auf den Oberschenkeln, lehne den Rücken an den Stuhl. Schließe die Augen und lass den Körper schwer werden.',
    pt: 'Descanso final na cadeira. Pés apoiados, mãos sobre as coxas, deixe as costas se apoiarem na cadeira. Feche os olhos e deixe o corpo pesar.',
  },
  prenatal: {
    en: 'Final relaxation. Sit back against a wall or on stacked cushions, chest raised, hands on the belly. If you prefer, lie on your left side with a pillow between the knees. Let the support carry you and breathe easily.',
    it: 'Rilassamento finale. Siediti con la schiena appoggiata alla parete o a dei cuscini, il petto sollevato, le mani sulla pancia. Se preferisci, sdraiati sul fianco sinistro con un cuscino tra le ginocchia. Lascia che il sostegno ti porti e respira con facilità.',
    es: 'Relajación final. Siéntate con la espalda apoyada en la pared o en cojines, el pecho elevado, las manos sobre el vientre. Si lo prefieres, túmbate sobre el lado izquierdo con un cojín entre las rodillas. Deja que el apoyo te sostenga y respira con calma.',
    fr: "Relaxation finale. Asseyez-vous le dos contre un mur ou sur des coussins, la poitrine surélevée, les mains sur le ventre. Si vous préférez, allongez-vous sur le côté gauche avec un coussin entre les genoux. Laissez le support vous porter et respirez tranquillement.",
    de: 'Endentspannung. Setz dich mit dem Rücken an eine Wand oder auf gestapelte Kissen, die Brust erhöht, die Hände auf dem Bauch. Wenn du magst, leg dich auf die linke Seite mit einem Kissen zwischen den Knien. Lass dich tragen und atme leicht.',
    pt: 'Relaxamento final. Sente-se com as costas apoiadas na parede ou em almofadas, o peito elevado, as mãos sobre a barriga. Se preferir, deite-se sobre o lado esquerdo com uma almofada entre os joelhos. Deixe o apoio sustentá-la e respire com calma.',
  },
};
/** Return from a rest that was not lying flat. */
const REST_RETURN: L10n = {
  en: 'Slowly deepen the breath, move the fingers and toes, and open the eyes when you are ready.',
  it: 'Lentamente approfondisci il respiro, muovi le dita delle mani e dei piedi e apri gli occhi quando sei pronto.',
  es: 'Profundiza lentamente la respiración, mueve los dedos de manos y pies y abre los ojos cuando estés listo.',
  fr: 'Approfondissez lentement la respiration, bougez les doigts et les orteils et ouvrez les yeux quand vous êtes prêt.',
  de: 'Vertiefe langsam den Atem, bewege Finger und Zehen und öffne die Augen, wenn du bereit bist.',
  pt: 'Aprofunde lentamente a respiração, mexa os dedos das mãos e dos pés e abra os olhos quando estiver pronto.',
};
/** Body-awareness prompts spoken during the long somatic holds. */
const SOMATIC_CUES: L10n[] = [
  {
    en: 'Move slowly enough to feel every detail. Notice where the movement begins.',
    it: 'Muoviti abbastanza piano da sentire ogni dettaglio. Nota dove nasce il movimento.',
    es: 'Muévete tan despacio que puedas sentir cada detalle. Observa dónde empieza el movimiento.',
    fr: 'Bougez assez lentement pour sentir chaque détail. Remarquez où commence le mouvement.',
    de: 'Bewege dich so langsam, dass du jedes Detail spürst. Bemerke, wo die Bewegung beginnt.',
    pt: 'Mova-se devagar o bastante para sentir cada detalhe. Note onde o movimento começa.',
  },
  {
    en: 'Scan the body from the inside. Where is it easy, where is there holding?',
    it: "Esplora il corpo dall'interno. Dove c'è facilità, dove c'è tensione?",
    es: 'Recorre el cuerpo desde dentro. ¿Dónde hay facilidad, dónde hay tensión?',
    fr: "Explorez le corps de l'intérieur. Où est-ce facile, où y a-t-il de la tension ?",
    de: 'Spüre den Körper von innen. Wo ist es leicht, wo hältst du fest?',
    pt: 'Percorra o corpo por dentro. Onde está fácil, onde há tensão?',
  },
  {
    en: 'Let the floor take your weight. Each exhale, release a little more into it.',
    it: "Lascia che il pavimento prenda il tuo peso. A ogni espirazione, affidati un po' di più.",
    es: 'Deja que el suelo reciba tu peso. Con cada exhalación, suelta un poco más.',
    fr: 'Laissez le sol prendre votre poids. À chaque expiration, abandonnez-vous un peu plus.',
    de: 'Lass den Boden dein Gewicht tragen. Gib mit jedem Ausatmen ein wenig mehr ab.',
    pt: 'Deixe o chão receber o seu peso. A cada expiração, entregue um pouco mais.',
  },
  {
    en: 'Make the movement smaller, then a little bigger. Follow what feels good.',
    it: "Rendi il movimento più piccolo, poi un po' più ampio. Segui ciò che ti fa stare bene.",
    es: 'Haz el movimiento más pequeño, luego un poco más amplio. Sigue lo que se siente bien.',
    fr: 'Rendez le mouvement plus petit, puis un peu plus ample. Suivez ce qui fait du bien.',
    de: 'Mach die Bewegung kleiner, dann etwas größer. Folge dem, was sich gut anfühlt.',
    pt: 'Faça o movimento menor, depois um pouco maior. Siga o que for agradável.',
  },
  {
    en: 'Pause for a moment and notice the sensations that remain.',
    it: 'Fermati un momento e nota le sensazioni che restano.',
    es: 'Haz una pausa y nota las sensaciones que quedan.',
    fr: 'Faites une pause et remarquez les sensations qui restent.',
    de: 'Halte kurz inne und bemerke die Empfindungen, die bleiben.',
    pt: 'Faça uma pausa e perceba as sensações que permanecem.',
  },
];

interface Draft {
  move: Move;
  side?: 'right' | 'left';
  dur: number;
  phase: Phase;
  flow?: boolean;
  flex: boolean;
  pre?: string;
  title?: string;
  /** Longest this hold may be stretched to when fitting the duration (default: Builder.maxHold). */
  cap?: number;
}

class Builder {
  rng: Rng;
  breath: number;
  used = new Map<string, number>();
  drafts: Draft[] = [];
  focusP: FocusArea | null;
  focusS: FocusArea | null;
  constructor(public cfg: YogaConfig, seed: number) {
    this.rng = new Rng(seed);
    this.breath = PACE_BREATH_SECONDS[cfg.pace];
    this.focusP =
      cfg.focusPrimary === 'auto' ? this.rng.pick(FOCUS_AREAS) : cfg.focusPrimary === 'none' ? null : cfg.focusPrimary;
    this.focusS = cfg.focusSecondary === 'none' ? null : cfg.focusSecondary;
  }
  get style() {
    return this.cfg.style as Exclude<YogaStyle, 'nidra'>;
  }
  get mode() {
    return this.cfg.mode;
  }
  time(phase?: Phase) {
    return this.drafts.filter((d) => !phase || d.phase === phase).reduce((a, d) => a + d.dur, 0);
  }
  allowed(m: Move) {
    return yogaAllows(m, this.cfg);
  }
  weight(m: Move, targetIntensity: number) {
    if (!this.allowed(m)) return 0;
    let w = 1;
    if (this.focusP && m.focus.includes(this.focusP)) w *= 4;
    if (this.focusS && m.focus.includes(this.focusS)) w *= 2.5;
    if (this.cfg.likes.includes(m.id)) w *= 2.5;
    w *= Math.pow(0.12, this.used.get(m.id) ?? 0);
    w *= Math.exp(-Math.abs(m.intensity - targetIntensity) / 1.4);
    const dynamic = m.frames.length > 1;
    if (this.mode === 'power' && dynamic) w *= 3;
    if (this.mode === 'somatic' && dynamic && m.focus.some((f) => f === 'spineMobility' || f === 'hipOpeners' || f === 'lowerBack')) w *= 2.5;
    if (this.mode === 'postnatal' && POSTNATAL_FAVOURITES.has(m.id)) w *= 3;
    // restorative holds last minutes: favour still, supported shapes over repeated movements
    if ((this.mode === 'prenatal' || this.mode === 'postnatal') && this.style === 'restorative' && dynamic) w *= 0.25;
    if (this.mode === 'prenatal') {
      if (PRENATAL_FAVOURITES.has(m.id)) w *= 2;
      if (m.position === 'supine') w *= 0.5;
    }
    return w;
  }
  pick(pool: Move[], target: number) {
    const m = this.rng.weighted(pool, (x) => this.weight(x, target));
    if (m) this.used.set(m.id, (this.used.get(m.id) ?? 0) + 1);
    return m;
  }
  holdSeconds(m: Move, phase: Phase) {
    return Math.min(this.rawHold(m, phase) * HOLD_STEP[this.cfg.holdStep ?? 2], this.maxHold(m));
  }
  /**
   * Longest sensible hold of a pose. Minute-long holds suit passive, supported shapes only: movements,
   * neck / wrist / arm stretches and the catalog's active variants stay shorter in the slow practices;
   * pregnancy and after birth cap every hold, lying on the back and twists most of all.
   */
  maxHold(m: Move) {
    let cap = this.hardMaxHold(m);
    if (this.style === 'restorative' || this.style === 'yin' || this.mode === 'somatic') {
      if (m.frames.length > 1) cap = this.mode === 'somatic' ? 150 : 90;
      const armOrNeck = /polso|polsi|tricipite|collo|nuca/i.test(m.id) || (m.position === 'seated' && /spall|mani|braccia/i.test(m.id));
      if (m.focus.some((f) => f === 'neckUpperBack' || f === 'armStrength') || armOrNeck) cap = Math.min(cap, 90);
      if (m.id.startsWith('yx_')) cap = Math.min(cap, 180);
    }
    if (this.mode === 'prenatal' || this.mode === 'postnatal') cap = Math.min(cap, 210);
    return cap;
  }
  /** Limits never exceeded, even when the poses run out: lying on the back in pregnancy, twists around birth. */
  hardMaxHold(m: Move) {
    if (this.mode === 'prenatal' && m.position === 'supine') return 120;
    if ((this.mode === 'prenatal' || this.mode === 'postnatal') && (m.focus.includes('twists') || /torsione|ruotat/i.test(m.id))) return 60;
    return Infinity;
  }
  rawHold(m: Move, phase: Phase) {
    const b = this.breath;
    const paceMul = [0, 1.35, 1.15, 1, 0.85, 0.72][this.cfg.pace];
    switch (this.mode) {
      case 'somatic':
        return phase === 'floor' ? this.rng.int(60, 120) * paceMul : this.rng.int(40, 70) * paceMul;
      case 'power':
        // pulses run as reps; static poses are short, strong holds
        return b * (m.frames.length > 1 ? this.rng.int(6, 8) : this.rng.int(2, 4));
      case 'standing':
      case 'chair':
        return b * this.rng.int(5, 7);
    }
    switch (this.style) {
      case 'yin':
        return phase === 'floor' ? this.rng.int(150, 270) * paceMul : this.rng.int(45, 75) * paceMul;
      case 'restorative':
        return phase === 'floor' ? this.rng.int(200, 360) * paceMul : this.rng.int(60, 90) * paceMul;
      case 'hatha':
        return b * this.rng.int(7, 10);
      case 'gentle':
        return b * this.rng.int(5, 7);
      case 'sunSalutation':
        return b * this.rng.int(3, 4);
      default:
        return b * (m.frames.length > 1 ? 6 : this.rng.int(4, 6));
    }
  }
  add(m: Move | string, dur: number, phase: Phase, o: Partial<Draft> = {}) {
    const move = typeof m === 'string' ? YOGA_BY_ID[m] : m;
    if (!move || this.cfg.dislikes.includes(move.id)) return;
    this.drafts.push({ move, dur, phase, flex: true, ...o });
  }
  addHeld(m: Move, phase: Phase, o: Partial<Draft> = {}) {
    const d = Math.min(this.holdSeconds(m, phase), o.cap ?? Infinity);
    if (m.bilateral) {
      // a held pose straight after one that ended on the left starts on the left: the same leg stays
      // forward from one pose into the next (lunge → half splits), as a teacher links them
      const last = this.drafts[this.drafts.length - 1];
      const [first, second] = last?.move.bilateral && last.side === 'left' ? (['left', 'right'] as const) : (['right', 'left'] as const);
      this.add(m, d, phase, { ...o, side: first });
      this.add(m, d, phase, { side: second, pre: ph('repeatOther', this.cfg.lang), cap: o.cap });
    } else this.add(m, d, phase, o);
  }
  flowStep(id: string, phase: Phase, breaths = 1, side?: 'right' | 'left') {
    const m = YOGA_BY_ID[id];
    if (!m || !this.allowedFlow(m)) return;
    this.add(m, this.breath * breaths, phase, { flow: breaths === 1, flex: false, side });
  }
  allowedFlow(m: Move) {
    return (m.level <= this.cfg.level || ['plank', 'downDog', 'cobra'].includes(m.id)) && yogaModeAllows(m, this.mode);
  }
  /** plank → chaturanga → up dog → down dog (simplified for beginners). */
  vinyasaLink(phase: Phase) {
    if (this.mode === 'standing' || this.mode === 'chair') return;
    if (this.mode === 'prenatal' || this.mode === 'postnatal') {
      // knees down, belly free: table top → down dog
      this.flowStep('tableTop', phase);
      this.flowStep('downDog', phase, 2);
      return;
    }
    const lvl = this.cfg.level;
    // Down Dog's hatha builds strength through long holds, not through chaturangas
    const easy = this.style === 'gentle' || this.style === 'hatha' || lvl === 1 || this.cfg.dislikes.includes('chaturanga');
    this.flowStep('plank', phase);
    if (!easy) this.flowStep('chaturanga', phase);
    this.flowStep(easy || this.cfg.dislikes.includes('upDog') ? 'cobra' : 'upDog', phase);
    this.flowStep('downDog', phase, 2);
  }
  sunSalutation(phase: Phase, variant: SalVariant) {
    const s = (id: string, br = 1, side?: 'right' | 'left') => this.flowStep(id, phase, br, side);
    const first = this.drafts.length;
    if (variant === 'standing') {
      // half salutation that never leaves the feet
      for (const id of ['tadasana', 'urdhvaHastasana', 'uttanasana', 'ardhaUttanasana', 'uttanasana', 'urdhvaHastasana', 'tadasana']) s(id);
      if (this.drafts[first]) {
        this.drafts[first].title = ph('sunSal', this.cfg.lang);
        this.drafts[first].pre = ph('sunSal', this.cfg.lang) + '.';
      }
      return;
    }
    s('tadasana');
    if (variant === 'B') s('chair');
    else s('urdhvaHastasana');
    s('uttanasana');
    s('ardhaUttanasana');
    if (variant === 'gentle') {
      s('lowLunge', 1, 'right');
      s('downDog', 2);
      s('child', 2);
      s('downDog', 1);
      s('lowLunge', 1, 'left');
    } else {
      this.vinyasaLink(phase);
      if (variant === 'B') {
        s('warrior1', 2, 'right');
        this.vinyasaLink(phase);
        s('warrior1', 2, 'left');
        this.vinyasaLink(phase);
      }
    }
    s('ardhaUttanasana');
    s('uttanasana');
    s(variant === 'B' ? 'chair' : 'urdhvaHastasana');
    s('tadasana');
    if (this.drafts[first]) {
      this.drafts[first].title = ph('sunSal', this.cfg.lang) + (variant === 'gentle' ? '' : ` ${variant}`);
      this.drafts[first].pre = ph('sunSal', this.cfg.lang) + (variant === 'gentle' ? '.' : ` ${variant}.`);
    }
  }
  sunSalDuration(variant: SalVariant) {
    const start = this.drafts.length;
    this.sunSalutation('salutations', variant);
    const d = this.drafts.slice(start).reduce((a, x) => a + x.dur, 0);
    this.drafts.length = start;
    return d;
  }
}

type SalVariant = 'A' | 'B' | 'gentle' | 'standing';

/** Poses that only make sense as single-breath steps inside a flow. */
const FLOW_ONLY = new Set(['chaturanga', 'upDog', 'ardhaUttanasana', 'urdhvaHastasana', 'tadasana']);

const pool = (b: Builder, positions: Position[], minI: number, maxI: number) =>
  YOGA.filter((m) => !FLOW_ONLY.has(m.id) && positions.includes(m.position) && m.intensity >= minI && m.intensity <= maxI && b.allowed(m));

/** Too active to close a practice: core work, crunches, leg strength. */
const notCalming = (m: Move) =>
  intenseCore(m) || (m.focus.includes('core') && m.frames.length > 1) || m.focus.includes('legStrength') || (m.focus.includes('quads') && m.frames.length > 1);

/**
 * Chair yoga only: too lively to close the practice either. Chair picks go from the gentlest to the
 * deepest, so these would land last, right before the final rest: the brisker flows (several
 * breaths moving the whole body) and the strong arm holds.
 */
const chairNotCalming = (m: Move) => m.intensity >= 1.6 && (m.frames.length > 2 || m.focus.includes('armStrength'));

function fillPhase(b: Builder, phase: Phase, budget: number, positions: Position[], minI: number, maxI: number, target: number) {
  const chair = b.mode === 'chair';
  const p = pool(b, positions, minI, maxI).filter(
    (m) =>
      !(phase === 'cooldown' && (notCalming(m) || (chair && chairNotCalming(m)))) && !(chair && phase === 'warmup' && m.level > 1),
  );
  // no single hold takes over a short phase: more poses instead
  const cap = Math.max(45, budget / 4);
  const hold = (m: Move) => Math.min(b.holdSeconds(m, phase), cap) * (m.bilateral ? 2 : 1);
  const picks: Move[] = [];
  let t = 0;
  let guard = 0;
  // (practice modes cap their holds, so they fill the whole phase rather than stretch the last few)
  while (t < budget * (b.mode ? 1 : 0.92) && guard++ < 60) {
    // each pose at most once per phase while there are alternatives left
    // pool exhausted: stop here, the remaining time is given to longer holds
    const fresh = p.filter((x) => !picks.includes(x));
    const m = b.pick(fresh, target);
    if (!m) break;
    const d = hold(m);
    if (t + d > budget * 1.25 && picks.length > 0) break;
    picks.push(m);
    t += d;
  }
  // chair poses all sit the same way: go from the gentlest to the deepest instead
  if (chair) picks.sort((x, y) => x.intensity - y.intensity);
  else {
    const order = phase === 'warmup' ? WARM_ORDER : POS_ORDER;
    picks.sort((x, y) => order.indexOf(x.position) - order.indexOf(y.position));
  }
  // practice modes with a small pool (chair, standing only, postnatal at level 1): go through the
  // same poses again rather than stretching a few holds to minutes (chair: longer holds first)
  const order = [...picks];
  if (b.mode && picks.length > 1) {
    let k = 0;
    while (t < budget * (chair ? 0.6 : 0.8) && k < picks.length * 4) {
      const m = picks[k++ % picks.length];
      if (m === order[order.length - 1]) continue;
      order.push(m);
      t += hold(m);
    }
  }
  // never the same pose twice in a row, not even across phases
  for (const m of order) if (b.drafts[b.drafts.length - 1]?.move.id !== m.id) b.addHeld(m, phase, { cap });
}

function standingPhase(b: Builder, budget: number) {
  const st = b.style;
  const flowing = (st === 'vinyasa' || st === 'ashtanga') && b.mode !== 'standing';
  const power = b.mode === 'power';
  const standingPool = pool(b, ['standing', 'armBalance'], b.mode === 'standing' ? 1.2 : 2, 5);
  const target = (power ? 3.8 : 3.3) + b.cfg.level * 0.2;
  const start = b.time();
  let guard = 0;
  while (b.time() - start < budget * 0.9 && guard++ < 40) {
    if (flowing) {
      // mini-flow of 2–3 poses on the right, vinyasa, same on the left, vinyasa
      const n = b.rng.int(2, 3);
      const block: Move[] = [];
      for (let i = 0; i < n; i++) {
        const fresh = standingPool.filter((x) => x.bilateral && !b.used.has(x.id) && !block.includes(x));
        const m = b.pick(fresh.length ? fresh : standingPool.filter((x) => x.bilateral && !block.includes(x)), target);
        if (m) block.push(m);
      }
      if (!block.length) break;
      const holds = block.map((m) => (power && m.frames.length > 1 ? b.breath * b.rng.int(5, 7) : b.breath * b.rng.int(power ? 2 : 3, power ? 4 : 5)));
      // power flow runs each mini-flow twice per side: the repetition builds the strength (once when
      // the time left would not hold two rounds)
      const round = 2 * (holds.reduce((a, x) => a + x, 0) + b.breath * 5);
      const rounds = power && 2 * round <= budget - (b.time() - start) ? 2 : 1;
      for (let r = 0; r < rounds; r++)
        for (const side of ['right', 'left'] as const) {
          block.forEach((m, i) =>
            b.add(m, holds[i], 'standing', {
              side,
              pre: side === 'left' && i === 0 ? ph('repeatOther', b.cfg.lang) : undefined,
            }),
          );
          if (b.cfg.level >= 2 || side === 'left') b.vinyasaLink('standing');
          else b.flowStep('downDog', 'standing', 2);
        }
      // sometimes a non-bilateral peak pose
      const solo = b.pick(standingPool.filter((x) => !x.bilateral), power ? 4 : 3.5);
      if (solo && b.rng.chance(0.5)) b.addHeld(solo, 'standing');
    } else {
      const fresh = standingPool.filter((x) => !b.used.has(x.id));
      // practice modes repeat poses once the pool runs out (never the one just done)
      const last = b.drafts[b.drafts.length - 1]?.move;
      const cand = fresh.length ? fresh : b.mode ? standingPool.filter((x) => x !== last) : [];
      const m = b.pick(cand, b.mode === 'standing' ? 2.5 : st === 'gentle' ? 2.6 : 3.3);
      if (!m) break;
      b.addHeld(m, 'standing');
      if (st === 'hatha' && b.rng.chance(0.4)) b.flowStep('tadasana', 'standing', 2);
    }
  }
}

function ashtangaStanding(b: Builder, budget: number) {
  const order = ['uttanasana', 'triangle', 'sideAngle', 'prasarita', 'pyramid', 'tree', 'chair', 'warrior1', 'warrior2', 'warrior3', 'halfMoon'];
  const start = b.time();
  for (const id of order) {
    if (b.time() - start > budget) break;
    const m = YOGA_BY_ID[id];
    if (m && b.allowed(m)) b.addHeld(m, 'standing');
  }
}

function ashtangaFloor(b: Builder, budget: number) {
  const order = ['staff', 'seatedFold', 'headToKnee', 'seatedTwist', 'boat', 'boat', 'bridge', 'wheel', 'shoulderStand', 'plow', 'headstand', 'child'];
  const start = b.time();
  let i = 0;
  for (const id of order) {
    if (b.time() - start > budget) break;
    const m = YOGA_BY_ID[id];
    if (!m || !b.allowed(m)) continue;
    b.addHeld(m, 'floor');
    if (i++ % 2 === 1 && b.time() - start < budget * 0.7 && ['seatedFold', 'headToKnee', 'seatedTwist', 'boat'].includes(id))
      b.vinyasaLink('floor');
  }
}

export function generateYoga(cfg: YogaConfig, seed: number): Session {
  if (cfg.style === 'nidra') throw new Error('use generateNidra');
  const b = new Builder(cfg, seed);
  const L = cfg.lang;
  const mode = cfg.mode;
  const total = Math.max(5, cfg.minutes) * 60;
  // standing and chair rests stay short: nobody lies down
  const savCap = mode === 'standing' ? 120 : mode === 'chair' ? 240 : Infinity;
  const sav = Math.round(Math.min(cfg.savasanaMin * 60, total * 0.4, savCap));
  const body = total - sav;

  const split = { ...((mode && MODE_SPLIT[mode]) || SPLIT[b.style]) };
  const wm = { none: 0, standard: 1, extended: 1.8 } as const;
  split.warmup *= cfg.warmupStep !== undefined ? PHASE_STEP[cfg.warmupStep] : wm[cfg.warmup];
  split.cooldown *= cfg.cooldownStep !== undefined ? PHASE_STEP[cfg.cooldownStep] : wm[cfg.cooldown];
  if (cfg.warmupStep !== undefined ? cfg.warmupStep === 0 : cfg.warmup === "none") split.centering *= 0.5;
  const sum = Object.values(split).reduce((a, x) => a + x, 0);
  const budget = (p: Phase) => (split[p] / sum) * body;

  // centering
  const centerPose =
    mode === 'standing' || mode === 'hot26' ? 'tadasana'
    : mode === 'chair' ? chairRest().id
    : mode === 'somatic' ? (YOGA_BY_ID.yx_posizioneSupinaConGinocchiaPiegate ? 'yx_posizioneSupinaConGinocchiaPiegate' : 'easySeat')
    : mode === 'prenatal' ? 'easySeat'
    : b.style === 'sunSalutation' ? 'tadasana' : b.style === 'restorative' ? 'recliningBound' : 'easySeat';
  b.add(centerPose, Math.max(20, Math.min(budget('centering'), 120)), 'centering', {
    pre: `${ph('welcome', L)} ${ph('arrive', L)}`,
    // Hot 26 opens with its standing breath in mountain pose, a fixed minute or so
    ...(mode === 'hot26' ? { flex: false, dur: Math.min(90, Math.max(30, body * 0.03)) } : {}),
  });

  // warm-up
  if (budget('warmup') > 15) {
    const soft = ['yin', 'restorative'].includes(b.style) || mode === 'somatic';
    const pos: Position[] = mode === 'standing' ? ['standing'] : mode === 'chair' ? ALL_POS : soft ? ['seated', 'supine', 'kneeling'] : ['kneeling', 'seated', 'supine', 'standing'];
    // chair warm-up: neck, shoulders, breath; folds, twists and hip openers come later
    fillPhase(b, 'warmup', budget('warmup'), pos, mode === 'chair' ? 0 : 0.5, mode === 'chair' ? 1.4 : 2.5, 1.5);
  }

  // salutations
  if (budget('salutations') > 20) {
    const variants: SalVariant[] =
      mode === 'standing' ? ['standing']
      : b.style === 'gentle' || cfg.level === 1 ? ['gentle'] : cfg.level >= 3 ? ['A', 'A', 'B'] : ['gentle', 'A', 'A'];
    const start = b.time();
    let k = 0;
    while (true) {
      const v = b.style === 'ashtanga' ? (k < 3 ? 'A' : 'B') : variants[k % variants.length];
      const d = b.sunSalDuration(v);
      if (b.time() - start + d > budget('salutations') * 1.1 && k > 0) break;
      b.sunSalutation('salutations', v);
      k++;
      if (k > 12) break;
    }
  }

  if (mode === 'hot26') hot26Sequence(b);
  // standing
  else if (budget('standing') > 20) {
    if (b.style === 'ashtanga') ashtangaStanding(b, budget('standing'));
    else standingPhase(b, budget('standing'));
  }

  // floor
  if (mode !== 'hot26' && budget('floor') > 20) {
    if (b.style === 'ashtanga') ashtangaFloor(b, budget('floor'));
    else if (mode === 'chair') fillPhase(b, 'floor', budget('floor'), ALL_POS, 0, 5, 1.8);
    else if (mode === 'somatic') fillPhase(b, 'floor', budget('floor'), ['kneeling', 'prone', 'seated', 'supine'], 0, 2.2, 1.3);
    else if (b.style === 'yin' || b.style === 'restorative')
      fillPhase(b, 'floor', budget('floor'), ['kneeling', 'prone', 'seated', 'supine'], 0, 2, 1);
    else fillPhase(b, 'floor', budget('floor'), ['kneeling', 'prone', 'seated', 'supine', 'inverted', 'armBalance'], b.style === 'gentle' || mode === 'postnatal' ? 1 : 1.5, 5, (mode === 'power' ? 2.9 : 2.4) + cfg.level * 0.3);
  }

  // cool-down
  if (budget('cooldown') > 15) {
    const pos: Position[] = mode === 'standing' ? ['standing'] : mode === 'chair' ? ALL_POS : ['seated', 'supine'];
    fillPhase(b, 'cooldown', budget('cooldown'), pos, mode === 'chair' ? 0 : 0.5, mode === 'chair' ? 2.5 : 2, 1);
  }

  // fit to exact duration by scaling flexible holds
  const sums = () => ({
    fixed: b.drafts.filter((d) => !d.flex).reduce((a, d) => a + d.dur, 0),
    flex: b.drafts.filter((d) => d.flex).reduce((a, d) => a + d.dur, 0),
  });
  // shortest a flexible hold may become: two breaths; the centering keeps room for the welcome
  const lo = (d: Draft) => (d.phase === 'centering' ? 15 : b.breath * 2);
  const squeezed = () => b.drafts.reduce((a, d) => a + (d.flex ? Math.max(lo(d), d.dur * 0.55) : d.dur), 0);
  // drop a draft and, for a bilateral pose, its other side too: never one side only
  const drop = (idx: number) => {
    const d = b.drafts[idx];
    b.drafts.splice(idx, 1);
    if (!d.side) return;
    const j = findLastIndex(b.drafts.slice(0, idx), (x) => x.move.id === d.move.id && !!x.side && x.side !== d.side && x.phase === d.phase);
    if (j >= 0) b.drafts.splice(j, 1);
  };
  // drop drafts from the end of the main phases if hopelessly over budget, then from warm-up / cool-down
  while (squeezed() > body && b.drafts.length > 2) {
    let idx = findLastIndex(b.drafts, (d) => d.phase === 'standing' || d.phase === 'floor' || d.phase === 'salutations');
    if (idx < 0) idx = findLastIndex(b.drafts, (d) => d.phase === 'warmup' || d.phase === 'cooldown');
    if (idx < 0) break;
    drop(idx);
  }
  // scale the flexible holds to fill the body exactly, each between its floor and its longest
  // sensible hold; only when every hold is at its cap (pool exhausted) do the caps give way
  const fit = (cap: boolean) => {
    const top = (d: Draft) =>
      d.phase === 'centering' ? Math.max(d.dur, 150) : Math.max(lo(d), cap ? Math.min(d.cap ?? Infinity, b.maxHold(d.move)) : b.hardMaxHold(d.move));
    const len = (f: number, d: Draft) => (d.flex ? Math.min(Math.max(lo(d), d.dur * f), top(d)) : d.dur);
    const at = (f: number) => b.drafts.reduce((a, d) => a + len(f, d), 0);
    let hi = 1;
    while (at(hi) < body && hi < 1e4) hi *= 2;
    let lo0 = 0;
    for (let i = 0; i < 50; i++) {
      const mid = (lo0 + hi) / 2;
      if (at(mid) < body) lo0 = mid;
      else hi = mid;
    }
    for (const d of b.drafts) d.dur = len(hi, d);
  };
  fit(true);
  if (Math.abs(sums().fixed + sums().flex - body) > 0.5) fit(false);

  // merge consecutive identical poses (e.g. down dog ending a link + down dog starting a flow)
  for (let i = b.drafts.length - 1; i > 0; i--) {
    const a = b.drafts[i - 1],
      c = b.drafts[i];
    if (a.move.id === c.move.id && a.side === c.side) {
      a.dur += c.dur;
      a.flow = false;
      a.pre = a.pre ?? c.pre;
      b.drafts.splice(i, 1);
    }
  }

  // finalize segments
  const opts = { lang: L, instruction: cfg.instruction, sanskrit: cfg.sanskrit, breathSec: b.breath };
  const segments: Segment[] = b.drafts.map((d) => {
    const cues = moveCues(d.move, d.dur, opts, d.side, d.flow, d.pre);
    if (mode === 'somatic' && !d.flow && d.dur > 50) {
      // long exploratory holds: a body-awareness prompt late in the hold, another early in the longest
      cues.push({ at: Math.round(d.dur * 0.78), text: tr(b.rng.pick(SOMATIC_CUES), L) });
      if (d.dur > 100) cues.push({ at: Math.round(d.dur * 0.2), text: tr(b.rng.pick(SOMATIC_CUES), L) });
      cues.sort((x, y) => x.at - y.at);
    }
    const name = moveName(d.move, opts);
    return {
      kind: 'move',
      moveId: d.move.id,
      side: d.side,
      duration: Math.round(d.dur * 10) / 10,
      phase: d.phase,
      intensity: Math.min(1, d.move.intensity / 5 + (d.flow ? 0.1 : 0)),
      title: d.title ?? name,
      cues: mergeCues(cues),
      repSeconds: d.move.frames.length > 1 ? b.breath * 2 : undefined,
    };
  });

  // absorb rounding so the session lasts exactly what was asked
  const r1 = (x: number) => Math.round(x * 10) / 10;
  const bodySum = () => segments.reduce((a, x) => a + x.duration, 0);
  const drift = body - bodySum();
  const lastHold = [...segments].reverse().find((x) => x.duration > 15);
  // the final rest takes up what the holds could not (body squeezed to its floors)
  let restLen = sav;
  if (lastHold && Math.abs(drift) < lastHold.duration / 2) lastHold.duration = r1(lastHold.duration + drift);
  else if (sav >= 10 && sav + drift >= Math.min(sav, 30)) restLen = r1(sav + drift);
  else if (Math.abs(drift) >= 0.5 && segments.length) {
    // far off (few poses, long fixed flows): spread the difference over the holds (never the
    // centering and its welcome), cues moving with them
    const held = segments.filter((x) => x.duration > 8 && x.phase !== 'centering');
    const spread = held.length ? held : segments;
    const sum = spread.reduce((a, x) => a + x.duration, 0);
    const k = Math.max(0.2, (sum + drift) / sum);
    for (const x of spread) {
      x.duration = r1(Math.max(b.breath * 2, x.duration * k));
      for (const c of x.cues) c.at = Math.round(c.at * Math.min(1, k) * 10) / 10;
    }
    const longest = spread.reduce((a, x) => (x.duration > a.duration ? x : a));
    longest.duration = r1(Math.max(1, longest.duration + body - bodySum()));
  }

  if (sav >= 10) {
    const sav = restLen;
    const rest = yogaRestMove(mode);
    const lying = rest.position === 'supine';
    const intro = mode && REST_INTRO[mode];
    const restCues = [
      { at: 0, text: intro ? tr(intro, L) : ph('savasanaIntro', L) },
      ...(sav >= 60 ? [{ at: sav - 28, text: lying && mode !== 'prenatal' ? ph('wakeUp', L) : tr(REST_RETURN, L) }] : []),
      { at: Math.max(sav - 8, 1), text: ph('namaste', L) },
    ];
    const last = segments[segments.length - 1];
    if (last && last.moveId === rest.id) {
      // a practice that is all rest pose (e.g. chair yoga before its poses exist): one segment, not two
      for (const c of restCues) last.cues.push({ ...c, at: last.duration + c.at });
      last.duration = r1(last.duration + sav);
    } else
      segments.push({
        kind: 'savasana',
        moveId: rest.id,
        duration: sav,
        phase: 'savasana',
        intensity: 0,
        title: moveName(rest, opts),
        cues: restCues,
      });
  } else {
    const last = segments[segments.length - 1];
    last.cues.push({ at: Math.max(0, last.duration - 6), text: ph('namaste', L) });
  }

  const totalSeconds = r1(segments.reduce((a, s) => a + s.duration, 0));
  return {
    id: `yoga-${seed}-${Date.now()}`,
    seed,
    createdAt: Date.now(),
    discipline: 'yoga',
    variant: cfg.style,
    title: cfg.style,
    lang: L,
    segments,
    totalSeconds,
    config: { ...cfg, resolvedFocus: b.focusP },
  };
}

/** Merge cues that start at the same moment into one utterance. */
function mergeCues(cues: Segment['cues']) {
  const out: Segment['cues'] = [];
  for (const c of cues) {
    const prev = out[out.length - 1];
    if (prev && Math.abs(prev.at - c.at) < 0.5) prev.text = `${prev.text} ${c.text}`;
    else out.push({ ...c });
  }
  return out;
}

function findLastIndex<T>(a: T[], f: (x: T) => boolean) {
  for (let i = a.length - 1; i >= 0; i--) if (f(a[i])) return i;
  return -1;
}
