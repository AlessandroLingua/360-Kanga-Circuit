/**
 * Yoga Nidra and Meditation generators (audio-first sessions).
 * Long-form guidance scripts are written in Italian and English; other languages are translated from English (i18n/catalog/meditation).
 */
import { Rng } from './rng';
import { MED_THEMES, THEME_TEXT, type MedThemeChoice } from './themes';
import type { Cue, Lang, Segment, Session } from './types';
import { medText } from '../i18n/catalog/meditation';

/** Scripts are authored in en/it; es/fr/de/pt are translated line by line from English. */
const localize = (segs: Segment[], lang: Lang): Segment[] =>
  lang === 'en' || lang === 'it' ? segs : segs.map((s) => ({ ...s, title: medText(s.title, lang), cues: s.cues.map((c) => ({ ...c, text: medText(c.text, lang) })) }));

type Bi = { en: string; it: string };
const pickLang = (lang: Lang): 'en' | 'it' => (lang === 'it' ? 'it' : 'en');
export const scriptLang = pickLang;

// ───────────────────────────── Yoga Nidra ─────────────────────────────

const NIDRA = {
  settle: [
    { en: 'Lie down on your back and make yourself completely comfortable. Cover yourself if you like.', it: 'Sdraiati sulla schiena e mettiti completamente comodo. Copriti se lo desideri.' },
    { en: 'Let the eyes close. Let the body be still. This is a time to do nothing at all.', it: 'Lascia che gli occhi si chiudano. Lascia il corpo immobile. Questo è un tempo in cui non fare nulla.' },
    { en: 'Notice the sounds around you, the furthest first, then the closest. Let them come and go.', it: 'Ascolta i suoni intorno a te, prima i più lontani, poi i più vicini. Lasciali andare e venire.' },
    { en: 'Feel the points where your body touches the ground. Let the ground hold you.', it: 'Senti i punti in cui il corpo tocca il pavimento. Lascia che il pavimento ti sostenga.' },
  ] as Bi[],
  sankalpa: [
    { en: 'Now find a short positive intention, a sankalpa. Repeat it silently three times, with feeling.', it: 'Ora trova una breve intenzione positiva, un sankalpa. Ripetila mentalmente tre volte, con sentimento.' },
    { en: 'Bring to mind a simple resolve, something you wish for your life. Say it inwardly, three times.', it: 'Porta alla mente un semplice proposito, qualcosa che desideri per la tua vita. Ripetilo interiormente tre volte.' },
  ] as Bi[],
  rotationIntro: { en: 'We now rotate awareness through the body. Simply move your attention to each part as it is named.', it: 'Ora facciamo ruotare la consapevolezza nel corpo. Porta semplicemente l\'attenzione a ogni parte nominata.' } as Bi,
  bodyParts: {
    en: ['right hand thumb', 'second finger', 'third finger', 'fourth finger', 'little finger', 'palm of the hand', 'back of the hand', 'wrist', 'forearm', 'elbow', 'upper arm', 'shoulder', 'armpit', 'right side of the waist', 'right hip', 'thigh', 'knee', 'shin', 'ankle', 'heel', 'sole of the foot', 'big toe', 'all the toes together'],
    it: ['pollice della mano destra', 'secondo dito', 'terzo dito', 'quarto dito', 'mignolo', 'palmo della mano', 'dorso della mano', 'polso', 'avambraccio', 'gomito', 'parte alta del braccio', 'spalla', 'ascella', 'fianco destro', 'anca destra', 'coscia', 'ginocchio', 'stinco', 'caviglia', 'tallone', 'pianta del piede', 'alluce', 'tutte le dita insieme'],
  },
  head: {
    en: ['the top of the head', 'the forehead', 'right eyebrow', 'left eyebrow', 'the space between the eyebrows', 'right eye', 'left eye', 'the nose', 'the upper lip', 'the lower lip', 'the chin', 'the throat', 'the chest', 'the navel', 'the whole back', 'the whole body', 'the whole body together'],
    it: ['la sommità della testa', 'la fronte', 'sopracciglio destro', 'sopracciglio sinistro', 'lo spazio tra le sopracciglia', 'occhio destro', 'occhio sinistro', 'il naso', 'il labbro superiore', 'il labbro inferiore', 'il mento', 'la gola', 'il petto', 'l\'ombelico', 'tutta la schiena', 'tutto il corpo', 'tutto il corpo insieme'],
  },
  breath: [
    { en: 'Become aware of the natural breath. Now count backwards from twenty-seven: I am breathing in twenty-seven, I am breathing out twenty-seven. If you lose count, start again.', it: 'Diventa consapevole del respiro naturale. Ora conta all\'indietro da ventisette: inspiro ventisette, espiro ventisette. Se perdi il conto, ricomincia.' },
    { en: 'Feel the breath moving in the belly. Rising with the inhale, falling with the exhale. Just watch.', it: 'Senti il respiro che si muove nell\'addome. Sale con l\'inspirazione, scende con l\'espirazione. Osserva soltanto.' },
    { en: 'Imagine the breath flowing up the front of the body as you inhale, and down as you exhale, like a gentle tide.', it: 'Immagina il respiro che sale lungo la parte anteriore del corpo inspirando e scende espirando, come una marea gentile.' },
  ] as Bi[],
  opposites: [
    { en: 'Awaken the feeling of heaviness. The body is heavy, sinking into the floor… Now lightness. The body is light, as if floating.', it: 'Risveglia la sensazione di pesantezza. Il corpo è pesante, sprofonda nel pavimento… Ora leggerezza. Il corpo è leggero, come se fluttuasse.' },
    { en: 'Recall the feeling of cold, a winter morning… Now warmth, the sun on your skin on a summer day.', it: 'Ricorda la sensazione del freddo, un mattino d\'inverno… Ora il calore, il sole sulla pelle in un giorno d\'estate.' },
  ] as Bi[],
  images: {
    en: ['a calm lake at dawn', 'a candle flame', 'a mountain covered with snow', 'waves on a sandy beach', 'a forest after rain', 'a starry night sky', 'a field of sunflowers', 'a white bird flying', 'a stone path in a garden', 'the full moon', 'an old wooden boat', 'a golden sunset', 'a quiet temple', 'clouds drifting slowly', 'a warm fireplace'],
    it: ['un lago calmo all\'alba', 'la fiamma di una candela', 'una montagna innevata', 'onde su una spiaggia di sabbia', 'un bosco dopo la pioggia', 'un cielo stellato', 'un campo di girasoli', 'un uccello bianco in volo', 'un sentiero di pietra in un giardino', 'la luna piena', 'una vecchia barca di legno', 'un tramonto dorato', 'un tempio silenzioso', 'nuvole che passano lente', 'un caminetto acceso'],
  },
  tenseIntro: { en: 'First, tense and release each part of the body in turn, to let go of the tension still held in it.', it: 'Per prima cosa contrai e rilascia ogni parte del corpo, una alla volta, per lasciare andare la tensione che ancora trattiene.' } as Bi,
  tense: [
    { en: 'Tense the whole right leg: curl the toes, tighten the calf and the thigh. Hold it… and let go.', it: 'Contrai tutta la gamba destra: arriccia le dita, stringi il polpaccio e la coscia. Mantieni… e lascia andare.' },
    { en: 'Now the left leg: toes, calf and thigh, all tight. Hold it… and let go.', it: 'Ora la gamba sinistra: dita, polpaccio e coscia, tutto contratto. Mantieni… e lascia andare.' },
    { en: 'Make a fist with the right hand and tighten the whole right arm. Hold it… and release.', it: 'Stringi il pugno destro e contrai tutto il braccio destro. Mantieni… e rilascia.' },
    { en: 'Make a fist with the left hand and tighten the whole left arm. Hold it… and release.', it: 'Stringi il pugno sinistro e contrai tutto il braccio sinistro. Mantieni… e rilascia.' },
    { en: 'Squeeze the buttocks and draw the belly in. Hold it… and let everything soften.', it: 'Stringi i glutei e porta l\'addome verso l\'interno. Mantieni… e lascia che tutto si ammorbidisca.' },
    { en: 'Lift the shoulders towards the ears and scrunch up the face. Hold it… and relax completely.', it: 'Solleva le spalle verso le orecchie e contrai il viso. Mantieni… e rilassa completamente.' },
    { en: 'Now tense the whole body at once, every muscle. Hold it… and release, letting the body sink into the floor.', it: 'Ora contrai tutto il corpo insieme, ogni muscolo. Mantieni… e rilascia, lasciando che il corpo sprofondi nel pavimento.' },
    { en: 'From now on, stay as still as you can. Only the attention moves.', it: 'Da adesso resta il più immobile possibile. Si muove soltanto l\'attenzione.' },
  ] as Bi[],
  again: { en: 'Once more, from the beginning.', it: 'Ancora una volta, dall\'inizio.' } as Bi,
  frontIntro: { en: 'Now move the attention along the front of the body.', it: 'Ora sposta l\'attenzione lungo la parte anteriore del corpo.' } as Bi,
  front: {
    en: ['the pelvis', 'the belly', 'the ribcage', 'the chest', 'the collarbones', 'the throat'],
    it: ['il bacino', 'l\'addome', 'la gabbia toracica', 'il petto', 'le clavicole', 'la gola'],
  },
  sidesIntro: { en: 'Now move between the two sides of the body, right and left in turn.', it: 'Ora passa da un lato all\'altro del corpo, destra e sinistra alternate.' } as Bi,
  sides: {
    en: ['the right toes', 'the top of the right foot', 'the sole of the right foot', 'the right heel', 'the right ankle', 'the right shin', 'the right knee', 'the right thigh', 'the right buttock', 'the right side of the back', 'the right shoulder blade', 'the right shoulder', 'the right elbow', 'the right wrist', 'the right palm', 'the fingers of the right hand', 'the right cheek', 'the right ear', 'the right eye'],
    it: ['le dita del piede destro', 'il dorso del piede destro', 'la pianta del piede destro', 'il tallone destro', 'la caviglia destra', 'lo stinco destro', 'il ginocchio destro', 'la coscia destra', 'il gluteo destro', 'il lato destro della schiena', 'la scapola destra', 'la spalla destra', 'il gomito destro', 'il polso destro', 'il palmo destro', 'le dita della mano destra', 'la guancia destra', 'l\'orecchio destro', 'l\'occhio destro'],
  },
  sections: {
    en: ['the whole right arm', 'the whole left arm', 'both arms together', 'the whole right leg', 'the whole left leg', 'both legs together', 'the whole back', 'the whole front of the body', 'the whole head', 'the whole body, all at once'],
    it: ['tutto il braccio destro', 'tutto il braccio sinistro', 'entrambe le braccia', 'tutta la gamba destra', 'tutta la gamba sinistra', 'entrambe le gambe', 'tutta la schiena', 'tutta la parte anteriore del corpo', 'tutta la testa', 'tutto il corpo, nello stesso momento'],
  },
  brow: [
    { en: 'With the eyes softly closed, bring the attention to the space between the eyebrows. Breathe as if through that point.', it: 'Con gli occhi chiusi e morbidi, porta l\'attenzione nello spazio tra le sopracciglia. Respira come se passassi da quel punto.' },
    { en: 'Now watch the dark space behind the closed eyes. Notice any light, colour or shape, without holding on to it.', it: 'Ora osserva lo spazio scuro dietro gli occhi chiusi. Nota luci, colori o forme, senza trattenerli.' },
  ] as Bi[],
  visualIntro: { en: 'Now let images pass through the mind. Visualise them as clearly as you can, without effort.', it: 'Ora lascia passare delle immagini nella mente. Visualizzale il più chiaramente possibile, senza sforzo.' } as Bi,
  sankalpaReturn: { en: 'Now remember your sankalpa, the intention you made at the beginning. Repeat it three times.', it: 'Ora ricorda il tuo sankalpa, l\'intenzione espressa all\'inizio. Ripetilo tre volte.' } as Bi,
  wake: { en: 'Slowly become aware of the body again, of the floor beneath you, of the room around you. Move the fingers and toes. When you are ready, roll to one side and open your eyes. Yoga Nidra is complete.', it: 'Lentamente torna consapevole del corpo, del pavimento sotto di te, della stanza intorno. Muovi le dita delle mani e dei piedi. Quando sei pronto, rotola su un fianco e apri gli occhi. Lo Yoga Nidra è concluso.' } as Bi,
  sleep: { en: 'There is nothing left to do. Let the practice dissolve and allow yourself to drift into deep, restful sleep.', it: 'Non c\'è più nulla da fare. Lascia che la pratica si dissolva e permetti a te stesso di scivolare in un sonno profondo e riposante.' } as Bi,
};

const seg = (title: string, phase: string, duration: number, cues: Cue[], kind: Segment['kind'] = 'audio'): Segment => ({
  kind,
  title,
  phase,
  duration: Math.round(duration),
  intensity: 0,
  cues,
});

/** Spread a list of short utterances across a duration. */
const spread = (texts: string[], duration: number, startPad = 2): Cue[] => {
  const gap = (duration - startPad) / Math.max(1, texts.length);
  return texts.map((t, i) => ({ at: startPad + i * gap, text: t }));
};

export function generateNidra(minutes: number, sleep: boolean, lang: Lang, seed: number): Session {
  const r = new Rng(seed);
  const L = pickLang(lang);
  const T = Math.max(8, minutes) * 60;
  // Down Dog's Yoga Nidra: settling, tensing and releasing the body, the intention, two or three rounds
  // of rotation of consciousness, the front of the body, right and left in turn, whole sections, the eyebrow
  // centre, quick images, opposites, the breath and the intention again, then waking up (or sleep)
  const parts = { settle: 0.04, tense: 0.1, sankalpa: 0.025, rotation: 0.34, front: 0.04, sides: 0.2, sections: 0.03, brow: 0.03, visual: 0.05, opposites: 0.04, breath: 0.02, sankalpa2: 0.02, end: 0.065 };
  const d = (k: keyof typeof parts) => T * parts[k];
  const rightParts = NIDRA.bodyParts[L];
  const leftParts = rightParts.map((p) => (L === 'en' ? p.replace('right', 'left') : p.replace('destr', 'sinistr')));
  const [parts1, parts2] = r.chance(0.5) ? [rightParts, leftParts] : [leftParts, rightParts];
  const settle = r.shuffle(NIDRA.settle).slice(0, 2).map((x) => x[L]);
  const T_ = (en: string, it: string) => (L === 'it' ? it : en);
  // as many rounds as fit at a calm pace (about four seconds a body part, up to three rounds)
  const rounds = (items: string[], dur: number, perItem: number, max = 3) => {
    const n = Math.max(1, Math.min(max, Math.floor(dur / (items.length * perItem))));
    return Array.from({ length: n }, (_, i) => (i ? [NIDRA.again[L], ...items] : items)).flat();
  };
  const rotation = [...parts1, ...parts2, ...NIDRA.head[L]];
  const left = (x: string) => (L === 'en' ? x.replace('right', 'left') : x.replace('destro', 'sinistro').replace('destra', 'sinistra'));
  const sides = NIDRA.sides[L].flatMap((x) => [x, left(x)]);
  const imgs = r.shuffle(NIDRA.images[L]).slice(0, Math.max(6, Math.min(NIDRA.images[L].length, Math.round(d('visual') / 8))));
  const segs: Segment[] = [
    seg(T_('Settling', 'Radicamento'), 'settle', d('settle'), spread(settle, d('settle'))),
    seg(T_('Tense and release', 'Contrai e rilascia'), 'tense', d('tense'), spread([NIDRA.tenseIntro[L], ...NIDRA.tense.map((x) => x[L])], d('tense'))),
    seg('Sankalpa', 'sankalpa', d('sankalpa'), [{ at: 1, text: r.pick(NIDRA.sankalpa)[L] }]),
    seg(T_('Rotation of consciousness', 'Rotazione della coscienza'), 'rotation', d('rotation'), spread([NIDRA.rotationIntro[L], ...rounds(rotation, d('rotation'), 4)], d('rotation'))),
    seg(T_('Front of the body', 'Parte anteriore del corpo'), 'rotation', d('front'), spread([NIDRA.frontIntro[L], ...rounds(NIDRA.front[L], d('front'), 4)], d('front'))),
    seg(T_('Right and left', 'Destra e sinistra'), 'rotation', d('sides'), spread([NIDRA.sidesIntro[L], ...rounds(sides, d('sides'), 4)], d('sides'))),
    seg(T_('Whole body', 'Tutto il corpo'), 'rotation', d('sections'), spread(NIDRA.sections[L].slice(-Math.max(3, Math.floor(d('sections') / 4))), d('sections'))),
    seg(T_('Eyebrow centre', 'Centro delle sopracciglia'), 'brow', d('brow'), spread(NIDRA.brow.map((x) => x[L]), d('brow'))),
    seg(T_('Visualisation', 'Visualizzazione'), 'visual', d('visual'), spread([NIDRA.visualIntro[L], ...imgs], d('visual'))),
    seg(T_('Opposites', 'Opposti'), 'opposites', d('opposites'), [{ at: 1, text: r.pick(NIDRA.opposites)[L] }]),
    seg(T_('Breath', 'Respiro'), 'breath', d('breath'), [{ at: 1, text: r.pick(NIDRA.breath.slice(1))[L] }]),
    seg('Sankalpa', 'sankalpa', d('sankalpa2'), [{ at: 1, text: NIDRA.sankalpaReturn[L] }]),
    seg(sleep ? T_('Sleep', 'Sonno') : T_('Return', 'Ritorno'), 'end', d('end'), [{ at: 1, text: (sleep ? NIDRA.sleep : NIDRA.wake)[L] }]),
  ];
  return {
    id: `nidra-${seed}-${Date.now()}`,
    seed,
    createdAt: Date.now(),
    discipline: 'yoga',
    variant: 'nidra',
    title: 'nidra',
    lang,
    segments: localize(segs, lang),
    totalSeconds: segs.reduce((a, s) => a + s.duration, 0),
    audioOnly: true,
    config: { minutes, sleep },
  };
}

// ───────────────────────────── Meditation ─────────────────────────────

export type MeditationGoal = 'sleep' | 'stress' | 'focus' | 'breath' | 'timer' | 'walk';
export type BreathPattern = 'box' | '478' | 'coherent' | 'calm';
export const BREATH_PATTERNS: Record<BreathPattern, number[]> = {
  box: [4, 4, 4, 4],
  '478': [4, 7, 8, 0],
  coherent: [5.5, 0, 5.5, 0],
  calm: [4, 0, 6, 0],
};

export interface MeditationConfig {
  goal: MeditationGoal;
  minutes: number;
  /** seconds of silence between guidance lines */
  silence: number;
  pattern: BreathPattern;
  /** timer: interval bell in minutes (0 = only start/end) */
  bellMinutes: number;
  lang: Lang;
  /** Theme woven into guided meditations ('any' = a different one each session). */
  theme?: MedThemeChoice;
  /** 0 (least talking) … 4 (most); replaces `silence` when set. */
  guidance?: number;
  /** One longer silent stretch in seconds; undefined = chosen from the length. */
  longSilence?: number;
}

/** Seconds between guidance lines for each "Proporzione guida" step. */
export const GUIDANCE_GAP = [70, 45, 28, 16, 8];
export const autoLongSilence = (minutes: number) => Math.round(Math.max(30, Math.min(300, minutes * 60 * 0.15)) / 30) * 30;

export const DEFAULT_MEDITATION: MeditationConfig = { goal: 'stress', minutes: 10, silence: 30, pattern: 'box', bellMinutes: 0, lang: 'it' };

const MED: Record<Exclude<MeditationGoal, 'timer'>, { intro: Bi[]; body: Bi[]; close: Bi[] }> = {
  sleep: {
    intro: [{ en: 'Lie down comfortably and let the day come to an end. There is nowhere else to be.', it: 'Sdraiati comodamente e lascia che la giornata si concluda. Non c\'è nessun altro posto in cui essere.' }],
    body: [
      { en: 'Let each exhale be a little longer than the inhale.', it: 'Lascia che ogni espirazione sia un po\' più lunga dell\'inspirazione.' },
      { en: 'Feel the weight of the body sinking into the bed.', it: 'Senti il peso del corpo che sprofonda nel letto.' },
      { en: 'Relax the jaw, the tongue, the space behind the eyes.', it: 'Rilassa la mascella, la lingua, lo spazio dietro gli occhi.' },
      { en: 'If thoughts arise, imagine them as clouds drifting across a night sky.', it: 'Se arrivano pensieri, immaginali come nuvole che attraversano il cielo notturno.' },
      { en: 'Relax the shoulders, the arms, the hands. Let them be heavy and warm.', it: 'Rilassa le spalle, le braccia, le mani. Lasciale pesanti e calde.' },
      { en: 'Soften the belly. Let the breath slow down on its own.', it: 'Ammorbidisci la pancia. Lascia che il respiro rallenti da solo.' },
      { en: 'Count each exhale from ten down to one, and begin again.', it: 'Conta ogni espirazione da dieci a uno, e ricomincia.' },
    ],
    close: [{ en: 'Now let go of the practice completely, and drift into sleep.', it: 'Ora lascia andare completamente la pratica e scivola nel sonno.' }],
  },
  stress: {
    intro: [{ en: 'Find a comfortable seat. Close the eyes or soften the gaze. Take three deep breaths, sighing out through the mouth.', it: 'Trova una posizione comoda. Chiudi gli occhi o abbassa lo sguardo. Fai tre respiri profondi, espirando dalla bocca.' }],
    body: [
      { en: 'Notice where you are holding tension right now, and breathe into that place.', it: 'Nota dove stai trattenendo tensione in questo momento e respira in quel punto.' },
      { en: 'With each exhale, let the shoulders drop a little more.', it: 'Con ogni espirazione lascia scendere le spalle un po\' di più.' },
      { en: 'Name what you are feeling, gently, without judgement. And let it be.', it: 'Dai un nome a ciò che senti, con gentilezza, senza giudizio. E lascia che sia.' },
      { en: 'Place a hand on the heart. Feel its warmth. You are safe in this moment.', it: 'Appoggia una mano sul cuore. Senti il suo calore. In questo momento sei al sicuro.' },
      { en: 'Breathe in calm. Breathe out what you don\'t need.', it: 'Inspira calma. Espira ciò che non ti serve.' },
      { en: 'Come back to the breath every time the mind wanders. That return is the practice.', it: 'Torna al respiro ogni volta che la mente si distrae. Quel ritorno è la pratica.' },
      { en: 'Feel the feet on the ground, steady and supported.', it: 'Senti i piedi a terra, stabili e sostenuti.' },
    ],
    close: [{ en: 'Take a deeper breath. Notice how you feel now. Gently open your eyes when you are ready.', it: 'Fai un respiro più profondo. Nota come ti senti ora. Apri dolcemente gli occhi quando sei pronto.' }],
  },
  focus: {
    intro: [{ en: 'Sit upright and alert. Choose one point of focus: the sensation of the breath at the nostrils.', it: 'Siediti dritto e vigile. Scegli un unico punto di attenzione: la sensazione del respiro alle narici.' }],
    body: [
      { en: 'Feel the cool air coming in, the warm air going out.', it: 'Senti l\'aria fresca che entra, l\'aria calda che esce.' },
      { en: 'When you notice the mind has wandered, note "thinking" and return.', it: 'Quando noti che la mente si è distratta, annota "pensiero" e ritorna.' },
      { en: 'Count breaths from one to ten. If you lose count, start again at one.', it: 'Conta i respiri da uno a dieci. Se perdi il conto, ricomincia da uno.' },
      { en: 'Keep the attention light but steady, like holding a bird in your hand.', it: 'Mantieni l\'attenzione leggera ma stabile, come tenere un uccellino in mano.' },
      { en: 'Notice the tiny pause at the end of each exhale.', it: 'Nota la piccola pausa alla fine di ogni espirazione.' },
      { en: 'Sharpen the attention: notice the very beginning of each inhale.', it: 'Affina l\'attenzione: nota l\'inizio esatto di ogni inspirazione.' },
    ],
    close: [{ en: 'Let go of the counting. Carry this clarity into what comes next.', it: 'Lascia andare il conteggio. Porta questa chiarezza in ciò che farai dopo.' }],
  },
  walk: {
    intro: [{ en: 'Find a quiet stretch where you can walk slowly, indoors or outside. Stand still for a moment, feel your weight on both feet, and let the arms hang loose.', it: 'Trova un tratto tranquillo dove camminare lentamente, in casa o all\'aperto. Fermati un momento in piedi, senti il peso su entrambi i piedi e lascia le braccia morbide lungo i fianchi.' }],
    // in practice order (see generateMeditation): start walking, feet, posture, breath with the steps, senses, open awareness
    body: [
      { en: 'Begin to walk a little slower than usual. There is nowhere to get to: each step is the whole practice.', it: 'Inizia a camminare un po\' più piano del solito. Non devi arrivare da nessuna parte: ogni passo è tutta la pratica.' },
      { en: 'Notice the heel touching the ground, the weight rolling through the sole, the toes pushing away.', it: 'Nota il tallone che tocca terra, il peso che rotola lungo la pianta, le dita che spingono via.' },
      { en: 'Feel the ground supporting you with every step. You are carried, step after step.', it: 'Senti il terreno che ti sostiene a ogni passo. Sei sostenuto, passo dopo passo.' },
      { en: 'Feel the moment when one foot is lifted and the whole body balances on the other.', it: 'Senti l\'istante in cui un piede è sollevato e tutto il corpo si equilibra sull\'altro.' },
      { en: 'Let the crown of the head float up and the shoulders soften. Walk tall, without stiffness.', it: 'Lascia che la sommità della testa salga leggera e le spalle si ammorbidiscano. Cammina alto, senza rigidità.' },
      { en: 'Let the gaze rest softly a few metres ahead. You do not need to look at your feet.', it: 'Lascia lo sguardo morbido qualche metro davanti a te. Non serve guardarti i piedi.' },
      { en: 'Let the arms swing naturally, in opposition to the legs, light and relaxed.', it: 'Lascia oscillare le braccia in modo naturale, opposte alle gambe, leggere e rilassate.' },
      { en: 'Match the breath to your steps: a few steps as you breathe in, a few steps as you breathe out. Let the rhythm find itself.', it: 'Accorda il respiro ai passi: qualche passo mentre inspiri, qualche passo mentre espiri. Lascia che il ritmo si trovi da solo.' },
      { en: 'Slow down even more for a few steps. Feel how much happens inside a single step.', it: 'Rallenta ancora per qualche passo. Senti quante cose accadono dentro un solo passo.' },
      { en: 'When you reach the end of your path, pause, turn around slowly, and begin again.', it: 'Quando arrivi alla fine del percorso, fermati, girati lentamente e ricomincia.' },
      { en: 'Now open to the sounds around you: near, far, and the sound of your own steps.', it: 'Ora apriti ai suoni intorno a te: vicini, lontani, e il suono dei tuoi passi.' },
      { en: 'Feel the air on your face and hands. Is it cool or warm, still or moving?', it: 'Senti l\'aria sul viso e sulle mani. È fresca o tiepida, ferma o in movimento?' },
      { en: 'Notice colours, light and shapes around you, as if seeing this place for the first time.', it: 'Nota colori, luce e forme intorno a te, come se vedessi questo luogo per la prima volta.' },
      { en: 'If the mind runs ahead, come back to the next step. Lift, move, place.', it: 'Se la mente corre avanti, torna al prossimo passo. Solleva, sposta, appoggia.' },
    ],
    close: [{ en: 'Gradually come to a stop. Stand still, feel the body tingling and alive, and take one full breath before going on with your day.', it: 'Poco a poco fermati. Resta in piedi, senti il corpo vivo e presente, e fai un respiro pieno prima di riprendere la giornata.' }],
  },
  breath: {
    intro: [{ en: 'Sit comfortably with a long spine. Follow the rhythm on the screen and the voice.', it: 'Siediti comodamente con la colonna lunga. Segui il ritmo sullo schermo e la voce.' }],
    body: [],
    close: [{ en: 'Release the pattern and let the breath return to its natural rhythm.', it: 'Lascia andare lo schema e permetti al respiro di tornare al suo ritmo naturale.' }],
  },
};

/** Down Dog's breath hold at the end of each breathing round, and the close of guided breathing. */
const BREATH_HOLD = {
  out: { en: 'Take a full breath in… and breathe out completely. Now hold the breath out, and stay still.', it: 'Fai un\'inspirazione piena… ed espira completamente. Ora trattieni il respiro a polmoni vuoti, restando fermo.' } as Bi,
  release: { en: 'Breathe in, and let the breath flow freely again.', it: 'Inspira, e lascia che il respiro torni a fluire libero.' } as Bi,
  rest: { en: 'Rest, breathing naturally, before the next round.', it: 'Riposa, respirando in modo naturale, prima del prossimo giro.' } as Bi,
  reflect: { en: 'Before you finish, notice how you feel now compared with the start.', it: 'Prima di concludere, nota come ti senti adesso rispetto all\'inizio.' } as Bi,
};
/** The short body scan and the two deep breaths that open Down Dog's sitting meditations; the sleep count down. */
const MED_SCAN = {
  intro: { en: 'Now bring your attention to the body, resting on each part as it is named.', it: 'Ora porta l\'attenzione al corpo, soffermandoti su ogni parte che viene nominata.' } as Bi,
  parts: {
    en: ['the feet', 'the lower legs', 'the upper legs', 'the belly', 'the back', 'the arms', 'the neck', 'the face', 'the forehead'],
    it: ['i piedi', 'la parte bassa delle gambe', 'la parte alta delle gambe', 'l\'addome', 'la schiena', 'le braccia', 'il collo', 'il viso', 'la fronte'],
  },
  rest: { en: 'Let the whole body be relaxed and at ease.', it: 'Lascia che tutto il corpo sia rilassato e a suo agio.' } as Bi,
  deep: { en: 'Take a deep breath in, filling the lungs completely… and let it go with a sigh.', it: 'Fai un\'inspirazione profonda, riempiendo del tutto i polmoni… e lasciala andare con un sospiro.' } as Bi,
  deep2: { en: 'Once more, breathe in deeply… and out. Then let the breath find its own rhythm.', it: 'Ancora una volta, inspira a fondo… ed espira. Poi lascia che il respiro trovi il suo ritmo.' } as Bi,
  count: { en: 'Now count slowly down from ten to one, sinking a little deeper with each number.', it: 'Ora conta lentamente all\'indietro da dieci a uno, sprofondando un po\' di più a ogni numero.' } as Bi,
  numbers: {
    en: ['Ten', 'Nine', 'Eight', 'Seven', 'Six', 'Five', 'Four', 'Three', 'Two', 'One'],
    it: ['Dieci', 'Nove', 'Otto', 'Sette', 'Sei', 'Cinque', 'Quattro', 'Tre', 'Due', 'Uno'],
  },
};

const BREATH_WORDS: Record<'en' | 'it', string[]> = {
  en: ['Breathe in', 'Hold', 'Breathe out', 'Hold'],
  it: ['Inspira', 'Trattieni', 'Espira', 'Trattieni'],
};
export const breathWords = (lang: Lang) => BREATH_WORDS[pickLang(lang)].map((w) => medText(w, lang));

export function generateMeditation(cfg: MeditationConfig, seed: number): Session {
  const r = new Rng(seed);
  const L = pickLang(cfg.lang);
  const T = Math.max(1, cfg.minutes) * 60;
  const segs: Segment[] = [];

  if (cfg.goal === 'timer') {
    segs.push({ kind: 'audio', title: 'Timer', phase: 'timer', duration: T, intensity: 0, cues: [], bellEvery: cfg.bellMinutes * 60 || undefined });
  } else if (cfg.goal === 'breath') {
    // Down Dog's guided breathing: settle and explain, then rounds of the breathing pattern, each
    // closed by a breath held out after a full exhale (a little longer every round) and a short
    // rest; at the end, a moment to notice how you feel
    const pat = BREATH_PATTERNS[cfg.pattern];
    const intro = Math.min(20, T * 0.1);
    const outro = Math.min(30, T * 0.1);
    const work = T - intro - outro;
    const rounds = work >= 150 ? Math.max(1, Math.min(4, Math.floor(work / 200))) : 0;
    segs.push(seg(L === 'it' ? 'Introduzione' : 'Intro', 'intro', intro, [{ at: 0.5, text: MED.breath.intro[0][L] }]));
    const breathSeg = (d: number): Segment => ({ kind: 'breath', title: L === 'it' ? 'Respirazione guidata' : 'Guided breathing', phase: 'breath', duration: Math.round(d), intensity: 0.1, cues: [], pattern: pat });
    if (!rounds) segs.push(breathSeg(work));
    else {
      const holds = Array.from({ length: rounds }, (_, k) => 20 + 5 * k);
      const rest = 15;
      const each = (work - holds.reduce((a, x) => a + x + 12, 0) - rest * (rounds - 1)) / rounds;
      holds.forEach((h, k) => {
        segs.push(breathSeg(each));
        segs.push(seg(L === 'it' ? 'Sospensione del respiro' : 'Breath hold', 'hold', h + 12, [{ at: 0.5, text: BREATH_HOLD.out[L] }, { at: h + 6, text: BREATH_HOLD.release[L] }]));
        if (k < rounds - 1) segs.push(seg(L === 'it' ? 'Pausa' : 'Rest', 'rest', rest, [{ at: 0.5, text: BREATH_HOLD.rest[L] }]));
      });
    }
    segs.push(seg(L === 'it' ? 'Chiusura' : 'Close', 'close', outro, [{ at: 0.5, text: MED.breath.close[0][L] }, ...(outro >= 20 ? [{ at: outro / 2, text: BREATH_HOLD.reflect[L] }] : [])]));
    // rounding: the last breathing stretch takes up the seconds left over
    const lastBreath = [...segs].reverse().find((x) => x.kind === 'breath');
    if (lastBreath) lastBreath.duration += Math.round(T - segs.reduce((a, x) => a + x.duration, 0));
  } else {
    // Down Dog's guided meditations: settle, then (sleep) tense and release the body; the theme told
    // in one go (before the walk's own guidance at the start of a sitting meditation, at the end of a
    // walk); (sitting) a short body scan and two deep breaths; then the practice itself, the guidance
    // growing sparser as it goes; (sleep) a stream of images and a count down from ten, into sleep
    const bank = MED[cfg.goal];
    const sleep = cfg.goal === 'sleep';
    const walk = cfg.goal === 'walk';
    const sit = !sleep && !walk;
    const themeId = cfg.theme === 'any' ? r.pick([...MED_THEMES]) : cfg.theme && cfg.theme !== 'none' ? cfg.theme : null;
    const theme = themeId ? THEME_TEXT[themeId] : null;
    const intro = Math.min(45, T * 0.12);
    const close = Math.min(40, T * 0.1);
    // the extra sections, scaled down together when the practice is short
    const want = {
      release: sleep ? Math.min(T * 0.18, 9 * 50) : 0,
      theme: theme ? Math.min(T * 0.1, 150) : 0,
      scan: sit ? Math.min(T * 0.08, 100) : 0,
      images: sleep ? Math.min(T * 0.12, 150) : 0,
      count: sleep ? Math.min(T * 0.08, 150) : 0,
    };
    const extra = Object.values(want).reduce((a, x) => a + x, 0);
    const f = Math.min(1, (T * 0.55 - intro - close) / Math.max(1, extra));
    const dur = (k: keyof typeof want) => Math.round(want[k] * Math.max(0, f));
    const body = T - intro - close - (Object.keys(want) as (keyof typeof want)[]).reduce((a, k) => a + dur(k), 0);
    const goalLines = walk ? [...bank.body, ...r.shuffle(bank.body.slice(1))] : r.shuffle(bank.body);
    const lines = goalLines;
    const gap = cfg.guidance !== undefined ? GUIDANCE_GAP[Math.max(0, Math.min(4, cfg.guidance))] : cfg.silence;
    // one longer silence, placed a little past the middle of the practice
    const long = Math.min(cfg.longSilence ?? (cfg.guidance !== undefined ? autoLongSilence(cfg.minutes) : 0), body * 0.5);
    const cues: Cue[] = [];
    let t = 3;
    let i = 0;
    let longDone = long <= 0;
    while (t < body - 10) {
      cues.push({ at: t, text: lines[i % lines.length][L] });
      i++;
      // (the pauses widen as the practice goes on, as on Down Dog)
      t += (8 + gap) * (1 + t / body);
      if (!longDone && t > body * 0.5) {
        t += long;
        longDone = true;
      }
    }
    if (walk) {
      // a short walk still travels the whole arc (evenly sampled, in order); a long one goes
      // through it once and then revisits lines, never the opening one
      const arc = bank.body;
      const n = cues.length;
      cues.forEach((c, k) => {
        const idx = n < arc.length ? Math.round((k * (arc.length - 1)) / Math.max(1, n - 1)) : k < arc.length ? k : arc.length + ((k - arc.length) % (lines.length - arc.length));
        c.text = lines[idx][L];
      });
    }
    const T_ = (en: string, it: string) => (L === 'it' ? it : en);
    const themeSeg = () => {
      if (!theme || dur('theme') < 20) return;
      const said = [theme.intro, ...r.shuffle(theme.body).slice(0, Math.max(1, Math.min(4, Math.floor(dur('theme') / 30))))].map((x) => x[L]);
      segs.push(seg(T_('Theme', 'Tema'), 'theme', dur('theme'), spread(said, dur('theme'))));
    };
    segs.push(seg(T_('Intro', 'Introduzione'), 'intro', intro, [{ at: 0.5, text: bank.intro[0][L] }]));
    if (sleep && dur('release') >= 30) {
      const tense = NIDRA.tense.map((x) => x[L]);
      const said = dur('release') >= 9 * 25 ? tense : [tense[0], tense[1], tense[6], tense[7]];
      segs.push(seg(T_('Tense and release', 'Contrai e rilascia'), 'release', dur('release'), spread(said, dur('release'))));
    }
    if (!walk) themeSeg();
    if (sit && dur('scan') >= 30) {
      const parts = MED_SCAN.parts[L];
      const said = [MED_SCAN.intro[L], ...parts.slice(Math.max(0, parts.length - Math.floor((dur('scan') - 25) / 6))), MED_SCAN.rest[L], MED_SCAN.deep[L], MED_SCAN.deep2[L]];
      segs.push(seg(T_('Body scan', 'Scansione del corpo'), 'scan', dur('scan'), spread(said, dur('scan'))));
    }
    segs.push(seg(T_('Practice', 'Pratica'), 'body', body, cues));
    if (walk) themeSeg();
    if (sleep && dur('images') >= 30) {
      const imgs = r.shuffle(NIDRA.images[L]).slice(0, Math.max(4, Math.min(NIDRA.images[L].length, Math.floor(dur('images') / 8))));
      segs.push(seg(T_('Images', 'Immagini'), 'images', dur('images'), spread([NIDRA.visualIntro[L], ...imgs], dur('images'))));
    }
    if (sleep && dur('count') >= 30) segs.push(seg(T_('Counting down', 'Conto alla rovescia'), 'count', dur('count'), spread([MED_SCAN.count[L], ...MED_SCAN.numbers[L]], dur('count'))));
    segs.push(seg(T_('Close', 'Chiusura'), 'close', close, [{ at: 0.5, text: bank.close[0][L] }]));
  }
  return {
    id: `med-${seed}-${Date.now()}`,
    seed,
    createdAt: Date.now(),
    discipline: 'meditation',
    variant: cfg.goal,
    title: cfg.goal,
    lang: cfg.lang,
    segments: localize(segs, cfg.lang),
    totalSeconds: segs.reduce((a, s) => a + s.duration, 0),
    audioOnly: true,
    config: cfg,
  };
}
