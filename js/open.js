/* 開場教學、BOSS 前重來、連續失敗時偷偷放水。數值集中在 TUT 和 MERCY。 */
const TUT={cols:5,rows:2,v:430,every:2.1,need:6,near:270,slow:.1,wait:3.5,tries:2,volleys:3};  // 敵人排數、彈速、齊射間隔、至少接幾顆、幾步內放慢、放慢倍率、最多等幾秒、被打中幾次或齊射幾輪就跳過
const MERCY={from:2,max:3,sp:.92,fr:.9,hp:.92};                                   // 同一關連死幾次開始放水、最多幾級、每級倍率(地獄難度不放水)

/* ---------- 開場:一群有護盾的鳥,只能用反彈打破 ---------- */
let introOn=false;                                       // 這一局要不要上教學
const firstTime=()=>!SAVE.intro&&!Object.keys(SAVE.hi).length;
function introGame(){introOn=true;newGame(0,firstTime()?1:OPT.diff);G.nameT=2;sayLine('smug','起飛!先暖個身。')}
const introScript=a=>[[1.2,'birdV'],[4,'lesson'],[4.4,'birdX'],[6.4,'birdS'],[8.4,'birdV'],...a.filter(s=>s[0]>10)];
function lesson(){const n=TUT.cols*TUT.rows;G.tut={t:0,fire:1,wait:0,tries:0,win:0};G.eb=[];$('bShell').classList.add('teach');
  for(let i=0;i<n;i++){const col=i%TUT.cols,row=Math.floor(i/TUT.cols);mk('bird',(col+.5)/TUT.cols*W,-80-row*90,{guard:1,hold:[(col+.5)/TUT.cols*W,safeT+270+row*105]})}
  sayLine('alarm','牠們有護盾!子彈打不穿。')}
function holdAI(e,dt){e.x+=(e.hold[0]+Math.sin(e.t*2)*16-e.x)*Math.min(1,dt*5);e.y+=(e.hold[1]+Math.sin(e.t*3+e.ph)*7-e.y)*Math.min(1,dt*5)}
const guards=()=>G.en.filter(e=>e.guard&&!e.dead);
/* 回傳這一格的時間倍率:子彈快到面前又還沒縮殼,就放慢等玩家按 */
function tutPace(dt){const T=G.tut,P=G.P;if(!T||T.win||P.shell||T.wait>TUT.wait)return 1;
  if(!G.eb.some(b=>hyp(b.x-P.x,b.y-P.y)<TUT.near))return 1;T.wait+=dt;T.slow=.2;return TUT.slow}
function tutStep(dt){const T=G.tut,P=G.P;if(!T)return;T.t+=dt;if(T.slow>0)T.slow-=dt;
  if(T.win){T.win+=dt;if(T.win>.75){T.win-=.06;const e=guards()[0];if(e)die(e,true);else tutEnd(true)}return}
  if(!P.shell)P.dcd=Math.min(P.dcd,.1);
  if((T.fire-=dt)<=0){T.fire=TUT.every;if((T.vol=(T.vol||0)+1)>TUT.volleys&&!P.shell){pop(W/2,H*.45,'沒關係,之後再練!','#ffd23f',44);tutEnd(false);return}for(const e of guards())aim(e,TUT.v,2,.05,0)}
  if(!guards().length)tutEnd(true)}
function tutReflect(n){const T=G.tut;if(!T||T.win)return;if(n<TUT.need){pop(W/2,H*.5,'再多接幾顆!','#7fe9ff',44);T.wait=0;return}T.win=.01;clearBullets()}
function tutHit(){const T=G.tut;T.tries++;T.wait=0;T.fire=1.1;clearBullets();G.P.inv=1.2;G.shake=12;Snd.hurt();
  if(T.tries>=TUT.tries){pop(W/2,H*.45,'沒關係,之後再練!','#ffd23f',44);tutEnd(false)}else pop(W/2,H*.45,'這次不算,再來一次!','#ffd23f',44)}
function tutEnd(ok){G.tut=null;introOn=false;for(const e of G.en)if(e.hold){e.guard=0;e.hold=null;e.vy=200}
  SAVE.intro=1;put();if(SAVE.shell)$('bShell').classList.remove('teach');tip('');G.items.push({x:W/2,y:safeT+240,k:'S',t:0,vx:0,home:1});
  if(ok){pop(W/2,H*.4,'全部退貨!','#ffd23f',72);sayLine('shout','看到沒?這就是阿龜的絕招!');G.shake=20;Snd.boom(1)}}
let tipS='';function tip(s){if(s!==tipS){tipS=s;$('tip').textContent=s;$('tip').hidden=!s}}
function drawTut(){const T=G.tut;
  for(const e of G.en)if(e.guard){c.globalCompositeOperation='lighter';c.globalAlpha=.4;spr(CY,e.x,e.y,150);c.globalCompositeOperation='source-over';c.globalAlpha=e.hitT>0?1:.75;c.lineWidth=e.hitT>0?6:3;c.strokeStyle='#9ff3ff';c.beginPath();c.arc(e.x,e.y,54,0,7);c.stroke();c.globalAlpha=1}
  if(!T||T.win){if(tipS)tip('');return}const P=G.P,Y=H*.47;
  if(P.shell){const go=P.abs>=TUT.need*1.5;tip(go?'放開!':'按住別放');txt(go?'放開,全部還給牠們!':'按住,把子彈吸進來…',W/2,Y,42,go?'#ffd23f':'#9ff3ff','center',10)}
  else if(T.slow>0){tip('按住!');c.fillStyle='rgba(6,4,24,.38)';c.fillRect(0,0,W,H);txt('按住「縮殼」接子彈',W/2,Y,50,'#fff','center',12);txt('放開就全部彈回去',W/2,Y+46,30,'#9ff3ff','center',8)}else tip('')}

/* ---------- BOSS 前重來 ---------- */
let CP=null;
function saveCP(){if(G.trial)return;const P=G.P;CP={stage:G.stage,score:G.score,pow:P.pow,lv:Math.max(P.lv,Math.min(4,1+G.stage)),mis:Math.max(P.mis,Math.min(3,G.stage)),kills:G.stat.kills,seen:G.stat.seen,refl:G.stat.refl||0,start:G.stat.start}}
const canCP=()=>!G.trial&&CP&&CP.stage===G.stage;
function bossRetry(){const k=CP,h=G.stat.hits;newGame(k.stage,G.D.i);CP=k;G.score=k.score;Object.assign(G.P,{pow:k.pow,lv:k.lv,mis:k.mis,rage:0});Object.assign(G.stat,{kills:k.kills,seen:k.seen,refl:k.refl,start:k.start,hits:h});
  if(G.co)net('br');G.script=[...(G.D.mercy?[[BOSS_T-4.5,'gift']]:[]),...G.script.filter(s=>s[0]>=BOSS_T-4)];G.st=BOSS_T-5;G.P.y=G.floor-120;G.nameT=0;updBtns()}

/* ---------- 連續失敗就偷偷放水,過關後恢復 ---------- */
const FAIL={k:'',n:0};
const failKey=()=>G.D.id+G.stage;
function noteFail(){if(G.trial)return;const k=failKey();FAIL.n=FAIL.k===k?FAIL.n+1:1;FAIL.k=k}
function soften(d,n){const m=d.id==='hell'||FAIL.k!==d.id+n?0:clamp(FAIL.n-MERCY.from+1,0,MERCY.max);d.mercy=m;for(const k of['sp','fr','hp'])d[k]*=Math.pow(MERCY[k],m);return d}
const gift=()=>{if(G.co)net('i',W/2,safeT+120,'S',1);G.items.push({x:W/2,y:safeT+120,k:'S',t:0,vx:0,home:1})};
