/**
 * Guided breathing ("Respirazione guidata"), after Down Dog: settle, the plan of the practice told in
 * advance, then rounds of the chosen exercise (counted aloud at first, then only named, then on your
 * own with a few words of encouragement), each closed by a breath hold that grows a little longer,
 * and a short pause before the next round; at the end, letting everything go.
 * Lines are written in English and Italian; es/fr/de/pt come from the meditation catalog.
 */
import { Rng } from './rng';
import type { Cue, Lang, Segment } from './types';
import { medText } from '../i18n/catalog/meditation';

type Bi = { en: string; it: string };

/** Down Dog's exercises: three areas (a different exercise of the area each time) and eleven exercises. */
export const BREATH_CHOICES = ['calm', 'energy', 'clarity', 'nostril', 'box', '44', '88', '478', '46', '48', 'fire', '42', 'inOut', 'inInOut'] as const;
export type BreathChoice = (typeof BREATH_CHOICES)[number];
type Exercise = Exclude<BreathChoice, 'calm' | 'energy' | 'clarity'>;
type HoldKind = 'out' | 'in' | 'outIn' | 'inOut';

const AREAS: Record<'calm' | 'energy' | 'clarity', Exercise[]> = {
  calm: ['478', '46', '48'],
  energy: ['inInOut', 'inOut', 'fire', '42'],
  clarity: ['nostril', 'box', '44', '88'],
};

interface Spec {
  /** [in, hold, out, hold] in seconds */
  pattern: number[];
  /** energising exercises alternate this quicker rhythm with the normal one */
  fast?: number[];
  energy?: boolean;
  plan: Bi[];
  nose?: 'nose' | 'either';
  holds: HoldKind[];
}

const EX: Record<Exercise, Spec> = {
  nostril: {
    pattern: [4, 6, 6, 0],
    plan: [
      { en: 'We will practise alternate nostril breathing, starting with the right thumb closing the right nostril from the outside.', it: 'Faremo la respirazione a narici alternate, cominciando con il pollice destro che chiude la narice destra dall\'esterno.' },
      { en: 'We breathe in through the left nostril for four, close it with the ring finger and hold for six, then lift the thumb and breathe out through the right for six.', it: 'Inspiriamo dalla narice sinistra per quattro, la chiudiamo con l\'anulare e tratteniamo per sei, poi solleviamo il pollice ed espiriamo dalla destra per sei.' },
      { en: 'Then we do the same from the other side.', it: 'Poi facciamo lo stesso dall\'altra parte.' },
    ],
    holds: ['out'],
  },
  box: {
    pattern: [4, 4, 4, 4],
    plan: [
      { en: 'We will practise box breathing, four counts for each side: in through the nose for four, hold for four, out through the mouth for four, and hold for four.', it: 'Faremo la respirazione quadrata, quattro tempi per lato: inspiriamo dal naso per quattro, tratteniamo per quattro, espiriamo dalla bocca per quattro e tratteniamo per quattro.' },
    ],
    holds: ['outIn'],
  },
  '44': {
    pattern: [4, 0, 4, 0],
    plan: [{ en: 'We will practise equal breathing: in for four counts, and out for four.', it: 'Faremo una respirazione a parti uguali: inspirando per quattro tempi ed espirando per quattro.' }],
    nose: 'nose',
    holds: ['outIn'],
  },
  '88': {
    pattern: [8, 0, 8, 0],
    plan: [{ en: 'We will practise equal breathing: in for eight counts, and out for eight.', it: 'Faremo una respirazione a parti uguali: inspirando per otto tempi ed espirando per otto.' }],
    nose: 'nose',
    holds: ['outIn'],
  },
  '478': {
    pattern: [4, 7, 8, 0],
    plan: [{ en: 'We will do a calming breathing practice: in through the nose for four, hold for seven, and out through the mouth for eight.', it: 'Faremo una pratica di respirazione calmante: inspirando dal naso per quattro, trattenendo per sette ed espirando dalla bocca per otto.' }],
    holds: ['out', 'outIn'],
  },
  '46': {
    pattern: [4, 0, 6, 0],
    plan: [{ en: 'We will do a calming breathing practice: in for four counts, and out for six.', it: 'Faremo una pratica di respirazione calmante: inspirando per quattro tempi ed espirando per sei.' }],
    nose: 'nose',
    holds: ['in', 'inOut'],
  },
  '48': {
    pattern: [4, 0, 8, 0],
    plan: [{ en: 'We will do a calming breathing practice: in for four counts, and out for eight.', it: 'Faremo una pratica di respirazione calmante: inspirando per quattro tempi ed espirando per otto.' }],
    nose: 'nose',
    holds: ['in'],
  },
  fire: {
    pattern: [1, 0, 1, 0],
    fast: [0.5, 0, 0.5, 0],
    energy: true,
    plan: [
      { en: 'We will practise breath of fire, focusing on the breath out: the lower belly pushes the air out in short, quick bursts, and the breath in comes by itself.', it: 'Faremo il respiro di fuoco, concentrandoci sull\'espirazione: il basso ventre spinge fuori l\'aria con colpi brevi e rapidi, e l\'inspirazione arriva da sola.' },
    ],
    holds: ['out'],
  },
  '42': {
    pattern: [4, 0, 2, 0],
    energy: true,
    plan: [{ en: 'We will do an energising breathing practice: a slow breath in for four counts, and a strong breath out for two.', it: 'Faremo una pratica di respirazione energizzante: un\'inspirazione lenta per quattro tempi e un\'espirazione decisa per due.' }],
    nose: 'either',
    holds: ['in'],
  },
  inOut: {
    pattern: [2, 0, 2, 0],
    fast: [1, 0, 1, 0],
    energy: true,
    plan: [{ en: 'We will do an energising breathing practice: a deep breath in, then out, in a steady rhythm.', it: 'Faremo una pratica di respirazione energizzante: un\'inspirazione profonda e poi un\'espirazione, con un ritmo costante.' }],
    nose: 'either',
    holds: ['inOut'],
  },
  inInOut: {
    pattern: [3, 0, 1, 0],
    fast: [1.5, 0, 0.5, 0],
    energy: true,
    plan: [{ en: 'We will do an energising breathing practice: two breaths in, one deep into the belly and one into the chest, and then out.', it: 'Faremo una pratica di respirazione energizzante: due inspirazioni, una nel profondo della pancia e una nel petto, e poi un\'espirazione.' }],
    nose: 'either',
    holds: ['in', 'out'],
  },
};

/** The rhythm [in, hold, out, hold] of a choice (an area: its first exercise). */
export const breathPatternOf = (c: BreathChoice | string): number[] => {
  const ex = (c in AREAS ? AREAS[c as keyof typeof AREAS][0] : c) as Exercise;
  return (EX[ex] ?? EX['46']).pattern;
};

const W = {
  open: [
    { en: 'Let\'s begin by finding a comfortable position, sitting or lying down.', it: 'Cominciamo trovando una posizione comoda, seduti o sdraiati.' },
    { en: 'Start to settle in, sitting or lying down, as comfortably as you can.', it: 'Comincia ad assestarti, seduto o sdraiato, nel modo più comodo possibile.' },
  ] as Bi[],
  breathe: [
    { en: 'Feel the ground supporting you, and take a few long, deep breaths on your own.', it: 'Senti il pavimento che ti sostiene, e fai qualche respiro lungo e profondo per conto tuo.' },
    { en: 'Breathe in deeply through the nose… then open the mouth and sigh it out.', it: 'Inspira profondamente dal naso… poi apri la bocca e lascia uscire un sospiro.' },
    { en: 'Start to tune in to the natural rhythm of your breath.', it: 'Comincia a sintonizzarti con il ritmo naturale del tuo respiro.' },
  ] as Bi[],
  explain: [
    { en: 'Keep breathing easily, and I will explain how this practice will go.', it: 'Continua a respirare con calma, e ti spiego come andrà questa pratica.' },
    { en: 'Breathe comfortably here… and let\'s go over what we will do.', it: 'Respira comodamente… e vediamo cosa faremo.' },
  ] as Bi[],
  nose: { en: 'If you can, breathe through the nose for this practice.', it: 'Se riesci, respira dal naso durante questa pratica.' } as Bi,
  either: { en: 'You can breathe through the nose or the mouth, as you prefer.', it: 'Puoi respirare dal naso o dalla bocca, come preferisci.' } as Bi,
  holdPlan: {
    out: { en: 'Then, at the end of a breath out, we will hold the breath.', it: 'Poi, alla fine di un\'espirazione, tratterremo il respiro.' },
    in: { en: 'Then, at the top of a breath in, we will hold the breath.', it: 'Poi, al culmine di un\'inspirazione, tratterremo il respiro.' },
    outIn: { en: 'Then we will do two breath holds: first after a breath out, then after a breath in.', it: 'Poi faremo due sospensioni del respiro: prima dopo un\'espirazione, poi dopo un\'inspirazione.' },
    inOut: { en: 'Then we will do two breath holds: first after a breath in, then after a breath out.', it: 'Poi faremo due sospensioni del respiro: prima dopo un\'inspirazione, poi dopo un\'espirazione.' },
  } as Record<HoldKind, Bi>,
  pausePlan: { en: 'And then we will rest for a moment.', it: 'E poi faremo una breve pausa.' } as Bi,
  rounds: { en: 'We will do {n} rounds in total.', it: 'Faremo {n} cicli in totale.' } as Bi,
  longer: { en: 'And with each round, the breath hold will get a little longer.', it: 'E a ogni ciclo, la sospensione del respiro si allungherà un po\'.' } as Bi,
  begin: { en: 'When you are ready, let\'s begin.', it: 'Quando sei pronto, cominciamo.' } as Bi,
  thumb: { en: 'Bring the right thumb to the outside of the right nostril, and close it.', it: 'Porta il pollice destro all\'esterno della narice destra, e chiudila.' } as Bi,
  // counting
  in: { en: 'Breathe in', it: 'Inspira' } as Bi,
  hold: { en: 'Hold', it: 'Trattieni' } as Bi,
  out: { en: 'Breathe out', it: 'Espira' } as Bi,
  inNose: { en: 'Breathe in through the nose', it: 'Inspira dal naso' } as Bi,
  outMouth: { en: 'Breathe out through the mouth', it: 'Espira dalla bocca' } as Bi,
  inLeft: { en: 'Breathe in through the left', it: 'Inspira a sinistra' } as Bi,
  inRight: { en: 'Breathe in through the right', it: 'Inspira a destra' } as Bi,
  holdRing: { en: 'Ring finger down, and hold', it: 'Anulare giù, e trattieni' } as Bi,
  holdThumb: { en: 'Thumb down, and hold', it: 'Pollice giù, e trattieni' } as Bi,
  outRight: { en: 'Lift the thumb, breathe out through the right', it: 'Solleva il pollice, espira a destra' } as Bi,
  outLeft: { en: 'Lift the ring finger, breathe out through the left', it: 'Solleva l\'anulare, espira a sinistra' } as Bi,
  outRightShort: { en: 'Breathe out through the right', it: 'Espira a destra' } as Bi,
  outLeftShort: { en: 'Breathe out through the left', it: 'Espira a sinistra' } as Bi,
  // energising rhythms
  inInOut: [{ en: 'In, in, out.', it: 'Dentro, dentro, fuori.' }, { en: 'Belly, chest, release.', it: 'Pancia, petto, rilascia.' }] as Bi[],
  inInOutFast: { en: 'In, in, out. In, in, out. In, in, out.', it: 'Dentro, dentro, fuori. Dentro, dentro, fuori. Dentro, dentro, fuori.' } as Bi,
  inOutFast: { en: 'In, out, in, out, in, out.', it: 'Dentro, fuori, dentro, fuori, dentro, fuori.' } as Bi,
  fire: { en: 'Out, out, out, out.', it: 'Fuori, fuori, fuori, fuori.' } as Bi,
  fireBelly: { en: 'The belly pushes the air out.', it: 'La pancia spinge fuori l\'aria.' } as Bi,
  fireFast: { en: 'Out, out, out, out, out, out.', it: 'Fuori, fuori, fuori, fuori, fuori, fuori.' } as Bi,
  faster: { en: 'Same rhythm, now a little faster.', it: 'Stesso ritmo, ora un po\' più veloce.' } as Bi,
  slower: { en: 'And slow down again.', it: 'E ora rallenta di nuovo.' } as Bi,
  // on your own
  own: { en: 'Now continue on your own.', it: 'Ora continua per conto tuo.' } as Bi,
  keep: { en: 'Good, keep going like this.', it: 'Bene, continua così.' } as Bi,
  oneMore: { en: 'One more cycle.', it: 'Ancora un ciclo.' } as Bi,
  calmTips: [
    { en: 'Stay with the rhythm.', it: 'Rimani nel ritmo.' },
    { en: 'As you breathe, start to let go of anything you don\'t need.', it: 'Mentre respiri, comincia a lasciare andare ciò che non ti serve.' },
    { en: 'Keep the shoulders and the neck soft.', it: 'Tieni morbide le spalle e il collo.' },
    { en: 'Let each breath out be a little slower and softer.', it: 'Lascia che ogni espirazione sia un po\' più lenta e morbida.' },
    { en: 'If the mind wanders, come back to the count.', it: 'Se la mente si distrae, torna a contare.' },
  ] as Bi[],
  energyTips: [
    { en: 'Keep the shoulders and the neck soft.', it: 'Tieni morbide le spalle e il collo.' },
    { en: 'If you start to feel warm, that\'s normal: stay with the breath.', it: 'Se cominci a sentire caldo è normale: rimani con il respiro.' },
    { en: 'A tingling feeling is normal too: keep breathing.', it: 'Anche un formicolio è normale: continua a respirare.' },
    { en: 'Feel the warmth building in the body.', it: 'Senti il calore che cresce nel corpo.' },
    { en: 'Notice if you are starting to feel more awake.', it: 'Nota se cominci a sentirti più sveglio.' },
    { en: 'Keep your focus on the rhythm of the breath.', it: 'Mantieni l\'attenzione sul ritmo del respiro.' },
  ] as Bi[],
  // the breath hold
  holdNow: { en: 'Now the breath hold.', it: 'Ora la sospensione del respiro.' } as Bi,
  release: { en: 'Now let the exercise go.', it: 'Ora lascia andare l\'esercizio.' } as Bi,
  hand: { en: 'Lower the hand, and take a long breath in.', it: 'Abbassa la mano e fai una lunga inspirazione.' } as Bi,
  big: { en: 'Take a big breath in, filling the lungs.', it: 'Fai una grande inspirazione, riempi i polmoni.' } as Bi,
  outHold: { en: 'Then breathe out, and hold the breath out.', it: 'Poi espira, e trattieni a polmoni vuoti.' } as Bi,
  outAll: { en: 'And breathe out completely.', it: 'Ed espira completamente.' } as Bi,
  inHold: { en: 'Now breathe in again, and hold at the top.', it: 'Ora inspira di nuovo, e trattieni al culmine.' } as Bi,
  outHold2: { en: 'Now breathe out all the way, and hold.', it: 'Ora espira fino in fondo, e trattieni.' } as Bi,
  holdFor: { en: 'Hold for {n} seconds.', it: 'Rimani così per {n} secondi.' } as Bi,
  bigIn: { en: 'Take a big, deep breath in.', it: 'Fai un\'inspirazione grande e profonda.' } as Bi,
  pause: { en: 'Take a short break, and breathe naturally.', it: 'Fai una breve pausa, e respira in modo naturale.' } as Bi,
  again: { en: 'Let\'s do another round, just like before.', it: 'Facciamo un altro ciclo, come prima.' } as Bi,
  last: { en: 'Last round of breathing, just like before.', it: 'Ultimo ciclo di respirazione, come prima.' } as Bi,
  go: { en: 'Let\'s begin.', it: 'Cominciamo.' } as Bi,
  // the close
  letGo: { en: 'Let everything go, and just breathe.', it: 'Lascia andare tutto, e respira e basta.' } as Bi,
  notice: { en: 'Before we finish, notice how you feel.', it: 'Prima di concludere, nota come ti senti.' } as Bi,
  wish: { en: 'Have a wonderful rest of your day.', it: 'Ti auguro uno splendido proseguimento di giornata.' } as Bi,
  bye: { en: 'See you next time.', it: 'Ci vediamo la prossima volta.' } as Bi,
};

/** The counts, from two to eight (the same words as the sleep count down). */
const NUM = {
  en: ['Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'],
  it: ['Due', 'Tre', 'Quattro', 'Cinque', 'Sei', 'Sette', 'Otto'],
};

/** Spoken length of a line, roughly. */
const say = (text: string) => Math.max(2.5, text.split(/\s+/).length * 0.42 + 1);

/** Seconds between words of encouragement, from the least guidance to the most. */
const TIP_GAP = [60, 35, 20, 14, 10];

export interface BreathworkOptions {
  minutes: number;
  choice: BreathChoice | string;
  /** the longest breath hold, in seconds (0 = none) */
  hold: number;
  /** 0 (least talking) … 4 (most) */
  guidance: number;
  lang: Lang;
}

export function breathworkSegments(o: BreathworkOptions, r: Rng): Segment[] {
  const L = o.lang === 'it' ? 'it' : 'en';
  const X = (b: Bi) => b[L];
  // (lines with a number are put in the session's language right away)
  const N = (b: Bi, n: number) => (o.lang === 'en' || o.lang === 'it' ? b[L] : medText(b.en, o.lang)).replace('{n}', String(n));
  const T_ = (en: string, it: string) => (L === 'it' ? it : en);
  const T = Math.max(1, o.minutes) * 60;
  const g = Math.max(0, Math.min(4, Math.round(o.guidance)));
  const choice = (BREATH_CHOICES as readonly string[]).includes(o.choice) ? (o.choice as BreathChoice) : 'calm';
  const id: Exercise = choice in AREAS ? r.pick(AREAS[choice as keyof typeof AREAS]) : (choice as Exercise);
  const ex = EX[id];
  const short = T < 180;
  const picked = r.pick(ex.holds);
  // (a short practice holds the breath once)
  const holdKind: HoldKind = short && picked.length > 3 ? (picked.startsWith('out') ? 'out' : 'in') : picked;
  const n = short ? 1 : Math.max(1, Math.round(T / 300));
  // (a very short practice keeps the hold short, or leaves it out)
  // (and a hold takes at most a little of a short practice, under half of a five-minute round)
  const H = Math.max(0, Math.min(short ? (T < 120 ? 0 : 10) : Math.floor((T < 300 ? T * 0.12 : (T / n) * 0.4) / 5) * 5, Math.round(o.hold)));
  const holdOf = (k: number) => (n > 1 && k === 0 ? Math.max(5, Math.round((H * 0.75) / 5) * 5) : H);
  const second = Math.min(10, H);
  const tips = r.shuffle([...(ex.energy ? W.energyTips : W.calmTips)]);
  let tipAt = 0;

  // a line-by-line track, for the cues of one segment
  const track = () => {
    const cues: Cue[] = [];
    let t = 0;
    return {
      cues,
      line(text: string, after = 0.6) {
        cues.push({ at: t + 0.5, text });
        t += say(text) + after;
      },
      wait(s: number) {
        t += s;
      },
      get t() {
        return t;
      },
    };
  };
  const segs: Segment[] = [];
  const audio = (title: string, phase: string, tr: ReturnType<typeof track>, extra = 1): Segment => ({ kind: 'audio', title, phase, duration: Math.round(tr.t + extra), intensity: 0, cues: tr.cues });

  // ── settle, and the plan told in advance
  const intro = track();
  intro.line(X(r.pick(W.open)), 1.5);
  if (!short) {
    intro.line(X(r.pick(W.breathe)), 6);
    intro.line(X(r.pick(W.explain)), 1);
  }
  ex.plan.slice(0, short ? 1 : undefined).forEach((p) => intro.line(X(p)));
  if (ex.nose && !short) intro.line(X(ex.nose === 'nose' ? W.nose : W.either));
  if (H > 0) intro.line(X(W.holdPlan[holdKind]));
  if (n > 1) {
    intro.line(X(W.pausePlan));
    intro.line(N(W.rounds, n));
    if (H > 5) intro.line(X(W.longer));
  }
  intro.line(X(id === 'nostril' ? W.thumb : W.begin), 1.5);
  segs.push(audio(T_('Intro', 'Introduzione'), 'intro', intro));

  // ── the breath hold closing each round
  const holdSeg = (k: number) => {
    const tr = track();
    const h = holdOf(k);
    if (h <= 0) {
      tr.line(X(W.release));
      tr.line(X(W.bigIn), 2);
      tr.line(X(W.outAll), 2);
      return audio(T_('Release', 'Rilascio'), 'hold', tr);
    }
    tr.line(X(W.holdNow));
    tr.line(X(id === 'nostril' ? W.hand : W.big), 2);
    const outFirst = holdKind === 'out' || holdKind === 'outIn';
    if (outFirst) tr.line(X(W.outHold));
    else {
      tr.line(X(W.outAll), 1.5);
      tr.line(X(W.inHold));
    }
    tr.line(N(W.holdFor, h), 0);
    tr.wait(h - say(N(W.holdFor, h)) + 1);
    if (holdKind === 'outIn' || holdKind === 'inOut') {
      tr.line(X(holdKind === 'outIn' ? W.inHold : W.outHold2));
      tr.line(N(W.holdFor, second), 0);
      tr.wait(second - say(N(W.holdFor, second)) + 1);
    }
    const nowOut = holdKind === 'out' || holdKind === 'inOut';
    if (nowOut) tr.line(X(W.bigIn), 2);
    tr.line(X(W.outAll), 2);
    return audio(T_('Breath hold', 'Sospensione del respiro'), 'hold', tr);
  };
  const restSeg = (k: number) => {
    const tr = track();
    tr.line(X(W.pause), 0);
    tr.wait(14);
    tr.line(X(k === n - 2 && n > 2 ? W.last : W.again));
    if (id === 'nostril') tr.line(X(W.thumb));
    tr.line(X(W.go), 1);
    return audio(T_('Pause', 'Pausa'), 'rest', tr);
  };
  const close = track();
  if (T >= 120) close.line(X(W.letGo), short ? 4 : 12);
  if (T >= 240) close.line(X(W.notice), 4);
  if (!short) close.line(X(W.wish));
  close.line(X(W.bye), 0.5);
  const closeSeg = audio(T_('Close', 'Chiusura'), 'close', close, 1.5);

  // (a one-minute practice is only the breathing)
  const holds = T < 120 ? [] : Array.from({ length: n }, (_, k) => holdSeg(k));
  const rests = Array.from({ length: n - 1 }, (_, k) => restSeg(k));
  const fixed = [segs[0], ...holds, ...rests, closeSeg].reduce((a, s) => a + s.duration, 0);
  const each = Math.max(20, Math.floor((T - fixed) / n));

  // ── the breathing itself
  const tip = () => X(tips[tipAt++ % tips.length]);
  const breathSeg = (pattern: number[], dur: number, cues: Cue[]): Segment => ({ kind: 'breath', title: T_('Guided breathing', 'Respirazione guidata'), phase: 'breath', duration: Math.round(dur), intensity: 0.1, cues, pattern });
  /** a counted exercise: counted aloud, then named, then on your own */
  const counted = (k: number, dur: number): Segment[] => {
    const p = ex.pattern;
    const cyc = p.reduce((a, b) => a + b, 0);
    const cycles = Math.max(1, Math.floor(dur / cyc));
    const full = k === 0 ? [1, 1, 2, 2, 3][g] : 0;
    const named = [1, 2, 2, 3, 3][g];
    const cues: Cue[] = [];
    const words = (c: number, first: boolean): Bi[] => {
      if (id === 'nostril')
        return c % 2 === 0 ? [W.inLeft, first ? W.holdRing : W.hold, first ? W.outRight : W.outRightShort, W.hold] : [W.inRight, first ? W.holdThumb : W.hold, first ? W.outLeft : W.outLeftShort, W.hold];
      const nose = first && (id === 'box' || id === '478');
      return [nose ? W.inNose : W.in, W.hold, nose ? W.outMouth : W.out, W.hold];
    };
    const sayCycle = (c: number, count: boolean) => {
      let at = c * cyc;
      words(c, c < 2 && k === 0).forEach((w, ph) => {
        if (p[ph] <= 0) return;
        cues.push({ at: at + 0.2, text: X(w) });
        if (count) for (let i = 2; i <= p[ph]; i++) cues.push({ at: at + i - 1 + 0.2, text: NUM[L][i - 2] });
        at += p[ph];
      });
    };
    let c = 0;
    for (; c < Math.min(cycles, full); c++) sayCycle(c, true);
    for (; c < Math.min(cycles, full + named); c++) sayCycle(c, false);
    if (c < cycles - 1) cues.push({ at: c * cyc + 0.2, text: X(k === 0 ? W.own : W.keep) });
    // then a word now and then, or the names of the phases once more
    const gap = TIP_GAP[g];
    let next = (c + 1) * cyc + gap;
    let named2 = false;
    for (let j = c + 1; j < cycles - 2; j++) {
      if (j * cyc < next) continue;
      if (named2) sayCycle(j, false);
      else cues.push({ at: j * cyc + 0.2, text: tip() });
      named2 = !named2;
      next = j * cyc + gap;
    }
    if (cycles >= 6 && g > 0) cues.push({ at: (cycles - 1) * cyc + 0.2, text: X(W.oneMore) });
    return [breathSeg(p, dur, cues)];
  };
  /** an energising rhythm: the normal pace and a quicker one, in turn */
  const rhythmic = (k: number, dur: number): Segment[] => {
    const parts = Math.max(1, Math.round(dur / 50));
    const out: Segment[] = [];
    let used = 0;
    for (let q = 0; q < parts; q++) {
      const d = q === parts - 1 ? dur - used : Math.round(dur / parts);
      used += d;
      const fast = q % 2 === 1 && !!ex.fast;
      const p = fast ? ex.fast! : ex.pattern;
      const cyc = p.reduce((a, b) => a + b, 0);
      const cues: Cue[] = [];
      let t = 0.2;
      if (q > 0) {
        cues.push({ at: t, text: X(fast ? W.faster : W.slower) });
        t += 3;
      }
      const chant = (b: Bi) => {
        cues.push({ at: t, text: X(b) });
        t += say(X(b));
      };
      if (fast) chant(id === 'fire' ? W.fireFast : id === 'inOut' ? W.inOutFast : W.inInOutFast);
      else if (id === 'inOut') {
        for (let c = 0; c < (q === 0 && k === 0 ? 3 : 2); c++) {
          const at = Math.ceil(t / cyc) * cyc + 0.2;
          cues.push({ at, text: X(W.in) }, { at: at + p[0], text: X(W.out) });
          t = at + cyc;
        }
      } else if (id === 'fire') {
        chant(W.fire);
        if (q === 0) chant(W.fireBelly);
        chant(W.fire);
      } else for (let c = 0; c < (q === 0 && k === 0 ? 3 : 2); c++) chant(W.inInOut[c % 2]);
      if (q === 0) {
        cues.push({ at: t + 2, text: X(k === 0 ? W.own : W.keep) });
        t += 6;
      }
      for (t += TIP_GAP[g] / 2; t < d - 8; t += TIP_GAP[g]) cues.push({ at: t, text: tip() });
      out.push(breathSeg(p, d, cues));
    }
    return out;
  };

  const body: Segment[] = [];
  for (let k = 0; k < n; k++) {
    body.push(...(ex.fast ? rhythmic(k, each) : counted(k, each)));
    if (holds[k]) body.push(holds[k]);
    if (k < n - 1) body.push(rests[k]);
  }
  segs.push(...body, closeSeg);
  // the breathing of the last round takes up the seconds left over
  const lastBreath = [...segs].reverse().find((s) => s.kind === 'breath')!;
  lastBreath.duration = Math.max(10, lastBreath.duration + T - segs.reduce((a, s) => a + s.duration, 0));
  // (no word past the end of its stretch)
  segs.forEach((s) => (s.cues = s.cues.filter((c) => c.at < s.duration - 0.5)));
  return segs;
}
