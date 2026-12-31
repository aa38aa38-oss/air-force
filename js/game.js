/* 阿龜空戰隊:主程式(更新、碰撞、繪圖、操控、介面) */
const $=id=>document.getElementById(id),rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hyp=Math.hypot;
const W=720,FONT='Huninn,"Noto Sans TC","PingFang TC",sans-serif';
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,coarse=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
const cv=$('cv'),c=cv.getContext('2d',{alpha:false});

/* ---------- 存檔與設定 ---------- */
const store=(k,d)=>{try{return Object.assign(d,JSON.parse(localStorage.getItem(k)||'{}'))}catch(e){return d}};
const OPT=store('aguiOpt',{ctrl:'stick',side:'r',sens:1.25,mus:true,sfx:true,vib:true,diff:1,ch:0});
const SAVE=store('aguiSave',{open:1,hi:{},rank:{}});
const put=()=>{try{localStorage.setItem('aguiOpt',JSON.stringify(OPT));localStorage.setItem('aguiSave',JSON.stringify(SAVE))}catch(e){}};
const buzz=p=>{if(OPT.vib&&navigator.vibrate&&(!navigator.userActivation||navigator.userActivation.hasBeenActive))try{navigator.vibrate(p)}catch(e){}};

/* ---------- 遊戲狀態 ---------- */
const G={state:'load',D:DIFFS[1],t:0,st:0,stage:0,score:0,lives:3,bombs:3,rage:0,rageT:0,combo:0,comboT:0,best:0,scroll:0,shake:0,flash:0,slow:0,H:1280,floor:1000,
  P:{ch:0,x:360,y:900,vx:0,vy:0,inv:0,pow:'S',lv:1,mis:0,cool:0,mcool:0,shell:false,abs:0,dcd:0,dcm:1,sv:0,bank:0},
  shots:[],eb:[],en:[],items:[],fx:[],pops:[],beams:[],boss:null,M:null,co:'',wt:0,script:[],si:0,bombT:0,warnT:0,clearT:0,overT:0,say:null,nameT:0,stat:null};
/* M=隊友(單人是 null),co=''單人 'host'開房間的人 'guest'加入的人。雙人的同步規則都在 coop.js */
const CH=P=>CHARS[(P||G.P).ch]||CHARS[0],rg=P=>P===G.P?G.rageT:P.rageT;
const near=e=>{const P=G.P,M=G.M;if(!M)return P;if(P.down)return M;if(M.down)return P;return hyp(e.x-P.x,e.y-P.y)<=hyp(e.x-M.x,e.y-M.y)?P:M};
let H=1280,scale=1,dpr=1,maxDpr=2,safeT=0,safeB=0,PAD=210;

const WIDE=matchMedia('(orientation:landscape) and (max-height:500px)'); // 手機橫拿:搖桿和按鈕在畫面外側,不用替它們留位置
function size(){
  const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
  dpr=Math.min(devicePixelRatio||1,maxDpr);cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);scale=w/W;G.H=H=h/scale;
  const cs=getComputedStyle($('safe'));safeT=(parseFloat(cs.paddingTop)||0)/scale;safeB=(parseFloat(cs.paddingBottom)||0)/scale;
  const pads=OPT.ctrl==='stick'&&!WIDE.matches;PAD=(pads?Math.min(250,H*.19):130)+safeB;
  G.myFloor=H-PAD;G.floor=G.co?Math.min(G.myFloor,G.mateFloor||9e9):G.myFloor;G.P.y=Math.min(G.P.y,G.floor);if(G.state==='pause')render();
}
new ResizeObserver(size).observe(cv);

/* ---------- 圖片 ---------- */
const IMG={},WHITE={};
const NAMES=['player','ship2','ship3','ship4',...[2,3,4].flatMap(n=>['smug','shout','hurt','alarm'].map(k=>`pilot${n}_${k}`)),'bird','hawk','drone','tank','turret','balloon','mine','gunship','manta','carrier','sub','spider','bomber','boss1','boss2','boss3','boss4','boss5','bg1','bg2','bg3','bg4','bg5','pilot_smug','pilot_shout','pilot_hurt','pilot_alarm'];
function canv(w,h,f){const k=document.createElement('canvas');k.width=w;k.height=h;f(k.getContext('2d'));return k}
function load(){let n=0;return Promise.all(NAMES.map(k=>new Promise(r=>{const i=new Image();i.onload=i.onerror=()=>{IMG[k]=i;
  if(!/^(bg|pilot)/.test(k)&&i.width)WHITE[k]=canv(i.width,i.height,x=>{x.drawImage(i,0,0);x.globalCompositeOperation='source-atop';x.fillStyle='#fff';x.fillRect(0,0,i.width,i.height)});
  $('bar').style.width=(++n/NAMES.length*100)+'%';r()};i.src=`art/${k}.webp`})))}
const radial=(r,stops)=>canv(r*2,r*2,x=>{const g=x.createRadialGradient(r,r,0,r,r,r);stops.forEach(([p,col])=>g.addColorStop(p,col));x.fillStyle=g;x.fillRect(0,0,r*2,r*2)});
const orb=(r,core,mid,edge)=>canv(r*4,r*4,x=>{const R=r*2,g=x.createRadialGradient(R,R,r*.8,R,R,R);g.addColorStop(0,mid);g.addColorStop(1,'rgba(0,0,0,0)');x.globalAlpha=.55;x.fillStyle=g;x.fillRect(0,0,r*4,r*4);x.globalAlpha=1;
  x.beginPath();x.arc(R,R,r,0,7);x.fillStyle=edge;x.fill();x.beginPath();x.arc(R,R,r*.8,0,7);x.fillStyle=mid;x.fill();x.beginPath();x.arc(R,R,r*.48,0,7);x.fillStyle=core;x.fill()});
/* 子彈都先畫成小圖,同畫面幾百顆也順 */
const B=[orb(22,'#fff','#ff3fa4','#7d0f4c'),
  canv(80,80,x=>{x.translate(40,40);x.lineJoin='round';for(const[w,col]of[[13,'#3b0a63'],[0,'#fff']]){x.fillStyle=x.strokeStyle=col;x.lineWidth=w;x.beginPath();x.ellipse(-5,14,13,10,-.3,0,7);x.rect(4,-24,6,38);x.rect(4,-24,20,9);if(w)x.stroke();x.fill()}x.globalCompositeOperation='source-atop';x.globalAlpha=.55;x.fillStyle='#c04bff';x.fillRect(-40,-8,80,48)}),
  orb(20,'#fff','#ff2626','#6d0010'),
  canv(96,40,x=>{for(const[a,b,col]of[[46,15,'rgba(40,160,255,.35)'],[38,10,'#0b4fd0'],[34,7,'#5fd8ff'],[26,3.5,'#fff']]){x.fillStyle=col;x.beginPath();x.ellipse(48,20,a,b,0,0,7);x.fill()}}),
  canv(88,88,x=>{x.translate(44,44);const g=x.createRadialGradient(0,0,20,0,0,44);g.addColorStop(0,'rgba(255,190,90,.8)');g.addColorStop(1,'rgba(255,150,40,0)');x.fillStyle=g;x.fillRect(-44,-44,88,88);x.fillStyle='#ffc773';x.beginPath();x.arc(0,0,27,0,7);x.fill();x.fillStyle='#2a1208';x.beginPath();x.arc(0,0,22,0,7);x.fill();x.fillStyle='rgba(255,255,255,.85)';x.beginPath();x.ellipse(-8,-9,7,4,-.7,0,7);x.fill()}),
  orb(24,'#fff6c2','#ff6a1a','#8c0f00')];
const GLOW=radial(64,[[0,'rgba(255,255,255,1)'],[.25,'rgba(255,214,110,.9)'],[.55,'rgba(255,110,20,.55)'],[1,'rgba(255,40,0,0)']]);
const CY=radial(64,[[0,'rgba(255,255,255,1)'],[.3,'rgba(110,235,255,.8)'],[1,'rgba(0,120,255,0)']]);
const SMOKE=radial(64,[[0,'rgba(50,40,50,.75)'],[.6,'rgba(40,32,42,.4)'],[1,'rgba(30,25,35,0)']]);
const CLOUD=canv(420,220,x=>{for(let i=0;i<16;i++){const r=rnd(50,95),X=rnd(100,320),Y=rnd(95,125),g=x.createRadialGradient(X,Y,0,X,Y,r);g.addColorStop(0,'rgba(255,255,255,.22)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,420,220)}});
const SHOT=canv(24,64,x=>{const g=x.createLinearGradient(0,0,0,64);g.addColorStop(0,'#fff');g.addColorStop(.35,'#ffe66b');g.addColorStop(1,'rgba(255,120,20,0)');x.fillStyle=g;x.beginPath();x.ellipse(12,30,8,30,0,0,7);x.fill()});
const SHOTR=canv(24,64,x=>{const g=x.createLinearGradient(0,0,0,64);g.addColorStop(0,'#fff');g.addColorStop(.35,'#ff7be5');g.addColorStop(1,'rgba(150,40,255,0)');x.fillStyle=g;x.beginPath();x.ellipse(12,30,10,30,0,0,7);x.fill()});

/* ---------- 開局、過關 ---------- */
function newGame(stage,di){
  if(!G.co)OPT.diff=di;put();G.P.ch=OPT.ch;G.fresh=1;G.P.down=false;G.D=stageDiff(di,stage);Object.assign(G,{score:0,lives:G.D.lives+CH().lives,bombs:3,rage:0,rageT:0,combo:0,comboT:0,best:0});
  Object.assign(G.P,{x:W/2,y:H+80,inv:3,pow:'S',lv:Math.min(4,1+stage),mis:Math.min(3,stage+CH().mis),dcd:0,vx:0,vy:0});G.trial=false;CP=null;startStage(stage)}
function startStage(n){G.D=soften(stageDiff(G.D.i,n),n);CP=null;tip('');
  if(G.co)coStart(n);
  Object.assign(G,{stage:n,st:0,si:0,shots:[],eb:[],en:[],items:[],fx:[],pops:[],beams:[],boss:null,warnT:0,clearT:0,bombT:0,slow:0,cam:null,tut:null,stop:0,nameT:3.2,state:'play',flash:0});
  G.stat={kills:0,seen:0,hits:0,graze:0,start:G.score};G.P.y=H+80;G.P.inv=3;G.script=script(n);if(introOn&&n===0)G.script=introScript(G.script);else introOn=false;if(G.D.mercy)G.script.unshift([1,'gift']);G.P.shell=false;G.P.abs=0;if(!SAVE.shell){sayLine('smug','按住「縮殼」接子彈,放開轟回去!');G.say.t=7;$('bShell').classList.add('teach')}else say(n?'next':'start');Snd.play('s'+n);show(null);size();updBtns()}
function script(n){const S=STAGES[n],D=G.D,a=n?[]:[[5,'balloon']];let t=1.6,prev='';
  while(t<BOSS_T-7){const p=S.waves.filter(w=>w[0]<=t&&w[1]!==prev);prev=pick(p)[1];const quiet=t>MID_T-2&&t<MID_T+9;
    if(!quiet||Math.random()<.35)a.push([t,prev]);if(D.wave>1.45&&Math.random()<.4)a.push([t+.7,pick(p)[1]]);
    t+=rnd(1.25,2)/(D.wave*(1+n*.07))*(t>50?.82:1)}
  S.mid.forEach((m,i)=>a.push([MID_T+i*13,m]));a.push([BOSS_T-4,'warn'],[BOSS_T,'boss']);return a.sort((x,y)=>x[0]-y[0])}
function say(k){const s=CH().say[k]||SAY[k];G.say={who:s[0],s:pick(s.slice(1)).replaceAll('阿龜',CH().name),t:3.2}}
function sayLine(who,s){G.say={who,s:s.replaceAll('阿龜',CH().name),t:3.6}}

/* ---------- 敵人 ---------- */
function mk(type,x,y,o){const T=ET[type],hp=T.hp*G.D.hp*(G.M?T.boss||T.mid?CO.boss:CO.mob:1)*(T.boss?.68+G.P.lv*.11+G.P.mis*.05:T.mid?1:1+G.stage*.28);
  const e=Object.assign({type,T,x,y,vx:0,vy:0,t:0,hp,max:hp,rx:T.rx,ry:T.ry,fire:rnd(.4,1.5),ph:rnd(0,9),tm:{},at:0,ai:0,p:0,hitT:0,rot:0},o);
  e.id=++G.uid;G.en.push(e);if(type!=='emis')G.stat.seen++;return e}
const cnt=n=>Math.max(4,Math.round(n*G.D.cn));
function shot(x,y,vx,vy,k=0,r=0,w=0){if(G.eb.length>620||G.co==='guest')return{};const s=G.D.sp,b={x,y,vx:vx*s,vy:vy*s,k,r:r||[10,10,10,8,13,12][k],w,t:0};G.eb.push(b);if(G.co)coBullet(b);return b}
function aim(e,v,n=1,sp=.2,k=0,ox=0,oy=0){const P=near(e),a=Math.atan2(P.y-e.y-oy,P.x-e.x-ox);for(let i=0;i<n;i++){const q=a+(i-(n-1)/2)*sp;shot(e.x+ox,e.y+oy,Math.cos(q)*v,Math.sin(q)*v,k)}}
function ring(e,n,v,off=0,k=0,ox=0,oy=0,w=0){for(let i=0;i<n;i++){const a=off+i/n*6.2832;shot(e.x+ox,e.y+oy,Math.cos(a)*v,Math.sin(a)*v,k,0,w)}}
function beam(e,ox,oy,a,w,warn,life,rot){if(G.co==='guest')return;const b={e,x:ox,y:oy,a,w,warn:ease(warn,.5),life,rot,t:0};G.beams.push(b);if(G.co)net('L',e?e.id:0,ox,oy,a,w,b.warn,life,rot);Snd.charge()}
const canFire=e=>e.y>30&&e.y<H*.6&&e.x>0&&e.x<W&&hyp(e.x-near(e).x,e.y-near(e).y)>170;
const tick=(e,iv,dt)=>{if((e.fire-=dt*G.D.fr)<=0){e.fire=iv;return canFire(e)}return false};
const AI={
  bird(e,dt){e.y+=e.vy*dt;e.x+=e.vx*dt+Math.sin(e.t*3+e.ph)*(e.amp||0)*dt;e.rot=clamp(-e.vx*.0012,-.5,.5);if(tick(e,rnd(1.6,2.8),dt))aim(e,270)},
  hawk(e,dt){if(e.t<.9){e.y+=(e.ty-e.y)*dt*4;e.a=Math.atan2(near(e).y-e.y,near(e).x-e.x);e.rot=e.a-Math.PI/2}else if(e.t<1.25){e.a=Math.atan2(near(e).y-e.y,near(e).x-e.x);e.rot=e.a-Math.PI/2;if(!e.f){e.f=1;if(canFire(e))aim(e,330,3,.18,2)}}else{e.v=Math.min(820*G.D.sp,(e.v||120)+1300*dt);e.x+=Math.cos(e.a)*e.v*dt;e.y+=Math.sin(e.a)*e.v*dt}},
  drone(e,dt){if(e.t<1.4)e.y+=(e.ty-e.y)*dt*3;else if(e.t<5){e.x+=Math.sin(e.t*2+e.ph)*60*dt;if(tick(e,1.05,dt))ring(e,cnt(10),205,e.t)}else e.y-=300*dt},
  tank(e,dt){e.y+=STAGES[G.stage].speed*dt*.95;e.x+=e.vx*dt;e.ang=Math.atan2(near(e).y-e.y,near(e).x-e.x);if(tick(e,rnd(1.3,2),dt))aim(e,310,2,.08,2)},
  balloon(e,dt){e.y+=62*dt;e.x+=Math.sin(e.t)*40*dt;if(tick(e,1.7,dt))aim(e,230,5,.26)},
  mine(e,dt){e.y+=(e.vy||120)*dt;e.x+=(near(e).x-e.x)*dt*.35;e.rot+=dt*2},
  gunship(e,dt){if(e.t<7){e.y+=(e.ty-e.y)*dt*2;e.x+=Math.sin(e.t*.9+e.ph)*90*dt;const q=e.t%2.4;if(q<1.1&&tick(e,.17,dt)){shot(e.x-52,e.y+50,0,360,3);shot(e.x+52,e.y+50,0,360,3)}else if(q>1.1&&!e['q'+Math.floor(e.t/2.4)]&&canFire(e)){e['q'+Math.floor(e.t/2.4)]=1;aim(e,290,5,.16)}}else e.y+=260*dt},
  manta(e,dt){e.y+=e.vy*dt;const ox=e.x;e.x=e.bx+Math.sin(e.t*2.3+e.ph)*e.amp;e.rot=clamp((ox-e.x)*.06,-.5,.5);if(tick(e,rnd(1.3,2.2),dt))aim(e,350,1,0,3)},
  emis(e,dt){const a=Math.atan2(near(e).y-e.y,near(e).x-e.x);if(e.t<2.6){e.vx+=Math.cos(a)*620*dt;e.vy+=Math.sin(a)*620*dt;const s=hyp(e.vx,e.vy),m=360*G.D.sp;if(s>m){e.vx*=m/s;e.vy*=m/s}}e.x+=e.vx*dt;e.y+=e.vy*dt;e.rot=Math.atan2(e.vy,e.vx)-Math.PI/2;if(Math.random()<dt*22)puff(e.x,e.y,9);if(e.t>5)die(e,false)},
};
function bigAI(e,dt){ // 中 BOSS 與 BOSS 共用:進場 → 招式輪替
  const M=e.T.boss?BOSSES[e.type]:MIDS[e.type],PH=e.T.boss?M.phases[e.p]:M;e.hy=M.hy+45+safeT*.6;
  if(!e.in){e.y+=Math.max(60,(e.hy-e.y)*1.8)*dt;if(e.y>=e.hy){e.in=1;e.y=e.hy;e.t=0}return}
  if(e.stun>0){e.stun-=dt;e.shk=1;if(Math.random()<dt*20)puff(e.x+rnd(-60,60),e.y,40);return}
  if(e.brk>0){e.brk-=dt;e.x+=(W/2-e.x)*dt*2;e.y+=(e.hy-e.y)*dt*2;return}
  if(e.T.boss){const n=M.phases.length,left=e.hp/e.max;if(e.p<n-1&&left<1-(e.p+1)/n){e.p++;e.ai=e.at=0;e.tm={};e.brk=1.6;if(G.co)net('ph',e.p===n-1?1:0);e.lock=e.slam=e.dive=0;clearBullets(true);G.beams=[];boom(e.x,e.y,190,30);G.shake=24;Snd.boom(1);drop(e.x-40,e.y,'P');if(e.p%2)drop(e.x+50,e.y,'B');pop(W/2,H*.4,e.p===n-1?'它認真了!':'裝甲破壞!','#ff8a3d',54);return}}
  else if(e.t>24){e.y-=170*dt;if(e.y<-260)e.gone=1;return}
  const A=PH.a[e.ai%PH.a.length];if(e.at===0&&A[0]&&e.T.boss){e.an=A[0];e.ant=1.8}
  e.at+=dt;e.ant-=dt;e.lock=0;for(let i=2;i<A.length;i++)A[i](e,dt);
  if(!e.lock){const tx=W/2+Math.sin(e.t*PH.m[1])*PH.m[0];e.x+=(tx-e.x)*dt*2.5;e.y+=(e.hy+Math.sin(e.t*1.3)*16-e.y)*dt*2.5}
  if(e.at>=A[1]){e.at=0;e.ai++;e.tm={};e.lock=0}
}
function spawnWave(p){if(G.co)net('w',p);const f=G.D.wave,n=v=>Math.max(2,Math.round(v*f)),cx=rnd(180,W-180),L=Math.random()<.5;
  const w={
    birdV(){const k=n(5);for(let i=0;i<k;i++){const d=i-(k-1)/2;mk('bird',clamp(cx+d*76,40,W-40),-50-Math.abs(d)*56,{vy:200})}},
    birdS(){const k=n(6);for(let i=0;i<k;i++)mk('bird',L?-50-i*80:W+50+i*80,90+i*30,{vx:L?250:-250,vy:85,amp:140})},
    birdX(){const k=n(4);for(let i=0;i<k;i++){mk('bird',-50-i*85,70+i*46,{vx:270,vy:110});mk('bird',W+50+i*85,70+i*46,{vx:-270,vy:110})}},
    hawks(){const k=n(4);for(let i=0;i<k;i++)mk('hawk',(i+.5)/k*W,-60-i*46,{ty:rnd(120,260),t:-i*.18})},
    drones(){const k=n(2);for(let i=0;i<k;i++)mk('drone',(i+1)/(k+1)*W,-60,{ty:rnd(170,360)})},
    droneLine(){const k=n(4);for(let i=0;i<k;i++)mk('drone',(i+.5)/k*W,-60-i*30,{ty:190+(i%2)*110,fire:.3+i*.3})},
    tanks(){const k=n(3);for(let i=0;i<k;i++)mk('tank',rnd(80,W-80),-70-i*115,{vx:rnd(-30,30)})},
    balloon(){mk('balloon',cx,-80,{drop:'P'})},
    mines(){const k=n(5);for(let i=0;i<k;i++)mk('mine',(i+.5)/k*W+rnd(-30,30),-60-rnd(0,220),{vy:rnd(120,190)})},
    gunship(){mk('gunship',cx,-100,{ty:rnd(170,280),drop:Math.random()<.5?'P':'M'})},
    gunship2(){mk('gunship',W*.27,-100,{ty:200,drop:'M'});mk('gunship',W*.73,-160,{ty:260})},
    mantas(){const k=n(5);for(let i=0;i<k;i++)mk('manta',cx,-60-i*85,{bx:cx,amp:150,vy:215,ph:0})},
    mantaX(){const k=n(4);for(let i=0;i<k;i++)for(const d of[0,Math.PI])mk('manta',W/2,-60-i*95,{bx:W/2,amp:250,vy:210,ph:d})},
    warn(){saveCP();G.warnT=3.6;say('warn');Snd.warn();buzz([90,60,90,60,90])},
    boss(){const t=STAGES[G.stage].boss;G.boss=mk(t,W/2,-280,{});sayLine('smug',BOSSES[t].line);Snd.play(G.stage===4?'final':'boss')},
    lesson,gift,
  }[p];if(w)w();else{mk(p,W/2,-230,{drop:'P',drop2:'M',drop3:'B'});say('mid')}}

/* ---------- 玩家攻擊 ---------- */
/* 主砲:[各等級發數, 各等級張角, 每發間距, 傷害, 子彈半徑] */
const GUNS={fan:[[2,3,5,6,8],[0,.05,.075,.08,.075],13,1,12],heavy:[[1,2,3,3,4],[0,.03,.06,.07,.075],22,1.9,19],focus:[[2,3,5,6,8],[0,.006,.012,.012,.012],9,.95,11],wide:[[3,4,6,7,9],[.1,.11,.115,.12,.115],12,.85,12]};
function fire(P,dt){const rage=rg(P)>0,dm=rage?1.6:1,me=P===G.P;P.cool-=dt;P.mcool-=dt;
  if(P.pow==='S'&&P.cool<=0){P.cool=rage?.05:.07;if(me)Snd.shoot();P.mz=.05;const g=GUNS[CH(P).gun],n=g[0][P.lv-1]+(rage?2:0),sp=g[1][P.lv-1];
    for(let i=0;i<n;i++){const d=i-(n-1)/2,a=-Math.PI/2+d*sp;G.shots.push({x:P.x+d*g[2],y:P.y-46+Math.abs(d)*5,vx:Math.cos(a)*1500,vy:Math.sin(a)*1500,d:dm*g[3],r:g[4],z:g[4]/12,rg:rage})}}
  if(P.pow==='L'){if(me)Snd.shoot();const lw=laserW(P),dps=(26+P.lv*13)*(rage?1.7:1);P.mz=.05;for(const e of G.en)if(e.y<P.y&&e.y>-e.ry*.5&&Math.abs(e.x-P.x)<e.rx+lw/2){damage(e,dps*dt);if(Math.random()<dt*26)spark(clamp(P.x+rnd(-14,14),e.x-e.rx,e.x+e.rx),e.y+e.ry*.6,'#9ff3ff')}}
  if(P.mis>0&&P.mcool<=0){P.mcool=rage?.3:.6;for(let i=0;i<P.mis*2;i++){const d=i%2?1:-1;G.shots.push({x:P.x+d*44,y:P.y+10,vx:d*(160+i*60),vy:-120,d:2.4*dm,r:14,m:1,life:2.4})}}}
const laserW=P=>18+P.lv*9+(rg(P)>0?16:0);
let stopAt=-9;
/* 停格:重擊瞬間畫面定住一下。不疊加,而且兩次之間要隔一段,避免一直卡卡的 */
function hitstop(s,must){if(calm||G.co||!must&&G.t-stopAt<.3)return;stopAt=G.t;G.stop=Math.max(G.stop,s)}
function damage(e,d,rf){if(e.dead||e.y<-e.ry*.6||e.brk>0||(e.T.boss&&!e.in))return;if(e.guard&&!rf){e.hitT=.08;Snd.ting();return}if(rf){e.rfT=.12;if(!e.T.boss&&!e.T.mid)e.y-=10;else e.shk=Math.max(e.shk||0,1.5)}if(e.stun>0)d*=2;e.hitT=.05;Snd.hit();if(G.co==='guest')return;e.hp-=d;if(e.hp<=0)die(e,true)}
function die(e,sc){if(e.dead)return;if(G.co==='guest'&&!e.gone1){if(!e.req){e.req=1;net('k',e.id,sc?1:0)}return}e.dead=true;const T=e.T,big=T.boss||T.mid,guest=G.co==='guest';if(G.co==='host')net('d',e.id,sc?1:0);
  boom(e.x,e.y,big?210:e.rx*1.7,big?46:T.w>110?18:9);G.shake=Math.max(G.shake,T.boss?34:T.mid?22:T.w>110?9:3);
  if(IMG[e.type]&&!T.boss)G.fx.push({k:'d',type:e.type,x:e.x,y:e.y,rot:e.rot||0,w:T.w,t:0,life:.13});
  if(!sc)return;if(!T.boss&&(T.mid||T.w>110)){hitstop(T.mid?.11:.045,T.mid);pop(e.x,e.y-20,'+'+Math.round(T.sc*G.D.mul*mult()).toLocaleString('en-US'),'#ffe9a8',T.mid?44:28)}if(e.type!=='emis')G.stat.kills++;G.combo++;G.comboT=2.4;G.best=Math.max(G.best,G.combo);addRage(big?18:T.w>110?6:2.1);
  if(!guest)G.score+=Math.round(T.sc*G.D.mul*mult());Snd.boom(big?1:0);Snd.chain(G.combo);
  if(guest);else if(e.type==='mine')ring(e,cnt(8),190,rnd(0,1),5);else if(G.D.revenge&&!big&&e.type!=='emis'&&canFire(e))aim(e,300,1,0,0);
  if(!guest){if(e.drop)drop(e.x,e.y,e.drop);if(e.drop2)drop(e.x+60,e.y,e.drop2);if(e.drop3)drop(e.x-60,e.y,e.drop3);
  if(!big&&!e.drop&&e.type!=='emis'){const r=Math.random();if(r<.018)drop(e.x,e.y,'P');else if(r<.027)drop(e.x,e.y,'M');else if(r<.034)drop(e.x,e.y,'B')}}
  const n=big?12:T.w>110?4:Math.random()<.55?1:0;for(let i=0;i<n;i++)drop(e.x+rnd(-1,1)*e.rx,e.y+rnd(-1,1)*e.ry,'C');
  if(T.mid){clearBullets(true);G.beams=[];buzz(60)}
  if(T.boss)bossDown(e);else if(G.combo%30===0)say('kill')}
function bossDown(e){G.boss=null;clearBullets(true);G.beams=[];G.flash=1;G.slow=1.3;G.clearT=4.6;G.P.inv=9;Snd.stop();Snd.big();buzz([200,60,300]);say('boss');
  for(let i=0;i<9;i++)G.fx.push({k:'late',t:-i*.13,x:e.x+rnd(-1,1)*e.rx,y:e.y+rnd(-1,1)*e.ry});for(const o of G.en)if(!o.dead)die(o,true)}
const addRage=v=>{if(G.rageT<=0&&!G.P.down)G.rage=Math.min(100,G.rage+v*CH().rage)};
const mult=()=>1+Math.min(4,Math.floor(G.combo/15)*.5);
function drop(x,y,k,own){if(G.co==='host'&&k!=='C'&&!own)net('i',x,y,k,0);if(G.items.length<70)G.items.push({x:clamp(x,40,W-40),y,k,t:0,vx:rnd(-50,50)})}
function clearBullets(coin){if(G.co==='host')net('c',coin?1:0);let n=0;for(const b of G.eb){if(coin&&n++<40)drop(b.x,b.y,'C');else spark(b.x,b.y,'#ffb0dd')}G.eb=[]}

/* ---------- 三顆按鈕的招式 ---------- */
function useBomb(){if(G.state!=='play'||G.bombs<=0||G.bombT>0||G.clearT>0||G.P.down)return;G.bombs--;say('bomb');buzz(120);if(G.co)net('bomb');bombFx(G.P);updBtns()}
function bombFx(P){G.bombT=1.5;G.bombP=P;P.inv=Math.max(P.inv,2.4);clearBullets(true);G.beams=[];G.shake=26;G.flash=.6;Snd.bomb();
  if(G.co!=='guest')for(const e of [...G.en])damage(e,e.T.boss?110:e.T.mid?130:70)}
function useRage(){if(G.state!=='play'||G.rage<100||G.rageT>0||G.P.down)return;G.rage=0;G.rageT=CH().rageT;if(G.co)net('rage');G.flash=.35;G.shake=14;say('rage');Snd.rage();buzz([40,30,80])}
function playerHit(){const P=G.P;if(P.inv>0||G.clearT>0||G.state!=='play')return;if(G.tut){tutHit();return}if(P.down)return;G.lives--;hitstop(.12,1);if(G.co)net('hit');G.stat.hits++;G.combo=0;boom(P.x,P.y,120,26);G.shake=30;G.flash=.45;P.inv=3;clearBullets();G.beams=G.beams.filter(b=>b.rot);Snd.hurt();buzz(220);
  if(P.lv>1){P.lv--;drop(P.x,P.y-140,'P',1)}P.mis=Math.max(0,P.mis-1);G.bombs=Math.max(G.bombs,2);addRage(25);updBtns();
  if(G.co&&G.lives<=0){coDown();return}
  if(G.lives<=0){noteFail();G.state='over';G.overT=0;Snd.stop();saveHi()}else say(G.lives===1?'last':'hit')}
function saveHi(){if(G.trial||G.co){G.newHi=false;return}const k=G.D.id;G.newHi=G.score>(SAVE.hi[k]||0);if(G.newHi)SAVE.hi[k]=G.score;put()}

/* ---------- 特效 ---------- */
function spark(x,y,col){if(G.fx.length<260)G.fx.push({k:'p',x,y,vx:rnd(-220,220),vy:rnd(-220,220),t:0,life:rnd(.15,.35),r:4,col})}
function puff(x,y,r){if(G.fx.length<260)G.fx.push({k:'s',x,y,vx:rnd(-20,20),vy:rnd(20,70),t:0,life:.6,r})}
function boom(x,y,r,n){const f=G.fx;f.push({k:'g',x,y,r,t:0,life:.38},{k:'w',x,y,r:r*1.25,t:0,life:.42});if(f.length>230)n=Math.min(n,3);
  for(let i=0;i<n;i++){const a=rnd(0,6.28),s=rnd(80,420)*(r>150?1.6:1);f.push({k:'p',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:0,life:rnd(.35,.8),r:rnd(3,8),col:pick(['#ffd23f','#ff8a1e','#ff4a2e','#fff3c4'])})}
  for(let i=0;i<Math.min(6,n/3);i++)f.push({k:'s',x:x+rnd(-.4,.4)*r,y:y+rnd(-.4,.4)*r,vx:rnd(-40,40),vy:rnd(-10,70),t:0,life:rnd(.6,1.1),r:r*rnd(.3,.6)})}
function pop(x,y,s,col='#fff',sz=32){G.pops.push({x:clamp(x,90,W-90),y,s,col,sz,t:1.1})}

/* ---------- 更新 ---------- */
function update(dt){const P=G.P,M=G.M,guest=G.co==='guest',S=STAGES[G.stage],real=dt;if(G.co)dt=coStep(dt);
  if(!G.tut)G.st+=dt;tutStep(dt);G.nameT-=dt;G.warnT-=dt;G.bombT-=dt;if(G.say&&(G.say.t-=dt)<=0)G.say=null;
  G.comboT-=dt;if(G.comboT<=0)G.combo=0;const was=G.rageT>0;G.rageT=Math.max(0,G.rageT-dt);if(was&&!G.rageT)P.inv=Math.max(P.inv,.8);
  G.scroll+=S.speed*(G.boss?1.35:1)*(G.rageT>0?1.3:1)*dt;
  // 中 BOSS 沒打完就先不叫 BOSS
  while(!guest&&G.si<G.script.length&&G.st>=G.script[G.si][0]){const k=G.script[G.si][1];if((k==='warn'||ET[k])&&G.en.some(e=>e.T.mid)){G.st=G.script[G.si][0]-.01;break}if(!ET[k]&&!/^(boss|warn|lesson|gift)$/.test(k)&&G.en.length>34){G.si++;continue}spawnWave(k);G.si++}
  if(G.clearT>0&&(G.clearT-=dt)<=0){if(!guest){stageClear();return}G.clearT=.01}
  if(!P.down)move(real);else P.inv=1;camStep(dt);shellStep(dt);if(G.st>.8&&G.clearT<=0)for(const p of M?[P,M]:[P])if(!p.shell&&!p.down)fire(p,dt);
  const en=G.en;
  for(const s of G.shots){if(s.m){s.life-=dt;let g=s.tg&&!s.tg.dead?s.tg:null,bd=1e9;if(!g)for(const e of en){if(e.dead||e.y<0)continue;const d=hyp(e.x-s.x,e.y-s.y);if(d<bd){bd=d;g=e}}
      if(g){const a=Math.atan2(g.y-s.y,g.x-s.x),q=Math.atan2(s.vy,s.vx);let da=a-q;da=Math.atan2(Math.sin(da),Math.cos(da));const na=q+clamp(da,-(s.rf?13:8)*dt,(s.rf?13:8)*dt),v=Math.min(s.rf?1250:1000,hyp(s.vx,s.vy)+(s.rf?2200:1300)*dt);s.vx=Math.cos(na)*v;s.vy=Math.sin(na)*v}else s.vy-=900*dt;if(!s.rf&&Math.random()<dt*24)puff(s.x,s.y,7)}
    s.x+=s.vx*dt;s.y+=s.vy*dt;
    for(const e of en){if(e.dead)continue;const dx=(s.x-e.x)/(e.rx+s.r),dy=(s.y-e.y)/(e.ry+s.r+10);if(dx*dx+dy*dy<1){s.hit=1;damage(e,s.d,s.rf);spark(s.x,s.y-10,s.rf?'#7fe9ff':s.rg?'#ff9df0':'#ffe66b');if(s.rf&&e.dead)G.score+=Math.round(e.T.sc*G.D.mul);break}}}
  G.shots=G.shots.filter(s=>!s.hit&&s.y>-60&&s.y<H+60&&s.x>-60&&s.x<W+60&&(!s.m||s.life>0));
  for(let i=0;i<en.length;i++){const e=en[i];if(e.dead)continue;e.t+=dt;e.hitT-=dt;if(e.shk>0)e.shk-=dt*8;if(guest)coEnemy(e,dt);else (e.hold?holdAI:AI[e.type]||bigAI)(e,dt);
    if(!e.T.ground&&P.inv<=0&&!P.shell&&!P.down){const dx=(e.x-P.x)/(e.rx*.72+10),dy=(e.y-P.y)/(e.ry*.72+12);if(dx*dx+dy*dy<1){playerHit();if(!e.T.boss&&!e.T.mid)die(e,false)}}
    if((e.T.boss||e.T.mid)&&e.hp<e.max*.35&&Math.random()<dt*9)puff(e.x+rnd(-1,1)*e.rx,e.y+rnd(-1,1)*e.ry,46)}
  G.en=G.en.filter(e=>!e.dead&&!e.gone&&(guest||e.T.boss||e.T.mid||e.y<H+120&&e.y>-900&&e.x>-900&&e.x<W+900&&!(e.t>5&&(e.y<-90||e.x<-120||e.x>W+120))));
  const rr0=G.rageT>0?105:0,eat=b=>{b.dead=1;if(G.co&&b.id)G.eaten.push(b.id)};
  for(const b of G.eb){if(b.hold>0){b.hold-=dt;continue}b.t+=dt;if(b.w){const cs=Math.cos(b.w*dt),sn=Math.sin(b.w*dt),vx=b.vx;b.vx=vx*cs-b.vy*sn;b.vy=vx*sn+b.vy*cs}b.x+=b.vx*dt;b.y+=b.vy*dt;
    if(b.split&&b.t>b.split){b.dead=1;b.newring=guest?0:1;boom(b.x,b.y,46,3);continue}
    const d=hyp(b.x-P.x,b.y-P.y);if(M&&M.shell&&!(P.shell&&d<SHELL.pull)){const dm=hyp(b.x-M.x,b.y-M.y);if(dm<SHELL.pull&&dm>40){const q=Math.min(1,dt*7);b.vx+=((M.x-b.x)/dm*520-b.vx)*q;b.vy+=((M.y-b.y)/dm*520-b.vy)*q;b.w=0;b.split=0}}
    if(P.down)continue;if(P.shell&&d<SHELL.r+b.r){eat(b);if(shellAdd(1,b.x,b.y))break;continue}if(P.shell&&d<SHELL.pull){const q=Math.min(1,dt*7);b.vx+=((P.x-b.x)/d*520-b.vx)*q;b.vy+=((P.y-b.y)/d*520-b.vy)*q;b.w=0;b.split=0}if(d<rr0){eat(b);spark(b.x,b.y,'#ff9df0');G.score+=20;continue}
    if(d<46&&!b.gz&&P.inv<=0){b.gz=1;G.stat.graze++;G.score+=Math.round(50*G.D.mul);addRage(1.1);spark(P.x,P.y,'#aef6ff');Snd.graze()}
    if(P.inv<=0&&d<b.r*.72+5){eat(b);playerHit();if(!G.eb.length)break}}
  for(const b of G.eb.filter(b=>b.newring))ring(b,b.n,210,rnd(0,1),b.k===4?0:b.k);
  G.eb=G.eb.filter(b=>!b.dead&&b.x>-50&&b.x<W+50&&b.y>-60&&b.y<H+40);
  for(const b of G.beams){b.t+=dt;if(b.rot&&b.t>b.warn*.4)b.a+=b.rot*G.D.sp*dt;if(b.t>b.warn&&!b.snd){b.snd=1;Snd.zap();G.shake=Math.max(G.shake,6)}
    if(b.t>b.warn&&P.inv<=0&&!P.shell&&!P.down){const bx=b.x+(b.e?b.e.x:0),by=b.y+(b.e?b.e.y:0),dx=P.x-bx,dy=P.y-by,al=dx*Math.cos(b.a)+dy*Math.sin(b.a),pr=Math.abs(-dx*Math.sin(b.a)+dy*Math.cos(b.a));if(al>0&&pr<b.w*.4+5){playerHit();break}}}
  G.beams=G.beams.filter(b=>b.t<b.warn+b.life&&!(b.e&&b.e.dead));
  for(const i of G.items){i.t+=dt;i.y+=(i.t<.35?-150:i.k==='C'?170:95)*dt;i.x=clamp(i.x+i.vx*dt,30,W-30);if(i.x<=30||i.x>=W-30)i.vx*=-1;const d=hyp(i.x-P.x,i.y-P.y),mg=i.home?2000:i.k==='C'?(G.clearT>0||G.bombT>0||rr0?2000:190):120;
    if(d<mg&&i.t>.3){const v=Math.min(1,dt*(i.k==='C'?9:5));i.x+=(P.x-i.x)*v;i.y+=(P.y-i.y)*v}if(d<52&&!P.down){i.got=1;take(i)}}
  G.items=G.items.filter(i=>!i.got&&i.y<H+40);
  updBtns()}
const face=i=>i.k==='P'?(Math.floor(i.t/1.8)%2?'L':'S'):i.k;
function take(i){const P=G.P,k=face(i);if(k==='C'){G.score+=Math.round(200*G.D.mul);Snd.coin();return}
  if(k==='S'||k==='L'){if(P.pow===k){if(P.lv<5){P.lv++;say('power');pop(P.x,P.y-80,P.lv===5?'火力全開!':'火力升級!','#ffd23f')}else{G.score+=5000;pop(P.x,P.y-80,'+5000','#ffd23f')}}else{P.pow=k;say(k==='L'?'laser':'spread');pop(P.x,P.y-80,k==='L'?'雷射!':'散彈!','#ffd23f')}Snd.power()}
  else if(k==='M'){if(P.mis<3)P.mis++;else G.score+=3000;say('missile');pop(P.x,P.y-80,'飛彈 +1','#7dffb0');Snd.power()}
  else if(k==='B'){G.bombs=Math.min(6,G.bombs+1);pop(P.x,P.y-80,'嘴砲波 +1','#ff9a4d');Snd.power()}
  else if(k==='H'){G.lives=Math.min(9,G.lives+1);pop(P.x,P.y-80,'多一條命!','#ff7b9c');Snd.power()}}
function fxStep(dt){for(const f of G.fx){f.t+=dt;if(f.k==='late'){if(f.t>0){f.dead=1;boom(f.x,f.y,120,12);Snd.boom(1)}}else if(f.vx!==undefined){f.x+=f.vx*dt;f.y+=f.vy*dt}}G.fx=G.fx.filter(f=>!f.dead&&(f.k==='late'||f.t<f.life));
  for(const p of G.pops){p.t-=dt;p.y-=50*dt}G.pops=G.pops.filter(p=>p.t>0);G.shake=Math.max(0,G.shake-dt*50);G.flash=Math.max(0,G.flash-dt*2.2)}

/* ---------- 操控:搖桿 + 拖曳 + 鍵盤,可以同時存在 ---------- */
const SPEED=680,DRAG_LAG=110; // 全遊戲唯一的移動速度上限(每秒),所有角色、所有操作方式都一樣
const keys={},inp={x:0,y:0},drag={id:null,dx:0,dy:0,lx:0,ly:0},stick={id:null,x:0,y:0,cx:0,cy:0};
function move(dt){const P=G.P,ox=P.x,oy=P.y;P.inv-=dt;P.dcd-=dt;P.mz-=dt;P.kick=(P.kick||0)*Math.exp(-dt*11);
  if(G.st<.8){P.y+=(G.floor-120-P.y)*Math.min(1,dt*6);drag.dx=drag.dy=0;return}
  let kx=(keys.arrowright||keys.d?1:0)-(keys.arrowleft||keys.a?1:0),ky=(keys.arrowdown||keys.s?1:0)-(keys.arrowup||keys.w?1:0);if(kx&&ky){kx*=.707;ky*=.707}
  // 搖桿、滑動、鍵盤先合成同一個方向,再套同一個速度上限:怎麼操作都不會超過 SPEED
  inp.x=stick.x+kx;inp.y=stick.y+ky;let m=hyp(inp.x,inp.y);if(m>1){inp.x/=m;inp.y/=m}
  const V=keys.shift?SPEED*.5:SPEED,q=Math.min(1,dt*24),top=V*(P.shell?SHELL.slow:1)*dt;
  P.jx=(P.jx||0)+(inp.x-(P.jx||0))*q;P.jy=(P.jy||0)+(inp.y-(P.jy||0))*q;
  const dl=hyp(drag.dx,drag.dy);if(dl>DRAG_LAG){drag.dx*=DRAG_LAG/dl;drag.dy*=DRAG_LAG/dl} // 手指滑太快時,飛機最多欠這麼多路,不會放開後還一直飄
  let mx=P.jx*top+drag.dx,my=P.jy*top+drag.dy;m=hyp(mx,my);const k=m>top?top/m:1;mx*=k;my*=k;P.x+=mx;P.y+=my;drag.dx*=1-k;drag.dy*=1-k;if(drag.id===null)drag.dx=drag.dy=0;
  P.x=clamp(P.x,34,W-34);P.y=clamp(P.y,130+safeT,G.floor);
  P.vx=(P.x-ox)/dt;P.vy=(P.y-oy)/dt;P.bank+=(clamp(P.vx/650,-1,1)-P.bank)*Math.min(1,dt*12)}
const sEl=$('stick'),kEl=$('knob');
function stickMove(e){const R=stick.r;let dx=e.clientX-stick.cx,dy=e.clientY-stick.cy;const m=hyp(dx,dy);
  if(m>R){stick.cx+=dx/m*(m-R)*.6;stick.cy+=dy/m*(m-R)*.6;dx*=R/m;dy*=R/m} // 手指超出時底座稍微跟上,換方向不會卡
  let v=Math.min(1,m/R);v=v<.1?0:Math.pow((v-.1)/.9,1.15);const n=hyp(dx,dy)||1;stick.x=dx/n*v;stick.y=dy/n*v;kEl.style.transform=`translate(${dx}px,${dy}px)`}
sEl.addEventListener('pointerdown',e=>{e.preventDefault();if(stick.id!==null)return;const r=sEl.getBoundingClientRect();stick.id=e.pointerId;stick.r=r.width*.34;stick.cx=r.left+r.width/2;stick.cy=r.top+r.height/2;try{sEl.setPointerCapture(e.pointerId)}catch(_){}sEl.classList.add('on');stickMove(e)});
sEl.addEventListener('pointermove',e=>{if(e.pointerId===stick.id)stickMove(e)});
function stickEnd(e){if(e&&e.pointerId!==stick.id)return;stick.id=null;stick.x=stick.y=0;kEl.style.transform='';sEl.classList.remove('on')}
for(const v of['pointerup','pointercancel','lostpointercapture'])sEl.addEventListener(v,stickEnd);
$('app').addEventListener('pointerdown',e=>{if(e.target!==cv&&e.target!==$('app'))return;e.preventDefault();if(G.state==='over'&&G.overT>1.4)return;if(drag.id!==null)return;drag.id=e.pointerId;drag.lx=e.clientX;drag.ly=e.clientY;try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{if(e.pointerId!==drag.id)return;const k=OPT.sens/scale;drag.dx+=(e.clientX-drag.lx)*k;drag.dy+=(e.clientY-drag.ly)*k;drag.lx=e.clientX;drag.ly=e.clientY});
function dragEnd(e){if(!e||e.pointerId===drag.id)drag.id=null}
for(const v of['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(v,dragEnd);
function releaseAll(){stickEnd();dragEnd();drag.dx=drag.dy=0;for(const k in keys)keys[k]=false;shellOff()}
const hold=(id,f)=>{const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();b.classList.add('on');f()});for(const v of['pointerup','pointercancel','pointerleave'])b.addEventListener(v,()=>b.classList.remove('on'));b.addEventListener('click',e=>{if(e.detail===0)f()})};
hold('bBomb',useBomb);hold('bRage',useRage);
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(/^arrow|^ $/.test(k)&&G.state==='play')e.preventDefault();keys[k]=true;if(e.repeat||G.state!=='play'&&G.state!=='pause')return;
  if(k===' '||k==='k')useBomb();else if(k==='l'||k==='c')useRage();else if(k==='escape'||k==='p')G.state==='play'?pause():resume()});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
for(const v of['gesturestart','contextmenu','dblclick'])document.addEventListener(v,e=>e.preventDefault());
document.addEventListener('touchmove',e=>{if(!e.target.closest||!e.target.closest('.scroll'))e.preventDefault()},{passive:false});
let bs='';function updBtns(){const P=G.P,cd=clamp(P.dcd/(P.dcm||1),0,1),r=G.rageT>0?G.rageT/CH().rageT:G.rage/100,s=`${G.bombs}|${cd.toFixed(2)}|${r.toFixed(2)}|${G.rageT>0}`;if(s===bs)return;bs=s;
  $('nBomb').textContent=G.bombs;$('bBomb').classList.toggle('off',G.bombs<=0);$('bShell').style.setProperty('--p',(1-cd)*360+'deg');$('bShell').classList.toggle('off',cd>0);
  $('bRage').style.setProperty('--p',r*360+'deg');$('bRage').classList.toggle('ready',G.rage>=100);$('bRage').classList.toggle('off',G.rage<100&&G.rageT<=0)}

/* ---------- 繪圖 ---------- */
function txt(s,x,y,z,col,al='left',ol=0,oc='#12081f'){c.font=`${z}px ${FONT}`;c.textAlign=al;if(ol){c.lineWidth=ol;c.strokeStyle=oc;c.lineJoin='round';c.strokeText(s,x,y)}c.fillStyle=col;c.fillText(s,x,y)}
function rr(x,y,w,h,r,col){c.beginPath();c.roundRect?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h);c.fillStyle=col;c.fill()}
const spr=(i,x,y,w,h=w)=>c.drawImage(i,x-w/2,y-h/2,w,h);
const motes=Array.from({length:26},()=>({x:rnd(0,W),y:rnd(0,1600),s:rnd(.5,1.5)}));
function drawBG(){const S=STAGES[G.stage],i=IMG['bg'+(G.stage+1)];if(!i||!i.width){c.fillStyle='#1a2030';c.fillRect(0,0,W,H);return}
  const h=Math.round(i.height*W/i.width),o=G.scroll%h;for(let y=o-h;y<H;y+=h)c.drawImage(i,-20,Math.floor(y),W+40,h+1);
  if(S.dim){c.fillStyle=`rgba(10,8,30,${S.dim})`;c.fillRect(0,0,W,H)}}
function drawAir(){const S=STAGES[G.stage];
  if(S.fx==='cloud')for(let i=0;i<4;i++){const T=H+500,y=(i*T/4+G.scroll*(1.5+i*.12))%T-250;c.globalAlpha=.6;c.drawImage(CLOUD,(i*263+i*i*57)%560-120,y,520,270)}
  else{c.globalCompositeOperation='lighter';for(const m of motes){const T=H+60,y=(m.y+G.t*(S.fx==='ember'?-70*m.s:0)+G.scroll*m.s*.8)%T;c.globalAlpha=.55;spr(GLOW,m.x+Math.sin(G.t*m.s+m.x)*24,(y+T)%T-30,16*m.s)}c.globalCompositeOperation='source-over'}
  c.globalAlpha=1}
function drawEnemy(e){const i=IMG[e.type];if(e.type==='emis'){c.save();c.translate(e.x,e.y);c.rotate(e.rot);c.globalCompositeOperation='lighter';spr(GLOW,0,-24,40,50);c.globalCompositeOperation='source-over';rr(-7,-18,14,32,6,'#d8dce6');rr(-7,2,14,6,0,'#ff3d3d');c.fillStyle='#ff3d3d';c.beginPath();c.moveTo(-7,12);c.lineTo(0,24);c.lineTo(7,12);c.fill();c.restore();return}
  const w=e.T.w,h=i&&i.width?w*i.height/i.width:w;c.save();c.translate(e.x+(e.shk>0?rnd(-6,6):0),e.y);
  if(!e.T.ground&&!e.T.boss){c.globalAlpha=.22;c.fillStyle='#000';c.beginPath();c.ellipse(34,60,w*.32,h*.2,0,0,7);c.fill();c.globalAlpha=1}
  if(e.rot)c.rotate(e.rot);
  if(e.type==='bird')c.scale(1-.22*Math.abs(Math.sin(G.t*11+e.ph)),1);else if(e.type==='boss1')c.scale(1-.06*Math.sin(G.t*4),1+.03*Math.sin(G.t*4));else if(e.type==='boss4')c.rotate(Math.sin(G.t*2)*.03);else if(e.T.boss||e.T.mid)c.scale(1+.01*Math.sin(G.t*5),1);
  if(i&&i.width)c.drawImage(i,-w/2,-h/2,w,h);else{c.fillStyle='#b06';c.fillRect(-w/2,-h/2,w,h)}
  if(e.rfT>0)e.rfT-=1/60;if((e.hitT>0||e.rfT>0)&&WHITE[e.type]){c.globalAlpha=e.rfT>0?.85:e.T.boss||e.T.mid?.28:.65;c.drawImage(WHITE[e.type],-w/2,-h/2,w,h);c.globalAlpha=1}
  if(e.type==='tank'&&IMG.turret.width){c.rotate((e.ang||0)-Math.PI/2);const tw=62,th=tw*IMG.turret.height/IMG.turret.width;c.drawImage(IMG.turret,-tw/2,-th*.38,tw,th);if(e.hitT>0){c.globalAlpha=.6;c.drawImage(WHITE.turret,-tw/2,-th*.38,tw,th)}}
  if(e.T.boss){const g={boss1:[-.03*w],boss2:[-.09*w],boss3:[.14*w],boss4:[0],boss5:[0]}[e.type][0];c.globalCompositeOperation='lighter';c.globalAlpha=.35+.25*Math.sin(G.t*(4+e.p*4));spr(e.type==='boss3'?CY:GLOW,0,g,120+e.p*30)}
  c.restore();
  if(e.T.mid&&e.in){rr(e.x-90,e.y-h/2-18,180,9,4,'rgba(0,0,0,.6)');rr(e.x-90,e.y-h/2-18,180*clamp(e.hp/e.max,0,1),9,4,'#ff8a3d')}}
function drawShip(x,y,s,bank,al=1,P=G.P){const i=IMG[CH(P).ship];if(!i||!i.width)return;const w=118*s,h=w*i.height/i.width;c.save();c.translate(x,y);c.globalAlpha=al;c.transform(1-Math.abs(bank)*.2,bank*.07,0,1,0,0);
  if(al===1){c.globalCompositeOperation='lighter';const f=rnd(.8,1.2),im=rg(P)>0?CY:GLOW;for(const d of[-1,1])spr(im,d*9*s,h*.5,24*s,62*f*s);c.globalCompositeOperation='source-over'}
  c.drawImage(i,-w/2,-h/2,w,h);c.restore()}
function drawPlayer(P){const me=P===G.P,rage=rg(P);if(G.state!=='play'&&G.state!=='pause')return;
  if(P.down){drawDown(P);return}
  if(P.pow==='L'&&!P.shell&&G.st>.8&&G.clearT<=0&&P.y<H){const lw=laserW(P)*(1+.12*Math.sin(G.t*60)),y=P.y-52,rg=rage>0;c.globalCompositeOperation='lighter';c.fillStyle=rg?'rgba(255,60,220,.35)':'rgba(0,140,255,.35)';c.fillRect(P.x-lw*.85,0,lw*1.7,y);c.fillStyle=rg?'rgba(255,130,240,.75)':'rgba(70,215,255,.75)';c.fillRect(P.x-lw*.5,0,lw,y);c.fillStyle='#fff';c.fillRect(P.x-lw*.2,0,lw*.4,y);spr(CY,P.x,y,lw*3);c.globalCompositeOperation='source-over'}
  if(rage>0){c.globalCompositeOperation='lighter';c.globalAlpha=.5+.2*Math.sin(G.t*20);c.strokeStyle='#ff5fe0';c.lineWidth=6;c.beginPath();c.arc(P.x,P.y,105,0,7);c.stroke();c.globalAlpha=.4;spr(CY,P.x,P.y,230);c.globalAlpha=1;c.globalCompositeOperation='source-over'}
  c.globalAlpha=.25;c.fillStyle='#000';c.beginPath();c.ellipse(P.x+34,P.y+60,36,26,0,0,7);c.fill();c.globalAlpha=1;
  if(!me)drawTag(P);
  if(P.shell){drawShell(P);return}
  if(!(P.inv>0&&G.clearT<=0&&G.t%.16<.06))drawShip(P.x,P.y+(P.kick||0),1,P.bank,1,P);
  if(P.mz>0&&P.pow==='S'){c.globalCompositeOperation='lighter';spr(GLOW,P.x,P.y-56,54);c.globalCompositeOperation='source-over'}
  if(!me)return;
  c.fillStyle='#fff';c.beginPath();c.arc(P.x,P.y,7,0,7);c.fill();c.fillStyle='#ff2e63';c.beginPath();c.arc(P.x,P.y,4.5,0,7);c.fill()} // 判定點
function drawBullets(){for(const b of G.eb){if(b.hold>0)continue;const i=B[b.k];if(b.k===3){c.save();c.translate(b.x,b.y);c.rotate(Math.atan2(b.vy,b.vx));c.drawImage(i,-28,-12,56,24);c.restore()}else{const z=(b.k===1?44:b.k===4?52:46)*(b.split?1.35+.1*Math.sin(b.t*25):1);c.drawImage(i,b.x-z/2,b.y-z/2,z,z)}}}
function drawDive(){const e=G.boss,k=e&&!e.dead&&e.dive;if(!k||k>=1.5)return;const lock=k>.6,x=e.cx,y=e.y,h=H-y; // 俯衝落點:橘色還在瞄準,紅色已鎖定
  c.save();c.globalAlpha=(lock?.34:.18)+(Math.sin(G.t*(lock?34:14))>0?.1:0);c.fillStyle=lock?'#ff2438':'#ff9a2e';c.fillRect(x-122,y,244,h);c.globalAlpha=.9;c.fillRect(x-122,y,5,h);c.fillRect(x+117,y,5,h);c.restore();
  if(lock)txt('快閃開!',clamp(x,130,W-130),H*.52,44,'#fff','center',10,'#b00020')}
function drawBeams(){for(const b of G.beams){const x=b.x+(b.e?b.e.x:0),y=b.y+(b.e?b.e.y:0),on=b.t>b.warn;c.save();c.translate(x,y);c.rotate(b.a);
  if(!on){c.globalAlpha=.35+.35*Math.sin(b.t*30);c.fillStyle='rgba(255,40,60,.35)';c.fillRect(0,-b.w/2,1900,b.w);c.fillStyle='#ff5a6e';c.fillRect(0,-2,1900,4)}
  else{const k=Math.min(1,(b.t-b.warn)*12,(b.warn+b.life-b.t)*7),w=b.w*k*(1+.08*Math.sin(G.t*70));c.globalCompositeOperation='lighter';c.fillStyle='rgba(255,40,30,.45)';c.fillRect(0,-w*.75,1900,w*1.5);c.fillStyle='rgba(255,150,60,.85)';c.fillRect(0,-w*.5,1900,w);c.fillStyle='#fff';c.fillRect(0,-w*.22,1900,w*.44);spr(GLOW,0,0,b.w*3)}c.restore()}}
function drawFX(){for(const f of G.fx){if(f.t<0||f.k==='late')continue;const k=f.t/f.life;
    if(f.k==='s'){c.globalAlpha=(1-k)*.8;spr(SMOKE,f.x,f.y,f.r*2*(1+k))}
}
  for(const f of G.fx)if(f.k==='d'&&WHITE[f.type]){const i=WHITE[f.type],k=f.t/f.life,w=f.w*(1+k*.35),h=w*i.height/i.width*(1-k*.25);c.save();c.translate(f.x,f.y);c.rotate(f.rot);c.globalAlpha=1-k*k;c.drawImage(i,-w/2,-h/2,w,h);c.restore()}
  c.globalCompositeOperation='lighter';
  for(const f of G.fx){if(f.t<0)continue;const k=f.t/f.life;
    if(f.k==='g'){c.globalAlpha=1-k*k;spr(GLOW,f.x,f.y,f.r*2.2*(.5+k*.9))}
    else if(f.k==='w'){c.globalAlpha=(1-k)*.8;c.lineWidth=10*(1-k)+1;c.strokeStyle='#ffd9a0';c.beginPath();c.arc(f.x,f.y,f.r*(.3+k),0,7);c.stroke()}
    else if(f.k==='p'){c.globalAlpha=1-k;c.fillStyle=f.col;const r=f.r*(1-k*.5);c.fillRect(f.x-r/2,f.y-r/2,r,r)}}
  c.globalAlpha=1;c.globalCompositeOperation='source-over'}
const IT={S:['#e5203a','散'],L:['#0a7fe0','雷'],M:['#0f9d63','飛'],B:['#ff6a1a','砲'],H:['#ff3d7f','命']};
function drawItems(){for(const i of G.items){const k=face(i);if(k==='C'){const w=Math.abs(Math.cos(i.t*6))*13+3;c.fillStyle='#a85b00';c.beginPath();c.ellipse(i.x,i.y,w+3,16,0,0,7);c.fill();c.fillStyle='#ffd23f';c.beginPath();c.ellipse(i.x,i.y,w,13,0,0,7);c.fill();continue}
  const[col,s]=IT[k],z=1+.08*Math.sin(i.t*8);c.save();c.translate(i.x,i.y);c.scale(z,z);c.globalCompositeOperation='lighter';c.globalAlpha=.6;spr(GLOW,0,0,110);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.beginPath();for(let a=0;a<6;a++)c.lineTo(Math.cos(a*1.0472+.5236)*32,Math.sin(a*1.0472+.5236)*32);c.closePath();c.fillStyle=col;c.fill();c.lineWidth=5;c.strokeStyle='#fff';c.stroke();txt(s,0,11,31,'#fff','center');c.restore()}}
function wrap(s,n){if(s.length<=n)return[s];let k=n;for(let i=n;i>n*.45;i--)if(/[,。!?…:]/.test(s[i-1])){k=i;break}return[s.slice(0,k),...wrap(s.slice(k),n)].slice(0,3)}
function drawHUD(){const P=G.P,y=safeT,g=c.createLinearGradient(0,0,0,130+y);g.addColorStop(0,'rgba(8,4,22,.75)');g.addColorStop(1,'rgba(8,4,22,0)');c.fillStyle=g;c.fillRect(0,0,W,130+y);
  txt(G.score.toLocaleString('en-US'),20,y+46,40,'#fff','left',6);
  for(let i=0;i<Math.min(G.lives,6);i++)if(IMG[CH().ship].width)c.drawImage(IMG[CH().ship],20+i*35,y+58,30,30);if(G.co)coHUD(y);
  txt(`${P.pow==='S'?'散彈':'雷射'} ${P.lv===5?'MAX':'Lv.'+P.lv}${P.mis?`  飛彈×${P.mis}`:''}`,W-112,y+38,22,P.pow==='S'?'#ffd98a':'#9fe9ff','right',5);
  txt(`${G.stage+1}-${G.D.name}`,W-112,y+68,20,'#fff','right',5);
  if(G.combo>4){const z=1+Math.max(0,G.comboT-2.2)*1.2;c.save();c.translate(W-20,y+166);c.scale(z,z);txt(G.combo+' 連擊',0,0,36,'#ffd23f','right',7);txt(`得分 ×${mult().toFixed(1)}`,0,28,20,'#fff','right',5);c.restore();rr(W-150,y+206,130*clamp(G.comboT/2.4,0,1),5,2,'#ffd23f')}
  const b=G.boss;if(b&&b.in){const M=BOSSES[b.type],n=M.phases.length,x=20,w=W-40,Y=y+124;txt(M.name,x,Y-8,20,'#fff','left',5);rr(x-3,Y-3,w+6,20,8,'rgba(0,0,0,.7)');rr(x,Y,w*clamp(b.hp/b.max,0,1),14,6,['#ffb52e','#ff6a2e','#ff2e4d','#d62eff'][b.p]);c.fillStyle='#fff';for(let i=1;i<n;i++)c.fillRect(x+w*i/n-1.5,Y-3,3,20);
    if(b.ant>0&&b.brk>0===false){c.globalAlpha=Math.min(1,b.ant*2);txt(`「${b.an}」`,W/2,Y+48,30,'#ffe0a6','center',7);c.globalAlpha=1}}
  if(G.say){const s=G.say,L=wrap(s.s,15),Y=y+(b?196:146),a=Math.min(1,s.t*4,(3.6-s.t)*8+.3),i=IMG[CH().pil+'_'+s.who];c.globalAlpha=a*.96;rr(16,Y,96,96,14,'#ff7a1a');if(i&&i.width)c.drawImage(i,20,Y+4,88,88);c.font=`24px ${FONT}`;const w=Math.max(...L.map(q=>c.measureText(q).width));rr(120,Y+6,w+32,L.length*31+20,12,'rgba(14,8,34,.86)');L.forEach((q,j)=>txt(q,136,Y+38+j*31,24,'#fff'));c.globalAlpha=1}
  if(G.nameT>0&&G.st>.2){c.globalAlpha=Math.min(1,G.nameT*2,G.st*3);const Y=H*.4;rr(0,Y-86,W,150,0,'rgba(14,8,34,.55)');txt(`第 ${G.stage+1} 關`,W/2,Y-42,28,'#ffd23f','center',6);txt(STAGES[G.stage].name,W/2,Y+18,64,'#fff','center',12);txt(STAGES[G.stage].sub,W/2,Y+52,24,'#d9cffa','center',5);c.globalAlpha=1}
  if(G.warnT>0){const Y=H*.4,k=Math.sin(G.t*11)>-.3,i=IMG[STAGES[G.stage].boss];c.fillStyle='rgba(120,0,16,.62)';c.fillRect(0,Y-105,W,210);c.fillStyle='#ffcf33';for(const q of[Y-118,Y+105]){c.save();c.beginPath();c.rect(0,q,W,14);c.clip();for(let j=-1;j<20;j++){const X=j*44+(G.t*90)%44;c.beginPath();c.moveTo(X,q+14);c.lineTo(X+16,q);c.lineTo(X+36,q);c.lineTo(X+20,q+14);c.fill()}c.restore()}
    if(i.width){c.globalAlpha=.35;spr(i,W/2,Y,300,300*i.height/i.width);c.globalAlpha=1}if(k)txt('警告',W/2,Y+4,96,'#fff','center',14,'#8c0014');txt(BOSSES[STAGES[G.stage].boss].name+' 接近中',W/2,Y+62,36,'#ffd23f','center',8)}
  if(G.clearT>0&&G.clearT<3.4)txt('擊破!',W/2,H*.42,110,'#ffd23f','center',18,'#a02000')}
function render(){c.setTransform(dpr*scale,0,0,dpr*scale,0,0);c.save();const s=calm?0:G.shake;if(s>.5){const q=performance.now()*.001;c.translate((Math.sin(q*83)+Math.sin(q*127+1))*s*.33,(Math.sin(q*97+2)+Math.sin(q*139))*s*.33)}
  drawBG();for(const e of G.en)if(e.T.ground)drawEnemy(e);drawAir();drawDive();
  for(const e of G.en)if(e.T.boss||e.T.mid&&!e.T.ground)drawEnemy(e);for(const e of G.en)if(!e.T.ground&&!e.T.boss&&!e.T.mid)drawEnemy(e);
  c.globalCompositeOperation='lighter';for(const s of G.shots){c.save();c.translate(s.x,s.y);c.rotate(Math.atan2(s.vy,s.vx)+Math.PI/2);if(s.rf){spr(s.rf>1?GLOW:CY,0,8,s.rf>1?58:46,86);c.fillStyle='#fff';c.fillRect(-4,-14,8,26)}else if(s.m){spr(GLOW,0,12,22,34);c.fillStyle='#d8ffe8';c.fillRect(-4,-12,8,22)}else{const z=s.z||1;c.drawImage(s.rg?SHOTR:SHOT,-11*z,-28*z,22*z,58*z)}c.restore()}c.globalCompositeOperation='source-over';
  drawItems();if(G.M)drawPlayer(G.M);drawPlayer(G.P);drawFX();drawBeams();drawBullets();drawCam();drawTut();
  if(G.bombT>0){const k=1-G.bombT/1.5,P=G.bombP||G.P;c.globalCompositeOperation='lighter';c.globalAlpha=1-k;for(let i=0;i<3;i++){const r=Math.max(0,(k-i*.1))*H*1.3;c.lineWidth=46-i*12;c.strokeStyle=['#ff6a1a','#ffb52e','#fff'][i];c.beginPath();c.arc(P.x,P.y,r,0,7);c.stroke()}c.globalCompositeOperation='source-over';c.save();c.translate(W/2,H*.45);c.scale(1+k*.4,1+k*.4);c.rotate(-.07);txt(CH(P).bomb+'!',0,0,CH(P).bomb.length>3?104:120,'#ffd23f','center',20,'#b32a00');c.restore();c.globalAlpha=1}
  for(const p of G.pops){c.globalAlpha=Math.min(1,p.t*2.5);txt(p.s,p.x,p.y,p.sz,p.col,'center',8)}c.globalAlpha=1;c.restore();
  if(G.flash>0){c.fillStyle=`rgba(255,250,235,${G.flash*(calm?.25:.65)})`;c.fillRect(0,0,W,H)}
  if(G.state==='play'||G.state==='pause')drawHUD()}

/* ---------- 主迴圈 + 自動降解析度 ---------- */
let last=0,slowN=0,fps=60;
function step(dt){G.t+=dt;if(G.state==='play'){if(G.stop>0){G.stop-=dt;return}let d=dt*tutPace(dt);if(G.slow>0){G.slow-=dt;d*=.3}update(d);fxStep(d)}else if(G.state==='over'){const o=G.overT;G.overT+=dt;fxStep(dt);G.scroll+=60*dt;if(o<1.4&&G.overT>=1.4)overScreen()}}
function frame(now){const raw=(now-last)/1000||0,dt=Math.min(.034,raw);last=now;if(raw<.25)fps+=(1/Math.max(raw,.001)-fps)*.03;
  if(G.state==='play'&&raw<.25){slowN=raw>.0225?slowN+1:Math.max(0,slowN-.5);if(slowN>70&&maxDpr>1){maxDpr=Math.max(1,maxDpr-.35);slowN=0;size()}}
  if(G.state==='play'||G.state==='over'){step(dt);render()}requestAnimationFrame(frame)}

/* ---------- 介面 ---------- */
const SC=['title','room','select','settings','pause','result','over','ending'];
function show(k){for(const s of SC)$(s).hidden=s!==k;const g=k===null||k==='pause';$('hud').hidden=!(k===null);cv.style.visibility=k===null||k==='pause'||k==='over'||k==='result'?'visible':'hidden';layout()}
function layout(){const a=$('app');$('nmBomb').textContent=CH().bomb;$('nmBomb').classList.toggle('long',CH().bomb.length>3);a.classList.toggle('left',OPT.side==='l');a.classList.toggle('nostick',OPT.ctrl!=='stick');size()}
function title(){G.state='menu';Snd.play('title');show('title');$('hiT').textContent=Math.max(0,...Object.values(SAVE.hi)).toLocaleString('en-US')}
let selS=0,selD=OPT.diff;
function select(){G.state='menu';selS=Math.min(selS,SAVE.open-1);
  $('diffs').innerHTML=DIFFS.map((d,i)=>`<button type="button" data-d="${i}" class="${d.id}" aria-pressed="${i===selD}">${d.name}</button>`).join('');$('dDesc').textContent=DIFFS[selD].desc+`,得分 ×${DIFFS[selD].mul}`;
  charBtns('chars',select);$('cDesc').textContent=CHARS[OPT.ch].desc;$('stages').innerHTML=STAGES.map((s,i)=>{const lock=i>=SAVE.open,r=SAVE.rank[DIFFS[selD].id+i];return`<button type="button" data-s="${i}" ${lock?'disabled':''} aria-pressed="${i===selS}" style="background-image:linear-gradient(90deg,rgba(12,6,30,.86) 30%,rgba(12,6,30,.15)),url(art/bg${i+1}.webp)"><img src="art/${s.boss}.webp" alt=""><b>${i+1}. ${s.name}</b><span>${lock?'先打贏前一關':BOSSES[s.boss].name}</span>${r?`<i>${r}</i>`:''}</button>`}).join('');show('select')}
const charBtns=(id,f)=>{const g=$(id);if(!g.children.length)g.innerHTML=CHARS.map((k,i)=>`<button type="button" data-c="${i}" style="--d:${k.col}"><img src="art/${k.ship}.webp" alt=""><b>${k.name}</b><span>${k.kind}</span></button>`).join('');
  [...g.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===OPT.ch));g.onclick=e=>{const b=e.target.closest('button');if(b){OPT.ch=+b.dataset.c;put();Snd.ui();f()}}};
$('diffs').onclick=e=>{const b=e.target.closest('button');if(b){selD=+b.dataset.d;Snd.ui();select()}};
$('stages').onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled){selS=+b.dataset.s;Snd.ui();select()}};
let back='title';const OPTS=[['ctrl','操控方式',[['stick','搖桿+拖曳'],['drag','只用拖曳']]],['side','按鈕位置',[['r','按鈕在右'],['l','按鈕在左']]],['sens','拖曳靈敏度',[[1,'1:1'],[1.25,'快'],[1.6,'很快']]],['mus','音樂',[[true,'開'],[false,'關']]],['sfx','音效',[[true,'開'],[false,'關']]],['vib','震動',[[true,'開'],[false,'關']]]];
function settings(from){if(from)back=from;$('opts').innerHTML=OPTS.map(([k,n,v],i)=>`<div><span>${n}</span><div class="seg">${v.map(([x,l],j)=>`<button type="button" data-o="${i}" data-v="${j}" aria-pressed="${OPT[k]===x}">${l}</button>`).join('')}</div></div>`).join('');show('settings')}
$('opts').onclick=e=>{const b=e.target.closest('button');if(!b)return;const o=OPTS[b.dataset.o];OPT[o[0]]=o[2][b.dataset.v][0];put();Object.assign(Snd.on,{mus:OPT.mus,sfx:OPT.sfx});Snd.apply();Snd.ui();settings()};
function pause(q){if(G.state!=='play')return;if(G.co&&q!==1)net('pz');G.state='pause';releaseAll();Snd.suspend();render();show('pause')}
function resume(q){if(G.co&&q!==1)net('go');if(G.co)coResume();Snd.resume();Snd.init();show(null);G.state='play';G.P.inv=Math.max(G.P.inv,1)}
function stageClear(){FAIL.n=0;const s=G.stat,r=s.seen?s.kills/s.seen:1,no=s.hits===0,bonus=Math.round((r*20000+(no?30000:0)+s.graze*100+G.bombs*2000)*G.D.mul);G.score+=bonus;
  const pt=r*60+(no?40:Math.max(0,30-s.hits*12)),rank=pt>=92?'S':pt>=75?'A':pt>=58?'B':'C',k=G.D.id+G.stage,o='SABC';if(!G.trial&&!G.co&&(!SAVE.rank[k]||o.indexOf(rank)<o.indexOf(SAVE.rank[k])))SAVE.rank[k]=rank;
  if(G.co)SAVE.coOpen=Math.max(SAVE.coOpen||1,Math.min(5,G.stage+2));else if(!G.trial)SAVE.open=Math.max(SAVE.open,Math.min(5,G.stage+2));saveHi();G.state='result';releaseAll();
  $('rank').textContent=rank;$('rName').textContent=`第 ${G.stage+1} 關 ${STAGES[G.stage].name} 完成`;
  $('rows').innerHTML=[['擊落率',Math.min(100,Math.round(r*100))+'%'],['最高連擊',G.best],['反彈子彈',s.refl||0],...(s.ticket?[['超速罰單',s.ticket+' 張']]:[]),['被擊中',no?'零!無傷通關':s.hits+' 次'],['過關獎勵','+'+bonus.toLocaleString('en-US')],['總分',G.score.toLocaleString('en-US')]].map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('');
  $('bNext').disabled=G.co==='guest';$('bNext').textContent=G.co==='guest'?'等隊友按下一關…':G.trial?'再挑戰一次':G.stage===4?'看結局':'前進下一關';show('result');Snd.resume()}
function nextStage(){if(G.co==='guest')return;if(G.trial){tryCrab();return}if(G.stage===4){if(G.co)net('end');G.state='menu';$('eScore').textContent=`${G.D.name}難度 總分 ${G.score.toLocaleString('en-US')}`;$('eMore').textContent=G.D.id==='hell'?'地獄都被你打穿了,阿龜宣布退休三天。':`下次試試「${DIFFS[G.D.i+1].name}」難度?`;Snd.play('title');show('ending')}
  else{coRevive();if(G.lives<9)G.lives++;G.bombs=Math.min(6,G.bombs+1);startStage(G.stage+1)}}
function overScreen(){$('oScore').textContent=G.score.toLocaleString('en-US');$('oFace').src=`art/${CH().pil}_hurt.webp`;$('oName').textContent=G.co?'兩個人都墜機了':CH().name+'墜機了';$('oSay').textContent=CH().over;$('oHi').textContent=G.newHi?'新紀錄!':'最高 '+(SAVE.hi[G.D.id]||0).toLocaleString('en-US');$('oWhere').textContent=`倒在第 ${G.stage+1} 關 ${STAGES[G.stage].name}${G.boss?',只差 '+BOSSES[G.boss.type].name+' '+Math.ceil(G.boss.hp/G.boss.max*100)+'% 血量':''}`;$('bRetry').textContent=canCP()?'從 BOSS 前再來':'從本關再來';$('bRetryS').hidden=!canCP();releaseAll();show('over')}
const on=(id,f)=>$(id).addEventListener('click',()=>{Snd.init();Snd.ui();f()});
on('bStart',()=>firstTime()?introGame():select());on('bIntro',()=>introGame());on('bGo',()=>{introOn=selS===0&&!SAVE.intro;newGame(selS,selD)});on('bRetryS',()=>newGame(G.stage,G.D.i));on('bSetT',()=>settings('title'));on('bBackS',title);on('bBackO',()=>{back==='pause'?show('pause'):title()});
on('bResume',()=>resume());on('bSetP',()=>{settings('pause')});on('bRetryP',()=>G.trial?tryCrab():newGame(G.stage,G.D.i));on('bQuit',()=>{if(G.co){coLeave();return}Snd.resume();select();Snd.play('title')});
on('bNext',()=>nextStage());on('bRetry',()=>G.trial?tryCrab():canCP()?bossRetry():newGame(G.stage,G.D.i));on('bQuit2',()=>{if(G.co){coLeave();return}select();Snd.play('title')});on('bEnd',()=>LINK?backRoom():select());
$('bPause').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();pause()});$('bPause').addEventListener('click',e=>{if(e.detail===0)pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();Snd.suspend()}else if(G.state!=='pause')Snd.resume()});addEventListener('blur',releaseAll);WIDE.addEventListener('change',()=>{releaseAll();pause()});
addEventListener('pointerdown',()=>Snd.init(),{once:true});
Object.assign(Snd.on,{mus:OPT.mus,sfx:OPT.sfx});
if(document.fonts&&document.fonts.load)document.fonts.load(`24px Huninn`,'阿龜').catch(()=>{});
load().then(()=>{$('loading').hidden=true;title();requestAnimationFrame(frame);if(INVITE)enterRoom(INVITE,false)});
