/**
 * The teacher's own words: the lines that make guidance sound like a person and not a list of
 * pose names. Down Dog's teacher leads every flow step with the breath ("inhale, arms up";
 * "exhale, fold"), explains a pose only the first time, says "again" when it comes back, gives
 * refinements that belong to the pose being held (hips, hamstrings, balance…) and, in a workout,
 * changes the encouragement every time and announces what comes next. These banks give the cue
 * builders that variety; every line is recorded once by the voice (scripts/tts-corpus.ts).
 */
import { tr } from './phrases';
import type { FocusArea, L10n, Lang, Move, Position } from './types';

type Bank = L10n[];
const l = (en: string, it: string, es: string, fr: string, de: string, pt: string): L10n => ({ en, it, es, fr, de, pt });

/** Pose-specific refinements while holding, by what the pose works. */
export const FOCUS_LINES: Partial<Record<FocusArea, Bank>> = {
  hipOpeners: [
    l('Let the hips get heavy, and give them time to open.', 'Lascia i fianchi pesanti e dai loro il tempo di aprirsi.', 'Deja que las caderas pesen y dales tiempo para abrirse.', "Laisse les hanches devenir lourdes, et donne-leur le temps de s'ouvrir.", 'Lass die Hüften schwer werden und gib ihnen Zeit, sich zu öffnen.', 'Deixe os quadris pesados e dê tempo para eles se abrirem.'),
    l('If you feel anything in the knee, back off a little.', "Se senti qualcosa nel ginocchio, torna un po' indietro.", 'Si notas algo en la rodilla, retrocede un poco.', 'Si tu sens quelque chose dans le genou, recule un peu.', 'Wenn du etwas im Knie spürst, geh ein wenig zurück.', 'Se sentir algo no joelho, recue um pouco.'),
  ],
  hipFlexors: [
    l('Sink the hips forward and feel the front of the hip release.', "Porta il bacino in avanti e senti rilassarsi la parte anteriore dell'anca.", 'Lleva la pelvis hacia delante y siente cómo se suelta la parte delantera de la cadera.', "Avance le bassin et sens l'avant de la hanche se relâcher.", 'Schieb das Becken nach vorn und spür, wie die Vorderseite der Hüfte loslässt.', 'Leve o quadril para a frente e sinta a frente da anca relaxar.'),
    l('Draw the belly in a little to protect the lower back.', "Porta l'ombelico un po' verso dentro per proteggere la schiena bassa.", 'Mete un poco el ombligo para proteger la zona lumbar.', 'Rentre un peu le nombril pour protéger le bas du dos.', 'Zieh den Bauchnabel etwas ein, um den unteren Rücken zu schützen.', 'Puxe um pouco o umbigo para dentro para proteger a lombar.'),
  ],
  hamstrings: [
    l('If the lower back is rounding, bend the knees a little.', "Se la schiena bassa si incurva, piega un po' le ginocchia.", 'Si la zona lumbar se redondea, dobla un poco las rodillas.', 'Si le bas du dos s’arrondit, plie un peu les genoux.', 'Wenn sich der untere Rücken rundet, beug die Knie ein wenig.', 'Se a lombar arredondar, dobre um pouco os joelhos.'),
    l('Lead with the chest rather than the head, and feel the back of the legs lengthen.', 'Porta avanti il petto invece della testa e senti allungarsi il retro delle gambe.', 'Lleva el pecho hacia delante en lugar de la cabeza y siente cómo se alarga la parte de atrás de las piernas.', "Avance la poitrine plutôt que la tête, et sens l'arrière des jambes s'allonger.", 'Führ mit der Brust statt mit dem Kopf und spür, wie die Rückseite der Beine länger wird.', 'Leve o peito à frente em vez da cabeça e sinta a parte de trás das pernas alongar.'),
  ],
  core: [
    l('Keep the belly engaged, and keep breathing.', "Tieni l'addome attivo e continua a respirare.", 'Mantén el abdomen activo y sigue respirando.', 'Garde le ventre engagé, et continue de respirer.', 'Halte den Bauch aktiv und atme weiter.', 'Mantenha o abdômen ativo e continue respirando.'),
    l('Draw the navel toward the spine on every exhale.', 'A ogni espirazione porta l’ombelico verso la colonna.', 'En cada exhalación lleva el ombligo hacia la columna.', 'À chaque expiration, rapproche le nombril de la colonne.', 'Zieh mit jedem Ausatmen den Nabel Richtung Wirbelsäule.', 'A cada expiração, leve o umbigo em direção à coluna.'),
  ],
  lowerBack: [
    l('Let the lower back soften and spread.', 'Lascia che la schiena bassa si ammorbidisca e si allarghi.', 'Deja que la zona lumbar se suavice y se ensanche.', 'Laisse le bas du dos se détendre et s’élargir.', 'Lass den unteren Rücken weich und breit werden.', 'Deixe a lombar suavizar e se alargar.'),
  ],
  backbends: [
    l('Lift through the chest, and keep the back of the neck long.', 'Solleva il petto e tieni lunga la parte posteriore del collo.', 'Eleva el pecho y mantén larga la nuca.', 'Soulève la poitrine, et garde la nuque longue.', 'Heb die Brust und halte den Nacken lang.', 'Eleve o peito e mantenha a nuca longa.'),
    l('Breathe into the front of the body as it opens.', 'Respira nella parte anteriore del corpo mentre si apre.', 'Respira hacia la parte delantera del cuerpo mientras se abre.', "Respire dans l'avant du corps pendant qu'il s'ouvre.", 'Atme in die Vorderseite des Körpers, während sie sich öffnet.', 'Respire na frente do corpo enquanto ela se abre.'),
  ],
  shoulders: [
    l('Let the shoulders slide away from the ears.', 'Lascia scivolare le spalle lontano dalle orecchie.', 'Deja que los hombros se alejen de las orejas.', 'Laisse les épaules glisser loin des oreilles.', 'Lass die Schultern von den Ohren weggleiten.', 'Deixe os ombros deslizarem para longe das orelhas.'),
  ],
  twists: [
    l('Grow taller as you breathe in, and twist a little deeper as you breathe out.', "Allungati quando inspiri e ruota un po' di più quando espiri.", 'Crece al inhalar y gira un poco más al exhalar.', "Grandis à l'inspiration, et tourne un peu plus à l'expiration.", 'Werde beim Einatmen länger und dreh dich beim Ausatmen etwas tiefer.', 'Cresça ao inspirar e gire um pouco mais ao expirar.'),
    l('Let the twist start from the belly, not the neck.', "Lascia partire la torsione dall'addome, non dal collo.", 'Deja que el giro empiece en el abdomen, no en el cuello.', 'Laisse la torsion partir du ventre, pas du cou.', 'Lass die Drehung im Bauch beginnen, nicht im Nacken.', 'Deixe a torção começar no abdômen, não no pescoço.'),
  ],
  balance: [
    l('Find a point that does not move, and rest your gaze there.', 'Trova un punto fermo davanti a te e appoggia lì lo sguardo.', 'Busca un punto fijo delante de ti y apoya ahí la mirada.', 'Trouve un point fixe devant toi et pose-y le regard.', 'Such dir einen festen Punkt vor dir und lass den Blick dort ruhen.', 'Encontre um ponto fixo à sua frente e apoie o olhar ali.'),
    l('If you wobble, that is fine: come back to your point calmly.', 'Se oscilli va bene: torna con calma al tuo punto.', 'Si te tambaleas, no pasa nada: vuelve con calma a tu punto.', "Si tu vacilles, ce n'est rien : reviens calmement à ton point.", 'Wenn du wackelst, ist das in Ordnung: komm ruhig zu deinem Punkt zurück.', 'Se oscilar, tudo bem: volte com calma ao seu ponto.'),
  ],
  armStrength: [
    l('Spread the fingers wide and press the whole hand into the mat.', 'Apri bene le dita e premi tutta la mano sul tappetino.', 'Abre bien los dedos y presiona toda la mano contra la esterilla.', 'Écarte bien les doigts et presse toute la main dans le tapis.', 'Spreiz die Finger weit und drück die ganze Hand in die Matte.', 'Abra bem os dedos e pressione a mão inteira no tapete.'),
  ],
  legStrength: [
    l('Feel the legs working, and keep the breath smooth.', 'Senti lavorare le gambe e tieni il respiro fluido.', 'Siente cómo trabajan las piernas y mantén la respiración fluida.', 'Sens les jambes travailler, et garde un souffle fluide.', 'Spür die Beine arbeiten und halte den Atem ruhig.', 'Sinta as pernas trabalhando e mantenha a respiração fluida.'),
    l('Root down through both feet.', 'Radica bene a terra entrambi i piedi.', 'Enraíza bien ambos pies en el suelo.', 'Ancre bien les deux pieds dans le sol.', 'Verwurzle beide Füße fest im Boden.', 'Enraíze bem os dois pés no chão.'),
  ],
  quads: [
    l('Stop where you feel a gentle stretch in the front of the thigh.', 'Fermati dove senti un allungamento delicato nella parte anteriore della coscia.', 'Detente donde sientas un estiramiento suave en la parte delantera del muslo.', "Arrête-toi là où tu sens un étirement doux à l'avant de la cuisse.", 'Bleib dort, wo du eine sanfte Dehnung vorn im Oberschenkel spürst.', 'Pare onde sentir um alongamento suave na frente da coxa.'),
  ],
  chestOpening: [
    l('Broaden across the collarbones and let the chest open.', 'Allarga le clavicole e lascia aprire il petto.', 'Ensancha las clavículas y deja que el pecho se abra.', "Élargis les clavicules et laisse la poitrine s'ouvrir.", 'Mach die Schlüsselbeine breit und lass die Brust sich öffnen.', 'Alargue as clavículas e deixe o peito se abrir.'),
  ],
  neckUpperBack: [
    l('Let the head be heavy, and release the jaw.', 'Lascia la testa pesante e rilassa la mascella.', 'Deja la cabeza pesada y relaja la mandíbula.', 'Laisse la tête lourde, et relâche la mâchoire.', 'Lass den Kopf schwer werden und lös den Kiefer.', 'Deixe a cabeça pesada e relaxe a mandíbula.'),
  ],
  glutes: [
    l('Feel the outer hip begin to let go.', "Senti l'esterno dell'anca che comincia a lasciare andare.", 'Siente cómo la parte externa de la cadera empieza a soltarse.', "Sens l'extérieur de la hanche commencer à lâcher.", 'Spür, wie die Außenseite der Hüfte loszulassen beginnt.', 'Sinta a parte externa do quadril começar a soltar.'),
  ],
  spineMobility: [
    l('Move slowly, one vertebra at a time.', 'Muoviti lentamente, una vertebra alla volta.', 'Muévete despacio, vértebra a vértebra.', 'Bouge lentement, une vertèbre après l’autre.', 'Beweg dich langsam, Wirbel für Wirbel.', 'Mova-se devagar, uma vértebra de cada vez.'),
  ],
  inversions: [
    l('Keep the neck free, and come out whenever you need to.', 'Tieni il collo libero ed esci quando ne hai bisogno.', 'Mantén el cuello libre y sal cuando lo necesites.', 'Garde le cou libre, et sors quand tu en as besoin.', 'Halte den Nacken frei und komm heraus, wann immer du es brauchst.', 'Mantenha o pescoço livre e saia quando precisar.'),
  ],
  armBalances: [
    l('Shift the weight forward slowly, and keep the gaze a little ahead.', "Sposta lentamente il peso in avanti e tieni lo sguardo un po' più avanti.", 'Lleva el peso despacio hacia delante y mantén la mirada un poco adelantada.', 'Avance lentement le poids, et garde le regard un peu devant.', 'Verlagere das Gewicht langsam nach vorn und richte den Blick etwas nach vorn.', 'Leve o peso devagar para a frente e mantenha o olhar um pouco adiante.'),
  ],
};

/** A line for where the body is, when the pose has no focus line left. */
export const POSITION_LINES: Partial<Record<Position, L10n>> = {
  standing: l('Keep the weight even across both feet.', 'Distribuisci il peso in modo uniforme su entrambi i piedi.', 'Reparte el peso por igual en ambos pies.', 'Répartis le poids sur les deux pieds.', 'Verteil das Gewicht gleichmäßig auf beide Füße.', 'Distribua o peso igualmente nos dois pés.'),
  seated: l('Sit tall on the sitting bones.', 'Siedi alto sugli ischi.', 'Siéntate alto sobre los isquiones.', "Assieds-toi bien droit sur les ischions.", 'Sitz aufrecht auf den Sitzbeinhöckern.', 'Sente-se alto sobre os ísquios.'),
  supine: l('Let the back rest heavy on the mat.', 'Lascia la schiena pesante sul tappetino.', 'Deja la espalda pesada sobre la esterilla.', 'Laisse le dos lourd sur le tapis.', 'Lass den Rücken schwer auf der Matte liegen.', 'Deixe as costas pesadas no tapete.'),
  prone: l('Let the forehead or the cheek rest, and breathe into the back.', 'Appoggia la fronte o la guancia e respira nella schiena.', 'Apoya la frente o la mejilla y respira hacia la espalda.', 'Pose le front ou la joue, et respire dans le dos.', 'Leg Stirn oder Wange ab und atme in den Rücken.', 'Apoie a testa ou a bochecha e respire nas costas.'),
  kneeling: l('Hands under the shoulders, knees under the hips.', 'Mani sotto le spalle, ginocchia sotto le anche.', 'Manos bajo los hombros, rodillas bajo las caderas.', 'Mains sous les épaules, genoux sous les hanches.', 'Hände unter den Schultern, Knie unter den Hüften.', 'Mãos sob os ombros, joelhos sob os quadris.'),
};

/** For a pose that moves with the breath, instead of counting "inhale… exhale…". */
export const MOVING_LINES: Bank = [
  l('One movement for each breath.', 'Un movimento per ogni respiro.', 'Un movimiento por cada respiración.', 'Un mouvement par respiration.', 'Eine Bewegung pro Atemzug.', 'Um movimento para cada respiração.'),
  l('Keep going for a few rounds on your own.', 'Continua per qualche giro per conto tuo.', 'Sigue unas cuantas rondas a tu ritmo.', 'Continue quelques tours à ton rythme.', 'Mach noch ein paar Runden in deinem Tempo.', 'Continue mais algumas vezes no seu ritmo.'),
  l('Let the breath stay smooth while you explore the movement.', 'Lascia scorrere il respiro mentre esplori il movimento.', 'Deja que la respiración fluya mientras exploras el movimiento.', 'Laisse le souffle couler pendant que tu explores le mouvement.', 'Lass den Atem fließen, während du die Bewegung erkundest.', 'Deixe a respiração fluir enquanto explora o movimento.'),
  l('A couple more rounds.', 'Ancora un paio di giri.', 'Un par de rondas más.', 'Encore deux ou trois tours.', 'Noch ein paar Runden.', 'Mais algumas vezes.'),
  l('Slow it down, and feel every part of the movement.', 'Rallenta e senti ogni parte del movimento.', 'Ve más despacio y siente cada parte del movimiento.', 'Ralentis, et sens chaque partie du mouvement.', 'Werde langsamer und spür jeden Teil der Bewegung.', 'Desacelere e sinta cada parte do movimento.'),
];

/** Coming out of a hold, in turn. */
export const RELEASE_LINES: Bank = [
  l('And release.', 'E rilascia.', 'Y suelta.', 'Et relâche.', 'Und lösen.', 'E solte.'),
  l('Slowly come out of the pose.', 'Lentamente esci dalla posizione.', 'Sal despacio de la postura.', 'Sors lentement de la posture.', 'Komm langsam aus der Haltung.', 'Saia devagar da postura.'),
  l('Gently let it go.', 'Piano piano, lascia andare.', 'Poco a poco, suelta.', 'Tout doucement, relâche.', 'Ganz sanft loslassen.', 'Devagar, solte.'),
];

/** A pose that comes back later in the class: name it as a return, without explaining it again. */
export const AGAIN: Bank = [
  l('Once more,', 'Ancora una volta,', 'Una vez más,', 'Encore une fois,', 'Noch einmal,', 'Mais uma vez,'),
  l('Again,', 'Di nuovo,', 'De nuevo,', 'De nouveau,', 'Wieder,', 'De novo,'),
];

/** Flow steps that the breath leads: opening and lifting on the inhale, folding and lowering on the exhale. */
const INHALE = /urdhva|ardhaUttan|mezzoSoll|halfLift|cobra|upDog|updog|mucca|cow|sguardoAlleStelle|stella|caneATreGambe|threeLeg|affondoCrescente|affondoAlto|highLunge|crescent|warrior1|guerriero1|mezzoAngelo|stiramentoLaterale|tadasana/i;
const EXHALE = /uttanasana$|downDog|lowLunge|gatto|^cat|chair$|sedia|cavallo|skandasana|child|balasana|chaturanga/i;

export function breathFor(m: Move): 'inhale' | 'exhale' | undefined {
  if (INHALE.test(m.id)) return 'inhale';
  if (EXHALE.test(m.id)) return 'exhale';
  return undefined;
}

/** "Piegamento in avanti" → "piegamento in avanti" after "Espira, " (English names are in title case and German nouns keep their capital). */
export const lcFirst = (s: string, lang: Lang) => (lang === 'de' || lang === 'en' || !s ? s : s[0].toLowerCase() + s.slice(1));

// ───────── workout coaching ─────────

/** First words of a rest. */
export const REST_LINES: Bank = [
  l('Rest. Keep moving gently while you recover.', 'Recupero. Continua a muoverti piano mentre recuperi.', 'Descanso. Sigue moviéndote suave mientras te recuperas.', 'Repos. Continue de bouger doucement pendant la récupération.', 'Pause. Beweg dich locker weiter, während du dich erholst.', 'Descanso. Continue se mexendo devagar enquanto recupera.'),
  l('Rest. Shake out the arms and legs.', 'Recupero. Scuoti braccia e gambe.', 'Descanso. Sacude brazos y piernas.', 'Repos. Secoue les bras et les jambes.', 'Pause. Schüttel Arme und Beine aus.', 'Descanso. Solte os braços e as pernas.'),
  l('Rest. Slow the breath down.', 'Recupero. Rallenta il respiro.', 'Descanso. Calma la respiración.', 'Repos. Ralentis le souffle.', 'Pause. Lass den Atem ruhiger werden.', 'Descanso. Acalme a respiração.'),
  l('Nice work. Take a break.', 'Bel lavoro. Fai una pausa.', 'Buen trabajo. Tómate un descanso.', 'Beau travail. Fais une pause.', 'Gute Arbeit. Mach eine Pause.', 'Bom trabalho. Faça uma pausa.'),
  l('Rest. Grab a sip of water if you need it.', "Recupero. Bevi un sorso d'acqua se ti serve.", 'Descanso. Bebe un sorbo de agua si lo necesitas.', "Repos. Bois une gorgée d'eau si besoin.", 'Pause. Trink einen Schluck Wasser, wenn du magst.', 'Descanso. Beba um gole de água se precisar.'),
];

/** Announcing the next exercise near the end of a rest: first time, coming back, last one of the round. */
export const NEXT_FIRST: Bank = [
  l('Get ready for', 'Preparati per', 'Prepárate para', 'Prépare-toi pour', 'Mach dich bereit für', 'Prepare-se para'),
  l('Next up', 'Prossimo', 'A continuación', 'Ensuite', 'Als Nächstes', 'A seguir'),
];
export const NEXT_AGAIN: Bank = [
  l('Back to', 'Torniamo a', 'Volvemos a', 'On revient à', 'Zurück zu', 'Voltamos a'),
  l('Another round of', 'Un altro giro di', 'Otra ronda de', 'Un autre tour de', 'Noch eine Runde', 'Mais uma rodada de'),
];

/** Said in the first seconds of an exercise when the body changes level. */
export const TO_FLOOR = l('Come down to the mat.', 'Scendi sul tappetino.', 'Baja a la esterilla.', 'Descends sur le tapis.', 'Komm runter auf die Matte.', 'Desça para o tapete.');
export const TO_FEET = l('Back up to standing.', 'Torna in piedi.', 'Vuelve a ponerte de pie.', 'Reviens debout.', 'Komm wieder hoch in den Stand.', 'Volte a ficar de pé.');

/** Halfway through the work. */
export const HALF_LINES: Bank = [
  l('Halfway there, keep going.', 'Sei a metà, continua.', 'A mitad, sigue.', 'À mi-chemin, continue.', 'Halbzeit, weiter so.', 'Metade, continue.'),
  l('Halfway.', 'Siamo a metà.', 'Vamos por la mitad.', 'On est à la moitié.', 'Wir sind bei der Hälfte.', 'Estamos na metade.'),
  l('Half done, stay with it.', 'Metà fatta, non mollare.', 'La mitad hecha, no aflojes.', 'La moitié est faite, tiens bon.', 'Die Hälfte ist geschafft, bleib dran.', 'Metade feita, não pare.'),
];

/** Pushes for the second half of the work, in turn. */
export const PUSH_LINES: Bank = [
  l('Almost there.', 'Ci sei quasi.', 'Ya casi está.', 'Tu y es presque.', 'Fast geschafft.', 'Quase lá.'),
  l('A little faster if you can.', "Un po' più veloce, se riesci.", 'Un poco más rápido, si puedes.', 'Un peu plus vite, si tu peux.', 'Ein bisschen schneller, wenn du kannst.', 'Um pouco mais rápido, se conseguir.'),
  l('Keep the form clean.', 'Mantieni la forma pulita.', 'Mantén la técnica limpia.', 'Garde une technique propre.', 'Halte die Technik sauber.', 'Mantenha a técnica limpa.'),
  l('Come on, push!', 'Forza, spingi!', '¡Vamos, empuja!', 'Allez, pousse !', 'Komm, drück durch!', 'Vamos, força!'),
  l("Don't stop until the time is up.", 'Non fermarti finché non scade il tempo.', 'No pares hasta que se acabe el tiempo.', "Ne t'arrête pas avant la fin du temps.", 'Hör nicht auf, bevor die Zeit um ist.', 'Não pare até o tempo acabar.'),
  l('You can go a bit faster than that.', "Puoi andare un po' più veloce di così.", 'Puedes ir un poco más rápido.', 'Tu peux aller un peu plus vite que ça.', 'Du kannst noch etwas schneller.', 'Você consegue ir um pouco mais rápido.'),
  l('Keep breathing, keep moving.', 'Continua a respirare, continua a muoverti.', 'Sigue respirando, sigue moviéndote.', 'Continue de respirer, continue de bouger.', 'Atme weiter, beweg dich weiter.', 'Continue respirando, continue se mexendo.'),
];
export const LAST_TEN = l('Last ten seconds, give it everything.', 'Ultimi dieci secondi, dai tutto.', 'Últimos diez segundos, dalo todo.', 'Dix dernières secondes, donne tout.', 'Letzte zehn Sekunden, gib alles.', 'Últimos dez segundos, dê tudo.');

/** Start of a later round, and of the last one. */
export const ROUND_LINES: Bank = [
  l('A little faster this round.', "Un po' più veloce in questo giro.", 'Un poco más rápido en esta ronda.', 'Un peu plus vite ce tour-ci.', 'In dieser Runde etwas schneller.', 'Um pouco mais rápido nesta rodada.'),
  l('Make this round a little better than the last.', "Fai questo giro un po' meglio del precedente.", 'Haz esta ronda un poco mejor que la anterior.', 'Fais ce tour un peu mieux que le précédent.', 'Mach diese Runde etwas besser als die letzte.', 'Faça esta rodada um pouco melhor que a anterior.'),
];
export const LAST_ROUND = l('Last round, finish strong!', 'Ultimo giro, chiudi forte!', '¡Última ronda, termina fuerte!', 'Dernier tour, finis fort !', 'Letzte Runde, mach einen starken Abschluss!', 'Última rodada, termine forte!');
export const LAST_BEFORE_REST = l('After this one, a longer break.', 'Dopo questo, una pausa più lunga.', 'Después de este, un descanso más largo.', 'Après celui-ci, une pause plus longue.', 'Danach gibt es eine längere Pause.', 'Depois deste, uma pausa mais longa.');

/** Opening a circuit: how many exercises, and the idea of improving each round. */
export const CIRCUIT_COUNT = l('This circuit has {n} exercises.', 'Questo circuito ha {n} esercizi.', 'Este circuito tiene {n} ejercicios.', 'Ce circuit compte {n} exercices.', 'Dieser Zirkel hat {n} Übungen.', 'Este circuito tem {n} exercícios.');

/** Every line above, for the recording corpus. */
export function coachLines(L: Lang): string[] {
  const banks: L10n[] = [
    ...Object.values(FOCUS_LINES).flat(),
    ...Object.values(POSITION_LINES),
    ...MOVING_LINES,
    ...RELEASE_LINES,
    ...AGAIN,
    ...REST_LINES,
    ...NEXT_FIRST,
    ...NEXT_AGAIN,
    TO_FLOOR,
    TO_FEET,
    ...HALF_LINES,
    ...PUSH_LINES,
    LAST_TEN,
    ...ROUND_LINES,
    LAST_ROUND,
    LAST_BEFORE_REST,
  ];
  return banks.map((b) => tr(b, L));
}

/** Lines in turn, starting from an offset, so neighbouring poses never say the same thing. */
export const rotate = <T,>(a: T[], k: number) => a.map((_, i) => a[(i + k) % a.length]);
