/** Public, code-backed facts for explainable Number Spinner tools.
 * A single source for visible facts and matching WebApplication markup.
 * Never label code behavior as independently audited/certified.
 */
export type GeoTool = 'custom' | 'number-wheel' | 'range' | 'de-wheel' | 'de-yesno' | 'de-names';
export type GeoToolFacts = {
  name:string; path:string; summary:string; outcome:string;
  methods:string; exclusions:string; privacy:string;
  features:string[];
};
export function geoToolFacts(kind:GeoTool,max?:number):GeoToolFacts{
  if(kind==='de-wheel')return {
    name:'Glücksrad online – eigenes Zufallsrad',path:'/de/',
    summary:'Erstelle ein eigenes Drehrad mit bis zu 100 Einträgen, etwa Namen, Zahlen oder Aufgaben. Gewichte sind optional.',
    outcome:'Sofort auswählen zeigt ein Ergebnis direkt an; Rad drehen zeigt das bereits zufällig ausgewählte Ergebnis animiert.',
    methods:'Bei gleichen positiven Gewichten sind alle Lose gleich wahrscheinlich. Gewicht 3 zählt dreimal so viel wie Gewicht 1; Gewicht 0 schließt ein Los aus. Die Auswahl nutzt Web Crypto.',
    exclusions:'Ohne Wiederholung wird das gezogene Los aus der laufenden Runde entfernt. Gleiche Namen in mehreren Zeilen sind separate Lose.',
    privacy:'Liste, Import und Ziehung bleiben im Browser. Freigabelinks enthalten Einträge und Einstellungen im URL-Fragment.',
    features:['Bis zu 100 eigene Einträge','Optionale Gewichte','Sofortauswahl und Animation','Ziehung ohne Wiederholung','Lokales Speichern und CSV-Export']
  };
  if(kind==='de-yesno')return {
    name:'Ja-Nein-Generator mit Zufallsrad',path:'/de/ja-nein-generator/',
    summary:'Lass den Zufall zwischen Ja und Nein entscheiden oder füge Vielleicht als dritte Antwort hinzu.',
    outcome:'Wähle sofort oder drehe das Rad. Best of 3 zählt unabhängige Ziehungen; bei drei Antwortoptionen ist ein Gleichstand möglich.',
    methods:'Mit zwei Antworten beträgt die Chance bei jeder unabhängigen Ziehung je 50 %. Mit drei Antworten beträgt sie je ein Drittel. Web Crypto liefert die Zufallsauswahl.',
    exclusions:'Beim Entfernen gezogener Antworten ändert sich die Auswahlmenge. Best of 3 verwendet unabhängige Ziehungen und schaltet die Entfernung aus.',
    privacy:'Die Frage bleibt im Browser-Tab und wird nicht in den Freigabelink oder die gespeicherten Radeinstellungen aufgenommen.',
    features:['Ja und Nein','Optional Vielleicht','Sofortauswahl und Animation','Best of 3','Lokale Frage und Rundenzähler']
  };
  if(kind==='de-names')return {
    name:'Namensrad – Namen zufällig ziehen',path:'/de/namensrad/',
    summary:'Ziehe einen Namen aus deiner eigenen Liste mit bis zu 100 Einträgen, zum Beispiel für Unterricht oder Teams.',
    outcome:'Ziehe einen Namen direkt oder animiert. Ohne Wiederholung kannst du nacheinander alle verfügbaren Lose auswählen.',
    methods:'Gleich gewichtete Lose haben dieselbe Chance; Web Crypto bestimmt das Ergebnis vor der Animation. Optionale Gewichte verändern die Chancen.',
    exclusions:'Mehrfach eingetragene Namen zählen als unterschiedliche Lose. Verwende eindeutige Kürzel, wenn jede Person nur einmal gezogen werden soll.',
    privacy:'Namenslisten und TXT- oder CSV-Import werden im Browser verarbeitet. Teile keine vertraulichen Namen per Freigabelink.',
    features:['Eigene Namensliste','TXT- und CSV-Import','Optionale Gewichte','Ziehung ohne Wiederholung','CSV- und TXT-Ergebnisexport']
  };
  if(kind==='custom'){
    return {
      name:'Spin the Wheel — Custom Choice Picker',path:'/',
      summary:'Create a wheel from your own names or choices and choose one at random. Each line is one entry; optional integer weights change selection probabilities.',
      outcome:'Quick Pick returns one result immediately. Spin Wheel reveals a preselected result with an animation.',
      methods:'Unweighted entries have equal chances. A weight of 3 gives one entry three times the selection weight of an entry with weight 1.',
      exclusions:'Remove winners removes a selected entry from later draws in that round. Duplicate names on different lines remain separate entries.',
      privacy:'The draw and list processing run in your browser. Saved wheels use local browser storage; shared links include the configuration in the URL fragment.',
      features:['Custom names and choices','Optional integer weights','Instant pick and animated reveal','Remove winners','Local save and share configuration']
    };
  }
  if(kind==='number-wheel'){
    return {
      name:'Random Number Wheel — Custom Range',path:'/random-number-wheel/',
      summary:'Choose a starting integer, ending integer and positive step; then pick from the eligible values. Excluded numbers are not drawn.',
      outcome:'Quick Pick gives an immediate number. Spin Wheel uses the same selection method with an animation; large ranges show simplified wheel graphics.',
      methods:'Eligible values receive equal chance on independent draws. Browser Web Crypto randomness and rejection sampling avoid modulo bias.',
      exclusions:'Choose 1–100 results per draw, optionally without replacement. The range may contain up to 10,000 numbers before exclusions.',
      privacy:'Number settings and random picks are processed locally in the browser. Sharing a setup includes its settings in the share link.',
      features:['Custom integer range','Step intervals','Excluded numbers','Instant result or wheel spin','Up to 100 results per draw','No-repeat draws','CSV and TXT export']
    };
  }
  if(max === undefined || !Number.isSafeInteger(max) || ![3,4,5,6,8,20,30,100].includes(max))throw new RangeError('GEO facts require an approved 1–N range.');
  const number=max;
  const noun=number===3?'three-way decisions':number===4?'four-way assignments':number===5?'five-option tasks':number===6?'six-sided-die-style decisions':number===8?'eight-station activities':number===20?'classroom roll calls':number===30?'classroom roll numbers':'1–100 numbered picks';
  if(number===8 || number===30){
    const stations=number===8;
    return {
      name:stations?'Random Number 1–8 and Team Station Assignment':'Random Number 1–30 and Classroom Roll Call',
      path:'/random-number-wheel/1-'+number+'/',
      summary:stations?'Pick an integer from 1 through 8 (inclusive), or assign up to eight distinct team names to unique numbered stations.':'Pick an integer from 1 through 30 (inclusive), or generate a classroom roll-call order that omits absent student numbers.',
      outcome:stations?'Quick Pick returns one number. The separate Team Station Assignment tool pairs each listed team with a different station and exports the pairings as CSV.':'Quick Pick returns one number. The separate classroom tool shuffles present roll numbers, reveals the next student on demand and exports the full order as CSV.',
      methods:'With default 1–'+number+' settings and no exclusions, a fresh independent draw gives each number probability 1/'+number+' ('+(100/number).toFixed(2)+'%). The separate activity uses a secure shuffle without replacement.',
      exclusions:stations?'Remove winners prevents repeats in the number wheel; the station activity accepts up to eight distinct teams and leaves unused stations unassigned. Exclusions or step changes alter the wheel’s eligible pool.':'Remove winners prevents repeats in the number wheel. Enter absent roll numbers in the classroom activity before generating the order. Exclusions or step changes alter the wheel’s eligible pool.',
      privacy:'The selection and activity processing run in your browser. No account is required; avoid sharing private team or student names in links or public reports.',
      features:['Preloaded 1–'+number+' range','Browser-secure random selection','Instant pick and animated wheel','Optional no-repeat draws',stations?'Unique team-to-station assignment':'Absent-aware progressive classroom roll call','CSV export']
    };
  }
  return {
    name:'Random Number 1–'+number,
    path:'/random-number-wheel/1-'+number+'/',
    summary:'Pick an integer from 1 through '+number+' (inclusive) for '+noun+'. Every number starts as an eligible outcome.',
    outcome:number===100
      ?'The phone-friendly instant action returns a number without waiting for a wheel animation; Spin Wheel remains available.'
      :'Quick Pick returns a number immediately; Spin Wheel reveals the selected number visually.',
    methods:'With default 1–'+number+' settings and no exclusions, a fresh independent draw gives each number probability 1/'+number+' ('+(100/number).toFixed(2)+'%). The animation does not determine the random result.',
    exclusions:'Remove winners prevents the same numbered entry being selected twice in a round; exclusions or step changes alter the eligible pool.',
    privacy:'Selection happens in the browser using Web Crypto; there is no account requirement. Optional share links contain your selected settings.',
    features:['Preloaded 1–'+number+' range','Browser-secure random selection','Instant pick and animated wheel','Excluded numbers','Optional no-repeat draws','Batch drawing and export']
  };
}
export const LAUNCH_GEO_TOOL_PATHS=[
  '/', '/random-number-wheel/', '/random-number-wheel/1-3/',
  '/random-number-wheel/1-4/', '/random-number-wheel/1-5/',
  '/random-number-wheel/1-6/', '/random-number-wheel/1-20/',
  '/random-number-wheel/1-100/', '/random-number-wheel/1-8/', '/random-number-wheel/1-30/',
  '/de/', '/de/ja-nein-generator/', '/de/namensrad/'
] as const;
