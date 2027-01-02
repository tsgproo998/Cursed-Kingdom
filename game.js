
// ---------- Content: add upgrades and enemies here ----------
const UPGRADES={
 damage:{name:'Damage',cost:10,growth:1.18,val:l=>6*Math.pow(1.13,l),fmt:v=>Math.round(v)+' per bolt'},
 speed:{name:'Attack speed',cost:20,growth:1.28,max:40,val:l=>1+.1*l,fmt:v=>v.toFixed(1)+' bolts/sec'},
 crit:{name:'Critical chance',cost:25,growth:1.25,max:30,val:l=>.05+.02*l,fmt:v=>Math.round(v*100)+'% for ×2.5'},
 health:{name:'Castle health',cost:15,growth:1.18,val:l=>100*Math.pow(1.14,l),fmt:v=>Math.round(v)+' max'},
// flat health per second, uneven steps
 regen:{name:'Castle regeneration',cost:40,growth:1.33,max:20,val:l=>[0,.5,1,1.24,1.8,2.4,3.1,3.65,4.5,5.4,6.2,7.5,8.6,10,11.7,13.4,15.5,17.8,20.4,23.5,27][l],fmt:v=>v.toFixed(2)+' health/s'},
};
const FOES={
 ghoul:{hp:1,speed:2.7,dmg:1,size:1,weave:.12,color:'#e3dabf'},
 imp:{hp:.5,speed:5.6,dmg:.7,size:.8,weave:.3,color:'#d4526a'},
 mage:{hp:.9,speed:2.4,dmg:1.1,size:1.05,weave:.1,stop:15,ranged:true,color:'#b05cff'},
 brute:{hp:3.4,speed:1.5,dmg:2.8,size:1.55,weave:.05,color:'#8389a6'},
 boss:{hp:1,speed:1.1,dmg:3,size:2.9,weave:.03,color:'#b9324a'}
};
// Add levels or worlds here
const WORLDS=[{name:'The Forgotten Kingdom',levels:[{name:'The Fallen Gate',sky:['#090716','#2b1747','#70315a'],hp:10,growth:1.2,dmg:1.14,gold:3,
 boss:{name:'The Gravewarden',hp:25,skin:0},bonus:{gold:500,souls:10},
waves:[{to:5,foes:['ghoul','ghoul','imp']},{to:10,foes:['ghoul','imp','mage','brute','ghoul']},{to:15,foes:['brute','imp','mage','ghoul','mage']},{to:19,foes:['brute','imp','mage','ghoul'],elite:.4},{to:20,boss:true}]}]}];
// name, colour, description, [upgrade, effect text] x2, special attack
const SCHOOLS={
 inferno:{name:'Inferno',color:'#ff7a2f',about:'Fire and explosions. Bolts burn.',special:'Meteor Shower',up:[['Searing flames',l=>'burn '+(30+6*l)+'% damage/s'],['Meteor power',l=>'meteor ×'+(1.6+.25*l).toFixed(2)]]},
 storm:{name:'Storm',color:'#ffe45c',about:'Lightning and thunder. Bolts chain.',special:'Lightning Rain',up:[['Chain lightning',l=>'chain '+(35+5*l)+'% damage'],['Storm power',l=>'strike ×'+(2+.3*l).toFixed(1)]]},
 shadow:{name:'Shadow',color:'#a65cff',about:'Darkness and shadow warriors. Bolts may strike twice.',special:'Shadow Army',up:[['Umbral echo',l=>(20+3*l)+'% chance of a second hit'],['Army strength',l=>'warriors hit ×'+(.35+.05*l).toFixed(2)]]},
 blood:{name:'Blood Magic',color:'#ff3355',about:'Blood energy and curses. Kills heal.',special:'Blood Curse',up:[['Sanguine bolts',l=>'+'+(40+8*l)+'% damage, costs health'],['Blood territory',l=>'+'+Math.round(l*7)+'% territory damage']]}
};
const KEY='cursed-kingdom-v1',GY=290,WALL=118;

// ---------- State and save ----------
const fresh=()=>({v:4,cd:[0,0],terr:0,magic:null,world:1,level:1,wave:1,gold:0,souls:0,done:{},unlocked:1,inRun:false,result:null,run:{kills:0,gold:0,souls:0},
 levels:{damage:0,speed:0,crit:0,health:0,greed:0,regen:0,m1:0,m2:0}});
let S=fresh();
try{const r=localStorage.getItem(KEY);if(r&&!localStorage.getItem(KEY+'-backup-1.6'))localStorage.setItem(KEY+'-backup-1.6',r)}catch(e){}
try{const raw=localStorage.getItem(KEY),d=JSON.parse(raw);if(d&&d.levels){
 S={...S,...d,levels:{...S.levels,...d.levels}};
 if((d.v||0)<4){localStorage.setItem(KEY+'-backup-v'+(d.v||2),raw);S.v=4}
 if(!d.v){S.v=3;S.wave=Math.floor((Math.min(d.wave,20)-1)/5)*5+1;S.inRun=true;delete S.best}
}}catch(e){}
// ---------- Permanent profile: never wiped by New game ----------
const META='ck-meta-v1';
let M={st:{kills:0,waves:0,bosses:0,gold:0,rushes:0,ranged:0,falls:0},claimed:{},daily:{last:0,streak:0},set:{q:null,zoom:1.18,fps:false}};
try{const d=JSON.parse(localStorage.getItem(META));if(d)M={st:{...M.st,...d.st},claimed:{...d.claimed},daily:{...M.daily,...d.daily},set:{...M.set,...d.set}}}catch(e){}
// Single door for every reward, so optional rewarded ads can plug in later
function grant(r,mult=1){S.gold+=(r.gold||0)*mult;S.souls+=(r.souls||0)*mult;save()}
const AD_REWARDS={bonusGold:{gold:250},bonusSouls:{souls:3},dailyMultiplier:2};
const Ads={available:()=>false,showRewarded:async()=>false}; // no SDK yet, so no ad buttons
let savedStamp=S.stamp||0;
const save=()=>{try{const d=JSON.parse(localStorage.getItem(KEY));
 if(d&&d.stamp>savedStamp){if(!document.hidden)location.reload();return}
 S.stamp=savedStamp=Math.max(Date.now(),savedStamp+1);localStorage.setItem(KEY,JSON.stringify(S));localStorage.setItem(META,JSON.stringify(M))}catch(e){}};
// v1.7 migration: refund the removed upgrade and let retired magics choose again
if(S.levels.greed>0){for(let l=0;l<S.levels.greed;l++)S.gold+=Math.floor(30*Math.pow(1.3,l));S.levels.greed=0}
if(S.magic&&!SCHOOLS[S.magic])S.magic=null;
const LV=()=>WORLDS[S.world-1].levels[S.level-1];
const BOOST={damage:1.35,health:1.5},invading=()=>rush==='DARK INVASION';
const stat=k=>UPGRADES[k].val(S.levels[k])*(invading()&&BOOST[k]||1);
const price=k=>Math.floor(UPGRADES[k].cost*Math.pow(UPGRADES[k].growth,S.levels[k]));
const soulCost=k=>UPGRADES[k].soul?1+Math.floor(S.levels[k]/3):0;
function applyMagic(){const m=SCHOOLS[S.magic];if(!m)return;
 m.up.forEach(([name,fmt],i)=>UPGRADES['m'+(i+1)]={name,fmt,cost:i?90:60,growth:1.35,max:20,soul:true,val:l=>l})}
function choose(k){if(S.magic)return false;S.magic=k;applyMagic();save();return true}
let foes=[],shots=[],fx=[],allies=[],queue=[],spawnT=0,fireT=0,specT=5,hp=100,banner,bannerT=0,clock=0,shake=0,total=1,mode='menu';
const say=t=>{banner=t;bannerT=2.5};

// ---------- v1.7: sound ----------
let ac=null;const lastSfx={};
addEventListener('pointerdown',()=>{try{ac=ac||new AudioContext();ac.resume()}catch(e){}});
const SFX={shot:[[620,220,.07,'triangle',.02]],kill:[[180,55,.16,'square',.035]],boom:[[130,30,.3,'sawtooth',.07]],boss:[[90,38,.9,'sawtooth',.14],[140,55,.7,'square',.06]],inferno:[[320,40,.9,'sawtooth',.12]],storm:[[1500,60,.5,'square',.07]],shadow:[[70,230,.9,'sine',.2]],blood:[[230,50,1,'triangle',.2]],terr:[[150,520,.6,'triangle',.12]],win:[[392,392,.2,'triangle',.12,0],[523,523,.2,'triangle',.12,.18],[659,659,.6,'triangle',.12,.36]],lose:[[220,110,.5,'sawtooth',.1,0],[165,50,.9,'sawtooth',.1,.4]]};
function sfx(n){if(!ac||M.set.snd===false)return;const now=ac.currentTime;if(now-(lastSfx[n]||0)<.09)return;lastSfx[n]=now;
 for(const [f,to,d,type,vol,wait=0] of SFX[n]){const t=now+wait,o=ac.createOscillator(),v=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);v.gain.setValueAtTime(vol,t);v.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(v).connect(ac.destination);o.start(t);o.stop(t+d)}}
// ---------- v1.7: manual abilities ----------
const ICONS={"inferno": ["<circle cx=\"8\" cy=\"16\" r=\"5.5\"/><path d=\"M9 9 22 2l-7 9zM15 14l7-4-5 8zM6 9l6-7-2 7z\"/>", "<circle cx=\"12\" cy=\"12\" r=\"10.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-dasharray=\"4 2.5\"/><path d=\"M12 5c4 4 6 7 4 11-2 3-8 3-8-1 0-2 2-3 2-5 1 1 2 2 2 3 1-2 1-5 0-8z\"/>"], "storm": ["<path d=\"M6 11a4 4 0 0 1 1-8 5 5 0 0 1 10 1 3.5 3.5 0 0 1 0 7zM9 12l-4 6h3l-2 6 7-9h-3l2-3zM17 12l-3 5h2l-1 5 5-7h-2l2-3z\"/>", "<circle cx=\"12\" cy=\"12\" r=\"10.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-dasharray=\"4 2.5\"/><path d=\"M13 4 7 13h4l-1 7 7-10h-4z\"/>"], "shadow": ["<path d=\"M12 2c4 0 5 4 4 7l3 13H5L8 9C7 6 8 2 12 2zM4 9c2 0 3 2 2 4L4 22H0l2-9c-1-2 0-4 2-4zM20 9c2 0 3 2 2 4l2 9h-4l-2-9c-1-2 0-4 2-4z\"/>", "<circle cx=\"12\" cy=\"12\" r=\"10.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-dasharray=\"4 2.5\"/><path d=\"M14 5a7 7 0 1 0 5 10 6 6 0 0 1-5-10z\"/>"], "blood": ["<path d=\"M12 1c4 6 8 10 8 15a8 8 0 0 1-16 0c0-5 4-9 8-15zM8.5 11 7 12.5l3.500 3.500L7 19.500 8.500 21l3.500-3.500 3.500 3.500 1.500-1.500-3.500-3.500 3.500-3.500-1.500-1.500-3.500 3.500z\"/>", "<circle cx=\"12\" cy=\"12\" r=\"10.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-dasharray=\"4 2.5\"/><path d=\"M12 5c2.500 4 5 6 5 9a5 5 0 0 1-10 0c0-3 2.500-5 5-9z\"/>"]};
const OUTER=23.5,CD=[40,50],DUR=20;
const ABIL={inferno:['Meteor Shower','Flame Territory','#ff7a2f'],storm:['Lightning Rain','Electric Territory','#ffe45c'],shadow:['Shadow Army','Shadow Territory','#a65cff'],blood:['Blood Curse','Blood Territory','#ff3355']};
let strikes=[],cursed=false,tick=0;
function used(i){S.cd[i]=CD[i];S.run.abil=(S.run.abil||0)+1;M.st.abil=(M.st.abil||0)+1;sfx(i?'terr':S.magic);shake=.3;save()}
function cast1(){
 const m=S.magic;if(mode!=='play'||!m||S.cd[0]>0)return false;
 if(m==='blood'){if(cursed||!(foes.length+queue.length))return false;cursed=true; // halves this wave only
  for(const e of foes){e.hp*=.5;burst(e.x,size(e),e.z,ABIL[m][2],8)}ring(0,0,OUTER,ABIL[m][2])}
 else if(!foes.length)return false;
 if(m==='inferno'||m==='storm')for(let i=0;i<(m==='storm'?16:14);i++)strikes.push({t:i*.16,m});
 if(m==='shadow')for(let i=0;i<5;i++){const a=i*1.2566;allies.push({type:'ghoul',ally:true,x:Math.cos(a)*6,z:Math.sin(a)*6,life:12,atk:0,walk:0,hit:0});ring(Math.cos(a)*6,Math.sin(a)*6,3,ABIL[m][2])}
 used(0);return true;
}
function cast2(){if(mode!=='play'||!S.magic||S.cd[1]>0)return false;S.terr=DUR;tick=0;ring(0,0,OUTER,ABIL[S.magic][2]);used(1);return true}
function abilities(dt){
 S.cd[0]=Math.max(0,S.cd[0]-dt);S.cd[1]=Math.max(0,S.cd[1]-dt);
 for(const s of strikes){if((s.t-=dt)>0)continue;s.done=true;const list=foes.filter(e=>e.hp>0);if(!list.length)continue;const t=rand(list),d=stat('damage'),l=S.levels.m2;
  if(s.m==='inferno'){zap([t.x+7,28,t.z-4],[t.x,0,t.z],'#ff7a2f');ring(t.x,t.z,4.5,'#ff7a2f');burst(t.x,1,t.z,'#ffb347',14);for(const e of list)if(near(e,t,4.5))damage(e,d*(1.6+.25*l))}
  else{zap([t.x,28,t.z],apex(t),'#ffe45c');burst(t.x,1,t.z,'#fff6b0',8);stun(t,.8);damage(t,d*(2+.3*l))}
  sfx('boom')}
 strikes=strikes.filter(s=>!s.done);
 if(S.terr>0){S.terr=Math.max(0,S.terr-dt);
  if((tick+=dt)>=.5){tick-=.5;const d=stat('damage')*(.17+(S.magic==='blood'?.012*S.levels.m2:0));
   for(const e of [...foes])if(e.hp>0&&e.r<=OUTER){P({x:e.x,y:size(e)*3,z:e.z,text:Math.max(1,Math.round(d)),color:ABIL[S.magic][2],vy:2,life:.45});damage(e,d,false,true)}}}
}
// boundary of the outer territory, drawn on the 2D overlay
function territory(u){
 if(!ABIL[S.magic])return;const m=S.magic,c=ABIL[m][2],R2=OUTER;
 const circle=(r,wob,freq,jag)=>{const q=[];for(let i=0;i<=96;i++){const a=i*.06545,rr=r+wob*(jag?(i%2?1:-1):1)*Math.sin(a*freq+clock*6);q.push(at(Math.cos(a)*rr,.2,Math.sin(a)*rr))}return q};
 g.setLineDash([9*u,9*u]);line(c+'88',2*u,circle(R2,0,0));g.setLineDash([]);
 if(!(S.terr>0))return;
 g.globalAlpha=.07;poly(c,circle(R2,0,0));g.globalAlpha=1;
 if(m==='inferno'){line(c,5*u,circle(R2,.4,17));for(let i=0;i<36;i++){const a=i*.1745,q=at(Math.cos(a)*R2,.8+Math.abs(Math.sin(clock*7+i)),Math.sin(a)*R2);light('#ff9a2f',q[0],q[1],11*u,.8)}}
 if(m==='storm'){line(c,3*u,circle(R2,.8,31,true));line('#ffffff',u,circle(R2-1.2,.5,23,true))}
 if(m==='shadow'){line('#12041f',13*u,circle(R2,.5,5));line(c,2*u,circle(R2-.9,.9,7));for(let i=0;i<24;i++){const a=i*.2618+clock*.2,q=at(Math.cos(a)*R2,(clock*2+i)%3,Math.sin(a)*R2);dot('#2a0b45',q[0],q[1],4*u)}}
 if(m==='blood'){g.setLineDash([3*u,7*u]);line(c,7*u,circle(R2,.25,9));g.setLineDash([]);line(c,2*u,circle(R2-1.5+.4*Math.sin(clock*4),0,0))}
}
// ---------- Simulation: castle at (0,0), enemies held in polar coords (r, a) ----------
const RANGE=20,SPAWN=29,RUSHES=['DEMONIC RUSH','UNDEAD SWARM','DARK INVASION','ELITE ASSAULT'];
let bolts=[],rush=null,healed=0,healT=0,cast=0,gap=0,spare=[];
const rand=a=>a[Math.floor(Math.random()*a.length)];
function P(o){const p=Object.assign(spare.pop()||{},{x:0,y:0,z:0,vx:0,vy:0,vz:0,g:0,text:0,zap:0,wave:0,crit:false,color:'#fff',life:.5},o);fx.push(p)}
function burst(x,y,z,color,n){for(let i=0;i<n;i++)P({x,y,z,color,vx:(Math.random()-.5)*9,vy:Math.random()*8,vz:(Math.random()-.5)*9,g:18,life:.6})}
const ring=(x,z,r,color)=>P({wave:r,x,z,color,life:.45});
const zap=(a,b,color)=>P({zap:[a,[(a[0]+b[0])/2+Math.random()*3-1.5,(a[1]+b[1])/2,(a[2]+b[2])/2+Math.random()*3-1.5],b],color,life:.25});
const size=e=>FOES[e.type].size*(e.elite?1.25:1);
const apex=e=>[e.x,size(e),e.z];
const near=(a,b,d)=>Math.hypot(a.x-b.x,a.z-b.z)<d;
const place=e=>{e.x=Math.cos(e.a)*e.r;e.z=Math.sin(e.a)*e.r};
const inRange=()=>foes.filter(e=>e.hp>0&&e.r<=RANGE).sort((a,b)=>a.r-b.r);
const stun=(e,t)=>{e.stun=Math.max(e.stun,e.type==='boss'?t*.35:t)};
const heal=n=>{n=Math.max(0,Math.min(stat('health')-hp,n));hp+=n;healed+=n};
const hurt=d=>{hp-=d;shake=.15;burst(Math.random()*6-3,3,Math.random()*6-3,'#b7a6d0',3)};
const burn=(e,d)=>{e.burn=3;e.bdps=Math.max(e.bdps,d*(.3+.06*S.levels.m1))};
const soul=n=>{S.souls+=n;S.run.souls+=n};
function startWave(){
 const L=LV(),w=L.waves.find(x=>S.wave<=x.to);
 foes=[];shots=[];allies=[];bolts=[];queue=[];spawnT=.6;strikes=[];cursed=false;
 const was=invading();if(was)hp/=BOOST.health; // same health fraction, normal maximum
 rush=!w.boss&&S.wave>2&&gap<=0&&Math.random()<.3?rand(RUSHES):null;gap=rush?1:gap-1;
 if(w.boss){queue=[{type:'boss',a:Math.random()*6.283}];say(L.boss.name+' rises');sfx('boss')}
 else{const n=Math.round(Math.min(7+S.wave,24)*(rush?1.6:1)),base=Math.random()*6.283;
  const types=rush?['imp','ghoul','brute','imp',S.wave>3?'mage':'ghoul']:w.foes;
  for(let i=0;i<n;i++){const elite=rush==='ELITE ASSAULT'?i%3===0:!!w.elite&&(i%5===2||Math.random()<w.elite/3);
   let type=invading()?['ghoul','imp','mage','brute'][(i+(i>>2))%4]:rand(types);if(!rush&&S.wave>3&&S.wave<6&&i%5===4)type='mage';
   // rushes attack from four sides at once; normal waves sweep the whole circle
   queue.push({type,elite,a:rush?base+(i%4)*1.571+Math.random()*.5:base+i*2.4+Math.random()*.6,pause:invading()&&i%4===3})}
  say(rush||'Wave '+S.wave)}
 if(invading()){hp*=BOOST.health;say('Boosts on: +35% damage, +50% castle health')}
 else if(was)say('Invasion over: boosts ended');
 total=queue.length;
}
function spawn({type,elite,a,r=SPAWN}){
 const L=LV(),f=FOES[type],boss=type==='boss',w=S.wave-1,max=L.hp*Math.pow(L.growth,w)*f.hp*(boss?L.boss.hp:1)*(elite?2.2:1);
 const e={type,elite,a,r,max,hp:max,incoming:0,dmg:3*Math.pow(L.dmg,w)*f.dmg*(elite?1.5:1),gold:L.gold*Math.pow(1.13,w)*(boss?20:f.hp)*(elite?2:1),
  hit:0,atk:0,cd:4,casts:0,walk:0,stun:0,slow:0,burn:0,bdps:0,phase:Math.random()*6};
 if(cursed)e.hp*=.5;place(e);foes.push(e);
}
function damage(e,d,crit,quiet){
 if(e.hp<=0)return;
 const dealt=Math.min(e.hp,d);S.run.dmg=(S.run.dmg||0)+dealt;M.st.dmg=(M.st.dmg||0)+dealt;
 e.hp-=d;
 if(!quiet){e.hit=.1;P({x:e.x,y:size(e)*2.4,z:e.z,text:Math.round(d)+(crit?'!':''),crit,color:crit?'#ffc84a':'#f1e8d6',vy:2.5,life:crit?.9:.6});
  burst(e.x,size(e),e.z,crit?'#ffc84a':SCHOOLS[S.magic].color,crit?8:3)}
 if(e.hp>0)return;
 const gain=e.gold;sfx('kill');S.gold+=gain;S.run.gold+=gain;S.run.kills++;M.st.kills++;M.st.gold+=gain;if(e.type==='boss')M.st.bosses++;if(e.type==='mage')M.st.ranged++;
 burst(e.x,size(e),e.z,FOES[e.type].color,e.type==='boss'?60:9);
 if(e.type==='boss'){soul(5);shake=.6}
 if(S.magic==='blood')heal(stat('health')*(.012+.001*S.levels.m1));
 }
function step(dt){
 clock+=dt;cast=Math.max(0,cast-dt);bannerT-=dt;shake=Math.max(0,shake-dt);
 if(queue.length&&(spawnT-=dt)<=0){const q=queue.shift();spawn(q);spawnT=q.pause?1+Math.random()*2:rush?.15:Math.max(.35,1.1-.045*S.wave)}
 for(const e of [...foes]){
  e.hit-=dt;e.slow-=dt;
  if(e.burn>0){e.burn-=dt;if(Math.random()<dt*8)burst(e.x,size(e),e.z,'#ff7a2f',1);damage(e,e.bdps*dt,false,true)}
  if(e.hp<=0)continue;
  if(e.stun>0){e.stun-=dt;continue}
  if(e.elite)e.hp=Math.min(e.max,e.hp+e.max*.02*dt); // elites regenerate, then enrage when hurt
  const f=FOES[e.type],stop=f.stop||3.8+size(e);
  if(e.r>stop){const v=f.speed*(1+.018*S.wave)*(rush?1.3:1)*(e.elite&&e.hp<e.max/2?1.6:1)*(e.slow>0?1-Math.min(.75,.4+.02*S.levels.m1):1);
   e.r=Math.max(stop,e.r-v*dt);e.a+=Math.sin(clock*1.2+e.phase)*f.weave*dt;e.walk+=v*dt;place(e)}
  else if((e.atk-=dt)<=0){
   if(f.ranged){e.atk=2.2;bolts.push({x:e.x,y:size(e)*2,z:e.z,d:e.dmg})}else{e.atk=1.2;hurt(e.dmg);if(e.type==='boss')ring(0,0,9,'#ff3b5c')}}
  if(e.type==='boss'&&(e.cd-=dt)<=0){e.cd=e.hp<e.max/2?4:6;e.casts++;
   for(let i=-2;i<=2;i++)bolts.push({x:e.x+i*1.6,y:8,z:e.z+i,d:e.dmg*.2});
   say('Shadow volley');sfx('boss');if(e.casts%2===0){for(let i=0;i<4;i++)spawn({type:'imp',a:e.a+i*1.571+.7,r:Math.min(SPAWN,e.r+5)});say('The boss calls its brood')}}
 }
 for(const b of bolts){const dx=-b.x,dy=4-b.y,dz=-b.z,D=Math.hypot(dx,dy,dz),m=15*dt;
  if(D<=Math.max(m,3)){b.done=true;hurt(b.d)}else{b.x+=dx/D*m;b.y+=dy/D*m;b.z+=dz/D*m}}
 bolts=bolts.filter(b=>!b.done);
 for(const a of allies){a.life-=dt;a.atk-=dt;
  let t,best=1e9;for(const e of foes){const D=Math.hypot(e.x-a.x,e.z-a.z);if(e.hp>0&&e.r<=RANGE&&D<best){best=D;t=e}}
  if(!t)continue;a.face=Math.atan2(t.x-a.x,t.z-a.z);
  if(best>size(t)+1.2){const v=7*dt;a.x+=(t.x-a.x)/best*v;a.z+=(t.z-a.z)/best*v;a.walk+=v}
  else if(a.atk<=0){a.atk=.7;damage(t,stat('damage')*(.35+.05*S.levels.m2))}}
 allies=allies.filter(a=>a.life>0);
 abilities(dt);
 if((fireT-=dt)<=0){
  const t=inRange().find(e=>e.hp>e.incoming);
  if(t){const crit=Math.random()<stat('crit'),max=stat('health');let d=stat('damage')*(crit?2.5:1);
   if(S.magic==='blood'&&hp>max*.25){hp-=max*.004;d*=1.4+.08*S.levels.m1}
   t.incoming+=d;shots.push({x:0,y:11,z:0,t,d,crit});fireT=1/stat('speed');cast=.18;sfx('shot')}}
 for(const s of shots){const t=s.t,dx=t.x-s.x,dy=size(t)-s.y,dz=t.z-s.z,D=Math.hypot(dx,dy,dz),m=48*dt;
  if(D<=m){s.done=true;t.incoming-=s.d;if(t.hp<=0)continue;
   if(S.magic==='inferno'){burn(t,s.d);ring(t.x,t.z,2,'#ff7a2f')}
   if(S.magic==='shadow'&&Math.random()<.2+.03*S.levels.m1){damage(t,s.d*.6);ring(t.x,t.z,2,'#a65cff')}
   if(S.magic==='storm')for(const o of foes.filter(o=>o!==t&&o.hp>0&&near(o,t,9)).slice(0,2)){zap(apex(t),apex(o),'#ffe45c');damage(o,s.d*(.35+.05*S.levels.m1))}
   damage(t,s.d,s.crit)}
  else{s.x+=dx/D*m;s.y+=dy/D*m;s.z+=dz/D*m;P({x:s.x,y:s.y,z:s.z,color:s.crit?'#ffb52e':SCHOOLS[S.magic].color,life:.16})}}
 shots=shots.filter(s=>!s.done);foes=foes.filter(e=>e.hp>0);
 for(const p of fx){p.life-=dt;p.vy-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}
 const cap=[100,200,320][Q];fx=fx.filter((p,i)=>p.life>0&&i>=fx.length-cap||void(spare.length<320&&spare.push(p)));
 if(hp>0)heal(stat('regen')*dt);
 if((healT+=dt)>1){healT=0;if(healed>=.4){P({x:0,y:13,z:0,text:'+'+healed.toFixed(1),color:'#7dffa0',vy:3,life:1});
  for(let i=0;i<10;i++){const a=i*.628;P({x:Math.cos(a)*5,y:1,z:Math.sin(a)*5,color:'#7dffa0',vy:5,life:.9})}}healed=0}
 if(hp<=0){const fell=S.wave;M.st.falls++;hp=stat('health');startWave();save();showDefeat(fell)}
 else if(!queue.length&&!foes.length){M.st.waves++;if(rush)M.st.rushes++;
  if(S.wave>=LV().waves.at(-1).to)finish();
  else{if(S.wave%2===0)soul(1);S.wave++;heal(stat('health')*.08);startWave();save()}}
}
function finish(){
 const b=LV().bonus;S.gold+=b.gold;S.souls+=b.souls;
 S.result={...S.run,bonus:b};S.done[S.world+'-'+S.level]=true;S.unlocked=Math.max(S.unlocked,S.level+1);S.inRun=false;S.wave=1;
 save();showComplete();
}
function buy(k){
 const u=UPGRADES[k],c=price(k);
 if(S.gold<c||S.souls<soulCost(k)||S.levels[k]>=(u.max??Infinity))return;S.souls-=soulCost(k);
 const before=stat('health');S.gold-=c;S.levels[k]++;hp+=stat('health')-before;save();
}

// ---------- Rendering: Three.js scene plus a 2D overlay for effects ----------
const $=id=>document.getElementById(id),cv=$('c'),ov=$('o'),R=1;
let g=ov.getContext('2d'),W=0,H=0;
const autoQ=()=>{const n=typeof navigator==='object'?navigator:{},c=n.hardwareConcurrency||4,m=n.deviceMemory||4,touch=window.matchMedia&&matchMedia('(pointer:coarse)').matches===true;return c<=2||m<=2?0:touch||c<=4||m<=4?1:2};
let Q=M.set.q??autoQ();
const CALM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches===true;
const box=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
const dot=(c,x,y,r)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
const poly=(c,p)=>{g.fillStyle=c;g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.fill()};
const line=(c,w,p)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()};
function offscreen(w,h,paint){const c=document.createElement('canvas');c.width=w;c.height=h;const main=g;g=c.getContext('2d');paint();g=main;return c}
const sprites={};
function light(color,x,y,r,a=1){
 const s=sprites[color]||(sprites[color]=offscreen(64,64,()=>{const q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,color);q.addColorStop(1,color+'00');box(q,0,0,64,64)}));
 g.save();g.globalCompositeOperation='lighter';g.globalAlpha=a;g.drawImage(s,x-r,y-r,r*2,r*2);g.restore();
}
const T=THREE,gl=new T.WebGLRenderer({canvas:cv,antialias:Q>0}),scene=new T.Scene(),cam=new T.PerspectiveCamera(46,1,1,200),V=new T.Vector3();
cam.position.set(0,49,35);cam.lookAt(0,0,1);
scene.background=new T.Color('#120c20');scene.fog=new T.Fog('#1c1232',62,105);
scene.add(new T.HemisphereLight('#b4a6e8','#2a1c38',.8));
const moon=new T.DirectionalLight('#d4dcff',.85);moon.position.set(-22,40,12);scene.add(moon);
Object.assign(moon.shadow.camera,{left:-32,right:32,top:32,bottom:-32});moon.shadow.mapSize.set(1024,1024);
const orbLight=new T.PointLight('#9d6bff',1.3,28);orbLight.position.set(0,12,0);scene.add(orbLight);
gl.shadowMap.enabled=true;
function apply(){moon.castShadow=Q>0;const n=Q>1?1024:512;moon.shadow.mapSize.set(n,n);if(moon.shadow.map){moon.shadow.map.dispose();moon.shadow.map=null}W=0}
apply();
const GEO={box:new T.BoxGeometry(1,1,1),cone:new T.ConeGeometry(.5,1,6),cyl:new T.CylinderGeometry(.5,.55,1,8),ico:new T.IcosahedronGeometry(.5,0)};
const mats={};
const mat=(c,em)=>mats[c+em]||(mats[c+em]=new T.MeshPhongMaterial({color:c,emissive:em||'#000000',shininess:6,flatShading:true}));
function part(to,geo,c,sx,sy,sz,x,y,z,em){const m=new T.Mesh(GEO[geo],mat(c,em));m.scale.set(sx,sy,sz);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;to.add(m);return m}
// terrain
const ground=new T.Mesh(new T.CircleGeometry(60,48),new T.MeshPhongMaterial({map:new T.CanvasTexture(offscreen(512,512,()=>{box('#2e2340',0,0,512,512);for(let i=0;i<500;i++){g.globalAlpha=.25;dot(i%3?'#1c1330':'#46355e',Math.abs(Math.sin(i*12.9)*43758)%1*512,Math.abs(Math.sin(i*78.2)*12543)%1*512,3+i%14)}g.globalAlpha=.5;for(let i=0;i<60;i++){const x=Math.abs(Math.sin(i*33.3)*9999)%1*512,y=Math.abs(Math.sin(i*51.7)*7777)%1*512;line('#150e24',1.5,[[x,y],[x+12,y+5+i%9],[x+17,y+20]])}g.globalAlpha=1}))}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const seed=i=>Math.abs(Math.sin(i*91.7)*4375.5)%1,dummy=new T.Object3D();
function scatter(geo,c,n,from,to,sx,sy,k){const m=new T.InstancedMesh(GEO[geo],mat(c),n);
 for(let i=0;i<n;i++){const a=seed(i+k)*6.283,r=from+seed(i+k+57)*(to-from),s=.5+seed(i+k+9);
  dummy.position.set(Math.cos(a)*r,sy*s/2,Math.sin(a)*r);dummy.rotation.set(0,a*3,0);dummy.scale.set(sx*s,sy*s,sx*s);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)}
 m.castShadow=m.receiveShadow=true;scene.add(m)}
scatter('cone','#173a35',90,33,48,2.4,5,401);
const rangeRing=new T.Mesh(new T.RingGeometry(RANGE-.22,RANGE,96),new T.MeshBasicMaterial({color:'#9d6bff',transparent:true,opacity:.65}));
rangeRing.rotation.x=-Math.PI/2;rangeRing.position.y=.08;scene.add(rangeRing);
for(let i=0;i<8;i++){const a=i*.785+.39;part(scene,'cyl','#3a2c22',.25,1,.25,Math.cos(a)*3.9,3.2,Math.sin(a)*3.9);part(scene,'ico','#ffb347',.5,.7,.5,Math.cos(a)*3.9,4,Math.sin(a)*3.9,'#ff7a1a')}
for(const r of [6,11]){const m=new T.Mesh(new T.RingGeometry(r,r+.14,64),new T.MeshBasicMaterial({color:'#8a6fd0',transparent:true,opacity:.28}));m.rotation.x=-Math.PI/2;m.position.y=.05;scene.add(m)}
// fortress
const rim=new T.DirectionalLight('#ff5a7a',.35);rim.position.set(20,14,-18);scene.add(rim);
const moat=new T.Mesh(new T.RingGeometry(4.7,5.1,48),new T.MeshBasicMaterial({color:'#7a3cff',transparent:true,opacity:.55}));moat.rotation.x=-1.571;moat.position.y=.06;scene.add(moat);
for(let i=0;i<8;i++){const a=i*.785,x=Math.sin(a)*4.35,z=Math.cos(a)*4.35;part(scene,'cone','#4a4062',1,2.6,1,x,1.3,z);part(scene,'ico','#ff5a7a',.35,.5,.35,x,2.9,z,'#c0204a')}
for(let i=0;i<14;i++){const a=i*.449,x=Math.cos(a)*29.5,z=Math.sin(a)*29.5;part(scene,'cyl','#1b1424',.35,3.4,.35,x,1.7,z);part(scene,'cone','#1b1424',.25,1.8,.25,x+.6,3,z).rotation.z=-.9}
const fort=new T.Group(),extras=[];scene.add(fort);
for(let i=0;i<12;i++){const a=i*.5236,w=part(fort,'box','#6d6282',2.2,2.4,.8,Math.sin(a)*3.9,1.2,Math.cos(a)*3.9);w.rotation.y=a;
 for(const o of [-.6,.6])part(fort,'box','#8b80a2',.55,.6,.8,Math.sin(a)*3.9+Math.cos(a)*o,2.7,Math.cos(a)*3.9-Math.sin(a)*o).rotation.y=a}
for(let i=0;i<4;i++){const x=i%2?3:-3,z=i<2?3:-3;part(fort,'cyl','#7a6e90',2,5,2,x,2.5,z);part(fort,'cone','#6b2450',2.7,2.8,2.7,x,6.4,z);part(fort,'box','#ffd27a',.35,.7,.35,x,3.6,z+1,'#c87a20')}
part(fort,'box','#655a7c',3.6,6,3.6,0,3,0);part(fort,'cone','#4a2168',4.6,3.4,4.6,0,7.7,0).rotation.y=.785;
for(const [x,y] of [[-.8,4.4],[.8,4.4],[0,2.6]])part(fort,'box','#ffd27a',.45,.9,.2,x,y,1.85,'#d08a28');
for(const x of [-1.5,1.5]){part(fort,'box','#8e1f3f',.7,2.4,.1,x,3.4,1.9);part(fort,'box','#e0ab47',.9,.15,.2,x,4.65,1.9)}
part(fort,'box','#140c18',1.6,2,.4,0,1,4.2);
const orb=part(fort,'ico','#f4eaff',1.5,1.5,1.5,0,11,0,'#9d6bff');
for(let i=0;i<3;i++){const a=i*2.1;extras.push([part(fort,'cone','#62e6d3',.7,2.4,.7,Math.sin(a)*2.6,7.6,Math.cos(a)*2.6,'#1d8a7c'),[5,15,30][i]])}
// enemies: jointed creatures, pooled and reused
const skin=new T.CanvasTexture(offscreen(64,64,()=>{box('#cccccc',0,0,64,64);for(let i=0;i<260;i++)dot(i%3?'#8c8c8c':'#f4f4f4',seed(i)*64,seed(i+300)*64,1+seed(i+7)*2);for(let i=0;i<10;i++){const x=seed(i+20)*64,y=seed(i+90)*64;line('#555555',1,[[x,y],[x+seed(i)*18-9,y+9],[x+seed(i+4)*22-11,y+20]])}}));
GEO.ball=new T.IcosahedronGeometry(.5,1);
const skins={},glows={};
const skinMat=(c,em)=>skins[c+em]||(skins[c+em]=new T.MeshPhongMaterial({color:c,emissive:em||'#000000',map:skin,shininess:10,flatShading:true}));
const glowMat=c=>glows[c]||(glows[c]=new T.MeshBasicMaterial({color:c}));
const barMat=['#12081c','#ff4f68'].map(c=>new T.SpriteMaterial({color:c,depthTest:false}));
function build(type,elite,ally){
 const m=new T.Group(),body=new T.Group(),head=new T.Group(),legs=[],arms=[],wings=[];m.add(body);body.add(head);
 const em=ally?'#2a0d60':elite?'#45101c':'';
 const p=(to,geo,c,s,at,r)=>{const o=part(to,geo,c,s[0],s[1],s[2],at[0],at[1],at[2]);o.material=skinMat(ally?'#3b2378':c,em);o.castShadow=Math.max(...s)>.5;if(r)o.rotation.set(r[0],r[1],r[2]);return o};
 const joint=(to,x,y,z)=>{const j=new T.Group();j.position.set(x,y,z);to.add(j);return j};
 const eyes=(c,y,z,d)=>{for(const x of [-d,d]){const e=new T.Mesh(GEO.ball,glowMat(c));e.scale.set(.17,.12,.1);e.position.set(x,y,z);head.add(e)}};
 const limb=(to,list,x,y,z,c,len,w,claws)=>{const j=joint(to,x,y,z);p(j,'ball',c,[w*1.5,w*1.5,w*1.5],[0,0,0]);p(j,'cyl',c,[w,len,w],[0,-len/2,0]);if(claws)for(const d of [-1,0,1])p(j,'cone','#e8dcc0',[.11,.38,.11],[d*w*.45,-len-.1,.1],[2.4,0,-d*.3]);list.push(j);return j};
 const horns=(c,y,x,len,tilt)=>{for(const d of [-1,1])p(head,'cone',c,[len*.3,len,len*.3],[d*x,y,0],[-.3,0,-d*tilt])};
 let tip=null;
 if(type==='imp'){ // hunting beast
  p(body,'ball','#8a2238',[.85,.75,1.6],[0,.85,0]);p(body,'ball','#5c1428',[.95,.85,.8],[0,.95,.45]);
  head.position.set(0,1.05,1);p(head,'ball','#8a2238',[.62,.52,.7],[0,0,0]);p(head,'cone','#6d1a2e',[.4,.62,.34],[0,-.06,.5],[1.57,0,0]);
  for(const d of [-1,1])p(head,'cone','#f0e6d0',[.08,.26,.08],[d*.12,-.26,.6],[3.14,0,0]);horns('#e8dcc0',.36,.2,.6,.5);eyes('#ffd21f',.1,.33,.17);
  for(let i=0;i<4;i++)p(body,'cone','#2a0c16',[.18,.5-i*.06,.18],[0,1.3-i*.03,.4-i*.35],[-.5,0,0]);
  p(body,'cone','#5c1428',[.26,1.3,.26],[0,1,-1.3],[-1.3,0,0]);
  for(const [x,z] of [[-.38,.55],[.38,.55],[-.38,-.55],[.38,-.55]])limb(m,legs,x,.75,z,'#5c1428',.66,.2,true);
 }else if(type==='ghoul'){ // undead warrior in dark armour
  for(const d of [-1,1])limb(m,legs,d*.22,.95,0,'#b9ad8e',.9,.19,false);
  p(body,'cyl','#3d3955',[.8,.85,.55],[0,1.4,0]);p(body,'box','#8a6a2c',[.66,.12,.5],[0,1,0]);p(body,'box','#4c1228',[.8,1.25,.1],[0,1.2,-.36],[.2,0,0]);
  head.position.set(0,2.05,.05);p(head,'ball','#d9ceb0',[.55,.58,.55],[0,0,0]);p(head,'box','#b9ad8e',[.34,.16,.3],[0,-.3,.1]);p(head,'cone','#2b2740',[.72,.5,.72],[0,.38,-.03]);eyes('#4dfff0',.02,.26,.13);
  for(const d of [-1,1]){p(body,'ball','#2b2740',[.52,.4,.52],[d*.5,1.8,0]);p(body,'cone','#c9c3d6',[.16,.5,.16],[d*.62,2.05,0],[0,0,-d*.6]);limb(body,arms,d*.55,1.75,0,'#b9ad8e',.8,.17,d<0)}
  p(arms[1],'box','#a9a3b8',[.09,.2,1.5],[0,-.85,.7]);p(arms[1],'box','#6b4a20',[.45,.12,.12],[0,-.85,.1]);p(arms[0],'cyl','#4c1228',[.75,.1,.75],[0,-.6,.22],[1.57,0,0]);
 }else if(type==='mage'){ // horned warlock, floating
  p(body,'cone','#43207a',[1.35,1.9,1.35],[0,1.05,0]);p(body,'ball','#2a1150',[1,.6,.75],[0,1.8,0]);
  for(let i=0;i<6;i++)p(body,'cone','#2a1150',[.28,.6,.28],[Math.sin(i*1.05)*.55,.15,Math.cos(i*1.05)*.55],[3.14,0,0]);
  head.position.set(0,2.3,.05);p(head,'ball','#120818',[.5,.55,.5],[0,0,.08]);p(head,'cone','#2a1150',[.82,.95,.82],[0,.35,-.14],[-.3,0,0]);horns('#d8c8e8',.35,.36,.75,.95);eyes('#ff5ae8',0,.33,.12);
  for(const d of [-1,1])limb(body,arms,d*.55,1.85,0,'#8f78b0',.75,.15,d<0);
  p(arms[1],'cyl','#4a3020',[.12,2.3,.12],[0,-.5,.3]);tip=new T.Mesh(GEO.ball,glowMat('#ff8cf5'));tip.position.set(0,.75,.3);arms[1].add(tip);
 }else{ // horned demon; the boss adds wings, crown and burning core
  const boss=type==='boss',c=boss?'#741536':'#8a3b32',d2=boss?'#3a0a20':'#4e1f22';
  for(const d of [-1,1])limb(m,legs,d*.42,.95,0,d2,.88,.42,true);
  p(body,'ball',c,[1.65,1.35,1.15],[0,1.7,0]);p(body,'ball',d2,[1,.85,.85],[0,1.15,0]);
  head.position.set(0,2.25,.55);p(head,'ball',c,[.76,.68,.7],[0,0,0]);p(head,'box',d2,[.55,.24,.45],[0,-.3,.12]);
  for(const d of [-1,1])p(head,'cone','#f0e6d0',[.12,.34,.12],[d*.2,-.22,.36]);horns('#e8dcc0',.4,.42,1,.85);eyes('#ffd21f',.06,.33,.19);
  for(const d of [-1,1]){limb(body,arms,d*.95,2,0,c,1.35,.42,true);p(body,'ball',d2,[.7,.55,.7],[d*.85,2.15,0]);p(body,'cone','#2a0c16',[.26,.8,.26],[d*.98,2.55,-.1],[0,0,-d*.55])}
  for(let i=0;i<3;i++)p(body,'cone','#2a0c16',[.24,.65,.24],[0,2.45-i*.42,-.5-i*.04],[-.9,0,0]);
  if(boss){for(const d of [-1,1]){const w=joint(body,d*.55,2.3,-.55);wings.push(w);p(w,'box','#2c0a22',[1.9,1,.06],[d,-.05,0],[0,0,d*.15]);p(w,'cyl','#e8dcc0',[.1,2.1,.1],[d,.5,0],[0,0,1.57-d*.15]);for(let i=1;i<4;i++)p(w,'cone','#2c0a22',[.45,.7,.06],[d*i*.55,-.8,0],[3.14,0,0])}
   for(const x of [-.24,0,.24])p(head,'cone','#e0ab47',[.14,.45,.14],[x,.52,.05]);p(body,'cone',d2,[.45,1.8,.45],[0,.8,-1],[-2,0,0]);
   tip=new T.Mesh(GEO.ball,glowMat('#ff7a1f'));tip.position.set(0,1.75,.56);body.add(tip)}
 }
 const bit=(c,s,x,y,z)=>{const o=new T.Mesh(GEO.ball,glowMat(c));o.scale.set(s,s,s);o.position.set(x,y,z);body.add(o)};
 if(type==='imp'){eyes('#ff4a1f',.22,.29,.09);for(const d of [-1,1])p(head,'cone','#2a0c16',[.14,.55,.14],[d*.3,.12,-.16],[-1.1,0,-d*.6])}
 if(type==='ghoul'){for(let i=0;i<3;i++)p(body,'box','#d9ceb0',[.5,.06,.06],[0,1.25+i*.17,.3]);horns('#6d6488',.42,.3,.5,.9);if(ally)eyes('#e6a8ff',.03,.29,.13)}
 if(type==='brute'||type==='boss'){for(const d of [-1,1])p(head,'cone','#f0e6d0',[.14,.52,.14],[d*.37,-.16,.3],[.5,0,-d*.5]);for(let i=0;i<4;i++)bit(type==='boss'?'#ff6a1f':'#ff9a3c',.1,(i%2?.3:-.3),1.35+i*.2,.6)}
 if(type==='mage')for(let i=0;i<3;i++)bit('#c77dff',.17,Math.cos(i*2.1)*.95,1.4+i*.3,Math.sin(i*2.1)*.95);
 if(elite){for(const d of [-1,0,1])p(head,'cone','#ffcc55',[.13,.45,.13],[d*.18,.55,.1]);const r=new T.Mesh(new T.RingGeometry(.9,1.08,24),glowMat('#ff3355'));r.rotation.x=-1.571;r.position.y=.07;m.add(r)}
 const bars=barMat.map((b,i)=>{const s=new T.Sprite(b);s.renderOrder=i+1;s.position.y=type==='imp'?2.2:type==='boss'?3.9:3.3;m.add(s);return s});
 scene.add(m);return {m,body,head,legs,arms,wings,tip,bars,type,key:type+elite+ally,dead:0,last:0,headY:head.position.y}
}
const pool={},models=new Map(),dying=[];
function sync(dt){
 const live=new Set([...foes,...allies]);
 for(const e of live){
  let o=models.get(e);
  if(!o){const k=e.type+!!e.elite+!!e.ally;o=(pool[k]||[]).pop()||build(e.type,!!e.elite,!!e.ally);o.m.visible=true;o.last=0;models.set(e,o)}
  const s=size(e),f=FOES[e.type],beast=e.type==='imp',boss=e.type==='boss',stunned=e.stun>0,t=stunned?e.phase:clock+e.phase;
  const moving=!stunned&&(e.ally?e.walk!==o.last:e.r>(f.stop||3.8+s)+.02);o.last=e.walk;
  // wind up, then strike; follows the same attack timer that deals the damage
  const base=e.ally?.7:f.ranged?2.2:1.2,at=!moving&&!stunned,wind=at&&e.atk<.4?1-Math.max(0,e.atk)/.4:0,strike=at&&e.atk>base-.3?(e.atk-base+.3)/.3:0,hit=e.hit>0;
  const gait=e.walk*(beast?2.2:2.4)/Math.max(.8,s),sw=moving?Math.sin(gait)*(beast?1:.65):0,roar=boss&&e.cd<1&&!stunned;
  o.m.position.set(e.x,0,e.z);o.m.scale.setScalar(s*1.4);o.m.rotation.set(0,e.ally?e.face||0:Math.atan2(-e.x,-e.z),0);
  o.legs.forEach((l,i)=>l.rotation.x=i===0||i===3?sw:-sw);
  o.body.position.set(0,(moving?Math.abs(Math.cos(gait))*(beast?.22:.1):Math.sin(t*2.5)*.05)+(e.type==='mage'?.3+Math.sin(t*3)*.12:0),strike*.45-(hit?.25:0));
  o.body.scale.set(hit?1.1:1,hit?.9:1+Math.sin(t*2.5)*.025,1);
  o.body.rotation.set(hit?-.3:strike*.4-wind*.2+(moving&&beast?.1:0),0,moving&&!beast?sw*.08:0);
  o.head.rotation.set(roar?-.5:Math.sin(t*1.7)*.08,Math.sin(t*1.1)*.2,hit?.25:0);
  o.arms.forEach((a,i)=>{const d=i?1:-1;a.rotation.set(roar?-2.8:wind?-.2-2.4*wind:strike?-.5-strike*.5:moving?-d*sw*.8:Math.sin(t*2+i*3)*.12,0,d*(roar?.6:.18))});
  o.wings.forEach((w,i)=>{const d=i?1:-1;w.rotation.set(0,d*.35,d*(.2+Math.sin(t*(roar?14:3))*(roar?.55:.2)))});
  if(o.tip)o.tip.scale.setScalar((boss?.45:.5)+(roar||wind?.35:0)+Math.sin(t*6)*.06);
  const ratio=e.ally?0:Math.max(.02,e.hp/e.max);
  o.bars.forEach(b=>b.visible=!e.ally);o.bars[0].scale.set(1.8,.22,1);
  if(!e.ally){o.bars[1].scale.set(1.8*ratio,.18,1);o.bars[1].center.set(.5/ratio,.5)}
 }
 for(const [e,o] of models)if(!live.has(e)){models.delete(e);o.dead=0;o.bars.forEach(b=>b.visible=false);dying.push(o)}
 for(let i=dying.length-1;i>=0;i--){const o=dying[i],boss=o.type==='boss',life=boss?2:.9;o.dead+=dt;const fall=Math.min(1,o.dead/(boss?1.1:.35));
  if(o.type==='imp')o.m.rotation.z=fall*1.5;else o.m.rotation.x=-fall*fall*1.45;
  o.arms.forEach((a,j)=>a.rotation.x=-2.6*(1-fall)+Math.sin(o.dead*20+j*3)*(boss?.5:0));
  o.head.rotation.x=-.6*fall;if(o.dead>life*.6)o.m.position.y-=dt*2.5;
  if(o.dead>=life){o.m.visible=false;(pool[o.key]||(pool[o.key]=[])).push(o);dying.splice(i,1)}}
}
const at=(x,y,z)=>{V.set(x,y,z).project(cam);return [(V.x+1)*W/2,(1-V.y)*H/2]};
let seen=0;
function draw(){
 const w=cv.clientWidth,h=cv.clientHeight,dt=Math.min(.05,Math.max(0,clock-seen));seen=clock;
 if(w&&h&&(w!==W||h!==H)){W=w;H=h;gl.setPixelRatio([.75,1,Math.min(1.5,window.devicePixelRatio||1)][Q]);gl.setSize(W,H,false);ov.width=W;ov.height=H;cam.aspect=W/H;cam.updateProjectionMatrix()}
 const col=SCHOOLS[S.magic]?.color||'#9d6bff',u=Math.min(W,H)/600;
 rangeRing.material.color.set('#f1e2b0');rangeRing.material.opacity=.45+.2*Math.sin(clock*2);orbLight.color.set(col);orbLight.intensity=1.2+cast*9;
 orb.material.emissive.set(col);orb.scale.setScalar(1.5+cast*4);orb.position.y=11+Math.sin(clock*2)*.3;
 for(const [m,n] of extras){m.visible=S.levels.damage>=n;m.rotation.y=clock*2}
 const sh=shake>0&&!CALM?(Math.random()-.5)*.6:0;const k=M.set.zoom*Math.min(1,W/H||1);cam.position.set(sh,58/k,41/k+2.5);cam.lookAt(0,0,3.5);
 sync(dt);gl.render(scene,cam);
 g.clearRect(0,0,W,H);g.textAlign='center';
 if(Q>0)for(let i=0;i<6;i++)light('#6f58a8',(i*W/5+clock*(6+i*2))%(W*1.4)-W*.2,H*(.08+.17*i),W*.17,.07);
 territory(u);
 for(const e of foes)if(e.stun>0||e.slow>0){const p=at(e.x,size(e),e.z);light('#7fd8ff',p[0],p[1],24*u,e.stun>0?.9:.45)}
 for(const p of fx){
  g.globalAlpha=Math.min(1,p.life*3);
  if(p.zap){const q=p.zap.map(v=>at(...v));line(p.color,5*u,q);line('#ffffff',2*u,q)}
  else if(p.wave){const r=p.wave*Math.max(.1,1-p.life/.45),q=[];for(let i=0;i<=32;i++)q.push(at(p.x+Math.cos(i*.19635)*r,.3,p.z+Math.sin(i*.19635)*r));line(p.color,4*u,q)}
  else{const q=at(p.x,p.y,p.z);
   if(p.text){g.font=`700 ${Math.max(11,(p.crit?26:17)*u)}px Alegreya,serif`;g.strokeStyle='#12081c';g.lineWidth=3;g.strokeText(p.text,q[0],q[1]);g.fillStyle=p.color;g.fillText(p.text,q[0],q[1])}
   else light(p.color,q[0],q[1],9*u,Math.min(1,p.life*4))}
 }
 g.globalAlpha=1;
 for(const s of shots){const q=at(s.x,s.y,s.z);const t=at(s.x*.82,11+(s.y-11)*.82,s.z*.82);line(s.crit?'#ffb52e':col,3*u,[t,q]);light(s.crit?'#ffb52e':col,q[0],q[1],(s.crit?30:17)*u);dot('#ffffff',q[0],q[1],(s.crit?5:3)*u)}
 for(const b of bolts){const q=at(b.x,b.y,b.z);light('#ff4fd8',q[0],q[1],18*u);dot('#2a0626',q[0],q[1],4*u)}
 const boss=foes.find(e=>e.type==='boss');
 if(boss){const y=H*.17,f=Math.max(0,boss.hp/boss.max);box('#0a0612e0',W*.1,y,W*.8,20*u+6);box('#d93654',W*.1+2,y+2,(W*.8-4)*f,20*u+2);g.font=`700 ${Math.max(11,15*u)}px Alegreya,serif`;g.fillStyle='#fff';g.fillText(LV().boss.name+' · '+num(Math.max(0,boss.hp))+' HP',W/2,y+15*u+3)}
 g.font=`600 ${Math.max(17,30*u)}px 'Grenze Gotisch',serif`;
 if(rush){g.strokeStyle=`rgba(255,40,70,${.4+.3*Math.sin(clock*8)})`;g.lineWidth=8*u;g.strokeRect(0,0,W,H);box('#3a0612d0',0,0,W,26*u+8);g.fillStyle='#ff8c9c';g.fillText('⚠ '+rush,W/2,24*u+4);if(invading()){box('#3a0612c0',0,26*u+8,W,18*u+4);g.fillStyle='#ffd98a';g.font=`700 ${Math.max(11,15*u)}px Alegreya,serif`;g.fillText('BOOSTED: damage +35% · health +50%',W/2,41*u+9);g.font=`600 ${Math.max(17,30*u)}px 'Grenze Gotisch',serif`}}
 if(bannerT>0&&banner!==rush){g.globalAlpha=Math.min(1,bannerT);g.fillStyle='#f3e6c4';g.strokeStyle='#12081c';g.lineWidth=4;g.strokeText(banner,W/2,H*.13);g.fillText(banner,W/2,H*.13);g.globalAlpha=1}
}

// ---------- Interface ----------
const num=n=>n<1e4?String(Math.floor(n)):Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1}).format(n);
const btns={},ICON={damage:'⚔',speed:'⚡',crit:'✦',health:'♜',regen:'✚',m1:'❖',m2:'✹'};
for(const k in ICON){const b=document.createElement('button');b.onclick=()=>{buy(k);hud()};$('shop').appendChild(b);btns[k]=b}
function hud(){
 const max=stat('health'),boss=foes.find(e=>e.type==='boss'),last=LV().waves.at(-1).to,m=SCHOOLS[S.magic];
 $('wave').textContent=S.wave+' / '+last;$('best').textContent='Level '+S.level;
 $('gold').textContent=num(S.gold);$('souls').textContent=num(S.souls);
 $('hp').textContent=num(Math.max(0,hp))+' / '+num(max);
 $('hpbar').style.width=Math.max(0,Math.min(100,hp/max*100))+'%';
 const left=queue.length+foes.length,done=Math.max(0,S.wave===last?(boss?1-boss.hp/boss.max:0):1-left/total);
 $('prog').textContent=S.wave===last?'Boss damaged '+Math.floor(done*100)+'%':(total-left)+' of '+total+' slain';
 $('progbar').style.width=done*100+'%';
 $('hp').textContent+=' · +'+stat('regen').toFixed(2)+'/s';
 const run=S.run;$('spec').textContent=m?`Slain ${run.kills} · Damage ${num(run.dmg||0)} · Abilities ${run.abil||0} · Gold ${num(run.gold)}`:'';
 if(m)[0,1].forEach(i=>{const b=$('a'+(i+1)),key=S.magic+i,cd=S.cd[i],on=i===1&&S.terr>0,curse=!i&&cursed&&S.magic==='blood';
  if(b.dataset.k!==key){b.dataset.k=key;b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[S.magic][i]}</svg><b></b><em></em>`;b.setAttribute('aria-label',i?'Territory ability':'Attack ability')}
  b.querySelector('b').textContent=cd>0?Math.ceil(cd):curse?'✕':'';b.querySelector('em').textContent=on?Math.ceil(S.terr):'';
  b.style.setProperty('--p',curse&&!cd?1:cd/CD[i]);b.style.setProperty('--c',ABIL[S.magic][2]);b.classList.toggle('on',on);b.classList.toggle('ready',!cd&&!curse);b.disabled=cd>0||curse});
 void 0;
 for(const k in btns){const u=UPGRADES[k];btns[k].hidden=!u;if(!u)continue;
  const l=S.levels[k],full=l>=(u.max??Infinity),sc=soulCost(k);
  const html=`<i>${ICON[k]}\uFE0E</i><b>${u.name}<em>${full?'Max':num(price(k))+' gold'+(sc?' + '+sc+' souls':'')}</em></b><span>Level ${l}: ${u.fmt(stat(k))}</span>`;
  if(btns[k].last!==html)btns[k].innerHTML=btns[k].last=html;
  btns[k].disabled=full||S.gold<price(k)||S.souls<sc}
}
// ----- Screens -----
let previews=[],picked=null,armed=false;
function screen(name,html){mode=name;previews=[];$('screen').hidden=false;$('screen').innerHTML='<div class="panel">'+html+'</div>';$('screen').scrollTop=0}
const btn=(id,text,off)=>`<button class="act" id="${id}"${off?' disabled':''}>${text}</button>`;
const on=(id,f)=>{$(id).onclick=f};
function play(){mode='play';scrollTo(0,0);$('screen').hidden=true;previews=[];hud()}
function startLevel(){S.cd=[0,0];S.terr=0;S.wave=1;S.run={kills:0,gold:0,souls:0};S.inRun=true;S.result=null;scene.background.set(LV().sky[0]);gap=0;resume();save()}
function resume(){fx=[];cast=0;fireT=0;specT=5;hp=stat('health');startWave();play()}
function showSelect(){
 picked=null;
 screen('select','<h2>Choose your magic</h2><p>This choice is permanent until you start a new game.</p><div class="cards">'+Object.entries(SCHOOLS).map(([k,m])=>
  `<button class="card" id="pick-${k}" style="border-color:${m.color}"><canvas id="pv-${k}" width="220" height="90"></canvas><strong style="color:${m.color}">${m.name}</strong><span>${m.about} Special: ${m.special}.</span></button>`).join('')+'</div>'+btn('begin','Select a school',true)+back());on('back',showMenu);
 for(const k in SCHOOLS){previews.push([k,$('pv-'+k).getContext('2d')]);
  on('pick-'+k,()=>{picked=k;for(const j in SCHOOLS)$('pick-'+j).className='card'+(j===k?' sel':'');$('begin').disabled=false;$('begin').textContent='Begin with '+SCHOOLS[k].name})}
 on('begin',()=>{if(picked&&choose(picked)){if(S.inRun)resume();else startLevel()}});
}
function preview(k,ctx){
 const main=g,c=SCHOOLS[k].color,t=(clock%2)/2,hit=t>.4;g=ctx;
 box('#0c0814',0,0,220,90);light(c,35,45,40,.7);
 if(k==='inferno')poly(c,[[35,18],[50,45],[47,60],[35,70],[22,58],[22,42],[30,48]]);
 if(k==='storm')poly(c,[[40,16],[20,50],[33,50],[26,74],[52,36],[38,36],[48,16]]);
 if(k==='shadow'){dot(c,35,40,19);box(c,26,50,18,16);dot('#0c0814',28,42,5);dot('#0c0814',43,42,5);box('#0c0814',31,58,2,8);box('#0c0814',38,58,2,8)}
 if(k==='blood'){poly(c,[[35,16],[49,48],[21,48]]);dot(c,35,52,15)}
 for(const x of [130,160,190]){dot(k==='frost'&&hit?'#bfeaff':'#6c5b86',x,66,9);box('#6c5b86',x-6,70,12,12)}
 if(hit){const r=(t-.4)*90;
  if(k==='inferno'){light(c,160,66,r+10,1-t);line(c,4,[[200,0],[160,66]])}
  if(k==='storm'&&t<.8)line(c,3,[[150,0],[125,35],[135,40],[130,62],[148,45],[160,66],[175,40],[190,66]]);
  if(k==='shadow')for(const x of [105,120])light(c,x+r*.3,66,14,1);
  if(k==='blood'){g.strokeStyle=c;g.lineWidth=4;g.beginPath();g.arc(60,66,r*2.6,-1.2,.3);g.stroke()}}
 else{const x=55+t*200;light(c,x,60,16);dot('#fff',x,60,3)}
 g=main;
}
const MISSIONS=[['kills',100,'Defeat 100 enemies',300,2],['waves',5,'Complete 5 waves',200,1],['bosses',1,'Defeat a boss',500,8],['gold',1000,'Earn 1,000 gold in battle',250,2],
 ['rushes',1,'Survive an enemy rush',400,3],['ranged',25,'Kill 25 ranged enemies',350,4],['kills',1000,'Defeat 1,000 enemies',1500,10],['waves',50,'Complete 50 waves',1000,10]];
const DAILY=[[100,1],[200,1],[300,2],[450,2],[600,3],[800,4],[1200,8]];
const today=()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);
const dailyState=()=>{const t=today(),d=M.daily,can=t>d.last;return {can,day:can?(t===d.last+1?d.streak%7+1:1):d.streak}};
function claimDaily(){const s=dailyState();if(!s.can)return false;M.daily={last:today(),streak:s.day};const [gold,souls]=DAILY[s.day-1];grant({gold,souls});return true}
function claimMission(i){const [k,n,,gold,souls]=MISSIONS[i];if(M.claimed[i]||M.st[k]<n)return false;M.claimed[i]=1;grant({gold,souls});return true}
const back=()=>btn('back','Back');
function page(title,html){screen('menu','<h2>'+title+'</h2>'+html+back());on('back',showMenu)}
function twoTap(id,label,f){let armed=false;on(id,()=>{if(!armed){armed=true;$(id).textContent=label;return}f()})}
function newGame(){S=fresh();rush=null;bolts=[];foes=[];queue=[];fx=[];allies=[];shots=[];save();showSelect()}
function applyDevice(){document.body.className=M.set.device||'';W=0}
function setDevice(d){M.set.device=d;applyDevice();save()}
const DEVICES=[['laptop','💻','Laptop','Wide battlefield with upgrades beside it'],['mobile','📱','Mobile','Touch layout with upgrades under your thumb']];
function showDevice(){
 screen('menu','<h1 class="logo">Cursed Kingdom</h1><p>How are you playing?</p><div class="cards">'+DEVICES.map(([k,i,n,d])=>`<button class="card" id="dev-${k}"><span style="font-size:3rem">${i}</span><strong>${n}</strong><span>${d}</span></button>`).join('')+'</div>');
 DEVICES.forEach(([k])=>on('dev-'+k,()=>{setDevice(k);S.result&&S.magic?showComplete():showMenu()}));
}
function showMenu(){
 save();
 screen('menu',`<h1 class="logo">Cursed Kingdom</h1><p>${S.magic?SCHOOLS[S.magic].name+' · '+num(S.gold)+' gold · '+num(S.souls)+' souls':'The Forgotten Kingdom awaits'}</p>`+
  (S.inRun&&S.magic?btn('cont','Continue · wave '+S.wave):'')+btn('start','Play Game')+btn('mis','Missions')+btn('day','Daily Rewards'+(dailyState().can?' ✦':''))+
  btn('upg','Upgrades')+btn('cfg','Settings')+btn('sta','Statistics')+(S.magic?btn('new','New game'):''));
 if($('cont'))on('cont',()=>queue.length||foes.length?play():resume());
 const go=()=>S.magic?startLevel():showSelect();
 if(S.inRun&&S.magic)twoTap('start','Tap again to restart level 1',go);else on('start',go);
 on('mis',showMissions);on('day',showDaily);on('upg',showUpgrades);on('cfg',showSettings);on('sta',showStats);
 if(S.magic)twoTap('new','Tap again: erases gold, souls, upgrades',newGame);
}
function showMissions(){
 const card=([k,n,text,gold,souls],i)=>{const v=Math.min(n,Math.floor(M.st[k])),done=M.claimed[i],ready=!done&&v>=n;
  return `<div class="slab item${ready?' ready':''}${done?' done':''}"><b>${done?'✓ ':''}${text}</b><progress max="${n}" value="${v}"></progress><span>${v} / ${n}</span><div class="chips"><i>${gold} gold</i><i>${souls} souls</i></div>${done?'':btn('m'+i,ready?'Claim reward':'In progress',!ready)}</div>`};
 const list=d=>MISSIONS.map((m,i)=>!!M.claimed[i]===d?card(m,i):'').join('')||'<p>Nothing here yet.</p>';
 page('Missions','<h3>Active</h3><div class="grid">'+list(false)+'</div><h3>Completed</h3><div class="grid">'+list(true)+'</div>');
 MISSIONS.forEach((m,i)=>{if($('m'+i))on('m'+i,()=>{if(claimMission(i)){sfx('win');showMissions()}})});
}
const wait=()=>{const n=new Date(),s=Math.max(0,Math.floor((new Date(n.getFullYear(),n.getMonth(),n.getDate()+1)-n)/1000));return [s/3600,s/60%60,s%60].map(v=>String(Math.floor(v)).padStart(2,'0')).join(':')};
function showDaily(pop){
 const s=dailyState(),streak=today()-M.daily.last<=1?M.daily.streak:0;
 page('Daily Rewards',`<p class="streak">Streak: day ${streak} of 7</p><div class="days">`+DAILY.map(([g,so],i)=>{const got=i+1<s.day||(!s.can&&i+1===s.day);
  return `<div class="slab${s.can&&i+1===s.day?' now':''}${got?' got':''}${pop&&i+1===s.day?' pop':''}"><b>Day ${i+1}</b><br>${g} gold<br>${so} souls<br>${got?'✓':'◇'}</div>`}).join('')+'</div>'+
  (s.can?btn('claim','Claim day '+s.day):`<p>Next reward in <b id="count">${wait()}</b></p>`));
 if(s.can)on('claim',()=>{if(claimDaily()){sfx('win');showDaily(true)}});
}
function showUpgrades(){
 if(!S.magic)return page('Upgrades','<p>Choose your magic with Play Game first.</p>');
 const keys=Object.keys(UPGRADES);
 page('Upgrades',`<p>${num(S.gold)} gold · ${num(S.souls)} souls</p>`+keys.map(k=>{const u=UPGRADES[k],l=S.levels[k],full=l>=(u.max??Infinity),sc=soulCost(k);
  return btn('u-'+k,`${u.name} · level ${l}<small>${u.fmt(stat(k))} — ${full?'Max':num(price(k))+' gold'+(sc?' + '+sc+' souls':'')}</small>`,full||S.gold<price(k)||S.souls<sc)}).join(''));
 keys.forEach(k=>on('u-'+k,()=>{buy(k);showUpgrades()}));
}
function showStats(){
 const s=M.st;page('Statistics','<div class="slab">'+[['Enemies defeated',s.kills],['Ranged enemies',s.ranged],['Bosses',s.bosses],['Waves completed',s.waves],['Rushes survived',s.rushes],['Gold from battle',s.gold],['Castle falls',s.falls],['Levels completed',Object.keys(S.done).length],['Total damage',s.dmg||0],['Abilities used',s.abil||0]].map(([a,b])=>`<div class="row"><span>${a}</span><span>${num(b)}</span></div>`).join('')+'</div>');
}
let installer=null,fps=0,battleFps=0;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installer=e});
function showSettings(){
 page('Settings',`<p>Layout</p>`+DEVICES.map(([k,i,n])=>btn('set-'+k,n+(M.set.device===k?' ✓':''))).join('')+`<p>Graphics</p>`+['Low','Medium','High'].map((n,i)=>btn('q'+i,n+(i===Q?' ✓':''))).join('')+
  `<label class="slab">Camera zoom <input type="range" id="zoom" min="0.85" max="1.25" step="0.05" value="${M.set.zoom}"></label>
  <label class="slab"><input type="checkbox" id="showfps"${M.set.fps?' checked':''}> Show FPS on screen</label><label class="slab"><input type="checkbox" id="snd"${M.set.snd===false?'':' checked'}> Sound effects</label>
  <p id="fpsnow">Measuring FPS…</p>`+(installer?btn('inst','Install app'):'')+
  `<p>Move your save to another website or device</p><textarea id="code" rows="3" aria-label="Save code" placeholder="Paste a save code here"></textarea>`+btn('exp','Show my save code')+btn('imp','Load pasted code'));
 DEVICES.forEach(([k])=>on('set-'+k,()=>{setDevice(k);showSettings()}));
 [0,1,2].forEach(i=>on('q'+i,()=>{Q=M.set.q=i;apply();save();showSettings()}));
 $('zoom').oninput=e=>{M.set.zoom=+e.target.value;save()};
 $('snd').onchange=e=>{M.set.snd=e.target.checked;save()};
 $('showfps').onchange=e=>{M.set.fps=e.target.checked;save()};
 if(installer)on('inst',()=>{installer.prompt();installer=null});
 on('exp',()=>{save();$('code').value=JSON.stringify({s:S,m:M});$('code').select()});
 twoTap('imp','Tap again to replace this save',()=>{try{const d=JSON.parse($('code').value);if(!d.s.levels||!d.m.st)throw 0;
  localStorage.setItem(KEY,JSON.stringify(d.s));localStorage.setItem(META,JSON.stringify(d.m));d.m.set.device=M.set.device;localStorage.setItem(META,JSON.stringify(d.m));S=d.s;M=d.m;location.reload()}catch(e){$('imp').textContent='That code is not valid'}});
}
// gothic backdrop behind the menus
const bg=$('bg');let embers=Array.from({length:40},(_,i)=>i);
function backdrop(){
 const w=innerWidth,h=innerHeight;if(bg.width!==w||bg.height!==h){bg.width=w;bg.height=h}
 const main=g;g=bg.getContext('2d');
 const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#07050f');q.addColorStop(.65,'#2a1248');q.addColorStop(1,'#0b0710');box(q,0,0,w,h);
 light('#a98bff',w*.78,h*.18,150,.45);dot('#e9e0fa',w*.78,h*.18,34);
 const u=Math.min(w/360,h/500)*.62,base=h*.95;box('#120a1f',w/2-170*u,base-80*u,354*u,h);
 for(const [x,tw,th] of [[-170,36,170],[-120,50,250],[-62,42,200],[-22,44,320],[34,48,215],[92,46,270],[150,34,160]]){const l=w/2+x*u,t=base-th*u;
  box('#120a1f',l,t,tw*u,h);poly('#1d0f30',[[l-6*u,t],[l+tw*u/2,t-70*u],[l+(tw+6)*u,t]]);
  for(let y=t+25*u;y<base-20;y+=55*u){light('#ffb347',l+tw*u/2,y,12*u,.5+.2*Math.sin(clock*4+x+y));box('#ffd27a',l+tw*u/2-2,y-5,4,10)}}
 for(let i=0;i<6;i++)light('#8c6fb5',(i*w/4+clock*(10+i*2))%(w+300)-150,h*(.78+.03*i),160,.14);
 if(Q>0)for(const i of embers)dot(i%3?'#e0ab47':'#b98cff',(i*97+Math.sin(clock+i)*30+w)%w,h-((clock*(14+i%9*4)+i*53)%h),1.5);
 g=main;
}
const summary=r=>`<div class="slab"><div class="row"><span>Enemies defeated</span><span>${r.kills}</span></div><div class="row"><span>Total damage</span><span>${num(r.dmg||0)}</span></div><div class="row"><span>Abilities used</span><span>${r.abil||0}</span></div><div class="row"><span>Gold earned</span><span>${num(r.gold)}</span></div><div class="row"><span>Souls earned</span><span>${r.souls}</span></div></div>`;
function showLevels(){
 page('Levels',`<div class="slab item"><b>Level 1: ${LV().name}</b><span>${S.done['1-1']?'✓ Completed · 20 waves':'20 waves and a boss'}</span>${btn('lv1',S.inRun?'Continue · wave '+S.wave:S.done['1-1']?'Replay':'Start')}</div>`);
 on('lv1',()=>!S.magic?showSelect():S.inRun?resume():startLevel());
}
function showComplete(){
 const r=S.result;sfx('win');
 screen('complete',`<div class="crown">♛</div><h2>Congratulations!</h2><p class="streak">${LV().boss.name} has been slain</p>${summary(r)}<p>Completion bonus: ${r.bonus.gold} gold and ${r.bonus.souls} souls</p>`+
  '<div class="confetti">'+Array.from({length:24},(_,i)=>`<i style="left:${i*41%100}%;animation-delay:${i%8*.25}s"></i>`).join('')+'</div>'+btn('lvls','Level menu')+btn('again','Replay level '+S.level));
 on('lvls',()=>{S.result=null;save();showLevels()});on('again',startLevel);
}
function showDefeat(wave){
 sfx('lose');screen('defeat',`<div class="crown lost">☠</div><h2>The castle has fallen</h2><p>Defeated on wave ${wave}. Your upgrades and gold are safe.</p>${summary(S.run)}`+btn('retry','Retry from wave '+S.wave)+btn('home','Main menu'));
 on('retry',play);on('home',showMenu);
}
$('reset').onclick=showMenu;
$('a1').onclick=()=>{cast1();hud()};$('a2').onclick=()=>{cast2();hud()};
let lastT=0,ui=0,frames=0,since=0,slowFor=0;
function frame(t){
 const gapped=t-lastT>1000,dt=Math.min(.05,(t-lastT)/1000||0);lastT=t;
 if(mode==='play'){step(dt);if(mode==='play')draw()}else{clock+=dt;for(const [k,c] of previews)preview(k,c);backdrop()}
 // FPS = frames this loop actually drew, averaged over about a second
 if(gapped||!since){since=t;frames=0}else frames++;
 if(t-since>=1000){fps=Math.round(frames*1000/(t-since));since=t;frames=0;
  if(mode==='play'){battleFps=fps;slowFor=M.set.q===null&&fps<28?slowFor+1:0;if(slowFor>=4&&Q>0){Q--;apply();slowFor=0}}
  if($('fpsnow'))$('fpsnow').textContent='This screen: '+fps+' FPS'+(battleFps?' · last battle: '+battleFps+' FPS':'');
  if($('count')){$('count').textContent=wait();if(dailyState().can)showDaily()}}
 $('fps').hidden=!M.set.fps;$('fps').textContent=fps+' FPS';
 if($('count'))$('count').textContent=wait();
 if((ui+=dt)>.15){ui=0;if(S.magic)hud()}
 requestAnimationFrame(frame);
}
function boot(){applyMagic();applyDevice();hp=stat('health');if(!M.set.device)showDevice();else if(S.result&&S.magic)showComplete();else showMenu()}
if(typeof navigator==='object'&&navigator.serviceWorker&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
boot();requestAnimationFrame(frame);
addEventListener('pagehide',save);document.addEventListener('visibilitychange',save);
