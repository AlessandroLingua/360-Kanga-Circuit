/**
 * Extended Pilates catalog: every name in PILATES_CATALOG_NAMES becomes a Move.
 * Names are matched by keywords to a movement family that supplies the figure
 * (from a core Pilates or yoga move), position, trained areas and our own cue.
 */
import type { FocusArea, L10n, Move, MoveTag, Position } from '../types';
import { PILATES_CATALOG_NAMES } from './pilatesCatalogNames';
import { YOGA_BY_ID } from './yoga';
import { itName, PILATES_NAME_TR } from '../../i18n/catalog';

type Family = { frames?: number[][]; from: string[]; position: Position; focus: FocusArea[]; intensity: number; level: 1 | 2 | 3; cue: L10n; tags?: MoveTag[]; sided?: boolean };
const c = (en: string, it: string): L10n => ({ en, it });

const F: Record<string, Family> = {
  bentKnees: { from: ['yx_posizioneSupinaConGinocchiaPiegate'], position: 'supine', focus: ['core'], intensity: 1, level: 1, cue: c('Rest on your back with knees bent, feet on the mat and arms by your sides.', 'Sdraiati sulla schiena con le ginocchia piegate, i piedi sul tappetino e le braccia lungo i fianchi.') },
  morningStretch: { from: ['yx_stiramentoMattutino'], position: 'supine', focus: ['flexibility'], intensity: 1, level: 1, cue: c('Reach the arms overhead and lengthen both legs along the mat.', 'Allunga le braccia oltre la testa e distendi entrambe le gambe sul tappetino.') },
  supineTabletop: { frames: [[-90, -90, 88, 88, 88, 88, 180, 90, 180, 90]], from: [], position: 'supine', focus: ['core'], intensity: 2, level: 1, cue: c('Keep the head down, knees over hips and shins parallel to the mat.', 'Appoggia la testa, tieni le ginocchia sopra le anche e le tibie parallele al tappetino.') },
  hundred: { from: ['hundred'], position: 'supine', focus: ['core'], intensity: 3, level: 1, cue: c('Head and shoulders lifted, legs held in tabletop, pump the arms with the breath.', 'Testa e spalle sollevate, gambe ferme a tavolino, pompa le braccia con il respiro.') },
  legStretch: { from: ['singleLegStretch'], position: 'supine', focus: ['core'], intensity: 3, level: 1, sided: true, cue: c('Curl up, draw one knee in while the other leg reaches long, switch with control.', 'Solleva il busto, porta un ginocchio al petto mentre l\'altra gamba si allunga, alterna con controllo.') },
  curl: { from: ['crissCross', 'hundred'], position: 'supine', focus: ['core'], intensity: 3, level: 1, cue: c('Exhale to curl the head and shoulders up, ribs soft, and lower slowly.', 'Espira e solleva testa e spalle, costole morbide, e scendi lentamente.') },
  crissCross: { from: ['crissCross'], position: 'supine', focus: ['core', 'twists'], intensity: 3.5, level: 2, sided: true, cue: c('Rotate the ribs toward the bent knee, keeping the pelvis still.', 'Ruota le costole verso il ginocchio piegato tenendo fermo il bacino.') },
  seatedCurl: { frames: [[178, 174, 65, 70, 65, 70, 124, 26, 124, 26], [211, 190, 65, 70, 65, 70, 124, 26, 124, 26, 10]], from: [], position: 'seated', focus: ['core', 'spineMobility'], intensity: 3, level: 1, cue: c('Sitting tall, curl the pelvis under and roll back halfway, then return.', 'Seduto alto, arrotola il bacino e scendi a metà, poi torna su.') },
  teaser: { from: ['teaser'], position: 'seated', focus: ['core', 'hipFlexors'], intensity: 4, level: 3, cue: c('Balance in a V, reaching the arms long, and roll down and up with control.', 'In equilibrio a V, braccia lunghe, scendi e risali con controllo.') },
  supineMove: { from: ['doubleLegStretch', 'singleLegStretch'], position: 'supine', focus: ['core', 'hipFlexors'], intensity: 2.8, level: 1, cue: c('Keep the lower back gently anchored while the legs move with control.', 'Tieni la zona lombare appoggiata mentre le gambe si muovono con controllo.') },
  pelvic: { from: ['shoulderBridge'], position: 'supine', focus: ['core', 'lowerBack', 'glutes'], intensity: 2, level: 1, cue: c('Tilt and lift the pelvis slowly, one vertebra at a time.', 'Inclina e solleva il bacino lentamente, una vertebra alla volta.') },
  bridge: { from: ['shoulderBridge'], position: 'supine', focus: ['glutes', 'hamstrings', 'core'], intensity: 3, level: 1, cue: c('Press through the feet, lift the hips and keep the pelvis level.', 'Spingi sui piedi, solleva il bacino e tienilo allineato.') },
  sideLying: { from: ['sideKick'], position: 'supine', focus: ['glutes', 'hipOpeners'], intensity: 2.5, level: 1, sided: true, cue: c('On your side, hips stacked, waist lifted; move the top leg with control.', 'Sul fianco, anche sovrapposte, vita sollevata; muovi la gamba di sopra con controllo.') },
  clam: { from: ['clam'], position: 'supine', focus: ['glutes', 'hipOpeners'], intensity: 2.5, level: 1, sided: true, cue: c('Heels together, open the top knee without rolling the pelvis back.', 'Talloni uniti, apri il ginocchio sopra senza ruotare il bacino indietro.') },
  innerThigh: { from: ['sideKick'], position: 'supine', focus: ['legStrength', 'hipOpeners'], intensity: 2.5, level: 1, sided: true, cue: c('Lift the bottom leg from the inner thigh, keeping it long and the waist lifted.', 'Solleva la gamba di sotto dall\'interno coscia, lunga e con la vita sollevata.') },
  // hands and knees; one knee stays bent and lifts the sole toward the ceiling, thigh level with the back
  // hands and knees; one bent knee lifts out to the side to hip height (thigh and shin turned out)
  hydrant: { frames: [[105, 110, 0, 0, 0, 0, 0, -90, 0, -90], [105, 110, 0, 0, 0, 0, 0, -90, 0, -90, 0, 0, 0, 0, 0, 0, 0, 0, 0, 80, 0]], from: ['catStretch'], position: 'kneeling', focus: ['glutes', 'hipOpeners'], intensity: 2.8, level: 1, sided: true, cue: c('On hands and knees, lift one bent knee out to the side to hip height, keeping the hips level.', "A quattro zampe, solleva di lato un ginocchio piegato fino all'altezza dell'anca, bacino fermo.") },
  quadruped: { frames: [[105, 110, 0, 0, 0, 0, 0, -90, 0, -90], [103, 108, 0, 0, 0, 0, 0, -90, -88, 175]], from: ['catStretch', 'legPullFront'], position: 'kneeling', focus: ['glutes', 'core'], intensity: 2.8, level: 1, sided: true, cue: c('On hands and knees, back flat; move the leg without shifting the hips.', 'A quattro zampe, schiena piatta; muovi la gamba senza spostare le anche.'), tags: ['knee', 'wrist'] },
  // hands and knees, then the opposite arm reaches forward and leg back, both level with the trunk
  // on the back, arms up and shins level (knees over hips); the opposite arm and leg reach long, low
  deadBug: { frames: [[-90, -90, 180, 180, 180, 180, 180, 90, 180, 90], [-90, -90, -100, -100, 180, 180, 180, 90, 105, 105]], from: ['hundred'], position: 'supine', focus: ['core'], intensity: 2.6, level: 1, sided: true, cue: c('Lower back heavy on the mat; reach one arm overhead and the opposite leg long, then return.', 'Zona lombare appoggiata; allunga un braccio sopra la testa e la gamba opposta, poi torna.') },
  neckTiltSeated: { frames: [[180,180,42,85,42,85,95,-90,95,-90,0,0,0,55,-75,0,0,0,30,0,0,0,0,0,0.22],[180,180,42,85,42,85,95,-90,95,-90,0,0,0,55,-75,0,0,0,-30,0,0,0,0,0,0.22]], from: [], position: 'seated', focus: ['neckUpperBack', 'shoulders'], intensity: 1.2, level: 1, cue: c('Sit tall and let the ear sink toward one shoulder, then the other.', "Siedi alto e lascia scendere l'orecchio verso una spalla, poi verso l'altra.") },
  shoulderRollSeated: { frames: [[180,180,125,-60,125,-60,95,-90,95,-90,0,0,0,55,-75,0,45,0,0,0,0,-30,0,0,0.22],[180,180,-35,150,-35,150,95,-90,95,-90,0,0,0,55,-75,0,45,0,0,0,0,-30,0,0,0.22]], from: [], position: 'seated', focus: ['neckUpperBack', 'shoulders'], intensity: 1.2, level: 1, cue: c('Fingertips on the shoulders, draw big slow circles with the elbows.', 'Punte delle dita sulle spalle, disegna grandi cerchi lenti con i gomiti.') },
  scapula: { frames: [[180,180,90,90,90,90,95,-90,95,-90,0,0,0,55,-75,0,0,0,0,0,0,0,0,0,0.4],[182,182,-15,85,-15,85,95,-90,95,-90,0,0,0,55,-75,0,20,0,0,0,0,-10,0,0,0.4]], from: [], position: 'seated', focus: ['neckUpperBack', 'shoulders'], intensity: 1.2, level: 1, cue: c('Arms forward, then draw the elbows back and squeeze the shoulder blades together.', 'Braccia in avanti, poi porta indietro i gomiti e avvicina le scapole.') },
  torsoCircles: { frames: [[168,168,42,85,42,85,95,-90,95,-90,-10,0,0,55,-75,0,0,0,0,0,0,0,0,0,0.22],[190,192,42,85,42,85,95,-90,95,-90,10,0,0,55,-75,0,0,0,0,0,0,0,0,0,0.22]], from: [], position: 'seated', focus: ['neckUpperBack', 'shoulders'], intensity: 1.2, level: 1, cue: c('Hands on the knees, circle the trunk slowly forward, to the side and back.', 'Mani sulle ginocchia, fai lenti cerchi con il busto in avanti, di lato e indietro.') },
  catCowSeated: { frames: [[178,160,42,85,42,85,95,-90,95,-90,-16,0,0,55,-75,0,0,0,0,0,0,0,0,0,0.22],[182,200,42,85,42,85,95,-90,95,-90,14,0,0,55,-75,0,0,0,0,0,0,0,0,0,0.22]], from: [], position: 'seated', focus: ['spineMobility', 'lowerBack'], intensity: 1.2, level: 1, cue: c('Hands on the knees: round the back exhaling, then lift the chest and arch inhaling.', 'Mani sulle ginocchia: arrotonda la schiena espirando, poi solleva il petto e inarca inspirando.') },
  figureFourSeatedP: { frames: [[196,186,-28,-10,-28,-10,112,90,140,0,0,0,0,0,0,0,0,0,0,48,-96]], from: [], position: 'seated', focus: ['hipOpeners', 'glutes'], intensity: 1.5, level: 1, sided: true, cue: c('Hands behind the hips, one foot down, the other ankle over that knee; lift the chest.', "Mani dietro le anche, un piede a terra, l'altra caviglia sopra quel ginocchio; solleva il petto.") },
  kneeToArmP: { frames: [[105,110,0,0,0,0,0,-90,0,-90],[98,95,0,0,0,0,0,-90,48,-105,16]], from: [], position: 'kneeling', focus: ['core', 'hipFlexors'], intensity: 2.6, level: 1, sided: true, cue: c('From tabletop, round the back and draw one knee toward the arm, then reach it back.', 'Dal tavolo, arrotonda la schiena e porta un ginocchio verso il braccio, poi riportalo indietro.') },
  pelvicTilt: { frames: [[-92,-90,88,88,88,88,135,45,135,45],[-90,-90,88,88,88,88,135,45,135,45,-8]], from: [], position: 'supine', focus: ['core', 'lowerBack'], intensity: 1.5, level: 1, cue: c('Knees bent, feet down; gently tilt the pelvis to flatten and then arch the lower back.', 'Ginocchia piegate, piedi a terra; inclina piano il bacino schiacciando e poi inarcando la zona lombare.') },
  tricepStand: { frames: [[180,175,165,-110,176,-10,0,0,0,0]], from: [], position: 'standing', focus: ['shoulders'], intensity: 1, level: 1, sided: true, cue: c('One arm up, elbow bent, hand between the shoulder blades; the other hand on the elbow.', "Un braccio in alto, gomito piegato, mano tra le scapole; l'altra mano sul gomito.") },
  crossArmSeated: { frames: [[180,180,70,115,90,90,95,-90,95,-90,0,0,0,55,-75,0,-55,0,0,0,0,0,0,0,0.22]], from: [], position: 'seated', focus: ['shoulders'], intensity: 1, level: 1, sided: true, cue: c('Bring one straight arm across the chest and hug it in with the other forearm.', "Porta un braccio teso davanti al petto e tienilo vicino con l'altro avambraccio.") },
  threadNeedleP: { from: ['threadNeedle'], position: 'kneeling', focus: ['twists', 'shoulders'], intensity: 1.5, level: 1, sided: true, cue: c('From hands and knees slide one arm under the chest and rest the shoulder down.', 'Da quattro zampe fai scivolare un braccio sotto il petto e appoggia la spalla.') },
  saddleP: { from: ['saddle'], position: 'supine', focus: ['quads', 'hipFlexors'], intensity: 1.5, level: 1, cue: c('Recline only as far as the knees allow, the front of the thighs lengthening.', "Scendi indietro solo quanto permettono le ginocchia, allungando l'interno delle cosce.") },
  birdDog: { frames: [[105, 110, 0, 0, 0, 0, 0, -90, 0, -90], [100, 105, 88, 88, 0, 0, 0, -90, -86, -86]], from: ['catStretch'], position: 'kneeling', focus: ['core', 'lowerBack', 'balance'], intensity: 2.8, level: 1, sided: true, cue: c('Reach the opposite arm and leg long, hips level, then draw them in.', 'Allunga braccio e gamba opposti, anche allineate, poi riportali dentro.'), tags: ['wrist'] },
  cat: { from: ['catStretch'], position: 'kneeling', focus: ['spineMobility'], intensity: 1.5, level: 1, cue: c('Round the spine on the exhale and lengthen it on the inhale.', 'Arrotonda la colonna espirando e allungala inspirando.') },
  plank: { from: ['legPullFront'], position: 'armBalance', focus: ['core', 'shoulders'], intensity: 3.5, level: 2, cue: c('Long line from head to heels, belly drawn in, shoulders stable.', 'Linea lunga dalla testa ai talloni, pancia dentro, spalle stabili.'), tags: ['wrist'] },
  forearmPlank: { from: ['forearmPlank'], position: 'armBalance', focus: ['core', 'shoulders'], intensity: 3.3, level: 2, cue: c('On the forearms, press the floor away and keep the hips level.', 'Sugli avambracci, spingi via il pavimento e tieni le anche allineate.') },
  sidePlank: { from: ['sidePlank'], position: 'armBalance', focus: ['core', 'shoulders', 'twists'], intensity: 3.3, level: 2, sided: true, cue: c('Stack the hips and lift them, supporting arm strong.', 'Anche sovrapposte e sollevate, braccio d\'appoggio forte.') },
  saw: { from: ['saw'], position: 'seated', focus: ['twists', 'hamstrings'], intensity: 2.5, level: 2, sided: true, cue: c('Rotate toward one leg and reach past the foot, then restack the spine.', 'Ruota verso una gamba e allungati oltre il piede, poi riallinea la colonna.') },
  mermaid: { from: ['mermaid'], position: 'seated', focus: ['flexibility', 'shoulders'], intensity: 2, level: 1, sided: true, cue: c('Sit with legs to one side, reach long over the head into a side bend.', 'Seduto con le gambe da un lato, allungati sopra la testa in flessione laterale.') },
  spine: { from: ['spineStretch'], position: 'seated', focus: ['spineMobility', 'hamstrings'], intensity: 2, level: 1, cue: c('Sit tall, then peel forward from the head and restack the spine.', 'Siedi alto, poi arrotolati in avanti dalla testa e riallinea la colonna.') },
  seatedTwist: { from: ['seatedTwist'], position: 'seated', focus: ['twists', 'spineMobility'], intensity: 1.5, level: 1, sided: true, cue: c('Lengthen up, then rotate from the waist keeping both sit bones down.', 'Allungati verso l\'alto, poi ruota dalla vita con gli ischi a terra.') },
  seated: { from: ['easySeat'], position: 'seated', focus: ['neckUpperBack', 'shoulders'], intensity: 1, level: 1, cue: c('Sit tall and move slowly within an easy range.', 'Siedi alto e muoviti lentamente in un\'ampiezza facile.') },
  swan: { from: ['swan'], position: 'prone', focus: ['backbends', 'lowerBack'], intensity: 2.5, level: 1, cue: c('Face down, lengthen through the crown and lift the chest with the back muscles.', 'A pancia in giù, allunga dalla testa e solleva il petto con i muscoli della schiena.') },
  swim: { from: ['swimming'], position: 'prone', focus: ['lowerBack', 'shoulders', 'glutes'], intensity: 3, level: 2, cue: c('Lift opposite arm and leg, belly gently lifted off the mat.', 'Solleva braccio e gamba opposti, pancia leggermente staccata dal tappetino.') },
  prone: { frames: [[90, 92, -83, 65, -83, 65, -90, -90, -90, -90]], from: [], position: 'prone', focus: ['lowerBack'], intensity: 1, level: 1, cue: c('Rest on the belly and let the breath widen the back.', 'Riposa sulla pancia e lascia che il respiro allarghi la schiena.') },
  child: { from: ['child'], position: 'kneeling', focus: ['lowerBack'], intensity: 1, level: 1, cue: c('Hips back to the heels, arms long, forehead down, breathe into the back.', 'Bacino sui talloni, braccia lunghe, fronte giù, respira nella schiena.') },
  puppy: { from: ['child', 'tableTop'], position: 'kneeling', focus: ['shoulders', 'chestOpening'], intensity: 1.5, level: 1, cue: c('Hips over the knees, hands forward, let the chest soften down.', 'Anche sopra le ginocchia, mani avanti, lascia scendere il petto.') },
  stretch: { from: ['kneesToChest'], position: 'supine', focus: ['flexibility', 'lowerBack'], intensity: 1.2, level: 1, cue: c('Ease into the stretch and breathe slowly; no bouncing.', 'Entra piano nell\'allungamento e respira lento; niente molleggi.') },
  supineTwist: { from: ['supineTwist'], position: 'supine', focus: ['twists', 'lowerBack'], intensity: 1, level: 1, sided: true, cue: c('Knees to one side, shoulders heavy, breathe into the twist.', 'Ginocchia da un lato, spalle pesanti, respira nella torsione.') },
  kneesChest: { from: ['kneesToChest'], position: 'supine', focus: ['lowerBack'], intensity: 1, level: 1, cue: c('Hug the knees in and let the lower back soften.', 'Abbraccia le ginocchia e ammorbidisci la zona lombare.') },
  happyBaby: { from: ['happyBaby'], position: 'supine', focus: ['hipOpeners'], intensity: 1.2, level: 1, cue: c('Hold the feet, knees wide toward the armpits, rock gently.', 'Afferra i piedi, ginocchia larghe verso le ascelle, dondola piano.') },
  hipStretch: { from: ['pigeon'], position: 'seated', focus: ['hipOpeners', 'glutes'], intensity: 1.5, level: 1, sided: true, cue: c('Open the outer hip slowly, spine long.', 'Apri l\'esterno dell\'anca lentamente, colonna lunga.') },
  // back knee down under the hip, front leg straight with the heel on the mat, folding over it
  halfSplit: { frames: [[75, 60, 5, 5, 5, 5, 0, -90, 65, 65]], from: ['lowLunge'], position: 'kneeling', focus: ['hamstrings', 'flexibility'], intensity: 1.8, level: 1, sided: true, cue: c('Back knee down, front leg straight, hips back over the knee; fold over the front leg.', 'Ginocchio dietro a terra, gamba davanti tesa, anche indietro sopra il ginocchio; piegati sulla gamba davanti.') },
  // lying on the back, one foot on the floor, the other ankle crossed over that knee
  figureFour: { frames: [[-90, -92, 90, 90, 90, 90, 165, 90, 135, 45, 0, 0, 0, 0, 0, 0, 0, 0, 0, 52, -98]], from: ['pigeon'], position: 'supine', focus: ['hipOpeners', 'glutes'], intensity: 1.5, level: 1, sided: true, cue: c('On your back, ankle over the opposite knee, the foot flexed; let the knee open away from you.', 'Sulla schiena, caviglia sopra il ginocchio opposto, piede a martello; lascia aprire il ginocchio.') },
  lowLunge: { frames: [[185, 185, 178, 178, 175, 175, -25, -88, 88, 2]], from: ['lowLunge'], position: 'kneeling', focus: ['hipFlexors', 'quads'], intensity: 1.8, level: 1, sided: true, cue: c('Back knee down, hips forward to stretch the front of the hip.', 'Ginocchio dietro a terra, anche avanti per allungare l\'anca.'), tags: ['knee'] },
  fold: { from: ['seatedFold'], position: 'seated', focus: ['hamstrings', 'lowerBack'], intensity: 1.5, level: 1, cue: c('Lengthen on the inhale, fold a little further on the exhale.', 'Allungati inspirando, piegati un po\' di più espirando.') },
  downDog: { from: ['downDog'], position: 'inverted', focus: ['hamstrings', 'shoulders'], intensity: 2.5, level: 1, cue: c('Hips high, heels reaching down, press the floor away.', 'Anche alte, talloni verso il basso, spingi via il pavimento.'), tags: ['wrist'] },
  // hands behind under the shoulders, knees bent over the feet, hips lifted; the elbows bend back to dip
  reverseTable: { frames: [[-90, -118, 0, 0, 0, 0, 90, 0, 90, 0], [-80, -108, -40, 15, -40, 15, 98, 0, 98, 0]], from: ['tricepDips', 'bridge'], position: 'seated', focus: ['armStrength', 'glutes', 'shoulders'], intensity: 3, level: 2, cue: c('Hands behind, lift the hips level and lower with control.', 'Mani dietro, solleva le anche in linea e scendi con controllo.'), tags: ['wrist'] },
  standing: { from: ['tadasana', 'urdhvaHastasana'], position: 'standing', focus: ['shoulders', 'flexibility'], intensity: 1.2, level: 1, cue: c('Stand tall and reach long, breathing slowly.', 'In piedi alto, allungati e respira lento.') },
  legCircles: { from: ['legCircles'], position: 'supine', focus: ['hipOpeners', 'core'], intensity: 2.5, level: 1, sided: true, cue: c('Draw small circles with the leg while the pelvis stays perfectly still.', 'Disegna piccoli cerchi con la gamba mentre il bacino resta immobile.') },
};

// Variants keep the supports of the base exercise while the named limb moves.
const curlBack = F.seatedCurl.frames![1];
const tabletop = YOGA_BY_ID.tableTop.frames[0];
const feetDown = YOGA_BY_ID.yx_posizioneSupinaConGinocchiaPiegate.frames[0];
const legsUp = F.supineTabletop.frames![0];
const supineReach = [-90, -90, 180, 180, 180, 180, 180, 180, 180, 180];
// legs straight up and the trunk curled: drawn with the trunk at -108 the solver rolled the body
// onto the sacrum (trunk ~35° up, head dropping back); -96 lifts just the shoulder blades, chin tucked
const curledReach = [-96, -130, 155, 158, 155, 158, 170, 170, 170, 170, 8];
function sideLeg(angle: number, opening: number, shin = angle) {
  return [-90, -94, 78, 20, -135, 38, angle, shin, 94, 94, 0, opening, 1];
}

/** Lying on the left side, top (right) knee bent with the foot planted in front: the straight
 *  bottom (left) leg lifts towards the ceiling by `lift` degrees (inner-thigh work). */
const innerLeg = (lift: number) => [-90, -94, -135, 38, 78, 20, 94, 94, 150, 60, 0, 0, -1, 0, 0, 0, 0, 0, 0, -lift, -lift];
const fPlank = YOGA_BY_ID.forearmPlank?.frames[0] ?? [99, 99, 0, 90, 0, 90, -80, -80, -80, -80];
const hPlank = [114, 110, 0, 0, 0, 0, -66, -66, -66, -66];
const hug = [-90, -95, 140, 115, 140, 115, -145, 90, -145, 90, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -50, 0.75];
const hugWith = (i: number, v: number) => hug.map((x, k) => (k === i ? v : x));
const bridgeUp = [-45, -80, 90, 90, 90, 90, 100, -5, 100, -5, -6];
const spineTwist = (t: number) => [180, 180 + 0, -90, -90, 90, 90, 90, 90, 90, 90, 0, 0, 0, 0, 0, 0, 0, t * 0.6, 0, 0, 0, 0, t];
const seatedArmsUp = (t: number) => [180, 180, 178, 178, 178, 178, 95, -90, 95, -90, 0, 0, 0, 55, -75, 0, 0, t * 0.6, 0, 0, 0, 0, t, 0, 0.22];

const neckRoll = (turn: number, tilt: number) =>
  [114, 125, -36, 58, -36, 58, -90, -90, -90, -90, -4, 0, 0, 0, 0, 0, 0, turn, tilt];

const variations: Record<string, Family> = {
  // ── corrections from a name-by-name review: the figure now does what the name says ──
  "preparazione interno coscia sul fianco": { ...F.innerThigh, frames: [innerLeg(0)] },
  "sollevamento dell'interno coscia sul fianco": { ...F.innerThigh, frames: [innerLeg(0), innerLeg(28)] },
  "impulsi con l'interno coscia sul fianco": { ...F.innerThigh, frames: [innerLeg(12), innerLeg(24)] },
  "cerchi con l'interno coscia sul fianco": { ...F.innerThigh, frames: [innerLeg(12), [...innerLeg(18).slice(0, 6), 104, 104, ...innerLeg(18).slice(8)], innerLeg(24), [...innerLeg(18).slice(0, 6), 84, 84, ...innerLeg(18).slice(8)]] },
  'abbassamento delle ginocchia stando sugli avambracci': { ...F.forearmPlank, frames: [fPlank, [110, 106, 0, 90, 0, 90, -70, -150, -70, -150]], cue: c('From a forearm plank, lower both knees to the mat and lift them again, hips level.', 'Dalla panca sugli avambracci, appoggia le ginocchia al tappetino e risollevale, anche allineate.') },
  'sega in panca sugli avambracci': { ...F.forearmPlank, frames: [fPlank, [94, 96, -25, 75, -25, 75, -86, -86, -86, -86]], cue: c('In a forearm plank, rock the body forward and back over the toes, keeping one long line.', 'Nella panca sugli avambracci, dondola il corpo avanti e indietro sulle punte, in una linea lunga.') },
  'sega in panca': { ...F.plank, frames: [hPlank, [106, 104, -22, -22, -22, -22, -72, -72, -72, -72]], cue: c('In plank, rock the body forward and back over the toes, keeping one long line.', 'In panca, dondola il corpo avanti e indietro sulle punte, in una linea lunga.') },
  'piegamenti serrati sugli avambracci': { ...F.forearmPlank, frames: [fPlank, hPlank], cue: c('From the forearms press up to the hands one arm at a time, then lower back down.', 'Dagli avambracci sali sulle mani un braccio alla volta, poi torna giù.') },
  'estensione della schiena sulla pancia': { ...F.swan, from: ['swan'] },
  'cerchi con le ginocchia al petto': { ...F.kneesChest, frames: [hug, hugWith(15, 12), hugWith(6, -165).map((x, k) => (k === 8 ? -165 : x)), hugWith(15, -12)] },
  "da un lato all'altro abbracciando le ginocchia": { ...F.kneesChest, frames: [hugWith(15, 20), hugWith(15, -20)] },
  'testa a destra e sinistra abbracciando le ginocchia': { ...F.kneesChest, frames: [hugWith(17, 25), hugWith(17, -25)] },
  'stiramento di una gamba': { ...F.legStretch, from: ['singleLegStretch'] },
  'rotazione da seduti con le braccia in alto': { ...F.seatedTwist, sided: false, frames: [seatedArmsUp(40), seatedArmsUp(-40)] },
  'rotazione della schiena da seduti': { ...F.saw, sided: false, frames: [spineTwist(45), spineTwist(-45)], cue: c('Legs long, arms wide; twist from the waist to one side and the other, hips still.', 'Gambe lunghe, braccia aperte; ruota dalla vita da un lato e dall’altro, bacino fermo.') },
  'torsione spinale da seduti': { ...F.saw, sided: false, frames: [spineTwist(45), spineTwist(-45)], cue: c('Legs long, arms wide; twist from the waist to one side and the other, hips still.', 'Gambe lunghe, braccia aperte; ruota dalla vita da un lato e dall’altro, bacino fermo.') },
  'ponte con gamba sollevata': { ...F.bridge, sided: true, level: 2, frames: [bridgeUp, [-45, -80, 90, 90, 90, 90, 100, -5, 100, 100, -6]] },
  'ponte nella figura a quattro': { ...F.bridge, sided: true, frames: [[-90, -92, 88, 88, 88, 88, 165, 90, 135, 45, 0, 0, 0, 0, 0, 0, 0, 0, 0, 52, -98], [-50, -80, 90, 90, 90, 90, 160, 80, 100, -5, -6, 0, 0, 0, 0, 0, 0, 0, 0, 52, -98]] },
  'sollevamento dei talloni nel ponte': { ...F.bridge, frames: [bridgeUp, [-38, -78, 90, 90, 90, 90, 92, -20, 92, -20, -6]] },
  'crunch da supini con le gambe incrociate': { ...F.curl, frames: [[-90, -90, 125, 70, 125, 70, 180, 90, 180, 90], [-109, -123, 120, 120, 120, 120, 180, 90, 180, 90, 6]] },
  'gambe fuori e dentro in tavolo da supini': { ...F.supineMove, frames: [[-90, -90, 88, 88, 88, 88, 180, 90, 180, 90], [-90, -90, 88, 88, 88, 88, 135, 135, 135, 135]] },
  'tavolo obliquo da supini': { ...F.crissCross, from: ['crissCross'] },
  'sollevamento gamba in diagonale e abbassamento in tavolo': { ...F.quadruped, frames: [tabletop, [105, 110, 0, 0, 0, 0, -95, -95, 0, -90, 0, 0, 0, 0, 0, 0, 0, 0, 0, 25, 25]] },
  'cucciolo di reso': { ...F.puppy, frames: [[60, 62, 88, 88, 88, 88, 0, -90, 0, -90, -4]] },
  'allungamento delle gambe': { ...F.stretch, sided: true, frames: [[-90, -90, 150, 150, 150, 150, 90, 90, 178, 178]] },
  'stiramento laterale': { ...F.mermaid, from: ['seatedSideBend'] },
  'torsione con gambe estese da supini': { ...F.supineTwist, frames: [[-90, -98, -90, -90, -90, -90, 175, 175, 175, 175, 0, 0, 0, 0, 0, 100, 88]] },
  'rotazione del collo sulla pancia': { ...F.prone, frames: [neckRoll(-22, 8), neckRoll(0, 0), neckRoll(22, -8), neckRoll(0, 0)], cue: c('Keep the chest still and gently turn the head from side to side.', 'Tieni fermo il petto e gira dolcemente la testa da un lato all’altro.') },
  'preparazione posizione sul fianco': { ...F.sideLying, frames: [sideLeg(94, 0)] },
  'sollevamento e abbassamento sul fianco': { ...F.sideLying, frames: [sideLeg(94, 3), sideLeg(94, 66)] },
  'sollevamento della gamba con il piede a martello sul fianco': { ...F.sideLying, frames: [sideLeg(94, 3), sideLeg(94, 34)] },
  'cerchi con le gambe sul fianco': { ...F.legCircles, frames: [sideLeg(103, 17), sideLeg(94, 28), sideLeg(84, 17), sideLeg(94, 6)] },
  'fire hydrants sul fianco': { ...F.sideLying, frames: [sideLeg(116, 5, 58), sideLeg(116, 41, 58)] },
  'braccio alzato in tavolo': { ...F.birdDog, frames: [tabletop, [105, 110, 0, 0, 90, 90, 0, -90, 0, -90]], cue: c('Raise one arm, keeping both knees on the mat.', 'Alza un braccio tenendo entrambe le ginocchia sul tappetino.') },
  'curl da seduti con sollevamento di un braccio': { ...F.seatedCurl, sided: true, frames: [curlBack, [211, 190, 65, 70, 175, 175, 124, 26, 124, 26, 10]], cue: c('Keep the curl and lift one arm overhead.', 'Mantieni il busto inclinato e solleva un braccio sopra la testa.') },
  'curl da seduti con sollevamento di una gamba': { ...F.seatedCurl, sided: true, frames: [curlBack, [211, 190, 65, 70, 65, 70, 124, 26, 157, 89, 10]], cue: c('Keep the curl and lift one bent leg.', 'Mantieni il busto inclinato e solleva una gamba piegata.') },
  'curl da supini': { ...F.curl, frames: [feetDown, [-109, -123, 92, 92, 92, 92, ...feetDown.slice(6), 6]] },
  'curl da supini mani sulle cosce': { ...F.curl, frames: [[-90, -90, 125, 70, 125, 70, ...legsUp.slice(6)], [-109, -123, 120, 120, 120, 120, ...legsUp.slice(6), 6]] },
  'estensioni da supini': { ...F.curl, frames: [supineReach, curledReach] },
  'estensioni alternate da supini': { ...F.curl, frames: [supineReach, [-96, -128, 154, 155, 178, 178, 170, 170, 170, 170, 8, 0, 0, 0, 0, 0, 0, 14], supineReach, [-96, -128, 178, 178, 154, 155, 170, 170, 170, 170, 8, 0, 0, 0, 0, 0, 0, -14]] },
  'tocco del piede in tavolo da supini': { ...F.supineMove, sided: true, frames: [legsUp, [-90, -90, 88, 88, 88, 88, 180, 90, 139, 38]] },
  'sollevamento di una gamba da supini': { ...F.supineMove, sided: true, frames: [feetDown, [-90, -90, 88, 88, 88, 88, 154, 22, 180, 90]] },
  'calci con una gamba da supini': { ...F.supineMove, sided: true, frames: [[-90, -90, 88, 88, 88, 88, 90, 90, 90, 90], [-90, -90, 88, 88, 88, 88, 90, 90, 175, 175]] },
  'stesso braccio stessa gamba da supini': { ...F.supineMove, sided: true, frames: [[-90, -90, 180, 180, 180, 180, 180, 90, 180, 90], [-90, -90, 180, 180, -100, -100, 180, 90, 105, 105]] },
  'impulsi con le braccia sulla pancia': { ...F.swan, frames: [[103, 108, -83, -83, -83, -83, -90, -90, -90, -90], [103, 108, -101, -101, -101, -101, -90, -90, -90, -90]], cue: c('Keep the chest lifted and pulse the arms beside the hips.', 'Tieni il petto sollevato e muovi le braccia con piccoli impulsi accanto ai fianchi.') },
  'tavolo': { ...F.quadruped, sided: false, frames: [tabletop], cue: YOGA_BY_ID.tableTop.cue! },
  'piegamento con le gambe divaricate da seduti': { ...F.fold, from: ['yx_piegamentoConLeGambeDivaricateDaSeduti'] },
  'piegamento in angolo legato': { ...F.fold, from: ['butterfly'] },
  'cerchi con i fianchi': { ...F.cat, from: ['yx_cerchiConIFianchiATavolo'], cue: YOGA_BY_ID.yx_cerchiConIFianchiATavolo.cue! },
  "stiramento dell'anca": { ...F.quadruped, frames: [[101, 94, 3, 2, 3, 2, 0, -90, 40, -70, 0, 0, 0, 15, 10]], cue: F.hipStretch.cue },
  'mezza rana': { ...F.prone, sided: true, frames: [[90, 92, 85, 85, 85, 85, 75, -80, -90, -90, 0, 0, 0, 0, 0, 0, 0, 0, 0, 75, 58]], cue: F.hipStretch.cue },
  'lucertola': { ...F.lowLunge, frames: undefined, from: ['lizard'], cue: YOGA_BY_ID.lizard.cue! },
};

/** Names whose movement is specific: checked before every other rule. */
const SPECIFIC: [RegExp, string][] = [
  [/^posizione supina con ginocchia piegate$/i, 'bentKnees'],
  [/^stiramento mattutino$/i, 'morningStretch'],
  [/^tavolo da supini$/i, 'supineTabletop'],
  [/inclinazione della testa|rotazione del collo da seduti/i, 'neckTiltSeated'],
  [/rotazione della spalla da seduti/i, 'shoulderRollSeated'],
  [/retrazione scapolare/i, 'scapula'],
  [/cerchi con il corpo/i, 'torsoCircles'],
  [/gatto( e mucca)? da seduti/i, 'catCowSeated'],
  [/filo nella cruna/i, 'threadNeedleP'],
  [/figura a quattro da seduti/i, 'figureFourSeatedP'],
  [/ginocchio al tricipite/i, 'kneeToArmP'],
  [/inclinazione pelvica|orologio pelvico/i, 'pelvicTilt'],
  [/mezza sella reclinata|stiramento della coscia da supini/i, 'saddleP'],
  [/allungamento del polpaccio/i, 'downDog'],
  [/^stiramento del tricipite$/i, 'tricepStand'],
  [/^stiramento del braccio$/i, 'crossArmSeated'],
];

const RULES: [RegExp, string][] = [
  [/^cento$/i, 'hundred'],
  [/teaser/i, 'teaser'],
  [/allungamento di una gamba|stiramento di una gamba/i, 'legStretch'],
  [/criss cross/i, 'crissCross'],
  [/curl da seduti/i, 'seatedCurl'],
  [/curl|crunch/i, 'curl'],
  [/clamshell/i, 'clam'],
  [/interno coscia/i, 'innerThigh'],
  [/sul fianco/i, 'sideLying'],
  [/cerchi con le gambe/i, 'legCircles'],
  [/braccio e gamba opposta da supini|dead bug/i, 'deadBug'],
  [/bird dog|braccio alzato in tavolo|braccio e gamba opposta/i, 'birdDog'],
  [/fire hydrant/i, 'hydrant'],
  [/piegamenti della gamba in tavolo|impulsi con la gamba piegata|ginocchio al tricipite|sollevamento gamba in diagonale|piegamento serrato in tavolo/i, 'quadruped'],
  [/^gatto|dal tavolo al gatto/i, 'cat'],
  [/panca laterale/i, 'sidePlank'],
  [/avambracci/i, 'forearmPlank'],
  [/^panca|sega in panca/i, 'plank'],
  [/sega/i, 'saw'],
  [/sirena/i, 'mermaid'],
  [/spine stretch|^piegamento$/i, 'spine'],
  [/tavolo invertito|tricep dips/i, 'reverseTable'],
  [/cane in giù/i, 'downDog'],
  [/ponte/i, 'bridge'],
  [/pelvic|orologio pelvico/i, 'pelvic'],
  [/torsione.*supini/i, 'supineTwist'],
  [/torsione|rotazione della schiena|rotazione da seduti/i, 'seatedTwist'],
  [/estensione della schiena|impulsi con le braccia sulla pancia/i, 'swan'],
  [/sulla pancia|prona/i, 'prone'],
  [/bambino felice/i, 'happyBaby'],
  [/bambino/i, 'child'],
  [/cucciolo/i, 'puppy'],
  [/abbraccia le ginocchia|abbracciando le ginocchia|ginocchia al petto|da un lato all'altro/i, 'kneesChest'],
  [/figura a quattro/i, 'figureFour'],
  [/piccione|stiramento dell'anca|cerchi con i fianchi/i, 'hipStretch'],
  [/mezzo hanuman/i, 'halfSplit'],
  [/lucertola|mezza rana|stiramento della coscia|mezza sella/i, 'lowLunge'],
  [/piegamento (in avanti|con le gambe|in angolo)/i, 'fold'],
  [/mattutino|stiramento laterale|stiramento del braccio|stiramento del tricipite/i, 'standing'],
  [/da supini|supina|estensioni/i, 'supineMove'],
  [/tavolo/i, 'quadruped'],
  [/polpaccio|gambe/i, 'stretch'],
  [/seduti|seduta|collo|scapolare|cerchi con il corpo/i, 'seated'],
];

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '');
const slug = (s: string) => 'px_' + s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, ' ').trim().split(' ').map((w, i) => (i ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w.toLowerCase())).join('');
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function buildPilatesCatalog(core: Move[]): Move[] {
  const byId: Record<string, Move> = { ...YOGA_BY_ID, ...Object.fromEntries(core.map((m) => [m.id, m])) };
  const taken = new Set(core.flatMap((m) => [m.name.it, m.name.en].filter(Boolean).map((x) => norm(x!))));
  const out: Move[] = [];
  for (const raw of PILATES_CATALOG_NAMES) {
    if (taken.has(norm(raw))) continue;
    taken.add(norm(raw));
    const fam = variations[raw.toLowerCase()] ?? F[SPECIFIC.find(([re]) => re.test(raw))?.[1] ?? RULES.find(([re]) => re.test(raw))?.[1] ?? 'seated'];
    const tpl = fam.frames ? [fam.frames] : (fam.from.map((id) => byId[id]?.frames).filter(Boolean) as number[][][]);
    if (!tpl.length) continue;
    const s = raw.toLowerCase();
    let frames = tpl.length === 1 ? tpl[0] : tpl.map((f) => f[0]);
    const dynamic = /impulsi|cerchi|sollevamento|abbassamento|alternat|oscillazion|rotazione|tocco|fuori e dentro|da un lato/.test(s);
    if (!dynamic && !variations[s] && /preparazione|posizione|^tavolo$|^panca$|stiramento|sulla pancia/.test(s)) frames = [frames[0]];
    out.push({
      id: slug(raw),
      discipline: 'pilates',
      name: itName(cap(raw), PILATES_NAME_TR),
      cue: fam.cue,
      short: fam.cue,
      position: fam.position,
      level: (/con sollevamento|gamba sollevata|piedi uniti/.test(s) ? Math.max(fam.level, 2) : fam.level) as Move['level'],
      intensity: fam.intensity + (dynamic ? 0.3 : 0),
      met: Math.round((2.2 + fam.intensity * 0.6) * 10) / 10,
      focus: fam.focus,
      frames,
      bilateral: fam.sided || undefined,
      tags: fam.tags,
    });
  }
  return out;
}
