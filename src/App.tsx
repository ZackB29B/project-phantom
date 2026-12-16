import { useEffect, useMemo, useState } from "react";
import { Crosshair, Volume2, Monitor, Keyboard, RotateCcw, Save, ChevronRight, Shield, Gamepad2, MousePointer2 } from "lucide-react";

type Tab = "Touches" | "Sensibilité" | "Audio" | "Vidéo";
type Binding = { id: string; label: string; group: string; key: string };
type Settings = { bindings: Binding[]; sensitivity: number; scope: number; invert: boolean; volume: number; quality: string; crosshair: string };
const STORAGE_KEY = "phantom-settings-v1";

const DEFAULT_BINDINGS: Binding[] = [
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
  {id:"score",label:"Tableau des scores",group:"Autres",key:"Tab"},
  {id:"pause",label:"Menu pause",group:"Autres",key:"Échap"},
  {id:"interact",label:"Interagir",group:"Autres",key:"G"}
];

const DEFAULT_SETTINGS: Settings = { bindings: DEFAULT_BINDINGS, sensitivity: 50, scope: 42, invert: false, volume: 70, quality: "Élevée", crosshair: "Classique" };

function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return { ...DEFAULT_SETTINGS, ...parsed, bindings: Array.isArray(parsed.bindings) ? parsed.bindings : DEFAULT_BINDINGS };
  } catch { return DEFAULT_SETTINGS; }
}

function keyName(event: KeyboardEvent): string | null {
  if (["Shift", "Control", "Alt", "Meta"].includes(event.key)) return null;
  const names: Record<string, string> = {
    " ": "Espace", Escape: "Échap", Tab: "Tab", ArrowUp: "Flèche haut",
    ArrowDown: "Flèche bas", ArrowLeft: "Flèche gauche", ArrowRight: "Flèche droite",
    Backspace: "Retour arrière", Enter: "Entrée", CapsLock: "Verr. Maj"
  };
  return names[event.key] ?? (event.key.length === 1 ? event.key.toLocaleUpperCase("fr-FR") : event.key);
}

function App() {
  const [tab, setTab] = useState<Tab>("Touches");
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [capturing, setCapturing] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [saved, setSaved] = useState(true);
  const groups = useMemo(() => [...new Set(settings.bindings.map(binding => binding.group))], [settings.bindings]);

  useEffect(() => {
    if (!capturing) return;
    const onKeyDown = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (event.key === "Escape") { setCapturing(null); setNotice("Modification annulée."); return; }
      const key = keyName(event);
      if (!key) return;
      const conflict = settings.bindings.find(binding => binding.id !== capturing && binding.key.toLocaleLowerCase("fr-FR") === key.toLocaleLowerCase("fr-FR"));
      if (conflict) { setNotice("Touche déjà utilisée : « " + conflict.label + " »."); setCapturing(null); return; }
      setSettings(current => ({ ...current, bindings: current.bindings.map(binding => binding.id === capturing ? { ...binding, key } : binding) }));
      setSaved(false);
      setNotice("Touche modifiée. N'oublie pas d'enregistrer.");
      setCapturing(null);
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [capturing, settings.bindings]);

  const update = <K extends keyof Settings,>(key: K, value: Settings[K]) => {
    setSettings(current => ({ ...current, [key]: value }));
    setSaved(false);
  };
  const save = () => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); setSaved(true); setNotice("Paramètres enregistrés sur cet appareil."); }
    catch { setNotice("Impossible d'enregistrer les paramètres dans ce navigateur."); }
  };
  const reset = () => {
    setSettings({ ...DEFAULT_SETTINGS, bindings: DEFAULT_BINDINGS.map(binding => ({ ...binding })) });
    setSaved(false);
    setNotice("Valeurs par défaut restaurées. Clique sur Enregistrer pour confirmer.");
  };

  const tabs: { name: Tab; icon: typeof Keyboard }[] = [
    { name: "Touches", icon: Keyboard }, { name: "Sensibilité", icon: Crosshair },
    { name: "Audio", icon: Volume2 }, { name: "Vidéo", icon: Monitor }
  ];

  return <main className="shell">
    <header className="topbar">
      <div className="brand"><div className="brand-mark"><Crosshair size={22}/></div><div><b>PROJECT <span>PHANTOM</span></b><small>TACTICAL TRAINING CLIENT</small></div></div>
      <div className="top-right"><span className="online-dot"/> ALPHA 0.1 <span className="divider"/> <Shield size={15}/> CONFIGURATION</div>
    </header>
    <section className="hero"><div className="eyebrow">SYSTÈME / PRÉFÉRENCES</div><h1>PARAMÈTRES</h1><p>Configure ton équipement. Trouve tes réglages. Prends l'avantage.</p></section>
    <div className="layout">
      <aside className="sidebar">
        <div className="side-label">CONFIGURATION</div>
        {tabs.map(({ name, icon: Icon }) => <button key={name} className={tab === name ? "nav active" : "nav"} onClick={() => setTab(name)}><Icon size={18}/>{name}<ChevronRight size={15} className="chevron"/></button>)}
        <div className="side-foot"><Gamepad2 size={18}/><span>PROFIL LOCAL<small>Paramètres de cet appareil</small></span></div>
      </aside>
      <section className="panel">
        <div className="panel-head"><div><div className="eyebrow">PERSONNALISATION</div><h2>{tab}</h2></div><span className="tag">LOCAL / CLIENT</span></div>
        {tab === "Touches" && <>
          <div className="hint"><MousePointer2 size={17}/> Clique sur une touche puis appuie sur la nouvelle touche. Échap annule. Les doublons sont refusés.</div>
          {groups.map(group => <div className="key-group" key={group}><h3>{group}</h3>
            {settings.bindings.filter(binding => binding.group === group).map(binding => <div className="key-row" key={binding.id}><span>{binding.label}</span>
              <button className={capturing === binding.id ? "key waiting" : "key"} onClick={() => { setCapturing(binding.id); setNotice("Appuie sur une touche…"); }}>{capturing === binding.id ? "APPUI…" : binding.key}</button>
            </div>)}
          </div>)}
        </>}
        {tab === "Sensibilité" && <div className="settings-block">
          <Setting label="Sensibilité générale" value={settings.sensitivity} onChange={value => update("sensitivity", value)}/>
          <Setting label="Sensibilité en visée" value={settings.scope} onChange={value => update("scope", value)}/>
          <div className="toggle-row"><div><b>Inverser l'axe vertical</b><small>Inverse le mouvement vertical de la souris.</small></div><button className={settings.invert ? "toggle on" : "toggle"} onClick={() => update("invert", !settings.invert)} aria-label="Inverser l'axe vertical"><i/></button></div>
        </div>}
        {tab === "Audio" && <div className="settings-block"><Setting label="Volume général" value={settings.volume} onChange={value => update("volume", value)}/><p className="muted">Le niveau sera utilisé par le moteur audio lorsque les sons du jeu seront intégrés.</p></div>}
        {tab === "Vidéo" && <div className="settings-block">
          <div className="select-row"><div><b>Qualité graphique</b><small>Choisis le niveau de détails.</small></div><select value={settings.quality} onChange={event => update("quality", event.target.value)}>{["Faible", "Moyenne", "Élevée", "Ultra"].map(value => <option key={value}>{value}</option>)}</select></div>
          <div className="select-row"><div><b>Style du viseur</b><small>Apparence du réticule en jeu.</small></div><select value={settings.crosshair} onChange={event => update("crosshair", event.target.value)}>{["Classique", "Point", "Croix fine"].map(value => <option key={value}>{value}</option>)}</select></div>
          <div className="crosshair-preview"><span className={"reticle " + (settings.crosshair === "Point" ? "dot" : settings.crosshair === "Croix fine" ? "thin" : "")}/><small>APERÇU DU VISEUR</small></div>
        </div>}
        <div className="feedback" aria-live="polite">{notice || (saved ? "Tous les paramètres sont enregistrés." : "Modifications non enregistrées.")}</div>
        <footer className="actions"><button className="reset" onClick={reset}><RotateCcw size={16}/> Réinitialiser</button><button className="save" onClick={save}><Save size={16}/> Enregistrer les paramètres</button></footer>
      </section>
    </div>
    <footer className="page-foot">PROJECT PHANTOM <span>—</span> BUILD ALPHA 0.1 <span>—</span> WEB CLIENT</footer>
  </main>;
}

function Setting({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return <div className="range-row"><div className="range-label"><b>{label}</b><strong>{value}%</strong></div><input type="range" min="0" max="100" value={value} onChange={event => onChange(Number(event.target.value))}/></div>;
}

export default App;
