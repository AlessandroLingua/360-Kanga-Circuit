import { ph, tr, hasLang } from './phrases';
import type { Cue, InstructionLevel, L10n, Lang, Move } from './types';

/** Refinements for a hold, between the setup and the release (the Italian lines are recorded already). */
const HOLD_LINES: L10n[] = [
  { en: 'With each breath out, let go of a little more effort.', it: "A ogni espirazione lascia andare un po' più di sforzo.", es: 'Con cada exhalación, suelta un poco más de esfuerzo.', fr: "À chaque expiration, relâche un peu plus d'effort.", de: 'Lass mit jedem Ausatmen ein wenig mehr Anstrengung los.', pt: 'A cada expiração, solte um pouco mais de esforço.' },
  { en: 'Notice where you are holding tension right now, and breathe into that place.', it: 'Nota dove stai trattenendo tensione in questo momento e respira in quel punto.', es: 'Observa dónde estás reteniendo tensión ahora mismo y respira hacia ese lugar.', fr: 'Remarque où tu retiens de la tension en ce moment, et respire dans cet endroit.', de: 'Bemerke, wo du gerade Spannung hältst, und atme in diese Stelle.', pt: 'Note onde está segurando tensão agora e respire para esse lugar.' },
  { en: 'Let each exhale be a little longer than the inhale.', it: "Lascia che ogni espirazione sia un po' più lunga dell'inspirazione.", es: 'Deja que cada exhalación sea un poco más larga que la inhalación.', fr: "Laisse chaque expiration être un peu plus longue que l'inspiration.", de: 'Lass jedes Ausatmen etwas länger sein als das Einatmen.', pt: 'Deixe cada expiração ser um pouco mais longa que a inspiração.' },
  { en: 'Soften the belly. Let the breath slow down on its own.', it: 'Ammorbidisci la pancia. Lascia che il respiro rallenti da solo.', es: 'Suaviza el vientre. Deja que la respiración se calme sola.', fr: "Détends le ventre. Laisse le souffle ralentir de lui-même.", de: 'Mach den Bauch weich. Lass den Atem von selbst langsamer werden.', pt: 'Suavize a barriga. Deixe a respiração desacelerar sozinha.' },
  { en: 'Notice the tiny pause at the end of each exhale.', it: 'Nota la piccola pausa alla fine di ogni espirazione.', es: 'Observa la pequeña pausa al final de cada exhalación.', fr: 'Remarque la petite pause à la fin de chaque expiration.', de: 'Bemerke die kleine Pause am Ende jedes Ausatmens.', pt: 'Note a pequena pausa no fim de cada expiração.' },
  { en: 'Let it be easy.', it: 'Lascia che sia facile.', es: 'Deja que sea fácil.', fr: 'Laisse-le être facile.', de: 'Lass es leicht sein.', pt: 'Deixe ser fácil.' },
];
const MOVE_WITH_BREATH: L10n = { en: 'Move with the breath.', it: 'Muoviti con il respiro.', es: 'Muévete con la respiración.', fr: 'Bouge avec le souffle.', de: 'Bewege dich mit dem Atem.', pt: 'Mova-se com a respiração.' };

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

/**
 * Build spoken/subtitle cues for one held or repeated move.
 *
 * Down Dog's teacher talks most of the time (about 70% of a class, short lines with ~1.5 s
 * between them): the pose name, then how to set it up, then the breath, then small refinements.
 * Standard instruction does the same with lines that are recorded already: name and short cue,
 * the full setup, the breath for a moving pose, then steady breath and softening prompts for a hold.
 * `pre` ("Now the other side.") opens the first line.
 */
export function moveCues(m: Move, duration: number, o: CueOpts, side?: 'right' | 'left', isFlowStep = false, pre?: string): Cue[] {
  const name = moveName(m, o);
  const sideTxt = side ? `, ${ph(side === 'right' ? 'rightSide' : 'leftSide', o.lang)}` : '';
  const cues: Cue[] = [];
  const level = o.instruction;
  const lead = pre ? `${pre} ` : '';

  if (isFlowStep) {
    // single-breath movements inside a flow: just the name
    cues.push({ at: 0, text: `${lead}${name}${sideTxt}` });
    return cues;
  }

  const fullCue = hasLang(m.cue, o.lang) ? tr(m.cue, o.lang) : ph('breatheDeep', o.lang);
  const shortCue = hasLang(m.short, o.lang) ? tr(m.short, o.lang) : '';
  let open: string;
  if (level === 'full') open = `${ph('comeInto', o.lang)} ${name}${sideTxt}. ${fullCue}`;
  else if (level === 'least') open = `${name}${sideTxt}`;
  else open = `${name}${sideTxt}. ${shortCue}`.trim();
  cues.push({ at: 0, text: `${lead}${open}` });
  // defaultSilence and least: silence while holding
  if (level !== 'full' && level !== 'default') return cues;

  const GAP = 1.6;
  // the last seconds belong to the change of pose (and the next pose's name)
  const end = duration - 2.5;
  let t = speakTime(cues[0].text) + GAP;
  // standard: after the name, how to set the pose up
  if (level === 'default' && hasLang(m.cue, o.lang) && fullCue !== shortCue) t = place(cues, fullCue, t, end) + GAP;
  const moving = m.frames.length > 1;
  const breath = Math.max(2.5, o.breathSec);
  const inOut = `${ph('inhale', o.lang)}… ${ph('exhale', o.lang)}…`;
  // a moving pose: breathe the first rounds with the movement
  if (moving) for (let k = 0; k < 3; k++) t = place(cues, inOut, t, end) + breath * 2 - speakTime(inOut);
  // then a refinement every couple of breaths, a different line each time
  const k0 = [...m.id].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  const rot = <T,>(a: T[]) => a.map((_, i) => a[(i + k0) % a.length]);
  const pool = moving
    ? [tr(MOVE_WITH_BREATH, o.lang), inOut, ph('keepMoving', o.lang), tr(HOLD_LINES[2], o.lang)]
    : [ph('breatheDeep', o.lang), ...rot(HOLD_LINES).map((l) => tr(l, o.lang)), ph(m.intensity >= 3 ? 'stayHere' : 'soften', o.lang)];
  const hold = !moving && duration > 25;
  const releaseAt = hold ? end - speakTime(ph('release', o.lang)) : end;
  // (a long hold goes round the lines again: by then the first ones are a minute away)
  for (const line of duration > 90 ? [...pool, ...pool] : pool) {
    if (t + breath * 2 >= releaseAt) break;
    const at = t + breath * 0.5;
    const next = place(cues, line, at, releaseAt);
    if (next !== at) t = next + GAP;
  }
  if (hold) place(cues, ph('release', o.lang), Math.max(releaseAt, t), duration);
  return cues;
}
