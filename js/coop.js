/* 雙人連線合作。單人模式不會進到這個檔的規則(G.co 是空字串、G.M 是 null)。
   開房間的人(host)負責敵人、彈幕和分數;加入的人(guest)照著播放。
   每支手機只判定「自己的飛機」有沒有被打到、有沒有接到子彈,所以延遲不會害人冤死。 */
const CO={boss:1.75,mob:1.3,wave:1.15,rev:2,near:120,lag:.07};   // 雙人時 BOSS 血量、小兵血量、敵量倍率;救援秒數、救援距離;加入的人晚幾秒播放
G.uid=0;G.eaten=[];G.sq=0;
let LINK=null,ROOM='',HOST=false,Q=[],NB=[],MATE={ch:0,here:false},off=null,lastS=0,gCP=null,camSent=null,DEAD=new Set(),roomMsg='';
const ETK=Object.keys(ET),R0=Math.round,byId=id=>G.en.find(e=>e.id===id),online=()=>!!LINK&&LINK.alive;
const net=(...a)=>{if(!LINK)return;if(a[0]==='c')NB=[];Q.push(a)};
const coBullet=b=>{b.id=++G.uid;NB.push(b)};
const coLag=()=>LINK?Math.min(.6,LINK.delay+CO.lag+.05):0;
const newM=()=>({ch:MATE.ch,x:G.P.x+(HOST?110:-110),y:G.floor-120,tx:0,ty:0,vx:0,vy:0,pow:'S',lv:1,mis:0,cool:0,mcool:0,mz:0,kick:0,bank:0,shell:false,sht:0,abs:0,pf:0,rageT:0,inv:3,sv:0,lives:3,down:false,rev:0,grace:0,both:0,hits:0,graze:0,refl:0});

/* ---------- 送出 ---------- */
function flushNet(){if(!LINK)return;if(!LINK.peer||LINK.away){Q=[];NB=[];G.eaten=[];return}
  if(G.co&&G.state==='play'){if(G.cam&&G.co==='host'&&camSent!==G.cam){camSent=G.cam;net('cam',G.cam.e.id)}
    if(NB.length){const L=NB.filter(b=>!b.dead).map(b=>[b.id,R0(b.x),R0(b.y),R0(b.vx),R0(b.vy),b.k,b.r,R0(b.w*1000),R0((b.split||0)*100),R0(b.t*100)]);if(L.length)Q.push(['b',L]);NB=[]}
    if(G.eaten.length){Q.push(['x',G.eaten]);G.eaten=[]}}
  if(Q.length){const q=Q;Q=[];LINK.send({$:'e',t:+G.wt.toFixed(3),sq:G.sq,q})}}
setInterval(flushNet,45);
function netState(){const P=G.P,s=G.stat||{},o={sq:G.sq,f:R0(G.myFloor),p:[R0(P.x),R0(P.y),P.pow==='L'?1:0,P.lv,P.mis,P.shell?1:0,R0(P.abs),G.rageT>0?1:0,R0(P.sv||0),Math.max(0,G.lives),P.down?1:0,P.inv>0?1:0,s.hits||0,s.graze||0,s.refl||0]};
  if(G.co==='host'){o.t=+G.wt.toFixed(3);o.s=[G.score,G.combo,R0(G.comboT*100)];
    o.E=G.en.filter(e=>!e.dead&&!e.gone).map(e=>[e.id,ETK.indexOf(e.type),R0(e.x),R0(e.y),R0(e.rot*100),Math.ceil(e.hp/e.max*1000)]);
    o.B=G.en.filter(e=>!e.dead&&(e.T.boss||e.T.mid)).map(e=>[e.id,e.p,e.in?1:0,e.brk>0?1:0,R0((e.stun||0)*100),R0((e.dive||0)*100),R0(e.cx||0),e.ai,e.shk>0?1:0])}
  return o}

/* ---------- 收到 ---------- */
function onEvents(m){if(m.q)for(const[k,...a]of m.q){const f=RX[k];if(!f)continue;if(!/^(hi|cfg|s|br|pz|go|over|clr|sc|end)$/.test(k)&&(m.sq!==G.sq||G.state!=='play'&&G.state!=='pause'))continue;f(a,m.t)}}
const RX={
  hi([ch,f]){MATE.ch=clamp(ch|0,0,CHARS.length-1);MATE.here=true;G.mateFloor=f;if(G.M)G.M.ch=MATE.ch;if(!G.co)room()},
  cfg([s,d]){selS=s;selD=d;if(!G.co)room()},
  s([n,di,how,sq,sp]){if(HOST)return;const k=CP;G.co='guest';introOn=false;if(how===1)newGame(n,di);else{if(!how){coRevive();if(G.lives<9)G.lives++;G.bombs=Math.min(6,G.bombs+1)}G.D=stageDiff(di,n);startStage(n)}gCP=k;G.sq=sq;G.D.sp=sp},
  br(){const k=gCP;if(k){CP=k;Object.assign(G.P,{pow:k.pow,lv:k.lv,mis:k.mis});G.stat.refl=k.refl}G.st=BOSS_T-5;G.P.y=G.floor-120;G.nameT=0;updBtns()},
  pz(){pause(1)},go(){if(G.state==='pause')resume(1)},
  // 加入的人回報
  sc([v]){if(HOST)G.score+=v},
  k([id,sc]){const e=byId(id);if(HOST&&e&&!e.T.boss&&!e.T.mid)die(e,!!sc)},
  x([ids]){const s=new Set(ids);for(const b of G.eb)if(s.has(b.id))b.dead=1;for(const b of NB)if(s.has(b.id))b.dead=1},
  hit(){const M=G.M;if(!M)return;boom(M.x,M.y,110,20);Snd.boom(1);G.beams=G.beams.filter(b=>b.rot);if(HOST)clearBullets()},
  dn(){const M=G.M;if(!M)return;M.down=true;M.grace=0;M.rev=0;pop(M.x,M.y-90,'隊友倒下,快去救!','#ff8a9c',40);Snd.warn()},
  rev(){const P=G.P;if(!P.down)return;P.down=false;P.inv=3;G.lives=1;P.dcd=0;pop(P.x,P.y-90,'復活!','#8dffb0',54);Snd.power();updBtns()},
  bomb(){if(G.M)bombFx(G.M)},
  rage(){const M=G.M;if(!M)return;pop(M.x,M.y-90,'狂暴!','#ff9df0',40);Snd.rage()},
  rf([n,pf]){if(G.M)reflect(G.M,clamp(n|0,0,80),pf|0)},
  // 房主廣播
  b([L],t){const h=t-G.wt;for(const[id,x,y,vx,vy,k,r,w,sp,bt]of L){const b={id,x,y,vx,vy,k,r,w:w/1000,split:sp/100,t:bt/100,hold:h};if(h<0){const q=Math.min(.5,-h);b.x+=vx*q;b.y+=vy*q;b.t+=q}G.eb.push(b)}},
  c([coin]){clearBullets(!!coin)},
  d([id,sc]){const e=byId(id);DEAD.add(id);if(e&&!e.dead){e.gone1=1;die(e,!!sc)}},
  i([x,y,k,home]){G.items.push({x:clamp(x,40,W-40),y,k,t:0,vx:rnd(-50,50),home})},
  L([id,x,y,a,w,warn,life,rot]){const e=id?byId(id):null;if(id&&!e)return;G.beams.push({e,x,y,a,w,warn,life,rot,t:0});Snd.charge()},
  ph([last]){G.beams=[];G.shake=24;Snd.boom(1);if(G.boss)boom(G.boss.x,G.boss.y,190,30);pop(W/2,H*.4,last?'它認真了!':'裝甲破壞!','#ff8a3d',54)},
  w([p]){if(p==='warn'){saveCP();G.warnT=3.6;say('warn');Snd.warn();buzz([90,60,90,60,90])}else if(p==='boss'){sayLine('smug',BOSSES[STAGES[G.stage].boss].line);Snd.play(G.stage===4?'final':'boss')}else if(ET[p]&&ET[p].mid)say('mid')},
  cam([id]){const e=byId(id)||G.boss;if(e){G.cam={e,t:0,top:0};Snd.warn()}},
  cr([top]){G.cam=null;G.flash=.8;Snd.shutter();if(top>CAM.limit){pop(W/2,H*.36,`有人超速 ${top}!罰單 -3000`,'#ff5a6e',46);say('ticket')}else{pop(W/2,H*.36,`時速 ${top},合法!`,'#8dffb0',50);say('legal');Snd.power()}},
  clr([stat,best,bombs,score]){if(HOST)return;const b=G.bombs;G.stat=stat;G.best=best;G.bombs=bombs;G.score=score;stage0();G.bombs=b},
  over(){coOver()},
  end(){if(HOST)return;G.stage=4;G.co='';nextStage();G.co='guest'},   // 借用單人的結局畫面
};
function onState(o){if(o.f&&o.f!==G.mateFloor){G.mateFloor=o.f;if(G.co)size()}const M=G.M;if(!G.co||!M||o.sq!==G.sq)return;const p=o.p,now=performance.now()/1000,d=Math.max(.02,now-(M.at||0));
  M.vx=clamp((p[0]-(M.tx||p[0]))/d,-SPEED,SPEED);M.vy=clamp((p[1]-(M.ty||p[1]))/d,-SPEED,SPEED);M.at=now;M.tx=p[0];M.ty=p[1];M.pow=p[2]?'L':'S';M.lv=clamp(p[3],1,5);M.mis=clamp(p[4],0,3);if(p[5]&&!M.shell)M.sht=0;M.shell=!!p[5];M.abs=p[6];M.rageT=p[7];M.sv=p[8];M.lives=p[9];if(M.grace<=0)M.down=!!p[10];M.inv=p[11]?.2:0;M.hits=p[12];M.graze=p[13];M.refl=p[14];
  if(G.co!=='guest'||!o.E)return;const f=o.t-now;off=off===null||f>off||off-f>1?f:off+(f-off)*.03;
  sendScore();G.score=lastS=o.s[0];G.combo=o.s[1];G.comboT=o.s[2]/100;
  const seen=new Set();for(const[id,ti,x,y,rot,hp]of o.E){if(DEAD.has(id))continue;seen.add(id);let e=byId(id);if(!e){const type=ETK[ti],T=ET[type];if(!T)continue;e={id,type,T,x,y,sx:x,sy:y,vx:0,vy:0,ts:o.t,t:0,hp,max:1000,rx:T.rx,ry:T.ry,ph:id%9,tm:{},at:0,ai:0,p:0,hitT:0,rot:rot/100};G.en.push(e);if(T.boss){G.boss=e;Snd.play(G.stage===4?'final':'boss')}}
    else{const q=o.t-e.ts;if(q>.01){e.vx=(x-e.sx)/q;e.vy=(y-e.sy)/q}e.sx=x;e.sy=y;e.ts=o.t}e.hp=hp;e.rs=rot/100}
  for(const[id,ph,inn,brk,stun,dive,cx,ai,shk]of o.B){const e=byId(id);if(!e)continue;if(e.T.boss&&inn&&(ai!==e.ai||ph!==e.p||!e.in)){const A=BOSSES[e.type].phases[ph].a;e.an=A[ai%A.length][0];e.ant=1.8}Object.assign(e,{p:ph,in:inn,brk,stun:stun/100,dive:dive/100,cx,ai});if(shk)e.shk=1}
  for(const e of G.en)if(!seen.has(e.id)&&!e.dead){e.gone=1;if(e===G.boss)G.boss=null}}
function sendScore(){if(G.co==='guest'&&G.score>lastS){net('sc',G.score-lastS);lastS=G.score}}

/* ---------- 每一格 ---------- */
function coStart(n){const how=G.fresh?1:0;G.fresh=0;G.M=LINK&&LINK.peer?newM():null;G.wt=0;NB=[];G.eaten=[];DEAD=new Set();off=null;lastS=G.score;camSent=null;G.bombP=G.P;
  if(G.co==='host'){G.sq++;if(G.M)G.D.wave*=CO.wave;net('s',n,G.D.i,how,G.sq,G.D.sp)}if(LINK)LINK.state=netState}
function coStep(dt){const P=G.P,M=G.M;
  if(M){const q=Math.min(1,dt*15),ox=M.x;if(M.tx){M.x+=(M.tx+M.vx*.04-M.x)*q;M.y+=(M.ty+M.vy*.04-M.y)*q}M.bank+=(clamp((M.x-ox)/dt/650,-1,1)-M.bank)*Math.min(1,dt*12);M.kick*=Math.exp(-dt*11);M.mz-=dt;M.sht+=dt;M.grace-=dt;
    const by=hyp(P.x-M.x,P.y-M.y)<CO.near;
    if(M.down&&!P.down){M.rev=clamp(M.rev+(by?dt:-dt),0,CO.rev);if(M.rev>=CO.rev){M.down=false;M.rev=0;M.grace=1.5;net('rev');pop(M.x,M.y-90,'救回來了!','#8dffb0',46);Snd.power()}}
    if(P.down&&!M.down)P.rev=clamp((P.rev||0)+(by?dt:-dt),0,CO.rev);
    if(G.co==='host'){if(P.down&&M.down){if((M.both+=dt)>.6){coOver();net('over')}}else M.both=0}}
  if(G.co==='guest'){sendScore();if(off!==null){const err=off+performance.now()/1000-CO.lag-G.wt;if(Math.abs(err)>.8)G.wt+=err;else dt*=1+clamp(err*2.5,-.6,.8)}}
  G.wt+=dt;return dt}
function coEnemy(e,dt){const a=clamp(G.wt-e.ts,-.15,.2),q=Math.min(1,dt*20);e.x+=(e.sx+e.vx*a-e.x)*q;e.y+=(e.sy+e.vy*a-e.y)*q;if(e.rs!==undefined)e.rot+=(e.rs-e.rot)*q;if(e.ant>0)e.ant-=dt;if(e.type==='tank')e.ang=Math.atan2(near(e).y-e.y,near(e).x-e.x)}

/* ---------- 倒下、救援、結束 ---------- */
function coDown(){const P=G.P;if(!G.M){coOver();return}P.down=true;P.rev=0;P.shell=false;P.abs=0;G.rageT=0;G.lives=0;net('dn');pop(W/2,H*.45,'撐住!等隊友來救','#ffd23f',46)}
function coRevive(){if(G.P.down){G.P.down=false;G.lives=0}}
function coOver(){if(G.state==='over')return;if(HOST)noteFail();G.state='over';G.overT=0;releaseAll();Snd.stop();G.newHi=false}
const stage0=stageClear;
stageClear=function(){if(G.co!=='host'){stage0();return}const s=G.stat,M=G.M;if(M){s.hits+=M.hits;s.graze+=M.graze;s.refl=(s.refl||0)+M.refl}const a=[{...s},G.best,G.bombs,G.score];stage0();net('clr',...a)};
const over0=overScreen;
overScreen=function(){over0();const g=G.co==='guest';$('bRetry').disabled=g;if(g){$('bRetry').textContent='等隊友按「再來」…';$('bRetryS').hidden=true}$('bQuit2').textContent=G.co?'離開房間':'回關卡選單'};
function pauseUI(){const g=G.co==='guest',lost=!!G.co&&!!LINK&&LINK.away;$('pName').textContent=lost?'隊友斷線了':'暫停中';$('pMsg').hidden=!lost;$('pMsg').textContent=lost?(HOST?'可以等他回來,或自己先打。他重新連上會直接加入。':'正在重新連線,請稍等…'):'';
  $('bResume').disabled=g&&lost;$('bResume').textContent=lost&&HOST?'自己繼續打':'繼續';$('bRetryP').hidden=g;$('bQuit').textContent=G.co?'離開房間':'回關卡選單'}
const pause0=pause;pause=function(q){pause0(q);if(G.state==='pause')pauseUI()};
function coResume(){if(G.co==='host'&&LINK&&LINK.away)G.M=null}
/* 朋友斷線又回來,或中途才進來:把目前這關重新交給他 */
function resync(how){if(G.co!=='host'||!G.stage&&G.stage!==0||!/^(play|pause)$/.test(G.state))return;G.M=newM();Q=[];NB=[];Q.push(['s',G.stage,G.D.i,how,G.sq,G.D.sp]);if(G.state==='pause')Q.push(['pz'])}

/* ---------- 隊友的畫面 ---------- */
function drawTag(P){txt(CH(P).name,P.x,P.y+84,20,CH(P).col,'center',6)}
function drawDown(P){const me=P===G.P,k=clamp((P.rev||0)/CO.rev,0,1);c.globalAlpha=.55;spr(SMOKE,P.x,P.y-10,150+10*Math.sin(G.t*6));drawShip(P.x,P.y+Math.sin(G.t*3)*5,.92,.35*Math.sin(G.t*2),.5,P);c.globalAlpha=1;
  c.lineWidth=5;c.strokeStyle='rgba(255,255,255,.45)';c.setLineDash([12,12]);c.beginPath();c.arc(P.x,P.y,CO.near,0,6.284);c.stroke();c.setLineDash([]);c.lineWidth=11;c.strokeStyle='#8dffb0';c.beginPath();c.arc(P.x,P.y,CO.near,-1.5708,-1.5708+6.283*k);c.stroke();
  txt(me?'等隊友靠近':'靠近救他!',P.x,P.y-74,28,'#ffd23f','center',8)}
function coHUD(y){const M=G.M;txt(M?`隊友 ${CH(M).name} ${M.down?'倒下!':'×'+M.lives}`:'隊友離線',236,y+82,20,M&&M.down?'#ff8a9c':M?CH(M).col:'#bbb','left',5)}

/* ---------- 房間 ---------- */
const roomURL=()=>location.origin+location.pathname+'?r='+ROOM;
function setURL(r){try{history.replaceState(null,'',r?'?r='+r:location.pathname)}catch(e){}}
function enterRoom(code,host){if(LINK)LINK.close();ROOM=code;HOST=host;MATE={ch:0,here:false};Q=[];roomMsg='';if(!host)setURL(code);selD=OPT.diff;selS=Math.min(selS,SAVE.open-1);
  const mine=LINK=new Net.Link(code,host,{
    peer(){if(LINK!==mine)return;MATE.here=false;Q=[];Q.push(['hi',OPT.ch,R0(G.myFloor||1000)]);if(host)Q.push(['cfg',selS,selD]);roomMsg='';if(G.co)resync(1);else room()},
    msg(m){if(LINK===mine&&m.$==='e')onEvents(m)},state(o){if(LINK===mine)onState(o)},
    lost(gone){if(LINK!==mine)return;if(!G.co){room();return}if(gone){pause(1);if(G.state==='pause')pauseUI()}else{if(HOST)resync(2);if(G.state==='pause')pauseUI()}},
    bye(){if(LINK!==mine)return;MATE.here=false;if(!G.co){room();return}if(HOST){G.M=null;pop(W/2,H*.45,'隊友離開了,自己加油!','#ffd23f',40);if(G.P.down)coOver();if(G.state==='pause')pauseUI()}else coLeave('房主離開了,遊戲結束。')},
    full(){if(LINK===mine)coLeave('這個房間已經有兩個人了。')},old(){if(LINK===mine){roomMsg='兩支手機的遊戲版本不同,請都重新整理一次。';if(!G.co)room()}},
    fail(){if(LINK===mine)coLeave('這個瀏覽器無法連線,請換 Safari 或 Chrome 再試。')}});
  room()}
function coLeave(msg){const l=LINK;LINK=null;if(l)l.close();G.co='';G.M=null;G.mateFloor=0;G.P.down=false;ROOM='';MATE.here=false;setURL('');Snd.resume();title();if(msg){roomMsg=msg;room()}}
function room(){G.state='menu';const on=!!LINK,here=on&&LINK.alive&&MATE.here;$('rIn').hidden=on;$('rOn').hidden=!on;$('rMsg').textContent=roomMsg;$('rMsg').hidden=!roomMsg;$('rHint').hidden=on;
  charBtns('rChars',()=>{if(LINK)Q.push(['hi',OPT.ch,R0(G.myFloor||1000)]);room()});$('rDesc').textContent=CHARS[OPT.ch].desc;
  if(on){$('rCode').textContent=ROOM;$('rStat').textContent=here?`朋友來了!他選「${CHARS[MATE.ch].name}」`:!LINK.online?'連線中…':HOST?'把連結傳給朋友,等他進來…':'找到房間了嗎?等房主回應…';$('rStat').classList.toggle('ok',here);$('rShare').hidden=!HOST||here;
    $('rCfg').hidden=!HOST;if(HOST){$('rDiff').innerHTML=DIFFS.map((d,i)=>`<button type="button" data-d="${i}" class="${d.id}" aria-pressed="${i===selD}">${d.name}</button>`).join('');$('rStage').innerHTML=STAGES.map((s,i)=>`<button type="button" data-s="${i}" ${i>=Math.max(SAVE.open,SAVE.coOpen||1)?'disabled':''} aria-pressed="${i===selS}">${i+1}</button>`).join('');$('rWhere').textContent=`第 ${selS+1} 關 ${STAGES[selS].name}`}
    else $('rStat').textContent+=here?`,等房主開始(第 ${selS+1} 關,${DIFFS[selD].name})`:'';
    $('bRGo').hidden=!HOST;$('bRGo').disabled=!here}
  show('room')}
setInterval(()=>{if(LINK&&!G.co&&!$('room').hidden)room()},1500);
$('rDiff').onclick=e=>{const b=e.target.closest('button');if(b){selD=+b.dataset.d;Snd.ui();Q.push(['cfg',selS,selD]);room()}};
$('rStage').onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled){selS=+b.dataset.s;Snd.ui();Q.push(['cfg',selS,selD]);room()}};
on('bDuo',()=>{roomMsg='';room()});on('bROpen',()=>enterRoom(Net.code(),true));on('bRBack',()=>{coLeave()});
on('bRJoin',()=>{const k=Net.clean($('rInput').value);if(k)enterRoom(k,false);else{roomMsg='房號是 6 碼英文和數字,請再看一次。';room()}});
on('bRGo',()=>{if(!online())return;G.co='host';introOn=false;newGame(selS,selD)});
/* 結局之後:雙人回房間,可以換角色再打 */
function backRoom(){G.co='';G.M=null;G.mateFloor=0;G.P.down=false;if(LINK)LINK.state=null;size();room()}
on('rShare',async()=>{const d={title:'阿龜空戰隊',text:`一起來打大笨鳥!房號 ${ROOM}`,url:roomURL()};try{if(navigator.share){await navigator.share(d);return}}catch(e){if(e.name==='AbortError')return}try{await navigator.clipboard.writeText(d.url);roomMsg='連結已複製,貼給朋友就好。'}catch(e){roomMsg='請把這個網址傳給朋友:'+d.url}room()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&LINK)LINK.wake()});addEventListener('online',()=>LINK&&LINK.wake());
addEventListener('pagehide',()=>{if(LINK)LINK.close()});
const INVITE=Net.clean(new URLSearchParams(location.search).get('r'));
