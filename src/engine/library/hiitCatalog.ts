/**
 * Extended HIIT catalog: every name in HIIT_CATALOG_NAMES becomes a Move.
 * Each exercise is classified by keywords into a movement family that supplies the
 * stick-figure animation (borrowed from an existing move), position, trained areas,
 * intensity and our own voice cue.
 */
import type { FocusArea, L10n, Move, MoveTag, Position } from '../types';
import { HIIT_CATALOG_NAMES } from './hiitCatalogNames';
import { YOGA_BY_ID } from './yoga';
import { HIIT_NAME_TR } from '../../i18n/catalog';

type Family = {
  /** move ids whose first frame becomes a keyframe; two or more = looping movement */
  from: string[];
  position: Position;
  focus: FocusArea[];
  intensity: number;
  met: number;
  level: 1 | 2 | 3;
  cue: L10n;
  tags?: MoveTag[];
  /** own keyframes instead of borrowing them from `from` */
  frames?: number[][];
  /** 90: the movement happens out to the sides, so the body faces the camera */
  facing?: 90;
};

/** Catalog exercises whose body faces the camera (lateral arm or leg work). */
export const CATALOG_FACING = new Set<string>();

// standing, arms by the sides; arms out to a T; arms overhead (faced to the camera: out to the sides)
const ARMS_LOW = [180, 180, 14, 10, 14, 10, -3, -3, 3, 3];
const ARMS_T = [180, 180, 90, 90, 90, 90, -3, -3, 3, 3];
const ARMS_UP = [180, 180, 165, 170, 165, 170, -3, -3, 3, 3];

const c = (en: string, it: string): L10n => ({ en, it });

// ── shared keyframes for the families below (checked exercise by exercise against the names) ──
const P = [114, 110, 0, 0, 0, 0, -66, -66, -66, -66]; // high plank
const FP = [99, 99, 0, 90, 0, 90, -80, -80, -80, -80]; // forearm plank
const SP = [114, 110, 180, 180, 0, 0, -66, -66, -66, -66]; // side plank, top arm up (faces the camera)
const FK = [110, 106, 0, 90, 0, 90, -70, -150, -70, -150]; // forearm plank on the knees
// side planks on the forearm (faces the camera: the forearm lies on the mat, out from the shoulder),
// on the feet or on the bottom knee with the shins bent back behind the body (figure[14] < 0)
const FSP = [110, 106, 180, 180, 0, 90, -70, -70, -70, -70];
const KSP = [106, 104, 180, 180, 0, 90, -75, -75, -75, -75, 0, 0, 0, 0, -95];
const RF = [-113, -122, 0, 0, 0, 0, 67, 67, 67, 67]; // face-up (reverse) plank
const SQ = [140, 150, 90, 90, 90, 90, 85, -10, 85, -10]; // bottom of a squat
const TK = [180, 180, 15, 45, 15, 45, 0, -90, 0, -90]; // tall kneeling, hands on the hips
const HIPS = [180, 180, 14, 10, 14, 10, 0, 0, 0, 0]; // standing tall, arms relaxed by the sides
/** Copy of a frame with some indices set (figure[13] legs apart, [16] arms out, [26] up on the toes…). */
const w = (f: number[], set: Record<number, number>) => {
  const o = [...f];
  for (const [k, v] of Object.entries(set)) {
    while (o.length <= +k) o.push(0);
    o[+k] = v;
  }
  return o;
};

const FAMILIES: Record<string, Family> = {
  stretchHam: { from: ['uttanasana'], position: 'standing', focus: ['hamstrings', 'flexibility'], intensity: 1.5, met: 2.5, level: 1, cue: c('Fold forward from the hips with soft knees and let the back of the legs lengthen.', 'Piegati in avanti dalle anche con le ginocchia morbide e lascia allungare la parte posteriore delle gambe.') },
  stretchQuad: { frames: [[185, 185, 178, 178, 175, 175, -25, -88, 88, 2]], from: ['lowLunge'], position: 'kneeling', focus: ['quads', 'hipFlexors', 'flexibility'], intensity: 1.5, met: 2.5, level: 1, cue: c('Open the front of the thigh and hip; keep the pelvis tucked and breathe slowly.', 'Apri la parte anteriore della coscia e dell\'anca; bacino in retroversione e respira lento.'), tags: ['knee'] },
  butterflyStretch: { from: ['boundAngle'], position: 'seated', focus: ['hipOpeners'], intensity: 1.5, met: 2.3, level: 1, cue: c('Soles of the feet together, knees falling open, spine tall.', 'Piante dei piedi unite, ginocchia aperte e schiena lunga.') },
  squatStretch: { from: ['malasana'], position: 'standing', focus: ['hipOpeners', 'flexibility'], intensity: 1.5, met: 2.5, level: 1, cue: c('Wide stance, toes out, knees track over the toes as you sink and rise.', 'Gambe larghe, punte in fuori, porta le ginocchia in linea con i piedi.') },
  figureFourStretch: { from: ['yx_figuraAQuattroDaSupini'], position: 'supine', focus: ['hipOpeners', 'glutes'], intensity: 1.5, met: 2.3, level: 1, cue: c('Ankle over the opposite knee, draw the legs in and keep the foot flexed.', 'Caviglia sul ginocchio opposto, avvicina le gambe tenendo il piede a martello.') },
  stretchHip: { from: ['pigeon'], position: 'seated', focus: ['hipOpeners', 'glutes', 'flexibility'], intensity: 1.5, met: 2.5, level: 1, cue: c('Ease into the hip, keep the spine long and let the outer hip soften.', 'Entra piano nell\'anca, colonna lunga, lascia ammorbidire l\'esterno dell\'anca.') },
  stretchSide: { from: ['tadasana', 'reverseWarrior'], facing: 90, position: 'standing', focus: ['flexibility', 'spineMobility'], intensity: 1.5, met: 2.5, level: 1, cue: c('Reach long through the side of the body, ribs lifting away from the hips.', 'Allungati lungo il fianco, le costole si allontanano dalle anche.') },
  // sitting cross-legged, one arm overhead with the hand down between the shoulder blades, the other on the elbow
  stretchTricep: { frames: [[180, 175, 165, -110, 176, -10, 95, -90, 95, -90, 0, 0, 0, 55, -75, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.22]], from: [], position: 'seated', focus: ['shoulders', 'armStrength'], intensity: 1.3, met: 2.3, level: 1, cue: c('One arm up, bend the elbow and drop the hand between the shoulder blades; the other hand rests on the elbow.', "Un braccio in alto, piega il gomito e porta la mano tra le scapole; l'altra mano sul gomito.") },
  // low lunge, back knee down, arms opened wide and the chest turned over the front thigh
  stretchLungeTwist: { frames: [[182, 182, 90, 90, 90, 90, -25, -88, 88, 2, 0, 0, 0, 0, 0, 0, 85, 60, 0, 0, 0, 85, 65, 0, 0]], from: [], position: 'kneeling', focus: ['twists', 'hipFlexors', 'spineMobility'], intensity: 1.6, met: 2.5, level: 1, cue: c('Back knee down, open the arms and turn the chest toward the front leg, hips square.', 'Ginocchio dietro a terra, apri le braccia e ruota il petto verso la gamba davanti, anche dritte.'), tags: ['knee'] },
  stretchUpper: { from: ['tadasana'], position: 'standing', focus: ['shoulders', 'chestOpening', 'neckUpperBack'], intensity: 1.5, met: 2.5, level: 1, cue: c('Relax the shoulders down, breathe into the stretch and keep the neck long.', 'Spalle rilassate in basso, respira nell\'allungamento e collo lungo.') },
  seatedWideFold: { from: ['yx_piegamentoConLeGambeDivaricateDaSeduti'], position: 'seated', focus: ['hamstrings', 'hipOpeners'], intensity: 1.5, met: 2.3, level: 1, cue: c('Legs long, lengthen the spine on the inhale and fold a little deeper on the exhale.', 'Allunga la schiena inspirando e piegati in avanti espirando.') },
  stretchSeated: { from: ['seatedFold'], position: 'seated', focus: ['hamstrings', 'lowerBack', 'flexibility'], intensity: 1.5, met: 2.3, level: 1, cue: c('Sit tall, then fold forward from the hips without forcing.', 'Siedi alto, poi piegati in avanti dalle anche senza forzare.') },
  stretchTwist: { from: ['supineTwist'], position: 'supine', focus: ['twists', 'spineMobility', 'lowerBack'], intensity: 1.5, met: 2.3, level: 1, cue: c('Let the knees fall to one side and keep both shoulders heavy.', 'Lascia cadere le ginocchia da un lato e tieni entrambe le spalle pesanti.') },
  stretchBack: { from: ['cobra'], position: 'prone', focus: ['backbends', 'chestOpening'], intensity: 1.8, met: 2.5, level: 1, cue: c('Press the hands down, lift the chest gently and keep the shoulders away from the ears.', 'Premi le mani, solleva il petto con dolcezza e allontana le spalle dalle orecchie.') },
  stretchKnees: { from: ['kneesToChest'], position: 'supine', focus: ['lowerBack', 'hipOpeners'], intensity: 1.3, met: 2.2, level: 1, cue: c('Hug the knee in and let the lower back release into the floor.', 'Abbraccia il ginocchio e lascia che la zona lombare si rilassi sul pavimento.') },
  stretchCalf: { from: ['downDog'], position: 'inverted', focus: ['hamstrings', 'flexibility'], intensity: 1.8, met: 2.5, level: 1, cue: c('Press the heel toward the floor and lengthen the back of the lower leg.', 'Spingi il tallone verso terra e allunga il polpaccio.'), tags: ['wrist'] },
  fold: { from: ['prasarita'], position: 'standing', focus: ['hamstrings', 'flexibility'], intensity: 1.8, met: 2.5, level: 1, cue: c('Feet wide, hinge forward with a long spine and let the head hang.', 'Piedi larghi, piegati in avanti con la colonna lunga e lascia pendere la testa.') },
  // ---- specific families (each named exercise gets the movement it really is)
  kneeCross: { frames: [[180,180,150,-120,150,-120,0,0,0,0,0,0,0,0,0,0,70,0,0,0,0,-60,0,0,0.22],[172,178,150,-120,150,-120,0,0,100,-10,0,0,0,0,0,0,70,0,0,0,0,-60,28,0,0.22]], from: [], position: 'standing', focus: ['core', 'twists', 'hipFlexors'], intensity: 3.6, met: 5, level: 1, cue: c('Hands behind the head, lift one knee and turn the opposite elbow toward it.', 'Mani dietro la testa, solleva un ginocchio e porta il gomito opposto verso di esso.') },
  airplane: { frames: [[90,92,-55,-55,-55,-55,-90,-90,0,0,0,0,0,0,0,0,75,0,0,0,0,75,0,0,0]], from: [], position: 'standing', focus: ['balance', 'glutes', 'hamstrings'], intensity: 3.3, met: 4.5, level: 2, cue: c('Hinge on one leg, the other leg long behind, arms out like wings; hips level.', 'Inclinati su una gamba, l\'altra lunga dietro, braccia aperte come ali; anche in linea.') },
  halfLift: { from: ['ardhaUttanasana'], position: 'standing', focus: ['hamstrings', 'lowerBack'], intensity: 1.6, met: 2.5, level: 1, cue: c('Hands on the shins, lengthen the spine forward with a flat back.', 'Mani sugli stinchi, allunga la colonna in avanti con la schiena piatta.') },
  neckStand: { frames: [[180,180,10,0,-10,0,0,0,0,0,0,0,0,0,0,0,0,0,30,0,0,0,0,0,0.22],[180,180,10,0,-10,0,0,0,0,0,0,0,0,0,0,0,0,0,-30,0,0,0,0,0,0.22]], from: [], position: 'standing', focus: ['neckUpperBack'], intensity: 1, met: 2, level: 1, cue: c('Shoulders down, let the ear sink toward one shoulder, then the other.', 'Spalle basse, lascia scendere l\'orecchio verso una spalla, poi verso l\'altra.') },
  handsBehindStand: { frames: [[182,192,-38,-38,-38,-38,0,0,0,0,0,0,0,0,0,0,-8,0,0,0,0,0,0,0,0.22]], from: [], position: 'standing', focus: ['chestOpening', 'shoulders'], intensity: 1.2, met: 2.2, level: 1, cue: c('Interlace the hands behind the back, draw the shoulders back and lift the chest.', 'Intreccia le mani dietro la schiena, porta indietro le spalle e solleva il petto.') },
  supineArms: { frames: [[-90,-90,-95,-95,-95,-95,90,90,90,90]], from: [], position: 'supine', focus: ['shoulders', 'chestOpening'], intensity: 1, met: 2, level: 1, cue: c('Lying on the back, reach the arms overhead along the floor and lengthen.', 'Sdraiato sulla schiena, porta le braccia sopra la testa lungo il pavimento e allungati.') },
  squatReach: { frames: [[140,150,170,170,170,170,85,-10,85,-10]], from: [], position: 'standing', focus: ['legStrength', 'shoulders'], intensity: 3.4, met: 4.5, level: 1, cue: c('Sit low in the squat and reach both arms up, chest lifted.', 'Scendi in squat e allunga entrambe le braccia in alto, petto sollevato.') },
  seatedLegRaise: { frames: [[180,180,-15,0,-15,0,90,90,90,90],[176,180,-15,0,-15,0,90,90,128,128]], from: [], position: 'seated', focus: ['core', 'hipFlexors'], intensity: 2.8, met: 3.5, level: 1, cue: c('Sit tall with the hands behind the hips; lift one straight leg and lower it with control.', 'Siedi alto con le mani dietro le anche; solleva una gamba tesa e abbassala con controllo.') },
  standSideLift: { frames: [[180,180,10,10,10,10,-3,-3,3,3],[178,178,20,20,20,20,-3,-3,42,42]], from: [], facing: 90, position: 'standing', focus: ['glutes', 'balance'], intensity: 3, met: 4, level: 1, cue: c('Stand tall on one leg and lift the other straight out to the side without leaning.', 'In piedi su una gamba, solleva l\'altra tesa di lato senza inclinarti.') },
  standKickback: { frames: [[180,180,10,0,-10,0,0,0,0,0],[165,170,30,60,30,60,0,0,-42,-42]], from: [], position: 'standing', focus: ['glutes', 'hamstrings'], intensity: 3.4, met: 4.5, level: 1, cue: c('Lean slightly forward and press one straight leg back, squeezing the glute.', 'Inclinati leggermente in avanti e spingi indietro una gamba tesa, stringendo il gluteo.') },
  armCurl: { frames: [[180,180,10,0,-10,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],[180,180,0,150,0,150,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1]], from: [], position: 'standing', focus: ['armStrength'], intensity: 2.6, met: 3.5, level: 1, cue: c('Elbows close to the sides, curl the hands up to the shoulders and lower slowly.', 'Gomiti vicini ai fianchi, porta le mani alle spalle piegando i gomiti e scendi lentamente.') },
  standBackbend: { frames: [[180,180,10,0,-10,0,0,0,0,0],[198,212,175,175,175,175,6,4,6,4]], from: [], position: 'standing', focus: ['backbends', 'chestOpening'], intensity: 1.6, met: 2.5, level: 1, cue: c('Hands up, lift the chest and lean back gently, pressing the hips forward.', 'Braccia in alto, solleva il petto e inclinati indietro con dolcezza, spingendo le anche in avanti.') },
  halfSplitH: { frames: [[70,55,0,0,0,0,0,-90,60,60]], from: [], position: 'kneeling', focus: ['hamstrings', 'flexibility'], intensity: 1.5, met: 2.3, level: 1, cue: c('Back knee down, front leg straight; hips back over the knee and fold forward.', 'Ginocchio dietro a terra, gamba davanti tesa; anche indietro e piegati in avanti.'), tags: ['knee'] },
  standKneeHug: { frames: [[180, 180, 40, 65, 40, 65, 0, 0, 140, -20, 0, 0, 0, 0, 0, 0, -12, 0, 0, 0, 0, -40, 0, -50, 0.75]], from: [], position: 'standing', focus: ['glutes', 'balance', 'lowerBack'], intensity: 1.3, met: 2.3, level: 1, cue: c('Standing tall, hug one knee to the chest and keep the standing leg strong.', 'In piedi, abbraccia un ginocchio al petto e tieni forte la gamba d\'appoggio.') },
  standQuad: { frames: [[180,180,15,5,-18,-12,0,0,0,-170,0,0,0,0,0,0,0,0,0,0,0,0,0,-20,0.55]], from: [], position: 'standing', focus: ['quads', 'balance'], intensity: 1.3, met: 2.3, level: 1, cue: c('Hold the foot behind you, knees together, and stand tall; the other arm out for balance.', 'Tieni il piede dietro di te, ginocchia vicine, e resta alto; l\'altro braccio aperto per l\'equilibrio.') },
  seatedTwistH: { from: ['seatedTwist'], position: 'seated', focus: ['twists', 'spineMobility'], intensity: 1.4, met: 2.3, level: 1, cue: c('Sit tall, one knee up; hug it and turn the chest toward the hand behind you.', 'Siedi alto, un ginocchio piegato; abbraccialo e ruota il petto verso la mano dietro.') },
  wideFoldTwist: { frames: [[68,70,170,175,-27,4,4,-3,4,-3,5,0,0,35,35,0,0,15,0,0,0,0,55]], from: [], position: 'standing', focus: ['hamstrings', 'twists'], intensity: 1.8, met: 2.6, level: 1, cue: c('Feet wide, fold forward, one hand down and the other reaching up as the chest turns.', 'Piedi larghi, piegati in avanti, una mano a terra e l\'altra verso l\'alto mentre il petto ruota.') },
  birdDogH: { frames: [[105, 110, 0, 0, 0, 0, 0, -90, 0, -90], [100, 105, 88, 88, 0, 0, 0, -90, -86, -86]], from: [], position: 'kneeling', focus: ['core', 'lowerBack', 'balance'], intensity: 2.8, met: 3.8, level: 1, cue: c('From hands and knees reach one arm forward and the opposite leg back, level with the trunk.', 'A quattro zampe allunga un braccio in avanti e la gamba opposta indietro, in linea con il busto.') },
  pyramidH: { from: ['pyramid'], position: 'standing', focus: ['hamstrings', 'flexibility'], intensity: 1.6, met: 2.4, level: 1, cue: c('Feet staggered, both legs straight, fold over the front leg with a long spine.', 'Piedi sfalsati, gambe tese, piegati sulla gamba davanti con la colonna lunga.') },
  seatedSideH: { from: ['seatedSideBend'], position: 'seated', focus: ['flexibility', 'shoulders'], intensity: 1.2, met: 2.2, level: 1, cue: c('Sit tall, reach one arm up and over, both sit bones grounded.', 'Siedi alto, porta un braccio in alto e di lato, ischi ben radicati.') },
  armsSide: { from: [], frames: [ARMS_LOW, ARMS_T], facing: 90, position: 'standing', focus: ['shoulders', 'armStrength'], intensity: 2.8, met: 4, level: 1, cue: c('Stand tall, brace the core and lift the arms out to the sides with control.', 'In piedi alto, addome attivo, solleva le braccia lateralmente con controllo.') },
  angel: { from: [], frames: [ARMS_LOW, ARMS_UP], facing: 90, position: 'standing', focus: ['shoulders', 'chestOpening', 'neckUpperBack'], intensity: 2.5, met: 3.5, level: 1, cue: c('Sweep the arms out to the sides and up overhead like wings, then lower them slowly.', 'Porta le braccia lateralmente e sopra la testa come ali, poi abbassale lentamente.') },
  reversePlank: { from: [], frames: [[-113, -122, 0, 0, 0, 0, 67, 67, 67, 67]], position: 'seated', focus: ['armStrength', 'shoulders', 'glutes', 'core'], intensity: 3.8, met: 5, level: 2, cue: c('Hands behind under the shoulders, fingers toward the feet; lift the hips until the body is one straight line.', 'Mani dietro sotto le spalle, dita verso i piedi; solleva le anche finché il corpo è una linea dritta.'), tags: ['wrist'] },
  arms: { from: ['tadasana', 'urdhvaHastasana'], position: 'standing', focus: ['shoulders', 'armStrength'], intensity: 2.8, met: 4, level: 1, cue: c('Stand tall, brace the core and move the arms with control through the full range.', 'In piedi alto, addome attivo, muovi le braccia con controllo per tutta l\'ampiezza.') },
  // boxing guard on soft knees: one fist drives forward while the other stays by the chin, then they swap
  punch: { frames: [[176, 178, 88, 90, 20, 150, 22, -10, 10, -16, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1], [176, 178, 20, 150, 88, 90, 22, -10, 10, -16, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]], from: [], position: 'standing', focus: ['shoulders', 'armStrength', 'core'], intensity: 3.8, met: 6, level: 1, cue: c('Soft knees, fists by the chin, punch fast and pull back just as quickly.', 'Ginocchia morbide, pugni al mento, colpisci veloce e richiama altrettanto rapido.') },
  calf: { from: ['tadasana', 'urdhvaHastasana'], position: 'standing', focus: ['legStrength', 'balance'], intensity: 2.8, met: 4, level: 1, cue: c('Rise onto the balls of the feet, pause at the top and lower slowly.', 'Sali sulle punte, fermati in alto e scendi lentamente.') },
  balance: { from: ['tadasana', 'warrior3'], position: 'standing', focus: ['balance', 'glutes', 'hamstrings'], intensity: 3.3, met: 4.5, level: 2, cue: c('Find a steady point to look at, hinge on one leg and keep the hips level.', 'Fissa un punto, inclinati su una gamba e tieni le anche allineate.') },
  // squat with the hands planted, then a hop that kicks both heels up behind, hips over the hands
  bunnyKick: { frames: [[109, 117, 0, 0, 0, 0, 103, -22, 103, -22, 0, 0, 0, 19, 8], [70, 85, 0, 0, 0, 0, -20, -110, -20, -110]], from: [], position: 'armBalance', focus: ['core', 'armStrength', 'legStrength'], intensity: 4.5, met: 7, level: 2, cue: c('Squat with the hands planted under the shoulders, then hop the hips up and kick the heels toward the glutes. Land softly back in the squat.', 'Accovacciati con le mani a terra sotto le spalle, poi salta portando le anche in alto e i talloni verso i glutei. Atterra morbido di nuovo nello squat.'), tags: ['jump', 'wrist'] },
  kick: { from: ['tadasana', 'highKnees'], position: 'standing', focus: ['legStrength', 'core', 'hipFlexors'], intensity: 3.8, met: 6, level: 1, cue: c('Stand tall, kick with control and bring the leg back without leaning.', 'Busto alto, calcia con controllo e riporta la gamba senza inclinarti.') },
  legLiftStanding: { from: ['tadasana', 'tree'], position: 'standing', focus: ['glutes', 'balance'], intensity: 3, met: 4, level: 1, cue: c('Shift weight to the standing leg and lift the other leg without tipping the torso.', 'Sposta il peso sulla gamba d\'appoggio e solleva l\'altra senza inclinare il busto.') },
  squat: { from: ['squat'], position: 'standing', focus: ['legStrength', 'glutes', 'quads'], intensity: 3.6, met: 5, level: 1, cue: c('Feet hip-width, hips back and down, chest up, drive through the heels to stand.', 'Piedi alla larghezza delle anche, anche indietro e giù, petto alto, spingi sui talloni per risalire.') },
  sumo: { frames: [[176, 178, 35, 125, 35, 125, 0, 0, 0, 0, 0, 0, 0, 20, 20], [146, 160, 45, 132, 45, 132, 79, -13, 79, -13, 0, 0, 0, 35, 12]], from: [], position: 'standing', focus: ['glutes', 'quads', 'hipOpeners'], intensity: 3.6, met: 5, level: 1, cue: c('Wide stance, toes out, knees track over the toes as you sink and rise.', 'Gambe larghe, punte in fuori, ginocchia sopra le punte mentre scendi e risali.') },
  squatHold: { from: ['wallSit'], position: 'standing', focus: ['quads', 'legStrength', 'glutes'], intensity: 3.5, met: 4.5, level: 1, cue: c('Sit low and hold; weight in the heels, chest proud, breathe steadily.', 'Resta in basso e mantieni; peso sui talloni, petto aperto, respira regolare.') },
  jumpSquat: { from: ['jumpSquat'], position: 'standing', focus: ['legStrength', 'glutes'], intensity: 5, met: 9, level: 3, cue: c('Squat down, explode up and land softly through the whole foot.', 'Scendi in squat, esplodi verso l\'alto e atterra morbido su tutto il piede.'), tags: ['jump', 'knee'] },
  lunge: { from: ['lunges'], position: 'standing', focus: ['legStrength', 'quads', 'glutes', 'balance'], intensity: 3.8, met: 6, level: 1, cue: c('Step long, lower until both knees bend to about ninety degrees, push back up.', 'Fai un passo lungo, scendi finché le ginocchia sono a circa novanta gradi e risali.'), tags: ['knee'] },
  // facing the camera: the hips sit over one bent knee, the other leg long to the side, then the other way
  sideLunge: { frames: [[176, 180, 12, 25, -12, -25, 50, -30, -35, -35], [184, 180, 12, 25, -12, -25, 35, 35, -50, 30]], from: [], facing: 90, position: 'standing', focus: ['legStrength', 'glutes', 'hipOpeners'], intensity: 3.8, met: 6, level: 1, cue: c('Step out wide, sit back into one hip with the other leg straight, then push back.', 'Fai un passo laterale ampio, siedi su un\'anca con l\'altra gamba tesa, poi spingi per tornare.'), tags: ['knee'] },
  // standing, then the back leg crosses behind on a diagonal and both knees bend (curtsy)
  curtsey: { frames: [[180, 180, 10, 0, -10, 0, 0, 0, 0, 0], [178, 178, 20, 60, 20, 60, -28, -88, 78, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, -28, 0]], from: ['lunges', 'tadasana'], position: 'standing', focus: ['glutes', 'legStrength', 'balance'], intensity: 3.8, met: 6, level: 2, cue: c('Cross one leg behind on a diagonal, lower with control and stand tall again.', 'Incrocia una gamba dietro in diagonale, scendi con controllo e torna in piedi.'), tags: ['knee'] },
  jack: { from: ['jumpingJacks'], facing: 90, position: 'standing', focus: ['legStrength', 'shoulders'], intensity: 4, met: 8, level: 1, cue: c('Jump the feet out as the arms rise, back in as they lower, light on the feet.', 'Salta aprendo i piedi mentre alzi le braccia, chiudi mentre le abbassi, leggero sui piedi.'), tags: ['jump'] },
  run: { from: ['highKnees'], position: 'standing', focus: ['legStrength', 'core', 'hipFlexors'], intensity: 4.6, met: 8.5, level: 1, cue: c('Drive the knees up quickly, stay on the balls of the feet and pump the arms.', 'Porta su le ginocchia velocemente, resta sulle punte e accompagna con le braccia.') },
  buttKick: { from: ['buttKicks'], position: 'standing', focus: ['quads', 'legStrength'], intensity: 4.2, met: 8, level: 1, cue: c('Kick the heels toward the glutes in a quick rhythm, staying light.', 'Calcia i talloni verso i glutei con ritmo veloce, restando leggero.') },
  skater: { from: ['skaters'], position: 'standing', focus: ['legStrength', 'glutes', 'balance'], intensity: 4.5, met: 7, level: 2, cue: c('Bound side to side, land softly on one leg and let the other swing behind.', 'Salta da un lato all\'altro, atterra morbido su una gamba e lascia l\'altra dietro.'), tags: ['jump'] },
  burpee: { from: ['burpee'], position: 'standing', focus: ['core', 'legStrength', 'armStrength'], intensity: 5, met: 10, level: 3, cue: c('Hands down, step or jump back to plank, return the feet and stand or jump up.', 'Mani a terra, passa in plank, riporta i piedi e torna in piedi o salta.'), tags: ['jump', 'wrist'] },
  walkout: { from: ['uttanasana', 'plank'], position: 'armBalance', focus: ['core', 'shoulders', 'hamstrings'], intensity: 3.8, met: 6, level: 1, cue: c('Fold down, walk the hands out to plank, then walk them back and roll up.', 'Piegati, cammina con le mani fino al plank, poi torna indietro e risali.'), tags: ['wrist'] },
  pushup: { from: ['pushUp'], position: 'armBalance', focus: ['armStrength', 'chestOpening', 'core'], intensity: 4.3, met: 7, level: 2, cue: c('Hands under the shoulders, body in one line, lower the chest and press away.', 'Mani sotto le spalle, corpo in linea, abbassa il petto e spingi via il pavimento.'), tags: ['wrist'] },
  // push-up from the knees: knees down, one line from knees to head, the chest lowers between the hands
  // knees on the mat: trunk and thighs one line sloping from the shoulders down to the knees
  // (the plank's trunk angle with bent legs left the knees hanging above the floor)
  kneePushup: { frames: [[125, 121, 0, 0, 0, 0, -55, -119, -55, -119], [115, 111, -60, 0, -60, 0, -65, -124, -65, -124]], from: ['pushUp'], position: 'kneeling', focus: ['armStrength', 'chestOpening'], intensity: 3.5, met: 5, level: 1, cue: c('From the knees, keep hips in line with the shoulders, lower and press up.', 'Dalle ginocchia, anche allineate alle spalle, scendi e spingi su.'), tags: ['wrist'] },
  plank: { frames: [P, [114, 110, 0, 0, 150, -150, -66, -66, -66, -66]], from: [], position: 'armBalance', focus: ['core', 'shoulders'], intensity: 4, met: 5.5, level: 2, cue: c('Strong plank: shoulders over wrists, belly in, glutes engaged, hips steady.', 'Plank solido: spalle sopra i polsi, pancia dentro, glutei attivi, anche ferme.'), tags: ['wrist'] },
  forearmPlank: { from: ['forearmPlank'], position: 'armBalance', focus: ['core', 'shoulders'], intensity: 3.8, met: 5, level: 2, cue: c('On the forearms, elbows under shoulders, keep a long line from head to heels.', 'Sugli avambracci, gomiti sotto le spalle, linea lunga dalla testa ai talloni.') },
  // plank on the knees, held (the push-up frames, first one only when held)
  alternatingPlankReach: { frames: [[114,110,0,0,0,0,-66,-66,-66,-66], [114,110,0,0,92,92,-66,-66,-66,-66], [114,110,0,0,0,0,-66,-66,-66,-66], [114,110,92,92,0,0,-66,-66,-66,-66]], from: [], position: 'armBalance', focus: ['core', 'balance'], intensity: 3.5, met: 5, level: 2, tags: ['wrist'], cue: c('In plank, reach one arm forward and switch hands, keeping the hips level.', 'Dal plank, allunga un braccio in avanti e alterna i lati tenendo fermo il bacino.') },
  straightLegDrops: { frames: [[-105,-116,88,88,88,88,172,172,172,172], [-105,-116,88,88,88,88,139,139,139,139], [-105,-116,88,88,88,88,103,103,103,103]], from: [], position: 'supine', focus: ['core', 'hipFlexors'], intensity: 3.8, met: 4.5, level: 2, cue: c('Press the lower back into the floor and move the legs only as low as you can control.', 'Tieni la zona lombare sul tappetino e abbassa le gambe solo fin dove riesci a controllarle.') },
  kneePlank: { frames: [[125, 121, 0, 0, 0, 0, -55, -119, -55, -119], [115, 111, -60, 0, -60, 0, -65, -124, -65, -124]], from: ['tableTop', 'plank'], position: 'kneeling', focus: ['core', 'shoulders'], intensity: 3, met: 4, level: 1, cue: c('Knees down, hips in line, belly drawn in and shoulders stable.', 'Ginocchia a terra, anche in linea, pancia dentro e spalle stabili.'), tags: ['wrist'] },
  // the same side planks on the forearm, on the feet (fsp) or on the bottom knee (ksp): no wrist load
  fspHold: { frames: [FSP], facing: 90, from: [], position: 'armBalance', focus: ['core', 'shoulders', 'twists'], intensity: 3.8, met: 4.5, level: 2, cue: c('Stack the hips, lift them high and keep the supporting shoulder strong.', 'Anche sovrapposte, sollevale in alto e tieni forte la spalla d\'appoggio.') },
  fspDip: { frames: [FSP, [116, 112, 180, 180, 0, 90, -78, -78, -78, -78]], facing: 90, from: [], position: 'armBalance', focus: ['core', 'twists'], intensity: 3.8, met: 4.8, level: 2, cue: c('In side plank, lower the hips towards the mat and lift them high again.', 'In plank laterale, abbassa il bacino verso il tappetino e risollevalo in alto.') },
  fspReach: { frames: [FSP, [104, 100, 60, 60, 0, 90, -70, -70, -70, -70]], facing: 90, from: [], position: 'armBalance', focus: ['core', 'twists', 'shoulders'], intensity: 3.8, met: 4.8, level: 2, cue: c('In side plank, sweep the top arm under the body, then open it back to the sky.', 'In plank laterale, porta il braccio di sopra sotto il corpo, poi riaprilo verso il cielo.') },
  kspDip: { frames: [KSP, [113, 110, 180, 180, 0, 90, -80, -80, -80, -80, 0, 0, 0, 0, -95]], facing: 90, from: [], position: 'armBalance', focus: ['core', 'twists'], intensity: 3, met: 4, level: 1, cue: c('In side plank, lower the hips towards the mat and lift them high again.', 'In plank laterale, abbassa il bacino verso il tappetino e risollevalo in alto.'), tags: ['knee'] },
  // (the top knee stays down with the other: lifting it toward the elbow tipped the body off the forearm)
  kspCrunch: { frames: [KSP, [106, 104, 150, 30, 0, 90, -75, -75, -75, -75, 0, 0, 0, 0, -95]], facing: 90, from: [], position: 'armBalance', focus: ['core', 'twists'], intensity: 3.2, met: 4.2, level: 1, cue: c('In side plank, hand behind the head, crunch the top elbow down toward the hip, then reach long again.', 'In plank laterale, mano dietro la testa, porta il gomito di sopra verso l\'anca, poi torna ad allungarti.'), tags: ['knee'] },
  kspReach: { frames: [KSP, [100, 98, 60, 60, 0, 90, -75, -75, -75, -75, 0, 0, 0, 0, -95]], facing: 90, from: [], position: 'armBalance', focus: ['core', 'twists', 'shoulders'], intensity: 3, met: 4, level: 1, cue: c('In side plank, sweep the top arm under the body, then open it back to the sky.', 'In plank laterale, porta il braccio di sopra sotto il corpo, poi riaprilo verso il cielo.'), tags: ['knee'] },
  kspLeg: { frames: [KSP, [106, 104, 180, 180, 0, 90, -75, -75, -105, -105, 0, 0, 0, 0, -95]], facing: 90, from: [], position: 'armBalance', focus: ['core', 'glutes'], intensity: 3.2, met: 4.2, level: 1, cue: c('In side plank, lift the top leg long and lower it with control.', 'In plank laterale, solleva la gamba di sopra lunga e abbassala con controllo.'), tags: ['knee'] },
  sidePlank: { from: ['sidePlank'], position: 'armBalance', focus: ['core', 'shoulders', 'twists'], intensity: 4, met: 5, level: 2, cue: c('Stack the hips, lift them high and keep the supporting shoulder strong.', 'Anche sovrapposte, sollevale in alto e tieni forte la spalla d\'appoggio.') },
  climber: { from: ['mountainClimbers'], position: 'armBalance', focus: ['core', 'armStrength', 'hipFlexors'], intensity: 4.8, met: 8, level: 2, cue: c('From plank, drive the knees toward the chest one at a time, hips low.', 'Dal plank, porta le ginocchia al petto alternandole, anche basse.'), tags: ['wrist'] },
  bear: { from: ['tableTop', 'mountainClimbers'], position: 'kneeling', focus: ['core', 'shoulders', 'quads'], intensity: 4, met: 6, level: 2, cue: c('Knees hovering just off the floor, back flat; move without letting the hips rise.', 'Ginocchia sollevate di poco dal pavimento, schiena piatta; muoviti senza alzare le anche.'), tags: ['wrist'] },
  crab: { from: ['tricepDips'], position: 'seated', focus: ['armStrength', 'shoulders', 'glutes'], intensity: 3.8, met: 5, level: 2, cue: c('Hands behind, fingers forward, hips lifted; move with control, chest open.', 'Mani dietro, dita in avanti, anche sollevate; muoviti con controllo, petto aperto.'), tags: ['wrist'] },
  dip: { from: ['tricepDips'], position: 'seated', focus: ['armStrength', 'shoulders'], intensity: 3.8, met: 5, level: 2, cue: c('Bend the elbows straight back to lower, then press up through the palms.', 'Piega i gomiti dritti indietro per scendere, poi spingi sui palmi.'), tags: ['wrist'] },
  bridge: { from: ['gluteBridge'], position: 'supine', focus: ['glutes', 'lowerBack', 'hamstrings'], intensity: 3, met: 4, level: 1, cue: c('Feet close to the hips, press through the heels and lift the hips, squeeze at the top.', 'Piedi vicini alle anche, spingi sui talloni e solleva il bacino, stringi in alto.') },
  superman: { from: ['superman'], position: 'prone', focus: ['lowerBack', 'glutes', 'shoulders'], intensity: 3, met: 4, level: 1, cue: c('Face down, lift chest and limbs long and low, neck in line with the spine.', 'A pancia in giù, solleva petto e arti lunghi e bassi, collo in linea con la colonna.') },
  swimmer: { from: ['swimming'], position: 'prone', focus: ['lowerBack', 'shoulders', 'glutes'], intensity: 3.3, met: 4.5, level: 1, cue: c('Lift opposite arm and leg in a quick flutter while the belly stays lifted.', 'Alterna braccio e gamba opposti con un battito rapido, pancia sollevata.') },
  crunch: { from: ['crissCross', 'singleLegStretch'], position: 'supine', focus: ['core'], intensity: 3.5, met: 4.5, level: 1, cue: c('Curl the head and shoulders up, ribs toward the hips, and lower with control.', 'Solleva testa e spalle, costole verso le anche, e scendi con controllo.') },
  twistCrunch: { from: ['crissCross'], position: 'supine', focus: ['core', 'twists'], intensity: 3.8, met: 5, level: 1, cue: c('Rotate from the ribs, bringing the shoulder toward the opposite knee.', 'Ruota dalle costole portando la spalla verso il ginocchio opposto.') },
  situp: { from: ['rollUp'], position: 'supine', focus: ['core', 'spineMobility'], intensity: 3.8, met: 5, level: 2, cue: c('Roll up one vertebra at a time, reach forward, then roll back down slowly.', 'Sali una vertebra alla volta, allungati in avanti, poi torna giù lentamente.') },
  bicycle: { from: ['bicycle'], position: 'supine', focus: ['core', 'twists'], intensity: 4, met: 5.5, level: 2, cue: c('Elbow toward the opposite knee as the other leg extends, steady rhythm.', 'Gomito verso il ginocchio opposto mentre l\'altra gamba si distende, ritmo costante.') },
  russian: { from: ['russianTwist'], position: 'seated', focus: ['core', 'twists'], intensity: 4, met: 5, level: 2, cue: c('Lean back with a long spine and rotate the chest side to side.', 'Inclinati indietro con la colonna lunga e ruota il petto da un lato all\'altro.') },
  boat: { from: ['boat'], position: 'seated', focus: ['core', 'hipFlexors'], intensity: 3.8, met: 4.5, level: 2, cue: c('Balance on the sit bones, chest lifted, legs up; keep the back from rounding.', 'In equilibrio sugli ischi, petto alto, gambe sollevate; non arrotondare la schiena.') },
  legLower: { from: ['hundred', 'doubleLegStretch'], position: 'supine', focus: ['core', 'hipFlexors'], intensity: 3.8, met: 4.5, level: 2, cue: c('Press the lower back into the floor and move the legs only as low as you can control.', 'Schiaccia la zona lombare a terra e muovi le gambe solo finché le controlli.') },
  // on the back, arms up and shins level; the opposite arm and leg reach long, low
  deadBug: { frames: [[-90, -90, 180, 180, 180, 180, 180, 90, 180, 90], [-90, -90, -100, -100, 180, 180, 180, 90, 105, 105]], from: ['singleLegStretch'], position: 'supine', focus: ['core'], intensity: 3.3, met: 4, level: 1, cue: c('Arms up, knees over hips; extend opposite arm and leg without arching the back.', 'Braccia su, ginocchia sopra le anche; distendi braccio e gamba opposti senza inarcare.') },
  wiper: { from: ['supineTwist', 'hundred'], position: 'supine', focus: ['core', 'twists'], intensity: 3.6, met: 4.5, level: 2, cue: c('Legs together, tip them side to side with control while the shoulders stay down.', 'Gambe unite, portale da un lato all\'altro con controllo, spalle a terra.') },
  // hands and knees; one knee stays bent and drives the sole up toward the ceiling (donkey kick)
  // hands and knees; one bent knee lifts out to the side to hip height (fire hydrant)
  hydrant: { frames: [[105, 110, 0, 0, 0, 0, 0, -90, 0, -90], [105, 110, 0, 0, 0, 0, 0, -90, 0, -90, 0, 0, 0, 0, 0, 0, 0, 0, 0, 80, 0]], from: ['tableTop'], position: 'kneeling', focus: ['glutes', 'hipOpeners'], intensity: 3, met: 4, level: 1, cue: c('On hands and knees, lift one bent knee out to the side to hip height, keeping the hips level.', "A quattro zampe, solleva di lato un ginocchio piegato fino all'altezza dell'anca, bacino fermo.") },
  quadruped: { frames: [[105, 110, 0, 0, 0, 0, 0, -90, 0, -90], [103, 108, 0, 0, 0, 0, 0, -90, -88, 175]], from: ['tableTop', 'catCow'], position: 'kneeling', focus: ['glutes', 'core'], intensity: 3, met: 4, level: 1, cue: c('On hands and knees, back flat; move the leg from the hip without twisting.', 'A quattro zampe, schiena piatta; muovi la gamba dall\'anca senza ruotare.'), tags: ['knee', 'wrist'] },
  sideLying: { from: ['clam', 'sideKick'], position: 'supine', focus: ['glutes', 'hipOpeners'], intensity: 2.8, met: 3.8, level: 1, cue: c('Lying on your side, hips stacked; lift and lower the leg slowly.', 'Sdraiato su un fianco, anche sovrapposte; solleva e abbassa la gamba lentamente.') },
  threeLegDog: { from: ['threeLeggedDog'], position: 'inverted', focus: ['shoulders', 'hamstrings', 'balance'], intensity: 3.6, met: 5, level: 2, cue: c('From down dog, lift one leg high in line with the spine and keep the hips square.', 'Dal cane a testa in giù, solleva una gamba alta in linea con la schiena e tieni i fianchi paralleli.') },
  downDog: { from: ['downDog', 'plank'], position: 'inverted', focus: ['shoulders', 'hamstrings', 'core'], intensity: 3.5, met: 5, level: 2, cue: c('Hips high, press the floor away, then flow forward keeping the core engaged.', 'Anche alte, spingi via il pavimento, poi scorri in avanti con l\'addome attivo.'), tags: ['wrist'] },
  // planks that move: hands tap, feet step, the body turns, rocks or drops to the forearms
  plankJackH: { frames: [P, w(P, { 13: 16, 14: 16 })], from: [], position: 'armBalance', focus: ['core', 'shoulders', 'legStrength'], intensity: 4.2, met: 6.5, level: 2, cue: c('Hold a strong plank and step or hop the feet wide and back together, hips steady.', 'Mantieni una plank forte e porta i piedi larghi e di nuovo uniti, bacino fermo.'), tags: ['wrist'] },
  legPullH: { from: ['legPullFront'], position: 'armBalance', focus: ['core', 'glutes', 'shoulders'], intensity: 4, met: 5.5, level: 2, cue: c('From plank, lift one straight leg without tilting the hips, then switch.', 'Dalla plank, solleva una gamba tesa senza inclinare il bacino, poi alterna.'), tags: ['wrist'] },
  commando: { frames: [P, FP], from: [], position: 'armBalance', focus: ['core', 'armStrength', 'shoulders'], intensity: 4.5, met: 7, level: 2, cue: c('Lower from the hands to the forearms one arm at a time, then press back up; hips stay level.', 'Scendi dalle mani agli avambracci un braccio alla volta, poi risali; il bacino resta fermo.'), tags: ['wrist'] },
  plankRoll: { frames: [P, SP], from: [], position: 'armBalance', focus: ['core', 'twists', 'shoulders'], intensity: 4.3, met: 6, level: 2, cue: c('From plank, turn onto one hand into a side plank, top arm reaching up, then back to plank.', 'Dalla plank, ruota su una mano in plank laterale con il braccio in alto, poi torna in plank.'), tags: ['wrist'] },
  spDip: { frames: [SP, [124, 116, 180, 180, 0, 0, -74, -74, -74, -74]], facing: 90, from: [], position: 'armBalance', focus: ['core', 'twists'], intensity: 4, met: 5, level: 2, cue: c('In side plank, lower the hips towards the mat and lift them high again.', 'In plank laterale, abbassa il bacino verso il tappetino e risollevalo in alto.'), tags: ['wrist'] },
  spCrunch: { frames: [SP, [114, 110, 150, 30, 0, 0, -66, -66, -66, -66]], facing: 90, from: [], position: 'armBalance', focus: ['core', 'twists'], intensity: 4.2, met: 5.5, level: 2, cue: c('In side plank, hand behind the head, crunch the top elbow down toward the hip, then reach long again.', 'In plank laterale, mano dietro la testa, porta il gomito di sopra verso l\'anca, poi torna ad allungarti.'), tags: ['wrist'] },
  spReach: { frames: [SP, [106, 102, 60, 60, 0, 0, -66, -66, -66, -66]], facing: 90, from: [], position: 'armBalance', focus: ['core', 'twists', 'shoulders'], intensity: 4, met: 5, level: 2, cue: c('In side plank, sweep the top arm under the body, then open it back to the sky.', 'In plank laterale, porta il braccio di sopra sotto il corpo, poi riaprilo verso il cielo.'), tags: ['wrist'] },
  spLeg: { frames: [SP, [114, 110, 180, 180, 0, 0, -66, -66, -100, -100]], facing: 90, from: [], position: 'armBalance', focus: ['core', 'glutes'], intensity: 4.2, met: 5.5, level: 2, cue: c('In side plank, lift the top leg long and lower it with control.', 'In plank laterale, solleva la gamba di sopra lunga e abbassala con controllo.'), tags: ['wrist'] },
  fpJack: { frames: [FP, w(FP, { 13: 16, 14: 16 })], from: [], position: 'armBalance', focus: ['core', 'shoulders'], intensity: 4, met: 6, level: 2, cue: c('On the forearms, step or hop the feet wide and back in, hips level.', 'Sugli avambracci, porta i piedi larghi e di nuovo vicini, bacino in linea.') },
  fpLeg: { frames: [FP, [99, 99, 0, 90, 0, 90, -80, -80, -98, -98]], from: [], position: 'armBalance', focus: ['core', 'glutes'], intensity: 4, met: 5.5, level: 2, cue: c('On the forearms, lift one leg long behind you, then switch.', 'Sugli avambracci, solleva una gamba lunga dietro di te, poi alterna.') },
  fpArm: { frames: [FP, [99, 99, 0, 90, 90, 90, -80, -80, -80, -80]], from: [], position: 'armBalance', focus: ['core', 'shoulders'], intensity: 4, met: 5.5, level: 2, cue: c('On the forearms, reach one arm forward without rocking the hips, then switch.', "Sugli avambracci, allunga un braccio in avanti senza muovere il bacino, poi alterna.") },
  fpRock: { frames: [FP, [94, 96, -25, 75, -25, 75, -86, -86, -86, -86]], from: [], position: 'armBalance', focus: ['core', 'shoulders'], intensity: 3.9, met: 5, level: 2, cue: c('On the forearms, rock the whole body forward and back over the toes in one line.', 'Sugli avambracci, dondola tutto il corpo avanti e indietro sulle punte, in una linea.') },
  fpDolphin: { frames: [FP, [45, 30, 0, 90, 0, 90, -35, -35, -35, -35]], from: [], position: 'armBalance', focus: ['core', 'shoulders', 'hamstrings'], intensity: 4, met: 5.5, level: 2, cue: c('From forearm plank, lift the hips high into dolphin, then lower back to plank.', 'Dalla plank sugli avambracci, porta il bacino in alto nel delfino, poi torna in plank.') },
  fkHold: { frames: [FK], from: [], position: 'kneeling', focus: ['core', 'shoulders'], intensity: 3, met: 4, level: 1, cue: c('On the forearms and knees, one line from the knees to the head, belly drawn in.', 'Su avambracci e ginocchia, una linea dalle ginocchia alla testa, pancia dentro.') },
  fkArm: { frames: [FK, [110, 106, 0, 90, 90, 90, -70, -150, -70, -150]], from: [], position: 'kneeling', focus: ['core', 'shoulders'], intensity: 3.2, met: 4, level: 1, cue: c('On the forearms and knees, reach one arm forward, hips still, then switch.', 'Su avambracci e ginocchia, allunga un braccio in avanti, bacino fermo, poi alterna.') },
  fkLeg: { frames: [FK, [110, 106, 0, 90, 0, 90, -70, -150, -95, -95]], from: [], position: 'kneeling', focus: ['core', 'glutes'], intensity: 3.2, met: 4, level: 1, cue: c('On the forearms and knees, lift one leg long behind you, then switch.', 'Su avambracci e ginocchia, solleva una gamba lunga dietro di te, poi alterna.') },
  rfPlank: { frames: [RF, [-113, -122, 0, 0, 0, 0, 67, 67, 115, 115]], from: [], position: 'seated', focus: ['glutes', 'core', 'shoulders'], intensity: 3.8, met: 5, level: 2, cue: c('Face up on the forearms, hips lifted; kick one leg up, keeping the hips high.', 'A pancia in su sugli avambracci, bacino alto; calcia una gamba in alto tenendo su il bacino.') },
  calfRaise: { frames: [HIPS, w(HIPS, { 26: 1 })], from: [], position: 'standing', focus: ['legStrength', 'balance'], intensity: 2.6, met: 3.8, level: 1, cue: c('Rise high onto the balls of the feet, then lower the heels slowly.', 'Sali in alto sulle punte dei piedi, poi abbassa piano i talloni.') },
  calfSquat: { frames: [SQ, w(HIPS, { 26: 1 })], from: [], position: 'standing', focus: ['legStrength', 'glutes', 'balance'], intensity: 3.6, met: 5, level: 1, cue: c('Sit into a squat, then stand and rise up onto the toes.', 'Scendi in squat, poi sali in piedi e sulle punte.') },
  kneelSquat: { frames: [TK, [170, 175, 90, 90, 90, 90, 60, -90, 60, -90]], from: [], position: 'kneeling', focus: ['glutes', 'quads'], intensity: 3, met: 4, level: 1, cue: c('Kneeling tall, sit the hips back towards the heels and squeeze the glutes to rise.', 'In ginocchio alto, porta il bacino verso i talloni e strizza i glutei per risalire.'), tags: ['knee'] },
  kneelLean: { frames: [TK, [200, 195, 90, 90, 90, 90, 25, -90, 25, -90]], from: [], position: 'kneeling', focus: ['quads', 'core'], intensity: 3, met: 4, level: 2, cue: c('Kneeling tall, lean back in one line from knees to head, then return.', 'In ginocchio alto, inclinati indietro in una linea dalle ginocchia alla testa, poi torna su.'), tags: ['knee'] },
  frontKick: { frames: [HIPS, [180, 180, 14, 10, 14, 10, 0, 0, 85, 85]], from: [], position: 'standing', focus: ['legStrength', 'hipFlexors', 'balance'], intensity: 3.6, met: 5.5, level: 1, cue: c('Standing tall, swing one straight leg forward to hip height, then switch.', "In piedi, porta una gamba tesa in avanti all'altezza dell'anca, poi alterna.") },
  kneeNose: { frames: [[105, 110, 0, 0, 0, 0, 0, -90, -88, -88], [98, 95, 0, 0, 0, 0, 0, -90, 48, -105, 16]], from: [], position: 'kneeling', focus: ['core', 'glutes'], intensity: 3, met: 4, level: 1, cue: c('From all fours, reach one leg back, then round the back and draw the knee to the nose.', 'A quattro zampe, allunga una gamba indietro, poi arrotonda la schiena e porta il ginocchio al naso.') },
  birdDogHold: { frames: [[100, 105, 88, 88, 0, 0, 0, -90, -86, -86]], from: [], position: 'kneeling', focus: ['core', 'lowerBack', 'balance'], intensity: 2.8, met: 3.8, level: 1, cue: c('From all fours, hold one arm forward and the opposite leg back, hips level.', 'A quattro zampe, tieni un braccio in avanti e la gamba opposta indietro, bacino in bolla.') },
  pike: { frames: [[40, 28, 40, 40, 40, 40, -27, -27, -27, -27], [45, 30, 0, 90, 0, 90, -35, -35, -35, -35]], from: [], position: 'inverted', focus: ['shoulders', 'armStrength'], intensity: 4.4, met: 6.5, level: 2, cue: c('Hips high, bend the elbows to lower the head towards the mat, then press back up.', 'Bacino alto, piega i gomiti e porta la testa verso il tappetino, poi spingi su.'), tags: ['wrist'] },
  vCrunch: { from: ['teaser'], position: 'supine', focus: ['core', 'hipFlexors'], intensity: 4.2, met: 5.5, level: 2, cue: c('From lying long, fold up into a V, reaching the hands to the shins, then lower slowly.', 'Da sdraiato lungo, chiuditi a V portando le mani agli stinchi, poi scendi lentamente.') },
  foldSquat: { frames: [[18, 6, -22, 4, -22, 4, 14, -14, 14, -14, 8], SQ], from: [], position: 'standing', focus: ['legStrength', 'hamstrings'], intensity: 3.2, met: 4.5, level: 1, cue: c('From a forward fold, bend the knees and drop the hips into a squat, then straighten back into the fold.', 'Dal piegamento in avanti, piega le ginocchia e scendi in squat, poi distendi tornando nel piegamento.') },
  breathBend: { frames: [[188, 192, 176, 176, 180, 180, 0, 0, 0, 0], [18, 6, -22, 4, -22, 4, 14, -14, 14, -14, 8]], from: [], position: 'standing', focus: ['hamstrings', 'shoulders'], intensity: 1.8, met: 2.6, level: 1, cue: c('Inhale and reach the arms up, exhale and fold forward; move with the breath.', 'Inspira e porta le braccia in alto, espira e piegati in avanti; muoviti con il respiro.') },
  hipCircles: { frames: [[178, 180, 15, 45, 15, 45, 5, 5, 5, 5], [180, 180, 15, 45, 15, 45, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 25], [182, 180, 15, 45, 15, 45, -5, -5, -5, -5], [180, 180, 15, 45, 15, 45, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -25]], from: [], position: 'standing', focus: ['hipOpeners', 'lowerBack'], intensity: 1.5, met: 2.5, level: 1, cue: c('Hands on the hips, knees soft, draw big slow circles with the pelvis.', 'Mani sui fianchi, ginocchia morbide, disegna grandi cerchi lenti con il bacino.') },
  bentFly: { frames: [[100, 100, 0, 0, 0, 0, 10, -5, 10, -5], [100, 100, 0, 0, 0, 0, 10, -5, 10, -5, 0, 0, 0, 0, 0, 0, 85]], from: [], position: 'standing', focus: ['shoulders', 'neckUpperBack'], intensity: 2.8, met: 3.8, level: 1, cue: c('Hinged forward with a flat back, open the arms out to a T and lower them slowly.', 'Inclinato in avanti con la schiena piatta, apri le braccia a T e abbassale lentamente.') },
  // Down Dog: frog kicks lie face down, knees wide and heels together, lifting the thighs
  proneFrog: { frames: [[92, 95, 92, 92, 92, 92, -90, 180, -90, 180, 0, 0, 0, 35, 0], [93, 96, 92, 92, 92, 92, -76, 175, -76, 175, 0, 0, 0, 35, 0]], from: [], position: 'prone', focus: ['glutes', 'hamstrings'], intensity: 3, met: 4, level: 1, cue: c('Lie face down with the head on the hands, knees wide and heels together; squeeze the glutes to lift the thighs.', 'A pancia in giù con la testa sulle mani, ginocchia larghe e talloni uniti; stringi i glutei per sollevare le cosce.') },
  // lying on the back in a figure four, the standing foot lifts off the floor and lowers
  fig4Lift: { frames: [[-90, -92, 90, 90, 90, 90, 165, 90, 135, 45, 0, 0, 0, 0, 0, 0, 0, 0, 0, 52, -98], [-90, -92, 90, 90, 90, 90, 195, 115, 170, 85, 0, 0, 0, 0, 0, 0, 0, 0, 0, 52, -98]], from: [], position: 'supine', focus: ['glutes', 'hipOpeners', 'core'], intensity: 2.6, met: 3.5, level: 1, cue: c('On your back, cross one ankle over the opposite knee; lift the bottom foot off the floor and lower it with control.', 'Sulla schiena, incrocia una caviglia sul ginocchio opposto; solleva il piede di sotto da terra e riabbassalo con controllo.') },
  // standing hinge, upper arms held back by the ribs, forearms press back to straight
  tricepKick: { frames: [[100, 100, -60, 10, -60, 10, 10, -5, 10, -5], [100, 100, -80, -80, -80, -80, 10, -5, 10, -5]], from: [], position: 'standing', focus: ['armStrength', 'shoulders'], intensity: 2.8, met: 3.8, level: 1, cue: c('Hinge forward with a flat back, elbows by the ribs; press the hands back until the arms are straight.', 'Inclinati in avanti con la schiena piatta, gomiti vicino alle costole; spingi le mani indietro fino a distendere le braccia.') },
  // lying on the back, knees bent: the elbows press into the floor to lift the chest
  supinePress: { frames: [[-92, -90, 88, 180, 88, 180, 135, 45, 135, 45], [-80, -76, 92, 175, 92, 175, 135, 45, 135, 45]], from: [], position: 'supine', focus: ['neckUpperBack', 'shoulders'], intensity: 2.4, met: 3.2, level: 1, cue: c('On your back with the knees bent, press the elbows into the floor to lift the chest, then lower slowly.', 'Sulla schiena con le ginocchia piegate, spingi i gomiti a terra per sollevare il petto, poi scendi lentamente.') },
  slam: { from: ['squat', 'urdhvaHastasana'], position: 'standing', focus: ['legStrength', 'shoulders', 'core'], intensity: 4.5, met: 7.5, level: 2, cue: c('Reach tall, then drive down powerfully into a squat, and rise again.', 'Allungati verso l\'alto, poi scendi con forza in squat e risali.') },
};

/** Names whose movement is specific: checked before every other rule, stretches included. */
const SPECIFIC: [RegExp, string][] = [
  // side planks first: "forearm knee side plank …" is a side plank, not a forearm plank
  [/knee side plank (hip )?dips?/i, 'kspDip'],
  [/knee side plank crunch|side knee plank crunch/i, 'kspCrunch'],
  [/knee side plank reach ?throughs?/i, 'kspReach'],
  [/knee side plank (leg lifts?|extensions?)/i, 'kspLeg'],
  [/forearm side plank (hip )?(dips?|lifts)/i, 'fspDip'],
  // matched to the Down Dog exercise pictures: these lie, sit or kneel where the name could mislead
  [/^frogger/i, 'sumo'],
  [/kickthroughs?/i, 'bear'],
  [/frog kick/i, 'proneFrog'],
  [/figure four leg lift/i, 'fig4Lift'],
  [/cross leg raise|crossing leg lift|seated leg lift knee in|seated single leg hold/i, 'seatedLegRaise'],
  [/^criss cross$/i, 'kneeCross'],
  [/^cross reaches$/i, 'twistCrunch'],
  [/^(forward|backward) pulses$|walnut/i, 'arms'],
  [/^wide toe touch$/i, 'wideFoldTwist'],
  [/^toe touch sweep$/i, 'breathBend'],
  [/tricep (push ?togethers|pushbacks)/i, 'tricepKick'],
  [/tricep (shoulder tap|figure four)/i, 'dip'],
  [/supine (lat pressup|push ?ups)/i, 'supinePress'],
  [/hamstring curl|straight leg (circles|to kick)/i, 'quadruped'],
  [/^kick backs$/i, 'standKickback'],
  [/straight leg supine kicks|^chest raises$/i, 'superman'],
  [/seated ankle touch/i, 'boat'],
  [/forearm side plank reach ?throughs?/i, 'fspReach'],
  [/forearm side plank( hold)?$/i, 'fspHold'],
  [/side (knee )?plank (hip )?dips?|side plank lifts/i, 'spDip'],
  [/side (knee )?plank crunch|side knee plank crunch/i, 'spCrunch'],
  [/side plank reach ?throughs?/i, 'spReach'],
  [/side plank (leg lifts?|extensions?|hellos)/i, 'spLeg'],
  [/forearm plank to dolphin/i, 'fpDolphin'],
  [/forearm plank (jacks|half jack taps|step outs|step ins)/i, 'fpJack'],
  [/forearm plank (alternating kicks|knee taps)/i, 'fpLeg'],
  [/forearm plank (alternating rows|with lateral raises)/i, 'fpArm'],
  [/forearm plank (side to sides|saws)|forearm plank buzzsaw/i, 'fpRock'],
  [/forearm knee plank (arm raises|with lateral raise|shoulder taps|single arm)/i, 'fkArm'],
  [/forearm knee plank (hell kicks|knee lifts|single leg raises|opposite limb)|forearm knee military crawl/i, 'fkLeg'],
  [/knee forearm plank hold|forearm plank opposite limb hold/i, 'fkHold'],
  [/forearm crab|reverse forearm/i, 'rfPlank'],
  [/plank step outs$|multi-direction plank steps|narrow plank to wide plank|mini plank hops|plank jacks? to/i, 'plankJackH'],
  [/plank (alternating )?knee swings|plank knee circles|plank alternating (toe tap crossover|rotation kicks)/i, 'climber'],
  [/plank alternating leg lifts/i, 'legPullH'],
  [/plank walk ins?\b|plank walk in pops|forward fold walkout/i, 'walkout'],
  [/plank alternating rows/i, 'alternatingPlankReach'],
  [/plank walk ups|^commandos$|bear commandos|knee commandos/i, 'commando'],
  [/single arm fly plank|arm raise plank roll|plank hip dips/i, 'plankRoll'],
  [/(squat|squat pulse with a|side squat to|calf raise squat|side lunge to) calf raises?|calf raise squat holds/i, 'calfSquat'],
  [/calf raises?/i, 'calfRaise'],
  [/kneeling squats?|knee ?down squats|knee down squat to hops|^knee downs$/i, 'kneelSquat'],
  [/kneeling lean back/i, 'kneelLean'],
  [/front kicks?|front kick to rear tap|straight leg to kick|leg lift to kick|^standing leg lift|crossing leg lifts|^alternating cross leg raise$|^straight leg circles$/i, 'frontKick'],
  [/^(hamstring curl to knee to elbow|knee to elbow (reach|knee sweep|to front kick))$/i, 'kneeCross'],
  [/^side kicks$|pendulum swings/i, 'standSideLift'],
  [/^squat twists$/i, 'squat'],
  [/forward fold to squat/i, 'foldSquat'],
  [/deep breath bends/i, 'breathBend'],
  [/^wide leg fold$|rocking wide fold/i, 'fold'],
  [/downward dog leg raise/i, 'threeLegDog'],
  [/glute bridge walk outs/i, 'bridge'],
  [/^v crunches$/i, 'vCrunch'],
  [/pike push ?ups/i, 'pike'],
  [/box push ?ups/i, 'kneePushup'],
  [/(knee plank opposite limb|table top extended|alternating extended) hold/i, 'birdDogHold'],
  [/knee plank opposite limb extensions/i, 'birdDogH'],
  [/^knee to noses$/i, 'kneeNose'],
  [/^fast toe taps$|^single leg hops$/i, 'run'],
  [/skier swings/i, 'slam'],
  [/bob and pop/i, 'jumpSquat'],
  [/modified cheerleaders/i, 'armsSide'],
  [/gently rock side to side/i, 'stretchKnees'],
  [/^hip circles$/i, 'hipCircles'],
  [/bent over flies/i, 'bentFly'],
  [/cross toe touch rotation/i, 'wideFoldTwist'],
  [/multidirection wide leg stretch/i, 'sideLunge'],
  [/side knee plank crunch to kick/i, 'spCrunch'],
  [/supine one leg extension|alternating dead bug|dead bug/i, 'deadBug'],
  [/knee to alternating elbows|cross body high steps|cross knee to toe touch|standing crunches|single side standing crunch|standing side crunches|twisted march|squat twists/i, 'kneeCross'],
  [/airplane hold/i, 'airplane'],
  [/^butterfly stretch$/i, 'butterflyStretch'],
  [/^figure four stretch$/i, 'figureFourStretch'],
  [/^alternating side squat stretch$/i, 'sideLunge'],
  [/^(alternating sumo|dynamic squat) stretch$/i, 'sumo'],
  [/^deep sumo stretch$/i, 'squatStretch'],
  [/^alternating arm plank hold$/i, 'alternatingPlankReach'],
  [/^1, 2, 3, leg drops$/i, 'straightLegDrops'],
  [/halfway lift/i, 'halfLift'],
  [/^neck stretch$/i, 'neckStand'],
  [/biceps stretch|shoulder opener|rotated shoulder stretch|arm extension stretch/i, 'handsBehindStand'],
  [/supine shoulder stretch/i, 'supineArms'],
  [/squat arm reach hold/i, 'squatReach'],
  [/seated (cross )?leg raise|seated single leg (circles|half circles)/i, 'seatedLegRaise'],
  [/curtsey lunge to side leg raise|reverse lunge to side leg lift|squat to side leg lift|layer bend|triangle leg lift|leg lift knee to elbow/i, 'standSideLift'],
  [/curtsey lunge to (opposite )?kick ?backs?|squat to alternating kickbacks|switching lunges to kickbacks/i, 'standKickback'],
  [/inner thigh (abductors|leg lift|raises)/i, 'sideLying'],
  [/table top side leg lift/i, 'hydrant'],
  [/table top extended reach/i, 'birdDogH'],
  [/curly arms|bent arm raises|milk jugs/i, 'armCurl'],
  [/rotating slams|^slams$|squat push pulls|squat and press/i, 'slam'],
  [/standing backbend/i, 'standBackbend'],
  [/low lunge hamstring stretch/i, 'halfSplitH'],
  [/^seated wide leg fold$/i, 'seatedWideFold'],
  [/seated hamstring stretch|seated forward fold/i, 'stretchSeated'],
  [/pyramid stretch/i, 'pyramidH'],
  [/hamstring curls/i, 'buttKick'],
  [/standing knee hug/i, 'standKneeHug'],
  [/standing quad stretch/i, 'standQuad'],
  [/^seated twist$/i, 'seatedTwistH'],
  [/wide fold twists/i, 'wideFoldTwist'],
  [/calf raise/i, 'calf'],
  [/seated side stretch/i, 'seatedSideH'],
  [/plank hip dips/i, 'plank'],
];

/** Ordered keyword rules: the first match decides the family. */
const RULES: [RegExp, string][] = [
  [/(torsione|twist).*affondo|affondo.*(torsione|twist)|lunge.*twist/i, 'stretchLungeTwist'],
  [/tricip.*(seduti|dietro)|tricep.*(seated|behind)/i, 'stretchTricep'],
  [/seated twist|supine twists?$|torsione/i, 'stretchTwist'],
  [/burpee/i, 'burpee'],
  [/walk ?out|inchworm|floor walk/i, 'walkout'],
  [/three legged dog/i, 'threeLegDog'],
  [/down ?dog|downward dog/i, 'downDog'],
  [/side plank/i, 'sidePlank'],
  [/forearm/i, 'forearmPlank'],
  [/knee (down|plank|forearm|commando|push|roundabout|typewriter|staggered|traveling|tricep|alternating single)|knee plank|kneeling|floor to knee/i, 'kneePlank'],
  [/push ?ups?|pushup|press-?ups?|press up|commando|gorilla|tricep push/i, 'pushup'],
  [/mountain climber|spiderman|climber/i, 'climber'],
  [/bear|lateral bear|military crawl|frogger/i, 'bear'],
  [/reverse (plank|table)/i, 'reversePlank'],
  [/crab|l to crab/i, 'crab'],
  [/tricep dip|dips?\b/i, 'dip'],
  [/plank|shoulder taps|plank jack|hip dips/i, 'plank'],
  [/glute bridge|bridge|hip thrust/i, 'bridge'],
  [/swimmer|breaststroke/i, 'swimmer'],
  [/superman|back bow|belly|cobra super|w-raise|t-raise|t, y|y, w|t drop/i, 'superman'],
  [/bicycle|cycles/i, 'bicycle'],
  [/russian twist|core rotations/i, 'russian'],
  [/boat|v crunch|v walkout|half boat|candle ?stick/i, 'boat'],
  [/dead ?bug|supine extension|diagonal leg/i, 'deadBug'],
  [/windshield|metronome|wiper/i, 'wiper'],
  [/flutter|scissor|leg drop|hundreds?|forty-five|lower ab|leg raise switch|straight leg (supine|overhead)|1, 2, 3|wide leg drop|leg flutter|ceiling kick|rainbow kick|rocket launcher/i, 'legLower'],
  [/sit ?ups?|roll ?ups?|roll ins|clapping/i, 'situp'],
  [/cross crunch|criss|twist|toe touch.*twist|oblique|side crunch|cross body crunch|circle crunch|three way/i, 'twistCrunch'],
  [/crunch|heel tap|toe tap crunch|reach up|butterfly (sit|crunch|cross)|frog crunch|knee in|knee to nose|toe touches?$|wide toe touch|double crab|knee lift crunch/i, 'crunch'],
  [/hydrant|idrant/i, 'hydrant'],
  [/donkey|calci dell|table top|four point|kick backs?|kickback|frog kick|bird|quadruped|cat|inner thigh(?! circles)/i, 'quadruped'],
  [/clam|side leg|inner thigh|abductor(?! squat)|lifted clam|layer bend|leg lift knee|triangle leg/i, 'sideLying'],
  [/jump squat|squat jump|explosive squat|jump to drop|squat to hop|knee down squat to hop|drop squat/i, 'jumpSquat'],
  [/sumo|wide squat|pivot squat|plié|deep sumo|abductor squat/i, 'sumo'],
  [/squat hold|chair|wall sit|squat to squat hold/i, 'squatHold'],
  [/slam|squat and press|rocket|wood ?chop|push pulls/i, 'slam'],
  [/curtsey/i, 'curtsey'],
  [/side lunge|lateral lunge|side step|step out|lateral step|lateral quick/i, 'sideLunge'],
  [/lunge|split jump|sprinter/i, 'lunge'],
  [/squat/i, 'squat'],
  [/skater|lateral pogo|side jump|cross hop|lateral hop|single leg (cross|lateral) hop/i, 'skater'],
  [/jack|star jack|half jack|fly jack|pull jack/i, 'jack'],
  [/butt kick/i, 'buttKick'],
  [/high knee|jog|run(ner)?s?\b|march|skip|sprint|quick feet|fast feet|shuffle|jump rope|boxer|power skip|knee pump|knee drive|wild things/i, 'run'],
  [/airplane|single leg (balance|deadlift|windmill)|deadlift|balance|hinge/i, 'balance'],
  [/bunny/i, 'bunnyKick'],
  [/kick|front kick|knee to elbow|knee up/i, 'kick'],
  [/standing leg lift|leg lift|leg circles|leg swing|pendulum|straight leg|leg raise/i, 'legLiftStanding'],
  [/calf raise|calf/i, 'calf'],
  [/punch|slams/i, 'punch'],
  [/angel/i, 'angel'],
  [/lateral raise|side arm|arm circles|\bfly\b|flies|t-raise|t raise|arm swing|arm open/i, 'armsSide'],
  [/arm|robot|milk jug|curly|raise|circles|scapula|shoulder roll|wrist|fly|flies|c-rotation|t-raise/i, 'arms'],
];

/** Stretches are matched on their own, so "Low Lunge Quad Stretch" is a stretch, not a lunge. */
const STRETCH_RULES: [RegExp, string][] = [
  [/tricip|tricep/i, 'stretchTricep'],
  [/(torsione|twist).*affondo|affondo.*(torsione|twist)|lunge.*twist/i, 'stretchLungeTwist'],
  [/twist|torsione|supine cross/i, 'stretchTwist'],
  [/calf|polpaccio/i, 'stretchCalf'],
  [/hamstring|forward fold|wide leg fold|piegamento in avanti|seated wide|rocking wide|wide fold|pyramid/i, 'stretchHam'],
  [/supine thigh|da supini|lying quad/i, 'stretchKnees'],
  [/quad|polpaccio|low lunge|runner stretch|coscia/i, 'stretchQuad'],
  [/figure four|pigeon|butterfly|hip|fianchi|sumo stretch|squat stretch/i, 'stretchHip'],
  [/side (body )?stretch|laterale|side bend|layer|sweep/i, 'stretchSide'],
  [/supine twist|torsione|supine cross|wide fold twist/i, 'stretchTwist'],
  [/cobra|schiena|back/i, 'stretchBack'],
  [/knee hug|single knee hug/i, 'stretchKnees'],
  [/seated|da seduti/i, 'stretchSeated'],
  [/neck|shoulder|tricep|bicep|chest|opener|stretch|bend|halfway lift|standing$/i, 'stretchUpper'],
];

/**
 * Exercises whose family moves the body the right way but whose family cue would describe
 * another exercise: the cue of the family that does match (already recorded), or one of their own.
 */
const CUE_RULES: [RegExp, string | L10n][] = [
  [/layer bend/i, 'stretchSide'],
  [/leg lift knee to elbow/i, 'kneeCross'],
  [/^pendulum swings$/i, 'legLiftStanding'],
  [/boxer shuffle|side step punches/i, 'punch'],
  [/^jump ropes$/i, c('Small quick hops on the balls of the feet, wrists turning as if swinging a rope.', 'Piccoli saltelli veloci sulle punte, polsi che girano come se facessi girare la corda.')],
  [/^(fast foot shuffle|quick feet|fast toe taps|toe touch shuffle)$/i, c('Stay low and light on the balls of the feet and move them as fast as you can.', 'Resta basso e leggero sulle punte dei piedi e muovili più veloce che puoi.')],
  [/^single leg hops$/i, c('Hop lightly on one foot, knee soft, then switch.', 'Saltella leggero su un piede, ginocchio morbido, poi cambia.')],
  [/^power skips$/i, c('Skip forward driving one knee up and swinging the opposite arm, push off powerfully.', 'Saltella in avanti spingendo un ginocchio in alto e slanciando il braccio opposto, con una spinta potente.')],
];

const slug = (s: string) => 'x_' + s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, ' ').trim().split(' ').map((w, i) => (i ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w.toLowerCase())).join('');
const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '').replace(/s$/, '');

/** Italian names in the source list, with an English name to go with them. */
const IT_NAMES: Record<string, string> = {
  'allungamento del polpaccio': 'Calf Stretch',
  "calci dell'asino": 'Donkey Kicks',
  'cerchi con i fianchi': 'Hip Circles',
  cobra: 'Cobra',
  'criss cross': 'Criss Cross',
  'crunch nella panca laterale': 'Side Plank Crunch',
  'piegamento della schiena in posizione eretta': 'Standing Backbend',
  'piegamento in avanti da seduti': 'Seated Forward Fold',
  'stiramento del quadricipite in piedi': 'Standing Quad Stretch',
  'stiramento della coscia da supini': 'Supine Thigh Stretch',
  'stiramento laterale da seduti': 'Seated Side Stretch',
  'torsione da seduti': 'Seated Twist',
};

export function buildHiitCatalog(lookup: (id: string) => Move | undefined, existingNames: string[]): Move[] {
  const frameOf = (id: string) => (lookup(id) ?? YOGA_BY_ID[id])?.frames;
  const taken = new Set(existingNames.map(norm));
  const out: Move[] = [];
  for (const raw of HIIT_CATALOG_NAMES) {
    const en = IT_NAMES[raw] ?? raw;
    const tr = HIIT_NAME_TR[en];
    const name: L10n = tr ? { en, it: tr[0], es: tr[1], fr: tr[2], de: tr[3], pt: tr[4] } : { en };
    if (taken.has(norm(en))) continue;
    taken.add(norm(en));
    const stretchy = /stretch|allungamento|stiramento|forward fold|wide leg fold|opener|deep breath|rocking wide|wide fold|knee hug/i.test(raw);
    const hit = (rules: [RegExp, string][]) => rules.find(([re]) => re.test(raw) || re.test(en))?.[1];
    const fam = FAMILIES[hit(SPECIFIC) ?? (stretchy ? hit(STRETCH_RULES) ?? 'stretchUpper' : hit(RULES) ?? hit(STRETCH_RULES)) ?? 'squat'];
    // keyframes: the first frame of each template move; a single template keeps its own animation
    const tpl = fam.frames ? [fam.frames] : (fam.from.map(frameOf).filter(Boolean) as number[][][]);
    if (!tpl.length) continue;
    let frames = tpl.length === 1 ? tpl[0] : tpl.map((f) => f[0]);
    const s = en.toLowerCase();
    const hold = /\bhold\b|holds\b|stretch/.test(s);
    if (hold && !/alternating|dynamic/.test(s)) {
      // a standing hold keeps the working position (the lunge, the squat), not the upright start
      // that standing families open with: the keyframe furthest from standing tall
      const away = (f: number[]) => f.slice(0, 10).reduce((sum, x, i) => sum + Math.abs(((((x - [180, 180, 0, 0, 0, 0, 0, 0, 0, 0][i]) % 360) + 540) % 360) - 180), 0);
      // lying down, a single template's frames run start → lift (a bridge: hips down, then up);
      // planks and all-fours families open on the hold itself
      const lifts = ((fam.position === 'supine' || fam.position === 'prone') && tpl.length === 1) || fam === FAMILIES.seatedLegRaise;
      frames = [fam.position === 'standing' ? frames.reduce((a, b) => (away(b) > away(a) ? b : a)) : lifts ? frames[frames.length - 1] : frames[0]];
    }
    const tags = new Set(fam.tags ?? []);
    let level: number = fam.level;
    let intensity = fam.intensity;
    let met = fam.met;
    if (/jump|hop|pop\b|pops\b|explosive|plyo|skip|bounce|leap|star/.test(s)) {
      tags.add('jump');
      intensity += 0.8;
      met += 2.5;
      level = Math.max(level, 2);
    }
    if (/explosive|split jump|one arm|clapping|star push|pike|diamond|gorilla|single arm push|spiderman plank to bear/.test(s)) level = 3;
    if (/single leg|single arm|one leg/.test(s)) level = Math.max(level, 2);
    if (/modified|knee down|knee plank|slow|kneeling|gently|assisted/.test(s)) {
      level = 1;
      intensity -= 0.5;
      met -= 1;
    }
    if (hold) intensity -= 0.3;
    if (/lunge|kneel|knee down|knee plank|knee push/.test(s)) tags.add('knee');
    // (the knee side planks are drawn on the forearm too)
    if (/push|plank(?!.*forearm)|bear|crab|dip|walkout|burpee|commando|mountain/.test(s) && !/forearm|knee side plank/.test(s)) tags.add('wrist');
    if (fam.facing) CATALOG_FACING.add(slug(en));
    // (knee push-ups: the knee push-up cue, not the knee plank hold's)
    const rule = CUE_RULES.find(([re]) => re.test(en))?.[1] ?? (fam === FAMILIES.kneePlank && /push ?-?ups?|press-ups/i.test(en) ? 'kneePushup' : undefined);
    // (the Hundred keeps the Pilates cue: head up, arms pumping, breathe in for five and out for five)
    const cue = /hundreds$/i.test(en) ? lookup('hundred')?.cue ?? fam.cue : typeof rule === 'string' ? FAMILIES[rule].cue : rule ?? fam.cue;
    out.push({
      id: slug(en),
      discipline: 'hiit',
      name,
      cue,
      short: cue,
      position: /kneeling|knee (down|plank)|knee push/.test(s) && fam.position === 'armBalance' ? 'kneeling' : fam.position,
      level: Math.min(5, Math.max(1, level)) as Move['level'],
      intensity: Math.max(1, Math.min(5, Math.round(intensity * 10) / 10)),
      met: Math.max(2, Math.round(met * 10) / 10),
      focus: fam.focus,
      frames,
      bilateral: /single leg|single side|side lunge|side plank|curtsey|figure four|fire hydrant|clam|side leg|lateral|one leg/.test(s) || undefined,
      tags: tags.size ? [...tags] : undefined,
    });
  }
  return out;
}
