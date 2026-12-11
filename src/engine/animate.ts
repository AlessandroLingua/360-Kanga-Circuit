import { lerpFigure, mirrorFrontal, skeleton, swapSides } from './figure';
import { FITNESS_BY_ID } from './library/fitness';
import { YOGA_BY_ID } from './library/yoga';
import type { Figure, Gear, Move, Segment, Session } from './types';
import { yawFor } from './facing';

export const getMove = (id?: string): Move | undefined => (id ? (YOGA_BY_ID[id] ?? FITNESS_BY_ID[id]) : undefined);

const STAND: Figure = [180, 180, 2, 0, -2, 0, 0, 0, 0, 0];

function frames(seg: Segment): Figure[] | null {
  const m = getMove(seg.moveId);
  // during a rest we demo the upcoming exercise (rest segments carry the next move's id)
  if (seg.kind === 'rest' && !m) return [STAND, [180, 180, 8, 0, -8, 0, 0, 0, 0, 0]];
  if (!m) return null;
  const facing = yawFor(m) > 45;
  return m.frames.map((f) => (seg.side === 'left' ? (facing ? mirrorFrontal(f) : swapSides(f)) : f));
}

/** Minimum-jerk profile: how a hand or a limb actually speeds up and slows down between two still points. */
export const minJerk = (k: number) => {
  const x = Math.max(0, Math.min(1, k));
  return x * x * x * (10 - 15 * x + 6 * x * x);
};
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** Height of each hand above the lowest point of the body (skeleton units, ~170 = standing height). */
function handHeights(f: Figure) {
  const sk = skeleton(f);
  const floor = Math.max(...Object.values(sk).map((p) => p.y));
  return { far: floor - sk.fHand.y, near: floor - sk.nHand.y };
}

/**
 * Overlapping action: the trunk leads, the head and arms that hold nothing follow a beat later and
 * catch up at the end. `a`/`b` are the poses at the ends of the move, the k's its progress for each
 * part. Arms bearing weight in either pose move with the body, so planted hands never slide.
 */
function overlap(base: Figure, lead: Figure, lag: Figure, a: Figure, b: Figure): Figure {
  const out = [...base];
  const ha = handHeights(a);
  const hb = handHeights(b);
  const freeFar = Math.min(ha.far, hb.far) > 18;
  const freeNear = Math.min(ha.near, hb.near) > 18;
  const free = freeFar && freeNear;
  if (free) {
    out[0] = lead[0];
    if (lead.length > 10) out[10] = lead[10];
  }
  out[1] = lag[1];
  if (freeFar) [out[2], out[3]] = [lag[2], lag[3]];
  if (freeNear) [out[4], out[5]] = [lag[4], lag[5]];
  return out;
}

/** Interpolation between two keyframes with lead and lag: the parts start apart and arrive together. */
function humanLerp(a: Figure, b: Figure, k: number, frontal: boolean, spread = 0.09): Figure {
  const base = lerpFigure(a, b, minJerk(k), frontal);
  if (spread <= 0) return base;
  const lead = lerpFigure(a, b, minJerk(k / (1 - spread)), frontal);
  const lag = lerpFigure(a, b, minJerk((k - spread) / (1 - spread)), frontal);
  return overlap(base, lead, lag, a, b);
}

/**
 * A rep the way a person does it, not a metronome: a short settle at each end position, a
 * minimum-jerk stroke between them, and a tempo that breathes a few percent from rep to rep.
 */
/**
 * Seconds into the rep loop for `t` seconds after the exercise was reached. Down Dog eases into an
 * exercise: the teacher holds the starting position while it is explained, does the first rep slowly,
 * then settles into the tempo. For longer exercises: a short hold, then one cycle that speeds up from
 * half to full tempo. Used both while playing and to know where the previous exercise ended.
 */
function loopTime(seg: Segment, t: number): number {
  if (seg.kind !== 'move' || seg.duration < 20 || !seg.repSeconds) return t;
  const hold = Math.min(3, seg.duration * 0.08);
  const ramp = seg.repSeconds;
  const x = t - hold;
  if (x <= 0) return 0;
  if (x < ramp) return 0.5 * x + (0.25 * x * x) / ramp;
  return 0.75 * ramp + (x - ramp);
}

function humanLoop(fr: Figure[], t: number, period: number, frontal = false): Figure {
  if (fr.length === 1) return fr[0];
  const drift = 0.035 * Math.sin((2 * Math.PI * t) / (period * 3.3)) + 0.02 * Math.sin((2 * Math.PI * t) / (period * 5.7));
  const u = ((((t / period + drift) % 1) + 1) % 1) * fr.length;
  const i = Math.floor(u);
  // Move, then hold where the stroke arrives (measured on Down Dog's videos): a stroke takes at most
  // ~1.8 s however slow the tempo, and the rest of it is spent holding (a pelvic tilt: ~1.6 s up, then
  // several seconds held); quick strokes keep a ~20% beat at the end (single leg stretch: ~1 s moving,
  // ~0.3 s pause).
  const stroke = period / fr.length;
  const k = clamp01(((u - i) * stroke) / Math.min(stroke * 0.8, 1.8));
  return humanLerp(fr[i], fr[(i + 1) % fr.length], k, frontal, period / fr.length < 0.7 ? 0.04 : 0.09);
}

/**
 * Nobody stands with arms locked like a mannequin: an arm hanging or reaching dead straight gets a
 * soft elbow, fading out as the hand nears the floor (a straight arm bearing weight stays straight).
 * Side views only, where the elbow's bend direction is known.
 */
function relax(f: Figure, frontal: boolean): Figure {
  if (frontal || f.length < 10) return f;
  const out = [...f];
  const h = handHeights(f);
  for (const [ua, fa, hh] of [[2, 3, h.far], [4, 5, h.near]] as const) {
    const bend = Math.abs(((out[fa] - out[ua] + 540) % 360) - 180);
    const soft = clamp01(1 - bend / 18) * clamp01((hh - 15) / 25);
    out[fa] += 8 * soft;
  }
  return out;
}

export interface FigureFrame {
  fig: Figure;
  breath: number;
  /** Seconds since the session started (continuous): drives breathing and idle motion. */
  t?: number;
  /** 0…1 effort of what is being done now. */
  effort?: number;
  /** 3D only: body turn (0 profile, 90 facing the camera), camera orbit and tilt, in degrees. */
  yaw?: number;
  orbit?: number;
  elev?: number;
  /** 3D only: framing tighter than the main shot (< 1), and an id that changes at each camera cut. */
  zoom?: number;
  shot?: number;
  /** 3D only: draw a wall behind the back (wall sit). */
  wall?: boolean;
  /** 3D only: sitting on a chair (chair yoga): a chair is drawn under the pelvis, which stays at seat height. */
  chair?: boolean;
  /** 3D only: HIIT equipment drawn with the body (dumbbells, band). */
  gear?: Gear;
  /** 3D only: the back heel stays on the mat (warriors, triangle). */
  heelDown?: boolean;
  /** 3D only: yoga and Pilates are taught barefoot, HIIT in trainers. */
  barefoot?: boolean;
  /** 3D only: moving between two poses on the floor, the pelvis stays on it. */
  grounded?: boolean;
  /** 3D only: the supports change under the body in this stretch (sitting down, rising): it settles gently. */
  settle?: boolean;
}

/**
 * Standing poses where the back heel stays down on the mat (warriors, triangle, side angle, pyramid),
 * unlike a lunge, whose back heel is lifted: the drawing alone can't tell them apart.
 */
export const heelDown = (m: Move | undefined) => {
  if (!m) return false;
  const n = `${m.id} ${m.name.en ?? ''}`;
  return /warrior(?!\s*(3|iii))|triangle|side ?angle|pyramid|trikon|parsvako|parsvott|virabhadrasana(?!\s*iii)/i.test(n) && !/lunge|crescent|runner/i.test(n);
};

/** Poses done sitting on a chair (chair yoga). */
export const needsChair = (m: Move | undefined) => m?.prop === 'chair';
/** Exercises done leaning on a wall. */
export const needsWall = (m: Move | undefined) => !!m && (/wall/i.test(m.id) || /wall/i.test(m.name.en ?? ''));

/** A pose done on the floor (lying, kneeling, plank…): the figure is less than ~2/3 of standing height. */
export const isFloorPose = (f: Figure) => {
  const s = skeleton(f);
  const ys = Object.values(s).map((p) => p.y);
  // low overall, and the pelvis close to the floor: a warrior III or a deep fold is short but still
  // stands on its feet, so it keeps the standing camera
  return Math.max(...ys) - Math.min(...ys) < 120 && Math.max(...ys) - s.hip.y < 60;
};

/**
 * The camera is directed the way Down Dog shoots its classes (measured on their videos: shot
 * lengths, framings, camera heights). A shot is described relative to the body — `rel` is the angle
 * from straight in front of the teacher (0 = facing the lens, 90 = profile) — so a frontal shot is
 * frontal whichever way the pose is turned. Every exercise opens on the main shot; in a longer one the
 * view cuts every ~9–12 s (hard cuts, never a camera swing) to the next shot for that kind of pose:
 * seated work is filmed from the front, wide then medium then close; floor work from three-quarters
 * on the head's side and low, nearly at mat level (a down dog from the floor); standing work from
 * three-quarters, then medium, frontal and side. The camera always stays at body height, never above.
 */
export const CAMERA = { orbit: 14, elev: 8 } as const;
type Shot = { rel: number; elev: number; zoom: number; push?: number };
const SHOTS: Record<'seated' | 'floor' | 'supine' | 'standing', Shot[]> = {
  seated: [
    { rel: 8, elev: 5, zoom: 1 }, // frontal, whole body
    { rel: 12, elev: 4, zoom: 0.62 }, // medium, waist up
    { rel: 35, elev: 5, zoom: 0.9 }, // three-quarter
    { rel: 6, elev: 3, zoom: 0.5, push: 0.44 }, // close, easing in
  ],
  floor: [
    { rel: 50, elev: 5, zoom: 1 }, // three-quarter on the head's side
    { rel: 30, elev: 2, zoom: 0.85 }, // low, at mat level
    { rel: 80, elev: 4, zoom: 0.95 }, // side
    { rel: 40, elev: 4, zoom: 0.68, push: 0.6 }, // medium, easing in
  ],
  // lying on the back: from the side, as Down Dog films it — from the head's three-quarters, legs
  // raised to the ceiling read as a trunk sitting up
  supine: [
    { rel: 78, elev: 7, zoom: 1 }, // side, whole body
    { rel: 60, elev: 4, zoom: 0.85 }, // low three-quarter
    { rel: 85, elev: 9, zoom: 0.95 }, // side, a little higher
    { rel: 70, elev: 5, zoom: 0.72, push: 0.62 }, // medium, easing in
  ],
  standing: [
    // (Down Dog's camera stands at the hips and looks level: the wall meets the floor low in the frame)
    { rel: 42, elev: 2, zoom: 1 }, // three-quarter, whole body
    { rel: 30, elev: 1, zoom: 0.7 }, // medium
    { rel: 8, elev: 2, zoom: 0.95 }, // frontal
    { rel: 78, elev: 2, zoom: 0.95, push: 0.82 }, // side, easing in
  ],
};
const kindOf = (f: Figure): 'seated' | 'floor' | 'supine' | 'standing' => {
  if (!isFloorPose(f)) return 'standing';
  // a low pose with the trunk upright (sitting, kneeling) vs lying on the back vs on all fours / the belly
  const t = ((((f[0] + 180) % 360) + 360) % 360) - 180;
  return Math.abs(t) > 140 ? 'seated' : t < -40 && t > -140 ? 'supine' : 'floor';
};
const toView = (sh: Shot, yaw: number, k: number) => ({
  // camera orbit 0 looks at a body turned 90° (facing the lens) from straight ahead
  orbit: 90 - yaw - sh.rel,
  elev: sh.elev,
  zoom: sh.push ? sh.zoom + (sh.push - sh.zoom) * k * k * (3 - 2 * k) : sh.zoom,
});
export function cameraFor(segIdx: number, f: Figure, yaw: number, t = 0, duration = 0, chair = false): { orbit: number; elev: number; zoom: number; shot: number } {
  // on a chair: always filmed as seated work (arms overhead would otherwise switch to standing shots)
  const kind = chair ? 'seated' : kindOf(f);
  // legs opened wide to the sides (a wide-legged fold, a straddle on the feet): filmed from the front
  // first, the only view that shows the stance; three-quarters would hide it behind the front leg
  const wide = kind === 'standing' && (f[13] ?? 0) >= 25;
  // a seated straddle folding forward (wide-legged seated fold): filmed like seated work, from the front
  const lean = ((((f[0] + 180) % 360) + 360) % 360) - 180;
  const wideSeat = kind === 'floor' && (f[13] ?? 0) >= 25 && lean > 60 && lean <= 140;
  const S = SHOTS[wideSeat ? 'seated' : kind];
  const list = wide ? [S[2], S[1], S[0], S[3]] : S;
  const main = { ...toView(list[0], yaw, 0), shot: 0 };
  if (duration < 18 || t < 4 || duration - t < 3) return main;
  // shot n runs from `start` for 9–12 s (varied per exercise, like an editor's cut points)
  const len = 9 + ((segIdx * 7) % 4);
  const n = Math.floor((t - 4) / len);
  const sh = list[1 + ((n + segIdx) % (list.length - 1))];
  const k = Math.min(1, Math.max(0, (t - 4 - n * len) / len));
  return { ...toView(sh, yaw, k), shot: segIdx * 100 + n + 1 };
}

/**
 * How the teacher stands on the mat relative to the fixed camera: exercises that move out to the
 * sides face the camera; work on the feet is done turned three-quarters towards it (the camera sees
 * the front and the profile at once); floor work lies along the mat, seen almost from the side.
 */
export function turnFor(m: Move | undefined, f: Figure): number {
  const y = yawFor(m);
  if (y > 45) return y;
  // on a chair the body keeps one turn whatever the arms do (the camera never jumps between chair poses)
  if (needsChair(m)) return 15;
  return isFloorPose(f) ? 10 : 35;
}

/** View for still pictures (thumbnails, previews). */
export const stillView = (m: Move | undefined, f: Figure) => {
  const yaw = turnFor(m, f);
  return { yaw, ...cameraFor(0, f, yaw, 0, 0, needsChair(m)), wall: needsWall(m), chair: needsChair(m), gear: m?.gear, heelDown: heelDown(m), barefoot: m?.discipline !== 'hiit' };
};

/** Figure to draw at `segElapsed` seconds into segment `idx`, with a smooth transition from the previous segment. */
/**
 * What a rest looks like: the teacher waits the way the last exercise left them, sitting cross-legged
 * on the mat after floor work, standing at ease after standing work, facing the camera and breathing.
 */
const SEATED_REST: Figure[] = [[180, 180, 25, 55, 25, 55, 95, -90, 95, -90, 0, 0, 0, 55, -75], [182, 176, 25, 55, 25, 55, 95, -90, 95, -90, 0, 0, 0, 55, -75]];
const STANDING_REST: Figure[] = [STAND, [180, 178, 6, 0, -6, 0, 0, 0, 0, 0]];
/** Waiting on the chair after chair work: sitting tall, hands on the thighs. */
const CHAIR_REST: Figure[] = [[180, 180, 5, 45, 5, 45, 90, 0, 90, 0], [182, 176, 5, 45, 5, 45, 90, 0, 90, 0]];

function restFrames(session: Session, idx: number): Figure[] {
  // the exercise before the rest (or, for a rest that opens the session, the one after it)
  let ref: Move | undefined;
  for (let j = idx - 1; j >= 0 && !ref; j--) if (session.segments[j].kind !== 'rest') ref = getMove(session.segments[j].moveId);
  ref ??= getMove(session.segments[idx].moveId);
  // judged on the starting position: a squat dips low but starts and ends standing
  if (needsChair(ref)) return CHAIR_REST;
  return ref && isFloorPose(ref.frames[0]) ? SEATED_REST : STANDING_REST;
}

/** Keyframes, body turn and props of a segment as the main view shows it. */
function segView(session: Session, idx: number): { fr: Figure[]; yaw: number; wall: boolean; chair: boolean; gear?: Gear; heelDown: boolean } | null {
  const seg = session.segments[idx];
  if (!seg) return null;
  if (seg.kind === 'rest') {
    // As in Down Dog's classes, the rest shows the coming exercise: the teacher demonstrates it,
    // slowly, in the main view (a rest carries the id of the next move)
    const next = getMove(seg.moveId);
    const demo = next && frames(seg);
    if (next && demo) return { fr: demo, yaw: turnFor(next, demo[0]), wall: needsWall(next), chair: needsChair(next), gear: next.gear, heelDown: heelDown(next) };
    // with nothing coming (a rest at the end), the teacher waits: cross-legged is drawn from the
    // side (the knees open sideways); standing faces the camera
    const fr = restFrames(session, idx);
    const chair = fr === CHAIR_REST;
    return { fr, yaw: chair ? 15 : fr === SEATED_REST ? 10 : 90, wall: false, chair, heelDown: false };
  }
  const fr = frames(seg);
  if (!fr) return null;
  const m = getMove(seg.moveId);
  return { fr, yaw: turnFor(m, fr[0]), wall: needsWall(m), chair: needsChair(m), gear: m?.gear, heelDown: heelDown(m) };
}

function periodOf(seg: Segment) {
  // a rest demonstrates the next move at an easy, slow tempo; waiting breathes slowly
  if (seg.kind === 'rest') return getMove(seg.moveId) ? 3.2 : 8;
  // Saved Pilates sessions store the duration of a full breathing phrase.
  // The Hundred has five arm beats on the inhale and five on the exhale.
  if (seg.moveId === 'hundred' || seg.moveId === 'px_cento') return Math.max(0.45, Math.min(1, (seg.repSeconds ?? 7) / 10));
  return seg.repSeconds ?? 4;
}

/**
 * Body levels: standing (pelvis high), low (sitting, kneeling, on all fours, deep squat) and lying.
 * Straight interpolation between a lying and a standing pose tips the body up like a plank; a real
 * person rolls up to sit, comes onto the feet in a crouch, then stands. These are the stops.
 */
// on hands and knees
const TABLE: Figure = [105, 110, 0, 0, 0, 0, 0, -90, 0, -90];
// squatting on the feet, hands on the mat in front
const CROUCH: Figure = [118, 135, 2, 0, 2, 0, 138, -22, 138, -22];
const SIT_UP: Figure = [175, 175, 40, 80, 40, 80, 100, -60, 100, -60];
/** Sitting with the knees up and the feet planted, hands on the mat behind: the way up from (or down to) a seat. */
const KNEES_UP: Figure = [170, 172, -25, -25, -25, -25, 135, -35, 135, -35];
/** Down dog and the standing fold: from the knees (or the belly) a yoga body tucks the toes, lifts the hips, walks the hands back to the feet and rolls up — never a squat. */
const DOG: Figure = [...YOGA_BY_ID.downDog.frames[0]] as Figure;
const FOLD: Figure = [...YOGA_BY_ID.uttanasana.frames[0]] as Figure;
function handsOnFloor(f: Figure) {
  const s = skeleton(f);
  const floor = Math.max(...Object.values(s).map((p) => p.y));
  return Math.min(floor - s.fHand.y, floor - s.nHand.y) < 15;
}

/**
 * Putting the hands on the mat (lunge → down dog, kneeling → plank) the upper body goes first and
 * then the legs step; taking them off (down dog → lunge, crouch → lunge) the legs step first and
 * then the trunk rises. Returns the pair with that stop in between when the hands change.
 */
function handsOrder(a: Figure, b: Figure): Figure[] {
  const ha = handsOnFloor(a);
  const hb = handsOnFloor(b);
  if (hb && !ha) return [a, [...b.slice(0, 6), ...a.slice(6, 10), ...a.slice(10)], b];
  if (ha && !hb && level(b) !== 'stand') return [a, [...a.slice(0, 6), ...b.slice(6, 10), ...b.slice(10)], b];
  return [a, b];
}

function level(f: Figure): 'stand' | 'low' | 'supine' | 'prone' {
  const s = skeleton(f);
  const floor = Math.max(...Object.values(s).map((p) => p.y));
  const hip = floor - s.hip.y;
  const shoulder = floor - s.shoulder.y;
  // standing on the feet; with the hands down on the mat too (down dog, a deep fold) the body
  // already reaches the floor, so flows like plank → down dog go straight through
  const handsDown = Math.min(floor - s.fHand.y, floor - s.nHand.y) < 15;
  if (hip > 62) return handsDown ? 'low' : 'stand';
  // lying on the back (or the side): trunk pointing back along the floor, shoulders down
  const t = ((((f[0] + 180) % 360) + 360) % 360) - 180;
  // a deep warrior, lunge or chair still stands: trunk up, on the feet, no knee or hand down
  const kneeDown = Math.min(floor - s.fKnee.y, floor - s.nKnee.y) < 8;
  if (Math.abs(t) > 140 && !handsDown && !kneeDown && hip > 30) return 'stand';
  if ((shoulder < 25 && t < -55 && t > -125) || f[12]) return 'supine';
  // on the belly: trunk pointing forward along the floor (the head at the other end of the mat)
  // (with the legs out behind: folded forward over legs stretched ahead is sitting, not lying)
  const thigh = ((((f[6] + 180) % 360) + 360) % 360) - 180;
  return shoulder < 25 && t > 55 && t < 125 && hip < 25 && thigh * t <= 0 ? 'prone' : 'low';
}

/**
 * Keyframes from one pose to the next. Moves between floor poses interpolate directly (they
 * already look like rolling, folding or lying down); only getting up to standing, or down from it,
 * goes through the stops a body really passes: sit up from lying, crouch on the feet, stand.
 */
/** The pelvis well off the floor in the drawing (all fours, plank, down dog, bridge). */
// (measured from the lowest point other than the hands: sitting with the hands planted behind is not raised)
const raised = (f: Figure) => { const sk = skeleton(f); return Math.max(...Object.entries(sk).filter(([k]) => !/hand/i.test(k)).map(([, p]) => p.y)) - sk.hip.y > 25; };
/** Stops a path inserts that sit on the mat whatever the drawing looks like (feet sliding forward). */
const SEATED_STOPS = new WeakSet<Figure>();
const wrapDeg = (x: number) => ((((x + 180) % 360) + 360) % 360) - 180;
/** Trunk up or folded forward, both thighs out in front (forward is +90°; a drawing turned the other way, −90°). */
const sitsUp = (f: Figure) => {
  const t = wrapDeg(f[0]);
  if (Math.abs(t) <= 92) return false;
  // (an upright trunk always has forward at +90°, however its angle is written)
  const ahead = Math.abs(t) >= 150 ? 90 : Math.sign(t) * 90;
  // (one knee drawn up high, as in a seated twist, still sits)
  return [f[6], f[8]].every((th) => Math.abs(wrapDeg(th - ahead)) < 65);
};
/** Sitting on the mat: trunk up or folded over the legs, thighs forward. */
const seatedFig = (f: Figure) => level(f) === 'low' && !raised(f) && sitsUp(f);

function transitionPath(a: Figure, b: Figure): Figure[] {
  // crossed legs (cross-legged, bound angle) open forward into a long-legged sit before anything
  // else, and cross from there: uncrossing straight to another pose sends the feet through the hips
  const crossed = (f: Figure) => (f[14] ?? 0) < -30;
  // getting up from crossed legs (to stand, or onto the hands with the hips high): plant the feet with
  // the knees up straight away — no long-legged sit on the way — and the reverse
  const up = (f: Figure) => level(f) === 'stand' || (raised(f) && handsOnFloor(f));
  if (crossed(a) && !crossed(b) && up(b)) return [a, ...transitionPath(KNEES_UP, b)];
  if (crossed(b) && !crossed(a) && up(a)) return [...transitionPath(a, KNEES_UP), b];
  if (crossed(a) !== crossed(b)) {
    const c = crossed(a) ? a : b;
    const stop = [...c];
    stop[6] = stop[8] = 90;
    stop[7] = stop[9] = 90;
    stop[13] = stop[14] = 0;
    // the feet slide forward along the mat (the shins swing down through the vertical, half open),
    // never up through the air the short way round
    const slide = [...c];
    slide[7] = slide[9] = 0;
    slide[13] = (c[13] ?? 0) / 2;
    slide[14] = 0;
    SEATED_STOPS.add(slide);
    return crossed(a) ? [a, slide, ...transitionPath(stop, b)] : [...transitionPath(a, stop), slide, b];
  }
  const la = level(a);
  const lb = level(b);
  // from the back to the belly (or back): through sitting up and hands and knees, never flipping
  if ((la === 'supine' && lb === 'prone') || (la === 'prone' && lb === 'supine')) {
    const via = [SIT_UP, TABLE];
    return la === 'supine' ? [a, ...via, b] : [a, ...via.reverse(), b];
  }
  // sitting ↔ lying on the back: roll down (or up) through the spine, legs where they are
  if ((seatedFig(a) && lb === 'supine') || (seatedFig(b) && la === 'supine')) return handsOrder(a, b);
  // turning over between facing the floor and facing the ceiling (all fours ↔ reverse table):
  // sit down in between rather than swinging the trunk through standing
  const turn = (f: Figure) => ((((f[0] + 180) % 360) + 360) % 360) - 180;
  if (la !== 'stand' && lb !== 'stand' && turn(a) * turn(b) < 0 && Math.abs(turn(a)) < 135 && Math.abs(turn(b)) < 135 && Math.abs(turn(a) - turn(b)) > 150)
    return [...handsOrder(a, SIT_UP), ...handsOrder(SIT_UP, b).slice(1)];
  // from lying on the back onto the hands (all fours, plank) or back down: sit up on the way
  // (only up on the hands and knees or feet: someone already sitting just lies back or rolls up)
  // (from the feet and hands, hips high — down dog, plank — the knees come down to all fours, the body
  // sits back through a crouch and rolls down from a seat with the knees up; and the reverse)
  const chainUp = (stops: Figure[]) => stops.slice(1).reduce<Figure[]>((p, nxt) => [...p, ...handsOrder(p[p.length - 1], nxt).slice(1)], [stops[0]]);
  const onFeet = (f: Figure) => { const sk = skeleton(f); return Math.max(...Object.values(sk).map((p) => p.y)) - sk.hip.y > 50; };
  if (la === 'supine' && lb === 'low' && handsOnFloor(b) && onFeet(b)) return chainUp([a, KNEES_UP, CROUCH, TABLE, b]);
  if (lb === 'supine' && la === 'low' && handsOnFloor(a) && onFeet(a)) return chainUp([a, TABLE, CROUCH, KNEES_UP, b]);
  if (la === 'supine' && lb === 'low' && handsOnFloor(b) && raised(b)) return [a, ...handsOrder(SIT_UP, b)];
  if (lb === 'supine' && la === 'low' && handsOnFloor(a) && raised(a)) return [...handsOrder(a, SIT_UP), b];
  // from sitting up onto the hands with the hips high (all fours, down dog, plank) or back: knees up,
  // a crouch with the hands down, the knees onto the mat — never long legs swinging under the body
  const chain = (all: Figure[]) => all.filter((f, i) => i === 0 || f !== all[i - 1]).slice(1).reduce<Figure[]>((p, nxt) => [...p, ...handsOrder(p[p.length - 1], nxt).slice(1)], [all[0]]);
  if (seatedFig(a) && lb === 'low' && handsOnFloor(b) && raised(b) && !seatedFig(b)) return chain(b === TABLE ? [a, KNEES_UP, CROUCH, b] : [a, KNEES_UP, CROUCH, TABLE, b]);
  if (seatedFig(b) && la === 'low' && handsOnFloor(a) && raised(a) && !seatedFig(a)) return chain(a === TABLE ? [a, CROUCH, KNEES_UP, b] : [a, TABLE, CROUCH, KNEES_UP, b]);
  if ((la === 'stand') === (lb === 'stand')) return handsOrder(a, b);
  const [ground, gl] = la === 'stand' ? [b, lb] : [a, la];
  // a fold or a down dog keeps the pelvis high: rolling up to standing needs no crouch
  const sk = skeleton(ground);
  if (gl === 'low' && Math.max(...Object.values(sk).map((p) => p.y)) - sk.hip.y >= 50) {
    // from down dog (hips high, trunk and arms one slope) a class never tips straight up:
    // to a lunge or warrior it lifts the leg (three-legged dog), steps the foot between the hands
    // and rises; to standing on both feet it walks the hands back to the feet and rolls up from the fold
    const dogLike = handsOnFloor(ground) && wrapDeg(ground[0]) > 25 && wrapDeg(ground[0]) < 70;
    if (!dogLike) return [a, b];
    const stand = la === 'stand' ? a : b;
    let stops: Figure[];
    if (Math.abs(wrapDeg(stand[6] - stand[8])) > 60) {
      const fr = wrapDeg(stand[8] - 90) ** 2 < wrapDeg(stand[6] - 90) ** 2 ? 8 : 6;
      const bk = fr === 8 ? 6 : 8;
      // (a three-legged dog already has a leg up: it just steps)
      const lifted = [ground[6], ground[8]].some((th) => th < -100);
      const lift = [...ground];
      lift[fr] = -150;
      lift[fr + 1] = -150;
      const step = [100, 110, 0, 0, 0, 0, 0, 0, 0, 0, ...stand.slice(10)];
      step[fr] = 85;
      step[fr + 1] = 0;
      step[bk] = step[bk + 1] = -55;
      stops = lifted ? [step] : [lift, step];
    } else stops = [FOLD];
    return la === 'stand' ? [a, ...stops.reverse(), b] : [a, ...stops, b];
  }
  // on hands and knees (or the belly), standing up goes the way a class does it: hips up to down dog,
  // hands walk back to the feet, roll up through the fold (and the reverse to come down)
  const kneesDown = (f: Figure) => { const s = skeleton(f); const fl = Math.max(...Object.values(s).map((p) => p.y)); return Math.max(fl - s.fKnee.y, fl - s.nKnee.y) < 10; };
  if (gl === 'prone' || (gl === 'low' && handsOnFloor(ground) && kneesDown(ground) && Math.abs(turn(ground)) < 135)) {
    const stops = gl === 'prone' ? [TABLE, DOG, FOLD] : [DOG, FOLD];
    const coarse = la === 'stand' ? [a, ...stops.reverse(), b] : [a, ...stops, b];
    return coarse.slice(1).reduce<Figure[]>((p, nxt) => [...p, ...handsOrder(p[p.length - 1], nxt).slice(1)], [a]);
  }
  // sitting (trunk up or folded over the legs, thighs forward): bend the knees and plant the feet first, then roll onto them
  const seated = gl === 'low' && Math.abs(turn(ground)) > 100 && Math.abs(Math.abs(((((ground[6] + 180) % 360) + 360) % 360) - 180) - 90) < 45;
  const stops = gl === 'supine' ? [SIT_UP, CROUCH] : seated ? [KNEES_UP, CROUCH] : [CROUCH];
  const coarse = la === 'stand' ? [a, ...stops.reverse(), b] : [a, ...stops, b];
  return coarse.filter((f, i) => i === 0 || f !== coarse[i - 1]).slice(1).reduce<Figure[]>((p, nxt) => [...p, ...handsOrder(p[p.length - 1], nxt).slice(1)], [a]);
}

/**
 * How far a body travels between two poses: the largest joint turn (degrees), measured along the way
 * the joints really go (knees and hips turn the anatomical way, which can be the long way round).
 */
const span = (a: Figure, b: Figure) => {
  let prev = a;
  const travel = new Array(10).fill(0);
  for (let j = 1; j <= 6; j++) {
    const p = lerpFigure(a, b, j / 6);
    for (let i = 0; i < 10; i++) travel[i] += Math.abs(((p[i] - prev[i] + 540) % 360) - 180);
    prev = p;
  }
  return Math.max(12, ...travel);
};

/**
 * Position `k` (0…1) along a list of keyframes. Each leg gets time in proportion to how far the
 * body moves on it (a small adjustment is quick, rolling up to sit takes longer), and the parts
 * of the body overlap inside each leg; `k` itself arrives already eased by the caller.
 */
/** Which leg of a transition path the body is on at `k` (as alongPath times them). */
function legAt(path: Figure[], k: number): { j: number; u: number } {
  if (path.length === 2) return { j: 0, u: k };
  const w = path.slice(1).map((p, i) => span(path[i], p));
  const total = w.reduce((x, y) => x + y, 0);
  const kk = minJerk(k);
  let acc = 0;
  for (let j = 0; j < w.length; j++) {
    const next = acc + w[j] / total;
    if (kk <= next) return { j, u: (kk - acc) / Math.max(1e-6, next - acc) };
    acc = next;
  }
  return { j: w.length - 1, u: 1 };
}

function alongPath(path: Figure[], k: number, frontal = false, fromFrontal = frontal, toFrontal = frontal): Figure {
  if (path.length === 2) return humanLerp(path[0], path[1], k, frontal);
  k = minJerk(k);
  // where each leg starts and ends along k (legs timed by how far the joints travel)
  const w = path.slice(1).map((p, i) => span(path[i], p));
  const total = w.reduce((x, y) => x + y, 0);
  const b = [0];
  for (const x of w) b.push(b[b.length - 1] + x / total);
  // each leg is interpolated the way its own pose is drawn: a pose facing the camera mirrors the far
  // limbs, and interpolating into it the profile way lets a moving arm cross the joint's wrap and flip
  const legFrontal = (j: number) => (j === w.length - 1 ? toFrontal : j === 0 ? fromFrontal : frontal);
  const leg = (j: number, kk: number) => lerpFigure(path[j], path[j + 1], clamp01((kk - b[j]) / (b[j + 1] - b[j])), legFrontal(j));
  // a body passes near the stops without halting or turning on the spot: around each stop the leg
  // arriving there and the leg leaving it are blended. Each stays within its own range (the arriving
  // one holds the stop once there, the leaving one waits at it until then), so both are close to the
  // stop pose and the blend never has to choose between two ways round.
  for (let j = 1; j < b.length - 1; j++) {
    const r = 0.35 * Math.min(b[j] - b[j - 1], b[j + 1] - b[j]);
    if (Math.abs(k - b[j]) < r) {
      const u = (k - (b[j] - r)) / (2 * r);
      const sm = u * u * (3 - 2 * u);
      const A = leg(j - 1, k);
      const B = leg(j, k);
      return A.map((x, i) => x + ((((B[i] ?? 0) - x + 540) % 360) - 180) * sm);
    }
  }
  let j = 0;
  while (j < w.length - 1 && k > b[j + 1]) j++;
  return leg(j, k);
}

const startsCache = new WeakMap<Session, number[]>();
const startOf = (session: Session, idx: number) => {
  let o = startsCache.get(session);
  if (!o) startsCache.set(session, (o = offsets(session)));
  return o[idx] ?? 0;
};

/**
 * The pose actually drawn: a short weighted average over ±60 ms of the animation (a low-pass filter).
 * Keyframes, transitions and segment changes are each continuous, but where two of them meet the
 * speed can change in a single frame, which the eye reads as a jolt; a real body never does that.
 * Samples cross segment boundaries, so the change from one exercise to the next is smoothed too.
 */
const FILTER: [number, number][] = [[-0.06, 1], [-0.03, 2], [0, 3], [0.03, 2], [0.06, 1]];
export function figureAt(session: Session, idx: number, segElapsed: number): FigureFrame | null {
  const centre = figureAtCore(session, idx, segElapsed);
  if (!centre) return null;
  const offs = startsCache.get(session) ?? (startOf(session, 0), startsCache.get(session)!);
  const T = offs[idx] + segElapsed;
  const samples = FILTER.map(([dt, w]) => {
    const tt = Math.max(0, T + dt);
    const i = indexAt(offs, tt);
    return [dt === 0 ? centre : figureAtCore(session, i, tt - offs[i]), w] as const;
  });
  // poses can carry optional trailing values (back curve, side-lying, leg opening); a missing one is 0,
  // as in the interpolation, so every sample always counts and the weights never jump
  const n = Math.max(...samples.map(([f]) => f?.fig.length ?? 0));
  const fig = Array.from({ length: n }, (_, j) => centre.fig[j] ?? 0);
  const acc = fig.map(() => 0);
  // (the camera is not averaged: its cuts must stay cuts)
  let yaw = 0, wsum = 0;
  for (const [f, w] of samples) {
    if (!f) continue;
    // angles averaged as differences from the centre sample (no wrap-around at ±180°)
    fig.forEach((c, j) => (acc[j] += w * ((((f.fig[j] ?? 0) - c + 540) % 360) - 180)));
    yaw += w * ((f.yaw ?? 0) - (centre.yaw ?? 0));
    wsum += w;
  }
  return { ...centre, fig: fig.map((x, j) => x + acc[j] / wsum), yaw: (centre.yaw ?? 0) + yaw / wsum };
}

function figureAtCore(session: Session, idx: number, segElapsed: number): FigureFrame | null {
  const f = figureAtRaw(session, idx, segElapsed);
  if (!f) return null;
  const seg = session.segments[idx];
  const prev = session.segments[idx - 1];
  // effort glides into the new exercise over a few seconds (breathing doesn't switch instantly)
  const effort = prev ? prev.intensity + (seg.intensity - prev.intensity) * clamp01(segElapsed / 4) : seg.intensity;
  return { ...f, fig: relax(f.fig, (f.yaw ?? 0) > 45), t: startOf(session, idx) + segElapsed, effort: seg.kind === 'rest' ? Math.max(0.15, effort * 0.8) : effort };
}


type Plan = { path: Figure[]; tr: number; atK: number; prevYaw: number; prevGear?: Gear; prevCam: { orbit: number; elev: number } };
const plans = new WeakMap<Session, Map<number, Plan | null>>();

/**
 * How the body gets from the previous exercise into this one: the stops on the way and how long it
 * takes. Decided once per segment from where the last exercise ended and where this one starts —
 * deciding it every frame from the moving exercise made the route (and its length) switch whenever
 * that pose crossed a threshold, and the body jumped from one route to the other.
 */
function planOf(session: Session, idx: number, v: { fr: Figure[]; yaw: number; chair?: boolean }): Plan | null {
  let byIdx = plans.get(session);
  if (!byIdx) plans.set(session, (byIdx = new Map()));
  if (byIdx.has(idx)) return byIdx.get(idx)!;
  const seg = session.segments[idx];
  let prevFig: Figure | null = null;
  let prevYaw = v.yaw;
  let prevCam = cameraFor(idx, v.fr[0], v.yaw, 0, 0, v.chair);
  let prevSide: Segment['side'] | undefined;
  let prevMove: string | undefined;
  let prevChair = false;
  let prevGear: Gear | undefined;
  for (let j = idx - 1; j >= 0 && !prevFig; j--) {
    const ps = session.segments[j];
    const pv = segView(session, j);
    if (pv) {
      const entry = planOf(session, j, pv)?.tr ?? 0;
      prevFig = humanLoop(pv.fr, loopTime(ps, ps.duration - entry), periodOf(ps), pv.yaw > 45);
      prevYaw = pv.yaw;
      prevCam = cameraFor(j, pv.fr[0], pv.yaw, ps.duration, ps.duration, pv.chair);
      prevChair = pv.chair;
      prevGear = pv.gear;
      prevSide = ps.side;
      if (ps.kind !== 'rest') prevMove = ps.moveId;
    }
  }
  if (!prevFig) {
    byIdx.set(idx, null);
    return null;
  }
  const start = v.fr[0];
  // getting up from the floor or down to it goes through the positions a person passes through;
  // turning between a side view and facing the camera (or switching sides of a pose that faces
  // the camera) while on the feet goes back to standing, turns there, and goes on
  const hipHigh = (f: Figure) => { const sk = skeleton(f); return Math.max(...Object.values(sk).map((p) => p.y)) - sk.hip.y > 55; };
  const switching = v.yaw > 45 && prevSide !== seg.side && !!prevSide && !!seg.side;
  const turning = Math.abs(prevYaw - v.yaw) > 30 || switching;
  // Keep the feet under the pelvis as the hips hinge. The long back and soft
  // knees come before the neck releases and the hands settle beside the feet.
  const saluteFold = seg.kind !== 'rest' && (
    (prevMove === 'urdhvaHastasana' && seg.moveId === 'uttanasana') ||
    (prevMove === 'uttanasana' && seg.moveId === 'urdhvaHastasana')
  );
  const hinge: Figure = [106, 115, 63, 70, 63, 70, 13, -10, 13, -10];
  // from one chair pose to the next the body stays on the chair: straight there, never through
  // the floor stops (a chair fold reads as sitting on the mat, an upright chair sit as standing)
  const onChair = !!v.chair && prevChair;
  let path = onChair ? [prevFig, start] : saluteFold ? [prevFig, hinge, start] : turning && (level(prevFig) === 'stand' || level(start) === 'stand' || (switching && hipHigh(prevFig) && hipHigh(start)))
    ? [...transitionPath(prevFig, STAND), ...transitionPath(STAND, start).slice(1)]
    : transitionPath(prevFig, start);
  // on the chair one foot always stays down: from a pose with one leg lifted into one lifting the
  // other (a bilateral hold changing sides), the lifted foot comes down before the other rises
  if (onChair) {
    const footUp = (f: Figure) => { const sk = skeleton(f); return [sk.fFoot.y - sk.hip.y < 36, sk.nFoot.y - sk.hip.y < 36]; };
    const [a, b] = [footUp(prevFig), footUp(start)];
    if ((a[0] && b[1]) || (a[1] && b[0])) {
      const down = [...start];
      [down[6], down[7], down[8], down[9]] = [90, 0, 90, 0];
      for (const i of [19, 20, 27, 28]) if (down[i] !== undefined) down[i] = 0;
      path = [prevFig, down, start];
    }
  }
  // Set the feet down before lifting one knee at a time into tabletop.
  if (seg.kind !== 'rest' && seg.moveId === 'px_tavoloDaSupini' &&
      (prevMove === 'px_stiramentoMattutino' || prevMove === 'px_posizioneSupinaConGinocchiaPiegate')) {
    const feetDown = getMove('px_posizioneSupinaConGinocchiaPiegate')!.frames[0];
    const oneLegUp = [...feetDown];
    [oneLegUp[8], oneLegUp[9]] = [start[8], start[9]];
    path = prevMove === 'px_stiramentoMattutino' ? [prevFig, feetDown, oneLegUp, start] : [prevFig, oneLegUp, start];
  }
  // (getting up from the floor through several stops takes a moment longer, as it does for a person)
  // (timed on Down Dog's videos: a change of exercise on the feet takes about a second and a half,
  // getting up from the hands about two and a half; a person needs ~4 s to get up from lying or sitting, even into a short pose: those take most of it)
  const tr = path.length > 4 ? Math.min(4.2, seg.duration * 0.85) : path.length > 3 ? Math.min(3.2, seg.duration * 0.75) : path.length > 2 ? Math.min(2.3, seg.duration * 0.5) : Math.min(1.7, seg.duration * 0.35);
  const at = path.indexOf(STAND);
  const w = path.slice(1).map((p, i) => span(path[i], p));
  const atK = at > 0 ? w.slice(0, at).reduce((x, y) => x + y, 0) / w.reduce((x, y) => x + y, 0) : 0;
  const plan = { path, tr, atK, prevYaw, prevGear, prevCam };
  byIdx.set(idx, plan);
  return plan;
}

/** The current leg of a transition runs between two poses on the floor: the pelvis stays down. */
const supportsHint = (g: 'ground' | 'settle' | false) => ({ grounded: g === 'ground', settle: !!g });
// (into a warrior or a triangle the pelvis is never held down, but it still settles gently)
const heldDown = (heelDown: boolean, g: 'ground' | 'settle' | false) => (heelDown && g === 'ground' ? 'settle' : g);
const groundedLeg = (path: Figure[], k: number, fromFrontal: boolean, toFrontal: boolean): 'ground' | 'settle' | false => {
  const { j, u } = legAt(path, k);
  const last = path.length - 1;
  // a pose facing the camera draws its thighs sideways (a warrior II is not sitting); only the two
  // ends of a path can be such poses, the stops in between are drawn from the side
  const frontalAt = (i: number) => (i === 0 && fromFrontal) || (i === last && toFrontal);
  // sitting: both thighs forward along the mat, even with the trunk already over the hands
  // (a chair or a squat stands on its feet: only a pose down on the mat sits)
  const seated = (i: number) => SEATED_STOPS.has(path[i]) || (!frontalAt(i) && level(path[i]) !== 'stand' && !raised(path[i]) && sitsUp(path[i]));
  // on the mat: lying (trunk near level, pelvis low), sitting, or with both shins down along it
  // (kneeling, all fours, cross-legged); a lunge, however low, stands on its front foot
  const shinsFlat = (f: Figure) => [f[7], f[9]].every((sh) => Math.abs(Math.abs(wrapDeg(sh)) - 90) < 35);
  const lyingish = (f: Figure) => Math.abs(Math.abs(wrapDeg(f[0])) - 90) < 40 && !raised(f);
  const onMat = (i: number) => {
    const f = path[i];
    // (sitting up with the pelvis on the mat, whatever the legs do: a boat, legs still in the air on the way up)
    const sittingAny = !frontalAt(i) && level(f) === 'low' && !raised(f) && Math.abs(wrapDeg(f[0])) > 120;
    // (a knee down on the mat: a low lunge, half kneeling)
    const sk = skeleton(f);
    const lowest = Math.max(...Object.values(sk).map((p) => p.y));
    const kneeDown = Math.min(lowest - sk.fKnee.y, lowest - sk.nKnee.y) < 8;
    return level(f) === 'supine' || level(f) === 'prone' || seated(i) || sittingAny || (kneeDown && level(f) !== 'stand') || (isFloorPose(f) && (shinsFlat(f) || (!frontalAt(i) && lyingish(f))));
  };
  // (the pelvis down at one end at least: all fours to down dog lifts it on purpose)
  const down = (i: number) => seated(i) || !raised(path[i]);
  // (a crouch is on the feet: rising into it from a seat, or sitting down out of it, lifts or lowers the
  // pelvis — it isn't held down, but the body settles onto its new support gently)
  // (also the hands reaching the mat just before it, or leaving it just after: a stop the path inserts)
  const crouchLeg = [j - 1, j, j + 1, j + 2].some((i) => path[i] === CROUCH);
  if (crouchLeg) return 'settle';
  // (a foot leaving the mat or landing on it — into tree, onto one leg, back to two — shifts the weight)
  const feetDown = (f: Figure) => { const sk = skeleton(f); const lowest = Math.max(...Object.values(sk).map((p) => p.y)); return [sk.fFoot, sk.nFoot].filter((p) => lowest - p.y < 8).length; };
  const shift = feetDown(path[j]) !== feetDown(path[j + 1]);
  if (!onMat(j) || !onMat(j + 1)) return shift ? 'settle' : false;
  // into a pose that lifts the pelvis (reverse table, all fours), it rises over the second part of the leg
  return down(j + 1) || (down(j) && u < 0.55) ? 'ground' : 'settle';
};

function figureAtRaw(session: Session, idx: number, segElapsed: number): FigureFrame | null {
  const seg = session.segments[idx];
  const v = segView(session, idx);
  if (!seg || !v) return null;

  const breath = (Math.sin((2 * Math.PI * (startOf(session, idx) + segElapsed)) / 9) + 1) / 2;
  const barefoot = session.discipline !== 'hiit';
  const cam = cameraFor(idx, v.fr[0], v.yaw, segElapsed, seg.duration, v.chair);
  const plan = planOf(session, idx, v);
  if (plan && segElapsed < plan.tr) {
    const k = segElapsed / plan.tr;
    const ke = minJerk(k);
    // the body turns while standing at the stop, not while it bends (legs are timed by distance)
    const kt = plan.atK > 0 ? minJerk((k - plan.atK + 0.12) / 0.24) : ke;
    return { fig: alongPath(plan.path, k, plan.prevYaw > 45 && v.yaw > 45, plan.prevYaw > 45, v.yaw > 45), breath, yaw: plan.prevYaw + (v.yaw - plan.prevYaw) * kt, ...cam, wall: v.wall, chair: v.chair, gear: k > 0.5 ? v.gear : plan.prevGear, heelDown: v.heelDown, barefoot, ...supportsHint(v.chair ? false : heldDown(v.heelDown, groundedLeg(plan.path, k, plan.prevYaw > 45, v.yaw > 45))) };
  }
  const target = humanLoop(v.fr, loopTime(seg, segElapsed - (plan?.tr ?? 0)), periodOf(seg), v.yaw > 45);
  return { fig: target, breath, yaw: v.yaw, ...cam, wall: v.wall, chair: v.chair, gear: v.gear, heelDown: v.heelDown, barefoot };
}

/** During a rest: the exercise coming next, playing on a loop in the corner preview. */
export function nextPreviewAt(session: Session, idx: number, segElapsed: number): FigureFrame | null {
  const seg = session.segments[idx];
  if (seg?.kind !== 'rest') return null;
  const nextIdx = session.segments.findIndex((s, j) => j > idx && s.kind !== 'rest' && !!getMove(s.moveId));
  const next = session.segments[nextIdx];
  const m = getMove(next?.moveId);
  const fr = next && frames(next);
  if (!m || !fr) return null;
  const view = stillView(m, fr[0]);
  const frontal = view.yaw > 45;
  const fig = relax(humanLoop(fr, segElapsed, periodOf(next), frontal), frontal);
  return { fig, breath: 0.5, t: segElapsed, effort: next.intensity, ...view };
}

export function offsets(s: Session) {
  const o: number[] = [];
  let t = 0;
  for (const seg of s.segments) {
    o.push(t);
    t += seg.duration;
  }
  return o;
}

export function indexAt(offs: number[], t: number) {
  let i = 0;
  while (i + 1 < offs.length && offs[i + 1] <= t) i++;
  return i;
}
