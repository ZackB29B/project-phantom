import http from "node:http";
import { randomUUID } from "node:crypto";
import { WebSocketServer, WebSocket } from "ws";

const PORT = Number(process.env.PORT || 10000);
const MAX_PARTY = 10;
const TEAM_SIZE = 5;
const TICK_MS = 100;
const BUY_SECONDS = 30;
const buyDurationForRound = round => (round===1 || round===13 ? 45 : BUY_SECONDS);
const ABILITY_COOLDOWNS = [18000,24000,14000,30000];

const AGENT_SIGNATURES = {
  NYX:{kind:"veil",cooldown:22000,duration:4200}, PULSE:{kind:"reveal",cooldown:20000,duration:4200},
  KAIRO:{kind:"dash",cooldown:16000,distance:7}, VANTA:{kind:"veil",cooldown:23000,duration:4800},
  RIFT:{kind:"disrupt",cooldown:21000,duration:3600}, ORACLE:{kind:"heal",cooldown:24000,amount:30},
  SOLSTICE:{kind:"dash",cooldown:17000,distance:6.5}, VOLT:{kind:"dash",cooldown:15000,distance:7.5},
  MIRAGE:{kind:"veil",cooldown:21000,duration:3600}, EMBER:{kind:"burst",cooldown:23000,damage:24,range:5.5},
  QUAKE:{kind:"disrupt",cooldown:22000,duration:4200}, GLINT:{kind:"blind",cooldown:20000,duration:2600,range:17},
  FABLE:{kind:"veil",cooldown:22000,duration:4200}, NOVA:{kind:"burst",cooldown:21000,damage:18,range:7},
  CINDER:{kind:"zone",cooldown:23000,duration:5200,range:7}, MONSOON:{kind:"zone",cooldown:22000,duration:4800,range:8},
  UMBRA:{kind:"veil",cooldown:23000,duration:5200}, TIDAL:{kind:"zone",cooldown:24000,duration:5000,range:8},
  PRISM:{kind:"fortify",cooldown:24000,shield:45}, SPECTRA:{kind:"reveal",cooldown:19000,duration:5000},
  VECTOR:{kind:"disrupt",cooldown:20000,duration:4000}, ECHO:{kind:"reveal",cooldown:21000,duration:4200},
  FLARE:{kind:"blind",cooldown:19000,duration:3000,range:20}, TRACE:{kind:"reveal",cooldown:18000,duration:5200},
  AEGIS:{kind:"fortify",cooldown:24000,shield:55}, LOCKE:{kind:"zone",cooldown:23000,duration:5500,range:6},
  MENDER:{kind:"heal",cooldown:24000,amount:26}, WARDEN:{kind:"fortify",cooldown:25000,shield:50},
  CIPHER:{kind:"reveal",cooldown:22000,duration:4800}, BULWARK:{kind:"fortify",cooldown:25000,shield:60}
};

const AGENT_UTILITY_KITS = {
  NYX:[{kind:"veil",cooldown:26000,duration:3600},{kind:"reveal",cooldown:28000,duration:2600,range:18},{kind:"fortify",cooldown:32000,shield:38}],
  PULSE:[{kind:"reveal",cooldown:24000,duration:3200,range:25},{kind:"disrupt",cooldown:28000,duration:3800,range:13},{kind:"boost",cooldown:30000,duration:5200}],
  KAIRO:[{kind:"boost",cooldown:26000,duration:5000},{kind:"dash",cooldown:30000,distance:5.5},{kind:"burst",cooldown:34000,damage:32,range:5}],
  VANTA:[{kind:"fortify",cooldown:28000,shield:42},{kind:"veil",cooldown:30000,duration:4200},{kind:"disrupt",cooldown:32000,duration:4000,range:16}],
  RIFT:[{kind:"burst",cooldown:28000,damage:28,range:6},{kind:"boost",cooldown:30000,duration:6000},{kind:"dash",cooldown:32000,distance:4.8}],
  ORACLE:[{kind:"teamHeal",cooldown:30000,amount:18,range:12},{kind:"heal",cooldown:26000,amount:32},{kind:"teamShield",cooldown:34000,shield:24,range:12}],
  SOLSTICE:[{kind:"dash",cooldown:25000,distance:5.8},{kind:"blind",cooldown:30000,duration:2200,range:15},{kind:"boost",cooldown:32000,duration:5200}],
  VOLT:[{kind:"dash",cooldown:24000,distance:6.4},{kind:"boost",cooldown:28000,duration:4800},{kind:"burst",cooldown:34000,damage:26,range:6}],
  MIRAGE:[{kind:"veil",cooldown:26000,duration:3400},{kind:"blind",cooldown:30000,duration:2000,range:13},{kind:"dash",cooldown:32000,distance:4.5}],
  EMBER:[{kind:"burst",cooldown:26000,damage:34,range:5.5},{kind:"heal",cooldown:32000,amount:24},{kind:"disrupt",cooldown:30000,duration:3600,range:10}],
  QUAKE:[{kind:"disrupt",cooldown:26000,duration:4400,range:14},{kind:"burst",cooldown:32000,damage:30,range:7},{kind:"fortify",cooldown:34000,shield:48}],
  GLINT:[{kind:"blind",cooldown:25000,duration:2400,range:17},{kind:"reveal",cooldown:28000,duration:3000,range:20},{kind:"dash",cooldown:32000,distance:4.2}],
  FABLE:[{kind:"veil",cooldown:26000,duration:3800},{kind:"disrupt",cooldown:30000,duration:3200,range:12},{kind:"boost",cooldown:32000,duration:4500}],
  NOVA:[{kind:"burst",cooldown:27000,damage:26,range:7},{kind:"boost",cooldown:30000,duration:5500},{kind:"fortify",cooldown:34000,shield:40}],
  CINDER:[{kind:"disrupt",cooldown:26000,duration:5000,range:8},{kind:"burst",cooldown:32000,damage:32,range:6},{kind:"fortify",cooldown:34000,shield:44}],
  MONSOON:[{kind:"disrupt",cooldown:27000,duration:4200,range:10},{kind:"veil",cooldown:30000,duration:3600},{kind:"teamFortify",cooldown:34000,shield:22,range:10}],
  UMBRA:[{kind:"veil",cooldown:25000,duration:4600},{kind:"blind",cooldown:30000,duration:2300,range:14},{kind:"reveal",cooldown:33000,duration:2800,range:16}],
  TIDAL:[{kind:"teamFortify",cooldown:28000,shield:26,range:11},{kind:"disrupt",cooldown:30000,duration:4600,range:12},{kind:"teamHeal",cooldown:34000,amount:14,range:10}],
  PRISM:[{kind:"fortify",cooldown:26000,shield:46},{kind:"blind",cooldown:30000,duration:2100,range:16},{kind:"teamShield",cooldown:34000,shield:18,range:9}],
  SPECTRA:[{kind:"reveal",cooldown:24000,duration:4200,range:24},{kind:"boost",cooldown:30000,duration:4800},{kind:"disrupt",cooldown:32000,duration:3400,range:13}],
  VECTOR:[{kind:"dash",cooldown:24000,distance:5.2},{kind:"disrupt",cooldown:28000,duration:3800,range:13},{kind:"burst",cooldown:34000,damage:28,range:6}],
  ECHO:[{kind:"reveal",cooldown:26000,duration:3400,range:20},{kind:"veil",cooldown:30000,duration:3200},{kind:"boost",cooldown:32000,duration:5000}],
  FLARE:[{kind:"blind",cooldown:24000,duration:2500,range:18},{kind:"burst",cooldown:30000,damage:30,range:6.5},{kind:"dash",cooldown:33000,distance:4.8}],
  TRACE:[{kind:"reveal",cooldown:23000,duration:4600,range:22},{kind:"dash",cooldown:29000,distance:4.6},{kind:"boost",cooldown:32000,duration:5200}],
  AEGIS:[{kind:"teamFortify",cooldown:28000,shield:28,range:12},{kind:"fortify",cooldown:30000,shield:48},{kind:"teamHeal",cooldown:35000,amount:12,range:9}],
  LOCKE:[{kind:"disrupt",cooldown:26000,duration:5200,range:8},{kind:"fortify",cooldown:30000,shield:42},{kind:"burst",cooldown:34000,damage:26,range:6}],
  MENDER:[{kind:"teamHeal",cooldown:28000,amount:20,range:11},{kind:"heal",cooldown:26000,amount:30},{kind:"teamFortify",cooldown:35000,shield:20,range:10}],
  WARDEN:[{kind:"fortify",cooldown:26000,shield:52},{kind:"teamShield",cooldown:32000,shield:20,range:10},{kind:"disrupt",cooldown:34000,duration:3800,range:12}],
  CIPHER:[{kind:"reveal",cooldown:25000,duration:4800,range:23},{kind:"veil",cooldown:30000,duration:3600},{kind:"blind",cooldown:34000,duration:2000,range:14}],
  BULWARK:[{kind:"teamFortify",cooldown:28000,shield:30,range:10},{kind:"fortify",cooldown:30000,shield:55},{kind:"burst",cooldown:35000,damage:24,range:5.5}]
};

const WEAPON_SHOP = { "PH-9":{id:1,cost:0,ammo:25}, "VIPER":{id:2,cost:1600,ammo:25}, "SPECTRE":{id:3,cost:2900,ammo:25}, "MANTIS":{id:4,cost:2900,ammo:25}, "LONGSHOT":{id:5,cost:4700,ammo:10}, "BASTION":{id:6,cost:3200,ammo:20} };
const CREDIT_CAP=9000, ROUND_WIN_CREDITS=3000, KILL_CREDITS=200, SPIKE_PLANT_CREDITS=300;
const LOSS_BONUS=[1900,2400,2900];
const rooms = new Map();
const queue = [];
const clients = new Map();
const MAP_COLLIDERS=[
  ...[[-23,-17],[23,-17],[-23,17],[23,17]].map(([x,z])=>({x,z,hx:5.35,hz:6.7})),
  ...[[-17,-14],[17,14],[-17,14],[17,-14]].map(([x,z])=>({x,z,hx:1.02,hz:.84})),
  ...[[-19,10],[19,10]].map(([x,z])=>({x,z,hx:1.42,hz:1.22})),
  ...[[-12,-1],[12,-2],[-12,16],[12,16]].map(([x,z])=>({x,z,hx:1.36,hz:1.38})),
  {x:-8,z:7,hx:2.08,hz:.62},{x:8,z:8,hx:2.08,hz:.62},
  {x:-25,z:7,hx:.62,hz:2.18},{x:25,z:7,hx:.62,hz:2.18},
  {x:-15.3,z:-5,hx:3.58,hz:.42},{x:15.3,z:-5,hx:3.58,hz:.42},
  {x:-19,z:-4,hx:1.55,hz:1.5},{x:19,z:-4,hx:1.55,hz:1.5}
];
const PLAYER_RADIUS=.42;
const YARD_COLLIDERS=[
  {x:-9,z:-1,hx:2.72,hz:1.32},{x:9,z:1,hx:2.72,hz:1.32},
  {x:-17,z:9,hx:2.2,hz:1.22},{x:17,z:-9,hx:2.2,hz:1.22},
  {x:0,z:-14,hx:3.72,hz:.42},{x:0,z:14,hx:3.72,hz:.42}
];
const NEON_COLLIDERS=MAP_COLLIDERS.concat(YARD_COLLIDERS);
function collidersFor(map){return map==="NEON YARD"?NEON_COLLIDERS:MAP_COLLIDERS;}
function moveWithCollision(player,dx,dz){
  const nx=player.position.x+dx,nz=player.position.z+dz;
  if(!collidesAt(nx,player.position.z,player.map))player.position.x=nx;
  if(!collidesAt(player.position.x,nz,player.map))player.position.z=nz;
}
function collidesAt(x,z,map){
  if(x < -29+PLAYER_RADIUS || x > 29-PLAYER_RADIUS || z < -25+PLAYER_RADIUS || z > 25-PLAYER_RADIUS)return true;
  const obstacles=collidersFor(map);
  for(let i=0;i<obstacles.length;i++){
    const o=obstacles[i];
    if(Math.abs(x-o.x)<o.hx+PLAYER_RADIUS&&Math.abs(z-o.z)<o.hz+PLAYER_RADIUS)return true;
  }
  return false;
}
function lineBlocked(ax,az,bx,bz,map){
  const distance=Math.hypot(bx-ax,bz-az),steps=Math.ceil(distance*5),obstacles=collidersFor(map);
  for(let i=1;i<steps;i++){
    const t=i/steps,x=ax+(bx-ax)*t,z=az+(bz-az)*t;
    for(let j=0;j<obstacles.length;j++){
      const o=obstacles[j];
      if(Math.abs(x-o.x)<o.hx+.12&&Math.abs(z-o.z)<o.hz+.12)return true;
    }
  }
  return false;
}


const server = http.createServer((req, res) => {
  if (req.url === "/healthz") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: true, service: "project-phantom-matchmaking", rooms: rooms.size, queued: queue.length }));
    return;
  }
  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify({ service: "PROJECT PHANTOM matchmaking", websocket: "/ws", maxParty: MAX_PARTY }));
});
const wss = new WebSocketServer({ server, path: "/ws" });

function send(client, type, data = {}) {
  const socket = client?.socket || client;
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type, ...data }));
}
function roomSnapshot(room) {
  return {
    code: room.code,
    map: room.map || room.players[0]?.map || "PHANTOM CITY",
    status: room.status,
    leaderId: room.leaderId,
    players: room.players.map(p => ({ id: p.id, name: p.name, agent: p.agent, map: p.map, team: p.team, bot: !!p.bot, leader: p.id === room.leaderId })),
  };
}
function broadcastRoom(room) {
  const snapshot = roomSnapshot(room);
  for (const player of room.players) send(clients.get(player.id), "room_update", { room: snapshot });
}
function cleanName(value) {
  const name = String(value || "OPÉRATEUR").replace(/[<>]/g, "").trim().slice(0, 16);
  return name || "OPÉRATEUR";
}
function makeCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  do {
    code = Array.from({ length: 5 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
  } while (rooms.has(code));
  return code;
}
function leaveQueue(client) {
  const index = queue.indexOf(client.id);
  if (index >= 0) queue.splice(index, 1);
}
function removeFromRoom(client) {
  const code = client.roomCode;
  if (!code) return;
  const room = rooms.get(code);
  client.roomCode = null;
  if (!room) return;
  const departing = room.players.find(p => p.id === client.id);
  room.players = room.players.filter(p => p.id !== client.id);
  if (room.status === "started" && departing) {
    room.players.push({ id:"bot-" + randomUUID(), name:"PHANTOM-REPLACEMENT", agent:departing.agent, map:departing.map, team:departing.team, bot:true, hp:100, alive:true, lastShot:Date.now()+1200, position:{...departing.position} });
  }
  if (!room.players.some(p => !p.bot)) {
    rooms.delete(code);
    return;
  }
  if (room.leaderId === client.id) room.leaderId = room.players[0].id;
  if (room.status === "ready" && room.players.length < MAX_PARTY) room.status = "waiting";
  broadcastRoom(room);
}
function addToRoom(client, room, profile = {}) {
  if(profile.mode) room.mode=profile.mode==="SPIKE"?"SPIKE":"CLASSIQUE 5V5";
  if (room.players.length >= MAX_PARTY) return false;
  if (client.roomCode) removeFromRoom(client);
  leaveQueue(client);
  const counts = ["ALPHA","BRAVO"].map(team => room.players.filter(p => p.team === team).length);
  const team = counts[0] <= counts[1] ? "ALPHA" : "BRAVO";
  room.players.push({ id: client.id, name: cleanName(profile.name || client.name),
    agent: String(profile.agent || "NYX").slice(0, 12), map: String(profile.map || "PHANTOM CITY").slice(0, 24),
    team, bot: false, hp: 100, ammo:25, credits:800, lossStreak:0, alive: true, lastMoveAt:Date.now(),
    position: { x: team === "ALPHA" ? -4 : 4, y: 1.7, z: team === "ALPHA" ? 13 : -13, yaw: team === "ALPHA" ? 0 : Math.PI },
    lastShot: 0 });
  client.roomCode = room.code;
  client.name = cleanName(profile.name || client.name);
  room.status = room.players.length === MAX_PARTY ? "ready" : "waiting";
  broadcastRoom(room);
  return true;
}
function fillMatchmaking() {
  while (queue.length >= MAX_PARTY) {
    const ids = queue.splice(0, MAX_PARTY);
    const room = { code: makeCode(), players: [], leaderId: ids[0], status: "waiting" };
    rooms.set(room.code, room);
    for (const id of ids) {
      const client = clients.get(id);
      if (client) addToRoom(client, room, client.profile || {});
    }
    room.status = "ready";
    broadcastRoom(room);
    for (const id of ids) send(clients.get(id), "match_found", { code: room.code });
  }
}
function handle(client, message) {
  if (!message || typeof message !== "object") return;
  if (message.type === "profile") {
    client.name = cleanName(message.name);
    client.profile = { name: client.name, agent: message.agent || "NYX", map: message.map || "PHANTOM CITY" };
    send(client, "connected", { id: client.id, name: client.name });
    return;
  }
  if (message.type === "create_room") {
    removeFromRoom(client);
    leaveQueue(client);
    const room = { code: makeCode(), players: [], leaderId: client.id, status: "waiting" };
    rooms.set(room.code, room);
    addToRoom(client, room, message);
    return;
  }
  if (message.type === "join_room") {
    const code = String(message.code || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5);
    const room = rooms.get(code);
    if (!room) return send(client, "error", { message: "Salon introuvable. Vérifie le code." });
    if (room.status === "started") return send(client, "error", { message: "Cette partie a déjà commencé." });
    if (!addToRoom(client, room, message)) send(client, "error", { message: "Ce salon est complet (10/10)." });
    return;
  }
  if (message.type === "join_queue") {
    removeFromRoom(client);
    if (!queue.includes(client.id)) queue.push(client.id);
    client.profile = { name: cleanName(message.name || client.name), agent: message.agent || "NYX", map: message.map || "PHANTOM CITY" };
    client.name = client.profile.name;
    send(client, "queue_status", { queued: true, position: queue.indexOf(client.id) + 1, needed: MAX_PARTY });
    fillMatchmaking();
    return;
  }
  if (message.type === "leave") {
    leaveQueue(client);
    removeFromRoom(client);
    send(client, "left");
    return;
  }
  if (message.type === "start_game") {
    const room = rooms.get(client.roomCode);
    if (!room) return send(client, "error", { message: "Tu n'es dans aucun salon." });
    if (room.leaderId !== client.id) return send(client, "error", { message: "Seul le chef du groupe peut lancer la partie." });
    if(message.mode) room.mode=message.mode==="SPIKE"?"SPIKE":"CLASSIQUE 5V5";
    startMatch(room);
    return;
  }
  if (message.type === "quick_match") {
    removeFromRoom(client); leaveQueue(client);
    const room = { code: makeCode(), players: [], leaderId: client.id, status: "waiting", mode:message.mode==="SPIKE"?"SPIKE":"CLASSIQUE 5V5", score: { ALPHA: 0, BRAVO: 0 }, startedAt: Date.now() };
    rooms.set(room.code, room); addToRoom(client, room, message); startMatch(room); return;
  }
  if (message.type === "player_state" && client.roomCode) {
    const room = rooms.get(client.roomCode);
    const player = room?.players.find(p => p.id === client.id);
    if (!player) return;
    const finite = value => Number.isFinite(Number(value)) ? Number(value) : 0;
    if (!player.alive || room.status !== "started") return;
    const now=Date.now(), elapsed=Math.min(250,Math.max(16,now-(player.lastMoveAt||now))), maxStep=(elapsed/1000*10+.35)*(player.slowUntil>now?0.55:1);
    let nx=Math.max(-29,Math.min(29,finite(message.x))), nz=Math.max(-25,Math.min(25,finite(message.z)));
    const dx=nx-player.position.x,dz=nz-player.position.z,dist=Math.hypot(dx,dz);
    if(dist>maxStep){nx=player.position.x+dx/dist*maxStep;nz=player.position.z+dz/dist*maxStep;}
    const oldX=player.position.x,oldZ=player.position.z;
    if(collidesAt(nx,oldZ,player.map))nx=oldX;
    if(collidesAt(nx,nz,player.map))nz=oldZ;
    if(Math.hypot(nx-oldX,nz-oldZ)>.035)player.lastMovedAt=now;
    player.position={x:nx,y:Math.max(0,Math.min(8,finite(message.y))),z:nz,yaw:finite(message.yaw)};player.lastMoveAt=now;
    return;
  }
  if (message.type === "fire" && client.roomCode) {
    const room=rooms.get(client.roomCode), shooter=room?.players.find(p=>p.id===client.id);
    if(!room||room.status!=="started"||!shooter?.alive||shooter.reloadUntil||(room.mode==="SPIKE"&&room.phase!=="combat"))return;
    const now=Date.now();if(shooter.blindUntil>now)return;const weaponId=WEAPON_SHOP[shooter.weapon||"PH-9"]?.id||1,fireDelay=weaponId===5?850:weaponId===3?230:weaponId===6?360:weaponId===4?110:weaponId===2?140:250; if(now-(shooter.lastShot||0)<fireDelay||shooter.ammo<=0)return; shooter.lastShot=now; shooter.ammo--;
    const yaw=Number(message.yaw)||0, dx=-Math.sin(yaw), dz=-Math.cos(yaw), ox=shooter.position.x, oz=shooter.position.z;
    const movingPenalty=now-(shooter.lastMovedAt||0)<180?0.18:0;
    const weaponSpread=weaponId===5?0.0018:weaponId===3?0.006:weaponId===1?0.012:weaponId===2?0.016:weaponId===4?0.019:0.022;
    let victim=null,best=65;
    for(const target of room.players){
      if(!target.alive||target.team===shooter.team||target.id===shooter.id)continue;
      const tx=target.position.x-ox,tz=target.position.z-oz,along=tx*dx+tz*dz,side=Math.abs(tx*dz-tz*dx);
      if(target.veilUntil>now&&Math.hypot(tx,tz)>4.5)continue;const cone=.16+along*weaponSpread+movingPenalty;if(along>0&&along<best&&side<cone&&!lineBlocked(ox,oz,target.position.x,target.position.z,shooter.map)){best=along;victim=target;}
    }
    if(victim){
      const wid=weaponId; let damage=(wid===1?38:wid===2?34:wid===3?78:wid===4?30:wid===5?68:wid===6?48:34)*(shooter.damageBoostUntil>now?1.2:1);const absorbed=Math.min(victim.shield||0,damage);victim.shield=Math.max(0,(victim.shield||0)-absorbed);damage-=absorbed;victim.hp-=damage;
      if(victim.hp<=0){
        if(shooter.credits!==undefined)shooter.credits=Math.min(CREDIT_CAP,(shooter.credits||0)+KILL_CREDITS);
        victim.hp=0;victim.alive=false;if(room.mode==="SPIKE")checkSpikeElimination(room);else awardMatchPoint(room,shooter.team);
        for(const p of room.players)if(!p.bot)send(clients.get(p.id),"combat_event",{event:"elimination",target:victim.id,killer:shooter.id,shooter:shooter.id,score:room.score});
        if(room.mode!=="SPIKE")setTimeout(()=>{if(room.status!=="started")return;victim.hp=100;victim.alive=true;victim.position={x:victim.team==="ALPHA"?-4:4,y:1.7,z:victim.team==="ALPHA"?13:-13,yaw:victim.team==="ALPHA"?0:Math.PI};},3000);
      }else send(clients.get(shooter.id),"combat_event",{event:"hit",target:victim.id,shooter:shooter.id,hp:victim.hp});
    }
    return;
  }
  if(message.type==="ability"&&client.roomCode){
    const room=rooms.get(client.roomCode),player=room?.players.find(p=>p.id===client.id),now=Date.now();
    const index=Math.max(0,Math.min(3,Number(message.index)|0));
    if(!room||room.status!=="started"||!player?.alive||(room.mode==="SPIKE"&&room.phase!=="combat"))return send(client,"ability_result",{ok:false,index,message:"CAPACITÉ INDISPONIBLE"});
    player.abilityReadyAt ||= [0,0,0,0];
    if(now<(player.abilityReadyAt[index]||0))return send(client,"ability_result",{ok:false,index,remaining:Math.ceil((player.abilityReadyAt[index]-now)/1000),message:"CAPACITÉ EN RECHARGE"});
    const yaw=Number(message.yaw)||player.position.yaw||0,dx=-Math.sin(yaw),dz=-Math.cos(yaw);
    const agent=String(player.agent||"NYX");
    let cooldown=ABILITY_COOLDOWNS[index],messageText="CAPACITÉ ACTIVÉE";
    if(index===0){
      const sig=AGENT_SIGNATURES[agent]||AGENT_SIGNATURES.NYX;
      cooldown=sig.cooldown;
      const enemies=room.players.filter(p=>p.team!==player.team&&p.alive);
      const nearby=enemies.filter(p=>Math.hypot(p.position.x-player.position.x,p.position.z-player.position.z)<=(sig.range||22));
      if(sig.kind==="reveal"){
        nearby.forEach(p=>p.revealedUntil=now+sig.duration);
        messageText=nearby.length?"SIGNATURE : "+nearby.length+" CIBLE(S) REPÉRÉE(S)":"SIGNATURE : AUCUNE CIBLE";
      }else if(sig.kind==="dash"){
        for(let step=0;step<14;step++)moveWithCollision(player,dx*sig.distance/14,dz*sig.distance/14);
        messageText="SIGNATURE : PERCÉE";
      }else if(sig.kind==="heal"){
        const before=player.hp;player.hp=Math.min(100,player.hp+sig.amount);
        messageText="SIGNATURE : SOIN +"+(player.hp-before)+" PV";
      }else if(sig.kind==="fortify"){
        player.shield=Math.min(100,(player.shield||0)+sig.shield);player.shieldUntil=now+6500;
        messageText="SIGNATURE : BOUCLIER +"+sig.shield;
      }else if(sig.kind==="disrupt"||sig.kind==="zone"){
        nearby.forEach(p=>{p.slowUntil=now+sig.duration;p.revealedUntil=Math.max(p.revealedUntil||0,now+1200);});
        messageText="SIGNATURE : "+nearby.length+" ADVERSAIRE(S) PERTURBÉ(S)";
      }else if(sig.kind==="blind"){
        nearby.forEach(p=>p.blindUntil=now+sig.duration);
        messageText="SIGNATURE : "+nearby.length+" ADVERSAIRE(S) ÉBLOUI(S)";
      }else if(sig.kind==="burst"){
        let total=0;
        nearby.forEach(p=>{let damage=sig.damage,absorbed=Math.min(p.shield||0,damage);p.shield=Math.max(0,(p.shield||0)-absorbed);damage-=absorbed;p.hp=Math.max(0,p.hp-damage);total+=damage;if(p.hp<=0){p.alive=false;if(room.mode==="SPIKE")checkSpikeElimination(room);else awardMatchPoint(room,player.team);for(const q of room.players)if(!q.bot)send(clients.get(q.id),"combat_event",{event:"elimination",target:p.id,killer:player.id,shooter:player.id,score:room.score});}});
        messageText="SIGNATURE : IMPACT "+total+" DÉGÂTS";
      }else if(sig.kind==="veil"){
        player.veilUntil=now+sig.duration;messageText="SIGNATURE : VOILE ACTIF";
      }
    }else{
      const skill=(AGENT_UTILITY_KITS[agent]||AGENT_UTILITY_KITS.NYX)[index-1];
      cooldown=skill.cooldown;
      const enemies=room.players.filter(p=>p.team!==player.team&&p.alive);
      const allies=room.players.filter(p=>p.team===player.team&&p.alive);
      const nearbyEnemies=enemies.filter(p=>Math.hypot(p.position.x-player.position.x,p.position.z-player.position.z)<=(skill.range||18));
      const nearbyAllies=allies.filter(p=>Math.hypot(p.position.x-player.position.x,p.position.z-player.position.z)<=(skill.range||12));
      if(skill.kind==="heal"||skill.kind==="teamHeal"){
        const targets=skill.kind==="heal"?[player]:nearbyAllies;
        let restored=0;for(const target of targets){const before=target.hp;target.hp=Math.min(100,target.hp+skill.amount);restored+=target.hp-before;}
        messageText="SOUTIEN : +"+restored+" PV";
      }else if(skill.kind==="fortify"||skill.kind==="teamFortify"||skill.kind==="teamShield"){
        const targets=skill.kind==="fortify"?[player]:nearbyAllies;
        for(const target of targets){target.shield=Math.min(100,(target.shield||0)+skill.shield);target.shieldUntil=now+6500;}
        messageText="PROTECTION : "+targets.length+" OPÉRATEUR(S)";
      }else if(skill.kind==="boost"){
        player.damageBoostUntil=now+skill.duration;messageText="SURCHARGE : "+Math.ceil(skill.duration/1000)+" S";
      }else if(skill.kind==="dash"){
        for(let step=0;step<14;step++)moveWithCollision(player,dx*skill.distance/14,dz*skill.distance/14);
        messageText="MOBILITÉ : PERCÉE";
      }else if(skill.kind==="reveal"){
        nearbyEnemies.forEach(p=>p.revealedUntil=now+skill.duration);
        messageText="SCAN : "+nearbyEnemies.length+" CIBLE(S)";
      }else if(skill.kind==="blind"){
        nearbyEnemies.forEach(p=>p.blindUntil=now+skill.duration);
        messageText="FLASH : "+nearbyEnemies.length+" ADVERSAIRE(S)";
      }else if(skill.kind==="disrupt"){
        nearbyEnemies.forEach(p=>{p.slowUntil=now+skill.duration;p.revealedUntil=Math.max(p.revealedUntil||0,now+1000);});
        messageText="PERTURBATION : "+nearbyEnemies.length+" CIBLE(S)";
      }else if(skill.kind==="burst"){
        let total=0,kills=0;
        for(const target of nearbyEnemies){
          let damage=skill.damage,absorbed=Math.min(target.shield||0,damage);target.shield=Math.max(0,(target.shield||0)-absorbed);damage-=absorbed;
          target.hp=Math.max(0,target.hp-damage);total+=damage;
          if(target.hp<=0&&target.alive){
            target.alive=false;kills++;if(player.credits!==undefined)player.credits=Math.min(CREDIT_CAP,(player.credits||0)+KILL_CREDITS);
            if(room.mode==="SPIKE")checkSpikeElimination(room);else awardMatchPoint(room,player.team);
            for(const q of room.players)if(!q.bot)send(clients.get(q.id),"combat_event",{event:"elimination",target:target.id,killer:player.id,shooter:player.id,score:room.score});
          }
        }
        messageText="IMPACT : "+total+" DÉGÂTS · "+kills+" ÉLIMINATION(S)";
      }else if(skill.kind==="veil"){
        player.veilUntil=now+skill.duration;messageText="CAMOUFLAGE : ACTIF";
      }
    }
    player.abilityReadyAt[index]=now+cooldown;
    send(client,"ability_result",{ok:true,index,cooldown,readyAt:player.abilityReadyAt[index],message:messageText,hp:player.hp,shield:player.shield||0,position:player.position});
    for(const teammate of room.players)if(!teammate.bot&&teammate.team===player.team)send(clients.get(teammate.id),"ability_event",{index,agent,player:player.id,position:player.position,marked: index===0?room.players.filter(p=>p.team!==player.team&&p.revealedUntil>now).map(p=>p.id):[]});
    return;
  }
  if(message.type==="spike_interact"&&client.roomCode){
    const room=rooms.get(client.roomCode),player=room?.players.find(p=>p.id===client.id);
    if(!room||room.status!=="started"||room.mode!=="SPIKE"||room.phase!=="combat"||!player?.alive)return;
    const x=player.position.x,z=player.position.z;
    const nearA=Math.hypot(x+20,z+4)<3.2,nearB=Math.hypot(x-20,z+4)<3.2;
    if(!room.spike?.planted&&player.team===(room.attackTeam||"ALPHA")&&(nearA||nearB)){
      room.spike={planted:true,site:nearA?"A":"B",plantAt:Date.now(),explodeAt:Date.now()+45000,defusing:false,defuseAt:0};
      for(const p of room.players)if(p.team===player.team)p.credits=Math.min(CREDIT_CAP,(p.credits||0)+SPIKE_PLANT_CREDITS);
      for(const p of room.players)if(!p.bot)send(clients.get(p.id),"spike_state",{spike:room.spike});return;
    }
    if(room.spike?.planted&&player.team!== (room.attackTeam||"ALPHA")&&(nearA||nearB)&&((room.spike.site==="A"&&nearA)||(room.spike.site==="B"&&nearB))){
      if(!room.spike.defusing||room.spike.defuser!==player.id){room.spike.defusing=true;room.spike.defuseAt=Date.now()+5000;room.spike.defuser=player.id;}
      for(const p of room.players)if(!p.bot)send(clients.get(p.id),"spike_state",{spike:room.spike});return;
    }
    send(client,"error",{message:"Approche du site A ou B avec le bon rôle pour interagir."});return;
  }
  if(message.type==="buy"&&client.roomCode){
    const room=rooms.get(client.roomCode),player=room?.players.find(p=>p.id===client.id);
    if(!room||room.status!=="started"||room.mode!=="SPIKE"||room.phase!=="buy"||!player?.alive)return send(client,"buy_result",{ok:false,message:"ACHATS FERMÉS"});
    const name=String(message.weapon||""),item=WEAPON_SHOP[name];
    if(!item)return send(client,"buy_result",{ok:false,message:"ARME INDISPONIBLE"});
    if((player.credits||0)<item.cost)return send(client,"buy_result",{ok:false,message:"CRÉDITS INSUFFISANTS",credits:player.credits||0});
    player.credits=(player.credits||0)-item.cost;player.weapon=name;player.maxAmmo=item.ammo;player.ammo=item.ammo;player.reloadUntil=0;
    send(client,"buy_result",{ok:true,message:name+" ÉQUIPÉE",weapon:name,credits:player.credits,ammo:player.ammo,maxAmmo:player.maxAmmo});
    return;
  }
  if(message.type==="buy_armor"&&client.roomCode){
    const room=rooms.get(client.roomCode),player=room?.players.find(p=>p.id===client.id);
    if(!room||room.status!=="started"||room.mode!=="SPIKE"||room.phase!=="buy"||!player?.alive)return send(client,"buy_result",{ok:false,message:"ACHATS FERMÉS"});
    const tier=message.tier==="heavy"?"heavy":"light",cost=tier==="heavy"?1000:400,shield=tier==="heavy"?50:25;
    if((player.armorTier||0)>=(tier==="heavy"?2:1))return send(client,"buy_result",{ok:false,message:"PROTECTION DÉJÀ ÉQUIPÉE",credits:player.credits||0});
    if((player.credits||0)<cost)return send(client,"buy_result",{ok:false,message:"CRÉDITS INSUFFISANTS",credits:player.credits||0});
    player.credits-=cost;player.armorTier=tier==="heavy"?2:1;player.shield=shield;
    send(client,"buy_result",{ok:true,message:tier==="heavy"?"ARMURE LOURDE ÉQUIPÉE":"ARMURE LÉGÈRE ÉQUIPÉE",credits:player.credits,shield:player.shield});
    return;
  }
  if (message.type === "reload" && client.roomCode) {
    const room=rooms.get(client.roomCode),player=room?.players.find(p=>p.id===client.id),now=Date.now();
    if(player?.alive&&room?.status==="started"&&player.ammo<(player.maxAmmo||25)&&!player.reloadUntil&&now-(player.lastReload||0)>1700){player.reloadUntil=now+1450;player.lastReload=now;send(client,"reload_started",{duration:1450});}
    return;
  }
  if (message.type === "update_profile" && client.roomCode) {
    const room = rooms.get(client.roomCode);
    const player = room?.players.find(p => p.id === client.id);
    if (player) {
      player.agent = String(message.agent || player.agent).slice(0, 12);
      player.map = String(message.map || player.map).slice(0, 24);
      broadcastRoom(room);
    }
  }
}

function finishSpikeRound(room,team,result){
  if(room.status!=="started")return;
  room.score[team]=(room.score[team]||0)+1;
  for(const player of room.players){
    if(player.team===team){player.credits=Math.min(CREDIT_CAP,(player.credits||0)+ROUND_WIN_CREDITS);player.lossStreak=0;}
    else{player.lossStreak=(player.lossStreak||0)+1;const bonus=LOSS_BONUS[Math.min(LOSS_BONUS.length-1,player.lossStreak-1)];player.credits=Math.min(CREDIT_CAP,(player.credits||0)+bonus);}
  }
  room.roundResult=result;
  room.roundNotified=false;
  if(room.score[team]>=13){room.status="match_over";room.roundResetAt=0;room.matchResult="VICTOIRE "+team+" — 13 MANCHES";}
  else{room.status="round_over";room.roundResetAt=Date.now()+7000;}
}
function checkSpikeElimination(room){
  if(room.mode!=="SPIKE"||room.status!=="started")return;
  for(const team of ["ALPHA","BRAVO"]){
    if(!room.players.some(p=>p.team===team&&p.alive)){
      const winner=team==="ALPHA"?"BRAVO":"ALPHA";
      finishSpikeRound(room,winner,"ÉQUIPE ÉLIMINÉE — "+winner);
      return;
    }
  }
}
function awardMatchPoint(room,team){
  room.score[team]=(room.score[team]||0)+1;
  if(room.mode!=="SPIKE"&&room.score[team]>=13){
    room.status="match_over";
    room.matchResult="VICTOIRE "+team+" — 13 ÉLIMINATIONS";
    room.roundNotified=false;
  }
}
function startMatch(room) {
  if (room.status === "started") return;
  room.map=room.players[0]?.map||"PHANTOM CITY";
  for(const player of room.players)player.map=room.map;
  for (const team of ["ALPHA", "BRAVO"]) {
    let count = room.players.filter(p => p.team === team).length;
    while (count < TEAM_SIZE) {
      const index = count++;
      room.players.push({ id: "bot-" + randomUUID(), name: (team === "ALPHA" ? "PHANTOM-" : "HOSTILE-") + count,
        agent: ["NYX", "PULSE", "KAIRO", "VANTA", "RIFT", "ORACLE"][(index + (team === "BRAVO" ? 3 : 0)) % 6], map: room.players[0]?.map || "PHANTOM CITY", team, bot: true, hp: 100, alive: true,
        lastShot: Date.now() + 1000 + index * 300, nextAbility: Date.now() + 5000 + index * 900,
        position: { x: (team === "ALPHA" ? -1 : 1) * (3 + index * 2), y: 1.7, z: team === "ALPHA" ? 12 + index : -12 - index, yaw: team === "ALPHA" ? 0 : Math.PI } });
    }
  }
  for(const player of room.players){player.credits=800;player.weapon="PH-9";player.maxAmmo=25;player.ammo=25;}
  room.status = "started"; room.score = { ALPHA: 0, BRAVO: 0 }; room.roundNumber=1; room.attackTeam="ALPHA"; room.startedAt = Date.now(); room.phase=room.mode==="SPIKE"?"buy":"combat"; room.buyPhaseUntil=room.mode==="SPIKE"?Date.now()+buyDurationForRound(1)*1000:0; room.roundStartedAt=room.mode==="SPIKE"?room.buyPhaseUntil:Date.now(); room.spike={planted:false,site:null,plantAt:0,explodeAt:0,defusing:false,defuseAt:0}; room.roundNotified=false;
  broadcastRoom(room);
  const state = matchState(room);
  for (const p of room.players) if (!p.bot) send(clients.get(p.id), "game_start", { room: roomSnapshot(room), ...state, selfId: p.id });
}
function matchState(room) {
  return { players: room.players.map(p => ({ id:p.id, name:p.name, agent:p.agent, team:p.team, bot:!!p.bot, hp:p.hp, shield:p.shield||0, ammo:p.ammo??25, maxAmmo:p.maxAmmo??25, weapon:p.weapon||"PH-9", credits:p.credits??800, alive:p.alive, revealed:!!(p.revealedUntil>Date.now()), position:p.position })), score:room.score, mode:room.mode||"CLASSIQUE 5V5", phase:room.phase||"combat", buyRemaining:room.phase==="buy"?Math.max(0,Math.ceil(((room.buyPhaseUntil||Date.now())-Date.now())/1000)):0, round:room.roundNumber||1, attackTeam:room.attackTeam||"ALPHA", defendTeam:(room.attackTeam||"ALPHA")==="ALPHA"?"BRAVO":"ALPHA", spike:room.spike||null, remaining:room.mode==="SPIKE"?(room.phase==="buy"?Math.max(0,Math.ceil(((room.buyPhaseUntil||Date.now())-Date.now())/1000)):Math.max(0,100-Math.floor((Date.now()-(room.roundStartedAt||Date.now()))/1000))):Math.max(0,300-Math.floor((Date.now()-room.startedAt)/1000)) };
}
setInterval(() => {
  for (const room of rooms.values()) {
    const now=Date.now();
    if(room.status==="match_over"){
      if(!room.roundNotified){for(const p of room.players)if(!p.bot)send(clients.get(p.id),"match_over",{result:room.matchResult||room.roundResult,score:room.score});room.roundNotified=true;}
      continue;
    }
    if(room.status==="round_over"){
      if(!room.roundNotified){
        for(const p of room.players)if(!p.bot)send(clients.get(p.id),"round_over",{result:room.roundResult,score:room.score});
        room.roundNotified=true;
      }
      if(room.mode==="SPIKE"&&room.roundResetAt&&now>=room.roundResetAt){
        room.players.forEach((p,index)=>{p.hp=100;p.alive=true;p.shield=0;p.armorTier=0;p.shieldUntil=0;p.damageBoostUntil=0;p.abilityReadyAt=[0,0,0,0];p.weapon="PH-9";p.maxAmmo=25;p.ammo=25;p.reloadUntil=0;p.position={x:p.team==="ALPHA"?-4-(index%5)*1.5:4+(index%5)*1.5,y:1.7,z:p.team==="ALPHA"?13+Math.floor(index/5)*1.4:-13-Math.floor(index/5)*1.4,yaw:p.team==="ALPHA"?0:Math.PI};});
        room.spike={planted:false,site:null,plantAt:0,explodeAt:0,defusing:false,defuseAt:0};
        room.roundResetAt=0;room.roundNotified=false;room.status="started";room.phase="buy";room.roundNumber=(room.roundNumber||1)+1;room.buyPhaseUntil=now+buyDurationForRound(room.roundNumber)*1000;room.roundStartedAt=room.buyPhaseUntil;if(room.roundNumber===13){room.attackTeam=room.attackTeam==="ALPHA"?"BRAVO":"ALPHA";for(const p of room.players){p.credits=800;p.lossStreak=0;p.weapon="PH-9";p.maxAmmo=25;p.ammo=25;}}
        for(const p of room.players)if(!p.bot)send(clients.get(p.id),"round_start",{round:room.roundNumber,score:room.score,phase:"buy",buyRemaining:buyDurationForRound(room.roundNumber),credits:p.credits,weapon:p.weapon,attackTeam:room.attackTeam,defendTeam:room.attackTeam==="ALPHA"?"BRAVO":"ALPHA"});
        broadcastRoom(room);
      }
      continue;
    }
    if (room.status !== "started") continue;
    if(room.mode!=="SPIKE"&&now-room.startedAt>=300000){room.status="match_over";room.matchResult=room.score.ALPHA===room.score.BRAVO?"TEMPS ÉCOULÉ — ÉGALITÉ":room.score.ALPHA>room.score.BRAVO?"TEMPS ÉCOULÉ — ALPHA":"TEMPS ÉCOULÉ — BRAVO";room.roundNotified=false;}
    if(room.mode==="SPIKE"&&room.phase==="buy"&&now>=(room.buyPhaseUntil||0)){room.phase="combat";room.roundStartedAt=now;for(const p of room.players)if(!p.bot)send(clients.get(p.id),"round_live",{remaining:100});}
    if(room.mode==="SPIKE"&&room.phase==="combat"&&room.status==="started"&&!room.spike?.planted&&now-(room.roundStartedAt||room.startedAt)>=100000){const winner=room.attackTeam==="ALPHA"?"BRAVO":"ALPHA";finishSpikeRound(room,winner,"TEMPS ÉCOULÉ — "+winner);}
    if(room.mode==="SPIKE"&&room.phase==="combat"&&room.spike?.planted&&room.status==="started"){
      if(room.spike.defusing&&room.spike.defuser){const defuser=room.players.find(p=>p.id===room.spike.defuser),site=room.spike.site==="A"?{x:-20,z:-4}:{x:20,z:-4};if(!defuser?.alive||Math.hypot(defuser.position.x-site.x,defuser.position.z-site.z)>3.5){room.spike.defusing=false;room.spike.defuseAt=0;room.spike.defuser=null;for(const p of room.players)if(!p.bot)send(clients.get(p.id),"spike_state",{spike:room.spike});}}
      if(room.spike.defusing&&now>=room.spike.defuseAt){room.spike.planted=false;finishSpikeRound(room,room.attackTeam==="ALPHA"?"BRAVO":"ALPHA","DÉSAMORÇAGE — "+(room.attackTeam==="ALPHA"?"BRAVO":"ALPHA"));}
      else if(now>=room.spike.explodeAt){room.spike.planted=false;finishSpikeRound(room,room.attackTeam||"ALPHA","SPIKE EXPLOSÉE — "+(room.attackTeam||"ALPHA"));}
    }
    if(room.status==="round_over"){if(!room.roundNotified){for(const p of room.players)if(!p.bot)send(clients.get(p.id),"round_over",{result:room.roundResult,score:room.score});room.roundNotified=true;}continue;}
    for(const player of room.players){if(player.shieldUntil&&now>=player.shieldUntil){player.shield=0;player.shieldUntil=0;}if(player.reloadUntil&&now>=player.reloadUntil){player.reloadUntil=0;player.ammo=player.maxAmmo||25;if(!player.bot)send(clients.get(player.id),"reload_complete",{ammo:player.ammo});}}
    const distance2D = (a,b) => Math.hypot(a.position.x-b.position.x,a.position.z-b.position.z);
    const moveToward = (bot, target, amount) => {
      const dx=target.position.x-bot.position.x,dz=target.position.z-bot.position.z,dist=Math.hypot(dx,dz)||1;
      bot.position.x+=dx/dist*amount;bot.position.z+=dz/dist*amount;
      return {dx,dz,dist};
    };
    for (const bot of room.players.filter(p => p.bot && p.alive)) {
      if(room.mode==="SPIKE"&&room.phase==="buy")continue;
      // Objective decisions take priority over ordinary combat.
      if(room.mode==="SPIKE"&&room.phase==="combat"&&bot.team===(room.attackTeam||"ALPHA")&&!room.spike?.planted){
        const sites=[{x:-20,z:-4,site:"A"},{x:20,z:-4,site:"B"}];
        sites.sort((a,b)=>Math.hypot(a.x-bot.position.x,a.z-bot.position.z)-Math.hypot(b.x-bot.position.x,b.z-bot.position.z));
        const site=sites[0],dist=Math.hypot(site.x-bot.position.x,site.z-bot.position.z);
        if(dist>2.2){moveWithCollision(bot,(site.x-bot.position.x)/(dist||1)*.15,(site.z-bot.position.z)/(dist||1)*.15);bot.position.yaw=Math.atan2(-(site.x-bot.position.x),-(site.z-bot.position.z));}
        else{room.spike={planted:true,site:site.site,plantAt:now,explodeAt:now+45000,defusing:false,defuseAt:0};for(const p of room.players)if(!p.bot)send(clients.get(p.id),"spike_state",{spike:room.spike});}
        continue;
      }
      if(room.mode==="SPIKE"&&room.phase==="combat"&&bot.team!==(room.attackTeam||"ALPHA")&&room.spike?.planted){
        const site=room.spike.site==="A"?{x:-20,z:-4}:{x:20,z:-4},dist=Math.hypot(site.x-bot.position.x,site.z-bot.position.z);
        if(dist>2.2){moveWithCollision(bot,(site.x-bot.position.x)/(dist||1)*.15,(site.z-bot.position.z)/(dist||1)*.15);bot.position.yaw=Math.atan2(-(site.x-bot.position.x),-(site.z-bot.position.z));}
        else if(!room.spike.defusing){room.spike.defusing=true;room.spike.defuseAt=now+5000;room.spike.defuser=bot.id;for(const p of room.players)if(!p.bot)send(clients.get(p.id),"spike_state",{spike:room.spike});}
        continue;
      }
      const enemies=room.players.filter(p=>p.alive&&p.team!==bot.team);
      if(!enemies.length)continue;
      // Prefer vulnerable opponents, but avoid abandoning a nearby fight for a distant target.
      let target=enemies[0],bestScore=Infinity;
      for(let i=0;i<enemies.length;i++){
        const candidate=enemies[i];
        const score=distance2D(bot,candidate)+(candidate.hp??100)*.035-(candidate.id===bot.lastTarget?2:0);
        if(score<bestScore){bestScore=score;target=candidate;}
      }
      const {dx,dz,dist}=moveToward(bot,target,0);
      bot.lastTarget=target.id;
      bot.abilityReadyAt ||= [0,0,0,0];
      if(bot.agent==="ORACLE"&&bot.hp<62&&now>bot.abilityReadyAt[1]){bot.hp=Math.min(100,bot.hp+20);bot.abilityReadyAt[1]=now+24000;}
      else if(bot.agent==="VANTA"&&(bot.shield||0)<10&&now>bot.abilityReadyAt[3]){bot.shield=30;bot.shieldUntil=now+6000;bot.abilityReadyAt[3]=now+30000;}
      else if(bot.agent==="KAIRO"&&dist>12&&now>bot.abilityReadyAt[2]){for(let step=0;step<10;step++)moveWithCollision(bot,dx/(dist||1)*.42,dz/(dist||1)*.42);bot.abilityReadyAt[2]=now+14000;}
      else if(bot.agent==="PULSE"&&dist<18&&now>bot.abilityReadyAt[0]){target.revealedUntil=now+3000;bot.abilityReadyAt[0]=now+18000;}
      else if(bot.agent==="RIFT"&&dist<20&&now>bot.abilityReadyAt[1]){bot.damageBoostUntil=now+4500;bot.abilityReadyAt[1]=now+24000;}
      else if(bot.agent==="NYX"&&bot.hp<75&&now>bot.abilityReadyAt[3]){bot.shield=25;bot.shieldUntil=now+5000;bot.abilityReadyAt[3]=now+30000;}
      const desired=dist>17?1:dist<7?-1:0;
      const strafe=Math.sin(now/850+(Number(bot.id.slice(-2).charCodeAt?.(0))||0))*.055;
      if(desired>0)moveWithCollision(bot,dx/(dist||1)*.13,dz/(dist||1)*.13);
      else if(desired<0)moveWithCollision(bot,-dx/(dist||1)*.09,-dz/(dist||1)*.09);
      moveWithCollision(bot,(-dz/(dist||1))*strafe,(dx/(dist||1))*strafe);
      if(dist>19&&now>(bot.nextAbility||0)){
        moveWithCollision(bot,dx/(dist||1)*1.25,dz/(dist||1)*1.25);bot.nextAbility=now+9500+Math.random()*2500;
      }
      bot.position.x=Math.max(-28,Math.min(28,bot.position.x));bot.position.z=Math.max(-24,Math.min(24,bot.position.z));
      bot.position.yaw=Math.atan2(-dx,-dz);
      if(dist<38&&now>(bot.lastShot||0)){
        bot.lastShot=now+720+Math.random()*520;
        const accuracy=Math.max(.16,Math.min(.72,.76-dist*.014));
        if(Math.random()<accuracy&&!lineBlocked(bot.position.x,bot.position.z,target.position.x,target.position.z,bot.map)){
          let botDamage=(dist<10?12:dist<22?9:6)*(bot.damageBoostUntil>now?1.2:1);const absorbed=Math.min(target.shield||0,botDamage);target.shield=Math.max(0,(target.shield||0)-absorbed);botDamage-=absorbed;target.hp-=botDamage;
          if(target.hp<=0){
            target.hp=0;target.alive=false;if(room.mode==="SPIKE")checkSpikeElimination(room);else awardMatchPoint(room,bot.team);
            for(const p of room.players)if(!p.bot)send(clients.get(p.id),"combat_event",{event:"elimination",target:target.id,killer:bot.id,shooter:bot.id,score:room.score});
            if(room.mode!=="SPIKE")setTimeout(()=>{if(room.status!=="started")return;target.hp=100;target.alive=true;target.position={x:target.team==="ALPHA"?-4:4,y:1.7,z:target.team==="ALPHA"?13:-13,yaw:target.team==="ALPHA"?0:Math.PI};},3000);
          } else if(!target.bot) send(clients.get(target.id),"combat_event",{event:"bot_hit",target:target.id,shooter:bot.id,hp:target.hp});
        }
      }
    }
    const state = matchState(room);
    for (const p of room.players) if (!p.bot) send(clients.get(p.id), "match_state", state);
  }
}, TICK_MS);
wss.on("connection", socket => {
  const client = { id: randomUUID(), socket, roomCode: null, name: "OPÉRATEUR", profile: {} };
  clients.set(client.id, client);
  socket.on("message", raw => {
    if (raw.length > 4096) return socket.close(1009, "Message too large");
    try { handle(client, JSON.parse(raw.toString())); } catch { send(socket, "error", { message: "Message invalide." }); }
  });
  socket.on("close", () => {
    leaveQueue(client);
    removeFromRoom(client);
    clients.delete(client.id);
  });
  socket.on("error", () => {});
  send(socket, "hello", { id: client.id, maxParty: MAX_PARTY });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`PROJECT PHANTOM matchmaking listening on ${PORT}`);
});
