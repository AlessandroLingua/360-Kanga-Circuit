// Sanity check for the generative engine: every style/duration produces a session of the requested length.
import { generateYoga, DEFAULT_YOGA, type YogaConfig } from '../src/engine/yoga.ts';
import { generateNidra, generateMeditation, DEFAULT_MEDITATION } from '../src/engine/mind.ts';
import { generateFitness, DEFAULT_FITNESS, REGION_CAP, levelFromRegions } from '../src/engine/fitness.ts';
import { MIX_PRESETS, allowed, PRACTICE_TYPES, YOGA_MODE_OF, type PracticeType } from '../src/engine/practice.ts';
import { YOGA } from '../src/engine/library/yoga.ts';
import { buildPractice } from '../src/screens/practiceSession.ts';
import { getState, type AppState } from '../src/store/store.ts';
import { figureAt, getMove } from '../src/engine/animate.ts';
import { skeleton } from '../src/engine/figure.ts';
import { yogaRestMove } from '../src/engine/yoga.ts';

let fail = 0;
const check = (label: string, got: number, want: number, tol: number) => {
  const ok = Math.abs(got - want) <= tol;
  if (!ok) fail++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label.padEnd(44)} ${Math.round(got)}s / ${want}s`);
};
const styles = ['vinyasa', 'hatha', 'gentle', 'restorative', 'yin', 'ashtanga', 'sunSalutation'] as const;
for (const style of styles) for (const minutes of [5, 10, 30, 60, 90]) for (const level of [1, 3, 5] as const) {
  const s = generateYoga({ ...DEFAULT_YOGA, style, minutes, level, savasanaMin: minutes >= 30 ? 5 : 1 }, 1234 + minutes + level);
  check(`yoga ${style} ${minutes}m L${level} (${s.segments.length} seg)`, s.totalSeconds, minutes * 60, Math.max(30, minutes * 60 * 0.1));
}
for (const style of styles) for (let seed = 0; seed < 30; seed++) {
  const s = generateYoga({ ...DEFAULT_YOGA, style, minutes: 45, level: ((seed % 5) + 1) as 1 }, seed);
  const dup = s.segments.findIndex((x, i) => i > 0 && x.moveId === s.segments[i - 1].moveId && x.side === s.segments[i - 1].side);
  if (dup >= 0) { fail++; console.log(`FAIL consecutive duplicate ${style} seed ${seed}: ${s.segments[dup].moveId}`); }
  const tooLong = s.segments.find((x) => x.kind === 'move' && x.cues[0] && x.cues[0].text.split(' ').length * 0.42 > x.duration + 6);
  if (tooLong) { fail++; console.log(`FAIL cue longer than pose ${style} seed ${seed}: ${tooLong.title} ${tooLong.duration}s`); }
}
for (const style of ['vinyasa', 'hatha', 'gentle', 'yin'] as const) for (let seed = 0; seed < 20; seed++) {
  const s = generateYoga({ ...DEFAULT_YOGA, style, minutes: 60, level: 5 }, seed);
  const floor = s.segments.filter((x) => x.phase === 'floor' && !x.side && x.duration > 10).map((x) => x.moveId);
  if (new Set(floor).size < floor.length) { fail++; console.log(`FAIL repeated floor pose ${style} seed ${seed}: ${floor.join(',')}`); }
}
console.log('ok   no consecutive duplicates / cues fit / no repeats per phase');
const a = generateYoga({ ...DEFAULT_YOGA }, 42), b = generateYoga({ ...DEFAULT_YOGA }, 42), c = generateYoga({ ...DEFAULT_YOGA }, 43);
const sig = (x: typeof a) => x.segments.map((s) => s.moveId + s.side).join(',');
console.log(sig(a) === sig(b) ? 'ok   same seed → same session' : (fail++, 'FAIL determinism'));
console.log(sig(a) !== sig(c) ? 'ok   different seed → different session' : (fail++, 'FAIL variety'));
const dis = generateYoga({ ...DEFAULT_YOGA, dislikes: ['downDog', 'warrior2'] }, 7);
console.log(!dis.segments.some((s) => s.moveId === 'downDog' || s.moveId === 'warrior2') ? 'ok   dislikes excluded' : (fail++, 'FAIL dislikes'));
check('nidra 30m', generateNidra(30, false, 'it', 1).totalSeconds, 1800, 5);
for (const goal of ['sleep', 'stress', 'focus', 'breath', 'timer', 'walk'] as const) check(`meditation ${goal} 10m`, generateMeditation({ ...DEFAULT_MEDITATION, goal }, 1).totalSeconds, 600, 5);
for (const d of ['pilates', 'hiit'] as const) for (const m of [10, 20, 45]) check(`${d} ${m}m`, generateFitness({ ...DEFAULT_FITNESS(d), minutes: m }, 9).totalSeconds, m * 60, m * 60 * 0.12);
for (const structure of ['circuits', 'progression', 'cycles', 'tabata', 'hiitYoga', 'stretch'] as const) for (const preset of MIX_PRESETS) for (const m of [5, 15, 30, 60]) {
  const s = generateFitness({ ...DEFAULT_FITNESS('hiit'), minutes: m, structure, mix: preset.mix, constraints: preset.constraints, level: 3 }, m + preset.id.length);
  check(`hiit ${structure} ${preset.id} ${m}m`, s.totalSeconds, m * 60, Math.max(45, m * 60 * 0.08));
  const bad = s.segments.find((x) => x.moveId && x.kind === 'move' && !allowed(getMove(x.moveId)!, preset.constraints));
  if (bad) { fail++; console.log(`FAIL constraint ${preset.id}: ${bad.moveId}`); }
}
for (const m of [10, 30, 60]) {
  const s = generateFitness({ ...DEFAULT_FITNESS('pilates'), minutes: m, structure: 'hiitYoga' }, m);
  check(`yoga+pilates ${m}m`, s.totalSeconds, m * 60, Math.max(45, m * 60 * 0.08));
  if (!s.segments.some((x) => x.phase === 'warmup' && getMove(x.moveId!)?.discipline === 'yoga')) { fail++; console.log(`FAIL yoga+pilates ${m}m has no yoga warm-up`); }
}
for (const [w, c] of [[0, 0], [2, 3], [5, 10]] as const) for (const m of [10, 30]) {
  const s = generateFitness({ ...DEFAULT_FITNESS('hiit'), minutes: m, structure: 'circuits', mix: MIX_PRESETS[0].mix, warmupMin: w, cooldownMin: c }, m + w);
  check(`hiit warm ${w}m cool ${c}m ${m}m`, s.totalSeconds, m * 60, Math.max(45, m * 60 * 0.08));
  const warm = s.segments.filter((x) => x.phase === 'warmup').reduce((a, x) => a + x.duration, 0);
  if (Math.abs(warm - Math.min(w * 60, m * 60 * 0.4)) > 45) { fail++; console.log(`FAIL warm-up ${w}m in ${m}m session lasted ${warm}s`); }
}
for (const lv of [0, 1, 2, 3]) {
  const regions = { upper: lv, lower: lv, core: lv };
  const s = generateFitness({ ...DEFAULT_FITNESS('hiit'), minutes: 20, regions, level: levelFromRegions(regions) }, lv);
  const tooHard = s.segments.find((x) => x.kind === 'move' && x.phase.startsWith('round') && getMove(x.moveId!)!.level > REGION_CAP[lv]);
  if (tooHard) { fail++; console.log(`FAIL region level ${lv}: ${tooHard.moveId}`); } else console.log(`ok   region level ${lv} respects cap`);
}
for (const step of [0, 2, 4]) for (const m of [15, 45]) {
  const y = generateYoga({ ...DEFAULT_YOGA, minutes: m, warmupStep: step, cooldownStep: 4 - step, holdStep: step }, m + step);
  check(`yoga steps ${step} ${m}m`, y.totalSeconds, m * 60, Math.max(30, m * 60 * 0.1));
  const p = generateFitness({ ...DEFAULT_FITNESS('pilates'), minutes: m, warmupStep: step, cooldownStep: 4 - step, holdStep: step, savasanaMin: step }, m + step);
  check(`pilates steps ${step} sav ${step}m ${m}m`, p.totalSeconds, m * 60, Math.max(45, m * 60 * 0.08));
  const sav = p.segments.filter((x) => x.phase === 'savasana').reduce((a, x) => a + x.duration, 0);
  if (Math.abs(sav - step * 60) > 1) { fail++; console.log(`FAIL pilates savasana ${step}m lasted ${sav}s`); }
}
for (const theme of ['any', 'none', 'anxiety', 'buddhism'] as const) for (const guidance of [0, 2, 4]) for (const longSilence of [undefined, 30, 600]) {
  const s = generateMeditation({ ...DEFAULT_MEDITATION, minutes: 15, theme, guidance, longSilence }, guidance);
  check(`meditation ${theme} g${guidance} long ${longSilence ?? 'auto'}`, s.totalSeconds, 900, 5);
  const cues = s.segments.flatMap((x) => x.cues).length;
  if (cues < 3) { fail++; console.log(`FAIL meditation ${theme} g${guidance} has only ${cues} cues`); }
}
const few = generateMeditation({ ...DEFAULT_MEDITATION, minutes: 15, guidance: 0, longSilence: 0 }, 1).segments.flatMap((x) => x.cues).length;
const many = generateMeditation({ ...DEFAULT_MEDITATION, minutes: 15, guidance: 4, longSilence: 0 }, 1).segments.flatMap((x) => x.cues).length;
console.log(many > few * 2 ? `ok   guidance proportion ${few} → ${many} cues` : (fail++, `FAIL guidance proportion ${few} → ${many}`));
// ───────── practice types added after the catalog: power flow, somatic, standing, chair, prenatal, postnatal, walking ─────────
{
  const base = getState();
  const state = (type: PracticeType, minutes: number, level: number, extra: Partial<AppState['yoga']> = {}): AppState =>
    ({ ...base, lang: 'en', likes: [], dislikes: [], practice: { ...base.practice, type }, yoga: { ...base.yoga, minutes, level: level as 1, savasanaMin: minutes >= 30 ? 5 : 1, ...extra }, meditation: { ...base.meditation, minutes } }) as AppState;
  const modeTypes = PRACTICE_TYPES.filter((t) => YOGA_MODE_OF[t]);
  const chairPoses = YOGA.filter((m) => m.prop === 'chair').length;
  const PRENATAL_BANNED = ['wheel', 'bow', 'camel', 'upDog', 'cobra', 'boat', 'plank', 'forearmPlank', 'sidePlank', 'chaturanga', 'crow', 'headstand', 'shoulderStand', 'plow', 'dolphin', 'seatedTwist', 'warrior3', 'halfMoon', 'dancer', 'savasana'];
  const POSTNATAL_BANNED = ['wheel', 'bow', 'camel', 'boat', 'plank', 'forearmPlank', 'sidePlank', 'chaturanga', 'crow', 'headstand', 'shoulderStand', 'plow'];
  let sessions = 0;
  const safety = (type: PracticeType, s: ReturnType<typeof buildPractice>, label: string) => {
    const mode = YOGA_MODE_OF[type];
    const moves = s.segments.map((x) => ({ seg: x, m: getMove(x.moveId) })).filter((x) => x.m);
    const bad = (why: string, id?: string) => { fail++; console.log(`FAIL ${label}: ${why}${id ? ' ' + id : ''}`); };
    if (moves.length !== s.segments.length) bad('segment without a known move');
    if ((s.config as YogaConfig).mode !== mode) bad(`config mode ${(s.config as YogaConfig).mode} instead of ${mode}`);
    for (const { m } of moves) {
      const mv = m!;
      if (mode !== 'chair' && mv.prop === 'chair') bad('chair pose outside chair yoga', mv.id);
      if (mode === 'prenatal') {
        if (mv.position === 'prone' || mv.position === 'armBalance') bad(`${mv.position} pose`, mv.id);
        if (mv.position === 'inverted' && !['downDog', 'yx_caneInGiu', 'yx_caneInGiuMovimentoNelCane'].includes(mv.id)) bad('inversion', mv.id);
        if (PRENATAL_BANNED.includes(mv.id)) bad('contraindicated pose', mv.id);
        if ((mv.focus.includes('twists') || /torsione|ruotat/i.test(mv.id)) && !['threadNeedle', 'yx_filoNellaCrunaNelTavolo', 'yx_tavoloConBraccioSollevato', 'yx_rotazioneDelBustoDaSeduti'].includes(mv.id)) bad('closed twist', mv.id);
        if (/ginocchioAlNaso|ginocchioAlTricipite|spintaConUnaGamba|tavoloInvertito/i.test(mv.id)) bad('loads the belly', mv.id);
      }
      if (mode === 'postnatal') {
        if (mv.position === 'armBalance') bad('arm balance', mv.id);
        if (POSTNATAL_BANNED.includes(mv.id)) bad('contraindicated pose', mv.id);
        if (mv.intensity > 3) bad('too intense', mv.id);
      }
      if (mode === 'standing' && (mv.position !== 'standing' || mv.id === 'downDog')) bad(`${mv.position} pose`, mv.id);
      if (mode === 'chair' && chairPoses > 0 && mv.prop !== 'chair') bad('not a chair pose', mv.id);
      if (mode === 'somatic' && !['supine', 'seated', 'kneeling', 'prone'].includes(mv.position)) bad(`${mv.position} pose`, mv.id);
      if (mode === 'somatic' && /crunch/i.test(mv.id)) bad('core drill', mv.id);
    }
    // the same pose three times in a row (whatever the side) outside the salutations
    const triple = s.segments.findIndex((x, i) => i > 1 && x.phase !== 'salutations' && x.moveId === s.segments[i - 1].moveId && x.moveId === s.segments[i - 2].moveId);
    if (triple >= 0) bad('same pose 3x in a row', s.segments[triple].moveId);
    // a bilateral hold is done on both sides, about as long on each
    const perSide: Record<string, Record<string, number>> = {};
    for (const x of s.segments) if (x.side && x.phase !== 'salutations' && x.phase !== 'standing') (perSide[x.moveId] ??= {})[x.side] = (perSide[x.moveId]?.[x.side] ?? 0) + x.duration;
    for (const [id, sides] of Object.entries(perSide)) {
      const v = Object.values(sides);
      if (v.length !== 2 || Math.max(...v) > Math.min(...v) * 1.4 + 2) bad(`one-sided ${JSON.stringify(sides)}`, id);
    }
    if (mode === 'prenatal' && s.segments.some((x) => x.kind === 'move' && getMove(x.moveId)?.position === 'supine' && x.duration > 125)) bad('long hold flat on the back');
    const centre = s.segments.find((x) => x.phase === 'centering');
    if (centre && centre.duration < 12) bad(`centering only ${centre.duration}s`);
    if ((mode === 'chair' || mode === 'standing') && s.segments.some((x) => x.moveId === 'savasana')) bad('lies down in savasana');
    if ((mode === 'somatic' || mode === 'chair') && s.segments.some((x) => x.phase === 'salutations')) bad('has sun salutations');
  };
  for (const type of modeTypes) for (const minutes of [5, 10, 20, 30, 45, 60, 90]) for (const level of [1, 2, 3, 4, 5]) {
    const label = `${type} ${minutes}m L${level}`;
    let s: ReturnType<typeof buildPractice>;
    try { s = buildPractice(state(type, minutes, level), minutes * 31 + level); } catch (e) { fail++; console.log(`FAIL ${label} threw ${(e as Error).message}`); continue; }
    sessions++;
    if (Math.abs(s.totalSeconds - minutes * 60) > 1) { fail++; console.log(`FAIL ${label} lasted ${s.totalSeconds}s`); }
    if (s.discipline !== 'yoga' || s.variant !== type) { fail++; console.log(`FAIL ${label} is ${s.discipline}/${s.variant}`); }
    safety(type, s, label);
  }
  for (const type of modeTypes) for (let seed = 0; seed < 20; seed++) {
    const s = buildPractice(state(type, 45, (seed % 5) + 1), seed);
    const dup = s.segments.findIndex((x, i) => i > 0 && x.moveId === s.segments[i - 1].moveId && x.side === s.segments[i - 1].side);
    if (dup >= 0) { fail++; console.log(`FAIL consecutive duplicate ${type} seed ${seed}: ${s.segments[dup].moveId}`); }
    const tooLong = s.segments.find((x) => x.kind === 'move' && x.cues[0] && x.cues[0].text.split(' ').length * 0.42 > x.duration + 6);
    if (tooLong) { fail++; console.log(`FAIL cue longer than pose ${type} seed ${seed}: ${tooLong.title} ${tooLong.duration}s`); }
    const again = buildPractice(state(type, 45, (seed % 5) + 1), seed);
    if (sig(s) !== sig(again)) { fail++; console.log(`FAIL determinism ${type} seed ${seed}`); }
    safety(type, s, `${type} 45m seed ${seed}`);
  }
  for (const type of modeTypes) {
    const a1 = buildPractice(state(type, 30, 3), 1), a2 = buildPractice(state(type, 30, 3), 2);
    // Hot 26 is the same series every time by design
    if (sig(a1) === sig(a2) && type !== 'chairYoga' && type !== 'hot26') { fail++; console.log(`FAIL variety ${type}`); }
  }
  console.log(`ok   ${modeTypes.length} practice modes × 7 durations × 5 levels (${sessions} sessions): exact length, safe poses, deterministic`);
  // short practices with a long final rest still last exactly what was asked
  for (const type of modeTypes) for (const minutes of [5, 10, 15]) for (const level of [1, 5]) for (const pace of [1, 5]) {
    const s = buildPractice({ ...state(type, minutes, level), yoga: { ...state(type, minutes, level).yoga, pace: pace as 1, savasanaMin: 15, holdStep: 4, warmupStep: 0, cooldownStep: 4 } }, minutes + level + pace);
    if (Math.abs(s.totalSeconds - minutes * 60) > 1) { fail++; console.log(`FAIL ${type} ${minutes}m L${level} p${pace} long rest lasted ${s.totalSeconds}s`); }
    safety(type, s, `${type} ${minutes}m L${level} p${pace} long rest`);
  }
  // pregnancy: the final rest is not lying flat on the back
  const pRest = yogaRestMove('prenatal');
  const pTorso = ((pRest.frames[0][0] % 360) + 360) % 360;
  console.log(pRest.position !== 'supine' && (pTorso < 225 || pTorso > 315) ? `ok   prenatal rest is ${pRest.id}, not flat on the back` : (fail++, `FAIL prenatal rest ${pRest.id} lies flat`));
  // chair yoga: one foot is always on the floor under the chair, so the 3D view never drops the pelvis
  for (let seed = 0; seed < 6; seed++) {
    const s = buildPractice(state('chairYoga', 30, (seed % 2) + 1), seed);
    let worst = 99, where = '';
    s.segments.forEach((sg, i) => {
      if (sg.phase === 'savasana' && getMove(sg.moveId)?.prop !== 'chair') return;
      for (let t = 0; t < sg.duration; t += 0.5) {
        const fr = figureAt(s, i, t);
        if (!fr) continue;
        const sk = skeleton(fr.fig);
        const drop = Math.max(...Object.values(sk).map((p) => p.y)) - sk.hip.y;
        if (drop < worst) { worst = drop; where = `${sg.moveId} at ${t}s`; }
      }
    });
    if (worst < 36) { fail++; console.log(`FAIL chair yoga seed ${seed}: feet only ${worst.toFixed(1)} below the hip (${where})`); }
  }
  console.log('ok   chair yoga keeps a foot on the floor');
  if (!chairPoses) console.log('note chair yoga: no chair poses (prop "chair") in the library yet; sessions are the chair seat only');
  const power = buildPractice(state('powerFlow', 30, 3), 4);
  console.log(power.segments.some((x) => x.phase === 'standing' && (getMove(x.moveId)?.frames.length ?? 0) > 1) ? 'ok   power flow has pulses in the standing phase' : (fail++, 'FAIL power flow without pulses'));
  // a mode left over in the saved yoga settings never reaches a plain practice
  const leak = buildPractice(state('vinyasa', 20, 3, { mode: 'chair' } as Partial<AppState['yoga']>), 1);
  console.log((leak.config as YogaConfig).mode === undefined ? 'ok   yoga mode does not leak into plain vinyasa' : (fail++, 'FAIL yoga mode leaked into vinyasa'));
  // no plain style picks chair poses
  for (const style of styles) {
    const s = generateYoga({ ...DEFAULT_YOGA, style, minutes: 60, level: 5 }, 3);
    const chair = s.segments.find((x) => getMove(x.moveId)?.prop === 'chair');
    if (chair) { fail++; console.log(`FAIL ${style} picked chair pose ${chair.moveId}`); }
  }
  // walking meditation
  for (const minutes of [3, 10, 30]) {
    const w = buildPractice(state('medWalking', minutes, 2), minutes);
    check(`walking meditation ${minutes}m`, w.totalSeconds, minutes * 60, 5);
    if (w.discipline !== 'meditation' || w.variant !== 'medWalking') { fail++; console.log(`FAIL walking is ${w.discipline}/${w.variant}`); }
    if (w.segments.flatMap((x) => x.cues).length < 3) { fail++; console.log(`FAIL walking ${minutes}m has too few cues`); }
  }
  const wIt = generateMeditation({ ...DEFAULT_MEDITATION, goal: 'walk', lang: 'it', guidance: 2 }, 1), wEn = generateMeditation({ ...DEFAULT_MEDITATION, goal: 'walk', lang: 'en', guidance: 2 }, 1);
  console.log(wIt.segments[0].cues[0].text !== wEn.segments[0].cues[0].text ? 'ok   walking guidance in Italian and English' : (fail++, 'FAIL walking guidance not localised'));
}

console.log('\nsample vinyasa 20m:', generateYoga({ ...DEFAULT_YOGA, minutes: 20, lang: 'en' }, 5).segments.map((s) => `${s.title}${s.side ? '(' + s.side[0] + ')' : ''} ${Math.round(s.duration)}s`).join(' · '));
process.exit(fail ? 1 : 0);
