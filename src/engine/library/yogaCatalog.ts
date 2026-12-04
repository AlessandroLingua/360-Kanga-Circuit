/**
 * Extended Yoga catalog: every name in YOGA_CATALOG_NAMES becomes a pose.
 * Each name (Italian) is matched by keywords to a base pose that supplies the
 * figure, position, focus and styles; the voice cue is our own, per family.
 */
import type { FocusArea, L10n, Move, Position, YogaStyle } from '../types';
import { YOGA_CATALOG_NAMES } from './yogaCatalogNames';
import { itName, YOGA_NAME_TR } from '../../i18n/catalog';

const STANDING: YogaStyle[] = ['vinyasa', 'hatha', 'gentle', 'ashtanga'];
const FLOOR: YogaStyle[] = ['hatha', 'gentle', 'vinyasa', 'yin', 'restorative'];
const MOBILITY: YogaStyle[] = ['gentle', 'hatha', 'vinyasa', 'restorative'];
const FLOW: YogaStyle[] = ['vinyasa', 'hatha', 'ashtanga', 'sunSalutation'];

type Family = { frames?: number[][]; facing?: 90; from: string[]; position: Position; focus: FocusArea[]; intensity: number; level: 1 | 2 | 3; styles: YogaStyle[]; cue: L10n; sided?: boolean };
const c = (en: string, it: string): L10n => ({ en, it });

/** Catalog poses shown facing the camera (their legs work out to the sides). */
export const YOGA_CATALOG_FACING = new Set<string>();

/**
 * Sitting cross-legged (side drawing: knees opened out, shins crossed) with the given trunk, head
 * and arms. Extras: arms opened out (+) or crossed in front (−), head turn (+ left) and head tilt.
 * Arm angles: 0 = hanging down, 90 = forward, 180 = overhead; the near arm is the right one.
 */
const sit = (torso: number, head: number, farArm: [number, number], nearArm: [number, number], o: { armsOut?: number; foreOut?: number; turn?: number; tilt?: number; twist?: number; wrist?: number; curl?: number } = {}) => [
  torso, head, farArm[0], farArm[1], nearArm[0], nearArm[1], 95, -90, 95, -90, 0, 0, 0, 55, -75, 0, o.armsOut ?? 0, o.turn ?? 0, o.tilt ?? 0, 0, 0, o.foreOut ?? o.armsOut ?? 0,
  o.twist ?? 0, o.wrist ?? 0, o.curl ?? 0.22,
];
const KNEE: [number, number] = [42, 85]; // hand resting on the knee
const S = { position: 'seated' as const, level: 1 as const, styles: MOBILITY };

const F: Record<string, Family> = {
  // --- seated mobility, each with its own movement (references: Yoga International / Yoga Journal
  // neck release, ACE overhead triceps stretch, Art of Living eagle arms, Hinge Health figure four)
  neckTurn: { ...S, frames: [sit(180, 180, KNEE, KNEE, { turn: 65 }), sit(180, 180, KNEE, KNEE, { turn: -65 })], from: [], focus: ['neckUpperBack'], intensity: 1, cue: c('Sit tall, turn the head slowly to look over one shoulder, then the other.', "Siedi alto, ruota lentamente la testa a guardare oltre una spalla, poi l'altra.") },
  neckNod: { ...S, frames: [sit(180, 148, KNEE, KNEE), sit(180, 208, KNEE, KNEE)], from: [], focus: ['neckUpperBack'], intensity: 1, cue: c('Lower the chin toward the chest, then lift it gently to look up; move with the breath.', 'Abbassa il mento verso il petto, poi sollevalo piano guardando in alto; muoviti con il respiro.') },
  neckBack: { ...S, frames: [sit(178, 140, [150, -120], [150, -120], { armsOut: 70, foreOut: -60 })], from: [], focus: ['neckUpperBack'], intensity: 1, cue: c('Interlace the hands behind the head and let their weight draw the chin toward the chest.', 'Intreccia le mani dietro la testa e lascia che il loro peso porti il mento verso il petto.') },
  // right hand over the head resting above the left ear, ear drawn toward the shoulder
  neckSide: { ...S, frames: [sit(180, 180, KNEE, [172, -95], { tilt: 32 })], from: [], focus: ['neckUpperBack', 'shoulders'], intensity: 1, sided: true, cue: c("Rest one hand over the head and let the ear sink toward the shoulder; let the hand's weight do the work.", "Appoggia una mano sopra la testa e lascia scendere l'orecchio verso la spalla; lascia lavorare il peso della mano.") },
  neckCheek: { ...S, frames: [sit(180, 180, KNEE, [110, 240], { tilt: 25, turn: 15, foreOut: -20 })], from: [], focus: ['neckUpperBack'], intensity: 1, sided: true, cue: c('Rest the cheek on the hand and let the head tilt gently to the side.', 'Appoggia la guancia sulla mano e lascia inclinare dolcemente la testa di lato.') },
  neckHips: { ...S, frames: [sit(180, 180, [-40, 50], [-40, 50], { armsOut: 45, foreOut: -50, tilt: 30 }), sit(180, 180, [-40, 50], [-40, 50], { armsOut: 45, foreOut: -50, tilt: -30 })], from: [], focus: ['neckUpperBack'], intensity: 1, cue: c('Hands on the hips, shoulders down; tilt the ear toward one shoulder, then the other.', "Mani sui fianchi, spalle basse; inclina l'orecchio verso una spalla, poi verso l'altra.") },
  neckTurnTilt: { ...S, frames: [sit(180, 175, KNEE, KNEE, { turn: 45, tilt: 20 }), sit(180, 175, KNEE, KNEE, { turn: -45, tilt: -20 })], from: [], focus: ['neckUpperBack'], intensity: 1, cue: c('Tilt the ear toward the shoulder, then roll the chin down and across to the other side.', "Inclina l'orecchio verso la spalla, poi porta il mento in basso e dall'altra parte.") },
  // hands on the shoulders, elbows drawing circles
  shoulderRoll: { ...S, frames: [sit(180, 180, [125, -60], [125, -60], { armsOut: 45, foreOut: -30 }), sit(180, 180, [-35, 150], [-35, 150], { armsOut: 45, foreOut: -30 })], from: [], focus: ['shoulders', 'neckUpperBack'], intensity: 1.2, cue: c('Fingertips on the shoulders, draw big slow circles with the elbows.', 'Punte delle dita sulle spalle, disegna grandi cerchi lenti con i gomiti.') },
  shrug: { ...S, frames: [sit(180, 180, [8, 8], [8, 8], { armsOut: 12 }), sit(180, 176, [12, 12], [12, 12], { armsOut: 12 })], from: [], focus: ['shoulders', 'neckUpperBack'], intensity: 1, cue: c('Arms long by the sides; lift the shoulders to the ears on the inhale and drop them on the exhale.', 'Braccia lunghe lungo i fianchi; solleva le spalle alle orecchie inspirando e lasciale cadere espirando.') },
  // right arm overhead, elbow bent, hand down between the shoulder blades; left hand on the elbow
  tricep: { ...S, frames: [sit(180, 175, [165, -110], [176, -10])], from: [], focus: ['shoulders', 'armStrength'], intensity: 1, sided: true, cue: c("One arm up, bend the elbow and drop the hand between the shoulder blades; the other hand rests on the elbow.", "Un braccio in alto, piega il gomito e porta la mano tra le scapole; l'altra mano si appoggia sul gomito.") },
  // arm straight across the chest, the other forearm hugging it in
  crossArm: { ...S, frames: [sit(180, 180, [70, 115], [90, 90], { armsOut: -55 })], from: [], focus: ['shoulders'], intensity: 1, sided: true, cue: c('Bring one straight arm across the chest and hug it in with the other forearm.', "Porta un braccio teso davanti al petto e tienilo vicino con l'altro avambraccio.") },
  eagleArms: { ...S, frames: [sit(180, 180, [90, 175], [90, 175], { armsOut: -28, curl: 0 }), sit(180, 185, [110, 178], [110, 178], { armsOut: -28, curl: 0 })], from: [], focus: ['shoulders', 'neckUpperBack'], intensity: 1.2, cue: c('Cross the arms at the elbows, forearms up and palms together; lift the elbows to shoulder height.', "Incrocia le braccia ai gomiti, avambracci in alto e palmi uniti; solleva i gomiti all'altezza delle spalle.") },
  handsBehind: { ...S, frames: [sit(182, 192, [-38, -38], [-38, -38], { armsOut: -8 })], from: [], focus: ['chestOpening', 'shoulders'], intensity: 1.2, cue: c('Interlace the hands behind the back, draw the shoulders back and lift the chest.', 'Intreccia le mani dietro la schiena, porta indietro le spalle e solleva il petto.') },
  palmsUp: { ...S, frames: [sit(180, 185, [178, 178], [178, 178], { armsOut: -5, wrist: 70, curl: 0.1 })], from: [], focus: ['shoulders', 'flexibility'], intensity: 1, cue: c('Interlace the fingers, turn the palms up and press them toward the sky, lengthening the sides.', 'Intreccia le dita, gira i palmi in alto e spingili verso il cielo allungando i fianchi.') },
  // one arm forward at shoulder height, the other hand drawing the fingers back
  wrist: { ...S, frames: [sit(180, 175, [80, 95], [90, 90], { armsOut: -12, wrist: 65, curl: 0 })], from: [], focus: ['armStrength'], intensity: 1, sided: true, cue: c('Arm forward, palm facing out; with the other hand gently draw the fingers back.', "Braccio in avanti, palmo verso l'esterno; con l'altra mano porta piano indietro le dita.") },
  wristCircles: { ...S, frames: [sit(180, 175, [88, 88], [88, 88], { wrist: 50, curl: 0.1 }), sit(180, 175, [88, 88], [88, 88], { wrist: -50, curl: 0.3 })], from: [], focus: ['armStrength'], intensity: 1, cue: c('Arms forward, make slow circles with the wrists in both directions.', 'Braccia in avanti, fai cerchi lenti con i polsi in entrambe le direzioni.') },
  // arms forward: hands squeeze into fists, then open the fingers wide
  handsOpenClose: { ...S, frames: [sit(180, 175, [88, 88], [88, 88], { curl: 1 }), sit(180, 175, [88, 88], [88, 88], { curl: 0, wrist: 20 })], from: [], focus: ['armStrength'], intensity: 1, cue: c('Arms forward, squeeze the hands into fists, then open and stretch the fingers wide.', 'Braccia in avanti, stringi le mani a pugno, poi aprile allungando bene le dita.') },
  halfAngel: { ...S, frames: [sit(180, 180, KNEE, [20, 20]), sit(180, 188, KNEE, [172, 175])], from: [], focus: ['shoulders', 'chestOpening'], intensity: 1, sided: true, cue: c('Sweep one arm out and up overhead, following the hand with the eyes, then lower it.', 'Porta un braccio in fuori e sopra la testa, seguendo la mano con lo sguardo, poi abbassalo.') },
  trunkTurn: { ...S, frames: [sit(180, 180, [-25, -5], [75, 60], { turn: 30, twist: 45 })], from: [], focus: ['twists', 'spineMobility'], intensity: 1, sided: true, cue: c('One hand behind you, the other on the opposite knee; grow tall and turn from the belly, the head follows last.', "Una mano dietro, l'altra sul ginocchio opposto; allungati e ruota dalla pancia, la testa segue per ultima.") },
  // sitting, hands on the floor behind the hips, one foot down, the other ankle crossed over that knee
  figureFourSeated: { position: 'seated', level: 1, styles: FLOOR, frames: [[196, 186, -28, -10, -28, -10, 112, 90, 140, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 48, -96]], from: [], focus: ['hipOpeners', 'glutes'], intensity: 1.5, sided: true, cue: c('Hands behind the hips, one foot down, the other ankle over that knee; lift the chest and keep the top foot flexed.', "Mani dietro le anche, un piede a terra, l'altra caviglia sopra quel ginocchio; solleva il petto e tieni il piede di sopra a martello.") },
  // lying on the back, one foot on the floor, the other ankle crossed over that knee
  figureFourSupine: { position: 'supine', level: 1, styles: FLOOR, frames: [[-90, -92, 90, 90, 90, 90, 165, 90, 135, 45, 0, 0, 0, 0, 0, 0, 0, 0, 0, 52, -98]], from: [], focus: ['hipOpeners', 'glutes'], intensity: 1.5, sided: true, cue: c('On your back, ankle over the opposite knee, the foot flexed; let the knee open away from you.', 'Sulla schiena, caviglia sopra il ginocchio opposto, piede a martello; lascia aprire il ginocchio.') },
  // kneeling upright: hips over the knees
  tallKneel: { position: 'kneeling', level: 1, styles: MOBILITY, frames: [[180, 180, 4, 0, 4, 0, 0, -90, 0, -90]], from: [], focus: ['quads', 'core'], intensity: 1, cue: c('Kneel with the hips over the knees, tailbone down and the crown lifting.', 'In ginocchio con le anche sopra le ginocchia, coccige verso il basso e la testa che sale.') },
  // crescent lunge with the chest turned over the front thigh, arms opened wide front and back
  revolvedLunge: { frames: [[178, 180, 90, 90, 90, 90, -58, -58, 85, 0, 0, 0, 0, 0, 0, 0, 85, 70, 0, 0, 0, 85, 70, 0, 0]], from: ['highLunge'], position: 'standing', focus: ['twists', 'legStrength', 'balance'], intensity: 3, level: 2, styles: STANDING, sided: true, cue: c('From a high lunge, open the arms wide and turn the chest towards the front leg, hips square.', "Dall'affondo alto, apri le braccia e ruota il petto verso la gamba davanti, anche dritte.") },
  highLunge: { from: ['highLunge'], position: 'standing', focus: ['legStrength', 'hipFlexors', 'balance'], intensity: 3, level: 1, styles: STANDING, sided: true, cue: c('Back heel lifted, front knee over the ankle, hips square and the torso long.', 'Tallone dietro sollevato, ginocchio davanti sopra la caviglia, anche allineate e busto lungo.') },
  lowLunge: { from: ['lowLunge'], position: 'kneeling', focus: ['hipFlexors', 'quads'], intensity: 2, level: 1, styles: FLOOR, sided: true, cue: c('Back knee down, sink the hips forward and lift the chest to open the front of the hip.', 'Ginocchio dietro a terra, porta le anche in avanti e solleva il petto per aprire l\'anca.') },
  // skandasana: sink deep into one bent knee, the other leg long out to the side (facing the camera)
  sideLunge: { frames: [[168, 172, 18, 30, 18, 30, 72, -12, -62, -62]], facing: 90, from: ['goddess'], position: 'standing', focus: ['hipOpeners', 'legStrength'], intensity: 2.8, level: 1, styles: STANDING, sided: true, cue: c('Wide stance, bend one knee deeply and keep the other leg long, chest lifted.', 'Gambe larghe, piega a fondo un ginocchio e tieni l\'altra gamba lunga, petto alto.') },
  warrior1: { from: ['warrior1'], position: 'standing', focus: ['legStrength', 'hipFlexors'], intensity: 3, level: 1, styles: STANDING, sided: true, cue: c('Front knee bent, back foot grounded, hips facing forward and arms reaching up.', 'Ginocchio davanti piegato, piede dietro radicato, anche in avanti e braccia verso l\'alto.') },
  warrior2: { from: ['warrior2'], position: 'standing', focus: ['legStrength', 'hipOpeners'], intensity: 3, level: 1, styles: STANDING, sided: true, cue: c('Front knee over the ankle, arms wide at shoulder height, gaze over the front hand.', 'Ginocchio sopra la caviglia, braccia aperte all\'altezza delle spalle, sguardo oltre la mano davanti.') },
  warrior3: { from: ['warrior3'], position: 'standing', focus: ['balance', 'glutes', 'hamstrings'], intensity: 3.5, level: 2, styles: STANDING, sided: true, cue: c('Hinge forward on one leg, back leg lifted, body one long line from fingertips to heel.', 'Inclinati su una gamba, gamba dietro sollevata, corpo in un\'unica linea dalle mani al tallone.') },
  peaceful: { from: ['reverseWarrior'], position: 'standing', focus: ['flexibility', 'legStrength'], intensity: 2.5, level: 1, styles: STANDING, sided: true, cue: c('Keep the front knee bent and arc the top arm back to lengthen the side body.', 'Mantieni il ginocchio piegato e porta il braccio in alto indietro per allungare il fianco.') },
  sideAngle: { from: ['sideAngle'], position: 'standing', focus: ['legStrength', 'flexibility'], intensity: 3, level: 1, styles: STANDING, sided: true, cue: c('Forearm on the thigh or hand down, top arm reaching over the ear in one long line.', 'Avambraccio sulla coscia o mano a terra, braccio sopra l\'orecchio in un\'unica linea.') },
  triangle: { from: ['triangle'], position: 'standing', focus: ['hamstrings', 'flexibility'], intensity: 2.5, level: 1, styles: STANDING, sided: true, cue: c('Both legs straight, reach forward then tilt down, opening the chest to the side.', 'Gambe tese, allungati in avanti poi inclinati verso il basso aprendo il petto di lato.') },
  // standing on one leg with the other knee lifted to hip height, hands on the hips; the lifted foot circles
  kneeLiftAnkle: { frames: [[180, 180, 15, 45, 15, 45, 90, 8, 0, 0], [180, 180, 15, 45, 15, 45, 90, -8, 0, 0]], from: [], position: 'standing', focus: ['balance'], intensity: 1.5, level: 1, styles: STANDING, sided: true, cue: c('Knee at hip height, standing leg long; circle the foot slowly from the ankle.', 'Ginocchio all\'altezza dell\'anca, gamba d\'appoggio lunga; disegna cerchi lenti con il piede partendo dalla caviglia.') },
  // sitting on the mat, hands behind: the legs swing out long and draw back in, heels sliding on the mat
  seatedWipers: { frames: [[200, 190, -30, -30, -30, -30, 125, -45, 125, -45], [195, 188, -30, -30, -30, -30, 100, 60, 100, 60]], from: [], position: 'seated', focus: ['hamstrings', 'hipFlexors'], intensity: 1.3, level: 1, styles: FLOOR, cue: c('Hands behind you, slide the heels out until the legs are almost long, then draw the knees back in.', 'Mani dietro, fai scivolare i talloni finché le gambe sono quasi distese, poi riporta le ginocchia verso di te.') },
  // ── poses whose name asks for more than the base pose (checked against Down Dog's pose names) ──
  // down dog with one leg lifted high behind, in line with the trunk
  threeLegged: { from: ['threeLeggedDog'], position: 'inverted', focus: ['hamstrings', 'shoulders', 'balance'], intensity: 3, level: 1, styles: [...STANDING, 'sunSalutation'], sided: true, cue: c('From down dog, lift one leg high behind you, hips square, the standing heel reaching down.', 'Dal cane a testa in giù, solleva una gamba alta dietro di te, fianchi paralleli, il tallone a terra che scende.') },
  // down dog pedalling the feet: one heel down while the other knee bends
  dogPedal: { frames: [[40, 28, 40, 40, 40, 40, -27, -27, -27, -27], [40, 28, 40, 40, 40, 40, -27, -27, 0, -60]], from: [], position: 'inverted', focus: ['hamstrings', 'shoulders'], intensity: 2.5, level: 1, styles: [...STANDING, 'sunSalutation'], cue: c('In down dog, bend one knee and press the other heel down, then switch; let the hips sway.', "Nel cane a testa in giù, piega un ginocchio e spingi l'altro tallone verso terra, poi alterna; lascia ondeggiare i fianchi.") },
  // curtsy lunge: the back leg steps behind and across, both knees bend, hands on the hips
  curtsy: { frames: [[178, 178, 20, 60, 20, 60, -28, -88, 78, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, -28, 0]], from: [], position: 'standing', focus: ['legStrength', 'glutes', 'balance'], intensity: 3, level: 1, styles: STANDING, sided: true, cue: c('Step one leg behind and across, bend both knees, hips square and the chest tall.', 'Porta una gamba dietro e incrociata, piega entrambe le ginocchia, bacino dritto e petto alto.') },
  // dead bug: arms up, shins in tabletop; one arm reaches overhead while the opposite leg lengthens
  deadBug: { frames: [[-90, -90, 180, 180, 180, 180, 180, 90, 180, 90], [-90, -90, -100, -100, 180, 180, 180, 90, 105, 105]], from: [], position: 'supine', focus: ['core'], intensity: 2.2, level: 1, styles: MOBILITY, cue: c('On your back, arms up and shins parallel to the floor; reach one arm back and the opposite leg long, lower back heavy.', 'Sulla schiena, braccia in alto e stinchi paralleli al pavimento; allunga un braccio indietro e la gamba opposta, zona lombare pesante.') },
  // standing on one leg, the other knee lifted to hip height, hands on the hips
  kneeLift: { frames: [[180, 180, 15, 45, 15, 45, 90, 0, 0, 0]], from: [], position: 'standing', focus: ['balance', 'hipFlexors'], intensity: 1.8, level: 1, styles: STANDING, sided: true, cue: c('Lift one knee to hip height, standing leg long and strong, hips level.', "Solleva un ginocchio all'altezza dell'anca, gamba d'appoggio lunga e forte, bacino in bolla.") },
  // twisted chair (open variation): knees bent, one hand down outside the knee, the other arm up, chest turned
  chairTwist: { frames: [[150, 160, 180, 180, 30, 30, 70, -15, 70, -15, 0, 0, 0, 0, 0, 0, 0, 30, 0, 0, 0, 0, 60]], from: [], position: 'standing', focus: ['twists', 'legStrength'], intensity: 3.2, level: 2, styles: STANDING, sided: true, cue: c('Sit low in chair, turn the chest to one side, one hand outside the opposite knee and the other arm reaching up.', "Scendi nella sedia, ruota il petto da un lato, una mano fuori dal ginocchio opposto e l'altro braccio verso l'alto.") },
  // standing twist: arms swing loosely around the body from side to side
  standingTwist: { frames: [[180, 180, 20, 60, 20, 60, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 50, 35, 0, 0, 0, 30, 45], [180, 180, 20, 60, 20, 60, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 50, -35, 0, 0, 0, 30, -45]], from: [], position: 'standing', focus: ['twists', 'spineMobility'], intensity: 1.5, level: 1, styles: [...STANDING, 'sunSalutation'], cue: c('Feet rooted, let the arms swing loosely as you turn from one side to the other.', "Piedi radicati, lascia oscillare le braccia morbide mentre ruoti da un lato all'altro.") },
  // standing side bend, facing the camera: arms overhead, the body arcs to one side
  standingSide: { frames: [[180, 180, 178, 178, 182, 182, 0, 0, 0, 0], [198, 196, 200, 200, 206, 206, 0, 0, 0, 0]], facing: 90, from: [], position: 'standing', focus: ['flexibility', 'shoulders'], intensity: 1.5, level: 1, styles: [...STANDING, 'sunSalutation'], sided: true, cue: c('Arms overhead, root through both feet and arc the body to one side, ribs lifting away from the hips.', 'Braccia sopra la testa, radica entrambi i piedi e inarca il corpo di lato, le costole che si allontanano dal bacino.') },
  // forward fold, one hand down and the other arm reaching to the sky
  foldTwist: { frames: [[18, 10, -22, 4, 178, 178, 14, -14, 14, -14, 8, 0, 0, 0, 0, 0, 0, 30, 0, 0, 0, 0, 60]], from: [], position: 'standing', focus: ['twists', 'hamstrings'], intensity: 2, level: 1, styles: STANDING, sided: true, cue: c('Folded forward, one hand down under the face, the other arm opening up to the sky.', "Piegato in avanti, una mano a terra sotto il viso, l'altro braccio che si apre verso il cielo.") },
  // bird dog: from tabletop, one arm forward and the opposite leg back, then down
  birdDog: { frames: [[105, 110, 0, 0, 0, 0, 0, -90, 0, -90], [105, 110, 0, 0, 95, 95, -90, -90, 0, -90]], from: [], position: 'kneeling', focus: ['core', 'balance', 'lowerBack'], intensity: 2, level: 1, styles: MOBILITY, sided: true, cue: c('From tabletop, reach one arm forward and the opposite leg back, long from fingertips to heel, hips level.', 'Dal tavolo, allunga un braccio in avanti e la gamba opposta indietro, lunga dalle dita al tallone, bacino in bolla.') },
  // tabletop, one arm opening up to the sky, the chest turning with it
  tableArmUp: { frames: [[105, 110, 0, 0, 0, 0, 0, -90, 0, -90], [105, 120, 0, 0, 178, 178, 0, -90, 0, -90, 0, 0, 0, 0, 0, 0, 0, 30, 0, 0, 0, 0, 60]], from: [], position: 'kneeling', focus: ['twists', 'shoulders', 'chestOpening'], intensity: 1.5, level: 1, styles: MOBILITY, sided: true, cue: c('From tabletop, open one arm up to the sky and follow the hand with the eyes, then bring it back down.', 'Dal tavolo, apri un braccio verso il cielo seguendo la mano con lo sguardo, poi riportalo giù.') },
  // tabletop, one leg straight out to the side, foot on the mat
  tableLegSide: { frames: [[105, 110, 0, 0, 0, 0, 0, 0, 0, -90, 0, 0, 0, 0, 0, 0, 0, 0, 0, 85, 85]], from: [], position: 'kneeling', focus: ['hipOpeners', 'hamstrings'], intensity: 1.8, level: 1, styles: FLOOR, sided: true, cue: c('From tabletop, extend one leg straight out to the side, foot on the mat, and ease the hips back.', 'Dal tavolo, distendi una gamba di lato con il piede a terra e porta piano il bacino indietro.') },
  // tabletop, one leg straight back with the toes tucked, the heel pressing back
  tableCalf: { frames: [[105, 110, 0, 0, 0, 0, -72, -72, 0, -90]], from: [], position: 'kneeling', focus: ['hamstrings'], intensity: 1.5, level: 1, styles: MOBILITY, sided: true, cue: c('From tabletop, straighten one leg back, toes tucked, and press the heel away.', 'Dal tavolo, distendi una gamba indietro, dita del piede puntate a terra, e spingi via il tallone.') },
  // tabletop with the head turning to look at the hip (side body stretch)
  tableSide: { frames: [[105, 110, 0, 0, 0, 0, 0, -90, 0, -90, 0, 0, 0, 0, 0, 0, 0, 45]], from: [], position: 'kneeling', focus: ['flexibility', 'spineMobility'], intensity: 1.3, level: 1, styles: MOBILITY, sided: true, cue: c('From tabletop, curve the side body and look back towards the hip.', "Dal tavolo, curva il fianco e guarda indietro verso l'anca.") },
  // tabletop: one bent leg lifts behind, sole to the sky, pulsing up
  tableLegPulse: { frames: [[105, 110, 0, 0, 0, 0, -80, 170, 0, -90], [105, 110, 0, 0, 0, 0, -100, 175, 0, -90]], from: [], position: 'kneeling', focus: ['glutes', 'core'], intensity: 2, level: 1, styles: MOBILITY, sided: true, cue: c('From tabletop, lift one bent leg behind you, sole to the sky, and pulse it up.', "Dal tavolo, solleva una gamba piegata dietro di te, pianta verso il cielo, e spingi verso l'alto.") },
  // tabletop, still: wrists or hips stretching
  tableHold: { from: ['tableTop'], position: 'kneeling', focus: ['armStrength', 'hipOpeners'], intensity: 1, level: 1, styles: MOBILITY, cue: c('Hands under the shoulders, knees under the hips; move slowly and only within an easy range.', "Mani sotto le spalle, ginocchia sotto le anche; muoviti lentamente e solo in un'ampiezza facile.") },
  // sitting cross-legged, hands on the knees: arch the chest forward, then round the back
  seatedCatCow: { frames: [[186, 205, 42, 85, 42, 85, 95, -90, 95, -90, -18, 0, 0, 55, -75, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.22], [168, 145, 55, 95, 55, 95, 95, -90, 95, -90, 18, 0, 0, 55, -75, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.22]], from: [], position: 'seated', focus: ['spineMobility', 'lowerBack'], intensity: 1.2, level: 1, styles: MOBILITY, cue: c('Sitting, hands on the knees: inhale and lift the chest forward, exhale and round the back.', 'Da seduto, mani sulle ginocchia: inspira e porta il petto in avanti, espira e arrotonda la schiena.') },
  tree: { from: ['tree'], position: 'standing', focus: ['balance'], intensity: 2, level: 1, styles: STANDING, sided: true, cue: c('Foot on the calf or inner thigh, never the knee; press foot and leg into each other.', 'Piede sul polpaccio o sull\'interno coscia, mai sul ginocchio; premi piede e gamba uno contro l\'altro.') },
  dancer: { from: ['dancer'], position: 'standing', focus: ['balance', 'backbends', 'quads'], intensity: 3.5, level: 3, styles: STANDING, sided: true, cue: c('Hold the back foot, kick it into the hand and tip forward as the chest lifts.', 'Afferra il piede dietro, spingilo nella mano e inclinati in avanti sollevando il petto.') },
  chair: { from: ['chair'], position: 'standing', focus: ['legStrength', 'quads'], intensity: 3, level: 1, styles: STANDING, cue: c('Sit back as if into a chair, weight in the heels, arms reaching up alongside the ears.', 'Siediti indietro come su una sedia, peso sui talloni, braccia in alto accanto alle orecchie.') },
  // standing tall, palms pressed together at the heart, then together overhead
  mountainPrayer: { frames: [[180, 180, 15, 130, 15, 130, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -10, 0, 0, 0, 0, -45], [180, 180, 178, 180, 178, 180, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -12, 0, 0, 0, 0, -12]], from: [], position: 'standing', focus: ['balance', 'shoulders'], intensity: 1.2, level: 1, styles: [...STANDING, 'sunSalutation'], cue: c('Stand tall, palms together at the heart; reach them up together, keeping the shoulders soft.', 'In piedi, mani unite al petto; portale insieme verso l\'alto, spalle morbide.') },
  mountain: { from: ['tadasana', 'urdhvaHastasana'], position: 'standing', focus: ['balance', 'shoulders'], intensity: 1.2, level: 1, styles: [...STANDING, 'sunSalutation'], cue: c('Stand tall, feet rooted, and move the arms with the breath.', 'In piedi alto, piedi radicati, muovi le braccia con il respiro.') },
  wide: { from: ['goddess'], position: 'standing', focus: ['hipOpeners', 'legStrength'], intensity: 2.5, level: 1, styles: STANDING, cue: c('Feet wide, toes turned out, sink the hips and keep the knees tracking the toes.', 'Piedi larghi, punte in fuori, abbassa il bacino e tieni le ginocchia sopra le punte.') },
  fold: { from: ['uttanasana'], position: 'standing', focus: ['hamstrings', 'flexibility'], intensity: 1.8, level: 1, styles: [...STANDING, 'sunSalutation'], cue: c('Fold from the hips, knees soft, and let the head and neck hang heavy.', 'Piegati dalle anche, ginocchia morbide, lascia pesare testa e collo.') },
  seatedWideRock: { frames: [[160, 155, 65, 75, 65, 75, 90, 90, 90, 90, 4, 0, 0, 45, 45], [110, 100, 85, 85, 85, 85, 90, 90, 90, 90, 8, 0, 0, 45, 45]], from: [], position: 'seated', focus: ['hamstrings', 'hipOpeners'], intensity: 1.5, level: 1, styles: FLOOR, cue: c('Legs long, lengthen the spine on the inhale and fold a little deeper on the exhale.', 'Con le gambe distese, allunga la schiena inspirando e piegati in avanti espirando.') },
  seatedWideFold: { frames: [[110, 100, 85, 85, 85, 85, 90, 90, 90, 90, 8, 0, 0, 45, 45]], from: [], position: 'seated', focus: ['hamstrings', 'hipOpeners'], intensity: 1.5, level: 1, styles: FLOOR, cue: c('Legs long, lengthen the spine on the inhale and fold a little deeper on the exhale.', 'Con le gambe distese, allunga la schiena inspirando e piegati in avanti espirando.') },
  morningStretch: { frames: [[-90, -90, -92, -90, -92, -90, 90, 90, 90, 90]], from: [], position: 'supine', focus: ['flexibility'], intensity: 1, level: 1, styles: MOBILITY, cue: c('Reach the arms overhead and lengthen both legs along the mat.', 'Allunga le braccia oltre la testa e distendi entrambe le gambe sul tappetino.') },
  tabletopHipCircles: { frames: [[104, 110, 8, 8, 8, 8, -8, -90, -8, -90], [100, 107, 0, 0, 0, 0, 0, -90, 0, -90, 0, 0, 0, 0, 0, 0, 0, 0, 0, 8], [97, 103, -9, -9, -9, -9, 9, -90, 9, -90], [100, 107, 0, 0, 0, 0, 0, -90, 0, -90, 0, 0, 0, 0, 0, 0, 0, 0, 0, -8]], from: [], position: 'kneeling', focus: ['hipOpeners', 'spineMobility'], intensity: 1.5, level: 1, styles: MOBILITY, cue: c('Circle the hips slowly with both hands and knees grounded.', 'Disegna piccoli cerchi con il bacino tenendo mani e ginocchia a terra.') },
  tabletopHold: { from: ['tableTop'], position: 'kneeling', focus: ['core'], intensity: 1, level: 1, styles: MOBILITY, cue: c('Hands under the shoulders, knees under the hips, spine neutral, gaze down between the hands.', 'Mani sotto le spalle, ginocchia sotto le anche, schiena neutra e sguardo tra le mani.') },
  wideFold: { from: ['prasarita'], position: 'standing', focus: ['hamstrings', 'flexibility'], intensity: 2, level: 1, styles: STANDING, cue: c('Feet wide and parallel, fold forward with a long spine, crown toward the floor.', 'Piedi larghi e paralleli, piegati in avanti con la colonna lunga, testa verso il pavimento.') },
  downDog: { from: ['downDog'], position: 'inverted', focus: ['hamstrings', 'shoulders'], intensity: 2.5, level: 1, styles: [...STANDING, 'sunSalutation'], cue: c('Hips high, press the floor away, heels reaching down and the spine long.', 'Anche alte, spingi via il pavimento, talloni verso il basso e colonna lunga.') },
  flow: { from: ['plank', 'chaturanga', 'upDog', 'downDog'], position: 'armBalance', focus: ['armStrength', 'core', 'backbends'], intensity: 3, level: 2, styles: FLOW, cue: c('Plank, lower with control, open the chest and press back to downward dog.', 'Plank, scendi con controllo, apri il petto e torna nel cane a testa in giù.') },
  walkIn: { from: ['downDog', 'uttanasana'], position: 'standing', focus: ['hamstrings'], intensity: 2, level: 1, styles: [...STANDING, 'sunSalutation'], cue: c('From downward dog, walk the feet toward the hands and fold.', 'Dal cane a testa in giù, cammina con i piedi verso le mani e piegati.') },
  table: { from: ['tableTop', 'catCow'], position: 'kneeling', focus: ['spineMobility', 'core'], intensity: 1.5, level: 1, styles: MOBILITY, cue: c('Hands under shoulders, knees under hips; move the spine slowly with the breath.', 'Mani sotto le spalle, ginocchia sotto le anche; muovi la colonna lentamente con il respiro.') },
  threadNeedle: { from: ['threadNeedle'], position: 'kneeling', focus: ['twists', 'shoulders', 'neckUpperBack'], intensity: 1.5, level: 1, styles: FLOOR, sided: true, cue: c('Slide one arm under the chest and rest the shoulder and ear down.', 'Fai scivolare un braccio sotto il petto e appoggia spalla e orecchio.') },
  // child's pose with the arms resting back along the legs, palms up beside the feet
  childArmsBack: { frames: [[72, 75, -105, -105, -105, -105, 60, -90, 60, -90, 6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.3]], from: ['child'], position: 'kneeling', focus: ['lowerBack', 'shoulders'], intensity: 1, level: 1, styles: FLOOR, cue: c('Hips to the heels, forehead down, arms resting back beside the feet with the palms up.', 'Bacino sui talloni, fronte giù, braccia appoggiate indietro accanto ai piedi con i palmi in su.') },
  child: { from: ['child'], position: 'kneeling', focus: ['lowerBack', 'hipOpeners'], intensity: 1, level: 1, styles: FLOOR, cue: c('Knees wide or together, hips back to the heels, forehead resting down.', 'Ginocchia aperte o unite, bacino sui talloni, fronte appoggiata.') },
  puppy: { from: ['child', 'tableTop'], position: 'kneeling', focus: ['shoulders', 'chestOpening'], intensity: 1.5, level: 1, styles: FLOOR, cue: c('Hips over the knees, walk the hands forward and let the chest melt down.', 'Anche sopra le ginocchia, porta le mani avanti e lascia scendere il petto.') },
  camel: { from: ['camel'], position: 'kneeling', focus: ['backbends', 'chestOpening', 'hipFlexors'], intensity: 3, level: 2, styles: ['vinyasa', 'hatha'], cue: c('Hands on the lower back, lift the chest up and back, hips over the knees.', 'Mani sulla zona lombare, solleva il petto in alto e indietro, anche sopra le ginocchia.') },
  lizard: { from: ['lizard'], position: 'kneeling', focus: ['hipOpeners', 'hipFlexors'], intensity: 2.5, level: 2, styles: FLOOR, sided: true, cue: c('Both hands inside the front foot, sink the hips low and breathe into the hip.', 'Entrambe le mani all\'interno del piede davanti, abbassa il bacino e respira nell\'anca.') },
  // back knee down under the hip, front leg straight with the heel on the mat, folding over it
  halfSplit: { frames: [[70, 55, 0, 0, 0, 0, 0, -90, 60, 60]], from: ['pyramid'], position: 'kneeling', focus: ['hamstrings', 'flexibility'], intensity: 2, level: 1, styles: FLOOR, sided: true, cue: c('Front leg straight, hips back over the back knee, fold over the front leg.', 'Gamba davanti tesa, bacino sopra il ginocchio dietro, piegati sulla gamba.') },
  pigeon: { from: ['pigeon'], position: 'seated', focus: ['hipOpeners', 'glutes'], intensity: 2, level: 2, styles: FLOOR, sided: true, cue: c('Front shin angled across, back leg long; stay upright or fold over the front leg.', 'Stinco davanti di traverso, gamba dietro lunga; resta su o piegati sulla gamba davanti.') },
  boundAngle: { from: ['boundAngle'], position: 'seated', focus: ['hipOpeners'], intensity: 1.5, level: 1, styles: FLOOR, cue: c('Soles of the feet together, knees falling open, spine tall.', 'Piante dei piedi unite, ginocchia che si aprono, colonna alta.') },
  boundFold: { from: ['butterfly'], position: 'seated', focus: ['hipOpeners', 'lowerBack'], intensity: 1.5, level: 1, styles: FLOOR, cue: c('Soles together, knees open; walk the hands forward and fold over the feet.', 'Piante dei piedi unite, ginocchia aperte; cammina con le mani in avanti e piegati sopra i piedi.') },
  reclinedBound: { from: ['recliningBound'], position: 'supine', focus: ['hipOpeners', 'chestOpening'], intensity: 1, level: 1, styles: FLOOR, cue: c('Lying back, soles together, let the knees fall open and the belly soften.', 'Sdraiato, piante unite, lascia aprire le ginocchia e rilassa la pancia.') },
  seatedFold: { from: ['seatedFold'], position: 'seated', focus: ['hamstrings', 'lowerBack'], intensity: 1.5, level: 1, styles: FLOOR, cue: c('Legs long, lengthen the spine on the inhale and fold a little deeper on the exhale.', 'Gambe lunghe, allunga la colonna inspirando e piegati un po\' di più espirando.') },
  headToKnee: { from: ['headToKnee'], position: 'seated', focus: ['hamstrings', 'flexibility'], intensity: 1.5, level: 1, styles: FLOOR, sided: true, cue: c('One leg long, the other foot to the inner thigh; fold over the straight leg.', 'Una gamba lunga, l\'altro piede all\'interno coscia; piegati sulla gamba tesa.') },
  // cross-legged facing the camera: arms down, then one arm sweeps up and over
  seatedSide: { frames: [[180, 180, 20, 10, 20, 10, 80, -100, 80, -100, 0, 0, 0, 45, 25], [195, 190, -20, 0, 200, 200, 80, -100, 80, -100, 0, 0, 0, 45, 25]], facing: 90, from: ['easySeat', 'seatedSideBend'], position: 'seated', focus: ['flexibility', 'shoulders'], intensity: 1.2, level: 1, styles: MOBILITY, sided: true, cue: c('Sit tall, reach one arm up and over, keeping both sit bones grounded.', 'Siedi alto, porta un braccio in alto e di lato, ischi ben radicati.') },
  seatedTwist: { from: ['seatedTwist'], position: 'seated', focus: ['twists', 'spineMobility'], intensity: 1.5, level: 1, styles: FLOOR, sided: true, cue: c('Lengthen up first, then turn from the belly, ribs and finally the head.', 'Allungati prima verso l\'alto, poi ruota da pancia, costole e infine testa.') },
  seated: { from: ['easySeat'], position: 'seated', focus: ['neckUpperBack', 'shoulders'], intensity: 1, level: 1, styles: MOBILITY, cue: c('Sit comfortably and tall; move slowly and only within an easy range.', 'Siedi comodo e alto; muoviti lentamente e solo in un\'ampiezza facile.') },
  staff: { from: ['staff'], position: 'seated', focus: ['core', 'hamstrings'], intensity: 1.8, level: 1, styles: FLOOR, cue: c('Legs straight, feet flexed, hands beside the hips and the spine tall.', 'Gambe tese, piedi a martello, mani accanto alle anche e colonna alta.') },
  boat: { from: ['boat'], position: 'seated', focus: ['core', 'hipFlexors'], intensity: 3, level: 2, styles: ['vinyasa', 'hatha', 'ashtanga'], cue: c('Balance behind the sit bones, chest lifted, shins up and the spine long.', 'In equilibrio dietro gli ischi, petto alto, stinchi sollevati e colonna lunga.') },
  saddle: { from: ['saddle'], position: 'supine', focus: ['quads', 'hipFlexors'], intensity: 2, level: 2, styles: ['yin', 'restorative', 'gentle'], cue: c('Sit between or on the heels and recline only as far as the knees allow.', 'Siediti tra o sui talloni e reclinati solo quanto le ginocchia permettono.') },
  frog: { frames: [[107, 114, -150, -90, 0, 90, -90, 125, -90, -90, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -40, 0.4]], from: [], position: 'prone', focus: ['quads', 'hipOpeners'], intensity: 1.8, level: 1, styles: FLOOR, sided: true, cue: c('On the forearms, bend one knee and draw the heel toward the hip.', 'Sugli avambracci, piega un ginocchio e porta il tallone verso l\'anca.') },
  sphinx: { from: ['sphinx'], position: 'prone', focus: ['backbends', 'lowerBack'], intensity: 1.5, level: 1, styles: FLOOR, cue: c('Elbows under the shoulders, forearms down, chest gently lifted.', 'Gomiti sotto le spalle, avambracci a terra, petto leggermente sollevato.') },
  cobra: { from: ['cobra'], position: 'prone', focus: ['backbends', 'chestOpening'], intensity: 2, level: 1, styles: [...STANDING, 'sunSalutation'], cue: c('Hands under the shoulders, press lightly and lift the chest with the back muscles.', 'Mani sotto le spalle, spingi leggermente e solleva il petto con i muscoli della schiena.') },
  locust: { from: ['locust'], position: 'prone', focus: ['lowerBack', 'glutes'], intensity: 2.5, level: 2, styles: ['vinyasa', 'hatha'], cue: c('Face down, lift the chest, arms and legs together, neck long.', 'A pancia in giù, solleva petto, braccia e gambe insieme, collo lungo.') },
  bow: { from: ['bow'], position: 'prone', focus: ['backbends', 'quads'], intensity: 3, level: 2, styles: ['vinyasa', 'hatha'], sided: true, cue: c('Hold the ankle or foot and kick into the hand to lift the chest.', 'Afferra la caviglia o il piede e spingi nella mano per sollevare il petto.') },
  bridge: { from: ['bridge'], position: 'supine', focus: ['glutes', 'backbends'], intensity: 2.5, level: 1, styles: FLOOR, cue: c('Feet hip-width, press through the feet and lift the hips, chest toward the chin.', 'Piedi alla larghezza delle anche, spingi sui piedi e solleva il bacino, petto verso il mento.') },
  happyBaby: { from: ['happyBaby'], position: 'supine', focus: ['hipOpeners', 'lowerBack'], intensity: 1.2, level: 1, styles: FLOOR, cue: c('Hold the feet or shins, knees toward the armpits, rock gently if it feels good.', 'Afferra piedi o stinchi, ginocchia verso le ascelle, dondola piano se ti fa bene.') },
  kneesChest: { from: ['kneesToChest'], position: 'supine', focus: ['lowerBack'], intensity: 1, level: 1, styles: FLOOR, cue: c('Hug the knees in and let the lower back release; circle gently if you like.', 'Abbraccia le ginocchia e rilassa la zona lombare; fai piccoli cerchi se ti va.') },
  supineMove: { from: ['kneesToChest', 'happyBaby'], position: 'supine', focus: ['core', 'hipOpeners'], intensity: 2.2, level: 1, styles: MOBILITY, cue: c('On your back, keep the lower back heavy and move the legs slowly with the breath.', 'Sulla schiena, tieni la zona lombare pesante e muovi le gambe lentamente con il respiro.') },
  // lying on the back, legs up together, then opened into a wide V
  legsOpen: { frames: [[-90, -90, 90, 90, 90, 90, 180, 180, 180, 180], [-90, -90, 90, 90, 90, 90, 180, 180, 180, 180, 0, 0, 0, 38, 38]], from: [], position: 'supine', focus: ['hipOpeners', 'core'], intensity: 1.8, level: 1, styles: MOBILITY, cue: c('On your back, legs up, open them wide and bring them back together with control.', 'Sulla schiena, gambe in alto, aprile ampie e richiudile con controllo.') },
  // tabletop, one knee drawn forward towards the arm
  kneeToArm: { frames: [[105, 110, 0, 0, 0, 0, 0, -90, 0, -90], [98, 95, 0, 0, 0, 0, 0, -90, 48, -105, 16]], from: [], position: 'kneeling', focus: ['core', 'hipFlexors'], intensity: 2, level: 1, styles: MOBILITY, sided: true, cue: c('From tabletop, round the back and draw one knee towards the arm, then reach it back.', 'Dal tavolo, arrotonda la schiena e porta un ginocchio verso il braccio, poi riportalo indietro.') },
  supineTwist: { from: ['supineTwist'], position: 'supine', focus: ['twists', 'lowerBack'], intensity: 1, level: 1, styles: FLOOR, sided: true, cue: c('Knees to one side, arms wide, both shoulders heavy on the floor.', 'Ginocchia da un lato, braccia aperte, spalle pesanti a terra.') },
  figureFour: { from: ['kneesToChest'], position: 'supine', focus: ['hipOpeners', 'glutes'], intensity: 1.5, level: 1, styles: FLOOR, sided: true, cue: c('Ankle over the opposite knee, draw the legs in and keep the foot flexed.', 'Caviglia sul ginocchio opposto, avvicina le gambe e tieni il piede a martello.') },
  sidePlankCircle: { frames: [[115, 116, 175, 178, 0, 0, -68, -68, -35, -92], [115, 116, 90, 94, 0, 0, -68, -68, -35, -92], [115, 116, 125, 126, 0, 0, -68, -68, -35, -92]], from: [], position: 'armBalance', focus: ['core', 'shoulders'], intensity: 3, level: 2, styles: FLOW, sided: true, cue: c('Lower knee down for support, hips lifted, top arm reaching up.', 'Ginocchio basso a terra per sostegno, anche sollevate, braccio in alto.') },
  sidePlank: { from: ['sidePlank'], position: 'armBalance', focus: ['core', 'shoulders'], intensity: 3, level: 2, styles: ['vinyasa', 'hatha'], sided: true, cue: c('Lower knee down for support, hips lifted, top arm reaching up.', 'Ginocchio basso a terra per sostegno, anche sollevate, braccio in alto.') },
  // hands under the shoulders behind, knees bent over the feet, hips lifted level: a table facing up
  reverseTable: { frames: [[-90, -118, 0, 0, 0, 0, 90, 0, 90, 0]], from: ['bridge'], position: 'seated', focus: ['shoulders', 'glutes', 'chestOpening'], intensity: 2.5, level: 1, styles: ['vinyasa', 'hatha'], cue: c('Hands behind, knees bent, lift the hips level with the knees and open the chest.', 'Mani dietro, ginocchia piegate, solleva le anche all\'altezza delle ginocchia e apri il petto.') },
  // sitting on the heels (vajrasana): knees and shins on the mat, hands on the thighs
  // knees on the mat in front, shins back along it, the pelvis resting over the heels
  kneeling: { frames: [[180, 180, 20, 60, 20, 60, 70, -90, 70, -90]], from: ['easySeat'], position: 'kneeling', focus: ['quads'], intensity: 1, level: 1, styles: MOBILITY, cue: c('Kneel comfortably, sit tall and breathe slowly.', 'In ginocchio comodo, siedi alto e respira lentamente.'), },
  prone: { from: ['sphinx'], position: 'prone', focus: ['lowerBack'], intensity: 1, level: 1, styles: FLOOR, cue: c('Rest on the belly and feel the breath press the belly into the floor.', 'Riposa sulla pancia e senti il respiro che spinge la pancia contro il pavimento.') },
  supineRest: { frames: [[-90, -90, 88, 88, 88, 88, 154, 22, 154, 22]], from: [], position: 'supine', focus: ['lowerBack'], intensity: 0.8, level: 1, styles: FLOOR, cue: c('Knees bent, feet on the floor; let the lower back settle and the breath slow.', 'Ginocchia piegate, piedi a terra; lascia appoggiare la zona lombare e rallentare il respiro.') },
};

/** Ordered keyword rules on the Italian name: first match wins. */
const RULES: [RegExp, string][] = [
  [/^cane a tre gambe$/i, 'threeLegged'],
  [/movimento nel cane/i, 'dogPedal'],
  [/affondi di cortesia/i, 'curtsy'],
  [/dead bug/i, 'deadBug'],
  [/^ginocchio sollevato$/i, 'kneeLift'],
  [/^sedia incrociata$/i, 'chairTwist'],
  [/^torsione in tadasana$/i, 'standingTwist'],
  [/^stiramento laterale in piedi$/i, 'standingSide'],
  [/^torsione nel piegamento in avanti$/i, 'foldTwist'],
  [/arti opposti/i, 'birdDog'],
  [/^tavolo con braccio sollevato$/i, 'tableArmUp'],
  [/interno coscia nel tavolo/i, 'tableLegSide'],
  [/polpaccio nel tavolo/i, 'tableCalf'],
  [/^stiramento laterale nel tavolo$/i, 'tableSide'],
  [/gamba piegata in tavolo|piegamenti della gamba in tavolo/i, 'tableLegPulse'],
  [/polsi nel tavolo|tavolo con stiramento dei polsi|bacino nel tavolo/i, 'tableHold'],
  [/gatto e mucca da seduti/i, 'seatedCatCow'],
  [/^rotazione del braccio in panca laterale con ginocchio abbassato$/i, 'sidePlankCircle'],
  [/rotazioni della caviglia con il ginocchio sollevato/i, 'kneeLiftAnkle'],
  [/^oscillazione delle gambe da seduti$/i, 'seatedWipers'],
  [/^oscillazioni in posizione seduta con le gambe divaricate$/i, 'seatedWideRock'],
  [/^posizione supina con ginocchia piegate$/i, 'supineRest'],
  [/^piegamento con le gambe divaricate da seduti$/i, 'seatedWideFold'],
  [/^stiramento mattutino$/i, 'morningStretch'],
  [/^cerchi con i fianchi a tavolo$/i, 'tabletopHipCircles'],
  [/^tavolo$/i, 'tabletopHold'],
  [/^vinyasa$/i, 'flow'],
  [/janu sirsasana/i, 'headToKnee'],
  [/padangusthasana|bambola di pezza|piegamento in avanti(?! da seduti)(?! con le gambe)/i, 'fold'],
  [/tadasana con le mani unite/i, 'mountainPrayer'],
  [/urdhva hastasana|tadasana|stiramento mattutino|stiramento laterale in piedi|mezzo angelo in piedi/i, 'mountain'],
  [/guerriero 1/i, 'warrior1'],
  [/guerriero 2|flusso nel guerriero/i, 'warrior2'],
  [/guerriero 3/i, 'warrior3'],
  [/guerriero pacifico|sguardo alle stelle/i, 'peaceful'],
  [/affondo crescente torsione|affondo .*torsione/i, 'revolvedLunge'],
  [/affondo (alto|crescente)|affondi di cortesia|impulsi in affondo/i, 'highLunge'],
  [/affondo basso|mucca in affondo|gatto in affondo/i, 'lowLunge'],
  [/skandasana/i, 'sideLunge'],
  [/angolo laterale/i, 'sideAngle'],
  [/triangolo/i, 'triangle'],
  [/albero/i, 'tree'],
  [/ballerino/i, 'dancer'],
  [/sedia/i, 'chair'],
  [/cavallo|stella/i, 'wide'],
  [/gambe aperte|piegamento con le gambe divaricate da seduti|oscillazioni in posizione seduta/i, 'wideFold'],
  [/camminare con i piedi/i, 'walkIn'],
  [/cane (a tre gambe|in giù)/i, 'downDog'],
  [/panca laterale/i, 'sidePlank'],
  [/tavolo invertito|tavolo da supini|tavola inversa/i, 'reverseTable'],
  [/filo nella cruna/i, 'threadNeedle'],
  [/cucciolo/i, 'puppy'],
  [/cammello/i, 'camel'],
  [/lucertola/i, 'lizard'],
  [/mezzo hanuman/i, 'halfSplit'],
  [/piccione/i, 'pigeon'],
  [/mezza rana/i, 'frog'],
  [/mezza sella/i, 'saddle'],
  [/angolo legato da supini/i, 'reclinedBound'],
  [/piegamento in angolo legato|farfalla/i, 'boundFold'],
  [/angolo legato/i, 'boundAngle'],
  [/barca/i, 'boat'],
  [/bastone/i, 'staff'],
  [/sfinge/i, 'sphinx'],
  [/sulla pancia/i, 'prone'],
  [/cobra/i, 'cobra'],
  [/locusta/i, 'locust'],
  [/mezzo arco/i, 'bow'],
  [/ponte/i, 'bridge'],
  [/bambino felice/i, 'happyBaby'],
  [/bambino.*(lungo i fianchi|indietro)/i, 'childArmsBack'],
  [/bambino/i, 'child'],
  [/torsione.*(supini)|braccia aperte e chiuse in torsione|cerchi con le braccia in torsione/i, 'supineTwist'],
  [/torsione|contro torsione/i, 'seatedTwist'],
  [/figura a quattro da seduti/i, 'figureFourSeated'],
  [/figura a quattro/i, 'figureFourSupine'],
  [/collo con rotazione|stiramento del collo.*rotazione/i, 'neckTurnTilt'],
  [/collo.*(mano sulla testa)|stiramento del collo da seduti$/i, 'neckSide'],
  [/guancia/i, 'neckCheek'],
  [/collo.*fianc/i, 'neckHips'],
  [/rotazione del collo|testa a destra e a sinistra/i, 'neckTurn'],
  [/testa su e gi/i, 'neckNod'],
  [/nuca/i, 'neckBack'],
  [/(mobilit. della spalla|rotazione della spalla)/i, 'shoulderRoll'],
  [/sollevamento delle spalle/i, 'shrug'],
  [/tricipite da seduti/i, 'tricep'],
  [/stiramento del braccio in posizione seduta/i, 'crossArm'],
  [/aquila da seduti/i, 'eagleArms'],
  [/mani dietro la schiena da seduti|apertura del petto da seduti/i, 'handsBehind'],
  [/palmi verso il cielo/i, 'palmsUp'],
  [/rotazione dei polsi/i, 'wristCircles'],
  [/delle mani in posizione seduta/i, 'handsOpenClose'],
  [/polso da seduti|avambraccio da seduti/i, 'wrist'],
  [/mezzo angelo da seduti/i, 'halfAngel'],
  [/rotazione del busto da seduti/i, 'trunkTurn'],
  [/sulle ginocchia/i, 'tallKneel'],
  [/abbraccia le ginocchia|ginocchio al petto/i, 'kneesChest'],
  [/apertura delle gambe|gambe aperte da supini/i, 'legsOpen'],
  [/supini|dead bug/i, 'supineMove'],
  [/ginocchio al (naso|tricipite)/i, 'kneeToArm'],
  [/tavolo|gatto e mucca|da mucca a gatto/i, 'table'],
  [/piegamento da seduti|piegamento in avanti da seduti|piegamento in angolo|piegamento nel/i, 'seatedFold'],
  [/laterale da seduti|stiramento laterale con rotazione|saluto al sole da seduti/i, 'seatedSide'],
  [/sulle ginocchia|seduta sui talloni/i, 'kneeling'],
  [/supina/i, 'supineRest'],
  [/ginocchio sollevato/i, 'tree'],
  [/da seduti|posizione seduta|seduti/i, 'seated'],
];

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '');
const slug = (s: string) => 'yx_' + s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, ' ').trim().split(' ').map((w, i) => (i ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w.toLowerCase())).join('');
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function buildYogaCatalog(core: Move[]): Move[] {
  const byId = Object.fromEntries(core.map((m) => [m.id, m]));
  const taken = new Set(core.flatMap((m) => [m.name.it, m.name.en, m.sanskrit].filter(Boolean).map((x) => norm(x!))));
  const out: Move[] = [];
  for (const raw of YOGA_CATALOG_NAMES) {
    if (taken.has(norm(raw)) || /^savasana$/i.test(raw)) continue;
    taken.add(norm(raw));
    const fam = F[RULES.find(([re]) => re.test(raw))?.[1] ?? 'seated'];
    const tpl = fam.frames ? [fam.frames] : (fam.from.map((id) => byId[id]?.frames).filter(Boolean) as number[][][]);
    if (!tpl.length) continue;
    let frames = tpl.length === 1 ? tpl[0] : tpl.map((f) => f[0]);
    const s = raw.toLowerCase();
    const dynamic = /impulsi|oscillazion|cerchi|rotazion|flusso|camminata|aperte e chiuse|su e giù|destra e a sinistra|alternat|spinta|crunch|sollevamento/.test(s);
    // a dynamic variation of a held pose moves within the pose, as a teacher does: arm flows move
    // only the arms (towards the neutral pose's), other variations ease the whole pose part of the
    // way towards neutral and back — never stepping out of it into a different pose each rep
    if (dynamic && frames.length === 1) {
      const neutral = byId[fam.position === 'standing' ? 'tadasana' : fam.position === 'supine' ? 'kneesToChest' : fam.position === 'prone' ? 'sphinx' : fam.position === 'kneeling' ? 'tableTop' : 'easySeat']?.frames[0];
      if (neutral) {
        const armsOnly = /bracci|mani|spall|polso|gomit/.test(s);
        const k = armsOnly ? 0.8 : 0.35;
        // on the floor the legs are the base (a seat, the back): only the trunk and arms move
        const onFloor = fam.position !== 'standing' && fam.position !== 'kneeling';
        const moved = new Set(armsOnly ? [2, 3, 4, 5, 16, 21] : onFloor ? [0, 1, 2, 3, 4, 5, 10, 16, 21] : frames[0].map((_, i) => i));
        const eased = frames[0].map((x, i) => (moved.has(i) ? Math.round(x + ((((((neutral[i] ?? 0) - x) % 360) + 540) % 360) - 180) * k) : x));
        frames = [frames[0], eased];
      }
    }
    const level = /incrociat|mani in preghiera|mezzo arco|ballerino|sollevamento di una gamba/.test(s) ? Math.max(fam.level, 2) : fam.level;
    if (fam.facing) YOGA_CATALOG_FACING.add(slug(raw));
    out.push({
      id: slug(raw),
      discipline: 'yoga',
      name: itName(cap(raw), YOGA_NAME_TR),
      cue: fam.cue,
      short: fam.cue,
      position: fam.position,
      level: level as Move['level'],
      intensity: Math.round((fam.intensity + (dynamic ? 0.3 : 0)) * 10) / 10,
      met: Math.round((2 + fam.intensity * 0.6) * 10) / 10,
      focus: fam.focus,
      frames,
      styles: fam.styles,
      bilateral: fam.sided || undefined,
    });
  }
  return out;
}
