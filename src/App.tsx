import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Crosshair, Maximize2, RotateCcw, Target, Volume2, X } from "lucide-react";

type TargetDummy = THREE.Group & { userData: { hp: number; hit?: boolean } };
type PhantomBindings = { forward:string; back:string; left:string; right:string; jump:string; sprint:string; walk:string; crouch:string; reload:string; weapon1:string; weapon2:string; weapon3:string; fire:number; aim:number; sensitivity:number; invertY:boolean };
const DEFAULT_BINDINGS: PhantomBindings = { forward:"KeyZ", back:"KeyS", left:"KeyQ", right:"KeyD", jump:"Space", sprint:"ShiftLeft", walk:"AltLeft", crouch:"ControlLeft", reload:"KeyR", weapon1:"Digit1", weapon2:"Digit2", weapon3:"Digit3", fire:0, aim:2, sensitivity:1, invertY:false };
const BINDINGS_KEY = "phantom-fps-controls-v1";
function readBindings(): PhantomBindings {
  try { return { ...DEFAULT_BINDINGS, ...JSON.parse(localStorage.getItem(BINDINGS_KEY) || "{}") }; } catch { return DEFAULT_BINDINGS; }
}
function bindingLabel(code:string) {
  const names:Record<string,string> = { Space:"ESPACE", ShiftLeft:"MAJ GAUCHE", ShiftRight:"MAJ DROITE", ControlLeft:"CTRL GAUCHE", AltLeft:"ALT GAUCHE", ArrowUp:"↑", ArrowDown:"↓", ArrowLeft:"←", ArrowRight:"→" };
  return names[code] || code.replace(/^Key/,"").replace(/^Digit/,"");
}
type KeyBinding = "forward" | "back" | "left" | "right" | "jump" | "sprint" | "walk" | "crouch" | "reload" | "weapon1" | "weapon2" | "weapon3";
function ControlsPanel({ onClose }: { onClose:()=>void }) {
  const [bindings,setBindings] = useState<PhantomBindings>(readBindings);
  const [capture,setCapture] = useState<KeyBinding|null>(null);
  useEffect(() => {
    if (!capture) return;
    const onKey = (e:KeyboardEvent) => {
      if (["ShiftLeft","ShiftRight","ControlLeft","ControlRight","AltLeft","AltRight"].includes(e.code)) return;
      e.preventDefault();
      const next = { ...bindings, [capture]:e.code };
      const keys: KeyBinding[] = ["forward","back","left","right","jump","sprint","walk","crouch","reload","weapon1","weapon2","weapon3"];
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
    {key:"jump",label:"SAUTER"},{key:"sprint",label:"SPRINT"},{key:"walk",label:"MARCHER"},{key:"crouch",label:"S'ACCROUPIR"},{key:"reload",label:"RECHARGER"},{key:"weapon1",label:"ARME 1"},{key:"weapon2",label:"ARME 2"},{key:"weapon3",label:"ARME 3"}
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


function App() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(false);
  const [locked, setLocked] = useState(false);
  const [health, setHealth] = useState(100);
  const [ammo, setAmmo] = useState(25);
  const [hits, setHits] = useState(0);
  const [kills, setKills] = useState(0);
  const [message, setMessage] = useState("CLIQUE SUR ENTRER DANS L'ARÈNE");
  const [weapon, setWeapon] = useState("VIPER");
  const [paused, setPaused] = useState(false);
  const [showControls, setShowControls] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#9daab0");
    scene.fog = new THREE.Fog("#9daab0", 34, 105);
    const camera = new THREE.PerspectiveCamera(76, host.clientWidth / host.clientHeight, 0.1, 180);
    camera.position.set(0, 1.7, 13);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight("#e7f2ff", "#50515b", 2.0));
    const sun = new THREE.DirectionalLight("#fff1d9", 2.4);
    sun.position.set(-18, 30, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    scene.add(sun);

    const mat = (color: string, roughness = 0.88) => new THREE.MeshStandardMaterial({ color, roughness });
    const concrete = mat("#777e82"), dark = mat("#343a42"), red = mat("#ed4554"), pale = mat("#c7c9c4"), green = mat("#586e68");
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), mat("#777e78"));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.06; floor.receiveShadow = true; scene.add(floor);

    const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number, material: THREE.Material) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), material);
      mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh); return mesh;
    };
    // Original compact urban training map: central lane, flank corridors and hard cover.
    box(0, 3, -28, 64, 6, 1, concrete); box(-32, 3, 0, 1, 6, 56, concrete); box(32, 3, 0, 1, 6, 56, concrete);
    box(0, 3, 28, 64, 6, 1, concrete);
    for (let i = -2; i <= 2; i++) {
      box(i * 11, 2.1, -25.5, 0.22, 3.8, 0.12, red);
      box(-31.5, 2, i * 10, 0.12, 3.5, 0.22, pale);
    }
    // Buildings and cover blocks.
    box(-18, 2, -13, 12, 4, 9, pale); box(-18, 4.1, -13, 12.5, .25, 9.5, dark);
    box(18, 2.2, -16, 11, 4.4, 10, green); box(18, 4.5, -16, 11.5, .25, 10.5, dark);
    box(-10, 1.1, 2, 4, 2.2, 2.4, dark); box(10, 1.1, -1, 4, 2.2, 2.4, dark);
    box(0, .85, -9, 6, 1.7, 2, concrete); box(-23, .9, 8, 4, 1.8, 3, green);
    box(23, .9, 7, 4, 1.8, 3, green); box(0, .7, 17, 7, 1.4, 2, dark);
    // Industrial details and lane markings.
    for (let z = -22; z < 22; z += 7) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(.12, .02, 3.2), red);
      stripe.position.set(0, .015, z); scene.add(stripe);
    }
    for (const x of [-27, 27]) {
      box(x, 1.4, -3, 2.2, 2.8, 2.2, dark);
      box(x, 3, -3, 2.4, .18, 2.4, red);
    }

    const dummies: TargetDummy[] = [];
    const targetMat = mat("#e64b58", .55), targetDark = mat("#343943");
    const makeDummy = (x: number, z: number, scale = 1) => {
      const group = new THREE.Group() as TargetDummy;
      group.position.set(x, 0, z); group.scale.setScalar(scale); group.userData.hp = 100;
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.38, .72, 4, 8), targetMat);
      torso.position.y = 1.25; torso.castShadow = true; torso.userData.target = group; group.add(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(.27, 12, 10), pale);
      head.position.y = 2.05; head.castShadow = true; head.userData.target = group; head.userData.head = true; group.add(head);
      const legs = new THREE.Mesh(new THREE.BoxGeometry(.65, .25, .38), targetDark);
      legs.position.y = .22; legs.userData.target = group; group.add(legs);
      scene.add(group); dummies.push(group);
    };
    [[-13,-20],[0,-23],[13,-20],[-23,-4],[23,-5],[-13,12],[13,13],[0,22]].forEach(([x,z],i) => makeDummy(x,z, i%3===0 ? 1.08 : 1));

    // First-person weapon model attached to the camera.
    const gun = new THREE.Group();
    const gunBody = new THREE.Mesh(new THREE.BoxGeometry(.22,.2,.72), dark); gunBody.position.set(.38,-.31,-.62); gun.add(gunBody);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.045,.055,.52,10), mat("#171b22",.45));
    barrel.rotation.x = Math.PI/2; barrel.position.set(.38,-.27,-1.13); gun.add(barrel);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(.13,.3,.18), red); grip.position.set(.38,-.52,-.43); grip.rotation.x=-.18; gun.add(grip);
    const sight = new THREE.Mesh(new THREE.BoxGeometry(.07,.08,.12), pale); sight.position.set(.38,-.18,-.67); gun.add(sight);
    camera.add(gun); scene.add(camera);

    const keys = new Set<string>();
    const raycaster = new THREE.Raycaster();
    let yaw = 0, pitch = 0, verticalVelocity = 0, grounded = true, last = performance.now(), recoil = 0, scoped = false;
    let currentAmmo = 25, isAlive = true, raf = 0;
    const onLock = () => setLocked(document.pointerLockElement === renderer.domElement);
    const onKeyDown = (e: KeyboardEvent) => {
      keys.add(e.code);
      if (e.code === "Space") e.preventDefault();
      if (e.code === readBindings().reload && currentAmmo < 25) { currentAmmo = 25; setAmmo(25); setMessage("RECHARGÉ"); }
      const binds = readBindings();
      if (e.code === binds.weapon1) setWeapon("PH-9");
      if (e.code === binds.weapon2) setWeapon("VIPER");
      if (e.code === binds.weapon3) setWeapon("SPECTRE");
      if (e.code === "Escape") { document.exitPointerLock(); setPaused(true); }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    const onMouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement !== renderer.domElement) return;
      const sensitivity = readBindings().sensitivity; yaw -= e.movementX * .0022 * sensitivity; pitch += e.movementY * .0022 * sensitivity * (readBindings().invertY ? 1 : -1);
      pitch = Math.max(-1.35, Math.min(1.35, pitch));
    };
    const shoot = () => {
      if (document.pointerLockElement !== renderer.domElement || paused || currentAmmo <= 0) return;
      currentAmmo--; setAmmo(currentAmmo); recoil = .045;
      raycaster.setFromCamera(new THREE.Vector2(0,0), camera);
      const objects = dummies.filter(d => d.visible).flatMap(d => d.children);
      const hit = raycaster.intersectObjects(objects, false)[0];
      if (hit && hit.distance < 65) {
        const target = hit.object.userData.target as TargetDummy | undefined;
        if (target) {
          const headshot = Boolean(hit.object.userData.head);
          target.userData.hp -= headshot ? 100 : 42;
          setHits(v => v + 1);
          setMessage(headshot ? "HEADSHOT  +100" : "IMPACT  +42");
          if (target.userData.hp <= 0) {
            target.visible = false; setKills(v => v + 1);
            window.setTimeout(() => { target.userData.hp = 100; target.visible = true; }, 1800);
          }
        } else setMessage("IMPACT");
      } else setMessage("TIR MANQUÉ");
      window.setTimeout(() => setMessage(""), 650);
    };
    const onMouseDown = (e: MouseEvent) => { const b=readBindings(); if (e.button===b.fire) shoot(); if (e.button===b.aim) { scoped=true; camera.fov=52; camera.updateProjectionMatrix(); } };
    const onMouseUp = (e: MouseEvent) => { if (e.button===readBindings().aim) { scoped=false; camera.fov=76; camera.updateProjectionMatrix(); } };
    const onWheel = (e:WheelEvent) => {
      if (document.pointerLockElement !== renderer.domElement) return;
      const order = ["PH-9","VIPER","SPECTRE"];
      setWeapon(current => order[(order.indexOf(current) + (e.deltaY > 0 ? 1 : 2)) % order.length]);
    };
    const onContext = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener("click", () => { if (!paused) renderer.domElement.requestPointerLock(); });
    document.addEventListener("pointerlockchange", onLock);
    document.addEventListener("keydown", onKeyDown); document.addEventListener("keyup", onKeyUp);
    document.addEventListener("mousemove", onMouseMove); document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("mouseup", onMouseUp); document.addEventListener("wheel",onWheel,{passive:true}); renderer.domElement.addEventListener("contextmenu", onContext);

    const resize = () => {
      if (!host) return;
      camera.aspect = host.clientWidth / host.clientHeight; camera.updateProjectionMatrix();
      renderer.setSize(host.clientWidth, host.clientHeight);
    };
    window.addEventListener("resize", resize);
    const clock = new THREE.Clock();
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), .04);
      const forward = new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
      const right = new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
      const move = new THREE.Vector3();
      const binds=readBindings();
      if (keys.has(binds.forward)) move.add(forward);
      if (keys.has(binds.back)) move.sub(forward);
      if (keys.has(binds.right)) move.add(right);
      if (keys.has(binds.left)) move.sub(right);
      if (move.lengthSq()) {
        const speed = keys.has(binds.sprint) ? 8.5 : keys.has(binds.walk) ? 2.8 : keys.has(binds.crouch) ? 2.2 : 5.2;
        move.normalize().multiplyScalar(speed * dt);
        camera.position.add(move);
      }
      const eyeHeight = keys.has(binds.crouch) ? 1.15 : 1.7;
      camera.position.x = THREE.MathUtils.clamp(camera.position.x,-29,29);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z,-25,25);
      if (keys.has(binds.jump) && grounded) { verticalVelocity = 6.3; grounded = false; }
      verticalVelocity -= 17 * dt; camera.position.y += verticalVelocity * dt;
      if (camera.position.y < eyeHeight) { camera.position.y = eyeHeight; verticalVelocity = 0; grounded = true; }
      camera.rotation.order = "YXZ"; camera.rotation.y = yaw; camera.rotation.x = pitch;
      gun.position.y = Math.sin(performance.now() * .009) * (move.lengthSq() ? .012 : .003);
      gun.position.z = recoil; recoil = THREE.MathUtils.lerp(recoil,0,dt*12);
      dummies.forEach((d,i) => { if (d.visible) d.rotation.y = Math.sin(performance.now()*.0006+i)*.035; });
      renderer.render(scene,camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf); window.removeEventListener("resize",resize);
      document.removeEventListener("pointerlockchange",onLock); document.removeEventListener("keydown",onKeyDown);
      document.removeEventListener("keyup",onKeyUp); document.removeEventListener("mousemove",onMouseMove);
      document.removeEventListener("mousedown",onMouseDown); document.removeEventListener("mouseup",onMouseUp); document.removeEventListener("wheel",onWheel);
      renderer.domElement.removeEventListener("contextmenu",onContext);
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
      scene.traverse(obj => { if (obj instanceof THREE.Mesh) { obj.geometry.dispose(); const m=obj.material; if (Array.isArray(m)) m.forEach(v=>v.dispose()); else m.dispose(); } });
      renderer.dispose(); renderer.domElement.remove();
    };
  }, [paused]);

  const enter = () => { setStarted(true); setPaused(false); setMessage("ZONE D'ENTRAÎNEMENT — ÉLIMINE LES CIBLES"); };
  const reset = () => { setHealth(100); setAmmo(25); setHits(0); setKills(0); setPaused(false); setStarted(false); setMessage("CLIQUE SUR ENTRER DANS L'ARÈNE"); };

  return <main className="game-shell">
    <header className="game-top"><div className="game-brand"><Crosshair size={25}/><span>PROJECT <b>PHANTOM</b><small>TACTICAL TRAINING // WEB ALPHA 0.2</small></span></div><div className="server-state"><i/> TRAINING SERVER <span>EU-WEST / SOLO</span></div></header>
    <section className="game-stage">
      <div className="world" ref={hostRef}/>
      <div className="top-overlay"><div className="map-label"><small>CARTE // 01</small><b>PHANTOM CITY</b><span>ZONE D'ENTRAÎNEMENT</span></div><div className="round-label"><span>MODE</span><b>PHANTOM TRAINING</b><small>ÉLIMINATIONS ILLIMITÉES</small></div><div className="score-box"><small>ÉLIMINATIONS</small><b>{String(kills).padStart(2,"0")}</b></div></div>
      <div className="center-reticle"><i/><b/><i/></div>
      {message && <div className="game-message">{message}</div>}
      {!started && <div className="start-screen"><div className="start-card"><div className="eyebrow">PROJECT PHANTOM // ALPHA 0.2</div><h1>ENTRE DANS<br/><span>L'ARÈNE.</span></h1><p>Entraîne ta précision. Maîtrise tes déplacements. Domine la zone.</p><button className="enter-button" onClick={enter}>ENTRER DANS L'ARÈNE <span>→</span></button><div className="start-foot">SOLO TRAINING <i/> 8 CIBLES <i/> CARTE PHANTOM CITY</div></div></div>}
      {started && !locked && !paused && <div className="unlock-hint"><Crosshair size={20}/> CLIQUE DANS L'ARÈNE POUR PRENDRE LE CONTRÔLE</div>}
      {paused && <div className="pause-screen"><div className="pause-card"><div className="eyebrow">SESSION EN PAUSE</div><h2>PAUSE</h2><p>La zone d'entraînement t'attend.</p><button className="enter-button" onClick={enter}>REPRENDRE <span>→</span></button><button className="text-button" onClick={reset}>QUITTER LA SESSION</button></div></div>}
      <div className="left-stats"><div className="stat"><small>AGENT</small><b>PHANTOM</b><span>INITIATEUR</span></div><div className="health"><div><span>PV</span><b>{health}</b></div><i><em style={{width:health+"%"}}/></i></div></div>
      <div className="right-stats"><div className="weapon-name"><small>ARME ÉQUIPÉE</small><b>{weapon}</b><span>{weapon==="PH-9"?"PISTOLET":weapon==="SPECTRE"?"FUSIL DE PRÉCISION":"FUSIL D'ASSAUT"}</span></div><div className="ammo"><b>{ammo}</b><span>/ 25</span><small>MUNITIONS</small></div></div>
      <div className="bottom-hud"><div className="hud-hint"><kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> <span>DÉPLACEMENT</span><kbd>SHIFT</kbd><span>COURIR</span><kbd>ESPACE</kbd><span>SAUT</span></div><div className="hit-counter"><Target size={15}/> IMPACTS <b>{hits}</b></div><div className="hud-hint"><kbd>CLIC G.</kbd><span>TIRER</span><kbd>CLIC D.</kbd><span>VISER</span><kbd>R</kbd><span>RECHARGER</span></div></div>
    </section>
    {showControls && <ControlsPanel onClose={()=>setShowControls(false)}/>}
    <footer className="game-footer"><span>PROJECT PHANTOM <b>●</b> BUILD 0.2.0</span><span>PROTOCOLE D'ENTRAÎNEMENT ACTIF</span><button onClick={()=>setShowControls(true)}>COMMANDES</button><button onClick={()=>setPaused(true)}><X size={14}/> MENU</button></footer>
  </main>;
}

export default App;
