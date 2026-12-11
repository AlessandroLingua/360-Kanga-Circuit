import { moveCues, moveName, type CueCtx } from './cues';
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
  /** Down Dog's wake-up yoga (a vinyasa that starts lying down and wakes the body up gently). */
  wake?: boolean;
  /**
   * Final-rest minutes of the modes that rest standing, on the chair or sitting supported (see
   * REST_DEFAULT in practiceSession), kept apart from the Savasana minutes the other practices share.
   */
  restMin?: Partial<Record<YogaMode, number>>;
  /**
   * Prenatal only (Down Dog's "Trimester" setting, default the first): from the second trimester the
   * practice opens in child's pose, never lies on the back, adds a pelvic floor block and rests on the side.
   */
  trimester?: 1 | 2 | 3;
}

/** Phase-length multiplier and hold multiplier for each 0…4 step of the settings sliders. */
export const PHASE_STEP = [0, 0.5, 1, 1.8, 2.6];
export const HOLD_STEP = [0.6, 0.8, 1, 1.3, 1.6];

export const DEFAULT_YOGA: YogaConfig = {
  style: 'vinyasa',
  minutes: 30,
  savasanaMin: 2,
  warmup: 'standard',
  cooldown: 'standard',
  level: 2,
  pace: 3,
  focusPrimary: 'auto',
  focusSecondary: 'none',
  instruction: 'full',
  sanskrit: false,
  lang: 'it',
  likes: [],
  dislikes: [],
};

type Phase = 'centering' | 'warmup' | 'salutations' | 'standing' | 'floor' | 'cooldown';

const SPLIT: Record<Exclude<YogaStyle, 'nidra'>, Record<Phase, number>> = {
  // (Down Dog's vinyasa: a few salutation rounds, then most of the class in linked standing flows)
  vinyasa: { centering: 0.04, warmup: 0.12, salutations: 0.09, standing: 0.47, floor: 0.16, cooldown: 0.12 },
  // (Down Dog's hatha: two slow half salutations, long standing holds linked per side, a short floor part)
  hatha: { centering: 0.02, warmup: 0.09, salutations: 0.1, standing: 0.46, floor: 0.14, cooldown: 0.19 },
  // (Down Dog's gentle: a long warm-up lying down and on all fours, the hatha salutation and standing
  // chains with softer poses, then seated folds and kneeling hip openers)
  // (no salutation: from down dog it walks to the front of the mat and stands up)
  gentle: { centering: 0.03, warmup: 0.28, salutations: 0, standing: 0.38, floor: 0.2, cooldown: 0.11 },
  ashtanga: { centering: 0.03, warmup: 0, salutations: 0.27, standing: 0.33, floor: 0.27, cooldown: 0.1 },
  sunSalutation: { centering: 0.05, warmup: 0.06, salutations: 0.72, standing: 0.07, floor: 0, cooldown: 0.1 },
  yin: { centering: 0.06, warmup: 0.06, salutations: 0, standing: 0, floor: 0.78, cooldown: 0.1 },
  restorative: { centering: 0.08, warmup: 0, salutations: 0, standing: 0, floor: 0.82, cooldown: 0.1 },
};

/** Phase split of the practice modes, replacing the style's own (0 removes a phase). */
const MODE_SPLIT: Partial<Record<YogaMode, Record<Phase, number>>> = {
  // (Down Dog's power flow: four strong salutation rounds, each standing chain once per side with
  // long strong holds, then seated and supine core, camel and a floor cool-down)
  power: { centering: 0.02, warmup: 0.08, salutations: 0.16, standing: 0.52, floor: 0.11, cooldown: 0.11 },
  somatic: { centering: 0.08, warmup: 0.12, salutations: 0, standing: 0, floor: 0.68, cooldown: 0.12 },
  // (Down Dog's standing stretch: no salutations, each stretch right then left, back to mountain pose between)
  standing: { centering: 0.05, warmup: 0.15, salutations: 0, standing: 0.62, floor: 0, cooldown: 0.18 },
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
/** Whether a prenatal practice is past the first trimester (Down Dog: no lying on the back, rest on the side). */
export const lateTrimester = (mode: YogaMode | undefined, trimester: number | undefined) => mode === 'prenatal' && (trimester ?? 1) >= 2;
/** Final rest pose of each mode: never lying down for standing / chair, on the left side from the second trimester. */
export function yogaRestMove(mode: YogaMode | undefined, trimester?: number): Move {
  if (mode === 'standing') return YOGA_BY_ID.tadasana;
  if (mode === 'chair') return chairRest();
  if (lateTrimester(mode, trimester)) return YOGA_BY_ID.sideLyingRest;
  return YOGA_BY_ID.savasana;
}

/** Whether a yoga practice (base style + mode) may pick a pose at this level; used by the engine and the pose lists. */
export function yogaAllows(m: Move, cfg: { style: YogaStyle; mode?: YogaMode; level: Level; dislikes?: string[]; trimester?: number }): boolean {
  if (m.id === 'savasana' || m.id === yogaRestMove(cfg.mode, cfg.trimester).id) return false;
  // (Down Dog's second and third trimester: nothing lying on the back)
  if (lateTrimester(cfg.mode, cfg.trimester) && m.position === 'supine') return false;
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
export const yogaPool = (cfg: { style: YogaStyle; mode?: YogaMode; level: Level; dislikes?: string[]; trimester?: number }) => YOGA.filter((m) => yogaAllows(m, cfg));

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
    en: 'Final relaxation. Lie down on your left side: the left leg long, the right knee bent forward and resting on a cushion, your arm or a folded blanket under the head. Let the body grow heavy and simply breathe.',
    it: 'Rilassamento finale. Sdraiati sul fianco sinistro: la gamba sinistra distesa, il ginocchio destro piegato in avanti e appoggiato su un cuscino, il braccio o una coperta piegata sotto la testa. Lascia il corpo diventare pesante e respira semplicemente.',
    es: 'Relajación final. Túmbate sobre el lado izquierdo: la pierna izquierda estirada, la rodilla derecha flexionada hacia delante y apoyada en un cojín, el brazo o una manta doblada bajo la cabeza. Deja que el cuerpo pese y simplemente respira.',
    fr: "Relaxation finale. Allongez-vous sur le côté gauche : la jambe gauche allongée, le genou droit plié vers l'avant et posé sur un coussin, le bras ou une couverture pliée sous la tête. Laissez le corps devenir lourd et respirez simplement.",
    de: 'Endentspannung. Leg dich auf die linke Seite: das linke Bein lang, das rechte Knie nach vorn gebeugt und auf einem Kissen abgelegt, den Arm oder eine gefaltete Decke unter dem Kopf. Lass den Körper schwer werden und atme einfach.',
    pt: 'Relaxamento final. Deite-se sobre o lado esquerdo: a perna esquerda estendida, o joelho direito dobrado à frente e apoiado numa almofada, o braço ou uma manta dobrada sob a cabeça. Deixe o corpo pesar e simplesmente respire.',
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
    if (this.mode === 'power' && dynamic) w *= 1.3;
    if (this.mode === 'somatic' && dynamic && m.focus.some((f) => f === 'spineMobility' || f === 'hipOpeners' || f === 'lowerBack')) w *= 2.5;
    if (this.mode === 'postnatal' && POSTNATAL_FAVOURITES.has(m.id)) w *= 3;
    // restorative holds last minutes: favour still, supported shapes over repeated movements
    if ((this.mode === 'prenatal' || this.mode === 'postnatal') && this.style === 'restorative' && dynamic) w *= 0.25;
    if (this.mode === 'prenatal' && PRENATAL_FAVOURITES.has(m.id)) w *= 2;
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
        // pulses run as reps; static poses are strong holds; warm-up and floor poses about a minute
        if (phase !== 'standing') return b * this.rng.int(9, 13);
        return b * (m.frames.length > 1 ? this.rng.int(6, 8) : this.rng.int(4, 8));
      case 'standing':
        return b * this.rng.int(6, 10);
      case 'chair':
        // (Down Dog's chair yoga holds each stretch 40 to 70 seconds)
        return b * this.rng.int(9, 15);
    }
    switch (this.style) {
      case 'yin':
        return phase === 'floor' ? this.rng.int(150, 270) * paceMul : this.rng.int(45, 75) * paceMul;
      case 'restorative':
        return phase === 'floor' ? this.rng.int(200, 360) * paceMul : this.rng.int(60, 90) * paceMul;
      // (Down Dog holds the warm-up and floor poses of hatha and gentle close to a minute)
      case 'hatha':
        return b * (phase === 'standing' ? this.rng.int(7, 10) : this.rng.int(10, 13));
      case 'gentle':
        return b * (phase === 'standing' ? this.rng.int(6, 8) : this.rng.int(11, 15));
      case 'sunSalutation':
        return b * this.rng.int(3, 4);
      default:
        // (Down Dog's vinyasa holds the warm-up, floor and cool-down poses for about a minute)
        if (phase === 'warmup' || phase === 'floor' || phase === 'cooldown') return b * this.rng.int(9, 13);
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
      const [first, second] = last?.move.bilateral && last.side === 'left' && this.mode !== 'standing' ? (['left', 'right'] as const) : (['right', 'left'] as const);
      this.add(m, d, phase, { ...o, side: first });
      this.add(m, d, phase, { side: second, pre: ph('repeatOther', this.cfg.lang), cap: o.cap });
    } else this.add(m, d, phase, o);
  }
  /** Standing stretch: back to mountain pose for a breath or two between stretches, as Down Dog does. */
  mountainBetween(phase: Phase) {
    if (this.mode !== 'standing') return;
    const last = this.drafts[this.drafts.length - 1]?.move;
    if (last && last.id !== 'tadasana') this.add('tadasana', this.breath * 1.5, phase, { flex: false });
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
    // as on Down Dog, the whole plank → chaturanga → up dog transition is one step called "Vinyasa"
    const vin = YOGA_BY_ID.yx_vinyasa;
    if (!easy && vin && this.allowedFlow(vin) && !this.cfg.dislikes.includes(vin.id)) {
      this.flowStep(vin.id, phase, 2);
      this.flowStep('downDog', phase, 2);
      return;
    }
    this.flowStep('plank', phase);
    if (!easy) this.flowStep('chaturanga', phase);
    this.flowStep(easy || this.cfg.dislikes.includes('upDog') ? 'cobra' : 'upDog', phase);
    this.flowStep('downDog', phase, 2);
  }
  sunSalutation(phase: Phase, variant: SalVariant, round = 0) {
    const s = (id: string, br = 1, side?: 'right' | 'left') => this.flowStep(id, phase, br, side);
    const first = this.drafts.length;
    if (variant === 'dd') {
      // Down Dog's vinyasa salutation loops from down dog back to down dog: walk the feet to the hands,
      // rise, fold, one leg back to a low lunge, down dog, vinyasa; the stepping leg alternates each
      // round and, after the first, the rise opens into a side stretch toward that leg
      const side = round % 2 === 0 ? 'right' : 'left';
      const last = this.drafts[this.drafts.length - 1]?.move;
      if (!last || last.position === 'standing') s('uttanasana');
      else {
        if (last.id !== 'downDog') {
          if (last.position !== 'kneeling' && last.position !== 'inverted') s('tableTop');
          s('downDog', 2);
        }
        s('yx_camminareConIPiediVersoLeMani');
        s('uttanasana');
      }
      s('urdhvaHastasana');
      if (round > 0 && YOGA_BY_ID.yx_stiramentoLateraleInPiedi) {
        s('yx_stiramentoLateraleInPiedi', 1, side);
        s('urdhvaHastasana');
      }
      s('uttanasana');
      s('lowLunge', 1, side);
      s('downDog');
      this.vinyasaLink(phase);
      if (this.drafts[first]) this.drafts[first].pre = ph('sunSal', this.cfg.lang) + '.';
      return;
    }
    if (variant === 'power' || variant === 'wake') {
      // Down Dog's power salutation: walk up to a fold with the hands behind the head, rise, sit into
      // chair, fold, one leg back to a low lunge with cow and cat (twice from the third round) and a
      // vinyasa back to down dog; the leg alternates each round
      const side = round % 2 === 0 ? 'right' : 'left';
      const last = this.drafts[this.drafts.length - 1]?.move;
      if (last && last.position !== 'standing') {
        if (last.id !== 'downDog') {
          if (last.position !== 'kneeling' && last.position !== 'inverted') s('tableTop');
          s('downDog', 2);
        }
        s('yx_camminareConIPiediVersoLeMani');
      }
      s(YOGA_BY_ID.yx_piegamentoInAvantiConLeManiDietroLaTesta ? 'yx_piegamentoInAvantiConLeManiDietroLaTesta' : 'uttanasana', 4);
      s('urdhvaHastasana', variant === 'wake' ? 3 : 5);
      // (wake-up: no chair; from the third round a half angel on each side to stretch the waist)
      if (variant === 'power') s('chair', 4);
      else if (round >= 2 && YOGA_BY_ID.yx_mezzoAngeloInPiedi) {
        s('yx_mezzoAngeloInPiedi', 1, side);
        s('urdhvaHastasana');
      }
      s('uttanasana');
      s('lowLunge', 2, side);
      for (let k = 0; k < (round >= 2 ? 2 : 1); k++) {
        s('yx_muccaInAffondo', 1, side);
        s('yx_gattoInAffondo', 1, side);
      }
      this.vinyasaLink(phase);
      if (this.drafts[first]) this.drafts[first].pre = ph('sunSal', this.cfg.lang) + '.';
      return;
    }
    if (variant === 'hatha') {
      // Down Dog's hatha salutation never goes to the floor: rise with a side stretch, fold, one leg back
      // to a low lunge with cow and cat, a held crescent lunge and back to the top; legs alternate
      const side = round % 2 === 0 ? 'right' : 'left';
      const last = this.drafts[this.drafts.length - 1]?.move;
      if (last && last.position !== 'standing') {
        if (last.id !== 'downDog') {
          if (last.position !== 'kneeling' && last.position !== 'inverted') s('tableTop');
          s('downDog', 3);
        }
        s('yx_camminareConIPiediVersoLeMani');
        s('uttanasana', 2);
      }
      s('tadasana', 2);
      s('urdhvaHastasana');
      s('yx_stiramentoLateraleInPiedi', 2, side);
      s('urdhvaHastasana');
      s('uttanasana');
      s('lowLunge', 2, side);
      s('yx_muccaInAffondo', 2, side);
      s('yx_gattoInAffondo', 3, side);
      s(YOGA_BY_ID.yx_affondoCrescente && this.allowedFlow(YOGA_BY_ID.yx_affondoCrescente) ? 'yx_affondoCrescente' : 'highLunge', 5, side);
      s('lowLunge', 1, side);
      s('uttanasana', 2);
      s('tadasana', 2);
      if (this.drafts[first]) this.drafts[first].pre = ph('sunSal', this.cfg.lang) + '.';
      return;
    }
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
  sunSalDuration(variant: SalVariant, round = 0) {
    const start = this.drafts.length;
    this.sunSalutation('salutations', variant, round);
    const d = this.drafts.slice(start).reduce((a, x) => a + x.dur, 0);
    this.drafts.length = start;
    return d;
  }
}

type SalVariant = 'A' | 'B' | 'gentle' | 'standing' | 'dd' | 'hatha' | 'power' | 'wake';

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

function fillPhase(b: Builder, phase: Phase, budget: number, positions: Position[], minI: number, maxI: number, target: number, only?: (m: Move) => boolean) {
  const chair = b.mode === 'chair';
  const p = pool(b, positions, minI, maxI).filter(
    (m) =>
      (!only || only(m)) &&
      !(phase === 'cooldown' && (notCalming(m) || (chair && chairNotCalming(m)))) && !(chair && phase === 'warmup' && m.level > 1),
  );
  // no single hold takes over a short phase: more poses instead
  // (the hold-length setting moves the cap too: Down Dog's longest holds keep a stretch up to two minutes)
  const cap = Math.max(45 * HOLD_STEP[b.cfg.holdStep ?? 2], budget / 4);
  const hold = (m: Move) => Math.min(b.holdSeconds(m, phase), cap) * (m.bilateral ? 2 : 1);
  const picks: Move[] = [];
  let t = 0;
  let guard = 0;
  // (practice modes cap their holds, so they fill the whole phase rather than stretch the last few)
  while (t < budget * (b.mode && b.mode !== 'power' ? 1 : 0.92) && guard++ < 60) {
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
    const order = phase === 'warmup' ? (b.cfg.wake ? positions : WARM_ORDER) : POS_ORDER;
    picks.sort((x, y) => order.indexOf(x.position) - order.indexOf(y.position));
  }
  // practice modes with a small pool (chair, standing only, postnatal at level 1): go through the
  // same poses again rather than stretching a few holds to minutes (chair: longer holds first)
  const order = [...picks];
  if (b.mode && b.mode !== 'power' && picks.length > 1) {
    let k = 0;
    while (t < budget * (chair ? 0.6 : 0.8) && k < picks.length * 4) {
      const m = picks[k++ % picks.length];
      if (m === order[order.length - 1]) continue;
      order.push(m);
      t += hold(m);
    }
  }
  // never the same pose twice in a row, not even across phases
  if (chair) return chairChains(b, phase, order, cap);
  for (const m of order)
    if (b.drafts[b.drafts.length - 1]?.move.id !== m.id) {
      b.mountainBetween(phase);
      b.addHeld(m, phase, { cap });
    }
}

/**
 * Down Dog's chair yoga: poses with a side in chains of up to two, the chain on the right, a breath
 * sitting tall, the same chain on the left; sitting tall again between groups, and a longer pause to
 * breathe every few minutes.
 */
function chairChains(b: Builder, phase: Phase, order: Move[], cap: number) {
  const seat = chairRest();
  const sit = (d: number, flex = false) => {
    if (b.drafts[b.drafts.length - 1]?.move.id !== seat.id) b.add(seat, d, phase, { flex });
  };
  // one hold per pose, the same on both sides
  const holds = new Map<string, number>();
  const hold = (m: Move) => {
    if (!holds.has(m.id)) holds.set(m.id, Math.min(b.holdSeconds(m, phase), cap));
    return holds.get(m.id)!;
  };
  let sincePause = 0;
  for (let i = 0; i < order.length; ) {
    const m = order[i];
    if (!m.bilateral) {
      if (m.id !== seat.id) {
        sit(b.breath);
        b.add(m, hold(m), phase);
        sincePause += hold(m);
      }
      i++;
    } else {
      const chain = [m];
      if (order[i + 1]?.bilateral && b.rng.chance(0.6)) chain.push(order[i + 1]);
      i += chain.length;
      sit(b.breath);
      chain.forEach((c) => b.add(c, hold(c), phase, { side: 'right' }));
      sit(b.breath);
      chain.forEach((c, j) => b.add(c, hold(c), phase, { side: 'left', ...(j === 0 ? { pre: ph('repeatOther', b.cfg.lang) } : {}) }));
      sincePause += chain.reduce((a, c) => a + 2 * hold(c), 0);
    }
    if (sincePause > 300 && i < order.length) {
      sit(b.breath * 12, true);
      sincePause = 0;
    }
  }
}

/** Stance families of the standing poses, to chain poses the feet can flow between. */
type Fam = 'lunge' | 'wide' | 'other';
const LUNGE_RE = /^(highLunge|warrior1|pyramid|yx_affondo|yx_guerriero1|yx_impulsiInAffondo)/;
const WIDE_RE = /^(warrior2|reverseWarrior|sideAngle|triangle|halfMoon|yx_skandasana|yx_flussoNelGuerriero2|yx_guerriero2|yx_guerrieroPacifico|yx_sguardoAlleStelle|yx_angoloLaterale|yx_triangolo|yx_guerrieroInverso)/;
const famOf = (m: Move): Fam => (LUNGE_RE.test(m.id) ? 'lunge' : WIDE_RE.test(m.id) ? 'wide' : 'other');

function standingPhase(b: Builder, budget: number) {
  const st = b.style;
  const flowing = (st === 'vinyasa' || st === 'ashtanga') && b.mode !== 'standing';
  const power = b.mode === 'power';
  const standingPool = pool(b, ['standing', 'armBalance'], b.mode === 'standing' ? 1.2 : 2, 5);
  const target = (power ? 3.8 : 3.3) + b.cfg.level * 0.2;
  const start = b.time();
  let guard = 0;
  let balanceDone = !(st === 'vinyasa' && (!b.mode || power));
  while (b.time() - start < budget * 0.9 && guard++ < 40) {
    // (Down Dog's vinyasa ends its standing part with a balance block: from the front of the mat,
    // mountain pose, a balance and a moving balance on one leg, mountain pose, then the other leg)
    if (!balanceDone && budget - (b.time() - start) < Math.max(budget * 0.3, b.breath * 40)) {
      balanceDone = true;
      // the balances close the standing part
      if (balanceBlock(b, standingPool, target, budget - (b.time() - start))) break;
    }
    if (flowing) {
      // Down Dog's flows: from down dog, lift a leg and step it forward to a low lunge, then a chain of
      // poses that share a stance (the lunge family first, then opening to the wide stance, passing
      // through star and horse) and back to the low lunge; vinyasa, the same chain on the other leg,
      // and the whole thing once more on each side. Balances and other shapes make a shorter chain,
      // entered by walking up to a fold.
      const kind = b.rng.chance(0.7) ? 'lungeWide' : 'other';
      const fresh = (f: Fam, used: Move[]) => {
        const all = standingPool.filter((x) => x.bilateral && famOf(x) === f && !used.includes(x));
        const f2 = all.filter((x) => !b.used.has(x.id));
        return f2.length ? f2 : all;
      };
      const block: Move[] = [];
      const take = (f: Fam, n: number) => {
        for (let i = 0; i < n; i++) {
          const m = b.pick(fresh(f, block), target);
          if (m) block.push(m);
        }
      };
      if (kind === 'lungeWide') {
        take('lunge', b.rng.int(1, 2));
        take('wide', b.rng.int(1, 2));
        // warrior 2 opens the wide part, peaceful / reverse warrior closes it (as Down Dog chains them)
        const rank = (m: Move) => (famOf(m) === 'lunge' ? 0 : /^(warrior2|yx_guerriero2|yx_flussoNelGuerriero2)/.test(m.id) ? 1 : /^(reverseWarrior|yx_guerrieroPacifico|yx_guerrieroInverso)/.test(m.id) ? 3 : 2);
        block.sort((x, y) => rank(x) - rank(y));
      } else take('other', b.rng.int(1, 2));
      if (!block.length) break;
      // star and horse (both feet wide, no side) inside the wide part, as on Down Dog
      const centre = kind === 'lungeWide' && block.some((m) => famOf(m) === 'wide')
        ? ['yx_stella', 'yx_cavallo'].map((id) => YOGA_BY_ID[id]).filter((m): m is Move => !!m && b.allowed(m) && b.rng.chance(0.6))
        : [];
      // (power holds the peak poses for several breaths, as Down Dog does)
      // (the hold-length setting stretches the held poses of the chain, not the steps between them)
      const hk = HOLD_STEP[b.cfg.holdStep ?? 2];
      const holds = block.map((m) => hk * (power && m.frames.length > 1 ? b.breath * b.rng.int(5, 7) : b.breath * (power ? b.rng.int(4, 8) : b.rng.int(2, 4))));
      const sideTime = holds.reduce((a, x) => a + x, 0) + b.breath * (8 + centre.length * 4);
      // each chain twice per side (once when the time left would not hold two rounds)
      // (power: once per side, longer holds instead)
      // (Down Dog repeats the chains only in long classes: under 35 minutes each runs once per side)
      const rounds = !power && b.cfg.minutes >= 35 && 4 * sideTime <= budget - (b.time() - start) ? 2 : 1;
      for (let r = 0; r < rounds; r++)
        for (const side of ['right', 'left'] as const) {
          const n0 = b.drafts.length;
          if (kind === 'lungeWide') {
            b.flowStep('yx_caneATreGambe', 'standing', 1, side);
            b.flowStep('lowLunge', 'standing', 1, side);
          } else {
            b.flowStep('yx_camminareConIPiediVersoLeMani', 'standing');
            b.flowStep('uttanasana', 'standing');
            b.flowStep('urdhvaHastasana', 'standing');
          }
          let wideSeen = false;
          block.forEach((m, i) => {
            b.add(m, holds[i], 'standing', { side });
            if (famOf(m) === 'wide' && !wideSeen && centre.length) {
              wideSeen = true;
              // wide → star → horse → star → back to the wide pose
              centre.forEach((c) => b.add(c, b.breath * 2, 'standing', { flex: false }));
              if (centre.length > 1) b.add(centre[0], b.breath, 'standing', { flex: false });
              b.add(m, b.breath * 2, 'standing', { side, flex: false });
            }
          });
          if (kind === 'other') {
            b.flowStep('uttanasana', 'standing');
            b.flowStep('lowLunge', 'standing', 1, side);
          } else if (famOf(block[block.length - 1]) === 'wide') b.flowStep('lowLunge', 'standing', 1, side);
          if (b.drafts[n0] && side === 'left' && r === 0) b.drafts[n0].pre = ph('repeatOther', b.cfg.lang);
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
      b.mountainBetween('standing');
      b.addHeld(m, 'standing');
    }
  }
}

/** Down Dog's standing balances (one leg, upright): the moving one circles the lifted ankle. */
const BALANCE_IDS = ['tree', 'yx_alberoConPiedeSulPolpaccio', 'yx_ginocchioSollevato', 'yx_ginocchioSollevatoAperto', 'eagle', 'dancer', 'yx_ballerino', 'warrior3', 'yx_guerriero3ManiInPreghiera', 'halfMoon'];
const BALANCE_MOVING = ['yx_rotazioniDellaCavigliaConIlGinocchioSollevato'];

/**
 * Balances on each leg with mountain pose between them, entered from a fold and left with a vinyasa.
 * (Down Dog: one balance for beginners, two or three for stronger levels, the right leg first.)
 */
function balanceBlock(b: Builder, standingPool: Move[], target: number, left: number) {
  const still = standingPool.filter((m) => BALANCE_IDS.includes(m.id));
  const moving = standingPool.filter((m) => BALANCE_MOVING.includes(m.id));
  const hk = HOLD_STEP[b.cfg.holdStep ?? 2];
  // as many balances as the time left holds (each: two breaths of mountain pose and the balance, both legs)
  const each = 2 * b.breath * (2 + 7 * hk);
  const n = Math.max(1, Math.min(b.cfg.level >= 5 ? 3 : b.cfg.level >= 3 ? 2 : 1, Math.floor((left - b.breath * 6) / each)));
  const poses: Move[] = [];
  for (let i = 0; i < n; i++) {
    const left = still.filter((m) => !poses.includes(m) && !(poses.some((p) => p.id.includes('ballerino') || p.id === 'dancer') && (m.id === 'dancer' || m.id.includes('ballerino'))));
    const fresh = left.filter((m) => !b.used.has(m.id));
    const m = b.pick(fresh.length ? fresh : left, target);
    if (m) poses.push(m);
  }
  if (!poses.length) return false;
  const move = n === 1 && b.rng.chance(0.7) ? b.pick(moving, target) : undefined;
  b.flowStep('yx_camminareConIPiediVersoLeMani', 'standing');
  b.flowStep('uttanasana', 'standing');
  for (const side of ['right', 'left'] as const) {
    const n0 = b.drafts.length;
    for (const pose of poses) {
      b.add('tadasana', b.breath * 2, 'standing', { flex: false });
      b.add(pose, b.breath * b.rng.int(6, 8) * hk, 'standing', { side });
      if (move) b.add(move, b.breath * 5, 'standing', { side });
    }
    b.add('tadasana', b.breath * 2, 'standing', { flex: false });
    if (side === 'left' && b.drafts[n0]) b.drafts[n0].pre = ph('repeatOther', b.cfg.lang);
  }
  b.flowStep('uttanasana', 'standing');
  b.vinyasaLink('standing');
  return true;
}

/**
 * Down Dog's hatha standing part: short chains of held poses that share a stance, the whole chain on
 * the right and then on the left, entered and left through a fold and mountain pose (no vinyasa).
 * A lunge chain opens to the wide stance (warrior 2 first, peaceful warrior last); other chains are
 * balances, chair shapes and wide folds, entered from mountain pose.
 */
function hathaStanding(b: Builder, budget: number) {
  // gentle keeps to still holds: no pulses or lunging reps
  const standingPool = pool(b, ['standing'], 1.5, 5).filter((m) => b.style !== 'gentle' || m.frames.length === 1);
  const target = (b.style === 'gentle' ? 2.5 : 3) + b.cfg.level * 0.2;
  // from down dog (no salutation before): walk to the hands and roll up
  if (b.drafts[b.drafts.length - 1]?.move.id === 'downDog') {
    b.flowStep('yx_camminareConIPiediVersoLeMani', 'standing');
    b.flowStep('uttanasana', 'standing', 2);
  }
  const start = b.time();
  let guard = 0;
  let lunged = false;
  while (b.time() - start < budget * 0.9 && guard++ < 30) {
    // (Down Dog's gentle stays mostly upright: balances, chair shapes and wide folds, few lunges)
    const kind = (b.style === 'gentle' ? !lunged && b.cfg.minutes >= 30 && b.rng.chance(0.4) : b.rng.chance(0.55)) ? 'lungeWide' : 'other';
    if (kind === 'lungeWide') lunged = true;
    const fresh = (f: Fam, used: Move[]) => {
      const all = standingPool.filter((x) => x.bilateral && famOf(x) === f && !used.includes(x));
      const f2 = all.filter((x) => !b.used.has(x.id));
      return f2.length ? f2 : all;
    };
    const block: Move[] = [];
    const take = (f: Fam, n: number) => {
      for (let i = 0; i < n; i++) {
        const m = b.pick(fresh(f, block), target);
        if (m) block.push(m);
      }
    };
    if (kind === 'lungeWide') {
      take('lunge', 1);
      take('wide', b.rng.int(1, 2));
      const rank = (m: Move) => (famOf(m) === 'lunge' ? 0 : /^(warrior2|yx_guerriero2|yx_flussoNelGuerriero2)/.test(m.id) ? 1 : /^(reverseWarrior|yx_guerrieroPacifico|yx_guerrieroInverso)/.test(m.id) ? 3 : 2);
      block.sort((x, y) => rank(x) - rank(y));
    } else take('other', b.rng.int(1, 2));
    if (!block.length) {
      // only one-sided poses left: hold one in mountain pose
      const solo = b.pick(standingPool.filter((x) => !x.bilateral && !b.used.has(x.id)), target);
      if (!solo) break;
      b.flowStep('tadasana', 'standing', 2);
      b.addHeld(solo, 'standing');
      continue;
    }
    const holds = block.map((m) => b.holdSeconds(m, 'standing'));
    for (const side of ['right', 'left'] as const) {
      const n0 = b.drafts.length;
      const last = b.drafts[b.drafts.length - 1]?.move;
      if (last?.id !== 'tadasana') b.flowStep('tadasana', 'standing', 2);
      if (kind === 'lungeWide') {
        b.flowStep('urdhvaHastasana', 'standing');
        b.flowStep('uttanasana', 'standing');
        b.flowStep('lowLunge', 'standing', 1, side);
      }
      block.forEach((m, i) => b.add(m, holds[i], 'standing', { side }));
      if (kind === 'lungeWide') {
        b.flowStep('lowLunge', 'standing', 1, side);
        b.flowStep('uttanasana', 'standing', 2);
        b.flowStep('urdhvaHastasana', 'standing');
      }
      b.flowStep('tadasana', 'standing', 2);
      if (b.drafts[n0] && side === 'left') b.drafts[n0].pre = ph('repeatOther', b.cfg.lang);
    }
    // sometimes a non-bilateral pose (chair, wide fold) between the chains
    const solo = b.pick(standingPool.filter((x) => !x.bilateral && !b.used.has(x.id)), target);
    if (solo && b.rng.chance(0.4)) b.addHeld(solo, 'standing');
  }
}

/** Base shape that opens each block of a floor practice, as Down Dog announces it. */
const BLOCK_ANCHOR: Partial<Record<Position, string>> = {
  seated: 'yx_posizioneSeduta',
  kneeling: 'tableTop',
  prone: 'yx_sullaPancia',
  supine: 'yx_posizioneSupinaConGinocchiaPiegate',
};

/**
 * Down Dog's yin and restorative practices: lying on the back, then blocks by position (seated,
 * on all fours, kneeling hip openers, seated folds and twists, belly, back), each opened by its base
 * shape. Poses with a side form a chain done on the right and then the same chain on the left; the
 * poses without a side sit between the two. Restorative holds about a minute, yin two to two and a
 * half minutes for the deep shapes (a minute for the lighter ones).
 */
function floorBlocks(b: Builder, budget: number) {
  const yin = b.style === 'yin' && !b.mode;
  const somatic = b.mode === 'somatic';
  const paceMul = [0, 1.35, 1.15, 1, 0.85, 0.72][b.cfg.pace];
  const hips = (m: Move) => m.focus.includes('hipOpeners') || m.focus.includes('hipFlexors') || /hanuman/i.test(m.id);
  const upper = (m: Move) => m.focus.some((f) => f === 'neckUpperBack' || f === 'shoulders' || f === 'chestOpening' || f === 'armStrength');
  type Block = { pos: Position[]; share: number; only?: (m: Move) => boolean };
  const blocks: Block[] = somatic
    ? [
        // (Down Dog's somatic: slow movements through the same blocks, plus a short belly block)
        { pos: ['supine'], share: 0.1 },
        { pos: ['seated'], share: 0.11, only: upper },
        { pos: ['kneeling'], share: 0.03, only: (m) => /child|bambino/i.test(m.id) },
        { pos: ['kneeling'], share: 0.3, only: (m) => !hips(m) || !m.bilateral },
        { pos: ['prone'], share: 0.03 },
        { pos: ['kneeling', 'seated', 'prone'], share: 0.18, only: (m) => hips(m) && m.intensity >= 1.5 && m.frames.length === 1 },
        { pos: ['seated'], share: 0.17, only: (m) => !upper(m) },
        { pos: ['supine'], share: 0.08 },
      ]
    : yin
    ? [
        { pos: ['supine'], share: 0.08 },
        { pos: ['seated'], share: 0.05, only: upper },
        { pos: ['kneeling'], share: 0.14, only: (m) => !hips(m) || !m.bilateral },
        { pos: ['kneeling', 'seated', 'prone'], share: 0.16, only: (m) => hips(m) && m.intensity >= 1.5 },
        { pos: ['seated'], share: 0.3, only: (m) => !upper(m) },
        { pos: ['prone'], share: 0.05 },
        { pos: ['supine'], share: 0.22 },
      ]
    : [
        { pos: ['supine'], share: 0.07 },
        { pos: ['kneeling'], share: 0.06, only: (m) => /child|bambino|cammello/i.test(m.id) },
        { pos: ['seated'], share: 0.17, only: upper },
        { pos: ['kneeling'], share: 0.18, only: (m) => !hips(m) || !m.bilateral },
        { pos: ['kneeling', 'seated', 'prone'], share: 0.18, only: (m) => hips(m) && m.intensity >= 1.5 && m.frames.length === 1 },
        { pos: ['seated'], share: 0.18, only: (m) => !upper(m) },
        { pos: ['supine'], share: 0.16 },
      ];
  const anchors = new Set(Object.values(BLOCK_ANCHOR).concat(['easySeat', 'yx_tavolo', 'yx_sulleGinocchia', 'yx_sedutaSuiTalloni']));
  const hold = (m: Move, phase: Phase) => {
    const deep = yin && m.intensity >= 1.5 && m.frames.length === 1;
    // (Down Dog's yin ends lying on the back in long holds: happy baby, waterfall, about a minute and a half)
    const s = deep ? b.rng.int(110, 150) : yin && phase === 'cooldown' ? b.rng.int(90, 120) : somatic ? b.rng.int(55, 90) : b.rng.int(50, 80);
    return Math.min(Math.round(s * paceMul * HOLD_STEP[b.cfg.holdStep ?? 2]), b.maxHold(m));
  };
  blocks.forEach(({ pos, share, only }, bi) => {
    const phase: Phase = bi < 2 ? 'warmup' : bi === blocks.length - 1 ? 'cooldown' : 'floor';
    const end = b.time() + share * budget;
    const p = pool(b, pos, 0, yin ? 3 : 2.2).filter(
      // (yin holds still shapes only: no leg swings or lifts)
      (m) => !anchors.has(m.id) && !b.used.has(m.id) && (!only || only(m)) && !(phase === 'cooldown' && notCalming(m)) && !(yin && m.frames.length > 1),
    );
    const picks: { m: Move; d: number }[] = [];
    let t = b.time();
    while (t < end) {
      const m = b.pick(p.filter((x) => !picks.some((k) => k.m === x)), yin ? 1.6 : 1.1);
      if (!m) break;
      const d = hold(m, phase);
      const n = m.bilateral ? 2 : 1;
      if (t + d * n > end + 20 && picks.length) {
        b.used.delete(m.id);
        break;
      }
      picks.push({ m, d });
      t += d * n;
    }
    if (!picks.length) return;
    // a block may span several positions (the hip openers): keep each position together
    const order = [...new Set(picks.map((k) => k.m.position))];
    for (const ps of order) {
      const here = picks.filter((k) => k.m.position === ps);
      const anchor = BLOCK_ANCHOR[ps];
      if (anchor && b.drafts[b.drafts.length - 1]?.move.position !== ps) b.add(anchor, 10, phase, { flex: false });
      const sided = here.filter((k) => k.m.bilateral);
      const mid = here.filter((k) => !k.m.bilateral);
      // chains of at most four poses with a side; the poses without one go between right and left
      const nChains = Math.max(1, Math.ceil(sided.length / 4));
      for (let i = 0; i < nChains; i++) {
        const chain = sided.slice(i * 4, i * 4 + 4);
        const between = mid.filter((_, j) => j % nChains === i);
        chain.forEach((k) => b.add(k.m, k.d, phase, { side: 'right' }));
        between.forEach((k) => b.add(k.m, k.d, phase));
        chain.forEach((k, j) => b.add(k.m, k.d, phase, { side: 'left', ...(j === 0 && !between.length ? { pre: ph('repeatOther', b.cfg.lang) } : {}) }));
      }
    }
  });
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

/**
 * Down Dog's pelvic floor block (prenatal from the second trimester, and after birth): first breathing
 * with awareness of the pelvic floor, then one lifting exercise; seated when pregnant, lying on the back
 * with the knees bent after birth.
 */
function pelvicFloorBlock(b: Builder, len: number, phase: Phase) {
  const supine = b.mode === 'postnatal';
  const ex = b.rng.pick(supine ? ['pelvicFloorReleaseSupine', 'pelvicFloorLiftReleaseSupine'] : ['pelvicFloorLift', 'pelvicFloorRelease', 'pelvicFloorLiftRelease']);
  b.add(supine ? 'pelvicFloorBreathSupine' : 'pelvicFloorBreath', len * 0.45, phase, { flex: false });
  b.add(ex, len * 0.55, phase, { flex: false });
}

export function generateYoga(cfg: YogaConfig, seed: number): Session {
  if (cfg.style === 'nidra') throw new Error('use generateNidra');
  const b = new Builder(cfg, seed);
  const L = cfg.lang;
  const mode = cfg.mode;
  const total = Math.max(5, cfg.minutes) * 60;
  // standing and chair rests stay short: nobody lies down
  const savCap = mode === 'standing' ? 120 : mode === 'chair' ? 240 : Infinity;
  // (Down Dog adds the final rest to the length chosen: a 20-minute class with 2 minutes of savasana lasts 22)
  // (with the final rest set to none it still closes with half a minute of rest, inside the length)
  const brief = cfg.savasanaMin * 60 < 10 && mode !== 'hot26' ? 30 : 0;
  const sav = brief || Math.round(Math.min(cfg.savasanaMin * 60, savCap));
  const body = total - brief;

  const split = { ...((mode && MODE_SPLIT[mode]) || SPLIT[b.style]) };
  const wm = { none: 0, standard: 1, extended: 1.8 } as const;
  split.warmup *= cfg.warmupStep !== undefined ? PHASE_STEP[cfg.warmupStep] : wm[cfg.warmup];
  split.cooldown *= cfg.cooldownStep !== undefined ? PHASE_STEP[cfg.cooldownStep] : wm[cfg.cooldown];
  if (cfg.warmupStep !== undefined ? cfg.warmupStep === 0 : cfg.warmup === "none") split.centering *= 0.5;
  // (Down Dog's wake-up yoga gives the salutations about an eighth of the practice: four rounds in fifty minutes)
  if (cfg.wake) {
    split.standing -= split.salutations;
    split.salutations *= 2;
  }
  // (a short Down Dog vinyasa or hatha keeps to the standing part and goes straight to the cool-down)
  if (((b.style === 'vinyasa' || b.style === 'hatha') && !mode) || mode === 'power') {
    // (Down Dog's short power flow skips the salutation: from down dog straight into the flows)
    if (mode === 'power' && total < 30 * 60) {
      split.standing += split.salutations;
      split.salutations = 0;
    }
  }
  if ((b.style === 'vinyasa' || b.style === 'hatha') && !mode && total < 30 * 60) {
    const k = total <= 15 * 60 ? 1 : 0.75;
    split.standing += split.floor * k;
    split.floor *= 1 - k;
  }
  const sum = Object.values(split).reduce((a, x) => a + x, 0);
  // (Down Dog's prenatal from the second trimester and postnatal: about three minutes of pelvic floor
  // work in a twenty-minute practice, taken from the floor part)
  const late = lateTrimester(mode, cfg.trimester);
  const pfLen = (late || mode === 'postnatal') && body >= 8 * 60 ? Math.round(Math.min(180, Math.max(70, body * 0.14))) : 0;
  // (after birth it also breathes into the deep core right after the centering)
  const coreLen = mode === 'postnatal' && body >= 8 * 60 ? 50 : 0;
  const budget = (p: Phase) => {
    const x = (split[p] / sum) * body;
    if (p === 'floor') return Math.max(0, x - pfLen);
    return p === 'warmup' ? Math.max(0, x - coreLen) : x;
  };

  // centering
  const centerPose =
    mode === 'standing' || mode === 'hot26' ? 'tadasana'
    : mode === 'chair' ? chairRest().id
    : mode === 'somatic' ? (YOGA_BY_ID.yx_posizioneSupinaConGinocchiaPiegate ? 'yx_posizioneSupinaConGinocchiaPiegate' : 'easySeat')
    // (Down Dog's prenatal: from the second trimester it opens in child's pose, before lying back)
    : late ? 'child'
    : mode === 'prenatal' || mode === 'postnatal' ? (b.style === 'gentle' || b.style === 'restorative' || mode === 'postnatal' ? 'recliningBound' : 'easySeat')
    : b.style === 'sunSalutation' ? 'tadasana'
    // (Down Dog's restorative, yin, hatha, gentle and vinyasa all begin lying in reclined bound angle)
    // (gentle also opens in child's pose)
    : b.style === 'gentle' && !mode && !cfg.wake && b.rng.chance(0.5) ? 'child'
    : b.style === 'restorative' || ((b.style === 'hatha' || b.style === 'gentle' || b.style === 'yin' || b.style === 'vinyasa') && !mode) || mode === 'power' || cfg.wake ? 'recliningBound' : 'easySeat';
  b.add(centerPose, Math.max(20, Math.min(budget('centering'), 120)), 'centering', {
    pre: `${ph('welcome', L)} ${ph('arrive', L)}`,
    // Hot 26 opens with its standing breath in mountain pose, a fixed minute or so
    ...(mode === 'hot26' ? { flex: false, dur: Math.min(90, Math.max(30, body * 0.03)) } : {}),
  });

  if (coreLen && YOGA_BY_ID.transverseBreath) b.add('transverseBreath', coreLen, 'warmup', { flex: false });
  // (the restorative practices take the pelvic floor block early, about a quarter of the way in)
  const pfEarly = pfLen > 0 && b.style === 'restorative';

  // Down Dog's yin, restorative and somatic: the whole practice on the floor in position blocks
  const ddFloor = ((b.style === 'yin' || b.style === 'restorative') && !mode) || mode === 'somatic';
  if (ddFloor) floorBlocks(b, budget('warmup') + budget('floor') + budget('cooldown'));

  // warm-up
  if (!ddFloor && budget('warmup') > 15) {
    const soft = ['yin', 'restorative'].includes(b.style);
    // (Down Dog's hatha and gentle warm up lying on the back, then on all fours)
    const ddSoft = ((b.style === 'hatha' || b.style === 'gentle' || b.style === 'vinyasa') && !mode) || mode === 'power';
    // (wake-up: lying on the back, then sitting, then on all fours)
    // (Down Dog's gentle warms up sitting — folds, shoulders, leg swings — then on all fours)
    const pos: Position[] = mode === 'standing' ? ['standing'] : mode === 'chair' ? ALL_POS : cfg.wake ? ['supine', 'seated', 'kneeling'] : soft ? ['seated', 'supine', 'kneeling'] : b.style === 'gentle' && !mode ? ['seated', 'kneeling'] : ddSoft ? ['supine', 'kneeling'] : ['kneeling', 'seated', 'supine', 'standing'];
    // chair warm-up: neck, shoulders, breath; folds, twists and hip openers come later
    fillPhase(b, 'warmup', budget('warmup'), pos, mode === 'chair' ? 0 : 0.5, mode === 'chair' ? 1.4 : 2.5, 1.5);
    // (Down Dog's vinyasa and hatha warm-ups end from all fours in a long down dog)
    if (((b.style === 'vinyasa' || b.style === 'hatha' || b.style === 'gentle') && !mode) || mode === 'power') b.add('downDog', b.breath * (b.style === 'gentle' ? 4 : 6), 'warmup');
  }

  if (pfEarly) pelvicFloorBlock(b, pfLen, 'warmup');

  // salutations
  if (budget('salutations') > 20) {
    const variants: SalVariant[] =
      mode === 'standing' ? ['standing']
      : mode === 'power' ? ['power']
      : cfg.wake ? ['wake']
      : b.style === 'vinyasa' && !mode && cfg.level <= 3 ? ['dd']
      : (b.style === 'hatha' || b.style === 'gentle') && !mode ? ['hatha']
      : b.style === 'gentle' || cfg.level === 1 ? ['gentle'] : cfg.level >= 3 ? ['A', 'A', 'B'] : ['gentle', 'A', 'A'];
    const start = b.time();
    let k = 0;
    while (true) {
      const v = b.style === 'ashtanga' ? (k < 3 ? 'A' : 'B') : variants[k % variants.length];
      const d = b.sunSalDuration(v, k);
      if (b.time() - start + d > budget('salutations') * 1.1 && k > 0) break;
      b.sunSalutation('salutations', v, k);
      k++;
      if (k > 12) break;
    }
  }

  if (mode === 'hot26') hot26Sequence(b);
  // standing
  else if (budget('standing') > 20) {
    if (b.style === 'ashtanga') ashtangaStanding(b, budget('standing'));
    else if ((b.style === 'hatha' || b.style === 'gentle') && !mode) hathaStanding(b, budget('standing'));
    else standingPhase(b, budget('standing'));
  }

  // (the other prenatal and postnatal practices: past the middle, before the floor poses)
  if (pfLen && !pfEarly) pelvicFloorBlock(b, pfLen, 'floor');

  // floor
  if (!ddFloor && mode !== 'hot26' && budget('floor') > 20) {
    if (b.style === 'ashtanga') ashtangaFloor(b, budget('floor'));
    else if (mode === 'chair') fillPhase(b, 'floor', budget('floor'), ALL_POS, 0, 5, 1.8);
    else if (b.style === 'yin' || b.style === 'restorative')
      fillPhase(b, 'floor', budget('floor'), ['kneeling', 'prone', 'seated', 'supine'], 0, 2, 1);
    // Down Dog's hatha floor: seated core, belly backbends, bridge; no planks or dogs
    else if (mode === 'power') {
      // Down Dog's power floor: seated core (boat), core on the back, then kneeling backbends (camel)
      const fb = budget('floor');
      const core = (m: Move) => m.focus.includes('core');
      fillPhase(b, 'floor', fb * 0.35, ['seated'], 2, 5, 3 + cfg.level * 0.2, core);
      fillPhase(b, 'floor', fb * 0.3, ['supine'], 1.8, 5, 2.8 + cfg.level * 0.2, core);
      fillPhase(b, 'floor', fb * 0.35, ['kneeling', 'prone'], 2, 5, 3, (m) => m.focus.includes('backbends') || /cammello/i.test(m.id));
    }
    else if (b.style === 'hatha' && !mode) fillPhase(b, 'floor', budget('floor'), ['prone', 'seated', 'supine'], 1.5, 5, 2.4 + cfg.level * 0.3);
    else if (b.style === 'gentle' && !mode)
      // still, long-held folds and hip openers (no neck, wrist or arm work: that was the warm-up)
      fillPhase(b, 'floor', budget('floor'), ['seated', 'kneeling', 'prone'], 1.5, 3, 2, (m) => m.frames.length === 1 && (m.focus.includes('hipOpeners') || m.focus.includes('hamstrings') || /piegamento|fold|pigeon|lizard|hanuman|rana/i.test(m.id)));
    else fillPhase(b, 'floor', budget('floor'), ['kneeling', 'prone', 'seated', 'supine', 'inverted', 'armBalance'], b.style === 'gentle' || mode === 'postnatal' ? 1 : 1.5, 5, 2.4 + cfg.level * 0.3);
  }

  // cool-down
  if (!ddFloor && budget('cooldown') > 15) {
    // (Down Dog's vinyasa and hatha cool down with hips, hamstrings and twists, ending on the back)
    const vin = (b.style === 'vinyasa' || b.style === 'hatha' || b.style === 'gentle') && !mode;
    const pos: Position[] = mode === 'standing' ? ['standing'] : mode === 'chair' ? ALL_POS : mode === 'power' || vin ? ['seated', 'kneeling', 'supine'] : ['seated', 'supine'];
    // (Down Dog's power cool-down: hips, hamstrings and twists, no neck or arm stretches)
    const lower = (m: Move) => m.frames.length === 1 && !/polsi|polso/i.test(m.id) && m.focus.some((f) => f === 'hipOpeners' || f === 'hamstrings' || f === 'quads' || f === 'twists' || f === 'hipFlexors');
    fillPhase(b, 'cooldown', budget('cooldown'), pos, mode === 'chair' ? 0 : 0.5, mode === 'chair' ? 2.5 : mode === 'power' ? 3 : 2, 1, mode === 'power' || vin ? lower : undefined);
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
      d.phase === 'centering' ? Math.min(Math.max(d.dur, 150), b.hardMaxHold(d.move)) : Math.max(lo(d), cap ? Math.min(d.cap ?? Infinity, b.maxHold(d.move)) : b.hardMaxHold(d.move));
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
  const said = { seen: new Map<string, number>() } as CueCtx;
  const segments: Segment[] = b.drafts.map((d) => {
    const cues = moveCues(d.move, d.dur, opts, d.side, d.flow, d.pre, said);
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
    const rest = yogaRestMove(mode, cfg.trimester);
    const lying = rest.position === 'supine';
    const intro = mode && (mode !== 'prenatal' || late) && REST_INTRO[mode];
    const restCues = [
      { at: 0, text: intro ? tr(intro, L) : ph('savasanaIntro', L) },
      ...(sav >= 60 ? [{ at: sav - 28, text: lying && !late ? ph('wakeUp', L) : tr(REST_RETURN, L) }] : []),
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
