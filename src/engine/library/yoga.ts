import { translateCues } from '../../i18n/catalog';
import { buildYogaCatalog } from './yogaCatalog';
import { CHAIR_YOGA } from './chairYoga';
import type { L10n, Move, YogaStyle } from '../types';

const n = (en: string, it: string, es: string, fr: string, de: string, pt: string): L10n => ({ en, it, es, fr, de, pt });
const c = (en: string, it: string): L10n => ({ en, it });

const ALL: YogaStyle[] = ['vinyasa', 'hatha', 'gentle', 'ashtanga', 'sunSalutation'];
const ACTIVE: YogaStyle[] = ['vinyasa', 'hatha', 'ashtanga'];
const FLOOR_SOFT: YogaStyle[] = ['hatha', 'gentle', 'vinyasa', 'yin', 'restorative'];

type P = Omit<Move, 'discipline' | 'met'> & { met?: number };
const y = (p: P): Move => ({ discipline: 'yoga', met: p.met ?? 2 + p.intensity * 0.6, ...p });

const YOGA_CORE: Move[] = [
  // ───────────── standing ─────────────
  y({
    id: 'tadasana', sanskrit: 'Tadasana', position: 'standing', level: 1, intensity: 1,
    name: n('Mountain Pose', 'Posizione della montagna', 'Postura de la montaña', 'Posture de la montagne', 'Berghaltung', 'Postura da montanha'),
    cue: c('Feet hip-width apart, ground through all four corners of the feet, lengthen the crown of the head toward the sky and soften the shoulders.', 'Piedi alla larghezza delle anche, radica i quattro angoli dei piedi, allunga la sommità della testa verso il cielo e ammorbidisci le spalle.'),
    short: c('Stand tall and root down.', 'In piedi, alto e radicato.'),
    focus: ['balance'], styles: ALL, frames: [[180, 180, 2, 0, -2, 0, 0, 0, 0, 0]],
  }),
  y({
    id: 'urdhvaHastasana', sanskrit: 'Urdhva Hastasana', position: 'standing', level: 1, intensity: 1.5,
    name: n('Upward Salute', 'Saluto verso l\'alto', 'Saludo hacia arriba', 'Salut vers le haut', 'Gruß nach oben', 'Saudação para cima'),
    cue: c('Sweep the arms overhead, palms facing each other, draw the lower ribs in and reach up through the fingertips.', 'Porta le braccia sopra la testa, palmi uno di fronte all\'altro, richiama le costole basse e allungati con la punta delle dita.'),
    short: c('Reach up.', 'Allungati verso l\'alto.'),
    focus: ['shoulders', 'chestOpening'], styles: ALL, frames: [[188, 192, 176, 176, 180, 180, 0, 0, 0, 0]],
  }),
  y({
    id: 'uttanasana', sanskrit: 'Uttanasana', position: 'standing', level: 1, intensity: 2,
    name: n('Standing Forward Fold', 'Piegamento in avanti in piedi', 'Flexión hacia adelante de pie', 'Flexion avant debout', 'Stehende Vorbeuge', 'Flexão à frente em pé'),
    cue: c('Hinge at the hips, bend the knees as much as you need, let the head hang heavy and release the neck.', 'Piegati dalle anche, fletti le ginocchia quanto serve, lascia la testa pesante e rilassa il collo.'),
    short: c('Fold forward, head heavy.', 'Piegati in avanti, testa pesante.'),
    focus: ['hamstrings', 'flexibility', 'lowerBack'], styles: ALL, frames: [[18, 6, -22, 4, -22, 4, 14, -14, 14, -14, 8]],
  }),
  y({
    id: 'ardhaUttanasana', sanskrit: 'Ardha Uttanasana', position: 'standing', level: 1, intensity: 2,
    name: n('Half Lift', 'Mezzo sollevamento', 'Media elevación', 'Demi-flexion', 'Halbe Vorbeuge', 'Meia elevação'),
    cue: c('Hands to the shins, lengthen the spine forward so the back is long and flat, gaze slightly ahead.', 'Mani sugli stinchi, allunga la colonna in avanti con la schiena piatta, sguardo leggermente avanti.'),
    short: c('Lengthen the spine.', 'Allunga la colonna.'),
    focus: ['hamstrings', 'spineMobility'], styles: ALL, frames: [[100, 100, -25, -60, -25, -60, 8, -4, 8, -4]],
  }),
  y({
    id: 'plank', sanskrit: 'Phalakasana', position: 'armBalance', level: 1, intensity: 3,
    name: n('Plank', 'Plank', 'Plancha', 'Planche', 'Brett', 'Prancha'),
    cue: c('Shoulders over the wrists, legs strong, belly drawn in, one straight line from the heels to the crown of the head.', 'Spalle sopra i polsi, gambe attive, addome richiamato, una linea dritta dai talloni alla testa.'),
    short: c('Strong straight line.', 'Linea dritta e forte.'),
    focus: ['core', 'armStrength'], styles: ['vinyasa', 'hatha', 'ashtanga', 'sunSalutation'], frames: [[114, 110, 0, 0, 0, 0, -66, -66, -66, -66]],
  }),
  y({
    id: 'chaturanga', sanskrit: 'Chaturanga Dandasana', position: 'armBalance', level: 2, intensity: 4,
    name: n('Four-Limbed Staff', 'Chaturanga', 'Chaturanga', 'Chaturanga', 'Chaturanga', 'Chaturanga'),
    cue: c('Shift forward, bend the elbows straight back hugging the ribs, lower halfway keeping the body in one line.', 'Spostati in avanti, piega i gomiti indietro vicino alle costole, scendi a metà mantenendo il corpo allineato.'),
    short: c('Lower halfway.', 'Scendi a metà.'),
    focus: ['armStrength', 'core'], styles: ['vinyasa', 'ashtanga', 'sunSalutation'], frames: [[104, 104, -60, 0, -60, 0, -76, -76, -76, -76]],
  }),
  y({
    id: 'upDog', sanskrit: 'Urdhva Mukha Svanasana', position: 'prone', level: 2, intensity: 3,
    name: n('Upward-Facing Dog', 'Cane a testa in su', 'Perro boca arriba', 'Chien tête en haut', 'Heraufschauender Hund', 'Cão olhando para cima'),
    cue: c('Press into the hands and tops of the feet, lift the thighs off the mat, roll the shoulders back and open the chest.', 'Spingi su mani e dorso dei piedi, solleva le cosce dal tappetino, ruota le spalle indietro e apri il petto.'),
    short: c('Open the chest.', 'Apri il petto.'),
    focus: ['backbends', 'chestOpening'], styles: ['vinyasa', 'ashtanga', 'sunSalutation'], // as in Down Dog: arms straight under the shoulders, chest high, hips low just off the mat
    frames: [[140, 165, 0, 0, 0, 0, -84, -86, -84, -86, -30]],
  }),
  y({
    id: 'cobra', sanskrit: 'Bhujangasana', position: 'prone', level: 1, intensity: 2,
    name: n('Cobra', 'Cobra', 'Cobra', 'Cobra', 'Kobra', 'Cobra'),
    cue: c('Hands under the shoulders, elbows close, press the pubic bone down and lift the chest using the back muscles.', 'Mani sotto le spalle, gomiti vicini, premi il pube a terra e solleva il petto usando i muscoli della schiena.'),
    short: c('Lift the chest gently.', 'Solleva dolcemente il petto.'),
    focus: ['backbends', 'lowerBack', 'chestOpening'], styles: ['vinyasa', 'hatha', 'gentle', 'sunSalutation'], frames: [[125, 150, -55, 55, -55, 55, -90, -90, -90, -90, -8]],
  }),
  y({
    id: 'downDog', sanskrit: 'Adho Mukha Svanasana', position: 'inverted', level: 1, intensity: 3,
    name: n('Downward-Facing Dog', 'Cane a testa in giù', 'Perro boca abajo', 'Chien tête en bas', 'Herabschauender Hund', 'Cão olhando para baixo'),
    cue: c('Spread the fingers wide, lift the hips up and back, lengthen the spine and let the heels reach toward the floor.', 'Apri bene le dita, spingi i fianchi in alto e indietro, allunga la colonna e lascia i talloni scendere verso terra.'),
    short: c('Hips up and back.', 'Fianchi in alto e indietro.'),
    focus: ['hamstrings', 'shoulders', 'inversions'], styles: ['vinyasa', 'hatha', 'gentle', 'ashtanga', 'sunSalutation'],
    // an inverted V as a person does it: hips the highest point, trunk and arms one straight line at
    // ~50° to the mat, heels reaching down (angles checked on the 3D model, which reaches the mat
    // without stepping the feet back; the flat figure's shorter arms leave its feet a little up)
    frames: [[40, 28, 40, 40, 40, 40, -27, -27, -27, -27]],
  }),
  y({
    id: 'threeLeggedDog', sanskrit: 'Eka Pada Adho Mukha Svanasana', position: 'inverted', level: 2, intensity: 3.3, bilateral: true,
    name: n('Three-Legged Dog', 'Cane a tre zampe', 'Perro de tres patas', 'Chien à trois pattes', 'Dreibeiniger Hund', 'Cão de três pernas'),
    cue: c('From down dog, lift one leg high behind you in line with the spine, hips square, the standing heel reaching down.', 'Dal cane a testa in giù, solleva una gamba alta dietro di te in linea con la schiena, fianchi paralleli, il tallone a terra che scende.'),
    short: c('Leg high, hips square.', 'Gamba alta, fianchi paralleli.'),
    focus: ['hamstrings', 'shoulders', 'balance'], styles: ['vinyasa', 'hatha', 'ashtanga'],
    // down dog with one leg lifted in line with the trunk, as Down Dog's teachers show it
    frames: [[40, 28, 40, 40, 40, 40, -140, -140, -27, -27]],
  }),
  y({
    id: 'lowLunge', sanskrit: 'Anjaneyasana', position: 'kneeling', level: 1, intensity: 2.5, bilateral: true,
    name: n('Low Lunge', 'Affondo basso', 'Estocada baja', 'Fente basse', 'Tiefer Ausfallschritt', 'Avanço baixo'),
    cue: c('Front knee over the ankle, back knee down, sink the hips forward and reach the arms up to stretch the hip flexor.', 'Ginocchio anteriore sopra la caviglia, ginocchio posteriore a terra, porta i fianchi in avanti e allunga le braccia per aprire il flessore dell\'anca.'),
    short: c('Sink the hips.', 'Lascia scendere i fianchi.'),
    focus: ['hipFlexors', 'quads'], styles: ['vinyasa', 'hatha', 'gentle', 'sunSalutation'], frames: [[185, 185, 178, 178, 175, 175, -25, -88, 88, 2]],
  }),
  y({
    id: 'highLunge', sanskrit: 'Ashta Chandrasana', position: 'standing', level: 2, intensity: 3.5, bilateral: true,
    name: n('High Lunge', 'Affondo alto', 'Estocada alta', 'Fente haute', 'Hoher Ausfallschritt', 'Avanço alto'),
    cue: c('Back heel lifted, back leg straight and strong, square the hips forward and reach up through the arms.', 'Tallone posteriore sollevato, gamba dietro tesa e forte, bacino rivolto in avanti e braccia verso l\'alto.'),
    short: c('Strong back leg.', 'Gamba dietro forte.'),
    focus: ['legStrength', 'hipFlexors', 'balance'], styles: ACTIVE, frames: [[180, 180, 178, 178, 175, 175, -58, -58, 85, 0]],
  }),
  y({
    id: 'warrior1', sanskrit: 'Virabhadrasana I', position: 'standing', level: 1, intensity: 3.5, bilateral: true,
    name: n('Warrior I', 'Guerriero I', 'Guerrero I', 'Guerrier I', 'Krieger I', 'Guerreiro I'),
    cue: c('Back foot at forty-five degrees, front knee bent over the ankle, hips turned forward, arms reaching up.', 'Piede posteriore a quarantacinque gradi, ginocchio anteriore piegato sopra la caviglia, bacino in avanti, braccia in alto.'),
    short: c('Bend the front knee, reach up.', 'Piega il ginocchio, allungati in alto.'),
    focus: ['legStrength', 'hipFlexors'], styles: ['vinyasa', 'hatha', 'ashtanga', 'gentle'], frames: [[182, 185, 178, 178, 176, 176, -52, -52, 82, 0]],
  }),
  y({
    id: 'warrior2', sanskrit: 'Virabhadrasana II', position: 'standing', level: 1, intensity: 3.5, bilateral: true,
    name: n('Warrior II', 'Guerriero II', 'Guerrero II', 'Guerrier II', 'Krieger II', 'Guerreiro II'),
    cue: c('Open the hips to the side, front knee tracking over the middle toes, arms long at shoulder height, gaze over the front fingertips.', 'Apri il bacino di lato, ginocchio in linea con le dita centrali, braccia lunghe all\'altezza delle spalle, sguardo oltre la mano davanti.'),
    short: c('Arms long, gaze forward.', 'Braccia lunghe, sguardo avanti.'),
    focus: ['legStrength', 'hipOpeners', 'shoulders'], styles: ['vinyasa', 'hatha', 'ashtanga', 'gentle'], frames: [[180, 178, -90, -90, 90, 90, -55, -55, 85, 0, 0, 0, 0, 0, 0, 0, 0, 70]],
  }),
  y({
    id: 'reverseWarrior', sanskrit: 'Viparita Virabhadrasana', position: 'standing', level: 1, intensity: 3, bilateral: true,
    name: n('Reverse Warrior', 'Guerriero inverso', 'Guerrero invertido', 'Guerrier inversé', 'Umgekehrter Krieger', 'Guerreiro reverso'),
    cue: c('Keep the front knee bent, slide the back hand down the back leg and sweep the front arm up and back to open the side body.', 'Mantieni il ginocchio piegato, fai scivolare la mano dietro lungo la gamba e porta il braccio davanti in alto e indietro per aprire il fianco.'),
    short: c('Open the side body.', 'Apri il fianco.'),
    focus: ['flexibility', 'legStrength', 'spineMobility'], styles: ['vinyasa', 'hatha', 'gentle'], frames: [[200, 195, -25, -20, 195, 195, -55, -55, 85, 0, -6, 0, 0, 0, 0, 0, 0, -40]],
  }),
  y({
    id: 'sideAngle', sanskrit: 'Utthita Parsvakonasana', position: 'standing', level: 2, intensity: 3.5, bilateral: true,
    name: n('Extended Side Angle', 'Angolo laterale esteso', 'Ángulo lateral extendido', 'Angle latéral étiré', 'Gestreckter Seitwinkel', 'Ângulo lateral estendido'),
    cue: c('Forearm to the front thigh or hand to the floor, reach the top arm over the ear in one long line from the back heel.', 'Avambraccio sulla coscia o mano a terra, allunga il braccio sopra l\'orecchio in un\'unica linea dal tallone posteriore.'),
    short: c('One long line.', 'Un\'unica linea lunga.'),
    focus: ['legStrength', 'flexibility', 'hipOpeners'], styles: ['vinyasa', 'hatha', 'ashtanga'], frames: [[125, 120, 125, 125, 20, 10, -55, -55, 85, 0, 0, 0, 0, 0, 0, 0, 0, -45]],
  }),
  y({
    id: 'triangle', sanskrit: 'Trikonasana', position: 'standing', level: 1, intensity: 3, bilateral: true,
    name: n('Triangle', 'Triangolo', 'Triángulo', 'Triangle', 'Dreieck', 'Triângulo'),
    cue: c('Both legs straight, reach forward then tilt down, bottom hand to the shin, top arm to the sky, chest open.', 'Gambe tese, allungati in avanti e poi scendi, mano sullo stinco, braccio in alto verso il cielo, petto aperto.'),
    short: c('Long legs, open chest.', 'Gambe lunghe, petto aperto.'),
    focus: ['hamstrings', 'flexibility', 'hipOpeners'], styles: ['vinyasa', 'hatha', 'ashtanga', 'gentle'], frames: [[104, 102, 180, 180, 8, 8, -40, -40, 40, 40, 0, 0, 0, 0, 0, 0, 0, -55]],
  }),
  y({
    id: 'pyramid', sanskrit: 'Parsvottanasana', position: 'standing', level: 2, intensity: 3, bilateral: true,
    name: n('Pyramid', 'Piramide', 'Pirámide', 'Pyramide', 'Pyramide', 'Pirâmide'),
    cue: c('Shorter stance, hips square, lengthen forward then fold over the front leg keeping the spine long.', 'Passo più corto, bacino frontale, allungati in avanti e piegati sopra la gamba anteriore mantenendo la colonna lunga.'),
    short: c('Fold over the front leg.', 'Piegati sulla gamba davanti.'),
    focus: ['hamstrings', 'flexibility'], styles: ['vinyasa', 'hatha', 'ashtanga'], frames: [[40, 35, 30, 20, 30, 20, -30, -30, 30, 30, 6]],
  }),
  y({
    id: 'chair', sanskrit: 'Utkatasana', position: 'standing', level: 1, intensity: 4,
    name: n('Chair', 'Sedia', 'Silla', 'Chaise', 'Stuhl', 'Cadeira'),
    cue: c('Sit the hips back as if into a chair, weight in the heels, knees behind the toes, arms reaching up alongside the ears.', 'Porta i fianchi indietro come per sederti, peso sui talloni, ginocchia dietro le punte, braccia in alto accanto alle orecchie.'),
    short: c('Sit back, reach up.', 'Siediti indietro, braccia in alto.'),
    focus: ['legStrength', 'quads', 'glutes'], styles: ['vinyasa', 'hatha', 'ashtanga', 'sunSalutation'], frames: [[150, 155, 155, 155, 155, 155, 70, -15, 70, -15]],
  }),
  y({
    id: 'tree', sanskrit: 'Vrksasana', position: 'standing', level: 1, intensity: 2.5, bilateral: true,
    name: n('Tree', 'Albero', 'Árbol', 'Arbre', 'Baum', 'Árvore'),
    cue: c('Place the foot on the inner calf or thigh, never on the knee, press foot and leg into each other and find a steady gaze.', 'Appoggia il piede sul polpaccio o sulla coscia interna, mai sul ginocchio, premi piede e gamba l\'uno contro l\'altra e trova uno sguardo fermo.'),
    short: c('Steady gaze, root down.', 'Sguardo fermo, radicati.'),
    focus: ['balance', 'hipOpeners'], styles: ['vinyasa', 'hatha', 'gentle', 'ashtanga'], frames: [[180, 180, 180, 180, 180, 180, 45, -85, 0, 0]],
  }),
  y({
    id: 'warrior3', sanskrit: 'Virabhadrasana III', position: 'standing', level: 3, intensity: 4, bilateral: true,
    name: n('Warrior III', 'Guerriero III', 'Guerrero III', 'Guerrier III', 'Krieger III', 'Guerreiro III'),
    cue: c('Hinge forward on one leg, back leg lifting to hip height, hips level, reach the arms forward and the heel back.', 'Inclinati in avanti su una gamba, solleva la gamba dietro all\'altezza delle anche, bacino livellato, braccia avanti e tallone indietro.'),
    short: c('Reach both ways.', 'Allungati in due direzioni.'),
    focus: ['balance', 'legStrength', 'core', 'glutes'], styles: ACTIVE, frames: [[90, 92, 90, 90, 90, 90, -90, -90, 0, 0]],
  }),
  y({
    id: 'halfMoon', sanskrit: 'Ardha Chandrasana', position: 'standing', level: 3, intensity: 4, bilateral: true,
    name: n('Half Moon', 'Mezza luna', 'Media luna', 'Demi-lune', 'Halbmond', 'Meia-lua'),
    cue: c('Bottom hand on the floor or a block, stack the hips, lift the back leg and open the top arm to the sky.', 'Mano sotto a terra o su un blocco, impila i fianchi, solleva la gamba dietro e apri il braccio verso il cielo.'),
    short: c('Stack the hips.', 'Impila i fianchi.'),
    focus: ['balance', 'hipOpeners', 'legStrength'], styles: ACTIVE, frames: [[70, 80, 180, 180, 0, 0, -92, -92, 0, 0, 0, 0, 0, 0, 0, 0, 0, -50]],
  }),
  y({
    id: 'eagle', sanskrit: 'Garudasana', position: 'standing', level: 3, intensity: 3.5, bilateral: true,
    name: n('Eagle', 'Aquila', 'Águila', 'Aigle', 'Adler', 'Águia'),
    cue: c('Sit low, cross one thigh over the other, wrap the arms and lift the elbows to shoulder height.', 'Scendi, incrocia una coscia sull\'altra, avvolgi le braccia e solleva i gomiti all\'altezza delle spalle.'),
    short: c('Wrap and squeeze.', 'Avvolgi e stringi.'),
    focus: ['balance', 'shoulders', 'neckUpperBack'], styles: ['vinyasa', 'hatha'], frames: [[165, 175, 100, 170, 100, 160, 55, -10, 45, -15, 0, 0, 0, 0, 0, 0, -30, 0, 0, -18, -30, -12]],
  }),
  y({
    id: 'dancer', sanskrit: 'Natarajasana', position: 'standing', level: 4, intensity: 4, bilateral: true,
    name: n('Dancer', 'Danzatore', 'Bailarín', 'Danseur', 'Tänzer', 'Dançarino'),
    cue: c('Hold the back foot, kick the foot into the hand as the chest tilts forward, front arm reaching ahead.', 'Afferra il piede dietro, spingi il piede contro la mano mentre il petto si inclina in avanti, braccio davanti allungato.'),
    short: c('Kick into the hand.', 'Spingi il piede nella mano.'),
    focus: ['balance', 'backbends', 'quads', 'shoulders'], styles: ['vinyasa', 'hatha'], frames: [[135, 140, -80, -80, 150, 150, -60, 150, 0, 0, -6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -20, 0.6]],
  }),
  y({
    id: 'goddess', sanskrit: 'Utkata Konasana', position: 'standing', level: 1, intensity: 3.5,
    name: n('Goddess', 'Dea', 'Diosa', 'Déesse', 'Göttin', 'Deusa'),
    cue: c('Wide stance, toes turned out, bend the knees over the toes and sink, arms in cactus shape.', 'Gambe larghe, punte verso l\'esterno, piega le ginocchia sopra le punte e scendi, braccia a cactus.'),
    short: c('Sink low.', 'Scendi in basso.'),
    focus: ['hipOpeners', 'legStrength', 'glutes'], styles: ['vinyasa', 'hatha', 'gentle'], frames: [[180, 180, 95, 175, 95, 175, 65, -5, 65, -5]],
  }),
  y({
    id: 'prasarita', sanskrit: 'Prasarita Padottanasana', position: 'standing', level: 1, intensity: 2.5,
    name: n('Wide-Legged Forward Fold', 'Piegamento a gambe divaricate', 'Flexión con piernas abiertas', 'Flexion jambes écartées', 'Grätsche Vorbeuge', 'Flexão com pernas afastadas'),
    cue: c('Feet wide and parallel, hands on the hips, lengthen and fold forward, hands to the floor under the shoulders.', 'Piedi larghi e paralleli, mani sui fianchi, allungati e piegati in avanti, mani a terra sotto le spalle.'),
    short: c('Fold wide.', 'Piegati a gambe larghe.'),
    focus: ['hamstrings', 'flexibility', 'inversions'], styles: ['vinyasa', 'hatha', 'ashtanga', 'gentle'], frames: [[34, 20, -68, 28, -68, 28, 3, -3, 3, -3, 8, 0, 0, 36, 36]],
  }),
  y({
    id: 'malasana', sanskrit: 'Malasana', position: 'standing', level: 1, intensity: 2.5,
    name: n('Garland Squat', 'Ghirlanda', 'Guirnalda', 'Guirlande', 'Girlande', 'Guirlanda'),
    cue: c('Feet wide, toes out, sink the hips low, press the elbows into the inner knees and lift the chest.', 'Piedi larghi, punte fuori, porta i fianchi in basso, premi i gomiti contro le ginocchia e solleva il petto.'),
    short: c('Low squat, chest lifted.', 'Accovacciati, petto alto.'),
    focus: ['hipOpeners', 'lowerBack'], styles: ['vinyasa', 'hatha', 'gentle', 'yin'], frames: [[170, 175, 35, -110, 35, -110, 120, -22, 120, -22, 0, 0, 0, 50, 0]],
  }),
  // ───────────── kneeling ─────────────
  y({
    id: 'tableTop', sanskrit: 'Bharmanasana', position: 'kneeling', level: 1, intensity: 1.5,
    name: n('Tabletop', 'Posizione del tavolo', 'Mesa', 'Table', 'Vierfüßlerstand', 'Mesa'),
    cue: c('Hands under the shoulders, knees under the hips, spine neutral, gaze down between the hands.', 'Mani sotto le spalle, ginocchia sotto i fianchi, colonna neutra, sguardo tra le mani.'),
    short: c('Hands and knees.', 'Mani e ginocchia.'),
    focus: ['core'], styles: ['vinyasa', 'hatha', 'gentle'], frames: [[105, 110, 0, 0, 0, 0, 0, -90, 0, -90]],
  }),
  y({
    id: 'catCow', sanskrit: 'Marjaryasana Bitilasana', position: 'kneeling', level: 1, intensity: 1.5,
    name: n('Cat-Cow', 'Gatto-mucca', 'Gato-vaca', 'Chat-vache', 'Katze-Kuh', 'Gato-vaca'),
    cue: c('Inhale to drop the belly and lift the gaze, exhale to round the spine and draw the chin toward the chest.', 'Inspira, lascia scendere la pancia e solleva lo sguardo; espira, arrotonda la schiena e porta il mento verso il petto.'),
    short: c('Move with the breath.', 'Muoviti con il respiro.'),
    focus: ['spineMobility', 'lowerBack', 'neckUpperBack'], styles: ['vinyasa', 'hatha', 'gentle'],
    frames: [[110, 160, 0, 0, 0, 0, 0, -90, 0, -90, -24], [100, 50, 0, 0, 0, 0, 0, -90, 0, -90, 14]],
  }),
  y({
    id: 'child', sanskrit: 'Balasana', position: 'kneeling', level: 1, intensity: 1,
    name: n('Child\'s Pose', 'Posizione del bambino', 'Postura del niño', 'Posture de l\'enfant', 'Kindhaltung', 'Postura da criança'),
    cue: c('Big toes together, knees wide, sit the hips back to the heels and rest the forehead down, arms long.', 'Alluci uniti, ginocchia aperte, porta i fianchi verso i talloni e appoggia la fronte, braccia lunghe.'),
    short: c('Rest and breathe.', 'Riposa e respira.'),
    focus: ['lowerBack', 'hipOpeners'], styles: ['vinyasa', 'hatha', 'gentle', 'restorative', 'yin', 'ashtanga'], frames: [[72, 75, 85, 85, 85, 85, 60, -90, 60, -90, 6]],
  }),
  y({
    id: 'camel', sanskrit: 'Ustrasana', position: 'kneeling', level: 3, intensity: 3.5,
    name: n('Camel', 'Cammello', 'Camello', 'Chameau', 'Kamel', 'Camelo'),
    cue: c('Kneel with hips over the knees, hands to the low back, lift the chest up and back, reach for the heels if available.', 'In ginocchio con i fianchi sopra le ginocchia, mani alla bassa schiena, solleva il petto in alto e indietro, prendi i talloni se possibile.'),
    short: c('Lift the heart.', 'Solleva il cuore.'),
    focus: ['backbends', 'chestOpening', 'hipFlexors'], styles: ['vinyasa', 'hatha', 'ashtanga'], frames: [[235, 260, 0, 0, 5, 0, 25, -90, 25, -90, -15]],
  }),
  y({
    id: 'lizard', sanskrit: 'Utthan Pristhasana', position: 'kneeling', level: 2, intensity: 3, bilateral: true,
    name: n('Lizard', 'Lucertola', 'Lagartija', 'Lézard', 'Eidechse', 'Lagarto'),
    cue: c('From a low lunge, walk the front foot to the edge of the mat and lower the hands or forearms inside the front foot.', 'Dall\'affondo basso porta il piede al bordo del tappetino e appoggia mani o avambracci all\'interno del piede.'),
    short: c('Melt the hips down.', 'Lascia scendere i fianchi.'),
    focus: ['hipOpeners', 'hipFlexors'], styles: ['vinyasa', 'hatha', 'yin'], frames: [[80, 85, 5, 92, 5, 92, -25, -88, 88, 2]],
  }),
  y({
    id: 'threadNeedle', sanskrit: 'Parsva Balasana', position: 'kneeling', level: 1, intensity: 1.5, bilateral: true,
    name: n('Thread the Needle', 'Infila l\'ago', 'Enhebrar la aguja', 'Enfiler l\'aiguille', 'Nadelöhr', 'Passar a agulha'),
    cue: c('From tabletop, slide one arm under the other and rest the shoulder and temple down, opening the upper back.', 'Dal tavolo, fai scivolare un braccio sotto l\'altro e appoggia spalla e tempia, aprendo la parte alta della schiena.'),
    short: c('Twist the upper back.', 'Ruota la parte alta della schiena.'),
    focus: ['twists', 'shoulders', 'neckUpperBack'], styles: ['vinyasa', 'hatha', 'gentle', 'yin', 'restorative'], frames: [[46, 40, 170, 170, 95, 95, 0, -90, 0, -90, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -55]],
  }),
  // ───────────── seated ─────────────
  y({
    id: 'easySeat', sanskrit: 'Sukhasana', position: 'seated', level: 1, intensity: 1,
    name: n('Easy Seat', 'Posizione facile', 'Postura fácil', 'Posture facile', 'Bequemer Sitz', 'Postura fácil'),
    cue: c('Cross the legs comfortably, sit tall on the sitting bones, hands resting on the knees, soften the face.', 'Incrocia le gambe comodamente, siedi alto sugli ischi, mani sulle ginocchia, rilassa il viso.'),
    short: c('Sit tall.', 'Siedi con la schiena alta.'),
    focus: ['hipOpeners'], styles: ['vinyasa', 'hatha', 'gentle', 'yin', 'restorative', 'ashtanga', 'sunSalutation'], frames: [[180, 180, 10, 60, 10, 60, 95, -90, 95, -90, 0, 0, 0, 55, -75, 0, 30]],
  }),
  y({
    id: 'seatedSideBend', sanskrit: 'Parsva Sukhasana', position: 'seated', level: 1, intensity: 1.5, bilateral: true,
    name: n('Seated Side Bend', 'Flessione laterale seduta', 'Flexión lateral sentada', 'Flexion latérale assise', 'Sitzende Seitbeuge', 'Flexão lateral sentada'),
    cue: c('One hand to the floor beside you, sweep the other arm up and over, lengthening the whole side body.', 'Una mano a terra di fianco, porta l\'altro braccio in alto e oltre, allungando tutto il fianco.'),
    short: c('Lengthen the side.', 'Allunga il fianco.'),
    focus: ['flexibility', 'spineMobility'], styles: ['vinyasa', 'hatha', 'gentle', 'sunSalutation'], frames: [[200, 192, -35, -20, 214, 228, 80, -100, 80, -100, 12, 0, 0, 45, 25]],
  }),
  y({
    id: 'staff', sanskrit: 'Dandasana', position: 'seated', level: 1, intensity: 1.5,
    name: n('Staff', 'Bastone', 'Bastón', 'Bâton', 'Stab', 'Bastão'),
    cue: c('Legs extended, feet flexed, palms beside the hips, lift the chest and lengthen the spine.', 'Gambe distese, piedi a martello, mani accanto ai fianchi, solleva il petto e allunga la colonna.'),
    short: c('Legs long, spine tall.', 'Gambe lunghe, schiena alta.'),
    focus: ['core', 'hamstrings'], styles: ['hatha', 'ashtanga', 'gentle'], frames: [[180, 180, 0, 0, 0, 0, 90, 90, 90, 90]],
  }),
  y({
    id: 'seatedFold', sanskrit: 'Paschimottanasana', position: 'seated', level: 1, intensity: 2,
    name: n('Seated Forward Fold', 'Piegamento in avanti seduto', 'Pinza sentada', 'Pince assise', 'Sitzende Vorbeuge', 'Pinça sentada'),
    cue: c('From staff pose, inhale to lengthen, exhale to fold forward from the hips, holding the shins or feet.', 'Dal bastone, inspira e allungati, espira e piegati in avanti dalle anche, prendendo stinchi o piedi.'),
    short: c('Fold from the hips.', 'Piegati dalle anche.'),
    focus: ['hamstrings', 'flexibility', 'lowerBack'], styles: ['vinyasa', 'hatha', 'gentle', 'ashtanga', 'yin'], frames: [[105, 95, 50, 75, 50, 75, 90, 90, 90, 90, 16]],
  }),
  y({
    id: 'headToKnee', sanskrit: 'Janu Sirsasana', position: 'seated', level: 1, intensity: 2, bilateral: true,
    name: n('Head-to-Knee', 'Testa al ginocchio', 'Cabeza a la rodilla', 'Tête au genou', 'Kopf-zum-Knie', 'Cabeça ao joelho'),
    cue: c('One leg long, the other foot to the inner thigh, turn the chest toward the long leg and fold forward.', 'Una gamba distesa, l\'altro piede all\'interno della coscia, ruota il petto verso la gamba lunga e piegati in avanti.'),
    short: c('Fold over the long leg.', 'Piegati sulla gamba distesa.'),
    focus: ['hamstrings', 'flexibility'], styles: ['vinyasa', 'hatha', 'gentle', 'ashtanga', 'yin'], frames: [[105, 95, 50, 75, 50, 75, 95, -55, 90, 90, 16, 0, 0, 0, 0, 0, 0, 0, 0, 65, -55]],
  }),
  y({
    id: 'boundAngle', sanskrit: 'Baddha Konasana', position: 'seated', level: 1, intensity: 1.5,
    name: n('Bound Angle', 'Angolo legato', 'Ángulo atado', 'Angle lié', 'Schmetterling', 'Ângulo amarrado'),
    cue: c('Soles of the feet together, knees open wide, hold the feet and lengthen the spine, fold forward if it feels good.', 'Piante dei piedi unite, ginocchia aperte, prendi i piedi e allunga la colonna, piegati in avanti se è piacevole.'),
    short: c('Knees open wide.', 'Ginocchia aperte.'),
    focus: ['hipOpeners', 'flexibility'], styles: ['vinyasa', 'hatha', 'gentle', 'yin', 'restorative'], frames: [[180, 180, 30, 60, 30, 60, 100, -95, 100, -95, 0, 0, 0, 62, -82]],
  }),
  y({
    id: 'seatedTwist', sanskrit: 'Ardha Matsyendrasana', position: 'seated', level: 2, intensity: 2, bilateral: true,
    name: n('Seated Twist', 'Torsione seduta', 'Torsión sentada', 'Torsion assise', 'Sitzende Drehung', 'Torção sentada'),
    cue: c('Cross one foot over the opposite knee, inhale to lengthen, exhale to twist from the belly toward the bent knee.', 'Incrocia un piede oltre il ginocchio opposto, inspira e allungati, espira e ruota dall\'addome verso il ginocchio piegato.'),
    short: c('Lengthen, then twist.', 'Allungati, poi ruota.'),
    focus: ['twists', 'spineMobility', 'lowerBack'], styles: ['vinyasa', 'hatha', 'gentle', 'ashtanga'], frames: [[180, 165, -25, -5, 50, 150, 90, -78, 150, 0, 0, 0, 0, 0, 0, 0, 0, 30, 0, 20, 0, 0, 45]],
  }),
  y({
    id: 'boat', sanskrit: 'Navasana', position: 'seated', level: 2, intensity: 4,
    name: n('Boat', 'Barca', 'Barco', 'Bateau', 'Boot', 'Barco'),
    cue: c('Balance on the sitting bones, lift the shins parallel to the floor, chest lifted, arms reaching forward.', 'Bilanciati sugli ischi, solleva gli stinchi paralleli al pavimento, petto alto, braccia in avanti.'),
    short: c('Lift the chest, engage the core.', 'Petto alto, addome attivo.'),
    focus: ['core'], styles: ['vinyasa', 'hatha', 'ashtanga'], frames: [[212, 200, 100, 100, 100, 100, 135, 85, 135, 85]],
  }),
  y({
    id: 'pigeon', sanskrit: 'Eka Pada Rajakapotasana', position: 'seated', level: 2, intensity: 2.5, bilateral: true,
    name: n('Pigeon', 'Piccione', 'Paloma', 'Pigeon', 'Taube', 'Pombo'),
    cue: c('Front shin across the mat, back leg long behind you, square the hips and walk the hands forward to fold.', 'Stinco anteriore di traverso, gamba posteriore lunga dietro, bacino frontale, cammina con le mani in avanti per piegarti.'),
    short: c('Open the outer hip.', 'Apri l\'anca esterna.'),
    focus: ['hipOpeners', 'glutes', 'hipFlexors'], styles: ['vinyasa', 'hatha', 'gentle', 'yin'], frames: [[127, 135, -29, 10, -29, 10, 94, -92, -89, -89, 0, 0, 0, 0, 0, 0, 0, 0, 0, 32, -74]],
  }),
  y({
    id: 'sleepingSwan', sanskrit: 'Sleeping Swan', position: 'seated', level: 1, intensity: 1.5, bilateral: true,
    name: n('Sleeping Swan', 'Cigno addormentato', 'Cisne dormido', 'Cygne endormi', 'Schlafender Schwan', 'Cisne adormecido'),
    cue: c('From pigeon, fold the torso over the front shin, rest the forehead on the hands and let gravity do the work.', 'Dal piccione, piega il busto sopra lo stinco, appoggia la fronte sulle mani e lascia lavorare la gravità.'),
    short: c('Surrender into the hip.', 'Abbandonati nell\'anca.'),
    focus: ['hipOpeners', 'glutes'], styles: ['yin', 'gentle', 'restorative'], frames: [[88, 90, 92, 92, 92, 92, -90, -90, 88, -92, 6]],
  }),
  y({
    id: 'butterfly', sanskrit: 'Butterfly', position: 'seated', level: 1, intensity: 1,
    name: n('Butterfly', 'Farfalla', 'Mariposa', 'Papillon', 'Schmetterling (Yin)', 'Borboleta'),
    cue: c('Soles together with the feet further away, round the spine forward and let the head hang heavy.', 'Piante unite con i piedi più lontani, arrotonda la colonna in avanti e lascia la testa pesante.'),
    short: c('Round and soften.', 'Arrotonda e ammorbidisci.'),
    focus: ['hipOpeners', 'lowerBack'], styles: ['yin', 'restorative', 'gentle'], frames: [[118, 82, 40, 55, 40, 55, 98, -63, 98, -63, 9, 0, 0, 50, -38]],
  }),
  y({
    id: 'caterpillar', sanskrit: 'Caterpillar', position: 'seated', level: 1, intensity: 1,
    name: n('Caterpillar', 'Bruco', 'Oruga', 'Chenille', 'Raupe', 'Lagarta'),
    cue: c('Legs long, let the spine round forward over the legs without effort, knees can bend.', 'Gambe lunghe, lascia che la colonna si arrotondi sulle gambe senza sforzo, le ginocchia possono piegarsi.'),
    short: c('Let it be easy.', 'Lascia che sia facile.'),
    focus: ['hamstrings', 'lowerBack'], styles: ['yin'], frames: [[100, 62, 50, 78, 50, 78, 88, 92, 88, 92, 22]],
  }),
  y({
    id: 'dragon', sanskrit: 'Dragon', position: 'kneeling', level: 1, intensity: 1.5, bilateral: true,
    name: n('Dragon', 'Drago', 'Dragón', 'Dragon', 'Drache', 'Dragão'),
    cue: c('A long low lunge with the back knee down, hands on blocks, let the hips sink and stay still.', 'Un affondo basso lungo con il ginocchio dietro a terra, mani sui blocchi, lascia scendere i fianchi e resta immobile.'),
    short: c('Let the hips sink.', 'Lascia scendere i fianchi.'),
    focus: ['hipFlexors', 'hipOpeners'], styles: ['yin'], frames: [[135, 145, 10, 5, 10, 5, -40, -88, 88, 2]],
  }),
  y({
    id: 'saddle', sanskrit: 'Saddle', position: 'supine', level: 2, intensity: 1.5,
    name: n('Saddle', 'Sella', 'Silla de montar', 'Selle', 'Sattel', 'Sela'),
    cue: c('Sitting between or on the heels, lean back onto the hands, forearms or a bolster, feeling the front of the thighs.', 'Seduto tra o sui talloni, inclinati indietro su mani, avambracci o cuscino, sentendo la parte anteriore delle cosce.'),
    short: c('Lean back slowly.', 'Inclinati lentamente indietro.'),
    focus: ['quads', 'hipFlexors', 'backbends'], styles: ['yin'], frames: [[-96, -96, -100, -100, -100, -100, 90, -85, 90, -85, -6, 0, 0, 5, 26]],
  }),
  // ───────────── prone ─────────────
  y({
    id: 'sphinx', sanskrit: 'Salamba Bhujangasana', position: 'prone', level: 1, intensity: 1.5,
    name: n('Sphinx', 'Sfinge', 'Esfinge', 'Sphinx', 'Sphinx', 'Esfinge'),
    cue: c('Elbows under the shoulders, forearms parallel, lift the chest gently and keep the legs relaxed.', 'Gomiti sotto le spalle, avambracci paralleli, solleva dolcemente il petto e mantieni le gambe rilassate.'),
    short: c('Gentle backbend.', 'Leggero piegamento indietro.'),
    focus: ['backbends', 'lowerBack'], styles: ['gentle', 'yin', 'hatha', 'restorative'], frames: [[115, 140, 0, 90, 0, 90, -90, -90, -90, -90, -6]],
  }),
  y({
    id: 'locust', sanskrit: 'Salabhasana', position: 'prone', level: 2, intensity: 3.5,
    name: n('Locust', 'Locusta', 'Langosta', 'Sauterelle', 'Heuschrecke', 'Gafanhoto'),
    cue: c('Lying on the belly, reach the arms back, lift the chest, arms and legs together, lengthening through the crown.', 'Sulla pancia, porta le braccia indietro, solleva petto, braccia e gambe insieme, allungando dalla sommità della testa.'),
    short: c('Lift everything.', 'Solleva tutto.'),
    focus: ['backbends', 'lowerBack', 'glutes'], styles: ['vinyasa', 'hatha', 'ashtanga'], frames: [[114, 120, -70, -70, -70, -70, -74, -74, -74, -74, -12]],
  }),
  y({
    id: 'bow', sanskrit: 'Dhanurasana', position: 'prone', level: 3, intensity: 4,
    name: n('Bow', 'Arco', 'Arco', 'Arc', 'Bogen', 'Arco'),
    cue: c('Bend the knees and hold the ankles, kick the feet into the hands to lift the chest and thighs.', 'Piega le ginocchia e prendi le caviglie, spingi i piedi nelle mani per sollevare petto e cosce.'),
    short: c('Kick back, lift up.', 'Spingi indietro, sali.'),
    focus: ['backbends', 'chestOpening', 'quads'], styles: ['vinyasa', 'hatha', 'ashtanga'], frames: [[118, 133, -100, -100, -100, -100, -70, 150, -70, 150, -12]],
  }),
  // ───────────── supine ─────────────
  y({
    id: 'bridge', sanskrit: 'Setu Bandha Sarvangasana', position: 'supine', level: 1, intensity: 3,
    name: n('Bridge', 'Ponte', 'Puente', 'Pont', 'Brücke', 'Ponte'),
    cue: c('Feet hip-width under the knees, press through the feet to lift the hips, roll the shoulders under.', 'Piedi alla larghezza delle anche sotto le ginocchia, spingi sui piedi per sollevare i fianchi, porta le spalle sotto.'),
    short: c('Lift the hips.', 'Solleva i fianchi.'),
    focus: ['backbends', 'glutes', 'chestOpening'], styles: ['vinyasa', 'hatha', 'gentle', 'ashtanga'], frames: [[-45, -80, 90, 90, 90, 90, 100, -5, 100, -5, -6]],
  }),
  y({
    id: 'wheel', sanskrit: 'Urdhva Dhanurasana', position: 'supine', level: 5, intensity: 5,
    name: n('Wheel', 'Ruota', 'Rueda', 'Roue', 'Rad', 'Roda'),
    cue: c('Hands by the ears, fingers toward the shoulders, press up through hands and feet into a full backbend.', 'Mani accanto alle orecchie, dita verso le spalle, spingi su mani e piedi in un piegamento completo.'),
    short: c('Press up.', 'Spingi in alto.'),
    focus: ['backbends', 'chestOpening', 'shoulders', 'armStrength'], styles: ['vinyasa', 'ashtanga'], // hips the highest point, shoulders low over the hands, arms angled back to the mat
    frames: [[-55, -20, -40, -40, -40, -40, 30, -10, 30, -10, -18]],
  }),
  y({
    id: 'supineTwist', sanskrit: 'Supta Matsyendrasana', position: 'supine', level: 1, intensity: 1, bilateral: true,
    name: n('Supine Twist', 'Torsione supina', 'Torsión supina', 'Torsion allongée', 'Liegende Drehung', 'Torção deitada'),
    cue: c('Draw one knee into the chest and guide it across the body, opening the opposite arm and turning the gaze away.', 'Porta un ginocchio al petto e guidalo dall\'altra parte, apri il braccio opposto e gira lo sguardo nella direzione opposta.'),
    short: c('Let the knee fall across.', 'Lascia cadere il ginocchio di lato.'),
    focus: ['twists', 'lowerBack', 'spineMobility'], styles: ['vinyasa', 'hatha', 'gentle', 'yin', 'restorative', 'ashtanga'], frames: [[-90, -98, -90, -90, -90, -90, 150, 60, 150, 60, 0, 0, 0, 0, 0, 90, 88]],
  }),
  y({
    id: 'happyBaby', sanskrit: 'Ananda Balasana', position: 'supine', level: 1, intensity: 1.5,
    name: n('Happy Baby', 'Bambino felice', 'Bebé feliz', 'Bébé heureux', 'Glückliches Baby', 'Bebê feliz'),
    cue: c('Hold the outer edges of the feet, knees toward the armpits, let the low back melt into the mat.', 'Prendi il bordo esterno dei piedi, ginocchia verso le ascelle, lascia la bassa schiena sciogliersi sul tappetino.'),
    short: c('Rock gently.', 'Dondola dolcemente.'),
    focus: ['hipOpeners', 'lowerBack'], styles: ['vinyasa', 'hatha', 'gentle', 'yin'], frames: [[-90, -92, 175, 180, 175, 180, -100, 180, -100, 180, 0, 0, 0, 30, 10, 0, 28]],
  }),
  y({
    id: 'kneesToChest', sanskrit: 'Apanasana', position: 'supine', level: 1, intensity: 1,
    name: n('Knees to Chest', 'Ginocchia al petto', 'Rodillas al pecho', 'Genoux à la poitrine', 'Knie zur Brust', 'Joelhos ao peito'),
    cue: c('Hug both knees into the chest, rock gently side to side to massage the low back.', 'Abbraccia le ginocchia al petto, dondola dolcemente da un lato all\'altro per massaggiare la bassa schiena.'),
    short: c('Hug the knees.', 'Abbraccia le ginocchia.'),
    focus: ['lowerBack'], styles: ['vinyasa', 'hatha', 'gentle', 'restorative', 'yin', 'ashtanga'], frames: [[-90, -95, 140, 115, 140, 115, -145, 90, -145, 90, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -50, 0.75]],
  }),
  y({
    id: 'recliningBound', sanskrit: 'Supta Baddha Konasana', position: 'supine', level: 1, intensity: 1,
    name: n('Reclining Bound Angle', 'Angolo legato supino', 'Ángulo atado reclinado', 'Angle lié allongé', 'Liegender Schmetterling', 'Ângulo amarrado deitado'),
    cue: c('Lying on the back, soles together, knees falling open, supported by cushions if needed, hands on the belly.', 'Sdraiato sulla schiena, piante unite, ginocchia aperte, sostenute da cuscini se serve, mani sulla pancia.'),
    short: c('Open and receive.', 'Apriti e accogli.'),
    focus: ['hipOpeners', 'chestOpening'], styles: ['restorative', 'yin', 'gentle'], frames: [[-90, -90, 80, 80, 80, 80, 135, -45, 135, -45, 0, 0, 0, 84, -72]],
  }),
  // pregnancy final rest: sitting back against a wall, never flat on the back (styles: [] = never picked as a pose)
  y({
    id: 'wallSupportedRest', position: 'seated', level: 1, intensity: 0.5,
    name: n('Supported Rest Against the Wall', 'Riposo sostenuto alla parete', 'Descanso apoyado en la pared', 'Repos soutenu contre le mur', 'Gestützte Ruhe an der Wand', 'Descanso apoiado na parede'),
    cue: c('Sit on a cushion with the back leaning on a wall or on stacked cushions, soles together and knees resting open, hands on the belly. Let the support carry your weight.', 'Siediti su un cuscino con la schiena appoggiata alla parete o a dei cuscini impilati, piante unite e ginocchia aperte e rilassate, mani sulla pancia. Lascia che il sostegno porti il tuo peso.'),
    short: c('Lean back and rest.', 'Appoggiati e riposa.'),
    focus: [], styles: [], frames: [[190, 184, 22, 75, 22, 75, 100, -95, 100, -95, 0, 0, 0, 62, -82]],
    met: 1.3,
  }),
  y({
    id: 'supportedFish', sanskrit: 'Supported Matsyasana', position: 'supine', level: 1, intensity: 1,
    name: n('Supported Fish', 'Pesce supportato', 'Pez con apoyo', 'Poisson soutenu', 'Gestützter Fisch', 'Peixe apoiado'),
    cue: c('A bolster or blocks under the upper back, arms open to the sides, chest gently lifted and the head supported.', 'Un cuscino o dei blocchi sotto la parte alta della schiena, braccia aperte, petto leggermente sollevato e testa sostenuta.'),
    short: c('Heart softly open.', 'Cuore dolcemente aperto.'),
    focus: ['chestOpening', 'backbends'], styles: ['restorative', 'yin', 'gentle', 'hatha'], frames: [[-90, -115, 85, 85, 85, 85, 90, 90, 90, 90, -14, 0, 0, 0, 0, 0, 40]],
  }),
  y({
    id: 'legsUpWall', sanskrit: 'Viparita Karani', position: 'supine', level: 1, intensity: 1,
    name: n('Legs Up the Wall', 'Gambe al muro', 'Piernas en la pared', 'Jambes au mur', 'Beine an der Wand', 'Pernas na parede'),
    cue: c('Lie on the back with the legs resting up a wall, arms relaxed, let the blood flow back toward the heart.', 'Sdraiati sulla schiena con le gambe appoggiate al muro, braccia rilassate, lascia che il sangue torni verso il cuore.'),
    short: c('Legs up, let go.', 'Gambe in alto, lascia andare.'),
    focus: ['inversions', 'hamstrings'], styles: ['restorative', 'yin', 'gentle', 'hatha'], frames: [[-90, -90, 88, 88, 88, 88, 180, 180, 180, 180]],
  }),
  y({
    id: 'shoulderStand', sanskrit: 'Salamba Sarvangasana', position: 'inverted', level: 4, intensity: 4,
    name: n('Shoulder Stand', 'Candela', 'Vela', 'Chandelle', 'Schulterstand', 'Vela'),
    cue: c('Hands support the back, lift the legs to the sky, weight on the shoulders not the neck, keep the gaze still.', 'Mani a sostegno della schiena, solleva le gambe verso il cielo, peso sulle spalle non sul collo, sguardo fermo.'),
    short: c('Weight on the shoulders.', 'Peso sulle spalle.'),
    focus: ['inversions', 'core', 'neckUpperBack'], styles: ['hatha', 'ashtanga', 'vinyasa'], frames: [[-5, -90, 65, -150, 65, -150, 180, 180, 180, 180]],
  }),
  y({
    id: 'plow', sanskrit: 'Halasana', position: 'inverted', level: 4, intensity: 3.5,
    name: n('Plow', 'Aratro', 'Arado', 'Charrue', 'Pflug', 'Arado'),
    cue: c('From shoulder stand lower the feet over the head toward the floor, arms long behind the back.', 'Dalla candela porta i piedi oltre la testa verso il pavimento, braccia lunghe dietro la schiena.'),
    short: c('Feet over the head.', 'Piedi oltre la testa.'),
    focus: ['inversions', 'hamstrings', 'neckUpperBack'], styles: ['hatha', 'ashtanga'], frames: [[-5, -90, 90, 90, 90, 90, -48, -48, -48, -48]],
  }),
  // ───────────── arm balances / inversions ─────────────
  y({
    id: 'forearmPlank', sanskrit: 'Makara Adho Mukha Svanasana', position: 'armBalance', level: 2, intensity: 4,
    name: n('Forearm Plank', 'Plank sugli avambracci', 'Plancha de antebrazos', 'Planche sur avant-bras', 'Unterarmstütz', 'Prancha nos antebraços'),
    cue: c('Elbows under the shoulders, press the forearms down, draw the navel in and keep the hips level.', 'Gomiti sotto le spalle, premi gli avambracci, porta l\'ombelico dentro e mantieni i fianchi in linea.'),
    short: c('Hold strong.', 'Tieni forte.'),
    focus: ['core', 'shoulders'], styles: ['vinyasa', 'hatha'], frames: [[99, 99, 0, 90, 0, 90, -80, -80, -80, -80]],
  }),
  y({
    id: 'sidePlank', sanskrit: 'Vasisthasana', position: 'armBalance', level: 3, intensity: 4, bilateral: true,
    name: n('Side Plank', 'Plank laterale', 'Plancha lateral', 'Planche latérale', 'Seitstütz', 'Prancha lateral'),
    cue: c('Stack the feet and hips, press the bottom hand firmly down, lift the hips and reach the top arm to the sky.', 'Impila piedi e fianchi, premi bene la mano a terra, solleva i fianchi e porta il braccio in alto verso il cielo.'),
    short: c('Lift the hips.', 'Solleva i fianchi.'),
    focus: ['core', 'armStrength', 'balance'], styles: ['vinyasa', 'hatha', 'ashtanga'], frames: [[114, 110, 180, 180, 0, 0, -66, -66, -66, -66]],
  }),
  y({
    id: 'dolphin', sanskrit: 'Ardha Pincha Mayurasana', position: 'inverted', level: 2, intensity: 3.5,
    name: n('Dolphin', 'Delfino', 'Delfín', 'Dauphin', 'Delfin', 'Golfinho'),
    cue: c('Forearms down shoulder-width apart, lift the hips and walk the feet in, shoulders away from the ears.', 'Avambracci a terra alla larghezza delle spalle, solleva i fianchi e avvicina i piedi, spalle lontane dalle orecchie.'),
    short: c('Hips high, shoulders strong.', 'Fianchi alti, spalle forti.'),
    focus: ['shoulders', 'inversions', 'armStrength'], styles: ['vinyasa', 'hatha'], frames: [[45, 30, 0, 90, 0, 90, -35, -35, -35, -35]],
  }),
  y({
    id: 'crow', sanskrit: 'Bakasana', position: 'armBalance', level: 4, intensity: 4.5,
    name: n('Crow', 'Corvo', 'Cuervo', 'Corbeau', 'Krähe', 'Corvo'),
    cue: c('Hands planted, knees high on the backs of the arms, shift the weight forward and lift one foot then the other.', 'Mani ben piantate, ginocchia alte sul retro delle braccia, sposta il peso in avanti e solleva un piede poi l\'altro.'),
    short: c('Lean forward, lift.', 'Sporgiti in avanti, sali.'),
    focus: ['armBalances', 'armStrength', 'core'], styles: ['vinyasa', 'hatha'], // elbows bent, knees resting on the upper arms, hips up and the feet lifted off the mat
    frames: [[75, 100, -40, 5, -40, 5, 62, -115, 62, -115, 10, 0, 0, 22, 12]],
  }),
  y({
    id: 'headstand', sanskrit: 'Salamba Sirsasana', position: 'inverted', level: 5, intensity: 4.5,
    name: n('Supported Headstand', 'Verticale sulla testa', 'Parada de cabeza', 'Posture sur la tête', 'Kopfstand', 'Parada de cabeça'),
    cue: c('Forearms down with fingers interlaced, crown of the head lightly down, walk the feet in and lift the legs with control.', 'Avambracci a terra con le dita intrecciate, sommità della testa appoggiata, avvicina i piedi e solleva le gambe con controllo.'),
    short: c('Lift with control.', 'Sali con controllo.'),
    focus: ['inversions', 'core', 'shoulders', 'armBalances'], styles: ['hatha', 'ashtanga', 'vinyasa'], frames: [[0, 0, -15, 90, -15, 90, 180, 180, 180, 180, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -42]],
  }),
  // ───────────── rest ─────────────
  y({
    id: 'savasana', sanskrit: 'Savasana', position: 'supine', level: 1, intensity: 0,
    name: n('Final Relaxation', 'Rilassamento finale', 'Relajación final', 'Relaxation finale', 'Endentspannung', 'Relaxamento final'),
    cue: c('Lie on the back, legs long and apart, arms by the sides with the palms up. Let the body be completely heavy.', 'Sdraiati sulla schiena, gambe lunghe e divaricate, braccia lungo i fianchi con i palmi in alto. Lascia il corpo completamente pesante.'),
    short: c('Let everything go.', 'Lascia andare tutto.'),
    focus: [], styles: ['vinyasa', 'hatha', 'gentle', 'restorative', 'yin', 'ashtanga', 'sunSalutation'], frames: [[-90, -90, 85, 88, 85, 88, 90, 90, 90, 90]],
    met: 1.3,
  }),
];

/** Core poses plus the extended catalog (figures borrowed from core poses). */
// (chair poses last: they are no base for the catalog, and only chair yoga picks them)
export const YOGA: Move[] = translateCues([...YOGA_CORE, ...buildYogaCatalog(YOGA_CORE), ...CHAIR_YOGA]);

export const YOGA_BY_ID: Record<string, Move> = Object.fromEntries(YOGA.map((m) => [m.id, m]));
