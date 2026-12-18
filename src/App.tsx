import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Crosshair, Maximize2, RotateCcw, Target, Volume2, X } from "lucide-react";

type TargetDummy = THREE.Group & { userData: { hp: number; hit?: boolean; flashUntil?:number; homeX?: number; homeZ?: number; phase?: number; patrol?: number; team?:"ALLY"|"ENEMY"; nextShot?:number; nextAbility?:number } };
type PhantomBindings = { forward:string; back:string; left:string; right:string; jump:string; sprint:string; walk:string; crouch:string; reload:string; weapon1:string; weapon2:string; weapon3:string; ability1:string; ability2:string; ability3:string; ability4:string; fire:number; aim:number; sensitivity:number; invertY:boolean };
const DEFAULT_BINDINGS: PhantomBindings = { forward:"KeyZ", back:"KeyS", left:"KeyQ", right:"KeyD", jump:"Space", sprint:"ShiftLeft", walk:"AltLeft", crouch:"ControlLeft", reload:"KeyR", weapon1:"Digit1", weapon2:"Digit2", weapon3:"Digit3", ability1:"KeyC", ability2:"KeyE", ability3:"KeyX", ability4:"KeyF", fire:0, aim:2, sensitivity:1, invertY:false };
const BINDINGS_KEY = "phantom-fps-controls-v1";
function readBindings(): PhantomBindings {
  try { return { ...DEFAULT_BINDINGS, ...JSON.parse(localStorage.getItem(BINDINGS_KEY) || "{}") }; } catch { return DEFAULT_BINDINGS; }
}
function bindingLabel(code:string) {
  const names:Record<string,string> = { Space:"ESPACE", ShiftLeft:"MAJ GAUCHE", ShiftRight:"MAJ DROITE", ControlLeft:"CTRL GAUCHE", ControlRight:"CTRL DROITE", AltLeft:"ALT GAUCHE", AltRight:"ALT DROITE", ArrowUp:"↑", ArrowDown:"↓", ArrowLeft:"←", ArrowRight:"→" };
  return names[code] || code.replace(/^Key/,"").replace(/^Digit/,"");
}
type KeyBinding = "forward" | "back" | "left" | "right" | "jump" | "sprint" | "walk" | "crouch" | "reload" | "weapon1" | "weapon2" | "weapon3" | "ability1" | "ability2" | "ability3" | "ability4";
function ControlsPanel({ onClose }: { onClose:()=>void }) {
  const [bindings,setBindings] = useState<PhantomBindings>(readBindings);
  const [capture,setCapture] = useState<KeyBinding|null>(null);
  useEffect(() => {
    if (!capture) return;
    const onKey = (e:KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const next = { ...bindings, [capture]:e.code };
      const keys: KeyBinding[] = ["forward","back","left","right","jump","sprint","walk","crouch","reload","weapon1","weapon2","weapon3","ability1","ability2","ability3","ability4"];
      const duplicate = keys.some(k => k !== capture && next[k] === e.code);
      if (duplicate) { setCapture(null); return; }
      setBindings(next); localStorage.setItem(BINDINGS_KEY,JSON.stringify(next)); setCapture(null);
    };
    window.addEventListener("keydown",onKey,true);
    return () => window.removeEventListener("keydown",onKey,true);
  },[capture,bindings]);
  const save = (next:PhantomBindings) => { setBindings(next); localStorage.setItem(BINDINGS_KEY,JSON.stringify(next)); };
  const rows: {key:KeyBinding;label:string}[] = [
    {key:"forward",label:"AVANCER"},{key:"back",label:"RECULER"},{key:"left",label:"GAUCHE"},{key:"right",label:"DROITE"},
    {key:"jump",label:"SAUTER"},{key:"sprint",label:"SPRINT"},{key:"walk",label:"MARCHER"},{key:"crouch",label:"S'ACCROUPIR"},{key:"reload",label:"RECHARGER"},{key:"weapon1",label:"ARME 1"},{key:"weapon2",label:"ARME 2"},{key:"weapon3",label:"ARME 3"},{key:"ability1",label:"POUVOIR 1"},{key:"ability2",label:"POUVOIR 2"},{key:"ability3",label:"POUVOIR 3"},{key:"ability4",label:"ULTIME"}
  ];
  const mouseName = (n:number) => n===0?"CLIC GAUCHE":n===1?"CLIC MOLETTE":n===2?"CLIC DROIT":n===3?"BOUTON 4":"BOUTON 5";
  const setMouse = (kind:"fire"|"aim", value:number) => { if (value === bindings[kind === "fire" ? "aim" : "fire"]) return; save({...bindings,[kind]:value}); };
  return <div className="controls-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}>
    <section className="controls-panel">
      <div className="controls-heading"><div><small>PROJECT PHANTOM // CONFIGURATION</small><h2>COMMANDES</h2></div><button onClick={onClose}>FERMER ✕</button></div>
      <p className="controls-caption">Clique sur une touche puis appuie sur la nouvelle commande. Les réglages sont sauvegardés automatiquement.</p>
      <div className="controls-section-title">CLAVIER</div>
      <div className="controls-grid">{rows.map(row=><div className="control-row" key={row.key}><span>{row.label}</span><button className={capture===row.key?"is-capturing":""} onClick={()=>setCapture(row.key)}>{capture===row.key?"APPUYER…":bindingLabel(String(bindings[row.key]))}</button></div>)}</div>
      <div className="controls-section-title">SOURIS</div>
      <div className="controls-grid mouse-grid">
        <div className="control-row"><span>TIRER</span><select value={bindings.fire} onChange={e=>setMouse("fire",Number(e.target.value))}>{[0,1,2,3,4].map(n=><option value={n} key={n}>{mouseName(n)}</option>)}</select></div>
        <div className="control-row"><span>VISER</span><select value={bindings.aim} onChange={e=>setMouse("aim",Number(e.target.value))}>{[0,1,2,3,4].map(n=><option value={n} key={n}>{mouseName(n)}</option>)}</select></div>
      </div>
      <div className="controls-section-title">SENSIBILITÉ DE LA SOURIS <b>{bindings.sensitivity.toFixed(2)}×</b></div>
      <input className="sensitivity-range" type="range" min="0.2" max="3" step="0.05" value={bindings.sensitivity} onChange={e=>save({...bindings,sensitivity:Number(e.target.value)})}/>
      <label className="invert-toggle"><input type="checkbox" checked={bindings.invertY} onChange={e=>save({...bindings,invertY:e.target.checked})}/> Inverser l'axe vertical de la souris</label>
      <p className="controls-caption">MOLETTE : arme précédente / suivante. Le clic de tir et le clic de visée doivent être différents.</p>
      <div className="controls-actions"><button onClick={()=>{save(DEFAULT_BINDINGS);setCapture(null);}}>RÉINITIALISER</button><button className="controls-done" onClick={onClose}>TERMINÉ</button></div>
      {capture && <div className="capture-note">En attente d'une touche pour {rows.find(r=>r.key===capture)?.label} — Échap pour annuler</div>}
    </section>
  </div>;
}


const PHANTOM_LOADING_OPERATORS = [
  {name:"NYX",role:"CONTRÔLEUSE",accent:"#a58bff",title:"La ville devient son terrain.",bio:"Spécialiste du contrôle de zone, Nyx brouille les lignes de vue et verrouille les passages.",tip:"Place ton voile avant l'engagement : force l'adversaire à traverser à l'aveugle.",fact:"Nyx excelle à isoler un duel et protéger une rotation.",abilities:[["C · Résonance","Révèle brièvement les adversaires proches."],["E · Voile tactique","Renforce les dégâts de Nyx pendant quelques secondes."],["X · Pas spectral","Effectue une avancée rapide vers l'avant."],["F · Barrière","Gagne une protection temporaire."]]},
  {name:"PULSE",role:"ÉCLAIREUR",accent:"#f4c85d",title:"Chaque signal est une opportunité.",bio:"Pulse collecte l'information et transforme les positions ennemies en cibles prioritaires.",tip:"Lance ton scan avant que ton équipe ne franchisse un angle dangereux.",fact:"Le scan de Pulse peut préparer une entrée coordonnée sur un site.",abilities:[["C · Balayage","Détecte les ennemis vivants dans un large rayon."],["E · Surcharge","Augmente temporairement ses dégâts."],["X · Impulsion","Dash court pour reprendre un angle."],["F · Champ défensif","Ajoute un bouclier temporaire."]]},
  {name:"KAIRO",role:"DUELLISTE",accent:"#53c9f0",title:"Prendre l'espace. Garder l'initiative.",bio:"Kairo mise sur la mobilité pour ouvrir les défenses et créer des brèches.",tip:"Garde ton dash pour sortir d'un duel ou franchir une ligne tenue.",fact:"Son dash est plus long que celui des autres opérateurs.",abilities:[["C · Repérage","Révèle les ennemis proches."],["E · Adrénaline","Augmente temporairement ses dégâts."],["X · Ruée","Dash longue portée pour prendre l'espace."],["F · Survie","Déploie une protection personnelle."]]},
  {name:"VANTA",role:"CONTRÔLEUSE",accent:"#e0e6f0",title:"Le brouillard est son allié.",bio:"Vanta perturbe les repères adverses et sécurise les déplacements de son escouade.",tip:"Coordonne ton utilitaire avec l'entrée de l'équipe pour couper les angles.",fact:"Vanta est pensée pour contrôler le rythme d'une prise de site.",abilities:[["C · Balayage","Repère les menaces à proximité."],["E · Concentration","Active un bonus temporaire de dégâts."],["X · Repositionnement","Avance rapidement en ligne droite."],["F · Écran défensif","Absorbe une partie des dégâts entrants."]]},
  {name:"RIFT",role:"INITIATEUR",accent:"#ff8b62",title:"Faire tomber leurs défenses.",bio:"Rift met la pression sur les positions adverses et prépare les engagements.",tip:"Active ton amplification juste avant le combat d'équipe, pas après.",fact:"Son bonus de dégâts récompense les engagements synchronisés.",abilities:[["C · Marquage","Révèle brièvement les ennemis proches."],["E · Surcharge","Renforce ses tirs pendant quelques secondes."],["X · Fracture","Dash pour briser une ligne défensive."],["F · Armure réactive","Gagne un bouclier temporaire."]]},
  {name:"ORACLE",role:"SOUTIEN",accent:"#77e0a4",title:"Maintenir l'escouade en vie.",bio:"Oracle soutient les alliés et stabilise les combats prolongés.",tip:"Garde ton soin pour un allié qui peut encore se mettre à couvert.",fact:"Son deuxième pouvoir restaure jusqu'à 22 points de vie.",abilities:[["C · Clairvoyance","Révèle les adversaires proches."],["E · Soin","Restaure jusqu'à 22 PV à Oracle."],["X · Repli rapide","Dash court pour rejoindre une position sûre."],["F · Égide","Ajoute un bouclier temporaire."]]}
,
  {name:"SOLSTICE",role:"DUELLISTE",accent:"#ffbd69",title:"Le premier pas décide du combat.",bio:"Solstice crée des ouvertures avec des accélérations explosives et des angles inattendus.",tip:"Attends que tes alliés soient prêts avant de déclencher ta percée.",fact:"Sa mobilité sert à engager puis à ressortir vivant.",abilities:[["C · Éclat bref","Aveugle brièvement les adversaires qui regardent dans sa direction."],["E · Sillage","Laisse une trace accélératrice pour son prochain déplacement."],["X · Percée","Effectue un dash offensif plus long."],["F · Seconde chance","Récupère une petite partie de ses PV après une élimination."]]},
  {name:"VOLT",role:"DUELLISTE",accent:"#f4e05e",title:"La vitesse est une arme.",bio:"Volt transforme les lignes droites en couloirs d'assaut.",tip:"Ne traverse pas une zone ouverte sans couverture alliée.",fact:"Ses accélérations sont plus efficaces sur les rotations préparées.",abilities:[["C · Arc électrique","Déclenche une décharge courte autour de lui."],["E · Accélération","Augmente sa vitesse de déplacement brièvement."],["X · Surcharge","Enchaîne une ruée rapide et contrôlable."],["F · Champ isolant","Réduit les dégâts du prochain échange."]]},
  {name:"MIRAGE",role:"DUELLISTE",accent:"#e6a8ff",title:"Le doute ouvre les défenses.",bio:"Mirage crée de fausses pistes pour détourner le regard adverse.",tip:"Utilise ton leurre pour faire vérifier un angle avant d'entrer.",fact:"Son leurre est plus utile pour provoquer une réaction que pour infliger des dégâts.",abilities:[["C · Double","Déploie un leurre qui avance sur une courte distance."],["E · Brouillage","Masque brièvement sa présence radar."],["X · Échange","Se repositionne rapidement vers son leurre actif."],["F · Voile","Devient difficile à distinguer pendant un très court instant."]]},
  {name:"EMBER",role:"DUELLISTE",accent:"#ff765e",title:"L'agression sous contrôle.",bio:"Ember impose des duels rapprochés avec une énergie thermique maîtrisée.",tip:"Évite d'utiliser tes charges sans une sortie prévue.",fact:"Sa capacité de récupération récompense les éliminations confirmées.",abilities:[["C · Braise","Lance une charge qui brûle une petite zone."],["E · Réchauffe","Restaure une partie de ses PV hors combat."],["X · Fournaise","Crée une zone de chaleur qui gêne les adversaires."],["F · Déflagration","Repousse les ennemis proches."]]},
  {name:"QUAKE",role:"DUELLISTE",accent:"#d6a078",title:"Briser la ligne.",bio:"Quake perturbe les positions statiques et force les adversaires à bouger.",tip:"Annonce ton entrée avant d'utiliser ton choc de zone.",fact:"Il excelle contre les défenseurs regroupés.",abilities:[["C · Fracas","Envoie une onde au sol qui ralentit les ennemis."],["E · Percuteur","Renforce brièvement les dégâts de son arme."],["X · Rupture","Provoque une onde de choc en ligne droite."],["F · Ancrage","Réduit temporairement le recul reçu."]]},
  {name:"GLINT",role:"DUELLISTE",accent:"#8ee7dc",title:"Un instant suffit.",bio:"Glint exploite des fenêtres de visibilité et des repositionnements précis.",tip:"Conserve ton flash pour le moment où tu franchis l'angle.",fact:"Ses outils favorisent les prises de duel rapides.",abilities:[["C · Scintillement","Produit un flash bref à courte portée."],["E · Reflet","Crée un leurre lumineux à proximité."],["X · Éclipse","Accélère son déplacement et réduit sa visibilité."],["F · Focus","Stabilise son arme pour le prochain duel."]]},
  {name:"FABLE",role:"DUELLISTE",accent:"#e9a1c8",title:"Raconter une fausse histoire.",bio:"Fable détourne l'attention et crée des ouvertures pour son équipe.",tip:"Ne révèle pas ton vrai trajet après avoir lancé une diversion.",fact:"Son kit est conçu pour tromper les rotations adverses.",abilities:[["C · Écho","Projette un faux signal sonore en avant."],["E · Masque","Brouille sa signature pendant quelques secondes."],["X · Fausse piste","Déclenche plusieurs signaux leurres autour d'une zone."],["F · Rebond","Effectue un petit déplacement latéral rapide."]]},
  {name:"NOVA",role:"DUELLISTE",accent:"#b8a5ff",title:"Frapper au bon moment.",bio:"Nova concentre son énergie pour gagner un duel décisif.",tip:"Active ton amplification juste avant de prendre ton angle.",fact:"Ses capacités sont courtes : privilégie les engagements décisifs.",abilities:[["C · Pulsar","Envoie une impulsion qui révèle brièvement les cibles touchées."],["E · Charge","Augmente temporairement sa puissance de tir."],["X · Saut stellaire","Bondit vers une position proche."],["F · Noyau","Gagne une protection temporaire."]]},
  {name:"CINDER",role:"CONTRÔLEUSE",accent:"#e58b65",title:"La chaleur redessine le terrain.",bio:"Cinder façonne les passages avec des zones de chaleur et des écrans opaques.",tip:"Coupe la ligne de vue avant de sécuriser la pose de Spike.",fact:"Ses zones servent à ralentir une reprise de site.",abilities:[["C · Cendre","Pose une zone qui ralentit les ennemis."],["E · Rideau thermique","Déploie un écran opaque de courte durée."],["X · Fournaise","Crée une large zone qui interdit temporairement un passage."],["F · Résidu","Renforce sa résistance dans sa zone."]]},
  {name:"MONSOON",role:"CONTRÔLEUSE",accent:"#72bde8",title:"Le terrain change avec le courant.",bio:"Monsoon manipule les flux pour séparer les groupes adverses.",tip:"Utilise ton écran pour isoler les défenseurs les uns des autres.",fact:"Les couloirs étroits amplifient son contrôle de zone.",abilities:[["C · Brume","Crée un nuage opaque compact."],["E · Courant","Déploie un rideau de brume directionnel."],["X · Déferlante","Envoie une vague qui repousse et ralentit."],["F · Abri humide","Réduit brièvement les dégâts reçus."]]},
  {name:"UMBRA",role:"CONTRÔLEUSE",accent:"#a0a5d6",title:"Éteindre les angles.",bio:"Umbra coupe l'information visuelle et facilite les rotations discrètes.",tip:"Place tes écrans pour bloquer les lignes longues, pas les sorties alliées.",fact:"Elle excelle à retarder une reprise de site.",abilities:[["C · Pénombre","Pose une petite zone de vision réduite."],["E · Rideau noir","Déploie un écran opaque rectiligne."],["X · Nuit totale","Obscurcit une zone importante pendant un court instant."],["F · Dissipation","Se déplace rapidement vers un point proche."]]},
  {name:"TIDAL",role:"CONTRÔLEUSE",accent:"#66d1cb",title:"Tenir la marée.",bio:"Tidal construit des barrières fluides pour protéger les prises d'espace.",tip:"Courbe ton écran pour couvrir plusieurs angles à la fois.",fact:"Ses barrières protègent les rotations sans bloquer toute la carte.",abilities:[["C · Remous","Crée une nappe qui ralentit les adversaires."],["E · Mur liquide","Déploie un mur opaque segmenté."],["X · Raz-de-marée","Envoie une vague large qui désorganise les ennemis."],["F · Écume","Accorde un bouclier bref aux alliés proches."]]},
  {name:"PRISM",role:"CONTRÔLEUSE",accent:"#f1a8e8",title:"Découper le champ de vision.",bio:"Prism segmente les zones avec des écrans lumineux et des reflets.",tip:"Évite de couper les lignes de tir de tes propres coéquipiers.",fact:"Ses écrans permettent des traversées sécurisées.",abilities:[["C · Éclat","Pose un écran visuel compact."],["E · Prisme","Déploie une barrière translucide qui masque la vue."],["X · Réfraction","Crée plusieurs écrans autour d'une zone."],["F · Halo","Protège temporairement un allié proche."]]},
  {name:"SPECTRA",role:"INITIATRICE",accent:"#9ac8ff",title:"Voir avant d'avancer.",bio:"Spectra récolte des informations et expose les positions défensives.",tip:"Scanne un site avant d'engager les duels.",fact:"Ses informations sont précieuses pour préparer une exécution coordonnée.",abilities:[["C · Sonde","Envoie un capteur qui révèle les ennemis proches."],["E · Marque","Marque brièvement une cible visible."],["X · Balayage","Balaye une large zone devant elle."],["F · Brouilleur","Perturbe brièvement les capacités ennemies proches."]]},
  {name:"VECTOR",role:"INITIATEUR",accent:"#8dd6a7",title:"Tracer la voie.",bio:"Vector prépare les entrées en perturbant les positions tenues.",tip:"Envoie ton impulsion avant que le duelliste ne franchisse l'angle.",fact:"Il est particulièrement utile pour nettoyer les coins serrés.",abilities:[["C · Percussion","Envoie une onde qui désoriente les adversaires."],["E · Balise","Pose un capteur de proximité."],["X · Onde vectorielle","Balaye une ligne et révèle les cibles touchées."],["F · Impulsion","Accélère brièvement les alliés proches."]]},
  {name:"ECHO",role:"INITIATEUR",accent:"#d7c6ff",title:"Le son ne ment pas.",bio:"Echo repère les mouvements et perturbe les défenses par impulsions acoustiques.",tip:"Écoute les informations de ton équipe avant de déclencher ta sonde.",fact:"Ses outils aident à détecter les rotations adverses.",abilities:[["C · Sonar","Envoie une impulsion de détection."],["E · Résonateur","Déploie un dispositif qui signale les passages."],["X · Onde sonore","Désoriente les ennemis dans un couloir."],["F · Silence","Réduit temporairement les signaux sonores de l'escouade."]]},
  {name:"FLARE",role:"INITIATEUR",accent:"#ffc27d",title:"Forcer les regards à se détourner.",bio:"Flare crée des fenêtres d'entrée grâce à des éclats lumineux contrôlés.",tip:"Préviens tes coéquipiers avant de déclencher ton flash.",fact:"Un flash coordonné transforme un angle contesté en passage libre.",abilities:[["C · Flash-bang","Lance une grenade aveuglante."],["E · Balise","Marque une position ennemie proche."],["X · Éblouissement","Déclenche une impulsion lumineuse de grande portée."],["F · Signal","Révèle les ennemis touchés par ton impulsion."]]},
  {name:"TRACE",role:"INITIATEUR",accent:"#82d8d0",title:"Suivre la moindre empreinte.",bio:"Trace lit les déplacements et guide son équipe vers les adversaires.",tip:"Laisse ta sonde couvrir les flancs pendant la prise de site.",fact:"Son repérage réduit les risques de contre-attaque.",abilities:[["C · Pisteur","Déploie un capteur qui détecte les mouvements."],["E · Marqueur","Révèle brièvement une cible proche."],["X · Traque","Balaye une zone et indique les ennemis repérés."],["F · Brouillage","Désactive brièvement les informations ennemies."]]},
  {name:"AEGIS",role:"SENTINELLE",accent:"#a6c4d7",title:"Aucune brèche sans réponse.",bio:"Aegis fortifie les positions et protège les replis.",tip:"Installe ta protection avant que l'équipe ne se disperse.",fact:"Sa défense est plus forte lorsqu'elle est préparée à l'avance.",abilities:[["C · Balise-garde","Pose une alarme de proximité."],["E · Dôme","Déploie un bouclier fixe temporaire."],["X · Bastion","Renforce une zone et les alliés qui s'y trouvent."],["F · Plaque","Gagne une protection personnelle."]]},
  {name:"LOCKE",role:"SENTINELLE",accent:"#c4d1a0",title:"Verrouiller les accès.",bio:"Locke installe des dispositifs qui ralentissent les flancs adverses.",tip:"Garde une charge pour surveiller une rotation tardive.",fact:"Ses pièges sont plus efficaces quand ils couvrent des chemins secondaires.",abilities:[["C · Filin","Pose un piège qui ralentit le premier ennemi."],["E · Verrou","Place une balise qui signale les passages."],["X · Confinement","Crée une zone qui ralentit les ennemis entrants."],["F · Renfort","Renforce temporairement sa protection."]]},
  {name:"MENDER",role:"SENTINELLE",accent:"#91d7ad",title:"Chaque seconde compte.",bio:"Mender stabilise l'escouade et maintient les positions défensives.",tip:"Soigne après avoir rompu la ligne de vue ennemie.",fact:"Sa valeur augmente dans les manches longues.",abilities:[["C · Trousse","Restaure une petite quantité de PV à un allié proche."],["E · Régénération","Récupère progressivement ses PV."],["X · Zone sûre","Crée une zone de récupération temporaire."],["F · Protection","Accorde un bouclier à un allié."]]},
  {name:"WARDEN",role:"SENTINELLE",accent:"#b4c1cc",title:"Le dernier rempart.",bio:"Warden surveille les accès et absorbe les assauts frontaux.",tip:"Ne quitte pas ton site sans remplacer ta surveillance.",fact:"Il excelle à tenir une position seul en attendant les renforts.",abilities:[["C · Vigie","Place un dispositif de surveillance."],["E · Blindage","Augmente temporairement son bouclier."],["X · Fortification","Renforce une zone défensive."],["F · Ancrage","Réduit les effets de ralentissement reçus."]]},
  {name:"CIPHER",role:"SENTINELLE",accent:"#d1b68c",title:"L'information est une forteresse.",bio:"Cipher surveille les flancs et alerte son équipe des intrusions.",tip:"Place tes capteurs dans des passages difficiles à détruire.",fact:"Il permet de jouer plus sereinement à l'opposé du site.",abilities:[["C · Capteur","Déploie un capteur de mouvement."],["E · Marqueur","Révèle brièvement un adversaire détecté."],["X · Réseau","Signale plusieurs ennemis dans une zone."],["F · Camouflage","Réduit sa visibilité pendant un instant."]]},
  {name:"BULWARK",role:"SENTINELLE",accent:"#9ba9b5",title:"Tenir jusqu'au renfort.",bio:"Bulwark protège ses alliés avec des barrières et des renforts temporaires.",tip:"Utilise ton écran pour sauver un coéquipier en repli.",fact:"Sa protection est idéale pour sécuriser un désamorçage.",abilities:[["C · Panneau","Pose une petite couverture déployable."],["E · Renfort","Accorde un bouclier à un allié proche."],["X · Ligne de défense","Déploie une barrière sur une courte distance."],["F · Résistance","Réduit les dégâts reçus pendant quelques secondes."]]},
] as const;

function App() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(false);
  const [launchPending,setLaunchPending]=useState(false);
  const [scoreboardOpen,setScoreboardOpen]=useState(false);
  const [matchSocket,setMatchSocket]=useState<WebSocket|null>(null);
  const [matchStatus,setMatchStatus]=useState("CONNEXION AU SERVEUR…");
  const [matchRoom,setMatchRoom]=useState<{code:string;status:string;players:{id:string;name:string;agent:string;map:string;team?:"ALPHA"|"BRAVO";bot?:boolean;leader:boolean}[]}|null>(null);
  const [joinCode,setJoinCode]=useState("");
  const [matchError,setMatchError]=useState("");
  const selfIdRef=useRef("");
  const networkPlayersRef=useRef<Array<{id:string;name:string;agent:string;team?:"ALPHA"|"BRAVO";bot?:boolean;hp?:number;shield?:number;revealed?:boolean;alive?:boolean;position:{x:number;y:number;z:number;yaw:number}}>>([]);
  const selfTeamRef=useRef<"ALPHA"|"BRAVO">("ALPHA");
  const spawnPositionRef=useRef<{x:number;y:number;z:number;yaw:number}|null>(null);
  const lastAliveRef=useRef(true);
  const joystickPointerRef=useRef<number|null>(null);

  const [isPortrait,setIsPortrait] = useState(false);
  const [isTouchDevice,setIsTouchDevice] = useState(()=>typeof window!=="undefined"&&(window.matchMedia("(pointer: coarse)").matches||navigator.maxTouchPoints>0));
  const touchMoveRef=useRef({x:0,y:0});
  const touchLookRef=useRef({id:null as number|null,x:0,y:0});
  const mobileFireHeldRef=useRef(false);
  const mobileShootRef=useRef<(()=>void)|null>(null);
  const mobileJumpRef=useRef(false);
  const mobileSprintRef=useRef(false);
  const touchDeviceRef=useRef(false);
  useEffect(()=>{
    const releaseTouchInputs=()=>{
      joystickPointerRef.current=null;
      touchMoveRef.current={x:0,y:0};
      touchLookRef.current.id=null;
      mobileFireHeldRef.current=false;
      mobileJumpRef.current=false;
      mobileSprintRef.current=false;
    };
    window.addEventListener("blur",releaseTouchInputs);
    document.addEventListener("visibilitychange",releaseTouchInputs);
    return ()=>{window.removeEventListener("blur",releaseTouchInputs);document.removeEventListener("visibilitychange",releaseTouchInputs);};
  },[]);
  const [locked, setLocked] = useState(false);
  const [health, setHealth] = useState(100);
  const [shield,setShield]=useState(0);
  const [maxAmmo,setMaxAmmo]=useState(25);
  const [teamScore,setTeamScore]=useState<{ally:number;enemy:number}>({ally:0,enemy:0});
  const [ammo, setAmmo] = useState(25);
  const ammoRef = useRef(25);
  ammoRef.current = ammo;
  const [hits, setHits] = useState(0);
  const [kills, setKills] = useState(0);
  const killCountRef = useRef(0);
  const [timeLeft,setTimeLeft] = useState(90);
  const [challengeResult,setChallengeResult] = useState<"VICTOIRE"|"TEMPS ÉCOULÉ"|null>(null);
  const [message, setMessage] = useState("CLIQUE SUR ENTRER DANS L'ARÈNE");
  const [weapon, setWeapon] = useState("VIPER");
  const [paused, setPaused] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [agent, setAgent] = useState("NYX");
  const [loadingScreen,setLoadingScreen]=useState(false);
  const [loadingOperator,setLoadingOperator]=useState<(typeof PHANTOM_LOADING_OPERATORS)[number]>(PHANTOM_LOADING_OPERATORS[0]);
  const [loadingTip,setLoadingTip]=useState("");
  const loadingStartedAtRef=useRef(0);
  useEffect(()=>{
    if(!loadingScreen)return;
    if(!started&&!matchError)return;
    const timer=window.setTimeout(()=>setLoadingScreen(false),started?1200:1600);
    return()=>window.clearTimeout(timer);
  },[loadingScreen,started,matchError]);

  const [lobbyTab,setLobbyTab]=useState<"ACCUEIL"|"AGENTS"|"CARRIÈRE">("ACCUEIL");
  const [mapName,setMapName] = useState("PHANTOM CITY");
  const [modeName,setModeName] = useState<"CLASSIQUE 5V5"|"SPIKE">("CLASSIQUE 5V5");
  const [spikeInfo,setSpikeInfo]=useState<{planted:boolean;site:string|null;explodeAt:number;defusing:boolean}|null>(null);
  const [attackTeam,setAttackTeam]=useState<"ALPHA"|"BRAVO">("ALPHA");
  const [roundNumber,setRoundNumber]=useState(1);
  const [matchPhase,setMatchPhase]=useState<"buy"|"combat">("combat");
  const [credits,setCredits]=useState(800);
  const [buyRemaining,setBuyRemaining]=useState(0);
  const [abilityReadyAt,setAbilityReadyAt]=useState<number[]>([0,0,0,0]);
  const [abilityPulse,setAbilityPulse]=useState<{name:string;accent:string}|null>(null);
  const weaponRef = useRef(weapon);
  const agentRef = useRef(agent);
  const matchSocketRef=useRef<WebSocket|null>(matchSocket);
  const matchRoomRef=useRef(matchRoom);
  const pausedRef=useRef(paused);
  const modeNameRef=useRef(modeName);
  matchSocketRef.current=matchSocket;
  matchRoomRef.current=matchRoom;
  pausedRef.current=paused;
  modeNameRef.current=modeName;
  useEffect(() => { agentRef.current = agent; }, [agent]);
  useEffect(()=>{const q=window.matchMedia("(orientation: portrait) and (pointer: coarse)");const update=()=>setIsPortrait(q.matches);update();q.addEventListener("change",update);return()=>q.removeEventListener("change",update);},[]);
  useEffect(() => { weaponRef.current = weapon; }, [weapon]);
  useEffect(() => {
    if(!started || paused || challengeResult || matchRoom?.status==="started") return;
    const timer=window.setInterval(()=>setTimeLeft(value=>{
      if(value<=1){window.clearInterval(timer);setChallengeResult("TEMPS ÉCOULÉ");setPaused(true);return 0;}
      return value-1;
    }),1000);
    return ()=>window.clearInterval(timer);
  },[started,paused,challengeResult,matchRoom?.status]);

  useEffect(()=>{
    const socket=new WebSocket("wss://project-phantom-matchmaking.onrender.com/ws");
    setMatchSocket(socket);
    socket.onopen=()=>setMatchStatus("SERVEUR EN LIGNE");
    socket.onclose=()=>{setMatchStatus("SERVEUR HORS LIGNE");setMatchRoom(null);setLaunchPending(false);if(matchRoomRef.current?.status!=="started")setStarted(false);};
    socket.onerror=()=>setMatchStatus("CONNEXION IMPOSSIBLE");
    socket.onmessage=(event)=>{
      try{
        const data=JSON.parse(event.data);
        if(data.type==="hello"){selfIdRef.current=data.id||"";socket.send(JSON.stringify({type:"profile",name:"OPÉRATEUR",agent,map:mapName}));}
        if(data.type==="player_states"||data.type==="match_state"){if(data.type==="match_state"){setLaunchPending(false);setStarted(true);setPaused(false);if(data.spike)setSpikeInfo(data.spike);if(data.attackTeam)setAttackTeam(data.attackTeam);if(data.round)setRoundNumber(data.round);if(data.phase)setMatchPhase(data.phase);if(typeof data.buyRemaining==="number")setBuyRemaining(data.buyRemaining);}networkPlayersRef.current=Array.isArray(data.players)?data.players:[];if(data.score)setTeamScore({ally:data.score[selfTeamRef.current]||0,enemy:data.score[selfTeamRef.current==="ALPHA"?"BRAVO":"ALPHA"]||0});if(typeof data.remaining==="number")setTimeLeft(data.remaining);const me=(data.players||[]).find((p:any)=>p.id===selfIdRef.current);if(me){setHealth(me.hp??100);setShield(me.shield??0);setAmmo(me.ammo??25);setMaxAmmo(me.maxAmmo??25);if(me.weapon)setWeapon(me.weapon);if(typeof me.credits==="number")setCredits(me.credits);if(me.alive===false){lastAliveRef.current=false;setMessage("ÉLIMINÉ — RÉAPPARITION EN COURS");}else if(!lastAliveRef.current){lastAliveRef.current=true;if(me.position)spawnPositionRef.current=me.position;setMessage("RETOUR AU COMBAT");}}}
        if(data.type==="game_start"){if(data.phase)setMatchPhase(data.phase);if(typeof data.buyRemaining==="number")setBuyRemaining(data.buyRemaining);if(data.attackTeam)setAttackTeam(data.attackTeam);if(data.round)setRoundNumber(data.round);if(data.room?.map)setMapName(data.room.map);setModeName(data.mode==="SPIKE"?"SPIKE":"CLASSIQUE 5V5");setSpikeInfo(data.spike||null);selfIdRef.current=data.selfId||selfIdRef.current;const me=(data.players||[]).find((p:any)=>p.id===selfIdRef.current);if(me?.team)selfTeamRef.current=me.team;if(me?.position)spawnPositionRef.current=me.position;if(me?.weapon)setWeapon(me.weapon);if(typeof me?.credits==="number")setCredits(me.credits);if(typeof me?.maxAmmo==="number")setMaxAmmo(me.maxAmmo);if(typeof me?.shield==="number")setShield(me.shield);lastAliveRef.current=true;networkPlayersRef.current=data.players||[];if(data.score)setTeamScore({ally:data.score[selfTeamRef.current]||0,enemy:data.score[selfTeamRef.current==="ALPHA"?"BRAVO":"ALPHA"]||0});setTimeLeft(data.remaining||300);setLaunchPending(false);setStarted(true);setPaused(false);setMessage("MATCH EN LIGNE — ÉLIMINE L’ÉQUIPE ADVERSE");}
        if(data.type==="spike_state"){setSpikeInfo(data.spike||null);setMessage(data.spike?.planted?(data.spike.defusing?"DÉSAMORÇAGE EN COURS":"SPIKE POSÉE — PROTÈGEZ LE SITE"):"SPIKE DÉSAMORCÉE");}
        if(data.type==="round_over"){setMessage(data.result||"FIN DE MANCHE");setPaused(true);}
        if(data.type==="round_start"){setPaused(false);setMatchPhase("buy");setBuyRemaining(data.buyRemaining??15);if(typeof data.credits==="number")setCredits(data.credits);if(data.weapon)setWeapon(data.weapon);setSpikeInfo(null);if(data.attackTeam)setAttackTeam(data.attackTeam);if(data.round)setRoundNumber(data.round);if(data.score)setTeamScore({ally:data.score[selfTeamRef.current]||0,enemy:data.score[selfTeamRef.current==="ALPHA"?"BRAVO":"ALPHA"]||0});setMessage("MANCHE "+(data.round||"SUIVANTE")+" — BONNE CHANCE");lastAliveRef.current=true;}
        if(data.type==="round_live"){setMatchPhase("combat");setBuyRemaining(0);setMessage("MANCHE "+roundNumber+" — COMBAT");}
        if(data.type==="ability_result"){if(data.ok){if(typeof data.hp==="number")setHealth(data.hp);if(typeof data.shield==="number")setShield(data.shield);if(data.position)spawnPositionRef.current=data.position;if(typeof data.readyAt==="number")setAbilityReadyAt(old=>old.map((v,i)=>i===data.index?data.readyAt:v));const op=PHANTOM_LOADING_OPERATORS.find(item=>item.name===agentRef.current)||PHANTOM_LOADING_OPERATORS[0];setAbilityPulse({name:op.abilities[data.index]?.[0]?.split(" · ")[1]||"CAPACITÉ ACTIVÉE",accent:op.accent});window.setTimeout(()=>setAbilityPulse(null),1050);setMessage(data.message||"CAPACITÉ ACTIVÉE");}else setMessage(data.message||"CAPACITÉ INDISPONIBLE");}
        if(data.type==="buy_result"){if(data.ok){if(data.weapon)setWeapon(data.weapon);if(typeof data.credits==="number")setCredits(data.credits);if(typeof data.ammo==="number")setAmmo(data.ammo);if(typeof data.maxAmmo==="number")setMaxAmmo(data.maxAmmo);if(typeof data.shield==="number")setShield(data.shield);setMessage(data.message||"ACHAT CONFIRMÉ");}else setMessage(data.message||"ACHAT REFUSÉ");}
        if(data.type==="match_over"){setMessage(data.result||"MATCH TERMINÉ");setPaused(true);if(data.score)setTeamScore({ally:data.score[selfTeamRef.current]||0,enemy:data.score[selfTeamRef.current==="ALPHA"?"BRAVO":"ALPHA"]||0});}
        if(data.type==="combat_event"){if(data.event==="elimination"&&data.killer===selfIdRef.current)setKills(v=>v+1);if(data.score)setTeamScore({ally:data.score[selfTeamRef.current]||0,enemy:data.score[selfTeamRef.current==="ALPHA"?"BRAVO":"ALPHA"]||0});if(data.event==="hit"&&data.shooter===selfIdRef.current)setHits(v=>v+1);}
        if(data.type==="reload_started")setMessage("RECHARGEMENT…");
        if(data.type==="reload_complete"){setAmmo(data.ammo??25);setMessage("CHARGEUR PRÊT");}
        if(data.type==="connected")setMatchStatus("SERVEUR CONNECTÉ");
        if(data.type==="room_update")setMatchRoom(data.room);
        if(data.type==="error"){setMatchError(data.message||"Erreur serveur");setLaunchPending(false);setStarted(false);}
        if(data.type==="left")setMatchRoom(null);
        if(data.type==="match_found")setMatchStatus("MATCH TROUVÉ · "+data.code);
      }catch{}
    };
    return ()=>{socket.close();setMatchSocket(null);};
  },[]);
  useEffect(()=>{if(matchSocket?.readyState===WebSocket.OPEN)matchSocket.send(JSON.stringify({type:"update_profile",agent,map:mapName}));},[agent,mapName,matchSocket]);
  useEffect(() => {
    // Keep the lobby lightweight: do not create WebGL, load map geometry,
    // build procedural textures or compile shaders until a match is launched.
    if (!started) return;
    const host = hostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    // The map's authored sky dome below supplies the gradient, cloud masses
    // and sun sprite. Keep one sky layer to avoid overdraw and depth conflicts.
    scene.background = new THREE.Color("#182328");
    const yardScene = mapName === "NEON YARD";
    scene.fog = new THREE.Fog(yardScene ? "#a3c7ca" : "#cddbd2", 76, 194);
    const camera = new THREE.PerspectiveCamera(76, host.clientWidth / host.clientHeight, 0.1, 180);
    camera.position.set(0, 1.7, 13);
    const touchRenderMode = window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
    const hardware = navigator as Navigator & { deviceMemory?: number };
    const cpuCores=navigator.hardwareConcurrency||4;
    const memoryGb=hardware.deviceMemory||4;
    const lowPowerMode = touchRenderMode || cpuCores <= 4 || memoryGb <= 6;
    const highQualityMode = !touchRenderMode && cpuCores >= 8 && memoryGb >= 12;
    const renderer = new THREE.WebGLRenderer({ antialias: highQualityMode, powerPreference: "high-performance", depth: true, stencil: false, preserveDrawingBuffer: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, touchRenderMode ? 1 : lowPowerMode ? .95 : highQualityMode ? 1.35 : 1.2));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.shadowMap.enabled = false;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.info.autoReset = true;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = highQualityMode ? 1.08 : 1.04;
    host.appendChild(renderer.domElement);

    // The first frame is rendered without image-based lighting. Build the
    // reflection environment after the lobby is visible so shader compilation
    // cannot block the initial PC startup.
    let environmentTarget: THREE.WebGLRenderTarget | null = null;
    let sceneDisposed = false;
    const environmentTimer = highQualityMode ? window.setTimeout(() => {
      void import("three/addons/environments/RoomEnvironment.js").then(({ RoomEnvironment }) => {
        if (sceneDisposed) return;
        const pmrem = new THREE.PMREMGenerator(renderer);
        try {
          pmrem.compileEquirectangularShader();
          const target = pmrem.fromScene(new RoomEnvironment(), .04);
          if (sceneDisposed) target.dispose();
          else { environmentTarget = target; scene.environment = target.texture; }
        } finally { pmrem.dispose(); }
      }).catch(() => { /* Simple scene lighting remains as a safe fallback. */ });
    }, 1800) : 0;
    // No full-screen post-processing: preserve the authored material palette directly.
    let composer: any = null;

    scene.add(new THREE.HemisphereLight("#e4f3f1", "#5d6f70", 1.55));
    const sun = new THREE.DirectionalLight("#ffe7bd", 2.9);
    sun.position.set(-18, 30, 12);
    sun.castShadow = false;
    sun.shadow.mapSize.set(lowPowerMode ? 512 : 1536, lowPowerMode ? 512 : 1536);
    sun.shadow.camera.left=-42;sun.shadow.camera.right=42;sun.shadow.camera.top=42;sun.shadow.camera.bottom=-42;
    sun.shadow.bias=-0.00018;sun.shadow.normalBias=0.035;sun.shadow.radius=3;
    scene.add(sun);
    const coolFill = new THREE.DirectionalLight("#91b9d0", .52);
    coolFill.position.set(24, 12, -20);
    scene.add(coolFill);
    const warmRim = new THREE.DirectionalLight("#f4bd91", .38);
    warmRim.position.set(8, 16, 28);
    scene.add(warmRim);
    // Art pass 04: hand-authored procedural surface maps add painted, tactile material response.
    const makeSurfaceMap=(kind:"plaster"|"asphalt")=>{
      const canvas=document.createElement("canvas");canvas.width=512;canvas.height=512;
      const ctx=canvas.getContext("2d")!;
      ctx.fillStyle=kind==="asphalt"?"#858585":"#bdbdbd";ctx.fillRect(0,0,512,512);
      let seed=kind==="asphalt"?731:419;
      const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
      for(let i=0;i<(kind==="asphalt"?18000:9500);i++){
        const v=Math.floor((rand()-.5)*(kind==="asphalt"?76:42)+128);
        ctx.fillStyle=`rgba(${v},${v},${v},${kind==="asphalt"?.22:.16})`;
        const size=kind==="asphalt"?.5+rand()*2:1+rand()*3;
        ctx.fillRect(rand()*512,rand()*512,size,size);
      }
      if(kind==="asphalt"){
        for(let i=0;i<34;i++){ctx.strokeStyle="rgba(35,39,42,.12)";ctx.lineWidth=1+rand()*2;ctx.beginPath();const x=rand()*512,y=rand()*512;ctx.moveTo(x,y);ctx.lineTo(x+(rand()-.5)*70,y+(rand()-.5)*70);ctx.stroke();}
      }else{
        for(let i=0;i<22;i++){ctx.fillStyle="rgba(255,255,255,.07)";ctx.fillRect(0,rand()*512,512,1+rand()*5);}
      }
      const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
      texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(kind==="asphalt"?5:1.5,kind==="asphalt"?5:1.5);
      texture.anisotropy=renderer.capabilities.getMaxAnisotropy();return texture;
    };
    const plasterMap=makeSurfaceMap("plaster"), asphaltMap=makeSurfaceMap("asphalt");
    // Hand-authored height-to-normal conversion: the surfaces catch light across
    // panel seams and aggregate instead of reading as flat, noisy color.
    const makeNormalMap=(source:THREE.Texture,strength=2.2)=>{
      const sourceCanvas=source.image as HTMLCanvasElement;
      // Build normal maps at a compact resolution instead of doing millions of
      // synchronous pixel operations while the match scene is being created.
      const w=Math.min(sourceCanvas.width,256),h=Math.min(sourceCanvas.height,256);
      const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
      const ctx=canvas.getContext("2d")!;
      ctx.drawImage(sourceCanvas,0,0,w,h);
      const src=ctx.getImageData(0,0,w,h).data;
      const image=ctx.createImageData(w,h);
      const heightAt=(x:number,y:number)=>src[((y+h)%h*w+(x+w)%w)*4]/255;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const dx=(heightAt(x+1,y)-heightAt(x-1,y))*strength;
        const dy=(heightAt(x,y+1)-heightAt(x,y-1))*strength;
        const length=Math.sqrt(dx*dx+dy*dy+1);
        const i=(y*w+x)*4;
        image.data[i]=Math.round((-.0-dx)/length*127+128);
        image.data[i+1]=Math.round((dy)/length*127+128);
        image.data[i+2]=Math.round(1/length*127+128);
        image.data[i+3]=255;
      }
      ctx.putImageData(image,0,0);
      const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.NoColorSpace;
      texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.copy(source.repeat);
      texture.anisotropy=renderer.capabilities.getMaxAnisotropy();return texture;
    };
    const plasterNormal=makeNormalMap(plasterMap,1.8), asphaltNormal=makeNormalMap(asphaltMap,2.6);
    // RIVERS-inspired voxel rendering: hard colour planes, four readable light
    // bands and a restrained warm/cool split. Geometry and combat remain Phantom's.
    const applyGraphicLighting = <T extends THREE.MeshStandardMaterial,>(material:T):T => {
      // RIVERS shader treatment translated to Three.js materials: quantized
      // diffuse bands, warm sun, cool ambient shadows, silhouette rim and haze.
      material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `// Style "hero shooter" : 3 aplats de lumière, ombres turquoise, hautes lumières chaudes.
           float celLuma = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
           float celStep = mix(0.60, 0.86, smoothstep(0.17, 0.21, celLuma));
           celStep = mix(celStep, 1.10, smoothstep(0.46, 0.51, celLuma));
           outgoingLight *= celStep;
           outgoingLight = max(mix(vec3(celLuma * celStep), outgoingLight, 1.28), vec3(0.0));
           outgoingLight *= mix(vec3(0.76, 0.93, 1.02), vec3(1.10, 1.03, 0.92), smoothstep(0.14, 0.62, celLuma));
           float celFacing = max(dot(normalize(normal), normalize(vViewPosition)), 0.0);
           outgoingLight += vec3(0.20, 0.34, 0.36) * smoothstep(0.66, 0.78, 1.0 - celFacing) * 0.22;
           float celHaze = smoothstep(62.0, 165.0, length(vViewPosition)) * 0.24;
           outgoingLight = mix(outgoingLight, vec3(0.62, 0.79, 0.82), celHaze);
           #include <opaque_fragment>`
        );
      };
      material.customProgramCacheKey = () => "phantom-cel-v1";
      material.needsUpdate = true;
      return material;
    };
    const mat = (color: string, roughness = 0.92) => applyGraphicLighting(new THREE.MeshStandardMaterial({ color, roughness, map:plasterMap, normalMap:plasterNormal, normalScale:new THREE.Vector2(.12,.12), bumpMap:plasterMap, bumpScale:.003 }));
    // Authored 1K surface atlases for operator kit and weapon housings.
    const makeFinishAtlas=(kind:"fabric"|"armor"|"weapon")=>{
      const canvas=document.createElement("canvas");canvas.width=1024;canvas.height=1024;
      const ctx=canvas.getContext("2d")!;ctx.fillStyle="#dedede";ctx.fillRect(0,0,1024,1024);
      let seed=kind==="fabric"?173:kind==="armor"?419:827;
      const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
      if(kind==="fabric"){
        for(let y=0;y<1024;y+=4){ctx.fillStyle="rgba(20,25,30,.075)";ctx.fillRect(0,y,1024,1);}
        for(let x=0;x<1024;x+=4){ctx.fillStyle="rgba(255,255,255,.11)";ctx.fillRect(x,0,1,1024);}
        for(let i=0;i<2200;i++){const x=rand()*1024,y=rand()*1024;ctx.fillStyle=rand()>.5?"rgba(255,255,255,.14)":"rgba(20,25,30,.12)";ctx.fillRect(x,y,1+rand()*3,1+rand()*2);}
        for(let y=24;y<1024;y+=128){ctx.fillStyle="rgba(25,35,42,.13)";ctx.fillRect(0,y,1024,2);ctx.fillStyle="rgba(255,255,255,.18)";ctx.fillRect(0,y+3,1024,2);}
      }else{
        for(let row=0;row<4;row++)for(let col=0;col<4;col++){
          const x=col*256,y=row*256;
          ctx.fillStyle="rgba(255,255,255,.12)";ctx.fillRect(x+8,y+8,240,5);
          ctx.fillStyle="rgba(20,28,36,.12)";ctx.fillRect(x+8,y+244,240,4);
          ctx.strokeStyle="rgba(25,35,45,.18)";ctx.lineWidth=3;ctx.strokeRect(x+12,y+12,232,232);
          ctx.fillStyle="rgba(255,255,255,.12)";ctx.fillRect(x+25,y+24,206,3);
          ctx.fillStyle="rgba(25,35,45,.08)";ctx.fillRect(x+25,y+226,206,4);
          for(const [bx,by] of [[22,22],[234,22],[22,234],[234,234]]){ctx.fillStyle="rgba(35,45,55,.24)";ctx.beginPath();ctx.arc(x+bx,y+by,3.2,0,Math.PI*2);ctx.fill();ctx.fillStyle="rgba(255,255,255,.25)";ctx.beginPath();ctx.arc(x+bx-1,y+by-1,1.2,0,Math.PI*2);ctx.fill();}
          if(kind==="weapon"){ctx.fillStyle="rgba(25,35,45,.1)";for(let n=0;n<9;n++)ctx.fillRect(x+34+n*22,y+76,8,105);ctx.fillStyle="rgba(255,255,255,.2)";ctx.fillRect(x+28,y+62,200,4);}
        }
        for(let i=0;i<1800;i++){const x=rand()*1024,y=rand()*1024;ctx.fillStyle=rand()>.5?"rgba(255,255,255,.13)":"rgba(20,25,30,.1)";ctx.fillRect(x,y,1+rand()*2,1+rand()*2);}
      }
      const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=renderer.capabilities.getMaxAnisotropy();return texture;
    };
    const fabricAtlas=makeFinishAtlas("fabric"),armorAtlas=makeFinishAtlas("armor"),weaponAtlas=makeFinishAtlas("weapon");
    const fabricAtlasNormal=makeNormalMap(fabricAtlas,1.35),armorAtlasNormal=makeNormalMap(armorAtlas,2.1),weaponAtlasNormal=makeNormalMap(weaponAtlas,1.8);
    const operatorMaterial=(color:string,kind:"fabric"|"armor"|"weapon")=>{
      const fabric=kind==="fabric",weapon=kind==="weapon",map=fabric?fabricAtlas:weapon?weaponAtlas:armorAtlas;
      const normalMap=fabric?fabricAtlasNormal:weapon?weaponAtlasNormal:armorAtlasNormal;
      return applyGraphicLighting(new THREE.MeshStandardMaterial({color,map,normalMap,normalScale:new THREE.Vector2(fabric?.12:weapon?.2:.18),roughness:fabric?.96:weapon?.68:.78,metalness:weapon?.24:fabric?.015:.08}));
    };
    const emissive = (color:string,intensity=1) => new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:intensity,roughness:.36});
    const yard = mapName === "NEON YARD";
    const concrete = mat(yard?"#788d94":"#aab5c2"), dark = mat(yard?"#253747":"#29384d"), red = mat(yard?"#ff765f":"#ff5265"), pale = mat(yard?"#f4f0e8":"#fff7ec"), green = mat(yard?"#20a58e":"#54b58a");
    const teal = mat(yard?"#24d9ef":"#21c8c0"), yellow = mat(yard?"#ffb34e":"#ffcc65"), blue = mat(yard?"#398fe0":"#4d9fe8"), glass = applyGraphicLighting(new THREE.MeshStandardMaterial({color:"#a4e0e5",metalness:.04,roughness:.34,transparent:true,opacity:.82}));
    // Art pass 03: a designed skyline and layered sky replace the empty blockout horizon.
    const skyCanvas=document.createElement("canvas");skyCanvas.width=8;skyCanvas.height=256;
    const skyCtx=skyCanvas.getContext("2d");
    if(skyCtx){
      const gradient=skyCtx.createLinearGradient(0,0,0,256);
      gradient.addColorStop(0,yard?"#3f8fa6":"#4aa3bd");
      gradient.addColorStop(.58,yard?"#8fcbd0":"#a5dcdc");
      gradient.addColorStop(1,yard?"#e4ecdd":"#f7ecd6");
      skyCtx.fillStyle=gradient;skyCtx.fillRect(0,0,8,256);
    }
    const skyTexture=new THREE.CanvasTexture(skyCanvas);skyTexture.colorSpace=THREE.SRGBColorSpace;
    const skyDome=new THREE.Mesh(new THREE.SphereGeometry(145,32,20),new THREE.MeshBasicMaterial({map:skyTexture,side:THREE.BackSide,depthWrite:false}));
    scene.add(skyDome);
    // Soft, graphic cloud masses catch the light without obscuring sightlines.
    const cloudMat=new THREE.MeshBasicMaterial({color:yard?"#b8d2d6":"#fff0d9",transparent:true,opacity:.48,depthWrite:false});
    for(const [x,y,z,s] of [[-48,23,-58,1],[4,28,-72,1.35],[49,21,-45,.9],[-66,18,8,.8],[68,25,15,1.1]] as [number,number,number,number][]){
      const cloud=new THREE.Group();cloud.position.set(x,y,z);
      for(let k=0;k<4;k++){
        const puff=new THREE.Mesh(new THREE.SphereGeometry(2.4*s,12,8),cloudMat);
        puff.scale.set(1.7,.42,1);puff.position.set((k-1.5)*2.1*s,(k%2)*.45*s,0);cloud.add(puff);
      }
      scene.add(cloud);
    }
    const sunCanvas=document.createElement("canvas");sunCanvas.width=128;sunCanvas.height=128;
    const sunCtx=sunCanvas.getContext("2d")!,sunGrad=sunCtx.createRadialGradient(64,64,5,64,64,64);
    sunGrad.addColorStop(0,"rgba(255,247,218,1)");sunGrad.addColorStop(.22,"rgba(255,221,166,.82)");sunGrad.addColorStop(.55,"rgba(255,190,126,.2)");sunGrad.addColorStop(1,"rgba(255,177,116,0)");
    sunCtx.fillStyle=sunGrad;sunCtx.fillRect(0,0,128,128);
    const sunSprite=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(sunCanvas),transparent:true,depthWrite:false,depthTest:false}));
    sunSprite.position.set(-42,37,-105);sunSprite.scale.set(24,24,1);sunSprite.renderOrder=-2;scene.add(sunSprite);
    // Map-specific ground atlas: hand-laid limestone paving for the city,
    // oversized poured-concrete plates and painted hazard seams for the yard.
    const groundCanvas=document.createElement("canvas");groundCanvas.width=1024;groundCanvas.height=1024;
    const groundCtx=groundCanvas.getContext("2d")!;
    if(yard){
      groundCtx.fillStyle="#858b87";groundCtx.fillRect(0,0,1024,1024);
      for(let y=0;y<1024;y+=128)for(let x=0;x<1024;x+=128){
        groundCtx.fillStyle=((x+y)/128)%2?"#929994":"#7f8987";
        groundCtx.fillRect(x+3,y+3,122,122);
        groundCtx.strokeStyle="rgba(28,43,48,.42)";groundCtx.lineWidth=4;groundCtx.strokeRect(x+4,y+4,120,120);
        groundCtx.strokeStyle="rgba(255,255,255,.2)";groundCtx.lineWidth=2;groundCtx.beginPath();groundCtx.moveTo(x+8,y+8);groundCtx.lineTo(x+116,y+8);groundCtx.stroke();
      }
      for(let x=0;x<1024;x+=256){groundCtx.fillStyle="rgba(255,164,83,.75)";groundCtx.fillRect(x+8,0,5,1024);}
    }else{
      groundCtx.fillStyle="#b9a98e";groundCtx.fillRect(0,0,1024,1024);
      const stoneW=128,stoneH=80;
      for(let row=0;row<13;row++)for(let col=-1;col<9;col++){
        const x=col*stoneW+(row%2)*stoneW/2,y=row*stoneH;
        const shade=177+((row*13+col*7)%28);
        groundCtx.fillStyle=`rgb(${shade},${shade-12},${shade-29})`;
        groundCtx.fillRect(x+3,y+3,stoneW-6,stoneH-6);
        groundCtx.strokeStyle="rgba(70,58,47,.42)";groundCtx.lineWidth=3;groundCtx.strokeRect(x+3,y+3,stoneW-6,stoneH-6);
        groundCtx.strokeStyle="rgba(255,245,222,.28)";groundCtx.lineWidth=2;groundCtx.beginPath();groundCtx.moveTo(x+8,y+8);groundCtx.lineTo(x+stoneW-10,y+8);groundCtx.stroke();
      }
    }
    const groundTexture=new THREE.CanvasTexture(groundCanvas);groundTexture.colorSpace=THREE.SRGBColorSpace;
    groundTexture.wrapS=groundTexture.wrapT=THREE.RepeatWrapping;groundTexture.repeat.set(yard?2.5:3.6,yard?2.5:3.6);
    groundTexture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    const groundNormal=makeNormalMap(groundTexture,yard?1.3:2.1);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), applyGraphicLighting(new THREE.MeshStandardMaterial({color:"#ffffff",map:groundTexture,normalMap:groundNormal,normalScale:new THREE.Vector2(.16,.16),roughness:1,metalness:0})));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.06; floor.receiveShadow = true; scene.add(floor);

    // Atmospheric depth: subtle drifting dust catches the key light without obscuring targets.
    const dustCount=touchRenderMode?12:lowPowerMode?20:48;
    const dustPositions=new Float32Array(dustCount*3);
    const dustPhases=new Float32Array(dustCount);
    for(let i=0;i<dustCount;i++){
      dustPositions[i*3]=(Math.random()-.5)*68;
      dustPositions[i*3+1]=.45+Math.random()*5.5;
      dustPositions[i*3+2]=(Math.random()-.5)*68;
      dustPhases[i]=Math.random()*Math.PI*2;
    }
    const dustGeometry=new THREE.BufferGeometry();
    dustGeometry.setAttribute("position",new THREE.BufferAttribute(dustPositions,3));
    const dustMaterial=new THREE.PointsMaterial({color:"#d7e9e9",size:touchRenderMode?.045:.065,transparent:true,opacity:.22,depthWrite:false,sizeAttenuation:true});
    const ambientDust=new THREE.Points(dustGeometry,dustMaterial);
    ambientDust.frustumCulled=false;
    scene.add(ambientDust);

    const bevelBoxGeometry=(sx:number,sy:number,sz:number)=>new RoundedBoxGeometry(sx,sy,sz,1,Math.max(.004,Math.min(sx,sy,sz)*.025));
    const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number, material: THREE.Material) => {
      const mesh = new THREE.Mesh(bevelBoxGeometry(sx,sy,sz), material);
      mesh.position.set(x, y, z); mesh.castShadow = false; mesh.receiveShadow = false; scene.add(mesh); return mesh;
    };
    // PHANTOM CITY — rebuilt as a composed tactical environment, not layered blockout props.
    // Painted architectural finish: panel seams, subtle edge wear, bolts and vertical color blocking.
    const facadeCanvas=document.createElement("canvas");facadeCanvas.width=1024;facadeCanvas.height=1024;
    const facadeCtx=facadeCanvas.getContext("2d")!;
    // Large hand-painted wall atlas: plaster grain, sun-faded panels, seams,
    // water streaks, chipped corners, bolts and inset service plates.
    const facadeGradient=facadeCtx.createLinearGradient(0,0,1024,1024);
    facadeGradient.addColorStop(0,"#d4c6ad");facadeGradient.addColorStop(.48,"#bcae98");facadeGradient.addColorStop(1,"#887f73");
    facadeCtx.fillStyle=facadeGradient;facadeCtx.fillRect(0,0,1024,1024);
    let facadeSeed=1947;const facadeRand=()=>{facadeSeed=(facadeSeed*1664525+1013904223)>>>0;return facadeSeed/4294967296;};
    for(let n=0;n<36000;n++){
      const x=facadeRand()*1024,y=facadeRand()*1024,v=facadeRand()>.5?255:24;
      facadeCtx.fillStyle=`rgba(${v},${v},${v},${.025+facadeRand()*.09})`;
      const size=.5+facadeRand()*2.8;facadeCtx.fillRect(x,y,size,size);
    }
    for(let row=0;row<4;row++)for(let col=0;col<4;col++){
      const x=col*256,y=row*256;
      const panel=facadeCtx.createLinearGradient(x,y,x+256,y+256);
      panel.addColorStop(0,(row+col)%2?"#d4c5a9":"#c3b397");panel.addColorStop(.52,"#b7a88f");panel.addColorStop(1,"#938776");
      facadeCtx.fillStyle=panel;facadeCtx.fillRect(x+5,y+5,246,246);
      facadeCtx.fillStyle="rgba(255,247,222,.48)";facadeCtx.fillRect(x+8,y+8,240,5);facadeCtx.fillRect(x+8,y+8,5,240);
      facadeCtx.fillStyle="rgba(38,42,42,.32)";facadeCtx.fillRect(x+8,y+246,240,5);facadeCtx.fillRect(x+246,y+8,5,240);
      facadeCtx.strokeStyle="rgba(50,45,39,.2)";facadeCtx.lineWidth=2;facadeCtx.strokeRect(x+18,y+18,220,220);
      // inset maintenance panel and riveted vertical rails
      facadeCtx.fillStyle="rgba(38,48,53,.28)";facadeCtx.fillRect(x+34,y+36,188,166);
      facadeCtx.fillStyle="rgba(218,204,177,.78)";facadeCtx.fillRect(x+40,y+42,176,154);
      facadeCtx.fillStyle="rgba(255,255,255,.24)";facadeCtx.fillRect(x+44,y+46,168,4);
      facadeCtx.fillStyle="rgba(42,49,50,.2)";facadeCtx.fillRect(x+54,y+58,8,124);
      facadeCtx.fillStyle="rgba(42,49,50,.18)";facadeCtx.fillRect(x+202,y+58,6,124);
      for(let k=0;k<6;k++){
        facadeCtx.fillStyle="rgba(39,49,53,.36)";facadeCtx.fillRect(x+76+k*21,y+72,3,102);
      }
      facadeCtx.fillStyle="rgba(32,43,48,.26)";facadeCtx.fillRect(x+35,y+211,186,8);
      facadeCtx.fillStyle="rgba(255,255,255,.22)";facadeCtx.fillRect(x+38,y+214,180,2);
      for(const [bx,by] of [[22,22],[232,22],[22,232],[232,232],[48,48],[208,48]]){
        facadeCtx.fillStyle="rgba(42,46,43,.48)";facadeCtx.beginPath();facadeCtx.arc(x+bx,y+by,4,0,Math.PI*2);facadeCtx.fill();
        facadeCtx.fillStyle="rgba(255,255,255,.55)";facadeCtx.beginPath();facadeCtx.arc(x+bx-1,y+by-1,1.4,0,Math.PI*2);facadeCtx.fill();
      }
      // long rain and dust streaks under ledges
      for(let streak=0;streak<8;streak++){
        const sx=x+16+facadeRand()*224,sy=y+10+facadeRand()*35;
        facadeCtx.fillStyle="rgba(54,48,40,.10)";facadeCtx.fillRect(sx,sy,1+facadeRand()*3,35+facadeRand()*85);
      }
      facadeCtx.fillStyle="rgba(255,255,255,.14)";facadeCtx.fillRect(x+18,y+18,220,2);
    }
    facadeCtx.fillStyle="rgba(25,173,170,.34)";facadeCtx.fillRect(0,0,24,1024);
    facadeCtx.fillStyle="rgba(255,255,255,.16)";for(let y=0;y<1024;y+=32)facadeCtx.fillRect(0,y,1024,2);
    const facadeTexture=new THREE.CanvasTexture(facadeCanvas);facadeTexture.colorSpace=THREE.SRGBColorSpace;
    facadeTexture.wrapS=facadeTexture.wrapT=THREE.RepeatWrapping;facadeTexture.repeat.set(1.05,1.05);
    facadeTexture.anisotropy=renderer.capabilities.getMaxAnisotropy();
    const wallWarm=applyGraphicLighting(new THREE.MeshPhysicalMaterial({color:yard?"#d9a070":"#e8c39a",map:facadeTexture,roughness:.9,clearcoat:.04,clearcoatRoughness:.9}));
    const wallCool=applyGraphicLighting(new THREE.MeshPhysicalMaterial({color:yard?"#3f8f9b":"#4f9ca3",map:facadeTexture,roughness:.86,clearcoat:.08,clearcoatRoughness:.86}));
    const wallShadow=applyGraphicLighting(new THREE.MeshStandardMaterial({color:yard?"#2b4a58":"#34505a",roughness:.84}));
    const trimLight=applyGraphicLighting(new THREE.MeshPhysicalMaterial({color:yard?"#ece0c8":"#f5ead7",roughness:.72,clearcoat:.12,clearcoatRoughness:.8}));
    const metalDark=applyGraphicLighting(new THREE.MeshStandardMaterial({color:"#26384b",roughness:.72,metalness:.24}));
    const metalEdge=applyGraphicLighting(new THREE.MeshStandardMaterial({color:"#8198aa",roughness:.52,metalness:.38}));
    const glassBlue=applyGraphicLighting(new THREE.MeshPhysicalMaterial({color:yard?"#527f7d":"#708f8c",roughness:.12,metalness:.24,transparent:true,opacity:.72,clearcoat:.85,clearcoatRoughness:.16,emissive:new THREE.Color(yard?"#125b68":"#173e62"),emissiveIntensity:.16}));
    const glowCyan=emissive("#38cfc4",.85),glowAmber=emissive("#f4b65d",.75);
    const addBox=(parent:THREE.Object3D,x:number,y:number,z:number,sx:number,sy:number,sz:number,material:THREE.Material)=>{
      const mesh=new THREE.Mesh(bevelBoxGeometry(sx,sy,sz),material);mesh.position.set(x,y,z);mesh.castShadow=false;mesh.receiveShadow=false;parent.add(mesh);return mesh;
    };
    const addCylinder=(parent:THREE.Object3D,x:number,y:number,z:number,r:number,h:number,material:THREE.Material)=>{
      const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,12),material);mesh.position.set(x,y,z);mesh.castShadow=true;parent.add(mesh);return mesh;
    };
    const signCanvas=document.createElement("canvas");signCanvas.width=512;signCanvas.height=128;
    const signCtx=signCanvas.getContext("2d")!;
    signCtx.fillStyle="#101d2a";signCtx.fillRect(0,0,512,128);
    signCtx.fillStyle=yard?"#54d7c8":"#f2b85f";signCtx.fillRect(0,0,12,128);signCtx.fillRect(20,15,472,3);signCtx.fillRect(20,110,472,3);
    signCtx.fillStyle="#eaf3f3";signCtx.font="900 43px Arial";signCtx.textAlign="left";signCtx.fillText(yard?"NEON YARD":"PHANTOM",28,68);
    signCtx.fillStyle=yard?"#7de8dc":"#ffcf88";signCtx.font="700 15px Arial";signCtx.fillText(yard?"INDUSTRIAL SECTOR // 07":"TACTICAL DISTRICT // 09",30,94);
    signCtx.fillStyle="#a9bec8";signCtx.font="700 11px Arial";signCtx.textAlign="right";signCtx.fillText("PH / 01",485,68);
    const signTexture=new THREE.CanvasTexture(signCanvas);signTexture.colorSpace=THREE.SRGBColorSpace;signTexture.anisotropy=renderer.capabilities.getMaxAnisotropy();
    const signMaterial=new THREE.MeshBasicMaterial({map:signTexture,toneMapped:false});
    const addBuilding=(x:number,z:number,w:number,h:number,d:number,base:THREE.Material,accent:THREE.Material,rotation=0)=>{
      const group=new THREE.Group();group.position.set(x,0,z);group.rotation.y=rotation;scene.add(group);
      const shape=new THREE.Shape(),r=.28;
      shape.moveTo(-w/2+r,0);shape.lineTo(w/2-r,0);shape.quadraticCurveTo(w/2,0,w/2,r);shape.lineTo(w/2,h-r);shape.quadraticCurveTo(w/2,h,w/2-r,h);shape.lineTo(-w/2+r,h);shape.quadraticCurveTo(-w/2,h,-w/2,h-r);shape.lineTo(-w/2,r);shape.quadraticCurveTo(-w/2,0,-w/2+r,0);
      const geo=new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.12,bevelThickness:.1,curveSegments:4});geo.translate(0,0,-d/2);
      const body=new THREE.Mesh(geo,base);body.castShadow=true;body.receiveShadow=true;group.add(body);
      addBox(group,0,.24,d/2+.04,w+.24,.38,.16,wallShadow);
      addBox(group,0,h+.16,0,w+.55,.32,d+.48,wallShadow);
      addBox(group,0,h+.35,0,w*.7,.12,d*.7,accent);
      for(const side of [-1,1])addBox(group,side*(w/2-.2),h*.5,d/2+.07,.2,h*.9,.2,accent);
      // Layered parapet caps and corner fins break the silhouette against the sky.
      addBox(group,0,h+.48,d/2-.02,w+.72,.22,.28,trimLight);
      addBox(group,0,h+.48,-d/2+.02,w+.72,.22,.28,trimLight);
      for(const side of [-1,1]){
        addBox(group,side*(w/2+.12),h+.52,0,.26,.88,d+.36,accent);
        addBox(group,side*(w/2+.12),h+.98,0,.34,.1,d+.46,trimLight);
      }
      const count=Math.max(2,Math.floor(w/3.2));
      for(let j=0;j<count;j++){
        const wx=-w*.34+j*(w*.68/Math.max(1,count-1)),wy=h*.56;
        // Deep-set glazing with layered stone reveals, metal mullions and a projecting sill.
        addBox(group,wx,wy,d/2+.045,1.72,2.12,.2,metalDark);
        addBox(group,wx,wy,d/2+.155,1.34,1.72,.055,glassBlue);
        // Thin interior mullions and a warm sill light give windows real depth
        // without adding expensive dynamic lights.
        addBox(group,wx-.48,wy,d/2+.194,.025,1.5,.018,metalEdge);
        addBox(group,wx+.48,wy,d/2+.194,.025,1.5,.018,metalEdge);
        addBox(group,wx,wy-.82,d/2+.205,.92,.035,.025,glowAmber);
        addBox(group,wx-.82,wy,d/2+.22,.13,2.22,.28,trimLight);
        addBox(group,wx+.82,wy,d/2+.22,.13,2.22,.28,trimLight);
        addBox(group,wx,wy+1.08,d/2+.22,1.78,.14,.28,trimLight);
        addBox(group,wx,wy-.98,d/2+.27,1.88,.18,.42,accent);
        addBox(group,wx,wy,d/2+.235,.065,1.72,.055,metalDark);
        addBox(group,wx,wy+.18,d/2+.238,1.3,.045,.055,metalDark);
        // Angled sun-shade and a slim balcony guard make the upper facade read as architecture.
        const shade=addBox(group,wx,wy+1.28,d/2+.43,1.96,.11,.82,accent);
        shade.rotation.x=-.12;
        addBox(group,wx,wy+1.2,d/2+.79,1.94,.075,.075,metalEdge);
        for(let rail=0;rail<5;rail++)addBox(group,wx-.78+rail*.39,wy+.83,d/2+.79,.035,.72,.045,metalEdge);
        // A small wall-mounted utility cassette adds scale and a readable secondary silhouette.
        addBox(group,wx+.98,wy-.42,d/2+.16,.32,.56,.42,wallShadow);
        addBox(group,wx+.98,wy-.42,d/2+.39,.22,.34,.04,metalEdge);
        for(let vent=0;vent<4;vent++)addBox(group,wx+.98,wy-.53+vent*.075,d/2+.42,.16,.025,.025,trimLight);
      }
      const upperY=h-1.28;
      addBox(group,0,upperY-.62,d/2+.075,w*.86,.12,.28,wallShadow);
      addBox(group,0,upperY+.68,d/2+.075,w*.9,.16,.3,trimLight);
      for(let j=0;j<count+1;j++){
        const ux=-w*.39+j*(w*.78/Math.max(1,count));
        addBox(group,ux,upperY,d/2+.055,1.08,.94,.18,metalDark);
        addBox(group,ux,upperY,d/2+.16,.82,.68,.045,glassBlue);
        addBox(group,ux,upperY-.29,d/2+.195,.58,.025,.02,glowCyan);
        addBox(group,ux-.45,upperY,d/2+.2,.075,.86,.12,trimLight);
        addBox(group,ux+.45,upperY,d/2+.2,.075,.86,.12,trimLight);
        addBox(group,ux,upperY,d/2+.205,.045,.68,.04,metalDark);
        addBox(group,ux,upperY-.48,d/2+.23,1.16,.1,.34,accent);
      }
      for(const side of [-1,1]){
        addBox(group,side*(w*.43),h*.52,d/2+.12,.18,h*.72,.24,trimLight);
        addBox(group,side*(w*.43),h*.52,d/2+.255,.055,h*.58,.045,accent);
      }
      addBox(group,0,3.35,d/2+.28,3.65,.9,.22,metalDark);
      const districtSign=new THREE.Mesh(new THREE.PlaneGeometry(3.42,.7),signMaterial);districtSign.position.set(0,3.35,d/2+.405);group.add(districtSign);
      addBox(group,-2.05,3.35,d/2+.31,.12,.9,.25,accent);
      addBox(group,2.05,3.35,d/2+.31,.12,.9,.25,trimLight);
      addBox(group,0,1.34,d/2+.07,1.8,2.68,.2,metalDark);
      addBox(group,0,1.28,d/2+.19,1.36,2.42,.08,wallShadow);
      addBox(group,.52,1.3,d/2+.25,.055,2.2,.045,glowCyan);
      addBox(group,0,2.78,d/2+.42,2.2,.22,.85,accent);
      for(const side of [-1,1])addBox(group,side*(w/2-.12),h+.4,0,.24,.62,d+.25,wallShadow);
      for(let n=0;n<3;n++){
        const vx=-w*.27+n*w*.27;
        addBox(group,vx,h+.55,-d*.13,1.35,.72,1.12,metalDark);
        addBox(group,vx,h+.94,-d*.13,1.42,.09,1.18,metalEdge);
        for(let fin=0;fin<4;fin++)addBox(group,vx-.42+fin*.28,h+.58,-d*.13-.57,.045,.36,.06,trimLight);
      }
      addBox(group,0,h*.72,d/2+.31,w*.42,.24,.16,accent);
      addBox(group,0,h*.72-.02,d/2+.405,w*.3,.045,.035,glowAmber);
    };
    // Perimeter and four major structures establish readable lanes and cover.
    addBox(scene,0,3,-29,66,6,.8,wallShadow);addBox(scene,-33,3,0,.8,6,58,wallShadow);
    addBox(scene,33,3,0,.8,6,58,wallShadow);addBox(scene,0,3,29,66,6,.8,wallShadow);
    addBuilding(-23,-17,13,8,10,wallWarm,teal,Math.PI/2);
    addBuilding(23,-17,13,8.5,10,wallCool,yellow,-Math.PI/2);
    addBuilding(-23,17,13,7.2,10,wallCool,blue,Math.PI/2);
    addBuilding(23,17,13,7.6,10,wallWarm,red,-Math.PI/2);
    // Street-level architectural kit: layered stucco portals, deep shop doors,
    // striped canvas shades and terracotta roof courses visible down the main lane.
    if(!yard){
      for(const side of [-1,1]){
        for(const z of [-17,17]){
          const facade=new THREE.Group();facade.position.set(side*23,0,z);facade.rotation.y=side<0?Math.PI/2:-Math.PI/2;scene.add(facade);
          // Projecting stone portal around the ground-floor entrance.
          addBox(facade,0,1.9,5.22,3.2,3.8,.34,trimLight);
          addBox(facade,0,1.78,5.43,2.2,3.2,.12,metalDark);
          addBox(facade,-1.34,1.92,5.56,.18,3.55,.18,wallWarm);
          addBox(facade,1.34,1.92,5.56,.18,3.55,.18,wallWarm);
          const archRing=new THREE.Mesh(new THREE.TorusGeometry(1.08,.16,8,24,Math.PI),trimLight);
          archRing.position.set(0,3.36,5.56);archRing.rotation.z=Math.PI;facade.add(archRing);
          // Individual terracotta roof tiles along the parapet edge.
          for(let tile=0;tile<13;tile++){
            const t=addBox(facade,-5.7+tile*.95,8.18,4.2,.82,.16,1.12,red);
            t.rotation.x=-.16;
            addBox(facade,-5.7+tile*.95,8.29,4.12,.78,.045,.94,trimLight);
          }
          // Wall lanterns and drain pipes add scale cues to the alley.
          addBox(facade,-3.45,3.1,5.35,.22,.85,.2,metalDark);
          addBox(facade,-3.45,3.15,5.49,.34,.34,.12,glowAmber);
          addBox(facade,5.95,4.2,4.95,.14,6.8,.14,metalEdge);
          for(let band=0;band<5;band++)addBox(facade,5.95,1.25+band*1.35,5.04,.24,.08,.24,metalDark);
          // Balcony planter boxes with a sculpted green canopy.
          addBox(facade,0,5.85,5.05,4.5,.24,.68,metalDark);
          addBox(facade,0,6.04,5.05,4.35,.16,.58,teal);
          for(let plant=0;plant<7;plant++){
            const shrub=new THREE.Mesh(new THREE.IcosahedronGeometry(.28,1),new THREE.MeshStandardMaterial({color:plant%2?"#4d9872":"#6fb17c",roughness:1}));
            shrub.position.set(-1.8+plant*.6,6.35,5.02);shrub.scale.set(1,.72,.8);facade.add(shrub);
          }
        }
      }
    }
    // Landmark gateway at the far end of the central lane.
    const gate=new THREE.Group();gate.position.set(0,0,-26.8);scene.add(gate);
    addBox(gate,0,3.1,0,15,6.2,1.2,wallShadow);addBox(gate,0,2.55,.68,9.3,5.1,.2,teal);
    addBox(gate,0,2.45,.82,7.8,4.7,.18,wallWarm);addBox(gate,0,5.55,.8,10,.34,1.2,trimLight);
    addBox(gate,-5.1,2.8,.85,.3,5.7,1.15,glowCyan);addBox(gate,5.1,2.8,.85,.3,5.7,1.15,glowAmber);
    // Recessed shopfronts and broad canopies make the flank routes feel authored.
    for(const side of [-1,1]){
      const x=side*15.3,accent=side<0?teal:yellow;
      addBox(scene,x,2.8,-7,7.1,.22,4.2,accent);addBox(scene,x,2.62,-4.95,7.3,.16,.22,trimLight);
      addBox(scene,x,1.35,-4.85,6.4,2.5,.18,wallShadow);
      for(let i=0;i<4;i++){addBox(scene,x-2.25+i*1.5,1.4,-4.72,.92,1.95,.07,glassBlue);addBox(scene,x-2.25+i*1.5,1.4,-4.66,.07,1.8,.05,metalDark);}
      addBox(scene,x,3.25,-4.65,7.8,.16,.55,accent);
    }
    // Sidewalk modules, drainage, curb ramps and tactile street detailing.
    const curbMat=new THREE.MeshStandardMaterial({color:yard?"#9aa9a5":"#ded2bd",roughness:.92,map:plasterMap});
    const asphaltDark=new THREE.MeshStandardMaterial({color:"#343e45",roughness:.98,map:asphaltMap,normalMap:asphaltNormal,normalScale:new THREE.Vector2(.55,.55),bumpMap:asphaltMap,bumpScale:.025});
    const drainMat=new THREE.MeshStandardMaterial({color:"#1e2b33",roughness:.68,metalness:.3});
    for(const side of [-1,1]){
      addBox(scene,side*27.4,.08,0,3.8,.16,54,curbMat);
      addBox(scene,side*25.55,.16,0,.18,.28,54,trimLight);
      for(let z=-24;z<25;z+=4){
        addBox(scene,side*27.2,.17,z,3.5,.045,.09,wallShadow);
        addBox(scene,side*25.6,.24,z, .22,.08,1.15,trimLight);
      }
      for(const z of [-18,-2,14]){
        addBox(scene,side*25.9,.19,z,1.6,.08,2.2,drainMat);
        for(let k=-4;k<=4;k++)addBox(scene,side*25.9+k*.16,.235,z,.035,.025,1.9,metalEdge);
      }
      // Short bollards frame the transitions between lane and sidewalk.
      for(const z of [-22,-10,2,14,24]){
        addCylinder(scene,side*24.9,.52,z,.13,.95,metalDark);
        addCylinder(scene,side*24.9,1.01,z,.14,.12,glowAmber);
      }
    }
    // Painted crosswalks, stop bars and lane-edge strips.
    const roadPaint=new THREE.MeshBasicMaterial({color:yard?"#f2ad65":"#f4e8d1"});
    for(let z=-24;z<=24;z+=2.2){
      const stripe=new THREE.Mesh(new THREE.PlaneGeometry(1.05,.72),roadPaint);
      stripe.rotation.x=-Math.PI/2;stripe.position.set(0,.018,z);scene.add(stripe);
    }
    for(const side of [-1,1]){
      const line=new THREE.Mesh(new THREE.PlaneGeometry(.12,50),new THREE.MeshBasicMaterial({color:yard?"#e68d55":"#d16a62"}));
      line.rotation.x=-Math.PI/2;line.position.set(side*5.2,.019,0);scene.add(line);
    }
    // Faceted utility kiosks add a distinct landmark at each flank.
    for(const [x,z,accent] of [[-19,10,teal],[19,10,yellow]] as [number,number,THREE.Material][]){
      const kiosk=new THREE.Group();kiosk.position.set(x,0,z);scene.add(kiosk);
      addBox(kiosk,0,1.45,0,2.5,2.9,2.1,metalDark);
      addBox(kiosk,0,2.98,0,2.72,.16,2.32,accent);
      addBox(kiosk,0,1.7,-1.08,1.72,1.55,.08,glassBlue);
      addBox(kiosk,0,.52,-1.16,1.8,.14,.12,metalEdge);
      addBox(kiosk,0,2.62,-1.16,1.95,.12,.12,glowCyan);
      for(let side of [-1,1])addBox(kiosk,side*1.12,1.55,-.82,.12,2.35,.35,trimLight);
    }
    // Environmental storytelling pass: street furniture, service hardware and planted edges.
    const planterMat=new THREE.MeshStandardMaterial({color:yard?"#344b49":"#59685e",roughness:.9});
    const foliageMats=["#547e68","#6d936f","#8aa477"].map(color=>new THREE.MeshStandardMaterial({color,roughness:.96}));
    const lampGlow=new THREE.MeshStandardMaterial({color:"#fff0c8",emissive:"#ffca72",emissiveIntensity:1.6});
    const makePlanter=(x:number,z:number,scale=1)=>{
      const planter=new THREE.Group();planter.position.set(x,0,z);scene.add(planter);
      addBox(planter,0,.32,0,1.9*scale,.64,1.1*scale,planterMat);
      addBox(planter,0,.66,0,2.02*scale,.09,1.2*scale,trimLight);
      for(let n=0;n<5;n++){
        const bush=new THREE.Mesh(new THREE.IcosahedronGeometry(.34*scale,1),foliageMats[n%3]);
        bush.position.set((-0.65+n*.32)*scale,.98*scale,((n%2)-.5)*.25*scale);
        bush.scale.set(1,1.15,.92);bush.castShadow=true;planter.add(bush);
      }
    };
    const makeLamp=(x:number,z:number,flip=1)=>{
      const lamp=new THREE.Group();lamp.position.set(x,0,z);scene.add(lamp);
      addCylinder(lamp,0,2.35,0,.075,4.7,metalDark);
      addCylinder(lamp,0,4.62,0,.13,.16,metalEdge);
      const arm=new THREE.Mesh(new THREE.CylinderGeometry(.045,.055,1.15,8),metalEdge);
      arm.rotation.z=Math.PI/2*flip;arm.position.set(flip*.48,4.48,0);lamp.add(arm);
      addBox(lamp,flip*.94,4.43,0,.42,.12,.3,metalDark);
      const glow=new THREE.Mesh(new THREE.BoxGeometry(.32,.045,.2),lampGlow);glow.position.set(flip*.94,4.35,0);lamp.add(glow);
      const light=new THREE.PointLight("#ffdda6",.65,8,2);light.position.set(flip*.94,4.2,0);lamp.add(light);
    };
    for(const side of [-1,1]){
      for(const z of [-20,-8,8,20])makePlanter(side*23.4,z,(z%2===0)?1:.82);
      for(const z of [-15,0,15])makeLamp(side*24.1,z,side);
      // Service pipes, meter boxes and cable junctions dress the side elevations.
      for(const z of [-21,-7,7,21]){
        addBox(scene,side*31.95,1.15,z,.14,2.3,.16,metalEdge);
        addBox(scene,side*31.78,1.42,z,.22,.52,.62,metalDark);
        addBox(scene,side*31.64,1.42,z,.045,.28,.34,glowCyan);
      }
    }
    // Benches and low cover are kept on the sidewalk margins, clear of the main lanes.
    for(const [x,z,rot] of [[-22,-11,0],[22,11,Math.PI],[ -22,11,0],[22,-11,Math.PI]] as [number,number,number][]){
      const bench=new THREE.Group();bench.position.set(x,.22,z);bench.rotation.y=rot;scene.add(bench);
      addBox(bench,0,.48,0,2.15,.13,.58,wallWarm);
      addBox(bench,0,.83,.24,2.15,.72,.12,wallWarm);
      for(const leg of [-.78,.78]){addBox(bench,leg,.2,0,.12,.48,.12,metalDark);addBox(bench,leg,.64,.2,.12,.1,.5,metalDark);}
      for(let slat=0;slat<4;slat++)addBox(bench,-.82+slat*.55,.57,-.305,.48,.035,.025,trimLight);
    }
    // Overhead utility lines and suspended district banners create a layered skyline.
    for(const z of [-17,-3,11]){
      const cable=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,46,6),metalDark);
      cable.rotation.z=Math.PI/2;cable.position.set(0,7.3,z);scene.add(cable);
      for(const side of [-1,1]){
        addBox(scene,side*8.5,6.45,z,.12,1.15,.12,metalEdge);
        const banner=new THREE.Mesh(new THREE.PlaneGeometry(1.05,1.35),new THREE.MeshStandardMaterial({color:side<0?"#3b7779":"#9b5555",roughness:.88,side:THREE.DoubleSide}));
        banner.position.set(side*8.5,5.75,z+.08);banner.rotation.y=side<0?.08:-.08;scene.add(banner);
        addBox(scene,side*8.5,6.46,z+.1,1.12,.08,.08,trimLight);
        const bannerMark=new THREE.Mesh(new THREE.PlaneGeometry(.58,.78),new THREE.MeshBasicMaterial({color:side<0?"#a8fff0":"#ffe0a2",transparent:true,opacity:.9,side:THREE.DoubleSide}));
        bannerMark.position.set(side*8.5,5.78,z+.105);bannerMark.rotation.y=side<0?.08:-.08;scene.add(bannerMark);
      }
    }
    // Rooftop ventilation clusters and facade-mounted signage add mid-distance detail.
    for(const [x,z] of [[-23,-17],[23,-17],[-23,17],[23,17]] as [number,number][]){
      const rooftop=new THREE.Group();rooftop.position.set(x,7.9,z);scene.add(rooftop);
      for(let n=0;n<3;n++){
        addBox(rooftop,-2+n*2, .35,0,1.35,.7,1.15,metalDark);
        addBox(rooftop,-2+n*2,.73,0,1.12,.08,.92,metalEdge);
        for(let vent=0;vent<4;vent++)addBox(rooftop,-2+n*2,.4,-.44+vent*.28,1.05,.035,.035,trimLight);
      }
      addBox(rooftop,0,1.1,-.62,5.8,.22,.18,(yard?teal:yellow));
      addBox(rooftop,0,1.48,-.62,5.4,.42,.08,wallShadow);
    }
    // A few industrial crates with corner castings and diagonal hazard braces.
    for(const [x,z] of [[-17,-14],[17,14],[-17,14],[17,-14]] as [number,number][]){
      const crate=new THREE.Group();crate.position.set(x,0,z);scene.add(crate);
      addBox(crate,0,.72,0,1.7,1.44,1.35,wallShadow);
      for(const sx of [-1,1])for(const sz of [-1,1])addBox(crate,sx*.78,.72,sz*.62,.12,1.48,.12,metalEdge);
      for(let level=0;level<4;level++)addBox(crate,0,.22+level*.33,-.69,1.48,.045,.045,trimLight);
      addBox(crate,0,1.48,0,1.82,.12,1.46,(yard?teal:yellow));
    }
    // Original landmark pass: industrial reactor yard or warm Mediterranean quarter.
    if(yard){
      const reactor=new THREE.Group();reactor.position.set(-8,0,-18);scene.add(reactor);
      addBox(reactor,0,8.2,0,8.8,1.1,7.2,metalDark);
      addBox(reactor,0,8.82,0,7.9,.18,6.4,trimLight);
      for(const sx of [-1,1])for(const sz of [-1,1]){
        addBox(reactor,sx*3.65,4.35,sz*2.85,.48,7.8,.48,metalEdge);
        addBox(reactor,sx*3.65,4.35,sz*2.85,.16,7.2,.16,glowAmber);
      }
      addBox(reactor,0,6.5,0,9.1,.42,7.5,wallShadow);
      addBox(reactor,0,4.05,0,5.9,5.2,4.8,wallCool);
      addBox(reactor,0,4.12,2.48,4.9,4.2,.16,metalDark);
      for(let n=0;n<5;n++){
        addBox(reactor,-1.9+n*.95,4.15,2.59,.48,3.55,.09,glassBlue);
        addBox(reactor,-1.9+n*.95,4.15,2.66,.08,3.8,.08,glowCyan);
      }
      addBox(reactor,0,7.05,2.72,4.8,.5,.28,red);
      addBox(reactor,0,7.08,2.9,3.7,.12,.08,trimLight);
      for(let n=0;n<3;n++){
        addCylinder(reactor,-2.8+n*2.8,10.05,-1.6,.48,1.6,metalDark);
        addCylinder(reactor,-2.8+n*2.8,10.88,-1.6,.56,.16,metalEdge);
      }
      for(const z of [-3.6,3.6]){
        addBox(reactor,0,6.7,z,10.2,.22,.22,metalEdge);
        for(let n=0;n<5;n++){
          const brace=addBox(reactor,-4+n*2,5.65,z,.12,2.1,.12,red);
          brace.rotation.z=n%2===0?-.72:.72;
        }
      }
      const railcar=new THREE.Group();railcar.position.set(-15,0,3);railcar.rotation.y=Math.PI/2;scene.add(railcar);
      addBox(railcar,0,2.05,0,7.4,3.7,13.8,wallShadow);
      addBox(railcar,0,3.96,0,7.65,.24,14.05,metalEdge);
      addBox(railcar,0,1.15,6.98,7.15,.2,.16,trimLight);
      for(const side of [-1,1]){
        addBox(railcar,side*3.76,2.15,0,.18,3.2,13.2,metalEdge);
        for(let z=-5;z<=5;z+=2.5)addBox(railcar,side*3.88,2.2,z,.08,2.7,.16,red);
        for(const z of [-4.7,4.7]){
          const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.92,.92,.55,16),metalDark);
          wheel.rotation.z=Math.PI/2;wheel.position.set(side*3.6,.94,z);railcar.add(wheel);
          const hub=new THREE.Mesh(new THREE.CylinderGeometry(.32,.32,.58,12),metalEdge);
          hub.rotation.z=Math.PI/2;hub.position.set(side*3.6,.94,z);railcar.add(hub);
        }
      }
      for(const z of [-5.4,5.4]){
        addBox(railcar,0,4.55,z,6.8,.22,.2,red);
        addBox(railcar,0,4.22,z,6.2,.12,.14,trimLight);
      }
      for(const [x,z] of [[12,-7],[12,-3],[12,1],[17,-7],[17,-3]] as [number,number][]){
        const cargo=new THREE.Group();cargo.position.set(x,0,z);scene.add(cargo);
        addBox(cargo,0,1.2,0,3.7,2.4,3.4,wallWarm);
        for(const side of [-1,1]){
          addBox(cargo,side*1.78,1.2,0,.13,2.25,3.25,metalEdge);
          addBox(cargo,side*1.79,1.2,0,.045,2.1,2.9,red);
        }
        for(let k=0;k<5;k++)addBox(cargo,-1.35+k*.68,1.2,-1.73,.045,2.15,.06,trimLight);
        addBox(cargo,0,2.46,0,3.8,.12,3.5,metalDark);
      }
      for(const px of [-21,21]){
        addBox(scene,px,3.7,-10,.32,7.4,.32,metalDark);
        addBox(scene,px,7.4,-10,1.15,.22,1.15,red);
        addBox(scene,px,7.55,-10,.42,.12,.42,glowAmber);
      }
    }else{
      // Warm plaster alleys, tiled awnings, iron balconies and ceramic street details.
      for(const side of [-1,1]){
        const facadeX=side*18.1;
        for(const z of [-18,-6,6,18]){
          addBox(scene,facadeX,3.9,z,7.8,.28,3.1,red);
          addBox(scene,facadeX,3.72,z+side*1.15,7.4,.14,2.5,wallWarm);
          for(let stripe=0;stripe<8;stripe++)addBox(scene,facadeX-3.15+stripe*.9,3.78,z+side*1.18,.045,.08,2.35,stripe%2===0?yellow:trimLight);
          addBox(scene,facadeX,4.7,z-side*1.25,8.2,.16,.18,metalDark);
          for(let post=-3;post<=3;post+=2)addBox(scene,facadeX+post,4.22,z-side*1.65,.09,.92,.09,metalDark);
          addBox(scene,facadeX,4.66,z-side*1.65,7.2,.1,.1,metalEdge);
          for(const shutter of [-1,1]){
            addBox(scene,facadeX+shutter*2.55,2.35,z+side*.13,.5,1.8,.12,teal);
            for(let slat=0;slat<5;slat++)addBox(scene,facadeX+shutter*2.55,1.75+slat*.25,z+side*.22,.43,.045,.04,trimLight);
          }
        }
        for(const z of [-21,-10,1,12,23]){
          const pot=new THREE.Group();pot.position.set(side*22.2,0,z);scene.add(pot);
          addCylinder(pot,0,.35,0,.38,.7,red);
          const plant=new THREE.Mesh(new THREE.IcosahedronGeometry(.55,1),foliageMats[1]);
          plant.position.y=.95;plant.scale.set(.8,1.3,.8);pot.add(plant);
        }
      }
      // Arched arcade portals with warm recessed interiors.
      for(const z of [-14,14])for(const side of [-1,1]){
        const arch=new THREE.Group();arch.position.set(side*24.8,0,z);scene.add(arch);
        addBox(arch,0,2.05,0,3.8,4.1,.55,wallWarm);
        addBox(arch,0,1.75,.34,2.15,3.5,.12,metalDark);
        const curve=new THREE.Mesh(new THREE.TorusGeometry(1.08,.22,8,20,Math.PI),new THREE.MeshStandardMaterial({color:"#d6b58c",roughness:.88}));
        curve.position.set(0,3.48,.36);curve.rotation.z=Math.PI;arch.add(curve);
        addBox(arch,-1.42,2.05,.4,.32,4.1,.55,trimLight);
        addBox(arch,1.42,2.05,.4,.32,4.1,.55,trimLight);
      }
    }
    // Painted lane graphics and objective pads.
    const paint=(x:number,z:number,w:number,d:number,color:string,opacity=1)=>{
      const material=new THREE.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:false});
      const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,d),material);mesh.rotation.x=-Math.PI/2;mesh.position.set(x,.012,z);scene.add(mesh);
    };
    paint(0,0,7,48,yard?"#596c70":"#c4b8a5",.24);
    for(let i=-3;i<=3;i++)paint(i*1.05,21,.58,4.4,"#f4e8d1");
    for(let z=-20;z<=20;z+=8)paint(0,z,.12,3.4,yard?"#f4a45f":"#d76c65",.85);
    for(const [x,z,color] of [[-19,-4,"#efb85f"],[19,-4,"#45cfc3"]] as [number,number,string][]){
      const site=new THREE.Mesh(new THREE.CylinderGeometry(3.1,3.1,.06,6),new THREE.MeshStandardMaterial({color,roughness:.85,transparent:true,opacity:.32}));
      site.position.set(x,.02,z);scene.add(site);
      const ring=new THREE.Mesh(new THREE.RingGeometry(3.12,3.28,6),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));
      ring.rotation.x=-Math.PI/2;ring.position.set(x,.06,z);scene.add(ring);
      for(let k=0;k<6;k++){const a=k*Math.PI/3;addBox(scene,x+Math.cos(a)*3.55,.09,z+Math.sin(a)*3.55,.42,.12,.42,trimLight);}
      addBox(scene,x,.14,z,2.4,.16,2.4,metalDark);addBox(scene,x,.25,z,1.7,.08,1.7,color==="#efb85f"?glowAmber:glowCyan);
      const siteLetter=x<0?"A":"B";
      const floorCanvas=document.createElement("canvas");floorCanvas.width=256;floorCanvas.height=256;
      const floorCtx=floorCanvas.getContext("2d")!;floorCtx.clearRect(0,0,256,256);
      floorCtx.strokeStyle=color;floorCtx.lineWidth=10;floorCtx.strokeRect(16,16,224,224);
      floorCtx.fillStyle=color;floorCtx.font="900 174px Arial";floorCtx.textAlign="center";floorCtx.textBaseline="middle";floorCtx.fillText(siteLetter,128,126);
      const floorMark=new THREE.Mesh(new THREE.PlaneGeometry(1.9,1.9),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(floorCanvas),transparent:true,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}));
      floorMark.rotation.x=-Math.PI/2;floorMark.position.set(x,.31,z);scene.add(floorMark);
      const pylon=new THREE.Group();pylon.position.set(x,0,z+3.45);scene.add(pylon);
      addBox(pylon,0,.92,0,.16,1.84,.18,metalDark);
      addBox(pylon,0,1.92,0,1.12,1.72,.22,metalDark);
      addBox(pylon,0,2.82,0,1.2,.1,.3,color==="#efb85f"?glowAmber:glowCyan);
      addBox(pylon,-.59,1.92,0,.08,1.84,.28,trimLight);addBox(pylon,.59,1.92,0,.08,1.84,.28,trimLight);
      const signCanvas=document.createElement("canvas");signCanvas.width=128;signCanvas.height=192;
      const signCtx=signCanvas.getContext("2d")!;signCtx.fillStyle="#101d2a";signCtx.fillRect(0,0,128,192);
      signCtx.strokeStyle=color;signCtx.lineWidth=7;signCtx.strokeRect(5,5,118,182);
      signCtx.fillStyle=color;signCtx.font="900 105px Arial";signCtx.textAlign="center";signCtx.fillText(siteLetter,64,117);
      signCtx.fillStyle="#eaf4f5";signCtx.font="700 15px Arial";signCtx.fillText("SITE",64,158);
      const signFace=new THREE.Mesh(new THREE.PlaneGeometry(.96,1.52),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(signCanvas),toneMapped:false}));
      signFace.position.set(0,1.94,.125);pylon.add(signFace);
      const siteLight=new THREE.PointLight(color==="#efb85f"?"#ffc66f":"#50e0d1",.75,7,2);siteLight.position.set(0,2.4,1);pylon.add(siteLight);
    }
    // Sloped, beveled barricades replace the old plain rectangular cover blocks.
    const makeBarricade=(x:number,z:number,accent:THREE.Material,rotation=0)=>{
      const group=new THREE.Group();group.position.set(x,0,z);group.rotation.y=rotation;scene.add(group);
      const shape=new THREE.Shape();shape.moveTo(-2,0);shape.lineTo(2,0);shape.lineTo(1.7,1.65);shape.lineTo(-1.7,1.65);shape.closePath();
      const geo=new THREE.ExtrudeGeometry(shape,{depth:.8,bevelEnabled:true,bevelSegments:2,bevelSize:.08,bevelThickness:.08});geo.translate(0,0,-.4);
      const shell=new THREE.Mesh(geo,wallShadow);shell.castShadow=true;shell.receiveShadow=true;group.add(shell);
      addBox(group,0,1.12,.43,2.85,.16,.1,accent);
      for(let i=-2;i<=2;i++)addBox(group,i*.62,.72,.44,.12,.48,.12,metalEdge);
      addBox(group,0,.12,0,4.3,.24,1.1,metalDark);
    };
    makeBarricade(-8,7,red,.12);makeBarricade(8,8,teal,-.12);
    makeBarricade(-25,7,yellow,Math.PI/2);makeBarricade(25,7,blue,Math.PI/2);
    for(const [x,z,accent] of [[-12,-1,teal],[12,-2,yellow],[-12,16,blue],[12,16,red]] as [number,number,THREE.Material][]){
      addBox(scene,x,.92,z,2.4,1.84,2.5,metalDark);addBox(scene,x,1.9,z,2.52,.14,2.62,accent);
      addBox(scene,x,1.1,z-1.28,1.55,.82,.08,wallCool);
      for(let k=-1;k<=1;k++)addBox(scene,x+k*.62,1.1,z-1.34,.08,.68,.04,metalDark);
      for(let k=-1;k<=1;k++)addBox(scene,x+k*.68,.95,z+1.28,.045,1.25,.04,accent);
    }
    // Street lamps, cable runs and a distant skyline create depth without cluttering sightlines.
    for(const [x,z] of [[-29,-9],[29,-9],[-29,11],[29,11],[-8,-24],[8,-24]] as [number,number][]){
      addCylinder(scene,x,2.45,z,.075,4.9,metalDark);addBox(scene,x,4.92,z,.62,.12,.5,metalEdge);addBox(scene,x,4.82,z,.42,.08,.32,glowAmber);
      const lamp=new THREE.PointLight(yard?"#7ed9e8":"#ffd49a",.8,8);lamp.position.set(x,4.5,z);scene.add(lamp);
    }
    for(const z of [-20,20]){
      const cable=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,54,6),metalDark);cable.rotation.z=Math.PI/2;cable.position.set(0,5.35,z);scene.add(cable);
      for(const x of [-25,-12,0,12,25])addCylinder(scene,x,5.32,z,.05,.22,metalEdge);
    }
    const skylineGlass=new THREE.MeshStandardMaterial({color:yard?"#77b9c3":"#d4e5df",emissive:yard?"#174a55":"#496b69",emissiveIntensity:.22,roughness:.28,metalness:.18});
    const skylineAccent=new THREE.MeshStandardMaterial({color:yard?"#4a8f91":"#d18b65",roughness:.72});
    for(const [idx,x,z,w,h,d] of [[0,-48,-48,13,17,8],[1,-26,-54,10,13,7],[2,-5,-58,15,21,9],[3,18,-55,12,16,8],[4,43,-49,14,19,9],[5,-48,8,10,14,12],[6,48,7,12,17,12]] as [number,number,number,number,number,number][]){
      const tower=new THREE.Group();tower.position.set(x,0,z);scene.add(tower);
      const baseMat=new THREE.MeshStandardMaterial({color:yard?(idx%2?"#42616a":"#34515e"):(idx%2?"#9aabb0":"#8299a3"),roughness:.9});
      const shape=new THREE.Shape(),cut=.42;
      shape.moveTo(-w/2+cut,0);shape.lineTo(w/2-cut,0);shape.lineTo(w/2,h*.78);shape.lineTo(w*.28,h*.78);shape.lineTo(w*.28,h);shape.lineTo(-w*.24,h);shape.lineTo(-w*.24,h*.88);shape.lineTo(-w/2,h*.88);shape.closePath();
      const shellGeo=new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.12,bevelThickness:.1});shellGeo.translate(0,0,-d/2);
      const shell=new THREE.Mesh(shellGeo,baseMat);shell.position.y=-1;shell.castShadow=false;shell.receiveShadow=true;tower.add(shell);
      const faceZ=d/2+.08;
      addBox(tower,0,h*.43,faceZ,w*.84,h*.72,.1,wallShadow);
      addBox(tower,-w*.39,h*.48,faceZ+.09,.12,h*.8,.16,skylineAccent);
      addBox(tower,w*.39,h*.48,faceZ+.09,.12,h*.8,.16,skylineAccent);
      const cols=Math.max(2,Math.floor(w/2.5)),rows=Math.floor(h/2.5);
      for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
        const px=-w*.32+col*(w*.64/Math.max(1,cols-1)),py=1.15+row*2.15;
        addBox(tower,px,py,faceZ+.17,.86,1.12,.08,metalDark);
        addBox(tower,px,py,faceZ+.225,.68,.88,.035,skylineGlass);
        addBox(tower,px,py-.49,faceZ+.25,.82,.07,.11,skylineAccent);
      }
      for(let level=0;level<Math.floor(h/4);level++)addBox(tower,0,1.1+level*4,faceZ+.28,w*.9,.075,.12,trimLight);
      addBox(tower,0,h+.08,0,w*.7,.22,d+.5,wallShadow);
      addBox(tower,w*.12,h+.32,-d*.12,w*.42,.22,d*.48,skylineAccent);
      addBox(tower,-w*.29,h+.58,-d*.12,.16,1.05,.16,metalEdge);
      addCylinder(tower,-w*.29,h+1.12,-d*.12,.045,.18,glowCyan);
      for(let vent=0;vent<3;vent++){
        addBox(tower,-w*.12+vent*.8,h+.34,d*.12,.52,.52,.58,metalDark);
        addBox(tower,-w*.12+vent*.8,h+.62,d*.12,.55,.06,.6,metalEdge);
      }
      addBox(tower,w*.27,h*.52,faceZ+.34,.16,Math.min(4,h*.36),.12,idx%2?glowAmber:glowCyan);
    }
    for(const side of [-1,1]){
      addBox(scene,side*30.6,.12,0,1.2,.24,53,wallWarm);
      for(let z=-23;z<=23;z+=5)addBox(scene,side*29.8,.22,z,.18,.12,1.15,yard?teal:yellow);
    }
    // Planters provide controlled natural color contrast against the hard-surface arena.
    for(const [x,z] of [[-29,2],[29,2],[-7,24],[7,24]] as [number,number][]){
      addBox(scene,x,.35,z,2.8,.7,1.5,metalDark);addBox(scene,x,.73,z,2.62,.12,1.32,wallWarm);
      for(let i=0;i<3;i++){
        addCylinder(scene,x-.7+i*.7,1.18,z,.09,.9,wallWarm);
        const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(.52,1),new THREE.MeshStandardMaterial({color:i%2?"#628b72":"#779b75",roughness:.94}));
        crown.position.set(x-.7+i*.7,1.82,z);crown.scale.set(1,1.2,1);crown.castShadow=true;scene.add(crown);
      }
    }

    // NEON YARD has its own industrial combat language: cargo stacks, gantries and low steel cover.
    if(yard){
      const container=(x:number,z:number,w:number,d:number,h:number,accent:THREE.Material)=>{
        addBox(scene,x,h/2,z,w,h,d,wallShadow);
        addBox(scene,x,h*.53,z+d/2+.055,w*.92,h*.78,.09,metalDark);
        for(let rib=-2;rib<=2;rib++)addBox(scene,x+rib*w*.16,h*.52,z+d/2+.115,.075,h*.72,.055,metalEdge);
        addBox(scene,x,h*.91,z,w+.12,.14,d+.12,accent);
        addBox(scene,x-w*.42,h*.58,z-d/2-.06,.16,h*.62,.12,glowCyan);
        addBox(scene,x+w*.42,h*.58,z-d/2-.06,.16,h*.62,.12,glowAmber);
        for(const side of [-1,1])for(let y=0;y<2;y++)addBox(scene,x+side*(w/2-.12),.34+y*.42,z+d/2+.16,.13,.08,.08,metalEdge);
      };
      container(-9,-1,5.2,2.4,3.2,teal);
      container(9,1,5.2,2.4,3.2,yellow);
      container(-17,9,4.2,2.2,2.65,red);
      container(17,-9,4.2,2.2,2.65,blue);
      // Overhead loading gantry frames the central lane without closing the sightline.
      for(const x of [-13,13]){
        addBox(scene,x,5.1,0,.32,10.2,.32,metalDark);
        addBox(scene,x,5.1,0,.12,9.7,.12,metalEdge);
        addBox(scene,x*.0,9.8,0,26,.34,.48,metalDark);
        addBox(scene,x*.0,10.02,0,26,.08,.52,teal);
      }
      for(const z of [-14,14]){
        addBox(scene,0,.58,z,7.2,1.16,.62,metalDark);
        for(let rib=-3;rib<=3;rib++)addBox(scene,rib,.62,z+.34,.09,.92,.08,metalEdge);
        addBox(scene,0,1.22,z,7.35,.12,.76,yellow);
      }
      // Painted lane arrows and industrial hazard markings.
      for(const x of [-5,5]){
        const stripe=addBox(scene,x,.012,-17,1.1,.018,5,yellow);stripe.rotation.y=.0;
        for(let n=0;n<4;n++)addBox(scene,x+(n-1.5)*.24,.023,17,.11,.02,3.2,teal);
      }
    }
    // Tactical collision layout: hard cover and architecture now shape the playable lanes.
    const worldColliders:Array<{x:number;z:number;hx:number;hz:number}>=[
      ...[[-23,-17], [23,-17],[-23,17],[23,17]].map(([x,z])=>({x,z,hx:5.35,hz:6.7})),
      ...[[-17,-14],[17,14],[-17,14],[17,-14]].map(([x,z])=>({x,z,hx:1.02,hz:.84})),
      ...[[-19,10],[19,10]].map(([x,z])=>({x,z,hx:1.42,hz:1.22})),
      ...[[-12,-1],[12,-2],[-12,16],[12,16]].map(([x,z])=>({x,z,hx:1.36,hz:1.38})),
      {x:-8,z:7,hx:2.08,hz:.62},{x:8,z:8,hx:2.08,hz:.62},
      {x:-25,z:7,hx:.62,hz:2.18},{x:25,z:7,hx:.62,hz:2.18},
      {x:-15.3,z:-5,hx:3.58,hz:.42},{x:15.3,z:-5,hx:3.58,hz:.42},
      {x:-19,z:-4,hx:1.55,hz:1.5},{x:19,z:-4,hx:1.55,hz:1.5}
    ];

    if(yard)worldColliders.push(
      {x:-9,z:-1,hx:2.72,hz:1.32},{x:9,z:1,hx:2.72,hz:1.32},
      {x:-17,z:9,hx:2.2,hz:1.22},{x:17,z:-9,hx:2.2,hz:1.22},
      {x:0,z:-14,hx:3.72,hz:.42},{x:0,z:14,hx:3.72,hz:.42}
    );
    const playerRadius=.42;
    const collidesAt=(x:number,z:number)=>{
      if(x < -29+playerRadius || x > 29-playerRadius || z < -25+playerRadius || z > 25-playerRadius)return true;
      return worldColliders.some(o=>Math.abs(x-o.x)<o.hx+playerRadius&&Math.abs(z-o.z)<o.hz+playerRadius);
    };
    const movePlayer=(dx:number,dz:number)=>{
      const nextX=camera.position.x+dx,nextZ=camera.position.z+dz;
      if(!collidesAt(nextX,camera.position.z))camera.position.x=nextX;
      if(!collidesAt(camera.position.x,nextZ))camera.position.z=nextZ;
    };
    const accentMaterial=(isYard:boolean)=>isYard?teal:yellow;

    const remoteAvatars = new Map<string,THREE.Group>();
    // Two licensed, production-ready GLB soldier meshes provide real humanoid topology.
    // The pinned source revision makes the CDN dependency reproducible; the authored Phantom
    // GLTF remains a local fallback if the remote asset cannot be reached.
    const operatorAssets:{ALLY:THREE.Group|null;ENEMY:THREE.Group|null}={ALLY:null,ENEMY:null};
    const operatorAssetUrls={
      ALLY:"https://cdn.jsdelivr.net/gh/Touhid-HZ/shooter-asset-library@1009454e3be1490de7e25a14191a3f3248b06a6d/assets/characters/q-toonshooter-character-soldier.glb",
      ENEMY:"https://cdn.jsdelivr.net/gh/Touhid-HZ/shooter-asset-library@1009454e3be1490de7e25a14191a3f3248b06a6d/assets/characters/q-toonshooter-character-enemy.glb"
    };
    // Contour façon hero shooter : rouge pour les ennemis, turquoise pour les alliés.
    const addTeamOutline=(root:THREE.Object3D,player:any)=>{
      const enemy=player.team!==selfTeamRef.current;
      const outlineMat=new THREE.MeshBasicMaterial({color:enemy?"#ff2d3f":"#35e0cf",side:THREE.BackSide,toneMapped:false,fog:false});
      outlineMat.onBeforeCompile=(shader)=>{shader.vertexShader=shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n transformed += normalize(normal) * 0.022;");};
      outlineMat.customProgramCacheKey=()=>"phantom-outline-v1";
      const meshes:THREE.Mesh[]=[];
      root.traverse(o=>{if(o instanceof THREE.Mesh&&o.name!=="phantom-outline")meshes.push(o);});
      for(const mesh of meshes){
        const hull=new THREE.Mesh(mesh.geometry,outlineMat);
        hull.name="phantom-outline";hull.raycast=()=>{};mesh.add(hull);
      }
    };
    const applyOperatorAsset=(avatar:THREE.Group,player:any)=>{
      const assetTeam=player.team==="ALPHA"?"ALLY":"ENEMY";
      const sourceAsset=operatorAssets[assetTeam];
      if(!sourceAsset||avatar.userData.operatorAssetSource===sourceAsset)return;
      const previousModel=avatar.userData.operatorModel as THREE.Group|undefined;
      if(previousModel)avatar.remove(previousModel);
      const model=sourceAsset.clone(true);
      model.rotation.y=Math.PI;
      const sourceBounds=new THREE.Box3().setFromObject(model);
      const sourceSize=sourceBounds.getSize(new THREE.Vector3());
      const sourceCenter=sourceBounds.getCenter(new THREE.Vector3());
      const fitScale=sourceSize.y>0?2.55/sourceSize.y:1;
      model.scale.setScalar(fitScale);
      model.position.set(-sourceCenter.x*fitScale,-sourceBounds.min.y*fitScale,-sourceCenter.z*fitScale);
      const alpha=player.team==="ALPHA";
      const palette:Record<string,string>={NYX:"#a58bff",PULSE:"#f4c85d",KAIRO:"#53c9f0",VANTA:"#e0e6f0",RIFT:"#ff8b62",ORACLE:"#77e0a4",SOLSTICE:"#ffbd69",VOLT:"#f4e05e",MIRAGE:"#e6a8ff",EMBER:"#ff765e",QUAKE:"#d6a078",GLINT:"#8ee7dc",FABLE:"#e9a1c8",NOVA:"#b8a5ff",CINDER:"#e58b65",MONSOON:"#72bde8",UMBRA:"#a0a5d6",TIDAL:"#66d1cb",PRISM:"#f1a8e8",SPECTRA:"#9ac8ff",VECTOR:"#8dd6a7",ECHO:"#d7c6ff",FLARE:"#ffc27d",TRACE:"#82d8d0",AEGIS:"#a6c4d7",LOCKE:"#c4d1a0",MENDER:"#91d7ad",WARDEN:"#b4c1cc",CIPHER:"#d1b68c",BULWARK:"#9ba9b5"};
      const teamColor=new THREE.Color(alpha?"#31cdbb":"#ff5968");
      const roleColor=new THREE.Color(palette[String(player.agent||"NYX").toUpperCase()]||"#a58bff");
      model.traverse((object:any)=>{
        if(object.isMesh){
          object.castShadow=true;object.receiveShadow=true;
          // Clone per-avatar materials so team and agent colors never bleed between players.
          if(Array.isArray(object.material))object.material=object.material.map((m:THREE.Material)=>m.clone());
          else object.material=object.material.clone();
          const material=object.material as THREE.Material & {name:string;color?:THREE.Color;emissive?:THREE.Color;emissiveIntensity?:number};
          if(material.name==="Team_Accent"&&material.color&&material.emissive){material.color.copy(teamColor);material.emissive.copy(teamColor);material.emissiveIntensity=.32;}
          if(material.name==="Role_Accent"&&material.color&&material.emissive){material.color.copy(roleColor);material.emissive.copy(roleColor);material.emissiveIntensity=.18;}
        }
      });
      // Agent-specific silhouette modules preserve role readability on the shared armored base.
      const agentName=String(player.agent||"NYX").toUpperCase();
      const roleMaterial=new THREE.MeshStandardMaterial({color:roleColor,emissive:roleColor,emissiveIntensity:.22,metalness:.28,roughness:.42});
      const darkRole=new THREE.MeshStandardMaterial({color:"#182632",metalness:.18,roughness:.82});
      const rolePart=(geometry:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number,rx=0,ry=0,rz=0)=>{
        const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,rz);mesh.castShadow=true;mesh.receiveShadow=true;model.add(mesh);
      };
      if(agentName==="NYX"){
        rolePart(new THREE.ConeGeometry(.105,.38,5),roleMaterial,-.42,1.91,.02,0,0,.2);
        rolePart(new THREE.ConeGeometry(.105,.38,5),roleMaterial,.42,1.91,.02,0,0,-.2);
        rolePart(new THREE.BoxGeometry(.48,.09,.16),darkRole,0,1.76,.22);
      }else if(agentName==="PULSE"){
        rolePart(new THREE.TorusGeometry(.19,.035,7,18),roleMaterial,-.48,1.58,-.02,0,Math.PI/2,0);
        rolePart(new THREE.SphereGeometry(.09,10,8),roleMaterial,-.48,1.58,-.02);
        rolePart(new THREE.BoxGeometry(.22,.1,.18),darkRole,.32,1.66,.08);
      }else if(agentName==="KAIRO"){
        rolePart(new THREE.ConeGeometry(.13,.5,4),roleMaterial,0,2.42,.12,.18,0,0);
        rolePart(new THREE.BoxGeometry(.52,.08,.18),roleMaterial,0,2.25,.18);
        rolePart(new THREE.BoxGeometry(.12,.32,.16),darkRole,.46,1.45,.02,0,0,-.3);
      }else if(agentName==="VANTA"){
        const hood=new THREE.Mesh(new THREE.SphereGeometry(.54,16,12,0,Math.PI*2,0,Math.PI*.34),darkRole);hood.position.set(0,2.08,.045);hood.scale.set(1.12,1.02,1.08);hood.castShadow=true;model.add(hood);
        rolePart(new THREE.BoxGeometry(.46,.1,.11),roleMaterial,0,1.77,.25);
      }else if(agentName==="RIFT"){
        rolePart(new THREE.ConeGeometry(.12,.42,4),roleMaterial,-.39,2.28,.04,0,0,.5);
        rolePart(new THREE.ConeGeometry(.12,.42,4),roleMaterial,.39,2.28,.04,0,0,-.5);
        rolePart(new THREE.BoxGeometry(.16,.3,.13),roleMaterial,0,2.39,.02);
      }else if(agentName==="ORACLE"){
        rolePart(new THREE.TorusGeometry(.34,.055,8,24),roleMaterial,0,2.43,.04,Math.PI/2,0,0);
        rolePart(new THREE.SphereGeometry(.12,12,10),roleMaterial,0,2.43,.04);
        rolePart(new THREE.CylinderGeometry(.13,.18,.3,8),darkRole,0,1.2,.3);
      }else if(agentName==="SOLSTICE"){
        rolePart(new THREE.ConeGeometry(.17,.48,6),roleMaterial,0,2.42,.02);
        rolePart(new THREE.CapsuleGeometry(.07,.38,4,8),roleMaterial,-.48,1.42,.02,0,0,.24);
      }else if(agentName==="VOLT"){
        rolePart(new THREE.CylinderGeometry(.055,.055,.7,8),roleMaterial,-.48,1.5,.04,0,0,Math.PI/2);
        rolePart(new THREE.SphereGeometry(.14,10,8),roleMaterial,-.48,1.5,.04);
        rolePart(new THREE.BoxGeometry(.3,.18,.24),darkRole,.4,1.62,.08);
      }else if(agentName==="MIRAGE"){
        rolePart(new THREE.SphereGeometry(.2,12,10),roleMaterial,-.48,1.66,.08);
        rolePart(new THREE.SphereGeometry(.2,12,10),roleMaterial,.48,1.66,.08);
        rolePart(new THREE.TorusGeometry(.3,.025,6,20),roleMaterial,0,2.1,.12);
      }else if(agentName==="EMBER"||agentName==="CINDER"){
        rolePart(new THREE.ConeGeometry(.14,.46,7),roleMaterial,-.42,1.92,.02,0,0,.4);
        rolePart(new THREE.ConeGeometry(.14,.46,7),roleMaterial,.42,1.92,.02,0,0,-.4);
        rolePart(new THREE.SphereGeometry(.14,10,8),roleMaterial,0,1.7,-.25);
      }else if(agentName==="QUAKE"){
        rolePart(new THREE.CylinderGeometry(.16,.2,.34,7),roleMaterial,-.52,1.5,.02,0,0,Math.PI/2);
        rolePart(new THREE.CylinderGeometry(.16,.2,.34,7),roleMaterial,.52,1.5,.02,0,0,Math.PI/2);
        rolePart(new THREE.BoxGeometry(.42,.12,.34),darkRole,0,1.72,.28);
      }else if(agentName==="GLINT"||agentName==="PRISM"){
        rolePart(new THREE.OctahedronGeometry(.22,0),roleMaterial,-.42,1.62,.04);
        rolePart(new THREE.OctahedronGeometry(.22,0),roleMaterial,.42,1.62,.04);
        rolePart(new THREE.TorusGeometry(.28,.025,6,20),roleMaterial,0,2.28,.04,Math.PI/2,0,0);
      }else if(agentName==="FABLE"){
        rolePart(new THREE.ConeGeometry(.13,.42,5),roleMaterial,-.42,2.08,.04,0,0,.5);
        rolePart(new THREE.ConeGeometry(.13,.42,5),roleMaterial,.42,2.08,.04,0,0,-.5);
        rolePart(new THREE.SphereGeometry(.12,10,8),darkRole,0,1.75,.28);
      }else if(agentName==="NOVA"){
        rolePart(new THREE.IcosahedronGeometry(.2,1),roleMaterial,0,2.4,.02);
        rolePart(new THREE.TorusGeometry(.32,.026,6,24),roleMaterial,0,2.4,.02,.7,.4,0);
      }else if(agentName==="MONSOON"||agentName==="TIDAL"){
        rolePart(new THREE.TorusGeometry(.3,.06,8,24),roleMaterial,0,1.62,.18,Math.PI/2,0,0);
        rolePart(new THREE.CylinderGeometry(.08,.14,.42,9),darkRole,-.43,1.3,.04,0,0,.22);
        rolePart(new THREE.CylinderGeometry(.08,.14,.42,9),darkRole,.43,1.3,.04,0,0,-.22);
      }else if(agentName==="UMBRA"){
        rolePart(new THREE.SphereGeometry(.52,16,12,0,Math.PI*2,0,Math.PI*.28),darkRole,0,2.08,.04);
        rolePart(new THREE.TorusGeometry(.34,.035,7,24),roleMaterial,0,1.8,.12);
      }else if(agentName==="SPECTRA"||agentName==="TRACE"){
        rolePart(new THREE.CylinderGeometry(.04,.04,.62,8),roleMaterial,-.48,1.58,.04,0,0,.25);
        rolePart(new THREE.SphereGeometry(.13,12,10),roleMaterial,-.58,1.88,.04);
        rolePart(new THREE.BoxGeometry(.24,.18,.2),darkRole,.4,1.72,.12);
      }else if(agentName==="VECTOR"||agentName==="ECHO"){
        rolePart(new THREE.TorusGeometry(.26,.045,7,20),roleMaterial,-.48,1.56,.02,Math.PI/2,0,0);
        rolePart(new THREE.CylinderGeometry(.08,.08,.42,8),roleMaterial,.48,1.54,.02,0,0,Math.PI/2);
        rolePart(new THREE.SphereGeometry(.12,10,8),darkRole,0,1.72,.25);
      }else if(agentName==="FLARE"){
        rolePart(new THREE.ConeGeometry(.16,.5,5),roleMaterial,0,2.4,.04);
        rolePart(new THREE.TorusGeometry(.24,.035,7,20),roleMaterial,0,2.08,.04,Math.PI/2,0,0);
      }else if(agentName==="AEGIS"||agentName==="BULWARK"){
        rolePart(new THREE.BoxGeometry(.48,.62,.12),roleMaterial,.48,1.34,.04,0,0,-.16);
        rolePart(new THREE.CylinderGeometry(.13,.13,.24,8),darkRole,-.48,1.5,.04,0,0,Math.PI/2);
      }else if(agentName==="LOCKE"||agentName==="CIPHER"){
        rolePart(new THREE.CylinderGeometry(.1,.14,.36,8),roleMaterial,-.48,1.52,.04,0,0,Math.PI/2);
        rolePart(new THREE.SphereGeometry(.14,12,10),roleMaterial,.48,1.66,.04);
        rolePart(new THREE.BoxGeometry(.22,.12,.18),darkRole,0,1.76,.28);
      }else if(agentName==="MENDER"){
        rolePart(new THREE.TorusGeometry(.3,.045,8,24),roleMaterial,0,2.38,.04,Math.PI/2,0,0);
        rolePart(new THREE.CylinderGeometry(.11,.15,.34,8),darkRole,.42,1.28,.04);
      }else if(agentName==="WARDEN"){
        rolePart(new THREE.BoxGeometry(.62,.16,.28),roleMaterial,0,1.78,.24);
        rolePart(new THREE.CylinderGeometry(.12,.12,.3,8),darkRole,-.48,1.45,.04,0,0,Math.PI/2);
      }else{
        rolePart(new THREE.TorusGeometry(.36,.035,7,24),roleMaterial,0,2.52,0);
        rolePart(new THREE.SphereGeometry(.105,12,10),roleMaterial,0,2.52,0);
        rolePart(new THREE.BoxGeometry(.22,.28,.13),darkRole,0,1.72,.22);
      }
      // Silhouette pass: distinct back rigs and shoulder profiles make each operator readable
      // at a glance, even when the small role emblem is not visible.
      const identity:Record<string,{pack:string;w:number;h:number;d:number;shoulder:string;sw:number;side:number}> = {
        NYX:{pack:"cloak",w:.46,h:.72,d:.22,shoulder:"fin",sw:.22,side:-1},
        PULSE:{pack:"antenna",w:.34,h:.48,d:.2,shoulder:"disc",sw:.2,side:1},
        KAIRO:{pack:"blade",w:.28,h:.7,d:.18,shoulder:"fin",sw:.18,side:1},
        VANTA:{pack:"hood",w:.58,h:.58,d:.25,shoulder:"round",sw:.24,side:-1},
        RIFT:{pack:"reactor",w:.44,h:.54,d:.24,shoulder:"spike",sw:.2,side:1},
        ORACLE:{pack:"halo",w:.4,h:.5,d:.2,shoulder:"round",sw:.23,side:-1},
        SOLSTICE:{pack:"thruster",w:.42,h:.64,d:.22,shoulder:"fin",sw:.18,side:1},
        VOLT:{pack:"battery",w:.3,h:.62,d:.22,shoulder:"disc",sw:.2,side:-1},
        MIRAGE:{pack:"split",w:.58,h:.38,d:.18,shoulder:"round",sw:.18,side:1},
        EMBER:{pack:"flare",w:.48,h:.58,d:.2,shoulder:"spike",sw:.22,side:-1},
        QUAKE:{pack:"heavy",w:.62,h:.62,d:.32,shoulder:"block",sw:.28,side:1},
        GLINT:{pack:"crystal",w:.36,h:.5,d:.18,shoulder:"fin",sw:.18,side:-1},
        FABLE:{pack:"talisman",w:.4,h:.66,d:.18,shoulder:"round",sw:.2,side:1},
        NOVA:{pack:"orbital",w:.48,h:.48,d:.2,shoulder:"disc",sw:.22,side:-1},
        CINDER:{pack:"tank",w:.54,h:.6,d:.3,shoulder:"spike",sw:.24,side:1},
        MONSOON:{pack:"canister",w:.3,h:.7,d:.24,shoulder:"round",sw:.2,side:-1},
        UMBRA:{pack:"shroud",w:.62,h:.62,d:.2,shoulder:"cloak",sw:.24,side:1},
        TIDAL:{pack:"canister",w:.36,h:.64,d:.26,shoulder:"wave",sw:.22,side:-1},
        PRISM:{pack:"crystal",w:.48,h:.54,d:.18,shoulder:"crystal",sw:.22,side:1},
        SPECTRA:{pack:"sensor",w:.44,h:.48,d:.2,shoulder:"antenna",sw:.18,side:-1},
        VECTOR:{pack:"thruster",w:.38,h:.62,d:.2,shoulder:"fin",sw:.2,side:1},
        ECHO:{pack:"speaker",w:.52,h:.42,d:.24,shoulder:"disc",sw:.22,side:-1},
        FLARE:{pack:"flare",w:.42,h:.62,d:.22,shoulder:"spike",sw:.22,side:1},
        TRACE:{pack:"sensor",w:.3,h:.58,d:.18,shoulder:"antenna",sw:.18,side:-1},
        AEGIS:{pack:"shield",w:.52,h:.66,d:.2,shoulder:"block",sw:.28,side:1},
        LOCKE:{pack:"tool",w:.44,h:.54,d:.26,shoulder:"block",sw:.22,side:-1},
        MENDER:{pack:"medic",w:.5,h:.58,d:.24,shoulder:"round",sw:.22,side:1},
        WARDEN:{pack:"heavy",w:.64,h:.7,d:.3,shoulder:"block",sw:.3,side:-1},
        CIPHER:{pack:"terminal",w:.46,h:.5,d:.22,shoulder:"antenna",sw:.2,side:1},
        BULWARK:{pack:"shield",w:.68,h:.72,d:.3,shoulder:"block",sw:.32,side:-1}
      };
      const silhouette=identity[agentName]||identity.NYX;
      const backZ=-.29;
      const packGeometry:Record<string,THREE.BufferGeometry>={
        cloak:new THREE.CapsuleGeometry(silhouette.w*.48,silhouette.h*.72,5,8),
        antenna:new THREE.BoxGeometry(silhouette.w*.7,silhouette.h,silhouette.d),
        blade:new THREE.ConeGeometry(silhouette.w*.72,silhouette.h,5),
        hood:new THREE.SphereGeometry(.5,12,10),
        reactor:new THREE.CylinderGeometry(silhouette.w*.45,silhouette.w*.55,silhouette.h,8),
        halo:new THREE.TorusGeometry(silhouette.w*.42,.055,7,18),
        thruster:new THREE.CapsuleGeometry(silhouette.w*.38,silhouette.h*.8,4,8),
        battery:new THREE.BoxGeometry(silhouette.w,silhouette.h,silhouette.d),
        split:new THREE.BoxGeometry(silhouette.w*.42,silhouette.h,silhouette.d),
        flare:new THREE.ConeGeometry(silhouette.w*.55,silhouette.h,7),
        heavy:new THREE.BoxGeometry(silhouette.w,silhouette.h,silhouette.d),
        crystal:new THREE.OctahedronGeometry(silhouette.w*.72,1),
        talisman:new THREE.CapsuleGeometry(silhouette.w*.32,silhouette.h*.82,4,8),
        orbital:new THREE.TorusKnotGeometry(silhouette.w*.34,.045,48,7,2,3),
        tank:new THREE.CylinderGeometry(silhouette.w*.5,silhouette.w*.58,silhouette.h,9),
        canister:new THREE.CylinderGeometry(silhouette.w*.38,silhouette.w*.48,silhouette.h,10),
        shroud:new THREE.ConeGeometry(silhouette.w*.8,silhouette.h,8),
        wave:new THREE.TorusGeometry(silhouette.w*.4,.07,8,20),
        sensor:new THREE.BoxGeometry(silhouette.w,silhouette.h*.75,silhouette.d),
        speaker:new THREE.CylinderGeometry(silhouette.w*.5,silhouette.w*.5,silhouette.d,12),
        shield:new THREE.BoxGeometry(silhouette.w,silhouette.h*.85,silhouette.d),
        tool:new THREE.BoxGeometry(silhouette.w*.9,silhouette.h*.7,silhouette.d),
        medic:new THREE.BoxGeometry(silhouette.w*.9,silhouette.h*.85,silhouette.d),
        terminal:new THREE.BoxGeometry(silhouette.w,silhouette.h*.72,silhouette.d)
      };
      const packMesh=new THREE.Mesh(packGeometry[silhouette.pack]||packGeometry.heavy,darkRole);
      packMesh.name="PHANTOM_OPERATOR_SIGNATURE_RIG";
      packMesh.position.set(0,1.48,backZ);
      if(silhouette.pack==="halo"||silhouette.pack==="wave"||silhouette.pack==="orbital")packMesh.rotation.x=Math.PI/2;
      if(silhouette.pack==="blade"||silhouette.pack==="flare"||silhouette.pack==="shroud")packMesh.rotation.x=-.12;
      packMesh.castShadow=true;model.add(packMesh);
      const shoulderX=silhouette.side*.43;
      const shoulderGeometry=silhouette.shoulder==="disc"?new THREE.SphereGeometry(silhouette.sw,12,9):
        silhouette.shoulder==="spike"?new THREE.ConeGeometry(silhouette.sw,silhouette.sw*2.7,5):
        silhouette.shoulder==="fin"?new THREE.ConeGeometry(silhouette.sw,silhouette.sw*2.4,4):
        silhouette.shoulder==="antenna"?new THREE.CylinderGeometry(.035,.035,.42,7):
        silhouette.shoulder==="crystal"?new THREE.OctahedronGeometry(silhouette.sw,0):
        silhouette.shoulder==="cloak"?new THREE.ConeGeometry(silhouette.sw*1.5,.58,7):
        silhouette.shoulder==="wave"?new THREE.TorusGeometry(silhouette.sw,.045,7,18):
        new THREE.BoxGeometry(silhouette.sw*2,.24,.3);
      const shoulderMesh=new THREE.Mesh(shoulderGeometry,roleMaterial);
      shoulderMesh.name="PHANTOM_OPERATOR_SIGNATURE_SHOULDER";
      shoulderMesh.position.set(shoulderX,1.65,.015);
      shoulderMesh.rotation.z=silhouette.side*.18;
      shoulderMesh.castShadow=true;model.add(shoulderMesh);
      const hipRig=new THREE.Mesh(new THREE.BoxGeometry(.2,.3,.22),roleMaterial);
      hipRig.name="PHANTOM_OPERATOR_FIELD_GEAR";
      hipRig.position.set(-silhouette.side*.38,1.02,.16);
      hipRig.rotation.z=-silhouette.side*.12;model.add(hipRig);
      const chestMark=new THREE.Mesh(new THREE.OctahedronGeometry(.105,0),roleMaterial);
      chestMark.name="PHANTOM_OPERATOR_INSIGNIA";
      chestMark.position.set(0,1.47,.235);chestMark.scale.set(1.25,.78,.42);model.add(chestMark);
      // Keep the original collision-free fallback hidden underneath the authored asset.
      avatar.children.forEach(child=>{if(child!==model)child.visible=false;});
      addTeamOutline(model,player);
      model.name="PHANTOM_AUTHORED_OPERATOR";
      avatar.add(model);avatar.userData.operatorAssetApplied=true;avatar.userData.operatorAssetTeam=assetTeam;avatar.userData.operatorAssetSource=sourceAsset;avatar.userData.operatorModel=model;
    };
    const operatorLoader=new GLTFLoader();
    (Object.keys(operatorAssetUrls) as Array<keyof typeof operatorAssetUrls>).forEach(team=>{
      operatorLoader.load(operatorAssetUrls[team],(gltf)=>{
        operatorAssets[team]=gltf.scene;
        for(const player of networkPlayersRef.current){const avatar=remoteAvatars.get(player.id);if(avatar)applyOperatorAsset(avatar,player);}
      },undefined,(error)=>console.warn(`Licensed ${team.toLowerCase()} operator model unavailable; using local Phantom fallback`,error));
    });
    // Local authored model is retained as a fallback when a CDN model fails.
    operatorLoader.load("/models/phantom-operator.gltf",(gltf)=>{
      if(!operatorAssets.ALLY)operatorAssets.ALLY=gltf.scene;
      if(!operatorAssets.ENEMY)operatorAssets.ENEMY=gltf.scene;
      for(const player of networkPlayersRef.current){const avatar=remoteAvatars.get(player.id);if(avatar)applyOperatorAsset(avatar,player);}
    },undefined,(error)=>console.warn("Local Phantom operator fallback unavailable",error));
    const dummies: TargetDummy[] = [];
    const targetMat = mat("#e64b58", .55), targetDark = mat("#343943");
    const makeDummy = (x:number,z:number,team:"ALLY"|"ENEMY",index:number) => {
      const group=new THREE.Group() as TargetDummy;
      group.position.set(x,0,z);group.userData.hp=100;group.userData.homeX=x;group.userData.homeZ=z;group.userData.phase=Math.random()*6;group.userData.team=team;group.userData.nextShot=performance.now()+900+index*300;group.userData.nextAbility=performance.now()+4000+index*700;
      const suit=operatorMaterial(team==="ALLY"?"#245c60":"#643744","armor");
      const armorLight=operatorMaterial(team==="ALLY"?"#4a8c86":"#a34e58","armor"), trim=emissive(team==="ALLY"?"#36d9cf":"#ff6875",.65);
      const fabric=operatorMaterial("#354454","fabric"), graphite=operatorMaterial("#1d2934","armor"), visor=new THREE.MeshStandardMaterial({color:team==="ALLY"?"#9affef":"#ffc0c5",emissive:team==="ALLY"?"#1b8c81":"#a52d42",emissiveIntensity:.3,metalness:.38,roughness:.2});
      const part=(geometry:THREE.BufferGeometry,material:THREE.Material,px:number,py:number,pz:number,rx=0,ry=0,rz=0,hit=false,headHit=false)=>{
        const shape=geometry instanceof THREE.BoxGeometry?new RoundedBoxGeometry(geometry.parameters.width,geometry.parameters.height,geometry.parameters.depth,3,Math.min(.035,Math.min(geometry.parameters.width,geometry.parameters.height,geometry.parameters.depth)*.16)):geometry;if(shape!==geometry)geometry.dispose();const mesh=new THREE.Mesh(shape,material);mesh.position.set(px,py,pz);mesh.rotation.set(rx,ry,rz);mesh.castShadow=true;mesh.receiveShadow=true;
        if(hit)mesh.userData.target=group;if(headHit){mesh.userData.target=group;mesh.userData.head=true;}group.add(mesh);return mesh;
      };
      // Original tactical operator silhouette: layered chest, hard shoulder plates and field gear.
      part(new THREE.CapsuleGeometry(.29,.64,5,10),fabric,0,1.18,0,0,0,0,true);
      part(new THREE.BoxGeometry(.62,.54,.34),suit,0,1.35,-.015,0,0,0,true);
      part(new THREE.BoxGeometry(.48,.22,.37),armorLight,0,1.55,-.035);
      part(new THREE.BoxGeometry(.34,.3,.055),trim,0,1.34,-.215);
      part(new THREE.BoxGeometry(.52,.12,.34),graphite,0,.91,0);
      part(new THREE.BoxGeometry(.5,.12,.36),armorLight,0,.79,0);
      part(new THREE.BoxGeometry(.42,.52,.2),graphite,0,1.27,.25);
      part(new THREE.BoxGeometry(.34,.32,.12),armorLight,0,1.34,.37);
      for(const side of [-1,1]){
        part(new THREE.SphereGeometry(.19,12,10),armorLight,side*.37,1.52,0,0,0,side*.12);
        part(new THREE.CapsuleGeometry(.115,.3,5,9),fabric,side*.38,1.19,0,0,0,side*.12);
        part(new THREE.CapsuleGeometry(.095,.22,5,8),graphite,side*.38,.91,-.025,0,0,side*.12);
        part(new THREE.BoxGeometry(.19,.2,.24),suit,side*.38,1.4,-.01,0,0,side*.12);
        part(new THREE.BoxGeometry(.2,.11,.25),armorLight,side*.38,1.08,-.035,0,0,side*.12);
        part(new THREE.CapsuleGeometry(.07,.22,4,7),graphite,side*.38,.7,-.02,0,0,side*.12);
        part(new THREE.BoxGeometry(.18,.1,.18),trim,side*.38,.76,-.105,0,0,side*.12);
        part(new THREE.BoxGeometry(.12,.12,.1),graphite,side*.38,.58,-.06);
        part(new THREE.CapsuleGeometry(.105,.43,4,8),graphite,side*.16,.43,0);
        part(new THREE.BoxGeometry(.25,.24,.3),armorLight,side*.16,.52,-.015,0,0,side*.08);
        part(new THREE.BoxGeometry(.22,.15,.34),suit,side*.16,.16,-.035);
        part(new THREE.BoxGeometry(.13,.12,.12),trim,side*.16,.69,-.04);
        part(new THREE.BoxGeometry(.12,.12,.08),graphite,side*.16,.96,-.2);
        part(new THREE.BoxGeometry(.22,.17,.22),armorLight,side*.16,.28,-.17);
        part(new THREE.BoxGeometry(.16,.07,.2),trim,side*.16,.08,-.1);
        part(new THREE.BoxGeometry(.19,.16,.22),graphite,side*.39,.82,-.02);
      }
      // Helmet, brow and a bright horizontal visor keep the head readable at distance.
      part(new THREE.SphereGeometry(.255,16,12),graphite,0,2.02,0);
      part(new THREE.SphereGeometry(.22,16,10,0,Math.PI*2,0,Math.PI*.56),armorLight,0,2.08,0);
      part(new THREE.BoxGeometry(.37,.105,.09),graphite,0,2.08,-.205);
      part(new THREE.BoxGeometry(.32,.105,.035),visor,0,2.025,-.247,0,0,0,true,true);
      part(new THREE.BoxGeometry(.13,.12,.13),trim,0,1.88,-.08);
      for(const side of [-1,1])part(new THREE.CylinderGeometry(.075,.075,.09,10),armorLight,side*.25,2.02,0,0,0,Math.PI/2);
      part(new THREE.BoxGeometry(.08,.38,.035),trim,.25,1.32,-.205);
      part(new THREE.BoxGeometry(.14,.11,.08),trim,-.22,1.02,-.21);
      // A compact sidearm and foregrip make the operator silhouette feel combat-ready.
      part(new THREE.BoxGeometry(.13,.13,.48),graphite,.34,1.05,-.27,.12);
      part(new THREE.BoxGeometry(.16,.06,.22),metalEdge,.34,1.15,-.48);
      scene.add(group);dummies.push(group);
    };
    [[-8,17],[-16,19],[0,20],[8,17]].forEach(([x,z],i)=>makeDummy(x,z,"ALLY",i));
    [[-18,-18],[-9,-23],[0,-24],[9,-23],[18,-18]].forEach(([x,z],i)=>makeDummy(x,z,"ENEMY",i));

    // First-person weapon model attached to the camera.
    const gun = new THREE.Group();
    const makeWeapon = (kind:"PH-9"|"VIPER"|"SPECTRE"|"MANTIS"|"LONGSHOT"|"BASTION",accent:THREE.Material) => {
      const model=new THREE.Group();
      const precision=kind==="SPECTRE"||kind==="LONGSHOT", heavy=kind==="BASTION", compact=kind==="PH-9"||kind==="MANTIS";
      const receiverMat=operatorMaterial(heavy?"#303b47":precision?"#263846":"#202c39","weapon");
      const polymer=new THREE.MeshStandardMaterial({color:"#111b27",roughness:.76,metalness:.08});
      const steel=new THREE.MeshStandardMaterial({color:"#71818a",roughness:.32,metalness:.72});
      const glow=new THREE.MeshStandardMaterial({color:kind==="VIPER"?"#f05a62":"#36d5ca",emissive:kind==="VIPER"?"#a51d35":"#087d79",emissiveIntensity:.48,roughness:.3});
      const part=(geometry:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number,rx=0,ry=0,rz=0)=>{
        const shape=geometry instanceof THREE.BoxGeometry?new RoundedBoxGeometry(geometry.parameters.width,geometry.parameters.height,geometry.parameters.depth,3,Math.min(.035,Math.min(geometry.parameters.width,geometry.parameters.height,geometry.parameters.depth)*.16)):geometry;if(shape!==geometry)geometry.dispose();const mesh=new THREE.Mesh(shape,material);mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,rz);mesh.castShadow=true;model.add(mesh);return mesh;
      };
      // Faceted receiver and raised upper housing give each weapon a readable silhouette.
      part(new THREE.BoxGeometry(compact?.22:heavy?.34:.27,precision?.19:heavy?.3:.24,precision?1.12:heavy?1.08:compact?.64:.9),receiverMat,.38,-.31,precision||heavy?-.78:-.62);
      part(new THREE.BoxGeometry(compact?.2:heavy?.3:.24,.075,precision?1.02:.82),steel,.38,-.19,precision||heavy?-.79:-.64);
      part(new THREE.BoxGeometry(.19,.13,.34),polymer,.38,-.43,-.46,-.12);
      // Barrel, reinforced shroud and a distinctive multi-port muzzle.
      part(new THREE.CylinderGeometry(compact?.035:.052,.055,precision||heavy?.86:.55,12),steel,.38,-.27,precision||heavy?-1.42:-1.08,Math.PI/2);
      part(new THREE.CylinderGeometry(.085,.075,.22,8),receiverMat,.38,-.27,precision||heavy?-1.88:-1.4,Math.PI/2);
      part(new THREE.CylinderGeometry(.062,.062,.07,8),glow,.38,-.27,precision||heavy?-2.02:-1.49,Math.PI/2);
      // Continuous top rail, segmented notches, front and rear sights.
      part(new THREE.BoxGeometry(.13,.055,precision?1.22:.94),polymer,.38,-.12,-.76);
      for(let n=0;n<7;n++)part(new THREE.BoxGeometry(.15,.025,.055),steel,.38,-.085,-.35-n*.13);
      part(new THREE.BoxGeometry(.055,.18,.07),steel,.38,-.02,-1.27);
      part(new THREE.BoxGeometry(.065,.14,.08),steel,.38,-.04,-.34);
      // Scope or compact optic with glass lens.
      if(precision){
        part(new THREE.CylinderGeometry(.105,.105,.32,12),polymer,.38,-.015,-.78,Math.PI/2);
        part(new THREE.CylinderGeometry(.078,.078,.018,16),glow,.38,-.015,-.95,Math.PI/2);
        part(new THREE.BoxGeometry(.19,.055,.32),steel,.38,.095,-.78);
      }else{
        part(new THREE.BoxGeometry(.14,.14,.22),polymer,.38,-.075,-.69);
        part(new THREE.BoxGeometry(.1,.035,.13),glow,.38,.005,-.7);
      }
      // Angled magazine, grip, trigger guard and stock.
      part(new THREE.BoxGeometry(.17,heavy?.36:.29,.23),polymer,.38,-.55,-.77,compact?-.12:-.22);
      part(new THREE.BoxGeometry(.13,.26,.18),accent,.38,-.51,-.45,-.18);
      const guard=new THREE.Mesh(new THREE.TorusGeometry(.105,.018,6,16,Math.PI),steel);guard.position.set(.38,-.43,-.57);guard.rotation.z=Math.PI;model.add(guard);
      if(!compact)part(new THREE.BoxGeometry(.24,.18,.42),polymer,.38,-.3,-.08);
      else part(new THREE.BoxGeometry(.2,.13,.25),polymer,.38,-.31,-.18);
      // Sculpted stock cheek, rear sling points and reinforced handguard panels.
      part(new THREE.BoxGeometry(.27,.19,.3),receiverMat,.38,-.25,-.08);
      part(new THREE.BoxGeometry(.24,.055,.48),polymer,.38,-.13,-1.02);
      part(new THREE.TorusGeometry(.07,.018,6,14),steel,.24,-.24,-.18,Math.PI/2);
      part(new THREE.TorusGeometry(.07,.018,6,14),steel,.52,-.24,-1.1,Math.PI/2);
      for(let n=0;n<5;n++){
        part(new THREE.BoxGeometry(.018,.11,.045),steel,.245,-.31,-.5-n*.11);
        part(new THREE.BoxGeometry(.018,.11,.045),steel,.515,-.31,-.5-n*.11);
      }
      // Side plates, fasteners, cooling vents and illuminated weapon identity mark.
      part(new THREE.BoxGeometry(.018,.13,.42),accent,.52,-.3,-.78);
      part(new THREE.BoxGeometry(.025,.055,.22),glow,.535,-.24,-.76);
      for(let n=0;n<4;n++)part(new THREE.BoxGeometry(.012,.035,.07),steel,.535,-.34,-.53-n*.12);
      for(const z of [-.47,-.92])part(new THREE.CylinderGeometry(.025,.025,.025,10),steel,.535,-.3,z,0,0,Math.PI/2);
      if(heavy){
        part(new THREE.BoxGeometry(.34,.32,.5),receiverMat,.38,-.26,-.1);
        part(new THREE.BoxGeometry(.12,.22,.2),accent,.38,-.52,-.79);
        part(new THREE.BoxGeometry(.28,.08,.28),steel,.38,-.11,-.19);
      }
      model.visible=false;gun.add(model);return model;
    };
    const weaponModels={ "PH-9":makeWeapon("PH-9",yellow), "VIPER":makeWeapon("VIPER",red), "SPECTRE":makeWeapon("SPECTRE",teal), "MANTIS":makeWeapon("MANTIS",green), "LONGSHOT":makeWeapon("LONGSHOT",blue), "BASTION":makeWeapon("BASTION",yellow) };
    weaponModels.VIPER.visible=true;
    // Load the authored first-person rifle as the hero weapon while keeping the
    // procedural six-weapon set as a reliable fallback.
    const weaponAccents:Record<string,string>={"PH-9":"#f4c85d","VIPER":"#ff6875","SPECTRE":"#53c9f0","MANTIS":"#77e0a4","LONGSHOT":"#a58bff","BASTION":"#f0a45f"};
    new GLTFLoader().load("/models/phantom-rifle.gltf",(gltf)=>{
      for(const [kind,weapon] of Object.entries(weaponModels)){
        const authored=gltf.scene.clone(true);
        const scale=kind==="PH-9"||kind==="MANTIS"?.88:kind==="BASTION"?1.08:kind==="LONGSHOT"?1.04:1;
        authored.scale.setScalar(scale);
        authored.traverse((object:any)=>{
          if(!object.isMesh)return;
          object.castShadow=true;object.receiveShadow=true;
          if(Array.isArray(object.material))object.material=object.material.map((m:THREE.Material)=>m.clone());
          else object.material=object.material.clone();
          const material=object.material as THREE.Material & {name:string;color?:THREE.Color;emissive?:THREE.Color;emissiveIntensity?:number};
          if(material.name==="Weapon_Accent"&&material.color&&material.emissive){
            material.color.set(weaponAccents[kind]||"#36d5ca");
            material.emissive.set(weaponAccents[kind]||"#36d5ca");
            material.emissiveIntensity=.38;
          }
        });
        // Give every weapon a readable silhouette, not merely a different accent color.
        const weaponMetal=new THREE.MeshStandardMaterial({color:"#71838b",metalness:.78,roughness:.3});
        const weaponPolymer=new THREE.MeshStandardMaterial({color:"#111d29",metalness:.12,roughness:.72});
        const weaponGlow=new THREE.MeshStandardMaterial({color:weaponAccents[kind],emissive:weaponAccents[kind],emissiveIntensity:.32,roughness:.34});
        const addAddon=(geometry:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number,rx=0,ry=0,rz=0)=>{
          const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,rz);mesh.castShadow=true;mesh.receiveShadow=true;authored.add(mesh);return mesh;
        };
        if(kind==="PH-9"){
          authored.scale.setScalar(.76);
          authored.traverse((object:any)=>{if(["Stock","Stock_Cheek","Scope_Body","Scope_Glass","Optic_Lens","Top_Rail"].includes(object.name))object.visible=false;});
          addAddon(new THREE.CylinderGeometry(.065,.065,.42,12),weaponMetal,.38,-.27,-1.92,Math.PI/2);
          addAddon(new THREE.BoxGeometry(.12,.12,.12),weaponGlow,.38,-.27,-2.16);
        }else if(kind==="MANTIS"){
          authored.scale.setScalar(.86);
          authored.traverse((object:any)=>{if(["Stock_Cheek","Scope_Body","Scope_Glass","Optic_Lens"].includes(object.name))object.visible=false;});
          addAddon(new THREE.BoxGeometry(.13,.34,.18),weaponPolymer,.38,-.54,-1.13,-.18);
          addAddon(new THREE.BoxGeometry(.08,.08,.42),weaponGlow,.54,-.3,-1.12);
        }else if(kind==="SPECTRE"){
          authored.traverse((object:any)=>{if(object.name==="Scope_Body")object.scale.set(1.18,1.18,1.25);});
          addAddon(new THREE.CylinderGeometry(.105,.105,.52,14),weaponMetal,.38,-.27,-2.31,Math.PI/2);
          addAddon(new THREE.TorusGeometry(.11,.025,7,16),weaponGlow,.38,-.27,-2.56,Math.PI/2);
        }else if(kind==="LONGSHOT"){
          authored.scale.setScalar(1.08);
          authored.traverse((object:any)=>{if(object.name==="Scope_Body")object.scale.set(1.38,1.32,1.7);});
          addAddon(new THREE.CylinderGeometry(.115,.13,.9,16),weaponMetal,.38,-.27,-2.47,Math.PI/2);
          addAddon(new THREE.TorusGeometry(.13,.026,8,18),weaponGlow,.38,-.27,-2.91,Math.PI/2);
          addAddon(new THREE.BoxGeometry(.24,.1,.38),weaponPolymer,.38,-.43,-.04);
        }else if(kind==="BASTION"){
          authored.scale.setScalar(1.08);
          addAddon(new THREE.CylinderGeometry(.23,.23,.3,18),weaponPolymer,.38,-.67,-.78);
          addAddon(new THREE.TorusGeometry(.225,.025,8,18),weaponMetal,.38,-.67,-.78,Math.PI/2);
          addAddon(new THREE.BoxGeometry(.32,.08,.42),weaponGlow,.38,-.25,-1.2);
        }else{
          addAddon(new THREE.BoxGeometry(.12,.1,.28),weaponPolymer,.38,-.4,-.02);
          addAddon(new THREE.BoxGeometry(.035,.045,.36),weaponGlow,.535,-.28,-.92);
        }
        // Hide, but retain, the handcrafted fallback meshes.
        weapon.children.forEach(child=>child.visible=false);
        authored.name="PHANTOM_AUTHORED_RIFLE_"+kind;
        weapon.add(authored);
        weapon.userData.authoredAsset=true;
      }
    },undefined,(error)=>console.warn("Phantom rifle asset unavailable; using procedural weapon models",error));
    // Stylized first-person operator arms: angular sleeves, tactical gloves and luminous cuffs.
    const armRig = new THREE.Group();
    const armMaterial = new THREE.MeshStandardMaterial({color:"#263b50",roughness:.72,metalness:.08});
    const gloveMaterial = new THREE.MeshStandardMaterial({color:"#111c29",roughness:.5,metalness:.12});
    const cuffMaterial = new THREE.MeshStandardMaterial({color:"#35c9c4",emissive:"#167f83",emissiveIntensity:.65,roughness:.38});
    const makeArm = (side:number) => {
      const arm = new THREE.Group();
      const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(.14,.55,6,10),armMaterial);
      sleeve.rotation.x=Math.PI/2-.28;sleeve.position.set(side*.29,-.47,-.39);arm.add(sleeve);
      const upperPlate=new THREE.Mesh(new THREE.BoxGeometry(.27,.2,.34),new THREE.MeshStandardMaterial({color:"#40576b",roughness:.62,metalness:.12}));
      upperPlate.position.set(side*.29,-.38,-.4);upperPlate.rotation.x=-.18;arm.add(upperPlate);
      const seam=new THREE.Mesh(new THREE.BoxGeometry(.018,.28,.018),cuffMaterial);
      seam.position.set(side*.405,-.48,-.45);arm.add(seam);
      const forearm=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.32,5,9),gloveMaterial);
      forearm.rotation.x=Math.PI/2-.28;forearm.position.set(side*.29,-.48,-.62);arm.add(forearm);
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(.125,.032,8,24),cuffMaterial);
      cuff.rotation.x=Math.PI/2-.28;cuff.position.set(side*.29,-.49,-.7);arm.add(cuff);
      const wristGuard=new THREE.Mesh(new THREE.BoxGeometry(.22,.075,.19),new THREE.MeshStandardMaterial({color:"#526b7a",roughness:.42,metalness:.35}));
      wristGuard.position.set(side*.29,-.42,-.72);wristGuard.rotation.x=-.2;arm.add(wristGuard);
      const glove = new THREE.Mesh(new THREE.BoxGeometry(.2,.16,.22),gloveMaterial);
      glove.position.set(side*.29,-.48,-.82);glove.rotation.x=-.16;arm.add(glove);
      const knuckle = new THREE.Mesh(new THREE.BoxGeometry(.17,.05,.13),new THREE.MeshStandardMaterial({color:"#71838c",roughness:.48,metalness:.28}));
      knuckle.position.set(side*.29,-.39,-.86);arm.add(knuckle);
      for(let finger=0;finger<4;finger++){
        const digit=new THREE.Mesh(new THREE.CapsuleGeometry(.022,.075,3,5),gloveMaterial);
        digit.position.set(side*.29-.065+finger*.043,-.54,-.91);digit.rotation.x=.25;arm.add(digit);
      }
      const thumb=new THREE.Mesh(new THREE.CapsuleGeometry(.027,.09,3,5),gloveMaterial);
      thumb.position.set(side*.29+side*.105,-.49,-.84);thumb.rotation.z=side*.75;arm.add(thumb);
      armRig.add(arm);
      return arm;
    };
    const muzzleFlash=new THREE.Mesh(new THREE.SphereGeometry(.105,10,8),new THREE.MeshBasicMaterial({color:"#fff0bd",transparent:true,opacity:.95}));
    muzzleFlash.position.set(.38,-.27,-1.96);muzzleFlash.scale.set(1.7,.8,2.4);muzzleFlash.visible=false;gun.add(muzzleFlash);
    const muzzleLight=new THREE.PointLight("#ffbd72",0,5,2);muzzleLight.position.copy(muzzleFlash.position);gun.add(muzzleLight);
    const leftArm=makeArm(-1), rightArm=makeArm(1);
    // Keep the weapon readable while both hands frame it in the lower view.
    leftArm.position.x=-.03;rightArm.position.x=.02;
    gun.add(armRig);
    let abilityGestureAt=0, abilityGestureDuration=720, abilityGestureIndex=0;
    camera.add(gun); scene.add(camera);

    const keys = new Set<string>();
    touchDeviceRef.current=window.matchMedia("(pointer: coarse)").matches||navigator.maxTouchPoints>0;
    setIsTouchDevice(touchDeviceRef.current);
    const raycaster = new THREE.Raycaster();
    let yaw = 0, pitch = 0, verticalVelocity = 0, grounded = true, last = performance.now(), recoil = 0, scoped = false;
    let currentAmmo = 25, isAlive = true, raf = 0, lastShotAt = 0, lastNetworkSend = 0, reloadAnimAt = 0, weaponSwapAt = 0, previousWeapon = weaponRef.current;
    let adaptiveScale=lowPowerMode ? .78 : .88, frameSamples=0, frameTimeTotal=0, adaptiveFrames=0;
    let muzzleFlashUntil=0;
    let combatAudio:AudioContext|null=null;
    const playCombatSound=(kind:"shot"|"reload"|"hit")=>{
      try{
        const AudioCtor=window.AudioContext||(window as any).webkitAudioContext;
        if(!AudioCtor)return;
        combatAudio ||= new AudioCtor();
        if(combatAudio.state==="suspended")void combatAudio.resume();
        const now=combatAudio.currentTime,osc=combatAudio.createOscillator(),gain=combatAudio.createGain();
        osc.type=kind==="shot"?"sawtooth":kind==="reload"?"square":"triangle";
        const start=kind==="shot"?125:kind==="reload"?620:880;
        const end=kind==="shot"?48:kind==="reload"?260:520;
        osc.frequency.setValueAtTime(start,now);osc.frequency.exponentialRampToValueAtTime(end,now+(kind==="shot"?.085:kind==="reload"?.12:.055));
        gain.gain.setValueAtTime(kind==="shot"?.055:kind==="reload"?.025:.018,now);
        gain.gain.exponentialRampToValueAtTime(.001,now+(kind==="shot"?.09:kind==="reload"?.13:.06));
        osc.connect(gain);gain.connect(combatAudio.destination);osc.start(now);osc.stop(now+(kind==="shot"?.095:kind==="reload"?.14:.065));
      }catch{}
    };
    const onLock = () => setLocked(document.pointerLockElement === renderer.domElement);
    const onKeyDown = (e: KeyboardEvent) => {
      if(e.code==="Tab"){e.preventDefault();setScoreboardOpen(true);}
      keys.add(e.code);
      if (e.code === "Space") e.preventDefault();
      if (e.code === readBindings().reload && (matchRoomRef.current?.status==="started" ? ammoRef.current < 25 : currentAmmo < 25)) { if(matchRoomRef.current?.status==="started"&&matchSocketRef.current?.readyState===WebSocket.OPEN){matchSocketRef.current.send(JSON.stringify({type:"reload"}));reloadAnimAt=performance.now();playCombatSound("reload");setMessage("RECHARGEMENT…");}else{reloadAnimAt=performance.now();playCombatSound("reload");currentAmmo=25;setAmmo(25);setMessage("RECHARGÉ");} }
      const binds = readBindings();
      if (e.code === binds.weapon1) {setWeapon("PH-9");weaponSwapAt=performance.now();}
      if (e.code === binds.weapon2) {setWeapon("VIPER");weaponSwapAt=performance.now();}
      if (e.code === binds.weapon3) {setWeapon("SPECTRE");weaponSwapAt=performance.now();}
      const abilityKeys=[binds.ability1,binds.ability2,binds.ability3,binds.ability4];
      const abilityIndex=abilityKeys.indexOf(e.code);
      if(abilityIndex>=0 && !e.repeat && (document.pointerLockElement===renderer.domElement || touchDeviceRef.current)){
        if(matchRoomRef.current?.status==="started"&&matchSocketRef.current?.readyState===WebSocket.OPEN){matchSocketRef.current.send(JSON.stringify({type:"ability",index:abilityIndex,yaw}));}
        abilityGestureAt=performance.now();abilityGestureDuration=abilityIndex===2?620:760;abilityGestureIndex=abilityIndex;
        if(abilityIndex===0){
          const who=agentRef.current;
          const color=who==="NYX"?"#9b73ff":who==="VANTA"?"#344252":who==="RIFT"?"#e28cff":who==="ORACLE"?"#55e4c7":"#37d5c6";
          const origin=camera.position.clone().add(new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)).multiplyScalar(5));origin.y=.12;
          const fx=new THREE.Group();scene.add(fx);
          const core=new THREE.Mesh(new THREE.IcosahedronGeometry(.42,1),new THREE.MeshBasicMaterial({color,wireframe:true,transparent:true,opacity:.95}));core.position.copy(origin);core.position.y=1.5;fx.add(core);
          const rings:THREE.Mesh[]=[];
          for(let n=0;n<4;n++){const ring=new THREE.Mesh(new THREE.TorusGeometry(.8+n*.22,.035,7,48),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.85,depthWrite:false}));ring.position.copy(origin);ring.position.y=.12+n*.13;ring.rotation.x=Math.PI/2;fx.add(ring);rings.push(ring);}
          const particles:THREE.Mesh[]=[];
          const geo=new THREE.SphereGeometry(.065,6,5);
          for(let n=0;n<38;n++){const p=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,transparent:true,opacity:.9}));const angle=Math.random()*Math.PI*2,r=Math.random()*1.1;p.position.set(origin.x+Math.cos(angle)*r,origin.y+.2+Math.random()*1.8,origin.z+Math.sin(angle)*r);p.userData.velocity=new THREE.Vector3(Math.cos(angle)*(.5+Math.random()*2),Math.random()*1.5,Math.sin(angle)*(.5+Math.random()*2));fx.add(p);particles.push(p);}
          const light=new THREE.PointLight(color,10,12);light.position.copy(origin);light.position.y=1.5;fx.add(light);
          setMessage(({NYX:"VOILE PHASIQUE",PULSE:"IMPULSION DE SCAN",KAIRO:"MARQUE DE CHASSE",VANTA:"NUAGE FANTÔME",RIFT:"BALISE DE RÉSONANCE",ORACLE:"PULSE DE PROTECTION"} as Record<string,string>)[who]||"CAPACITÉ ACTIVÉE");
          const start=performance.now(),duration=who==="VANTA"?2600:1500;
          const animate=(time:number)=>{const t=Math.min(1,(time-start)/duration);core.rotation.x+=.035;core.rotation.y+=.045;core.scale.setScalar(1+t*1.8);(core.material as THREE.MeshBasicMaterial).opacity=1-t;rings.forEach((r,i)=>{r.scale.setScalar(.6+t*(who==="VANTA"?3.5:6)+i*.12);r.rotation.z+=.012*(i%2?1:-1);(r.material as THREE.MeshBasicMaterial).opacity=(1-t)*.85;});particles.forEach(p=>{p.position.addScaledVector(p.userData.velocity as THREE.Vector3,1/60);(p.material as THREE.MeshBasicMaterial).opacity=1-t;});light.intensity=(1-t)*10;if(t<1)requestAnimationFrame(animate);else{scene.remove(fx);fx.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const m=o.material;for(const x of Array.isArray(m)?m:[m])x.dispose();}});}};
          requestAnimationFrame(animate);
        }
        else if(abilityIndex===1){
          const who=agentRef.current;
          const tint=who==="ORACLE"?"#55e4c7":who==="VANTA"?"#526779":who==="NYX"?"#a58aff":who==="RIFT"?"#e28cff":"#b7f4ff";
          const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
          const origin=camera.position.clone().add(forward.multiplyScalar(who==="ORACLE"?0:6));
          origin.y=who==="ORACLE"?1:1.55;
          const fx=new THREE.Group();scene.add(fx);
          const ringGeometry=new THREE.TorusGeometry(.42,.045,8,48);
          const rings:THREE.Mesh[]=[];
          for(let n=0;n<(who==="VANTA"?2:3);n++){
            const mat=new THREE.MeshBasicMaterial({color:tint,transparent:true,opacity:.9,depthWrite:false});
            const ring=new THREE.Mesh(ringGeometry,mat);ring.rotation.x=Math.PI/2;ring.position.copy(origin);ring.position.y+=n*.18;ring.scale.setScalar(.7+n*.2);fx.add(ring);rings.push(ring);
          }
          const particles:THREE.Mesh[]=[];
          const particleGeometry=new THREE.SphereGeometry(who==="VANTA"?.22:.075,7,6);
          for(let n=0;n<(who==="VANTA"?42:30);n++){
            const mat=new THREE.MeshBasicMaterial({color:tint,transparent:true,opacity:who==="VANTA"?.42:.95,depthWrite:false});
            const particle=new THREE.Mesh(particleGeometry,mat);
            const angle=Math.random()*Math.PI*2,radius=who==="ORACLE"?.5:Math.random()*1.25;
            particle.position.set(origin.x+Math.cos(angle)*radius,origin.y+(Math.random()-.5)*(who==="VANTA"?1.8:1.1),origin.z+Math.sin(angle)*radius);
            particle.userData.velocity=new THREE.Vector3((Math.random()-.5)*.8,who==="VANTA"?.35+Math.random()*.55:.5+Math.random()*1.1,(Math.random()-.5)*.8);
            fx.add(particle);particles.push(particle);
          }
          const light=new THREE.PointLight(tint,who==="ORACLE"?9:who==="VANTA"?3:16,who==="VANTA"?11:15);light.position.copy(origin);fx.add(light);
          if(who==="ORACLE"){setHealth(h=>Math.min(100,h+18));setMessage("RELAIS MÉDICAL +18 PV");}
          else if(who==="VANTA")setMessage("ÉCRAN DE FUMÉE");
          else setMessage(who==="RIFT"?"SURCHARGE SENSORIELLE":"ÉCLAT TACTIQUE");
          const began=performance.now(),duration=who==="VANTA"?3200:who==="ORACLE"?1900:1250;
          const animateAbility=(time:number)=>{
            const progress=Math.min(1,(time-began)/duration);
            rings.forEach((ring,index)=>{const scale=.8+progress*(who==="VANTA"?5.2:who==="ORACLE"?3.2:7)+index*.35;ring.scale.setScalar(scale);(ring.material as THREE.MeshBasicMaterial).opacity=(1-progress)*.9;});
            particles.forEach(particle=>{const velocity=particle.userData.velocity as THREE.Vector3;particle.position.addScaledVector(velocity,1/60);particle.scale.multiplyScalar(who==="VANTA"?1.006:.995);(particle.material as THREE.MeshBasicMaterial).opacity=(1-progress)*(who==="VANTA"?.48:.9);});
            light.intensity=(1-progress)*(who==="ORACLE"?9:who==="VANTA"?3:16);
            if(progress<1)requestAnimationFrame(animateAbility);
            else{scene.remove(fx);const geometries=new Set<THREE.BufferGeometry>();const materials=new Set<THREE.Material>();fx.traverse(obj=>{if(obj instanceof THREE.Mesh){geometries.add(obj.geometry);const m=obj.material;for(const item of Array.isArray(m)?m:[m])materials.add(item);}});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}
          };
          requestAnimationFrame(animateAbility);
        }
        else if(abilityIndex===2){
          const who=agentRef.current,origin=camera.position.clone(),forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
          const fx=new THREE.Group();scene.add(fx);
          const color=who==="KAIRO"?"#ffbd68":"#55d9e8";
          for(let n=0;n<9;n++){const streak=new THREE.Mesh(new THREE.BoxGeometry(.045,.045,1.4+Math.random()*1.8),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.85,depthWrite:false}));streak.position.copy(origin).add(new THREE.Vector3((Math.random()-.5)*1.5,(Math.random()-.5)*1.5,-Math.random()*1.5));streak.rotation.y=yaw;fx.add(streak);}
          const ring=new THREE.Mesh(new THREE.TorusGeometry(.65,.055,8,36),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.9}));ring.position.copy(origin);ring.position.y=.15;ring.rotation.x=Math.PI/2;fx.add(ring);
          const distance=who==="KAIRO"?7:4;movePlayer(forward.x*distance,forward.z*distance);
          const start=performance.now();
          const animate=(time:number)=>{const t=Math.min(1,(time-start)/520);ring.scale.setScalar(1+t*3.5);(ring.material as THREE.MeshBasicMaterial).opacity=1-t;fx.children.forEach((o,i)=>{if(o!==ring){o.position.addScaledVector(forward,-.12);(o as THREE.Mesh).scale.x=Math.max(.01,1-t);((o as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity=1-t;}});if(t<1)requestAnimationFrame(animate);else{scene.remove(fx);fx.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const m=o.material;for(const x of Array.isArray(m)?m:[m])x.dispose();}});}};
          requestAnimationFrame(animate);setMessage(who==="KAIRO"?"RUPTURE":"DÉPLACEMENT PHASÉ");
        }
        else {
          const who=agentRef.current,color=who==="NYX"?"#9473ff":"#38c8bf";
          const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
          const center=camera.position.clone().add(forward.clone().multiplyScalar(4));center.y=1.4;
          const fx=new THREE.Group();scene.add(fx);
          const wall=new THREE.Mesh(new THREE.BoxGeometry(5,2.8,.22),new THREE.MeshBasicMaterial({color,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}));wall.position.copy(center);wall.rotation.y=yaw;fx.add(wall);
          const frame=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(5,2.8,.24)),new THREE.LineBasicMaterial({color,transparent:true,opacity:1}));frame.position.copy(center);frame.rotation.y=yaw;fx.add(frame);
          const scan=new THREE.Mesh(new THREE.PlaneGeometry(5,2.8),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.12,side:THREE.DoubleSide,depthWrite:false}));scan.position.copy(center);scan.rotation.y=yaw;scan.position.z+=.01;fx.add(scan);
          const start=performance.now(),duration=3500;
          const animate=(time:number)=>{const t=Math.min(1,(time-start)/duration);wall.scale.y=.05+.95*Math.min(1,t*5);(wall.material as THREE.MeshBasicMaterial).opacity=.48*(1-t*.55);(frame.material as THREE.LineBasicMaterial).opacity=1-t*.65;scan.position.y=center.y-1.3+(t%1)*2.6;scan.material.opacity=.2*(1-t*.5);if(t<1)requestAnimationFrame(animate);else{scene.remove(fx);fx.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.LineSegments){o.geometry.dispose();const m=o.material;for(const x of Array.isArray(m)?m:[m])x.dispose();}});}};
          requestAnimationFrame(animate);setMessage("COUVERTURE DÉPLOYÉE");
        }
        window.setTimeout(()=>setMessage(""),1000);
      }
      if(e.code==="KeyG"&&!e.repeat&&matchRoomRef.current?.status==="started"&&modeNameRef.current==="SPIKE"&&matchSocketRef.current?.readyState===WebSocket.OPEN){matchSocketRef.current.send(JSON.stringify({type:"spike_interact",x:camera.position.x,z:camera.position.z}));setMessage("INTERACTION SPIKE…");}
      if (e.code === "Escape") { document.exitPointerLock(); setPaused(true); }
    };
    const onKeyUp = (e: KeyboardEvent) => { keys.delete(e.code); if(e.code==="Tab")setScoreboardOpen(false); };
    const onMouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement !== renderer.domElement) return;
      const sensitivity = readBindings().sensitivity; yaw -= e.movementX * .0022 * sensitivity; pitch += e.movementY * .0022 * sensitivity * (readBindings().invertY ? 1 : -1);
      pitch = Math.max(-1.35, Math.min(1.35, pitch));
    };
    const spawnShotFX=()=>{
      const direction=new THREE.Vector3();camera.getWorldDirection(direction);
      const start=camera.position.clone().addScaledVector(direction,.72).add(new THREE.Vector3(.16,-.16,0));
      const end=start.clone().addScaledVector(direction,26);
      const geometry=new THREE.BufferGeometry().setFromPoints([start,end]);
      const material=new THREE.LineBasicMaterial({color:"#ffe1a1",transparent:true,opacity:.82,depthWrite:false});
      const tracer=new THREE.Line(geometry,material);tracer.frustumCulled=false;scene.add(tracer);
      const began=performance.now();
      const fade=(time:number)=>{const t=(time-began)/95;material.opacity=Math.max(0,.82*(1-t));if(t<1)requestAnimationFrame(fade);else{scene.remove(tracer);geometry.dispose();material.dispose();}};
      requestAnimationFrame(fade);
      muzzleFlashUntil=performance.now()+58;
    };
    const shoot = () => {
      if ((!touchDeviceRef.current && document.pointerLockElement !== renderer.domElement) || pausedRef.current) return;
      if(matchRoomRef.current?.status==="started"){
        if(ammoRef.current<=0||matchSocketRef.current?.readyState!==WebSocket.OPEN)return;
        recoil=.075;playCombatSound("shot");spawnShotFX();
        matchSocketRef.current.send(JSON.stringify({type:"fire",yaw,weapon:["PH-9","VIPER","SPECTRE","MANTIS","LONGSHOT","BASTION"].indexOf(weaponRef.current)+1}));
        return;
      }
      if(currentAmmo<=0)return;
      currentAmmo--; setAmmo(currentAmmo); recoil = .075;playCombatSound("shot");spawnShotFX();
      const movingSpread=keys.has(readBindings().sprint)?0.018:keys.has(readBindings().crouch)?0.0018:0.006;
      const weaponSpread=weaponRef.current==="LONGSHOT"?.0015:weaponRef.current==="SPECTRE"?.004:weaponRef.current==="BASTION"?.009:.006;
      raycaster.setFromCamera(new THREE.Vector2((Math.random()-.5)*(movingSpread+weaponSpread),(Math.random()-.5)*(movingSpread+weaponSpread)), camera);
      const objects = dummies.filter(d => d.visible && d.userData.team==="ENEMY").flatMap(d => d.children);
      const hit = raycaster.intersectObjects(objects, false)[0];
      if (hit && hit.distance < 65) {
        const target = hit.object.userData.target as TargetDummy | undefined;
        if (target) {
          const headshot = Boolean(hit.object.userData.head);
          const damage=weaponRef.current==="PH-9"?(headshot?100:38):weaponRef.current==="SPECTRE"||weaponRef.current==="LONGSHOT"?(headshot?200:78):weaponRef.current==="BASTION"?(headshot?165:48):weaponRef.current==="MANTIS"?(headshot?125:30):(headshot?145:34);
          target.userData.hp -= damage;
          setHits(v => v + 1);
          setMessage(headshot ? `HEADSHOT  +${damage}` : `IMPACT  +${damage}`);
          if (target.userData.hp <= 0) {
            target.visible=false;killCountRef.current+=1;setKills(v=>v+1);setTeamScore(v=>({...v,ally:v.ally+1}));
            window.setTimeout(()=>{target.userData.hp=100;target.position.set(target.userData.homeX||0,0,target.userData.homeZ||-20);target.visible=true;target.userData.nextShot=performance.now()+1600;},4200);
          }
        } else setMessage("IMPACT");
      } else setMessage("TIR MANQUÉ");
      window.setTimeout(() => setMessage(""), 650);
    };
    mobileShootRef.current=shoot;
    const onMouseDown = (e: MouseEvent) => { if (touchDeviceRef.current) return; const b=readBindings(); if (e.button===b.fire) shoot(); if (e.button===b.aim) { scoped=true; camera.fov=52; camera.updateProjectionMatrix(); } };
    const onMouseUp = (e: MouseEvent) => { if (e.button===readBindings().aim) { scoped=false; camera.fov=76; camera.updateProjectionMatrix(); } };
    const onWheel = (e:WheelEvent) => {
      if (document.pointerLockElement !== renderer.domElement) return;
      const order = ["PH-9","VIPER","SPECTRE","MANTIS","LONGSHOT","BASTION"];
      setWeapon(current => order[(order.indexOf(current) + (e.deltaY > 0 ? 1 : 2)) % order.length]);
    };
    const onContext = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener("click", () => { if (!pausedRef.current) renderer.domElement.requestPointerLock(); });
    const onTouchLook=(event:Event)=>{
      const d=(event as CustomEvent<{dx:number;dy:number}>).detail;
      const binds=readBindings();
      yaw-=d.dx*.0022*binds.sensitivity;
      pitch+=d.dy*.0022*binds.sensitivity*(binds.invertY?1:-1);
      pitch=Math.max(-1.35,Math.min(1.35,pitch));
    };
    window.addEventListener("phantom-touch-look",onTouchLook);
    document.addEventListener("pointerlockchange", onLock);
    document.addEventListener("keydown", onKeyDown); document.addEventListener("keyup", onKeyUp);
    document.addEventListener("mousemove", onMouseMove); document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("mouseup", onMouseUp); document.addEventListener("wheel",onWheel,{passive:true}); renderer.domElement.addEventListener("contextmenu", onContext);

    const resize = () => {
      if (!host) return;
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, touchDeviceRef.current ? 1.1 : lowPowerMode ? 1 : 1.3)*adaptiveScale);
      renderer.setSize(width, height, false);
      composer?.setSize(width,height);
    };
    window.addEventListener("resize", resize);
    const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(host);
    resize();
    const clock = new THREE.Clock();
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), .04);
      // Dynamic resolution responds to sustained frame drops instead of freezing
      // the whole match at an unnecessarily expensive pixel count.
      frameSamples++; frameTimeTotal+=dt;
      if(frameSamples>=30){
        const averageFrame=frameTimeTotal/frameSamples;
        const previousScale=adaptiveScale;
        if(averageFrame>.023)adaptiveScale=Math.max(.62,adaptiveScale-.14);
        else if(averageFrame<.016)adaptiveScale=Math.min(highQualityMode?1:.9,adaptiveScale+.025);
        if(Math.abs(adaptiveScale-previousScale)>.001){
          const width=Math.max(1,host.clientWidth),height=Math.max(1,host.clientHeight);
          const base=Math.min(window.devicePixelRatio,touchDeviceRef.current ? 1 : lowPowerMode ? .95 : 1.2);
          renderer.setPixelRatio(base*adaptiveScale);
          renderer.setSize(width,height,false);
          composer?.setPixelRatio(Math.min(base*adaptiveScale,1.15));
          composer?.setSize(width,height);
        }
        frameSamples=0;frameTimeTotal=0;
      }
      const dustAttribute=ambientDust.geometry.attributes.position as THREE.BufferAttribute;
      const dustArray=dustAttribute.array as Float32Array;
      for(let i=0;i<dustCount;i++){
        dustArray[i*3+1]+=(.035+Math.sin(clock.elapsedTime*.7+dustPhases[i])*.018)*dt;
        dustArray[i*3]+=Math.sin(clock.elapsedTime*.22+dustPhases[i])*.002;
        if(dustArray[i*3+1]>6.2){dustArray[i*3+1]=.35;dustArray[i*3]=(Math.random()-.5)*68;dustArray[i*3+2]=(Math.random()-.5)*68;}
      }
      dustAttribute.needsUpdate=true;
      if(spawnPositionRef.current){const spawn=spawnPositionRef.current;camera.position.set(spawn.x,spawn.y,spawn.z);yaw=spawn.yaw;spawnPositionRef.current=null;}
      const forward = new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
      const right = new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
      const move = new THREE.Vector3();
      const binds=readBindings();
      if (keys.has(binds.forward)) move.add(forward);
      if(touchDeviceRef.current){move.addScaledVector(forward,-touchMoveRef.current.y);move.addScaledVector(right,touchMoveRef.current.x);}
      if (keys.has(binds.back)) move.sub(forward);
      if (keys.has(binds.right)) move.add(right);
      if (keys.has(binds.left)) move.sub(right);
      if (move.lengthSq()) {
        const speed = (keys.has(binds.sprint)||mobileSprintRef.current) ? 8.5 : keys.has(binds.walk) ? 2.8 : keys.has(binds.crouch) ? 2.2 : 5.2;
        move.normalize().multiplyScalar(speed * dt);
        movePlayer(move.x,move.z);
      }
      const eyeHeight = keys.has(binds.crouch) ? 1.15 : 1.7;
      camera.position.x = THREE.MathUtils.clamp(camera.position.x,-29+playerRadius,29-playerRadius);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z,-25+playerRadius,25-playerRadius);
      if ((keys.has(binds.jump)||mobileJumpRef.current) && grounded) { verticalVelocity = 6.3; grounded = false; }
      verticalVelocity -= 17 * dt; camera.position.y += verticalVelocity * dt;
      if (camera.position.y < eyeHeight) { camera.position.y = eyeHeight; verticalVelocity = 0; grounded = true; }
      camera.rotation.order = "YXZ"; camera.rotation.y = yaw; camera.rotation.x = pitch;
      const frameTime=performance.now();
      const isMoving=move.lengthSq()>.0001;
      const isSprinting=(keys.has(binds.sprint)||mobileSprintRef.current)&&isMoving;
      const strafeAmount=THREE.MathUtils.clamp(move.dot(right)*.12,-.12,.12);
      const forwardAmount=THREE.MathUtils.clamp(move.dot(forward)*.12,-.12,.12);
      const walkBob=Math.sin(frameTime*(isSprinting ? .014 : .009))*(isMoving ? (isSprinting ? .026 : .016) : .003);
      const targetFov=isSprinting?81:keys.has(binds.walk)?72:76;
      if(Math.abs(camera.fov-targetFov)>.04){camera.fov=THREE.MathUtils.lerp(camera.fov,targetFov,dt*4.5);camera.updateProjectionMatrix();}
      camera.rotation.z=THREE.MathUtils.lerp(camera.rotation.z,-strafeAmount*.22,dt*7);
      const gestureProgress=Math.max(0,Math.min(1,(frameTime-abilityGestureAt)/abilityGestureDuration));
      const gestureEnvelope=abilityGestureAt?Math.sin(Math.PI*gestureProgress):0;
      const gestureLift=gestureEnvelope*(abilityGestureIndex===2?-.12:-.2);
      const gestureReach=gestureEnvelope*(abilityGestureIndex===3?-.16:-.1);
      const reloadProgress=reloadAnimAt?Math.min(1,(frameTime-reloadAnimAt)/1450):1;
      const reloadEnvelope=reloadAnimAt?Math.sin(Math.PI*reloadProgress):0;
      const swapProgress=weaponSwapAt?Math.min(1,(frameTime-weaponSwapAt)/360):1;
      const swapEnvelope=weaponSwapAt?Math.sin(Math.PI*swapProgress):0;
      gun.position.y=walkBob+gestureLift-reloadEnvelope*.19-swapEnvelope*.055;
      gun.position.z=recoil+gestureReach+Math.abs(strafeAmount)*.12+reloadEnvelope*.2+swapEnvelope*.12;
      gun.rotation.x=THREE.MathUtils.lerp(gun.rotation.x,forwardAmount*.2+(isMoving?-.012:0)+reloadEnvelope*.48+swapEnvelope*.12+recoil*1.7,dt*8);
      gun.rotation.y=THREE.MathUtils.lerp(gun.rotation.y,-strafeAmount*.48+reloadEnvelope*.16,dt*9);
      gun.rotation.z=THREE.MathUtils.lerp(gun.rotation.z,-strafeAmount*.7-reloadEnvelope*.18,dt*8);
      if(reloadProgress>=1)reloadAnimAt=0;
      if(swapProgress>=1)weaponSwapAt=0;
      if(previousWeapon!==weaponRef.current){previousWeapon=weaponRef.current;weaponSwapAt=frameTime;}

      armRig.rotation.x=gestureEnvelope*(abilityGestureIndex===2?-.18:-.34);
      armRig.rotation.z=gestureEnvelope*(abilityGestureIndex===0?-.12:abilityGestureIndex===1?.1:abilityGestureIndex===3?-.08:.04);
      leftArm.rotation.x=gestureEnvelope*-.16;
      rightArm.rotation.x=gestureEnvelope*(abilityGestureIndex===2?-.32:-.22);
      rightArm.rotation.z=gestureEnvelope*.12;
      if(gestureProgress>=1)abilityGestureAt=0;
      recoil = THREE.MathUtils.lerp(recoil,0,dt*12);
      const flashActive=performance.now()<muzzleFlashUntil;muzzleFlash.visible=flashActive;muzzleLight.intensity=flashActive?3.8:0;
      (Object.keys(weaponModels) as Array<keyof typeof weaponModels>).forEach(k=>weaponModels[k].visible=weaponRef.current===k);
      if(touchDeviceRef.current&&mobileFireHeldRef.current&&performance.now()-lastShotAt>180){lastShotAt=performance.now();shoot();}
      const now=performance.now();
const hasClearShot=(from:THREE.Vector3,to:THREE.Vector3)=>{
  const direction=to.clone().sub(from),distance=direction.length();
  if(distance<0.1)return true;
  raycaster.set(from,direction.normalize());
  return !raycaster.intersectObjects(scene.children,true).some(hit=>!hit.object.userData.target&&hit.distance<distance-.7);
};
if(matchRoomRef.current?.status!=="started") dummies.forEach((d,i)=>{
  if(!d.visible)return;
  const enemy=d.userData.team==="ENEMY";
  const target=enemy?camera.position:new THREE.Vector3(0,0,-12);
  const dx=target.x-d.position.x,dz=target.z-d.position.z,dist=Math.hypot(dx,dz),phase=now*.0004+(d.userData.phase||0);
  const headPos=d.position.clone().add(new THREE.Vector3(0,1.45,0));
  const body=d.children[0] as THREE.Mesh,bodyMat=body.material as THREE.MeshStandardMaterial;
  bodyMat.emissive.set(now<(d.userData.flashUntil||0)?"#ffffff":"#000000");
  if(enemy){
    if(dist>9){d.position.x+=dx/(dist||1)*dt*1.45+Math.sin(phase)*dt*.22;d.position.z+=dz/(dist||1)*dt*1.45;}
    else{d.position.x+=Math.sin(phase+i)*dt*.48;d.position.z+=Math.cos(phase+i)*dt*.48;}
    d.rotation.y=Math.atan2(dx,dz);
    if(now>(d.userData.nextAbility||0)){
      d.userData.nextAbility=now+8500+Math.random()*2500;
      const glow=new THREE.PointLight("#ff5968",5,6);glow.position.copy(headPos);scene.add(glow);window.setTimeout(()=>scene.remove(glow),420);
      d.position.x=THREE.MathUtils.clamp(d.position.x+dx/(dist||1)*2.1,-28,28);
      d.position.z=THREE.MathUtils.clamp(d.position.z+dz/(dist||1)*2.1,-24,24);
    }
    if(dist<30&&now>(d.userData.nextShot||0)){
      d.userData.nextShot=now+850+Math.random()*650;
      if(hasClearShot(headPos,camera.position.clone())&&Math.random()<(dist<10?.48:dist<19?.29:.16)){
        setHealth(h=>{
          if(h<=0||!isAlive)return h;
          const next=Math.max(0,h-9);
          if(next===0&&isAlive){
            isAlive=false;setTeamScore(v=>({...v,enemy:v.enemy+1}));
            setMessage("OPÉRATEUR ÉLIMINÉ — RÉAPPARITION");
            window.setTimeout(()=>{isAlive=true;setHealth(100);setMessage("RETOUR AU COMBAT");},2500);
          }
          return next;
        });
      }
    }
  }else{
    const formation=(i-1.5)*3,tx=THREE.MathUtils.clamp(camera.position.x+formation,-26,26),tz=THREE.MathUtils.clamp(camera.position.z+7+(i%2)*2,-22,24);
    d.position.x+=(tx-d.position.x)*Math.min(1,dt*.7);d.position.z+=(tz-d.position.z)*Math.min(1,dt*.7);
    d.rotation.y=Math.atan2(camera.position.x-d.position.x,camera.position.z-d.position.z);
    if(now>(d.userData.nextAbility||0)){
      d.userData.nextAbility=now+10500;
      const pulse=new THREE.PointLight("#36d9e8",4,5);pulse.position.copy(headPos);scene.add(pulse);window.setTimeout(()=>scene.remove(pulse),360);
      if(d.position.distanceTo(camera.position)<6)setHealth(h=>Math.min(100,h+5));
    }
    if(now>(d.userData.nextShot||0)){
      d.userData.nextShot=now+1150+Math.random()*550;
      const foes=dummies.filter(bot=>bot.visible&&bot.userData.team==="ENEMY");
      let foe:TargetDummy|undefined,best=Infinity;
      for(const bot of foes){const distance=d.position.distanceTo(bot.position);if(distance<best){best=distance;foe=bot;}}
      if(foe&&best<32){
        const foeHead=foe.position.clone().add(new THREE.Vector3(0,1.45,0));
        if(hasClearShot(headPos,foeHead)){
          foe.userData.hp-=26;foe.userData.flashUntil=now+170;
          if(foe.userData.hp<=0){
            foe.visible=false;setTeamScore(v=>({...v,ally:v.ally+1}));
            window.setTimeout(()=>{foe!.userData.hp=100;foe!.position.set(foe!.userData.homeX||0,0,foe!.userData.homeZ||-20);foe!.visible=true;foe!.userData.nextShot=performance.now()+900;},4200);
          }
        }
      }
    }
  }
});
      const onlinePlayers=networkPlayersRef.current.filter(p=>p.id!==selfIdRef.current);
      const onlineIds=new Set(onlinePlayers.map(p=>p.id));
      for(const [id,avatar] of remoteAvatars){if(!onlineIds.has(id)){scene.remove(avatar);remoteAvatars.delete(id);}}
      for(const player of onlinePlayers){
        let avatar=remoteAvatars.get(player.id);
        if(!avatar){
          avatar=new THREE.Group();
          const alpha=player.team==="ALPHA";
          const teamColor=alpha?"#31cdbb":"#ff5968";
          const agentName=String(player.agent||"NYX").toUpperCase();
          const agentPalette:Record<string,string>={NYX:"#a58bff",PULSE:"#f4c85d",KAIRO:"#53c9f0",VANTA:"#e0e6f0",RIFT:"#ff8b62",ORACLE:"#77e0a4"};
          const roleColor=agentPalette[agentName]||"#a58bff";
          const armor=operatorMaterial(alpha?"#244c52":"#542d39","armor");
          const armorLight=operatorMaterial(alpha?"#4a7775":"#8c4650","armor");
          const graphite=operatorMaterial("#202a35","armor");
          const fabric=operatorMaterial("#354354","fabric");
          const trim=new THREE.MeshStandardMaterial({color:teamColor,emissive:teamColor,emissiveIntensity:.42,roughness:.38});
          const visor=new THREE.MeshPhysicalMaterial({color:alpha?"#8ce9df":"#ffabb0",emissive:teamColor,emissiveIntensity:.24,metalness:.5,roughness:.16,clearcoat:.8,clearcoatRoughness:.12});
          const roleMaterial=new THREE.MeshStandardMaterial({color:roleColor,emissive:roleColor,emissiveIntensity:.22,metalness:.28,roughness:.38});
          const skin=new THREE.MeshStandardMaterial({color:"#c99c7d",roughness:.86});
          const part=(geometry:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number,rx=0,ry=0,rz=0)=>{
            const shape=geometry instanceof THREE.BoxGeometry?new RoundedBoxGeometry(geometry.parameters.width,geometry.parameters.height,geometry.parameters.depth,3,Math.min(.035,Math.min(geometry.parameters.width,geometry.parameters.height,geometry.parameters.depth)*.16)):geometry;if(shape!==geometry)geometry.dispose();const mesh=new THREE.Mesh(shape,material);mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,rz);mesh.castShadow=true;mesh.receiveShadow=true;avatar!.add(mesh);return mesh;
          };
          // Distinct shoulder-to-hip silhouette with layered armor instead of a single capsule.
          part(new THREE.CapsuleGeometry(.29,.64,5,10),fabric,0,1.18,0);
          part(new THREE.BoxGeometry(.62,.54,.34),armor,0,1.35,-.015);
          part(new THREE.BoxGeometry(.48,.22,.37),armorLight,0,1.55,-.035);
          part(new THREE.BoxGeometry(.34,.3,.055),trim,0,1.34,-.215);
          part(new THREE.BoxGeometry(.25,.09,.045),graphite,0,1.34,-.25);
          part(new THREE.BoxGeometry(.52,.12,.34),graphite,0,.91,0);
          part(new THREE.BoxGeometry(.5,.12,.36),armorLight,0,.79,0);
          // Utility pack and shoulder plates create readable side and rear profiles.
          part(new THREE.BoxGeometry(.42,.52,.2),graphite,0,1.27,.25);
          part(new THREE.BoxGeometry(.34,.32,.12),armorLight,0,1.34,.37);
          for(const side of [-1,1]){
            part(new THREE.SphereGeometry(.19,12,10),armorLight,side*.37,1.52,0,0,0,side*.12);
            part(new THREE.CapsuleGeometry(.115,.3,5,9),fabric,side*.38,1.19,0,0,0,side*.12);
            part(new THREE.CapsuleGeometry(.095,.22,5,8),graphite,side*.38,.91,-.025,0,0,side*.12);
            part(new THREE.BoxGeometry(.19,.2,.24),armor,side*.38,1.4,-.01,0,0,side*.12);
            part(new THREE.BoxGeometry(.2,.11,.25),armorLight,side*.38,1.08,-.035,0,0,side*.12);
            part(new THREE.CapsuleGeometry(.07,.22,4,7),graphite,side*.38,.7,-.02,0,0,side*.12);
            part(new THREE.BoxGeometry(.18,.1,.18),trim,side*.38,.76,-.105,0,0,side*.12);
            part(new THREE.BoxGeometry(.12,.12,.1),graphite,side*.38,.58,-.06);
            part(new THREE.CapsuleGeometry(.105,.43,4,8),graphite,side*.16,.43,0);
            part(new THREE.BoxGeometry(.25,.24,.3),armor,side*.16,.52,-.015,0,0,side*.08);
            part(new THREE.BoxGeometry(.22,.15,.34),armor,side*.16,.16,-.035);
            part(new THREE.BoxGeometry(.13,.12,.12),trim,side*.16,.69,-.04);
            part(new THREE.BoxGeometry(.12,.12,.08),graphite,side*.16,.96,-.2);
            part(new THREE.BoxGeometry(.22,.17,.22),armorLight,side*.16,.28,-.17);
            part(new THREE.BoxGeometry(.16,.07,.2),trim,side*.16,.08,-.1);
          }
          // Helmet, brow, panoramic visor and side comms.
          part(new THREE.SphereGeometry(.255,16,12),graphite,0,2.02,0);
          part(new THREE.SphereGeometry(.22,16,10,0,Math.PI*2,0,Math.PI*.56),armorLight,0,2.08,0);
          part(new THREE.BoxGeometry(.37,.105,.09),graphite,0,2.08,-.205);
          part(new THREE.BoxGeometry(.32,.105,.035),visor,0,2.025,-.247);
          part(new THREE.BoxGeometry(.13,.12,.13),trim,0,1.88,-.08);
          for(const side of [-1,1])part(new THREE.CylinderGeometry(.075,.075,.09,10),armorLight,side*.25,2.02,0,0,0,Math.PI/2);
          part(new THREE.BoxGeometry(.09,.24,.1),skin,0,1.78,-.01);
          // Six original operator identities: role-coded silhouettes, not recolors of one generic soldier.
          if(agentName==="NYX"){
            part(new THREE.ConeGeometry(.095,.34,5),roleMaterial,-.17,2.34,.015,0,0,-.22);
            part(new THREE.ConeGeometry(.095,.34,5),roleMaterial,.17,2.34,.015,0,0,.22);
            part(new THREE.BoxGeometry(.12,.2,.08),graphite,0,1.72,.13);
          }else if(agentName==="PULSE"){
            part(new THREE.CylinderGeometry(.15,.15,.075,16),roleMaterial,-.39,1.52,-.015,0,0,Math.PI/2);
            part(new THREE.CylinderGeometry(.075,.075,.085,12),graphite,-.44,1.52,-.015,0,0,Math.PI/2);
            part(new THREE.BoxGeometry(.19,.12,.08),roleMaterial,0,1.72,-.12);
          }else if(agentName==="KAIRO"){
            part(new THREE.BoxGeometry(.14,.42,.12),roleMaterial,0,2.34,.08,-.24);
            part(new THREE.BoxGeometry(.34,.09,.13),roleMaterial,0,2.2,-.18);
            part(new THREE.BoxGeometry(.12,.26,.1),roleMaterial,.4,1.34,0,0,0,-.25);
          }else if(agentName==="VANTA"){
            const hood=part(new THREE.SphereGeometry(.29,14,10),graphite,0,2.1,.035);
            hood.scale.set(1.12,1.02,1.05);
            part(new THREE.BoxGeometry(.4,.13,.12),roleMaterial,0,1.82,.12);
            part(new THREE.BoxGeometry(.18,.28,.1),graphite,0,1.68,.17);
          }else if(agentName==="RIFT"){
            part(new THREE.ConeGeometry(.1,.42,4),roleMaterial,-.31,1.67,-.03,0,0,.38);
            part(new THREE.ConeGeometry(.1,.42,4),roleMaterial,.31,1.67,-.03,0,0,-.38);
            part(new THREE.BoxGeometry(.16,.3,.1),roleMaterial,0,2.29,.02);
          }else{
            part(new THREE.TorusGeometry(.3,.035,6,20),roleMaterial,0,2.28,0,Math.PI/2,0);
            part(new THREE.SphereGeometry(.09,10,8),roleMaterial,0,2.28,0);
            part(new THREE.BoxGeometry(.18,.3,.1),roleMaterial,0,1.72,.12);
          }
          // Clean graphic tactical kit: harness, chest modules, belt pouches and readable leg armor.
          const strapMat=new THREE.MeshStandardMaterial({color:"#17232d",roughness:.88});
          const buckleMat=new THREE.MeshStandardMaterial({color:"#9aa9a9",metalness:.58,roughness:.34});
          const softRole=new THREE.MeshStandardMaterial({color:roleColor,emissive:roleColor,emissiveIntensity:.12,roughness:.64});
          part(new THREE.BoxGeometry(.095,.58,.055),strapMat,-.205,1.32,-.225,0,0,-.34);
          part(new THREE.BoxGeometry(.095,.58,.055),strapMat,.205,1.32,-.225,0,0,.34);
          part(new THREE.BoxGeometry(.14,.12,.045),buckleMat,0,1.42,-.27);
          for(let pouch=0;pouch<3;pouch++){
            const px=(pouch-1)*.19;
            part(new THREE.BoxGeometry(.15,.19,.12),graphite,px,.99,-.245);
            part(new THREE.BoxGeometry(.12,.035,.025),softRole,px,1.065,-.313);
            part(new THREE.BoxGeometry(.035,.045,.025),buckleMat,px,.94,-.314);
          }
          for(const side of [-1,1]){
            part(new THREE.BoxGeometry(.13,.25,.13),armorLight,side*.23,.47,-.145,0,0,side*.08);
            part(new THREE.BoxGeometry(.16,.12,.2),graphite,side*.23,.34,-.16);
            part(new THREE.BoxGeometry(.19,.12,.25),armorLight,side*.16,.12,-.12);
            part(new THREE.BoxGeometry(.11,.055,.04),softRole,side*.16,.18,-.25);
          }
          // Distinctive backpack profile and compact radio aerial.
          part(new THREE.BoxGeometry(.3,.4,.18),graphite,0,1.32,.39);
          part(new THREE.BoxGeometry(.24,.2,.08),armorLight,0,1.42,.51);
          part(new THREE.CylinderGeometry(.018,.018,.34,6),buckleMat,.19,1.68,.43,0,0,-.12);
          part(new THREE.SphereGeometry(.045,8,6),softRole,.19,1.86,.43);
          // Team ID stripe stays separate from the operator's signature color.
          part(new THREE.BoxGeometry(.08,.38,.035),trim,.25,1.32,-.205);
          part(new THREE.BoxGeometry(.14,.11,.08),roleMaterial,-.22,1.02,-.21);
          part(new THREE.BoxGeometry(.22,.045,.025),roleMaterial,0,1.48,-.235);
          avatar.userData.phase=Math.random()*Math.PI*2;
          avatar.userData.legs=avatar.children.filter((_,i)=>i===14||i===15);
          addTeamOutline(avatar,player);
          scene.add(avatar);remoteAvatars.set(player.id,avatar);applyOperatorAsset(avatar,player);
        }
        const pos=player.position||{x:0,y:0,z:13,yaw:0};
        avatar.visible=player.alive!==false;
        if(!!player.revealed!==!!avatar.userData.phantomRevealed){
          avatar.userData.phantomRevealed=!!player.revealed;
          avatar.traverse((object:any)=>{if(!object.isMesh)return;const materials=Array.isArray(object.material)?object.material:[object.material];for(const material of materials as THREE.Material[]){const mat=material as THREE.Material&{emissive?:THREE.Color;emissiveIntensity?:number;userData:any};if(!mat.userData.phantomRevealSaved&&mat.emissive){mat.userData.phantomRevealSaved={color:mat.emissive.clone(),intensity:mat.emissiveIntensity??0};}if(mat.emissive&&mat.userData.phantomRevealSaved){if(player.revealed){mat.emissive.set("#ffe58b");mat.emissiveIntensity=.85;}else{mat.emissive.copy(mat.userData.phantomRevealSaved.color);mat.emissiveIntensity=mat.userData.phantomRevealSaved.intensity;}}}});
        }
        avatar.position.lerp(new THREE.Vector3(pos.x,0,pos.z),.38);avatar.rotation.y=THREE.MathUtils.lerp(avatar.rotation.y,pos.yaw,.38);
        const phase=performance.now()*.009+(avatar.userData.phase||0);
        const stride=Math.sin(phase)*.045;
        avatar.position.y=player.alive===false?0:Math.abs(stride)*.35;
        avatar.scale.y=1+Math.sin(phase*.42)*.008;
        avatar.rotation.z=Math.sin(phase*.5)*.009;
      }
      if(matchSocketRef.current?.readyState===WebSocket.OPEN&&matchRoomRef.current?.status==="started"&&performance.now()-lastNetworkSend>50){
        lastNetworkSend=performance.now();
        matchSocketRef.current.send(JSON.stringify({type:"player_state",x:camera.position.x,y:camera.position.y,z:camera.position.z,yaw}));
      }
      if(composer)composer.render();else renderer.render(scene,camera);
    };
    // Apply the same material response to the whole battlefield, not just
    // walls: operators, props and first-person weapon parts share the RIVERS grade.
    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (material instanceof THREE.MeshStandardMaterial && material.customProgramCacheKey?.() !== "phantom-cel-v1") {
          applyGraphicLighting(material);
        }
      }
    });
    renderer.shadowMap.needsUpdate = true;
    animate();

    return () => {
      cancelAnimationFrame(raf); resizeObserver?.disconnect(); window.removeEventListener("resize",resize); window.removeEventListener("phantom-touch-look",onTouchLook); mobileShootRef.current=null;
      document.removeEventListener("pointerlockchange",onLock); document.removeEventListener("keydown",onKeyDown);
      document.removeEventListener("keyup",onKeyUp); document.removeEventListener("mousemove",onMouseMove);
      document.removeEventListener("mousedown",onMouseDown); document.removeEventListener("mouseup",onMouseUp); document.removeEventListener("wheel",onWheel);
      renderer.domElement.removeEventListener("contextmenu",onContext);
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
      scene.traverse(obj => { if (obj instanceof THREE.Mesh) { obj.geometry.dispose(); const m=obj.material; if (Array.isArray(m)) m.forEach(v=>v.dispose()); else m.dispose(); } });
      sceneDisposed = true;
      window.clearTimeout(environmentTimer);
      composer?.dispose(); environmentTarget?.dispose(); renderer.dispose(); renderer.domElement.remove();
    };
  }, [mapName, started]);

  const requestGameOrientation=()=>{try{const full=document.documentElement.requestFullscreen?.();const orientation=screen.orientation as ScreenOrientation&{lock?:(v:string)=>Promise<void>};if(orientation.lock)void Promise.resolve(full).then(()=>orientation.lock!("landscape")).catch(()=>{});}catch{}};
  const enter = () => {
    if(touchDeviceRef.current)void requestGameOrientation();
    if(challengeResult){setKills(0);setHits(0);setChallengeResult(null);setAmmo(25);}
    const picked=PHANTOM_LOADING_OPERATORS[Math.floor(Math.random()*PHANTOM_LOADING_OPERATORS.length)];
    setLoadingOperator(picked);setLoadingTip(picked.tip);loadingStartedAtRef.current=Date.now();setLoadingScreen(true);
    setHealth(100);setTeamScore({ally:0,enemy:0});setTimeLeft(300);setPaused(false);
    if(matchSocket?.readyState===WebSocket.OPEN){
      setLaunchPending(true);setMessage("DÉPLOIEMENT EN COURS…");
      sendMatch(matchRoom?{type:"start_game",mode:modeName}:{type:"quick_match",mode:modeName});
    }else{setMatchError("Le serveur de match n'est pas connecté.");setLaunchPending(false);}
  };
  const reset = () => { setHealth(100); setAmmo(25); setHits(0); killCountRef.current=0; setKills(0); setTimeLeft(90); setChallengeResult(null); setPaused(false); setStarted(false); setMessage("CLIQUE SUR ENTRER DANS L'ARÈNE"); };

  const sendMatch=(payload:Record<string,unknown>)=>{setMatchError("");if(matchSocket?.readyState===WebSocket.OPEN)matchSocket.send(JSON.stringify({...payload,name:"OPÉRATEUR",agent,map:mapName}));else setMatchError("Serveur en cours de connexion. Réessaie dans un instant.");};
  return <main className={`game-shell ${isTouchDevice&&isPortrait?"mobile-landscape":""}`}>
    <header className="game-top"><div className="game-brand"><Crosshair size={25}/><span>PROJECT <b>PHANTOM</b><small>COMPETITIVE FPS // 5V5 ONLINE</small></span></div><div className="server-state"><i/> MATCH SERVER <span>EU-WEST / 5V5</span></div></header>
    <section className="game-stage">
      <div className="world" ref={hostRef}/>
      <div className="top-overlay"><div className="map-label"><small>CARTE // {mapName==="PHANTOM CITY"?"01":"02"}</small><b>{mapName}</b><span>ZONE D'ENTRAÎNEMENT</span></div><div className="round-label"><span>{modeName==="SPIKE"?"SPIKE // 5V5":"CLASSIQUE // 5V5"}</span><b>{String(Math.floor(timeLeft/60)).padStart(2,"0")}:{String(timeLeft%60).padStart(2,"0")}</b><small>{teamScore.ally} — {teamScore.enemy} · SCORE ÉQUIPE</small>{modeName==="SPIKE"&&<small>MANCHE {roundNumber} · {attackTeam===selfTeamRef.current?"ATTAQUANT":"DÉFENSEUR"}</small>}</div><div className="score-box"><small>ÉLIMINATIONS</small><b>{String(kills).padStart(2,"0")}</b></div></div>
      {scoreboardOpen&&started&&<div className="scoreboard-overlay"><div className="scoreboard-panel"><div className="scoreboard-heading"><div><small>PROJECT PHANTOM // MATCH LIVE</small><b>TABLEAU DES SCORES</b></div><span>5V5 · {modeName}</span></div><div className="scoreboard-columns"><span>OPÉRATEUR</span><span>ÉQUIPE</span><span>ÉTAT</span></div><div className="scoreboard-teams">{(["ALPHA","BRAVO"] as const).map(team=><section className="scoreboard-team" key={team}><div className={"scoreboard-team-title "+team.toLowerCase()}><b>{team}</b><strong>{teamScore[team==="ALPHA"?(selfTeamRef.current==="ALPHA"?"ally":"enemy"):(selfTeamRef.current==="BRAVO"?"ally":"enemy")]}</strong></div>{networkPlayersRef.current.filter(p=>p.team===team).map(p=><div className={"scoreboard-player "+(p.id===selfIdRef.current?"self":"")} key={p.id}><b>{p.name}{p.id===selfIdRef.current?" · VOUS":""}</b><span>{p.bot?"IA": "JOUEUR"}</span><span>{p.alive===false?"ÉLIMINÉ":`${p.hp??100} PV`}</span></div>)}</section>)}</div><div className="scoreboard-foot">MAINTENIR <kbd>TAB</kbd> POUR AFFICHER · RELÂCHER POUR FERMER</div></div></div>}
      {started&&modeName==="SPIKE"&&<div className="spike-objective-hud"><b>{spikeInfo?.planted?`SPIKE POSÉE · SITE ${spikeInfo.site}`:"SPIKE · SITE A / B"}</b><span>{spikeInfo?.defusing?"DÉSAMORÇAGE EN COURS":spikeInfo?.planted?`EXPLOSION DANS ${Math.max(0,Math.ceil((spikeInfo.explodeAt-Date.now())/1000))} S`:"ALPHA : G POUR POSER · BRAVO : G POUR DÉSAMORCER"}</span></div>}
      {started&&modeName==="SPIKE"&&matchPhase==="buy"&&<div className="buy-phase-panel"><div className="buy-phase-heading"><div><small>PHANTOM ARMORY // PHASE DE PRÉPARATION</small><b>CHOISISSEZ VOTRE ÉQUIPEMENT</b></div><strong>{buyRemaining}s</strong></div><div className="buy-credit-line"><span>CRÉDITS DISPONIBLES</span><b>{credits.toLocaleString("fr-FR")} CR</b></div><div className="buy-weapon-grid">{([{name:"PH-9",cost:0,tag:"PISTOLET"},{name:"VIPER",cost:1600,tag:"MITRAILLETTE"},{name:"MANTIS",cost:2900,tag:"FUSIL"},{name:"SPECTRE",cost:2900,tag:"FUSIL"},{name:"BASTION",cost:3200,tag:"MITRAILLEUSE"},{name:"LONGSHOT",cost:4700,tag:"SNIPER"}] as const).map(item=><button key={item.name} className={"buy-weapon "+(weapon===item.name?"selected":"")} disabled={credits<item.cost||matchSocket?.readyState!==WebSocket.OPEN} onClick={()=>matchSocketRef.current?.send(JSON.stringify({type:"buy",weapon:item.name}))}><b>{item.name}</b><span>{item.tag}</span><strong>{item.cost===0?"GRATUIT":item.cost.toLocaleString("fr-FR")+" CR"}</strong>{weapon===item.name&&<i>ÉQUIPÉ</i>}</button>)}</div><div className="buy-armor-grid"><button disabled={credits<400||matchSocket?.readyState!==WebSocket.OPEN} onClick={()=>matchSocketRef.current?.send(JSON.stringify({type:"buy_armor",tier:"light"}))}><b>ARMURE LÉGÈRE</b><span>25 POINTS DE PROTECTION</span><strong>400 CR</strong></button><button disabled={credits<1000||matchSocket?.readyState!==WebSocket.OPEN} onClick={()=>matchSocketRef.current?.send(JSON.stringify({type:"buy_armor",tier:"heavy"}))}><b>ARMURE LOURDE</b><span>50 POINTS DE PROTECTION</span><strong>1 000 CR</strong></button></div><small className="buy-phase-foot">VICTOIRE +3 000 · DÉFAITE +1 900 / 2 400 / 2 900 · ÉLIMINATION +200 · SPIKE POSÉE +300</small></div>}
      <div className="center-reticle"><i/><b/><i/><em/></div>
      {message && <div className="game-message">{message}</div>}
      {abilityPulse&&<div className="ability-activation" style={{"--ability-accent":abilityPulse.accent} as React.CSSProperties} aria-live="polite"><small>COMPÉTENCE DÉPLOYÉE</small><b>{abilityPulse.name}</b></div>}
      {!started && <div className="start-screen lobby-screen"><aside className="lobby-rail"><div className="lobby-mark">PH<span>•</span></div>{(["ACCUEIL","AGENTS","CARRIÈRE"] as const).map(tab=><button key={tab} className={"lobby-rail-item "+(lobbyTab===tab?"active":"")} onClick={()=>setLobbyTab(tab)}>{tab}</button>)}<div className="lobby-rail-bottom">BUILD 0.5</div></aside><div className="start-card lobby-card"><div className="lobby-topline"><div><div className="eyebrow">CENTRE DE COMMANDEMENT // EU-WEST</div><div className="lobby-status"><i/> {matchRoom?`SALON ${matchRoom.code} · ${matchRoom.players.length}/10`:"5V5 EN LIGNE · REMPLACEMENT IA"}</div></div><div className="lobby-avatar">OP<span>01</span></div></div><h1>PRÉPARE TON<br/><span>OPÉRATION.</span></h1><p>{lobbyTab==="ACCUEIL"?"Choisis ton terrain et prépare ton opération.":lobbyTab==="AGENTS"?"Sélectionne ton opérateur et son style de combat.":"Consulte les performances de cette session locale."}</p>{lobbyTab==="ACCUEIL"&&<div className="map-select"><button className={mapName==="PHANTOM CITY"?"selected":""} onClick={()=>setMapName("PHANTOM CITY")}><b>01 // PHANTOM CITY</b><small>QUARTIER URBAIN</small></button><button className={mapName==="NEON YARD"?"selected":""} onClick={()=>setMapName("NEON YARD")}><b>02 // NEON YARD</b><small>ZONE INDUSTRIELLE</small></button></div>}{(lobbyTab==="ACCUEIL"||lobbyTab==="AGENTS")&&<div className="agent-roster"><div className="agent-roster-head"><b>ROSTER PHANTOM</b><span>{PHANTOM_LOADING_OPERATORS.length} OPÉRATEURS · 4 RÔLES</span></div><div className="agent-select">{PHANTOM_LOADING_OPERATORS.map((op,index)=><button key={op.name} style={{"--agent-accent":op.accent} as React.CSSProperties} className={agent===op.name?"selected":""} onClick={()=>setAgent(op.name)}><b><small>{String(index+1).padStart(2,"0")}</small>{op.name}</b><span>{op.role}</span><small>{op.title}</small></button>)}</div><div className="agent-dossier"><div><b>{PHANTOM_LOADING_OPERATORS.find(op=>op.name===agent)?.name}</b><span>{PHANTOM_LOADING_OPERATORS.find(op=>op.name===agent)?.role}</span></div><p>{PHANTOM_LOADING_OPERATORS.find(op=>op.name===agent)?.bio}</p><small>CONSEIL : {PHANTOM_LOADING_OPERATORS.find(op=>op.name===agent)?.tip}</small><div>{PHANTOM_LOADING_OPERATORS.find(op=>op.name===agent)?.abilities.map(([key,desc])=><span key={key}><b>{key}</b> {desc}</span>)}</div></div></div>}{lobbyTab==="CARRIÈRE"&&<div className="lobby-content-panel career-grid"><div><small>ÉLIMINATIONS</small><b>{kills}</b></div><div><small>IMPACTS</small><b>{hits}</b></div><div><small>AGENT ACTUEL</small><b>{agent}</b></div><div><small>CARTE SÉLECTIONNÉE</small><b>{mapName}</b></div><p>Statistiques locales à cette session. Profil classé et progression en ligne non activés.</p></div>}{lobbyTab==="ACCUEIL"&&<div className="matchmaking-panel"><div className="matchmaking-head"><b>GROUPE EN LIGNE</b><span><i/> {matchStatus}</span></div><div className="matchmaking-actions"><button onClick={()=>sendMatch({type:"create_room"})}>CRÉER UN SALON</button><input aria-label="Code salon" placeholder="CODE" maxLength={5} value={joinCode} onChange={e=>setJoinCode(e.target.value.toUpperCase())}/><button onClick={()=>sendMatch({type:"join_room",code:joinCode})} disabled={joinCode.trim().length!==5}>REJOINDRE</button></div>{matchRoom&&<div className="matchmaking-room"><b>SALON {matchRoom.code} · {matchRoom.players.length}/10</b><div>{matchRoom.players.map(p=><span key={p.id}>{p.name} · {p.agent} · {p.team||"EN ATTENTE"}{p.bot?" · IA":""}{p.leader?" ★":""}</span>)}</div><button onClick={()=>sendMatch({type:"leave"})}>QUITTER LE SALON</button></div>}{matchError&&<small className="matchmaking-error">{matchError}</small>}</div>}{lobbyTab==="ACCUEIL"&&<><div className="mode-select"><button className={modeName==="CLASSIQUE 5V5"?"selected":""} onClick={()=>setModeName("CLASSIQUE 5V5")}><b>CLASSIQUE 5V5</b><small>ÉLIMINATION · 5 MIN</small></button><button className={modeName==="SPIKE"?"selected":""} onClick={()=>setModeName("SPIKE")}><b>SPIKE // POSE & DÉSAMORÇAGE</b><small>OBJECTIF · SITES A / B</small></button></div><div className="lobby-queue"><div><small>MODE SÉLECTIONNÉ</small><b>{modeName}</b><span>10 PLACES · DEUX ÉQUIPES DE 5 · LES PLACES LIBRES SONT COMPLÉTÉES PAR DES BOTS.</span></div><div className="lobby-party"><b>5 / 5</b><span>PAR ÉQUIPE</span></div></div></>}<button className="enter-button" onClick={enter}>LANCER LE 5V5 <span>→</span></button><div className="start-foot">SERVEUR DISPONIBLE <i/> 10 COMBATTANTS <i/> 2 CARTES</div></div></div>}
      {loadingScreen&&<div className="operator-loading" role="status" aria-live="polite">
        <div className="loading-topbar"><b>PROJECT <span>PHANTOM</span></b><small>PROTOCOLE DE DÉPLOIEMENT // EU-WEST</small></div>
        <div className="loading-content">
          <div className="loading-art" style={{"--operator-accent":loadingOperator.accent} as React.CSSProperties}>
            <div className="loading-art-grid"/>
            <div className="loading-art-index">PH / 0{PHANTOM_LOADING_OPERATORS.findIndex(o=>o.name===loadingOperator.name)+1}</div>
            <svg viewBox="0 0 520 620" role="img" aria-label={`Portrait tactique de ${loadingOperator.name}`}>
              <defs>
                <linearGradient id="opArmor" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#82909a"/><stop offset=".28" stopColor="#3a4b59"/><stop offset=".72" stopColor="#172531"/><stop offset="1" stopColor="#09121c"/></linearGradient>
                <linearGradient id="opPlate" x1="0" y1="0" x2="0.9" y2="1"><stop stopColor="#607382"/><stop offset=".45" stopColor="#263744"/><stop offset="1" stopColor="#101b25"/></linearGradient>
                <linearGradient id="opVisor" x1="0" y1="0" x2="1" y2="1"><stop stopColor={loadingOperator.accent} stopOpacity=".25"/><stop offset=".5" stopColor={loadingOperator.accent} stopOpacity=".95"/><stop offset="1" stopColor="#d8f6ff" stopOpacity=".55"/></linearGradient>
                <radialGradient id="opGlow"><stop stopColor={loadingOperator.accent} stopOpacity=".62"/><stop offset=".55" stopColor={loadingOperator.accent} stopOpacity=".16"/><stop offset="1" stopColor={loadingOperator.accent} stopOpacity="0"/></radialGradient>
                <linearGradient id="opMetal" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#15222d"/><stop offset=".5" stopColor="#a9bac2"/><stop offset="1" stopColor="#1a2934"/></linearGradient>
              </defs>
              <ellipse cx="260" cy="300" rx="245" ry="285" fill="url(#opGlow)"/>
              <path d="M25 620 42 514Q53 435 127 402l73-29h120l73 29q74 33 85 112l17 106Z" fill="url(#opArmor)" stroke="#8194a0" strokeWidth="5"/>
              <path d="m55 510 92-79 54 28-31 161H47Zm410 0-92-79-54 28 31 161h123Z" fill="#243542" stroke="#718491" strokeWidth="5"/>
              <path d="m76 511 72-55 27 19-40 54-58 20Zm368 0-72-55-27 19 40 54 58 20Z" fill={loadingOperator.accent} opacity=".82"/>
              <path d="m166 412 55-36 39 38 39-38 55 36-25 208H191Z" fill="url(#opPlate)" stroke="#9aabb4" strokeWidth="4"/>
              <path d="m214 389 46 32 46-32-14 74-32 31-32-31Z" fill="#0b1721" stroke={loadingOperator.accent} strokeWidth="4"/>
              <path d="m233 498 27 18 27-18 17 122h-88Z" fill="#111f2a" stroke="#70828d" strokeWidth="3"/>
              <path d="M181 164Q183 55 260 48q78 7 79 116l-13 139q-15 69-66 80-51-11-66-80Z" fill="url(#opArmor)" stroke="#9aabb4" strokeWidth="5"/>
              <path d="M168 176Q142 64 260 25q118 39 92 151l-28-25-18-70-46-21-46 21-18 70Z" fill="#101c27" stroke="#a9b8c0" strokeWidth="7"/>
              <path d="m185 177 27-68 48-22 48 22 27 68-21 54q-54 29-108 0Z" fill="#172733" stroke="#71838e" strokeWidth="4"/>
              <path d="m193 184 59-18 16 2 59 16-14 52-55 17-55-17Z" fill="#07131e" stroke={loadingOperator.accent} strokeWidth="5"/>
              <path d="m202 193 48-12 8 2-6 34-44 8Zm116 0-48-12-8 2 6 34 44 8Z" fill="url(#opVisor)"/>
              <path d="m254 217 12 0-6 35Z" fill="#d9e7e8" opacity=".8"/>
              <path d="M197 273q63 33 126 0l-12 68-51 35-51-35Z" fill="#1c2b36" stroke="#71838e" strokeWidth="4"/>
              <path d="m215 290 45 21 45-21-10 42-35 22-35-22Z" fill="#0b1721"/>
              <path d="M177 143 139 117l-12 34 42 34m174-42 38-26 12 34-42 34" fill="none" stroke="url(#opMetal)" strokeWidth="12" strokeLinecap="round"/>
              <path d="M260 28V8m-10 12h20" stroke={loadingOperator.accent} strokeWidth="5"/><circle cx="260" cy="7" r="7" fill={loadingOperator.accent}/>
              <path d="M91 566h74m190 0h74M119 590h54m174 0h54" stroke="#b6c4ca" strokeOpacity=".65" strokeWidth="4"/>
              <path d="M260 432v44m-18-22h36" stroke={loadingOperator.accent} strokeWidth="5" opacity=".9"/>
              <path d="M90 390 42 430m388-40 48 40" stroke={loadingOperator.accent} strokeWidth="3" opacity=".7"/>
              <circle cx="145" cy="475" r="7" fill={loadingOperator.accent}/><circle cx="375" cy="475" r="7" fill={loadingOperator.accent}/>
            </svg>
            <div className="loading-art-name">{loadingOperator.name}</div>
          </div>
          <div className="loading-brief">
            <div className="loading-eyebrow">DOSSIER OPÉRATEUR // SÉLECTION ALÉATOIRE</div>
            <div className="loading-role">{loadingOperator.role}</div>
            <h2>{loadingOperator.name}</h2><h3>{loadingOperator.title}</h3>
            <p>{loadingOperator.bio}</p>
            <div className="loading-tip"><small>CONSEIL TACTIQUE</small><b>{loadingTip}</b></div>
            <div className="loading-fact"><small>À SAVOIR</small><span>{loadingOperator.fact}</span></div><div className="loading-abilities"><small>CAPACITÉS DE L'OPÉRATEUR</small>{loadingOperator.abilities.map(([key,description])=><div key={key}><b>{key}</b><span>{description}</span></div>)}</div>
          </div>
        </div>
        <div className="loading-bottom"><div><b>{mapName}</b><span>{modeName} // 5 CONTRE 5</span></div><div className="loading-progress"><i/></div><small>{launchPending?"CONNEXION AU SERVEUR…":"PRÉPARATION DU TERRAIN…"}</small></div>
      </div>}{started && !locked && !paused && !isTouchDevice && <div className="unlock-hint"><Crosshair size={20}/> CLIQUE DANS L'ARÈNE POUR PRENDRE LE CONTRÔLE</div>}
      {started && isTouchDevice && !paused && <div className="mobile-controls" onContextMenu={e=>e.preventDefault()}>
        <div className="look-zone" onPointerDown={e=>{touchLookRef.current={id:e.pointerId,x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId);}} onPointerMove={e=>{const p=touchLookRef.current;if(p.id!==e.pointerId)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;window.dispatchEvent(new CustomEvent("phantom-touch-look",{detail:{dx,dy}}));}} onPointerUp={()=>{touchLookRef.current.id=null;}}/>
        <div className="mobile-joystick" onPointerDown={e=>{if(joystickPointerRef.current!==null)return;e.preventDefault();joystickPointerRef.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);const r=e.currentTarget.getBoundingClientRect();touchMoveRef.current={x:Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/(r.width*.34))),y:Math.max(-1,Math.min(1,(e.clientY-r.top-r.height/2)/(r.height*.34)))};}} onPointerMove={e=>{if(joystickPointerRef.current!==e.pointerId)return;const r=e.currentTarget.getBoundingClientRect();touchMoveRef.current={x:Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/(r.width*.34))),y:Math.max(-1,Math.min(1,(e.clientY-r.top-r.height/2)/(r.height*.34)))};}} onPointerUp={e=>{if(joystickPointerRef.current!==e.pointerId)return;joystickPointerRef.current=null;touchMoveRef.current={x:0,y:0};}} onPointerCancel={e=>{if(joystickPointerRef.current!==e.pointerId)return;joystickPointerRef.current=null;touchMoveRef.current={x:0,y:0};}} onLostPointerCapture={e=>{if(joystickPointerRef.current!==e.pointerId)return;joystickPointerRef.current=null;touchMoveRef.current={x:0,y:0};}}><span/></div>
        <div className="mobile-action-stack"><button className="mobile-fire" onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);mobileFireHeldRef.current=true;mobileShootRef.current?.();}} onPointerUp={()=>mobileFireHeldRef.current=false} onPointerCancel={()=>mobileFireHeldRef.current=false} onLostPointerCapture={()=>mobileFireHeldRef.current=false}>TIR</button><button onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);mobileJumpRef.current=true;}} onPointerUp={()=>mobileJumpRef.current=false} onPointerCancel={()=>mobileJumpRef.current=false} onLostPointerCapture={()=>mobileJumpRef.current=false}>SAUT</button><button onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);mobileSprintRef.current=true;}} onPointerUp={()=>mobileSprintRef.current=false} onPointerCancel={()=>mobileSprintRef.current=false} onLostPointerCapture={()=>mobileSprintRef.current=false}>SPRINT</button><button onClick={()=>setWeapon(v=>{const a=["PH-9","VIPER","SPECTRE","MANTIS","LONGSHOT","BASTION"];return a[(a.indexOf(v)+1)%a.length];})}>ARME</button><button onClick={()=>{const e=new KeyboardEvent("keydown",{code:readBindings().reload});document.dispatchEvent(e);}}>RECH.</button></div>
        <div className="mobile-ability-row">{(["ability1","ability2","ability3","ability4"] as const).map(key=>{const code=readBindings()[key];return <button key={key} onClick={()=>document.dispatchEvent(new KeyboardEvent("keydown",{code}))}>{bindingLabel(code)}</button>;})}</div>
      </div>}

      {paused && <div className="pause-screen"><div className="pause-card"><div className="eyebrow">{challengeResult?"RÉSULTAT DU DÉFI":"SESSION EN PAUSE"}</div><h2>{challengeResult||"PAUSE"}</h2><p>{challengeResult?`${kills} éliminations — ${hits} impacts — ${String(Math.floor(timeLeft/60)).padStart(2,"0")}:${String(timeLeft%60).padStart(2,"0")} restantes`:"La zone d’entraînement t’attend."}</p><button className="enter-button" onClick={enter}>{challengeResult?"RECOMMENCER LE DÉFI":"REPRENDRE"} <span>→</span></button><button className="text-button" onClick={reset}>QUITTER LA SESSION</button></div></div>}
      {started&&<div className="match-hud-layer">
      <div className="left-stats"><div className="stat"><small>AGENT</small><b>{agent}</b><span>{agent==="NYX"?"CONTRÔLE":agent==="PULSE"?"INITIATEUR":"DUELLISTE"}</span></div><div className="health"><div><span>PV</span><b>{health}</b>{shield>0&&<small className="shield-value">+{shield} BOUCLIER</small>}</div><i><em style={{width:health+"%"}}/></i>{shield>0&&<i className="shield-bar"><em style={{width:Math.min(100,shield/60*100)+"%"}}/></i>}</div></div>
      <div className="right-stats"><div className="weapon-name"><small>ARME ÉQUIPÉE</small><b>{weapon}</b><span>{weapon==="PH-9"?"PISTOLET":weapon==="SPECTRE"?"FUSIL DE PRÉCISION":"FUSIL D'ASSAUT"}</span></div><div className="ammo"><b>{ammo}</b><span>/ {maxAmmo}</span><small>MUNITIONS</small></div></div>
      <div className="bottom-hud"><div className="hud-hint"><kbd>{bindingLabel(readBindings().forward)}</kbd><kbd>{bindingLabel(readBindings().left)}</kbd><kbd>{bindingLabel(readBindings().back)}</kbd><kbd>{bindingLabel(readBindings().right)}</kbd> <span>DÉPLACEMENT</span><kbd>{bindingLabel(readBindings().sprint)}</kbd><span>COURIR</span><kbd>{bindingLabel(readBindings().jump)}</kbd><span>SAUT</span></div><div className="hit-counter"><Target size={15}/> IMPACTS <b>{hits}</b></div><div className="ability-hud">{(["ability1","ability2","ability3","ability4"] as const).map((key,i)=>{const skill=PHANTOM_LOADING_OPERATORS.find(op=>op.name===agent)?.abilities[i]?.[0]||["SIGNATURE","TACTIQUE","MOBILITÉ","ULTIME"][i];return <div className="ability-key" key={key} title={PHANTOM_LOADING_OPERATORS.find(op=>op.name===agent)?.abilities[i]?.[1]||"Capacité opérateur"}><kbd>{bindingLabel(readBindings()[key])}</kbd><span className="ability-name">{skill.split(" · ")[1]||skill}</span>{abilityReadyAt[i]>Date.now()&&<small>{Math.ceil((abilityReadyAt[i]-Date.now())/1000)}s</small>}</div>;})}<span>POUVOIRS</span></div><div className="hud-hint"><kbd>CLIC G.</kbd><span>TIRER</span><kbd>CLIC D.</kbd><span>VISER</span><kbd>R</kbd><span>RECHARGER</span></div>
      </div></div>}
    </section>
    {showControls && <ControlsPanel onClose={()=>setShowControls(false)}/>}
    <footer className="game-footer"><span>PROJECT PHANTOM <b>●</b> BUILD 0.3.0</span><span>PROTOCOLE D'ENTRAÎNEMENT ACTIF</span><button onClick={()=>setShowControls(true)}>COMMANDES</button><button onClick={()=>setPaused(true)}><X size={14}/> MENU</button></footer>
  </main>;
}

export default App;
