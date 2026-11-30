import { lerpFigure, mirrorFrontal, skeleton, swapSides } from './figure';
import { FITNESS_BY_ID } from './library/fitness';
import { YOGA_BY_ID } from './library/yoga';
import type { Figure, Move, Segment, Session } from './types';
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
function humanLoop(fr: Figure[], t: number, period: number, frontal = false): Figure {
  if (fr.length === 1) return fr[0];
  const drift = 0.035 * Math.sin((2 * Math.PI * t) / (period * 3.3)) + 0.02 * Math.sin((2 * Math.PI * t) / (period * 5.7));
  const u = ((((t / period + drift) % 1) + 1) % 1) * fr.length;
  const i = Math.floor(u);
  // hold ~12% of each stroke at its starting position (a beat at the top and at the bottom)
  const k = clamp01((u - i - 0.12) / 0.88);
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
  /** 3D only: draw a wall behind the back (wall sit). */
  wall?: boolean;
  /** 3D only: the back heel stays on the mat (warriors, triangle). */
  heelDown?: boolean;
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
 * The camera works the way Down Dog films its classes: one camera that never moves, a little to
 * the left of straight-on at about chest height, the mat running across the frame. Nothing cuts
 * between exercises; it is the teacher who turns on the mat (see turnFor). Only the framing
 * (distance) follows the body, and that is smoothed in the renderer.
 */
export const CAMERA = { orbit: 14, elev: 8 } as const;
export function cameraFor(_segIdx: number, _f: Figure, _yaw: number, _t = 0, _duration = 0): { orbit: number; elev: number } {
  return { orbit: CAMERA.orbit, elev: CAMERA.elev };
}

/**
 * How the teacher stands on the mat relative to the fixed camera: exercises that move out to the
 * sides face the camera; work on the feet is done turned three-quarters towards it (the camera sees
 * the front and the profile at once); floor work lies along the mat, seen almost from the side.
 */
export function turnFor(m: Move | undefined, f: Figure): number {
  const y = yawFor(m);
  if (y > 45) return y;
  return isFloorPose(f) ? 10 : 35;
}

/** View for still pictures (thumbnails, previews). */
export const stillView = (m: Move | undefined, f: Figure) => {
  const yaw = turnFor(m, f);
  return { yaw, ...cameraFor(0, f, yaw), wall: needsWall(m), heelDown: heelDown(m) };
};

/** Figure to draw at `segElapsed` seconds into segment `idx`, with a smooth transition from the previous segment. */
/**
 * What a rest looks like: the teacher waits the way the last exercise left them, sitting cross-legged
 * on the mat after floor work, standing at ease after standing work, facing the camera and breathing.
 */
const SEATED_REST: Figure[] = [[180, 180, 25, 55, 25, 55, 95, -90, 95, -90, 0, 0, 0, 55, -75], [182, 176, 25, 55, 25, 55, 95, -90, 95, -90, 0, 0, 0, 55, -75]];
const STANDING_REST: Figure[] = [STAND, [180, 178, 6, 0, -6, 0, 0, 0, 0, 0]];

function restFrames(session: Session, idx: number): Figure[] {
  // the exercise before the rest (or, for a rest that opens the session, the one after it)
  let ref: Move | undefined;
  for (let j = idx - 1; j >= 0 && !ref; j--) if (session.segments[j].kind !== 'rest') ref = getMove(session.segments[j].moveId);
  ref ??= getMove(session.segments[idx].moveId);
  // judged on the starting position: a squat dips low but starts and ends standing
  return ref && isFloorPose(ref.frames[0]) ? SEATED_REST : STANDING_REST;
}

/** Keyframes, body turn and props of a segment as the main view shows it. */
function segView(session: Session, idx: number): { fr: Figure[]; yaw: number; wall: boolean; heelDown: boolean } | null {
  const seg = session.segments[idx];
  if (!seg) return null;
  if (seg.kind === 'rest') {
    // cross-legged is drawn from the side (the knees open sideways); standing faces the camera
    const fr = restFrames(session, idx);
    return { fr, yaw: fr === SEATED_REST ? 10 : 90, wall: false, heelDown: false };
  }
  const fr = frames(seg);
  if (!fr) return null;
  const m = getMove(seg.moveId);
  return { fr, yaw: turnFor(m, fr[0]), wall: needsWall(m), heelDown: heelDown(m) };
}

function periodOf(seg: Segment) {
  if (seg.kind === 'rest') return 8;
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
  if ((shoulder < 25 && t < -55 && t > -125) || f[12]) return 'supine';
  // on the belly: trunk pointing forward along the floor (the head at the other end of the mat)
  return shoulder < 25 && t > 55 && t < 125 && hip < 25 ? 'prone' : 'low';
}

/**
 * Keyframes from one pose to the next. Moves between floor poses interpolate directly (they
 * already look like rolling, folding or lying down); only getting up to standing, or down from it,
 * goes through the stops a body really passes: sit up from lying, crouch on the feet, stand.
 */
function transitionPath(a: Figure, b: Figure): Figure[] {
  // crossed legs (cross-legged, bound angle) open forward into a long-legged sit before anything
  // else, and cross from there: uncrossing straight to another pose sends the feet through the hips
  const crossed = (f: Figure) => (f[14] ?? 0) < -30;
  if (crossed(a) !== crossed(b)) {
    const c = crossed(a) ? a : b;
    const stop = [...c];
    stop[6] = stop[8] = 90;
    stop[7] = stop[9] = 90;
    stop[13] = stop[14] = 0;
    return crossed(a) ? [a, ...transitionPath(stop, b)] : [...transitionPath(a, stop), b];
  }
  const la = level(a);
  const lb = level(b);
  // from the back to the belly (or back): through sitting up and hands and knees, never flipping
  if ((la === 'supine' && lb === 'prone') || (la === 'prone' && lb === 'supine')) {
    const via = [SIT_UP, TABLE];
    return la === 'supine' ? [a, ...via, b] : [a, ...via.reverse(), b];
  }
  // turning over between facing the floor and facing the ceiling (all fours ↔ reverse table):
  // sit down in between rather than swinging the trunk through standing
  const turn = (f: Figure) => ((((f[0] + 180) % 360) + 360) % 360) - 180;
  if (la !== 'stand' && lb !== 'stand' && turn(a) * turn(b) < 0 && Math.abs(turn(a)) < 135 && Math.abs(turn(b)) < 135 && Math.abs(turn(a) - turn(b)) > 150)
    return [...handsOrder(a, SIT_UP), ...handsOrder(SIT_UP, b).slice(1)];
  // from lying on the back onto the hands (all fours, plank) or back down: sit up on the way
  // (only up on the hands and knees or feet: someone already sitting just lies back or rolls up)
  const raised = (f: Figure) => { const sk = skeleton(f); return Math.max(...Object.values(sk).map((p) => p.y)) - sk.hip.y > 25; };
  if (la === 'supine' && lb === 'low' && handsOnFloor(b) && raised(b)) return [a, ...handsOrder(SIT_UP, b)];
  if (lb === 'supine' && la === 'low' && handsOnFloor(a) && raised(a)) return [...handsOrder(a, SIT_UP), b];
  if ((la === 'stand') === (lb === 'stand')) return handsOrder(a, b);
  const [ground, gl] = la === 'stand' ? [b, lb] : [a, la];
  // a fold or a down dog keeps the pelvis high: rolling up to standing needs no crouch
  const sk = skeleton(ground);
  if (gl === 'low' && Math.max(...Object.values(sk).map((p) => p.y)) - sk.hip.y >= 50) return [a, b];
  const stops = gl === 'supine' ? [SIT_UP, CROUCH] : gl === 'prone' ? [TABLE, CROUCH] : [CROUCH];
  const coarse = la === 'stand' ? [a, ...stops.reverse(), b] : [a, ...stops, b];
  return coarse.slice(1).reduce<Figure[]>((p, nxt) => [...p, ...handsOrder(p[p.length - 1], nxt).slice(1)], [a]);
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
  let yaw = 0, orbit = 0, elev = 0, wsum = 0;
  for (const [f, w] of samples) {
    if (!f) continue;
    // angles averaged as differences from the centre sample (no wrap-around at ±180°)
    fig.forEach((c, j) => (acc[j] += w * ((((f.fig[j] ?? 0) - c + 540) % 360) - 180)));
    yaw += w * ((f.yaw ?? 0) - (centre.yaw ?? 0));
    orbit += w * ((f.orbit ?? 0) - (centre.orbit ?? 0));
    elev += w * ((f.elev ?? 0) - (centre.elev ?? 0));
    wsum += w;
  }
  return { ...centre, fig: fig.map((x, j) => x + acc[j] / wsum), yaw: (centre.yaw ?? 0) + yaw / wsum, orbit: (centre.orbit ?? 0) + orbit / wsum, elev: (centre.elev ?? 0) + elev / wsum };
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


type Plan = { path: Figure[]; tr: number; atK: number; prevYaw: number; prevCam: { orbit: number; elev: number } };
const plans = new WeakMap<Session, Map<number, Plan | null>>();

/**
 * How the body gets from the previous exercise into this one: the stops on the way and how long it
 * takes. Decided once per segment from where the last exercise ended and where this one starts —
 * deciding it every frame from the moving exercise made the route (and its length) switch whenever
 * that pose crossed a threshold, and the body jumped from one route to the other.
 */
function planOf(session: Session, idx: number, v: { fr: Figure[]; yaw: number }): Plan | null {
  let byIdx = plans.get(session);
  if (!byIdx) plans.set(session, (byIdx = new Map()));
  if (byIdx.has(idx)) return byIdx.get(idx)!;
  const seg = session.segments[idx];
  let prevFig: Figure | null = null;
  let prevYaw = v.yaw;
  let prevCam = cameraFor(idx, v.fr[0], v.yaw);
  let prevSide: Segment['side'] | undefined;
  let prevMove: string | undefined;
  for (let j = idx - 1; j >= 0 && !prevFig; j--) {
    const ps = session.segments[j];
    const pv = segView(session, j);
    if (pv) {
      const entry = planOf(session, j, pv)?.tr ?? 0;
      prevFig = humanLoop(pv.fr, ps.duration - entry, periodOf(ps), pv.yaw > 45);
      prevYaw = pv.yaw;
      prevCam = cameraFor(j, pv.fr[0], pv.yaw, ps.duration, ps.duration);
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
  let path = saluteFold ? [prevFig, hinge, start] : turning && level(prevFig) !== 'supine' && (level(prevFig) === 'stand' || level(start) === 'stand' || (switching && hipHigh(prevFig) && hipHigh(start)))
    ? [...transitionPath(prevFig, STAND), ...transitionPath(STAND, start).slice(1)]
    : transitionPath(prevFig, start);
  // Set the feet down before lifting one knee at a time into tabletop.
  if (seg.kind !== 'rest' && seg.moveId === 'px_tavoloDaSupini' &&
      (prevMove === 'px_stiramentoMattutino' || prevMove === 'px_posizioneSupinaConGinocchiaPiegate')) {
    const feetDown = getMove('px_posizioneSupinaConGinocchiaPiegate')!.frames[0];
    const oneLegUp = [...feetDown];
    [oneLegUp[8], oneLegUp[9]] = [start[8], start[9]];
    path = prevMove === 'px_stiramentoMattutino' ? [prevFig, feetDown, oneLegUp, start] : [prevFig, oneLegUp, start];
  }
  const tr = path.length > 3 ? Math.min(3.2, seg.duration * 0.6) : path.length > 2 ? Math.min(2.8, seg.duration * 0.5) : Math.min(2.2, seg.duration * 0.35);
  const at = path.indexOf(STAND);
  const w = path.slice(1).map((p, i) => span(path[i], p));
  const atK = at > 0 ? w.slice(0, at).reduce((x, y) => x + y, 0) / w.reduce((x, y) => x + y, 0) : 0;
  const plan = { path, tr, atK, prevYaw, prevCam };
  byIdx.set(idx, plan);
  return plan;
}

function figureAtRaw(session: Session, idx: number, segElapsed: number): FigureFrame | null {
  const seg = session.segments[idx];
  const v = segView(session, idx);
  if (!seg || !v) return null;

  const breath = (Math.sin((2 * Math.PI * (startOf(session, idx) + segElapsed)) / 9) + 1) / 2;
  const cam = cameraFor(idx, v.fr[0], v.yaw, segElapsed, seg.duration);
  const plan = planOf(session, idx, v);
  if (plan && segElapsed < plan.tr) {
    const k = segElapsed / plan.tr;
    const ke = minJerk(k);
    const mix = (x: number, y: number) => x + (y - x) * ke;
    // the body turns while standing at the stop, not while it bends (legs are timed by distance)
    const kt = plan.atK > 0 ? minJerk((k - plan.atK + 0.12) / 0.24) : ke;
    return { fig: alongPath(plan.path, k, plan.prevYaw > 45 && v.yaw > 45, plan.prevYaw > 45, v.yaw > 45), breath, yaw: plan.prevYaw + (v.yaw - plan.prevYaw) * kt, orbit: mix(plan.prevCam.orbit, cam.orbit), elev: mix(plan.prevCam.elev, cam.elev), wall: v.wall, heelDown: v.heelDown };
  }
  const target = humanLoop(v.fr, segElapsed - (plan?.tr ?? 0), periodOf(seg), v.yaw > 45);
  return { fig: target, breath, yaw: v.yaw, ...cam, wall: v.wall, heelDown: v.heelDown };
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
