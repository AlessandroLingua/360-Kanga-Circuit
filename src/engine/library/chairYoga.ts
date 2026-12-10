/**
 * Chair yoga: poses done sitting on a chair, used only by the chair-yoga practice (prop 'chair').
 *
 * Every pose sits like a wall sit: thighs level forward (90), shins straight down (0), feet flat on
 * the floor, so the pelvis rests at chair height with the soles as the only supports; the 3D view
 * draws the chair under it (needsChair / view.chair). Hands never hang to the floor except in the
 * forward fold, and nothing reaches far behind the back, where the backrest is.
 * Names, cues and short cues are our own.
 */
import type { FocusArea, L10n, Move, YogaStyle } from '../types';

const n = (en: string, it: string, es: string, fr: string, de: string, pt: string): L10n => ({ en, it, es, fr, de, pt });
const c = (en: string, it: string): L10n => ({ en, it });

const STYLES: YogaStyle[] = ['gentle', 'hatha'];
type Arm = [number, number];

/** Hands resting on the thighs, halfway to the knees. */
const THIGHS: Arm = [5, 45];
/** Hands holding the sides of the seat, next to the hips. */
const SEAT_EDGE: Arm = [8, 20];

type Opts = {
  far?: [number, number]; near?: [number, number]; curve?: number; armsOut?: number; foreOut?: number;
  turn?: number; tilt?: number; cross?: [number, number]; twist?: number; wrist?: number; curl?: number;
  /** Both knees opened out to the sides, feet under them (figure[13]); keep it under 40 in profile. */
  wide?: number;
  /** Heels lifted onto the balls of the feet, 0 … 1 (figure[26]). */
  rise?: number;
  /** Ankle of a lifted foot: + toes drawn back toward the shin, − pointed (figure[27], degrees). */
  ankle?: number;
  /** One knee turned out to its side, foot under it: + the far leg, − the near one (figure[28]). */
  open?: number;
  /** The shin of that turned-out leg swung back in (negative), the foot lifted against the other calf (figure[29]). */
  openShin?: number;
};
/**
 * Sitting on a chair with the given trunk, head and arms. Legs: thighs level, shins down, unless a
 * leg is given (`far` / `near` = [thigh, shin]); `cross` = far leg crossed over / opened (figure four).
 */
const seat = (torso: number, head: number, farArm: Arm, nearArm: Arm, o: Opts = {}): number[] => {
  const f = [
    torso, head, farArm[0], farArm[1], nearArm[0], nearArm[1],
    o.far?.[0] ?? 90, o.far?.[1] ?? 0, o.near?.[0] ?? 90, o.near?.[1] ?? 0,
    o.curve ?? 0, 0, 0, o.wide ?? 0, 0, 0, o.armsOut ?? 0, o.turn ?? 0, o.tilt ?? 0, o.cross?.[0] ?? 0, o.cross?.[1] ?? 0,
    o.foreOut ?? o.armsOut ?? 0, o.twist ?? 0, o.wrist ?? 0, o.curl ?? 0.3,
  ];
  // (the later values only when used: the earlier poses keep their 25 values)
  if (o.rise || o.ankle || o.open || o.openShin) f.push(0, o.rise ?? 0, o.ankle ?? 0, o.open ?? 0);
  if (o.openShin) f.push(o.openShin);
  return f;
};

type P = {
  id: string; name: L10n; cue: L10n; short: L10n; frames: number[][]; focus: FocusArea[];
  intensity: number; level?: 1 | 2; bilateral?: boolean; sanskrit?: string;
};
const ch = (p: P): Move => ({
  ...p, discipline: 'yoga', position: 'seated', level: p.level ?? 1, styles: STYLES, prop: 'chair', met: 1.8 + p.intensity * 0.5,
});

export const CHAIR_YOGA: Move[] = [
  // the rest and centering pose of chair yoga (never picked as a pose: see yogaRestMove)
  ch({
    id: 'chairSeat', intensity: 1, focus: ['spineMobility'],
    name: n('Seated Mountain on a Chair', 'Montagna seduta sulla sedia', 'Montaña sentada en la silla', 'Montagne assise sur chaise', 'Sitzender Berg auf dem Stuhl', 'Montanha sentada na cadeira'),
    cue: c('Sit toward the front of the seat, feet flat and hip-width apart, hands resting on the thighs. Stack the shoulders over the hips and let the crown of the head float up.', 'Siediti verso il bordo della sedia, piedi appoggiati alla larghezza delle anche, mani sulle cosce. Spalle sopra le anche e la sommità della testa che sale leggera.'),
    short: c('Feet grounded, spine tall.', 'Piedi a terra, schiena alta.'),
    frames: [seat(180, 180, THIGHS, THIGHS)],
  }),
  ch({
    id: 'chairArmsUp', intensity: 1.5, focus: ['shoulders', 'chestOpening'],
    name: n('Chair Upward Reach', "Allungamento verso l'alto sulla sedia", 'Estiramiento hacia arriba en la silla', 'Étirement vers le haut sur chaise', 'Streckung nach oben auf dem Stuhl', 'Alongamento para cima na cadeira'),
    cue: c('Press the feet into the floor and lift both arms overhead, palms facing in. Grow taller from the seat up while the shoulders stay soft.', "Spingi i piedi nel pavimento e porta le braccia sopra la testa, palmi verso l'interno. Cresci in altezza dalla seduta mentre le spalle restano morbide."),
    short: c('Arms up, grow tall.', 'Braccia su, cresci in altezza.'),
    frames: [seat(182, 188, [176, 176], [180, 180], { curl: 0.1 })],
  }),
  ch({
    id: 'chairArmSweep', intensity: 1.3, focus: ['shoulders', 'flexibility'],
    name: n('Breathing Arm Sweeps', 'Braccia con il respiro sulla sedia', 'Brazos con la respiración en la silla', 'Bras avec le souffle sur chaise', 'Armschwünge mit dem Atem auf dem Stuhl', 'Braços com a respiração na cadeira'),
    cue: c('Breathe in and sweep the arms up overhead; breathe out and bring the hands back to the thighs. Let the breath set the pace.', 'Inspirando porta le braccia in alto sopra la testa; espirando riporta le mani sulle cosce. Lascia che sia il respiro a dare il ritmo.'),
    short: c('Inhale up, exhale down.', 'Inspira su, espira giù.'),
    frames: [seat(180, 180, THIGHS, THIGHS), seat(182, 190, [176, 176], [180, 180], { curl: 0.1 })],
  }),
  ch({
    id: 'chairCatCow', intensity: 1.3, focus: ['spineMobility', 'lowerBack'],
    name: n('Seated Cat-Cow', 'Gatto e mucca sulla sedia', 'Gato-vaca en la silla', 'Chat-vache sur chaise', 'Katze-Kuh auf dem Stuhl', 'Gato-vaca na cadeira'),
    cue: c('Hands on the knees. Breathing in, draw the chest forward and lift the gaze; breathing out, round the back and let the chin drop toward the chest.', 'Mani sulle ginocchia. Inspirando porta il petto in avanti e lo sguardo in alto; espirando arrotonda la schiena e lascia scendere il mento verso il petto.'),
    short: c('Open the chest, then round.', 'Apri il petto, poi arrotonda.'),
    frames: [seat(176, 205, [25, 40], [25, 40], { curve: -18 }), seat(160, 140, [15, 35], [15, 35], { curve: 16 })],
  }),
  // one arm sweeping up and over the head while the other hand holds the seat
  ch({
    id: 'chairSideReach', intensity: 1.4, bilateral: true, focus: ['flexibility', 'shoulders'],
    name: n('Chair Side Reach', 'Allungamento laterale sulla sedia', 'Estiramiento lateral en la silla', 'Étirement latéral sur chaise', 'Seitliche Streckung auf dem Stuhl', 'Alongamento lateral na cadeira'),
    cue: c('Hold the side of the seat with one hand and sweep the other arm up beside the ear. Reach up and slightly over, feeling the whole side of the waist lengthen.', "Tieni il lato della sedia con una mano e porta l'altro braccio in alto accanto all'orecchio. Allungati in alto e un poco di lato, sentendo tutto il fianco che si apre."),
    short: c('Reach up and over.', 'Allungati in alto e di lato.'),
    // drawn facing the camera (facing.ts), like the crescent: the trunk really leans to the side, the
    // top arm arcs over the head toward it and the other hand holds the seat beside the hip
    frames: [seat(180, 180, [8, 14], [8, 14], { wide: 90 }), seat(200, 194, [205, 215], [25, 12], { wide: 90, curve: 6, curl: 0.1 })],
  }),
  ch({
    id: 'chairTwist', intensity: 1.5, bilateral: true, focus: ['twists', 'spineMobility'],
    name: n('Chair Twist', 'Torsione sulla sedia', 'Torsión en la silla', 'Torsion sur chaise', 'Drehung auf dem Stuhl', 'Torção na cadeira'),
    cue: c('Sit tall, one hand on the opposite knee and the other holding the backrest behind you. Breathe in to lengthen, breathe out to turn a little further from the belly.', "Siedi alto, una mano sul ginocchio opposto e l'altra che tiene lo schienale dietro di te. Inspira per allungarti, espira per ruotare un poco di più partendo dalla pancia."),
    short: c('Lengthen, then turn.', 'Allungati, poi ruota.'),
    // back hand on the backrest: elbow bent behind, forearm down to the top of the panel
    frames: [seat(180, 180, [-82, 24], [20, 50], { turn: 30, twist: 45 })],
  }),
  // chest over the thighs, arms hanging beside the shins (the hands stop above the floor)
  ch({
    id: 'chairFold', intensity: 1.6, focus: ['lowerBack', 'spineMobility'],
    name: n('Chair Forward Fold', 'Piegamento in avanti sulla sedia', 'Flexión hacia adelante en la silla', 'Flexion avant sur chaise', 'Vorbeuge auf dem Stuhl', 'Flexão à frente na cadeira'),
    cue: c('Spread the feet a little wider than the hips, fold the chest toward the thighs and let the arms and head hang heavy. Come up slowly, one vertebra at a time.', 'Apri i piedi un poco più delle anche, porta il petto verso le cosce e lascia pendere pesanti braccia e testa. Risali piano, una vertebra alla volta.'),
    short: c('Fold and let go.', 'Piegati e lascia andare.'),
    frames: [seat(118, 108, [2, 0], [2, 0], { curve: 14 })],
  }),
  ch({
    id: 'chairNeckTurn', intensity: 1, focus: ['neckUpperBack'],
    name: n('Seated Neck Turns', 'Rotazioni del collo sulla sedia', 'Giros de cuello en la silla', 'Rotations du cou sur chaise', 'Nackendrehungen auf dem Stuhl', 'Rotações do pescoço na cadeira'),
    cue: c('Keep the shoulders still and slowly turn the head to look over one shoulder, then the other. Move only as far as feels easy.', "Tieni ferme le spalle e ruota piano la testa a guardare oltre una spalla, poi l'altra. Vai solo fin dove è comodo."),
    short: c('Look one way, then the other.', "Guarda da un lato, poi dall'altro."),
    frames: [seat(180, 180, THIGHS, THIGHS, { turn: 65 }), seat(180, 180, THIGHS, THIGHS, { turn: -65 })],
  }),
  ch({
    id: 'chairNeckSide', intensity: 1, bilateral: true, focus: ['neckUpperBack', 'shoulders'],
    name: n('Seated Neck Side Stretch', 'Allungamento laterale del collo sulla sedia', 'Estiramiento lateral del cuello en la silla', 'Étirement latéral du cou sur chaise', 'Seitliche Nackendehnung auf dem Stuhl', 'Alongamento lateral do pescoço na cadeira'),
    cue: c('Hands resting on the thighs, let one ear drift toward the shoulder. The other shoulder stays heavy; no pulling, just the weight of the head.', "Mani appoggiate sulle cosce, lascia scendere un orecchio verso la spalla. L'altra spalla resta pesante; non tirare, basta il peso della testa."),
    short: c('Ear toward the shoulder.', "Orecchio verso la spalla."),
    frames: [seat(180, 180, THIGHS, THIGHS, { tilt: 32 })],
  }),
  ch({
    id: 'chairShoulderRolls', intensity: 1.2, focus: ['shoulders', 'neckUpperBack'],
    name: n('Seated Shoulder Circles', 'Cerchi con le spalle sulla sedia', 'Círculos de hombros en la silla', "Cercles d'épaules sur chaise", 'Schulterkreise auf dem Stuhl', 'Círculos de ombros na cadeira'),
    cue: c('Fingertips on the shoulders, trace slow, wide circles with the elbows. After a few rounds change direction.', 'Punte delle dita sulle spalle, disegna cerchi lenti e ampi con i gomiti. Dopo qualche giro cambia direzione.'),
    short: c('Big slow circles.', 'Cerchi grandi e lenti.'),
    frames: [seat(180, 180, [125, -60], [125, -60], { armsOut: 45, foreOut: -30 }), seat(180, 180, [-35, 150], [-35, 150], { armsOut: 45, foreOut: -30 })],
  }),
  ch({
    id: 'chairShrug', intensity: 1, focus: ['shoulders', 'neckUpperBack'],
    name: n('Seated Shoulder Lifts', 'Sollevamento delle spalle sulla sedia', 'Elevación de hombros en la silla', "Haussements d'épaules sur chaise", 'Schulterheben auf dem Stuhl', 'Elevação dos ombros na cadeira'),
    cue: c('Arms long by the sides. Breathing in, draw the shoulders up toward the ears; breathing out, let them drop and melt down the back.', 'Braccia lunghe lungo i fianchi. Inspirando solleva le spalle verso le orecchie; espirando lasciale cadere e scivolare lungo la schiena.'),
    short: c('Lift, then drop.', 'Solleva, poi lascia cadere.'),
    frames: [seat(180, 180, [8, 8], [8, 8], { armsOut: 12 }), seat(180, 176, [12, 12], [12, 12], { armsOut: 12 })],
  }),
  ch({
    id: 'chairEagleArms', intensity: 1.2, focus: ['shoulders', 'neckUpperBack'],
    name: n('Chair Eagle Arms', "Braccia dell'aquila sulla sedia", 'Brazos de águila en la silla', "Bras de l'aigle sur chaise", 'Adlerarme auf dem Stuhl', 'Braços de águia na cadeira'),
    cue: c('Cross the arms at the elbows and bring the palms or the backs of the hands together. Lift the elbows a little and widen the space between the shoulder blades.', "Incrocia le braccia ai gomiti e unisci i palmi o i dorsi delle mani. Solleva un poco i gomiti e allarga lo spazio tra le scapole."),
    short: c('Elbows up, back wide.', 'Gomiti su, schiena larga.'),
    frames: [seat(180, 180, [90, 175], [90, 175], { armsOut: -28, foreOut: -8, curl: 0 }), seat(180, 185, [110, 178], [110, 178], { armsOut: -28, foreOut: -8, curl: 0 })],
  }),
  ch({
    id: 'chairCrossArm', intensity: 1, bilateral: true, focus: ['shoulders'],
    name: n('Seated Cross-Body Shoulder Stretch', 'Allungamento della spalla sulla sedia', 'Estiramiento de hombro cruzado en la silla', "Étirement croisé de l'épaule sur chaise", 'Schulterdehnung quer vor der Brust auf dem Stuhl', 'Alongamento cruzado do ombro na cadeira'),
    cue: c('Bring one arm straight across the chest and hold it close with the other forearm. Keep the shoulder away from the ear.', "Porta un braccio teso davanti al petto e tienilo vicino con l'altro avambraccio. Tieni la spalla lontana dall'orecchio."),
    short: c('Arm across, shoulder down.', 'Braccio incrociato, spalla bassa.'),
    // near arm straight across at shoulder height; the far upper arm low, its forearm folding
    // horizontally across the chest to hook the straight arm above the elbow
    frames: [seat(180, 180, [40, 105], [90, 90], { armsOut: -55, foreOut: -70 })],
  }),
  ch({
    id: 'chairWrists', intensity: 1, focus: ['armStrength'],
    name: n('Seated Wrist Circles', 'Cerchi con i polsi sulla sedia', 'Círculos de muñecas en la silla', 'Cercles des poignets sur chaise', 'Handgelenkkreise auf dem Stuhl', 'Círculos de punhos na cadeira'),
    cue: c('Reach the arms forward at shoulder height and draw slow circles with the wrists, first one way and then the other.', "Porta le braccia in avanti all'altezza delle spalle e disegna cerchi lenti con i polsi, prima in un senso e poi nell'altro."),
    short: c('Slow wrist circles.', 'Cerchi lenti con i polsi.'),
    frames: [seat(180, 175, [88, 88], [88, 88], { wrist: 50, curl: 0.1 }), seat(180, 175, [88, 88], [88, 88], { wrist: -50, curl: 0.3 })],
  }),
  // ankle crossed over the opposite knee (the crossing leg stays the far one on both sides, as in
  // the floor figure four)
  ch({
    id: 'chairFigureFour', intensity: 1.5, bilateral: true, focus: ['hipOpeners', 'glutes'],
    name: n('Chair Figure Four', 'Figura a quattro sulla sedia', 'Figura cuatro en la silla', 'Figure quatre sur chaise', 'Vierer-Dehnung auf dem Stuhl', 'Figura quatro na cadeira'),
    cue: c('Rest one ankle on the opposite knee and flex the top foot. Sit tall and let the lifted knee sink gently toward the floor.', "Appoggia una caviglia sul ginocchio opposto e fletti il piede di sopra. Siedi alto e lascia scendere piano il ginocchio sollevato verso il pavimento."),
    short: c('Ankle on knee, sit tall.', 'Caviglia sul ginocchio, siedi alto.'),
    frames: [seat(180, 180, THIGHS, THIGHS, { far: [110, 90], cross: [48, -96] })],
  }),
  ch({
    id: 'chairPigeonFold', intensity: 1.8, level: 2, bilateral: true, focus: ['hipOpeners', 'glutes', 'lowerBack'],
    name: n('Chair Pigeon Fold', 'Piccione in avanti sulla sedia', 'Paloma inclinada en la silla', 'Pigeon penché sur chaise', 'Tauben-Vorbeuge auf dem Stuhl', 'Pombo inclinado na cadeira'),
    cue: c('From the figure four, keep the back long and hinge forward from the hips over the crossed leg. Stop where you feel the outer hip open and breathe into it.', "Dalla figura a quattro, tieni la schiena lunga e inclinati in avanti dalle anche sopra la gamba incrociata. Fermati dove senti aprirsi l'anca esterna e respira lì."),
    short: c('Long back, hinge forward.', 'Schiena lunga, inclinati in avanti.'),
    frames: [seat(150, 150, [5, 60], [5, 60], { far: [110, 90], cross: [48, -96], curve: 6 })],
  }),
  ch({
    id: 'chairMarch', intensity: 1.8, focus: ['hipFlexors', 'legStrength'],
    name: n('Seated March', 'Marcia da seduti', 'Marcha sentada', 'Marche assise', 'Marschieren im Sitzen', 'Marcha sentada'),
    cue: c('Hold the sides of the seat and lift one knee, then the other, as if marching in place. Keep the back tall and the belly gently engaged.', "Tieni i lati della sedia e solleva un ginocchio, poi l'altro, come in una marcia sul posto. Schiena alta e pancia leggermente attiva."),
    short: c('Knees up, one at a time.', 'Ginocchia su, una alla volta.'),
    // a seated step between the strokes: one foot is always on the floor, never both legs lifted
    frames: [
      seat(180, 180, SEAT_EDGE, SEAT_EDGE, { far: [125, 15] }), seat(180, 180, SEAT_EDGE, SEAT_EDGE),
      seat(180, 180, SEAT_EDGE, SEAT_EDGE, { near: [125, 15] }), seat(180, 180, SEAT_EDGE, SEAT_EDGE),
    ],
  }),
  ch({
    id: 'chairLegExtend', intensity: 1.6, bilateral: true, focus: ['quads', 'hamstrings'],
    name: n('Seated Leg Extension', 'Estensione della gamba da seduti', 'Extensión de pierna sentada', 'Extension de jambe assise', 'Beinstrecken im Sitzen', 'Extensão de perna sentada'),
    cue: c('Hold the seat and slowly straighten one leg forward, the toes drawing back toward you; then lower the foot back to the floor.', 'Tieni la sedia e distendi piano una gamba in avanti, le dita del piede che tornano verso di te; poi riporta il piede a terra.'),
    short: c('Straighten, then lower.', 'Distendi, poi abbassa.'),
    frames: [seat(180, 180, SEAT_EDGE, SEAT_EDGE), seat(180, 180, SEAT_EDGE, SEAT_EDGE, { near: [95, 95] })],
  }),
  // the chin swings low from one shoulder to the other through the front, never back
  ch({
    id: 'chairNeckRoll', intensity: 1, focus: ['neckUpperBack'],
    name: n('Seated Neck Half Circles', 'Mezzi cerchi del collo sulla sedia', 'Medios círculos de cuello en la silla', 'Demi-cercles du cou sur chaise', 'Halbe Nackenkreise auf dem Stuhl', 'Meios círculos de pescoço na cadeira'),
    cue: c('Hands resting on the thighs, let the chin draw a slow smile: from one shoulder, down past the chest, up to the other. The head never rolls back.', "Mani appoggiate sulle cosce, lascia che il mento disegni un sorriso lento: da una spalla, giù davanti al petto, su fino all'altra. La testa non va mai indietro."),
    short: c('Chin draws a slow smile.', 'Il mento disegna un sorriso lento.'),
    frames: [
      seat(180, 165, THIGHS, THIGHS, { tilt: 30 }), seat(180, 128, THIGHS, THIGHS),
      seat(180, 165, THIGHS, THIGHS, { tilt: -30 }), seat(180, 128, THIGHS, THIGHS),
    ],
  }),
  // fingers laced on the back of the head (the forearms fold in, hands meeting behind it), elbows
  // forward beside the face, chin down
  ch({
    id: 'chairNeckRelease', intensity: 1.1, focus: ['neckUpperBack', 'shoulders'],
    name: n('Seated Neck Release', 'Rilascio del collo sulla sedia', 'Relajación del cuello en la silla', 'Relâchement du cou sur chaise', 'Nackenlösung auf dem Stuhl', 'Relaxamento do pescoço na cadeira'),
    cue: c('Lace the fingers lightly behind the head and let the chin sink toward the chest, elbows soft and drawing forward. Let the hands simply rest there; no pulling.', 'Intreccia piano le dita dietro la testa e lascia scendere il mento verso il petto, gomiti morbidi rivolti in avanti. Le mani appoggiano soltanto, senza tirare.'),
    short: c('Hands rest, chin sinks.', 'Mani appoggiate, mento giù.'),
    frames: [seat(174, 128, [110, -130], [110, -130], { curve: 8, armsOut: -10, foreOut: -25, curl: 0.5 })],
  }),
  // arms out to the sides in a T: fists, then fingers spread long
  ch({
    id: 'chairHandPulse', intensity: 1.1, focus: ['armStrength', 'shoulders'],
    name: n('Seated Hand Pulses', 'Pugni e mani aperte sulla sedia', 'Puños y manos abiertas en la silla', 'Poings et mains ouvertes sur chaise', 'Fäuste und offene Hände auf dem Stuhl', 'Punhos e mãos abertas na cadeira'),
    cue: c('Open the arms out to the sides at shoulder height. Squeeze the hands into soft fists, then spread the fingers as wide and long as you can. Keep a steady rhythm.', "Apri le braccia ai lati all'altezza delle spalle. Chiudi le mani a pugno morbido, poi allarga le dita più lunghe e larghe che puoi. Mantieni un ritmo costante."),
    short: c('Squeeze, then spread.', 'Stringi, poi apri.'),
    frames: [
      seat(180, 180, [90, 90], [90, 90], { armsOut: 90, curl: 1 }),
      seat(180, 180, [90, 90], [90, 90], { armsOut: 90, curl: 0, wrist: 20 }),
    ],
  }),
  // elbow up beside the ear, the forearm folding in so the hand lands on the upper back between the
  // shoulder blades (well above the backrest); the elbow bend stays inside the 150° the body allows
  ch({
    id: 'chairTriceps', intensity: 1.2, bilateral: true, focus: ['shoulders', 'flexibility'],
    name: n('Seated Overhead Triceps Stretch', 'Allungamento del tricipite sulla sedia', 'Estiramiento de tríceps en la silla', 'Étirement du triceps sur chaise', 'Trizepsdehnung auf dem Stuhl', 'Alongamento do tríceps na cadeira'),
    cue: c("Raise one arm, bend the elbow and let the hand slide down between the shoulder blades, the other hand resting on the thigh. Elbow points up, ribs stay soft.", "Solleva un braccio, piega il gomito e lascia scivolare la mano tra le scapole, l'altra mano appoggiata sulla coscia. Il gomito punta in alto, le costole restano morbide."),
    short: c('Elbow up, hand down the back.', 'Gomito su, mano lungo la schiena.'),
    frames: [seat(180, 176, [190, -26], THIGHS, { armsOut: -10, foreOut: -25, curl: 0.3 })],
  }),
  // elbows at shoulder height, forearms up: open wide on the in-breath, together in front of the face on the out-breath
  ch({
    id: 'chairCactusFlow', intensity: 1.3, focus: ['shoulders', 'chestOpening', 'neckUpperBack'],
    name: n('Chair Cactus Arms', 'Braccia a cactus sulla sedia', 'Brazos en cactus en la silla', 'Bras en cactus sur chaise', 'Kaktusarme auf dem Stuhl', 'Braços de cacto na cadeira'),
    cue: c("Elbows at shoulder height, forearms pointing up. Breathe in and open the arms wide, chest lifting; breathe out and bring elbows and forearms together in front of the face.", "Gomiti all'altezza delle spalle, avambracci verso l'alto. Inspira e apri le braccia, il petto si solleva; espira e unisci gomiti e avambracci davanti al viso."),
    short: c('Open wide, then close.', 'Apri bene, poi chiudi.'),
    frames: [
      seat(180, 188, [90, 180], [90, 180], { armsOut: 90, foreOut: 0, curve: -8, curl: 0.1 }),
      seat(176, 165, [90, 180], [90, 180], { armsOut: -30, foreOut: 0, curve: 8, curl: 0.1 }),
    ],
  }),
  // one knee drawn in, the hand on that side around the shin below it (the arm angles are the same on
  // both sides, so the other hand cannot cross over: it rests on the other thigh); the other foot stays down
  ch({
    id: 'chairKneeHug', intensity: 1.3, bilateral: true, focus: ['lowerBack', 'glutes'],
    name: n('Chair Knee Hug', 'Ginocchio al petto sulla sedia', 'Rodilla al pecho en la silla', 'Genou contre la poitrine sur chaise', 'Knie zur Brust auf dem Stuhl', 'Joelho ao peito na cadeira'),
    cue: c('Lift one knee and hold the shin just below it with the hand on the same side; rest the free hand on the other thigh. Draw the knee gently toward the chest while the grounded foot stays planted and the back stays long.', "Solleva un ginocchio e tieni la tibia appena sotto con la mano dello stesso lato; appoggia l'altra mano sull'altra coscia. Porta piano il ginocchio verso il petto mentre il piede a terra resta fermo e la schiena lunga."),
    short: c('Hug the knee in.', 'Abbraccia il ginocchio.'),
    frames: [seat(172, 165, [0, 70], [15, 60], { far: [140, 10], curve: 8, armsOut: -10, foreOut: -20, curl: 0.6 })],
  }),
  // pelvis stays on the seat: the heels lift the knees a little
  ch({
    id: 'chairHeelRaise', intensity: 1.3, focus: ['legStrength'],
    name: n('Seated Heel Raises', 'Sollevamento dei talloni da seduti', 'Elevación de talones en la silla', 'Montées de talons sur chaise', 'Fersenheben im Sitzen', 'Elevação dos calcanhares na cadeira'),
    cue: c('Sit tall with the hands on the thighs. Press through the balls of the feet to lift both heels high, pause, then lower them slowly back to the floor.', 'Siedi alto con le mani sulle cosce. Spingi sugli avampiedi per sollevare bene i talloni, fermati un attimo, poi riabbassali piano a terra.'),
    short: c('Heels up, heels down.', 'Talloni su, talloni giù.'),
    frames: [seat(180, 180, THIGHS, THIGHS), seat(180, 180, THIGHS, THIGHS, { far: [95, 3], near: [95, 3], rise: 0.7 })],
  }),
  // one leg held out in front the whole time: only the ankle moves
  ch({
    id: 'chairAnkleFlex', intensity: 1.4, bilateral: true, focus: ['quads', 'hamstrings'],
    name: n('Seated Point and Flex', 'Punta e fletti da seduti', 'Punta y flexión en la silla', 'Pointe et flexion sur chaise', 'Strecken und Anziehen im Sitzen', 'Ponta e flexão na cadeira'),
    cue: c('Hold the seat and stretch one leg out in front of you. Point the toes away, then draw them back toward the shin. Only the ankle moves; the leg stays lifted.', 'Tieni la sedia e distendi una gamba davanti a te. Allunga le punte lontano, poi riportale verso la tibia. Si muove solo la caviglia, la gamba resta sollevata.'),
    short: c('Point, then flex.', 'Punta, poi fletti.'),
    frames: [
      seat(180, 180, SEAT_EDGE, SEAT_EDGE, { far: [95, 95], ankle: -60 }),
      seat(180, 180, SEAT_EDGE, SEAT_EDGE, { far: [95, 95], ankle: 20 }),
    ],
  }),
  // knees wide over the feet, cactus arms
  ch({
    id: 'chairGoddess', intensity: 1.5, focus: ['hipOpeners', 'chestOpening', 'shoulders'],
    name: n('Wide-Knee Seat with Cactus Arms', 'Seduta a gambe larghe con braccia a cactus', 'Sentado con rodillas abiertas y brazos en cactus', 'Assise genoux écartés, bras en cactus', 'Breiter Sitz mit Kaktusarmen', 'Sentado com joelhos afastados e braços de cacto'),
    cue: c("Open the knees wide with the feet under them. Lift the elbows to shoulder height, forearms pointing up, and broaden the chest as the knees keep opening.", "Apri bene le ginocchia con i piedi sotto di esse. Solleva i gomiti all'altezza delle spalle, avambracci verso l'alto, e allarga il petto mentre le ginocchia continuano ad aprirsi."),
    short: c('Knees wide, chest open.', 'Ginocchia larghe, petto aperto.'),
    frames: [seat(180, 184, [90, 180], [90, 180], { wide: 35, armsOut: 90, foreOut: 0, curl: 0.1 })],
  }),
  // on the front half of the seat: hands clasped behind the lower back, in front of the backrest
  ch({
    id: 'chairChestClasp', intensity: 1.5, focus: ['chestOpening', 'shoulders'],
    name: n('Seated Chest Opener with Clasped Hands', 'Apertura del petto a mani intrecciate sulla sedia', 'Apertura de pecho con manos entrelazadas en la silla', 'Ouverture de la poitrine mains jointes sur chaise', 'Brustöffnung mit verschränkten Händen auf dem Stuhl', 'Abertura do peito com mãos entrelaçadas na cadeira'),
    cue: c('Sit toward the front edge of the seat and lace the fingers behind the lower back. Reach the hands down and back, draw the shoulder blades together and lift the breastbone.', 'Siediti verso il bordo della sedia e intreccia le dita dietro la parte bassa della schiena. Allunga le mani in basso e indietro, avvicina le scapole e solleva lo sterno.'),
    short: c('Hands back, chest up.', 'Mani dietro, petto su.'),
    frames: [seat(182, 192, [-18, -18], [-18, -18], { armsOut: -8, foreOut: -38, curve: -8, curl: 0.6 })],
  }),
  // palms on the lower back, elbows drawing in (not further back than the backrest allows)
  ch({
    id: 'chairBackbend', intensity: 1.5, focus: ['backbends', 'chestOpening'],
    name: n('Seated Gentle Backbend', "Piegamento all'indietro dolce sulla sedia", 'Extensión suave hacia atrás en la silla', "Extension douce vers l'arrière sur chaise", 'Sanfte Rückbeuge auf dem Stuhl', 'Extensão suave para trás na cadeira'),
    cue: c('Place the palms on the lower back, fingers pointing down. Draw the elbows toward each other and lift the chest up and forward, leaning back only a little.', 'Appoggia i palmi sulla parte bassa della schiena, dita verso il basso. Avvicina i gomiti tra loro e solleva il petto in alto e in avanti, inclinandoti indietro solo un poco.'),
    short: c('Elbows in, chest lifts.', 'Gomiti vicini, petto su.'),
    frames: [seat(186, 205, [-25, 15], [-25, 15], { curve: -16, armsOut: 10, foreOut: -30, curl: 0.2 })],
  }),
  // drawn facing the camera (see facing.ts): the trunk arcs to one side, palms together overhead;
  // `wide` 90 brings the thighs forward, as for the seated side bends on the mat
  ch({
    id: 'chairCrescent', intensity: 1.5, bilateral: true, focus: ['flexibility', 'spineMobility', 'shoulders'],
    name: n('Seated Crescent Side Bend', 'Mezzaluna laterale sulla sedia', 'Media luna lateral en la silla', 'Croissant de lune latéral sur chaise', 'Seitliche Mondsichel auf dem Stuhl', 'Meia-lua lateral na cadeira'),
    cue: c('Press both sit bones into the seat, bring the palms together overhead and curve the whole body to one side like a crescent moon. Keep breathing into the long side.', 'Radica entrambi gli ischi sulla sedia, unisci i palmi sopra la testa e incurva tutto il corpo da un lato come una falce di luna. Continua a respirare nel fianco lungo.'),
    short: c('Palms together, curve over.', 'Palmi uniti, incurvati di lato.'),
    frames: [seat(201, 194, [181, 181], [212, 212], { curve: 8, wide: 90, curl: 0.1 })],
  }),
  // one knee turned out and its shin swung back in (open / openShin), the sole against the inner calf
  // of the other leg, foot off the floor, arms up; unlike a crossed leg it changes legs with the side
  ch({
    id: 'chairTree', intensity: 1.5, bilateral: true, focus: ['hipOpeners', 'balance'],
    name: n('Seated Tree', 'Albero da seduti', 'Árbol sentado', 'Arbre assis', 'Sitzender Baum', 'Árvore sentada'),
    cue: c("Let one knee open out to the side and rest that sole against the inner calf of the other leg. Reach both arms up like branches and stay steady.", "Lascia aprire un ginocchio verso l'esterno e appoggia la pianta del piede all'interno del polpaccio dell'altra gamba. Porta le braccia in alto come rami e resta stabile."),
    short: c('Sole to calf, arms up.', 'Pianta sul polpaccio, braccia su.'),
    frames: [seat(182, 186, [176, 176], [180, 180], { far: [110, 0], open: 25, openShin: -36, curl: 0.1 })],
  }),
  // one knee turned out over its foot (`open`, mirrored on the other side with the gaze), arms in a T
  ch({
    id: 'chairWarrior2', intensity: 1.6, bilateral: true, focus: ['shoulders', 'hipOpeners', 'armStrength'],
    name: n('Seated Warrior Two Arms', 'Braccia del guerriero due sulla sedia', 'Brazos del guerrero II en la silla', 'Bras du guerrier II sur chaise', 'Krieger-II-Arme auf dem Stuhl', 'Braços do guerreiro II na cadeira'),
    cue: c('Turn one knee out to the side with the foot beneath it. Stretch the arms out at shoulder height, palms down, and look out over the hand on that side.', "Ruota un ginocchio verso l'esterno con il piede sotto. Distendi le braccia all'altezza delle spalle, palmi verso il basso, e guarda oltre la mano da quel lato."),
    short: c('Arms wide, gaze over the hand.', 'Braccia larghe, sguardo oltre la mano.'),
    frames: [seat(180, 180, [90, 90], [90, 90], { armsOut: 90, open: 40, turn: 55, curl: 0.1 })],
  }),
  // three sips in (forward, out to the sides, up), one long breath out folding halfway, arms swinging
  // down beside the legs, in front of the seat
  ch({
    id: 'chairBreathOfJoy', intensity: 1.6, focus: ['shoulders', 'chestOpening', 'spineMobility'],
    name: n('Joyful Breath Arms', 'Respiro della gioia sulla sedia', 'Respiración alegre en la silla', 'Souffle joyeux sur chaise', 'Freudenatem auf dem Stuhl', 'Respiração da alegria na cadeira'),
    cue: c('Sip the breath in three parts: arms forward, arms out to the sides, arms overhead. Then breathe out fully as you fold and let the arms swing down beside the legs.', 'Inspira in tre tempi: braccia avanti, braccia ai lati, braccia in alto. Poi espira tutto mentre ti pieghi e lasci oscillare le braccia accanto alle gambe.'),
    short: c('Three sips in, one long out.', "Tre sorsi d'aria, una lunga espirazione."),
    frames: [
      seat(180, 180, [90, 90], [90, 90], { curl: 0.1 }),
      seat(180, 182, [90, 90], [90, 90], { armsOut: 90, curl: 0.1 }),
      seat(182, 190, [176, 176], [180, 180], { curl: 0.1 }),
      seat(135, 120, [-5, -5], [-5, -5], { curve: 12 }),
    ],
  }),
  // one heel forward on the floor, flat-back hinge. The pelvis stays where it sits on the chair, so a
  // straight leg would drive the thigh through the seat edge: the knee stays soft (thigh 14° down,
  // resting on the edge, shin 42), and the cue says so
  ch({
    id: 'chairHamstring', intensity: 1.6, bilateral: true, focus: ['hamstrings', 'flexibility'],
    name: n('Seated Hamstring Stretch', 'Allungamento dei femorali sulla sedia', 'Estiramiento de isquiotibiales en la silla', 'Étirement des ischio-jambiers sur chaise', 'Dehnung der hinteren Oberschenkel auf dem Stuhl', 'Alongamento dos posteriores na cadeira'),
    cue: c('Sit near the front edge and slide one leg forward, heel on the floor and knee soft. With a flat back, hinge from the hips until you feel the back of the leg lengthen.', 'Siediti vicino al bordo e fai scivolare una gamba in avanti, tallone a terra e ginocchio morbido. Con la schiena piatta, inclinati dalle anche finché senti allungarsi il retro della gamba.'),
    short: c('Heel down, hinge forward.', 'Tallone a terra, inclinati in avanti.'),
    frames: [seat(145, 140, [-24, 32], [-36, 48], { far: [76, 42], curve: -4 })],
  }),
  // knees wide, hands on the inner knees (elbows bent and out, forearms angled in), chest turning so
  // one shoulder dips toward the other knee
  ch({
    id: 'chairShoulderDip', intensity: 1.6, bilateral: true, focus: ['twists', 'hipOpeners', 'shoulders'],
    name: n('Chair Shoulder Dip', 'Spalla al ginocchio sulla sedia', 'Hombro a la rodilla en la silla', 'Épaule vers le genou sur chaise', 'Schulter zum Knie auf dem Stuhl', 'Ombro ao joelho na cadeira'),
    cue: c('Knees wide, hands resting on the inner knees. Hinge forward with a long back, then turn the chest and let one shoulder dip toward the opposite knee.', "Ginocchia larghe, mani appoggiate all'interno delle ginocchia. Inclinati in avanti con la schiena lunga, poi ruota il petto e lascia scendere una spalla verso il ginocchio opposto."),
    short: c('Shoulder dips toward the knee.', 'La spalla scende verso il ginocchio.'),
    frames: [seat(155, 145, [0, 50], [0, 50], { wide: 35, armsOut: 45, foreOut: -30, twist: 20, turn: 20, curve: -4 })],
  }),
  // a seated salutation: arms up, fold, half lift with the hands on the shins, fold
  ch({
    id: 'chairSunFlow', intensity: 1.7, focus: ['spineMobility', 'hamstrings', 'shoulders'],
    name: n('Chair Sun Flow', 'Flusso del sole sulla sedia', 'Flujo del sol en la silla', 'Flux du soleil sur chaise', 'Sonnenfluss auf dem Stuhl', 'Fluxo do sol na cadeira'),
    cue: c('Breathe in and reach the arms overhead; breathe out and fold over the legs. Breathe in to a half lift with a flat back, hands on the shins; breathe out and fold again.', 'Inspira e porta le braccia in alto; espira e piegati sulle gambe. Inspira e sali a metà con la schiena piatta, mani sulle tibie; espira e piegati di nuovo.'),
    short: c('Reach up, fold, lift halfway.', 'Su, piegati, sali a metà.'),
    frames: [
      seat(182, 190, [176, 176], [180, 180], { curl: 0.1 }), seat(118, 108, [2, 0], [2, 0], { curve: 14 }),
      seat(148, 140, [15, 16], [15, 16], { curve: -6 }), seat(118, 108, [2, 0], [2, 0], { curve: 14 }),
    ],
  }),
  // leaning back a little with the arms forward, one knee at a time (core: kept out of the cool-down)
  ch({
    id: 'chairHalfBoat', intensity: 2, level: 2, focus: ['core', 'hipFlexors'],
    name: n('Chair Half Boat Knee Lifts', 'Mezza barca con ginocchia sulla sedia', 'Media barca con rodillas en la silla', 'Demi-bateau genoux levés sur chaise', 'Halbes Boot mit Knieheben auf dem Stuhl', 'Meio barco com joelhos na cadeira'),
    cue: c('Hold the arms forward and lean back a little with a long spine, belly drawn in. Lift one knee, set the foot down, then lift the other.', "Braccia in avanti, inclinati un poco indietro con la schiena lunga e la pancia attiva. Solleva un ginocchio, riappoggia il piede, poi solleva l'altro."),
    short: c('Lean back, knee by knee.', 'Inclinati indietro, un ginocchio alla volta.'),
    frames: [
      seat(190, 182, [90, 90], [90, 90], { curve: 6, curl: 0.2 }), seat(190, 182, [90, 90], [90, 90], { far: [130, 25], curve: 6, curl: 0.2 }),
      seat(190, 182, [90, 90], [90, 90], { curve: 6, curl: 0.2 }), seat(190, 182, [90, 90], [90, 90], { near: [130, 25], curve: 6, curl: 0.2 }),
    ],
  }),
];
