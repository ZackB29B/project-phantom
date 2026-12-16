import { useEffect, useMemo, useState } from "react";
import { Crosshair, Volume2, Monitor, Keyboard, RotateCcw, Save, ChevronRight, Shield, Gamepad2, MousePointer2 } from "lucide-react";

type Tab = "Touches" | "Sensibilité" | "Audio" | "Vidéo";
type Binding = { id: string; label: string; group: string; key: string };
const initialBindings: Binding[] = [
  {id:"forward",label:"Avancer",group:"Déplacements",key:"Z"},
  {id:"back",label:"Reculer",group:"Déplacements",key:"S"},
  {id:"left",label:"Aller à gauche",group:"Déplacements",key:"Q"},
  {id:"right",label:"Aller à droite",group:"Déplacements",key:"D"},
  {id:"jump",label:"Sauter",group:"Déplacements",key:"Espace"},
  {id:"walk",label:"Marcher",group:"Déplacements",key:"Alt gauche"},
  {id:"sprint",label:"Courir",group:"Déplacements",key:"Maj gauche"},
  {id:"crouch",label:"S'accroupir",group:"Déplacements",key:"Ctrl gauche"},
  {id:"fire",label:"Tirer",group:"Combat",key:"Clic gauche"},
  {id:"aim",label:"Viser",group:"Combat",key:"Clic droit"},
  {id:"reload",label:"Recharger",group:"Combat",key:"R"},
  {id:"previous",label:"Arme précédente",group:"Combat",key:"Molette bas"},
  {id:"next",label:"Arme suivante",group:"Combat",key:"Molette haut"},
  {id:"weapon1",label:"Arme 1",group:"Combat",key:"1"},
  {id:"weapon2",label:"Arme 2",group:"Combat",key:"2"},
  {id:"weapon3",label:"Arme 3",group:"Combat",key:"3"},
  {id:"skill1",label:"Compétence 1",group:"Compétences",key:"C"},
  {id:"skill2",label:"Compétence 2",group:"Compétences",key:"E"},
  {id:"skill3",label:"Compétence 3",group:"Compétences",key:"X"},
  {id:"ultimate",label:"Compétence ultime",group:"Compétences",key:"F"},
  {id:"score",label:"Afficher le tableau des scores",group:"Autres",key:"Tab"},
  {id:"pause",label:"Menu pause",group:"Autres",key:"Échap"},
  {id:"interact",label:"Interagir",group:"Autres",key:"G"}
];
const storageKey = "phantom-settings-v1";
const prettyKey = (e: KeyboardEvent) => {
  const names: Record<string,string> = { " ":"Espace", Escape:"Échap", Tab:"Tab", Shift:"Maj", Control:"Ctrl", Alt:"Alt", ArrowUp:"Flèche haut", ArrowDown:"Flèche bas", ArrowLeft:"Flèche gauche", ArrowRight:"Flèche droite", Backspace:"Retour arrière", Enter:"Entrée" };
  if (["Shift","Control","Alt","Meta"].includes(e.key)) return null;
  return names[e.key] ?? (e.key.length === 1 ? e.key.toUpperCase() : e.key);
};
function App() {
  const [tab,setTab] = useState<Tab>("Touches");
  const [bindings,setBindings] = useState<Binding[]>(() => { try { const s=localStorage.getItem(storageKey); return s ? {...JSON.parse(s), bindings: undefined}.bindings ?? JSON.parse(s).bindings ?? initialBindings : initialBindings; } catch { return initialBindings; } });
  const [capturing,setCapturing] = useState<string|null>(null);
  const [notice,setNotice] = useState("");
  const [sensitivity,setSensitivity] = useState(50);
  const [scope,setScope] = useState(42);
  const [invert,setInvert] = useState(false);
  const [volume,setVolume] = useState(70);
  const [quality,setQuality] = useState("Élevée");
  const [crosshair,setCrosshair] = useState("Classique");
  const [saved,setSaved] = useState(false);
  const groups = useMemo(() => [...new Set(bindings.map(b=>b.group))], [bindings]);

  useEffect(() => {
    if (!capturing) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault(); e.stopPropagation();
      const key=prettyKey(e); if (!key) return;
      const conflict=bindings.find(b=>b.key.toLowerCase()===key.toLowerCase() && b.id!==capturing);
      if (conflict) { setNotice(`Cette touche est déjà utilisée pour « ${conflict.label} ».`); setCapturing(null); return; }
      setBindings(old=>old.map(b=>b.id===capturing?{...b,key}:b)); setNotice("Touche modifiée."); setCapturing(null); setSaved(false);
    };
    window.addEventListener("keydown",onKey,true);
    return () => window.removeEventListener("keydown",onKey,true);
  },[capturing,bindings]);

  const save = () => {
    const settings={bindings,sensitivity,scope,invert,volume,quality,crosshair};
    localStorage.setItem(storageKey,JSON.stringify(settings)); setSaved(true); setNotice("Paramètres enregistrés sur cet appareil.");
  };
  const reset = () => { setBindings(initialBindings); setSensitivity(50); setScope(42); setInvert(false); setVolume(70); setQuality("Élevée"); setCrosshair("Classique"); setSaved(false); setNotice("Valeurs par défaut restaurées. Pense à enregistrer."); };
  const tabs: {name:Tab;icon:typeof Keyboard}[]=[{name:"Touches",icon:Keyboard},{name:"Sensibilité",icon:Crosshair},{name:"Audio",icon:Volume2},{name:"Vidéo",icon:Monitor}];

  return <main className="shell">
    <header className="topbar"><div className="brand"><div className="brand-mark"><Crosshair size={22}/></div><div><b>PROJECT <span>PHANTOM</span></b><small>TACTICAL TRAINING CLIENT</small></div></div><div className="top-right"><span className="online-dot"/> ALPHA 0.1 <span className="divider"/> <Shield size={15}/> CONFIGURATION</div></header>
    <section className="hero"><div className="eyebrow">SYSTÈME / PRÉFÉRENCES</div><h1>PARAMÈTRES</h1><p>Configure ton équipement. Trouve tes réglages. Prends l'avantage.</p></section>
    <div className="layout">
      <aside className="sidebar"><div className="side-label">CONFIGURATION</div>{tabs.map(({name,icon:Icon})=><button key={name} className={tab===name?"nav active":"nav"} onClick={()=>setTab(name)}><Icon size={18}/>{name}<ChevronRight size={15} className="chevron"/></button>)}<div className="side-foot"><Gamepad2 size={18}/><span>PROFIL LOCAL<small>Paramètres de cet appareil</small></span></div></aside>
      <section className="panel">
        <div className="panel-head"><div><div className="eyebrow">PERSONNALISATION</div><h2>{tab}</h2></div><span className="tag">LOCAL / CLIENT</span></div>
        {tab==="Touches" && <><div className="hint"><MousePointer2 size={17}/> Sélectionne une commande puis appuie sur la nouvelle touche à utiliser. Les doublons sont refusés.</div>{groups.map(group=><div className="key-group" key={group}><h3>{group}</h3>{bindings.filter(b=>b.group===group).map(b=><div className="key-row" key={b.id}><span>{b.label}</span><button className={capturing===b.id?"key waiting":"key"} onClick={()=>{setCapturing(b.id);setNotice("Appuie sur une touche… (Échap pour annuler)");}}>{capturing===b.id?"APPUI…":b.key}</button></div>)}</div>)}</>}
        {tab==="Sensibilité" && <div className="settings-block"><Setting label="Sensibilité générale" value={sensitivity} unit="%" onChange={setSensitivity}/><Setting label="Sensibilité en visée" value={scope} unit="%" onChange={setScope}/><div className="toggle-row"><div><b>Inverser l'axe vertical</b><small>Inverse le mouvement vertical de la souris.</small></div><button className={invert?"toggle on":"toggle"} onClick={()=>setInvert(!invert)}><i/></button></div></div>}
        {tab==="Audio" && <div className="settings-block"><Setting label="Volume général" value={volume} unit="%" onChange={setVolume}/><p className="muted">Les réglages audio seront appliqués aux sons du jeu lorsqu'ils seront intégrés.</p></div>}
        {tab==="Vidéo" && <div className="settings-block"><div className="select-row"><div><b>Qualité graphique</b><small>Choisis le niveau de détails.</small></div><select value={quality} onChange={e=>{setQuality(e.target.value);setSaved(false)}}>{["Faible","Moyenne","Élevée","Ultra"].map(x=><option key={x}>{x}</option>)}</select></div><div className="select-row"><div><b>Style du viseur</b><small>Apparence du réticule en jeu.</small></div><select value={crosshair} onChange={e=>{setCrosshair(e.target.value);setSaved(false)}}>{["Classique","Point","Croix fine"].map(x=><option key={x}>{x}</option>)}</select></div><div className="crosshair-preview"><span className={"reticle "+(crosshair==="Point"?"dot":crosshair==="Croix fine"?"thin":"")}/><small>APERÇU DU VISEUR</small></div></div>}
        <div className="feedback" aria-live="polite">{notice}</div>
        <footer className="actions"><button className="reset" onClick={reset}><RotateCcw size={16}/> Réinitialiser</button><button className="save" onClick={save}><Save size={16}/> Enregistrer les paramètres</button></footer>
      </section>
    </div>
    <footer className="page-foot">PROJECT PHANTOM <span>—</span> BUILD ALPHA 0.1 <span>—</span> WEB CLIENT</footer>
  </main>;
}
function Setting({label,value,unit,onChange}:{label:string;value:number;unit:string;onChange:(n:number)=>void}) { return <div className="range-row"><div className="range-label"><b>{label}</b><strong>{value}{unit}</strong></div><input type="range" min="0" max="100" value={value} onChange={e=>onChange(Number(e.target.value))}/></div>; }
export default App;