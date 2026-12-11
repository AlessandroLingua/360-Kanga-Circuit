import { generateFitness, type FitnessConfig } from './fitness';
import { PILATES_BASE_POSITIONS } from './fitness';
import { ph } from './phrases';
import type { Segment, Session } from './types';
import { DEFAULT_YOGA, generateYoga } from './yoga';

/**
 * Down Dog's Yoga + Pilates: yoga and Pilates take turns. A yoga warm-up lying down and on all fours,
 * a first Pilates block, the yoga standing flows (down dog, lunges, warriors, vinyasa), a second Pilates
 * block, the yoga cool-down on the floor, then savasana added after the length chosen (two minutes by
 * default). About 62% of the practice is yoga, 38% Pilates: in twenty minutes roughly 2 + 3.5 + 6.5 + 4.5 + 4.
 */
export function generateYogaPilates(cfg: FitnessConfig, seed: number): Session | undefined {
  const total = Math.round(Math.max(5, cfg.minutes) * 60);
  // both engines need five minutes at least: shorter practices keep the older single fusion
  const pilSec = Math.max(300, Math.round(total * 0.38));
  const yogaSec = total - pilSec;
  if (yogaSec < 300) return undefined;

  const yoga = generateYoga(
    {
      ...DEFAULT_YOGA,
      style: 'vinyasa',
      minutes: yogaSec / 60,
      savasanaMin: cfg.savasanaMin ?? 2,
      level: cfg.level,
      pace: cfg.pace,
      instruction: cfg.instruction,
      warmupStep: cfg.warmupStep,
      // (the yoga cool-down here is about a fifth of the class: the longest step of the plain vinyasa)
      cooldownStep: Math.min(4, (cfg.cooldownStep ?? 2) + 2),
      holdStep: cfg.holdStep,
      lang: cfg.lang,
      likes: cfg.likes,
      dislikes: cfg.dislikes,
    },
    seed,
  );
  const pil = generateFitness(
    { ...cfg, discipline: 'pilates', minutes: pilSec / 60, structure: undefined, warmupStep: 0, cooldownStep: 0, warmupMin: undefined, cooldownMin: undefined, savasanaMin: 0 },
    seed + 1,
  );

  // the Pilates class is a part here: no welcome, no "well done" at its end
  const welcome = ph('welcomeWorkout', cfg.lang);
  const done = ph('wellDone', cfg.lang);
  const pSegs = pil.segments.map((x) => ({
    ...x,
    cues: x.cues.filter((c) => c.text !== done).map((c) => ({ ...c, text: c.text.replace(`${welcome} `, '').replace(welcome, '') })).filter((c) => c.text.trim()),
  }));
  // split the Pilates at the base position closest to 45% of it (Down Dog: 17% then 22% of the class)
  let split = 0, best = Infinity, t = 0;
  pSegs.forEach((x, i) => {
    if (i > 0 && x.moveId && PILATES_BASE_POSITIONS.has(x.moveId) && Math.abs(t - pilSec * 0.45) < best) {
      best = Math.abs(t - pilSec * 0.45);
      split = i;
    }
    t += x.duration;
  });
  if (!split) split = Math.round(pSegs.length / 2);
  for (const x of pSegs) x.phase = 'main';

  const ySegs = yoga.segments;
  const part = (phases: string[]) => ySegs.filter((x) => phases.includes(x.phase ?? ''));
  const segments: Segment[] = [
    ...part(['centering', 'warmup']),
    ...pSegs.slice(0, split),
    ...part(['salutations', 'standing']),
    ...pSegs.slice(split),
    ...part(['floor', 'cooldown']),
    ...part(['savasana']),
  ];
  return {
    ...pil,
    segments,
    totalSeconds: segments.reduce((a, x) => a + x.duration, 0),
    config: cfg,
  };
}
