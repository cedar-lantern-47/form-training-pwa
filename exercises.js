const FORM_EXERCISES = {
  pull: {
    name: 'Klimmzüge', mode: 'reps', target: [4, 6], rest: 120,
    steps: ['Greife die Stange etwa schulterbreit und starte aus einem kontrollierten Hang.', 'Ziehe die Brust zur Stange, ohne Schwung zu holen.', 'Senke dich langsam ab. Nutze bei Bedarf Bandunterstützung.'],
    alternatives: ['bandPull', 'row']
  },
  bandPull: {
    name: 'Band-Latzug', mode: 'reps', target: [8, 12], rest: 90, equipment: 'band',
    steps: ['Befestige das Band nur an einem dafür geeigneten, stabilen oberen Punkt.', 'Ziehe die Ellenbogen kontrolliert nach unten neben den Körper.', 'Lass die Arme langsam wieder nach oben kommen.'],
    alternatives: ['pull', 'row']
  },
  push: {
    name: 'Liegestütze', mode: 'reps', target: [8, 15], rest: 90,
    steps: ['Stütze die Hände etwas breiter als die Schultern auf und halte den Körper gerade.', 'Senke die Brust kontrolliert ab, die Ellenbogen zeigen leicht nach hinten.', 'Drücke dich ohne Hohlkreuz wieder hoch.'],
    alternatives: ['floor', 'incline', 'wallPush']
  },
  incline: {
    name: 'Erhöhte Liegestütze', mode: 'reps', target: [8, 15], rest: 90,
    steps: ['Stütze die Hände auf einer stabilen, erhöhten Fläche ab.', 'Halte den Körper gerade und senke die Brust kontrolliert zur Fläche.', 'Drücke dich wieder hoch. Eine höhere Fläche macht die Übung leichter.'],
    alternatives: ['push', 'floor']
  },
  squat: {
    name: 'Goblet-Kniebeuge', mode: 'reps', target: [8, 12], rest: 90,
    steps: ['Halte eine Hantel vor der Brust und stelle die Füße bequem etwa schulterbreit.', 'Beuge Knie und Hüfte, soweit du stabil und schmerzfrei bleibst.', 'Drücke den ganzen Fuß in den Boden und richte dich auf.'],
    alternatives: ['bodySquat', 'lunge']
  },
  bodySquat: {
    name: 'Kniebeuge ohne Gewicht', mode: 'reps', target: [10, 15], rest: 75,
    steps: ['Stelle die Füße bequem etwa schulterbreit auf.', 'Beuge Knie und Hüfte kontrolliert, die Knie folgen der Fußrichtung.', 'Richte dich über den ganzen Fuß wieder auf.'],
    alternatives: ['squat', 'lunge']
  },
  plank: {
    name: 'Unterarmstütz', mode: 'seconds', target: [20, 40], rest: 60,
    steps: ['Stütze dich auf Unterarme und Zehen, die Ellenbogen unter den Schultern.', 'Spanne Bauch und Gesäß leicht an und halte den Körper gerade.', 'Atme ruhig weiter. Beende den Satz, sobald die Haltung nachlässt.'],
    alternatives: ['deadBug']
  },
  shoulder: {
    name: 'Schulterdrücken', mode: 'reps', target: [8, 12], rest: 90,
    steps: ['Halte die Hanteln etwa auf Schulterhöhe, die Füße stehen stabil.', 'Drücke die Hanteln kontrolliert nach oben, ohne ins Hohlkreuz zu gehen.', 'Senke sie langsam bis zur Schulterhöhe ab.'],
    alternatives: ['lateral', 'bandShoulder']
  },
  bandShoulder: {
    name: 'Schulterdrücken mit Band', mode: 'reps', target: [8, 12], rest: 90, equipment: 'band',
    steps: ['Stelle dich mittig auf ein geeignetes Band und halte die Enden auf Schulterhöhe.', 'Drücke die Hände kontrolliert nach oben und halte den Rumpf stabil.', 'Senke die Hände langsam wieder ab.'],
    alternatives: ['shoulder', 'lateral']
  },
  row: {
    name: 'Einarmiges Hantelrudern', mode: 'reps', target: [8, 12], rest: 90, unilateral: true,
    steps: ['Stütze die freie Hand auf einer stabilen Fläche ab und neige den Oberkörper nach vorn.', 'Ziehe die Hantel mit ruhigem Rücken in Richtung Hüfte.', 'Senke sie kontrolliert ab. Wiederhole die angegebene Zahl auf beiden Seiten.'],
    alternatives: ['bandRow', 'pull']
  },
  bandRow: {
    name: 'Bandrudern', mode: 'reps', target: [10, 15], rest: 75, equipment: 'band',
    steps: ['Befestige das Band an einem stabilen, geeigneten Punkt etwa auf Brusthöhe.', 'Ziehe die Ellenbogen nach hinten, ohne den Oberkörper zu schwingen.', 'Führe die Hände langsam zurück.'],
    alternatives: ['row', 'pull']
  },
  floor: {
    name: 'Hantel-Floor-Press', mode: 'reps', target: [8, 12], rest: 90,
    steps: ['Lege dich mit angewinkelten Beinen auf den Boden und halte die Hanteln über der Brust.', 'Senke die Oberarme kontrolliert, bis sie leicht den Boden berühren.', 'Drücke die Hanteln wieder nach oben, die Handgelenke bleiben gerade.'],
    alternatives: ['push', 'incline']
  },
  hinge: {
    name: 'Rumänisches Kreuzheben', mode: 'reps', target: [8, 12], rest: 120,
    steps: ['Stehe mit leicht gebeugten Knien und halte die Hanteln vor den Oberschenkeln.', 'Schiebe die Hüfte nach hinten und führe die Hanteln dicht an den Beinen abwärts.', 'Richte dich mit stabilem Rücken wieder auf. Senke nur so weit, wie du die Haltung hältst.'],
    alternatives: ['bridge', 'bodySquat']
  },
  bridge: {
    name: 'Glute Bridge', mode: 'reps', target: [10, 15], rest: 75,
    steps: ['Lege dich auf den Rücken, stelle die Füße auf und beuge die Knie.', 'Hebe das Becken kontrolliert, bis Oberkörper und Oberschenkel eine Linie bilden.', 'Senke das Becken langsam wieder ab.'],
    alternatives: ['hinge', 'bodySquat']
  },
  deadBug: {
    name: 'Dead Bug', mode: 'reps', target: [6, 10], rest: 60, unilateral: true,
    steps: ['Lege dich auf den Rücken, strecke die Arme nach oben und hebe die gebeugten Beine an.', 'Strecke einen Arm und das gegenüberliegende Bein langsam aus, ohne den Rücken zu überstrecken.', 'Kehre zurück und wechsle die Seite. Zähle pro Seite.'],
    alternatives: ['plank', 'reverse']
  },
  lunge: {
    name: 'Rückwärts-Ausfallschritte', mode: 'reps', target: [6, 10], rest: 90, unilateral: true,
    steps: ['Stehe aufrecht und mache mit einem Fuß einen Schritt nach hinten.', 'Beuge beide Knie kontrolliert, soweit du stabil bleibst.', 'Drücke dich zurück in den Stand und wechsle die Seite.'],
    alternatives: ['bodySquat', 'squat']
  },
  lateral: {
    name: 'Seitheben', mode: 'reps', target: [10, 15], rest: 60,
    steps: ['Halte leichte Hanteln seitlich am Körper und beuge die Ellenbogen leicht.', 'Hebe die Arme kontrolliert ungefähr bis Schulterhöhe.', 'Senke sie langsam ab, ohne Schwung zu holen.'],
    alternatives: ['shoulder', 'bandShoulder']
  },
  reverse: {
    name: 'Reverse Crunch', mode: 'reps', target: [8, 12], rest: 60,
    steps: ['Lege dich auf den Rücken und hebe die angewinkelten Beine an.', 'Rolle das Becken leicht und kontrolliert vom Boden ab.', 'Senke es langsam ab, ohne mit den Beinen zu schwingen.'],
    alternatives: ['deadBug', 'plank']
  }
};
const FORM_PLANS = {
  A: {name: 'Ganzkörper A', focus: 'Rücken · Brust · Beine', core: [['pull',3],['push',2],['squat',2],['plank',2]], extra: [['shoulder',2]]},
  B: {name: 'Ganzkörper B', focus: 'Rücken · Brust · Rumpf', core: [['row',2],['floor',2],['hinge',2],['deadBug',2]], extra: [['lunge',2]]},
  C: {name: 'Ganzkörper C', focus: 'Oberkörper · Beine · Bauch', core: [['pull',2],['floor',2],['squat',2],['reverse',2]], extra: [['lateral',2],['row',2]]}
};

Object.assign(FORM_EXERCISES,{
  proneW:{name:'W-Heben in Bauchlage',mode:'reps',target:[8,12],rest:60,
    steps:['Lege dich auf den Bauch, die Stirn bleibt nahe am Boden. Beuge die Arme zu einem W.',
      'Hebe Hände und Ellenbogen wenige Zentimeter an und ziehe die Schulterblätter sanft zusammen.',
      'Senke langsam ab. Halte den Nacken lang und vermeide ein Hohlkreuz.'],alternatives:['row','bandRow']},
  wallPush:{name:'Wand-Liegestütz',mode:'reps',target:[8,15],rest:60,
    steps:['Stelle dich vor eine stabile Wand und setze die Hände etwa auf Schulterhöhe auf.',
      'Beuge die Ellenbogen und führe den Körper als Einheit zur Wand.',
      'Drücke dich kontrolliert zurück. Ein kleinerer Abstand macht die Übung leichter.'],alternatives:['push','incline']},
  bandLateral:{name:'Seitheben mit Band',mode:'reps',target:[10,15],rest:60,equipment:'band',
    steps:['Stelle dich mittig auf ein geeignetes Band und halte die Enden seitlich.',
      'Hebe die Arme mit leicht gebeugten Ellenbogen kontrolliert bis etwa Schulterhöhe.',
      'Senke langsam ab. Wähle einen Widerstand, bei dem du nicht schwingen musst.'],alternatives:['lateral','shoulder','wallPush']},
  pike:{name:'Pike-Liegestütz',mode:'reps',target:[6,10],rest:90,
    steps:['Stütze Hände und Füße auf und schiebe die Hüfte nach oben.',
      'Beuge die Ellenbogen und senke den Kopf kontrolliert in Richtung Boden.',
      'Drücke dich zurück. Halte den Bewegungsweg schmerzfrei.'],alternatives:['wallPush','shoulder']}
});
for (const [id,extra] of Object.entries({
  pull:['proneW'],row:['proneW'],bandPull:['proneW'],bandRow:['proneW'],
  floor:['wallPush'],shoulder:['wallPush','pike'],lateral:['wallPush','bandLateral'],bandShoulder:['wallPush']
})) FORM_EXERCISES[id].alternatives.push(...extra);
