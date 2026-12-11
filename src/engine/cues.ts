import { ph, tr, hasLang } from './phrases';
import type { Cue, InstructionLevel, L10n, Lang, Move } from './types';
import { AGAIN, breathFor, FOCUS_LINES, lcFirst, MOVING_LINES, POSITION_LINES, RELEASE_LINES, rotate } from './coach';

/** Refinements for a hold, between the setup and the release (the Italian lines are recorded already). */
const HOLD_LINES: L10n[] = [
  { en: 'With each breath out, let go of a little more effort.', it: "A ogni espirazione lascia andare un po' più di sforzo.", es: 'Con cada exhalación, suelta un poco más de esfuerzo.', fr: "À chaque expiration, relâche un peu plus d'effort.", de: 'Lass mit jedem Ausatmen ein wenig mehr Anstrengung los.', pt: 'A cada expiração, solte um pouco mais de esforço.' },
  { en: 'Notice where you are holding tension right now, and breathe into that place.', it: 'Nota dove stai trattenendo tensione in questo momento e respira in quel punto.', es: 'Observa dónde estás reteniendo tensión ahora mismo y respira hacia ese lugar.', fr: 'Remarque où tu retiens de la tension en ce moment, et respire dans cet endroit.', de: 'Bemerke, wo du gerade Spannung hältst, und atme in diese Stelle.', pt: 'Note onde está segurando tensão agora e respire para esse lugar.' },
  { en: 'Let each exhale be a little longer than the inhale.', it: "Lascia che ogni espirazione sia un po' più lunga dell'inspirazione.", es: 'Deja que cada exhalación sea un poco más larga que la inhalación.', fr: "Laisse chaque expiration être un peu plus longue que l'inspiration.", de: 'Lass jedes Ausatmen etwas länger sein als das Einatmen.', pt: 'Deixe cada expiração ser um pouco mais longa que a inspiração.' },
  { en: 'Soften the belly. Let the breath slow down on its own.', it: 'Ammorbidisci la pancia. Lascia che il respiro rallenti da solo.', es: 'Suaviza el vientre. Deja que la respiración se calme sola.', fr: "Détends le ventre. Laisse le souffle ralentir de lui-même.", de: 'Mach den Bauch weich. Lass den Atem von selbst langsamer werden.', pt: 'Suavize a barriga. Deixe a respiração desacelerar sozinha.' },
  { en: 'Notice the tiny pause at the end of each exhale.', it: 'Nota la piccola pausa alla fine di ogni espirazione.', es: 'Observa la pequeña pausa al final de cada exhalación.', fr: 'Remarque la petite pause à la fin de chaque expiration.', de: 'Bemerke die kleine Pause am Ende jedes Ausatmens.', pt: 'Note a pequena pausa no fim de cada expiração.' },
  { en: 'Let it be easy.', it: 'Lascia che sia facile.', es: 'Deja que sea fácil.', fr: 'Laisse-le être facile.', de: 'Lass es leicht sein.', pt: 'Deixe ser fácil.' },
];

export interface CueOpts {
  lang: Lang;
  instruction: InstructionLevel;
  sanskrit: boolean;
  breathSec: number;
}

export const moveName = (m: Move, o: { lang: Lang; sanskrit: boolean }) =>
  o.sanskrit && m.sanskrit ? m.sanskrit : tr(m.name, o.lang);

/** Rough seconds the teacher needs to say a line (recorded voices run ~13 characters a second). */
export const speakTime = (text: string) => text.length / 13;

/**
 * Lays lines one after another from `from`, never over each other (the player skips a line while the
 * teacher is still talking), each starting once the previous one is said plus a breath of quiet.
 * Returns where the voice is free again.
 */
function place(cues: Cue[], text: string, at: number, end: number) {
  if (!text || at + speakTime(text) > end) return at;
  cues.push({ at: Math.round(at * 10) / 10, text });
  return at + speakTime(text);
}

/** What the teacher has said so far in the class: how often each pose came, and the side of the last one. */
export interface CueCtx {
  seen: Map<string, number>;
  prevSide?: 'right' | 'left';
  /** Side each pose was last done on. */
  lastSide?: Map<string, 'right' | 'left' | undefined>;
}

/**
 * Build spoken/subtitle cues for one held or repeated move.
 *
 * Down Dog's teacher talks most of the time (about 70% of a class, short lines with ~1.5 s
 * between them): the pose name, then how to set it up, then refinements for that pose. A flow step
 * is led by the breath ("Exhale, forward fold"); a pose is explained only the first time it comes
 * (the second side or a return just names it, "Again, …"); moving poses get prompts about the
 * movement instead of counted breaths; holds get lines about what the pose works (coach.ts).
 * `pre` ("Now the other side.") opens the first line.
 */
export function moveCues(m: Move, duration: number, o: CueOpts, side?: 'right' | 'left', isFlowStep = false, pre?: string, ctx?: CueCtx): Cue[] {
  const name = moveName(m, o);
  const ownName = o.sanskrit && m.sanskrit ? name : lcFirst(name, o.lang);
  const sideTxt = side ? `, ${ph(side === 'right' ? 'rightSide' : 'leftSide', o.lang)}` : '';
  const cues: Cue[] = [];
  const level = o.instruction;
  const lead = pre ? `${pre} ` : '';
  const times = ctx?.seen.get(m.id) ?? 0;
  const prevSide = ctx?.prevSide;
  // the same pose on the other side right after the first is not a return
  const otherSide = !!side && !!ctx?.lastSide?.has(m.id) && ctx.lastSide.get(m.id) !== side;
  if (ctx) {
    ctx.seen.set(m.id, times + 1);
    ctx.prevSide = side;
    (ctx.lastSide ??= new Map()).set(m.id, side);
  }
  const shortCue = hasLang(m.short, o.lang) ? tr(m.short, o.lang) : '';

  if (isFlowStep) {
    // single-breath movements inside a flow: the breath leads, the side only when it changes,
    // and a short hint the first time the pose shows up
    const br = level === 'least' ? undefined : breathFor(m);
    let text = br ? `${ph(br, o.lang)}, ${ownName}` : name;
    if (side && (!ctx || side !== prevSide)) text += sideTxt;
    if (!times && shortCue && level !== 'least' && speakTime(`${lead}${text}. ${shortCue}`) < duration - 0.5) text += `. ${shortCue}`;
    cues.push({ at: 0, text: `${lead}${text}` });
    return cues;
  }

  const moving = m.frames.length > 1;
  const fullCue = hasLang(m.cue, o.lang) ? tr(m.cue, o.lang) : ph('breatheDeep', o.lang);
  // a return (not the second side, which `pre` announces) is named as one and not explained again
  const again = times > 0 && !pre && !otherSide && !moving && level !== 'least' ? `${tr(AGAIN[times % AGAIN.length], o.lang)} ` : '';
  const called = again ? `${again}${ownName}` : name;
  // Down Dog's two levels: "Complete" (full) talks through every hold, "Less" (default) guides into
  // the pose and then leaves silence; both explain a pose only the first time it comes
  let open: string;
  if (level === 'least') open = `${name}${sideTxt}`;
  else if (times > 0) open = `${called}${sideTxt}. ${times === 1 && !pre && !otherSide ? shortCue : ''}`.trim();
  else open = `${name}${sideTxt}. ${shortCue}`.trim();
  cues.push({ at: 0, text: `${lead}${open}` });
  if (level !== 'full' && level !== 'default') return cues;

  const GAP = 1.6;
  // the last seconds belong to the change of pose (and the next pose's name)
  const end = duration - 2.5;
  let t = speakTime(cues[0].text) + GAP;
  // after the name, how to set the pose up (only the first time)
  if (!times && hasLang(m.cue, o.lang) && fullCue !== shortCue) t = place(cues, fullCue, t, end) + GAP;
  const breath = Math.max(2.5, o.breathSec);
  const hold = !moving && duration > 25;
  const release = tr(RELEASE_LINES[(([...m.id].reduce((a, ch) => a + ch.charCodeAt(0), 0) + times) % RELEASE_LINES.length)], o.lang);
  if (level === 'default') {
    // "Less": into the pose, then silence until it is time to come out
    if (hold) place(cues, release, Math.max(end - speakTime(release), t), duration);
    return cues;
  }
  // then a refinement every couple of breaths, a different line each time
  const k0 = [...m.id].reduce((a, ch) => a + ch.charCodeAt(0), 0) + times;
  const focus = m.focus.flatMap((f) => FOCUS_LINES[f] ?? []);
  const pos = POSITION_LINES[m.position];
  const pool = (
    moving
      ? [...rotate(MOVING_LINES.filter((_, i) => i !== 3), k0), HOLD_LINES[2], MOVING_LINES[3]]
      : [...rotate(focus, k0), ...(pos ? [pos] : []), ...rotate(HOLD_LINES, k0)]
  ).map((x) => tr(x, o.lang));
  if (!moving) pool.push(ph(m.intensity >= 3 ? 'stayHere' : 'soften', o.lang));
  const releaseAt = hold ? end - speakTime(release) : end;
  // (a long hold goes round the lines again: by then the first ones are a minute away)
  for (const line of duration > 90 ? [...pool, ...pool] : [...new Set(pool)]) {
    if (t + breath * 2 >= releaseAt) break;
    const at = t + breath * 0.5;
    const next = place(cues, line, at, releaseAt);
    if (next !== at) t = next + GAP;
  }
  if (hold) place(cues, release, Math.max(releaseAt, t), duration);
  return cues;
}
