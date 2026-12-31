/* 試玩:縮殼反彈 + 測速規則。數值都集中在 SHELL 和 CAM,調手感改這裡。 */
const SHELL={r:76,pull:230,cap:45,max:2.6,slow:.34,cd:1.1,cdEmpty:1.3,perfect:.2,dmg:14};  // 半徑、吸力範圍、容量、最長秒數、移動倍率、冷卻、空放冷卻、神反彈秒數、每顆傷害
const CAM={warn:1.5,win:.35,limit:50,stun:2.4,kmh:5};                          // 預告秒數、判定秒數、速限、過熱秒數、速度換算

function shellOn(){const P=G.P;if(G.state!=='play'||P.shell||P.down||P.dcd>0||G.clearT>0||G.st<.8)return;P.shell=true;P.sht=0;P.abs=0;P.pf=0;Snd.shell();buzz(15)}
function shellOff(){const P=G.P;if(!P.shell)return;P.shell=false;const n=Math.floor(P.abs),pf=P.pf;P.abs=0;P.dcd=n?SHELL.cd:SHELL.cdEmpty;P.dcm=P.dcd;if(!n)return;
  P.inv=Math.max(P.inv,.5);G.stat.refl=(G.stat.refl||0)+n;if(G.co)net('rf',n,pf);reflect(P,n,pf);
  if(n>=22&&!G.tut)say('reflect');tutReflect(n);if(!SAVE.shell){SAVE.shell=1;put();$('bShell').classList.remove('teach')}}
function reflect(P,n,pf){
  const tg=G.en.filter(e=>!e.dead&&e.y>-10&&e.y<P.y+80&&e.x>-20&&e.x<W+20),big=tg.filter(e=>e.T.boss||e.T.mid),dm=SHELL.dmg*CH(P).refl*(rg(P)>0?1.5:1);
  for(let i=0;i<n;i++){const a=-Math.PI/2+((i+.5)/n-.5)*2.5,hot=i<pf,t=big.length&&i%4?big[i%big.length]:tg[i%tg.length];
    G.shots.push({x:P.x+Math.cos(a)*50,y:P.y+Math.sin(a)*50,vx:Math.cos(a)*620,vy:Math.sin(a)*620,d:dm*(hot?2:1),r:15,m:1,rf:hot?2:1,tg:t,life:2.2})}
  P.kick=26;hitstop(n>=10?.08:.04,1);G.shake=Math.max(G.shake,6+n*.5);G.fx.push({k:'w',x:P.x,y:P.y,r:170+n*4,t:0,life:.4});Snd.reflect();buzz(n>20?[30,20,70]:35);
  pop(P.x,P.y-100,pf>=3?`神反彈 ×${n}`:`反彈 ×${n}`,pf>=3?'#ffd23f':'#7fe9ff',pf>=3?52:42);}
function shellAdd(n,x,y){const P=G.P;P.abs+=n;if(P.sht<SHELL.perfect)P.pf+=n;G.score+=Math.round(30*n*G.D.mul);if(Math.random()<.6)spark(x,y,'#7fe9ff');Snd.absorb();
  if(P.abs>=CH(P).cap){P.shell=false;P.abs=0;P.dcd=P.dcm=2.5;pop(P.x,P.y-100,'爆殼!','#ff5a6e',60);P.inv=0;playerHit();return true}}
function shellStep(dt){const P=G.P;if(!P.shell)return;P.sht+=dt;if(G.clearT>0||P.sht>=SHELL.max){shellOff();return}
  for(const e of G.en){if(e.dead||e.T.ground)continue;if(e.req)continue;if(hyp((e.x-P.x)/(e.rx*.8+50),(e.y-P.y)/(e.ry*.8+50))>1)continue;if(!e.T.boss&&!e.T.mid){die(e,true);if(e.type==='emis'&&shellAdd(2,e.x,e.y))return}}
  for(const b of G.beams){if(b.t<b.warn)continue;const dx=P.x-b.x-(b.e?b.e.x:0),dy=P.y-b.y-(b.e?b.e.y:0);if(dx*Math.cos(b.a)+dy*Math.sin(b.a)>0&&Math.abs(-dx*Math.sin(b.a)+dy*Math.cos(b.a))<b.w*.4+30&&shellAdd(24*dt,P.x+rnd(-40,40),P.y-60))return}}
function drawShell(P){const k=Math.min(1,P.sht*9),f=P.abs/CH(P).cap,hot=f>.72,i=IMG[CH(P).ship],R=SHELL.r;c.save();c.translate(P.x+(hot?rnd(-3,3):0),P.y);
  c.globalCompositeOperation='lighter';c.globalAlpha=.5+f*.4;spr(hot?GLOW:CY,0,0,R*(2.5+f));c.globalCompositeOperation='source-over';c.globalAlpha=1;
  c.lineWidth=3;for(let q=0;q<3;q++){const z=1-(G.t*1.6+q/3)%1;c.globalAlpha=(1-z)*.55;c.strokeStyle='#7fe9ff';c.beginPath();c.arc(0,0,R+(SHELL.pull-R)*z,0,6.284);c.stroke()}c.globalAlpha=1;
  const s=(1.05+.03*Math.sin(G.t*30))*(.7+.3*k);c.save();c.scale(s,s);c.beginPath();c.ellipse(0,0,47,60,0,0,7);c.fillStyle='#5a1e00';c.fill();c.beginPath();c.ellipse(0,0,43,56,0,0,7);c.clip();if(i.width)c.drawImage(i,-130,CH(P).ship==='player'?-153:-i.height*.5);c.restore();
  c.strokeStyle=hot?'#ff5a4a':'#7fe9ff';c.lineWidth=4;c.globalAlpha=.85;c.beginPath();for(let a=0;a<6;a++)c.lineTo(Math.cos(a*1.0472+G.t*1.5)*R,Math.sin(a*1.0472+G.t*1.5)*R);c.closePath();c.stroke();c.globalAlpha=1;
  c.lineWidth=11;c.strokeStyle='rgba(0,0,0,.55)';c.beginPath();c.arc(0,0,R+15,0,6.284);c.stroke();c.lineWidth=7;c.strokeStyle=hot?'#ff3d4d':P.pf>=3?'#ffd23f':'#7fe9ff';c.beginPath();c.arc(0,0,R+15,-1.5708,-1.5708+6.283*Math.min(1,f));c.stroke();
  c.restore();txt(hot?'快放!':Math.floor(P.abs)+'',P.x,P.y+13,hot?34:40,'#fff','center',9,hot?'#b00018':'#0b2f5c')}

/* ---------- 測速照相 ---------- */
const kmh=()=>Math.round((G.P.sv||0)/CAM.kmh);
function camStep(dt){const P=G.P;P.sv=(P.sv||0)+(hyp(P.vx,P.vy)-(P.sv||0))*Math.min(1,dt*14);const m=G.cam;if(!m)return;if(m.e.dead||m.e.brk>0||G.clearT>0){G.cam=null;return}
  m.t+=dt;if(m.t<CAM.warn)return;m.top=Math.max(m.top,P.down?0:kmh());const lag=G.co?coLag():0;if(G.co==='guest')return;if(G.M&&!G.M.down&&m.t>CAM.warn+lag)m.top=Math.max(m.top,Math.round(G.M.sv/CAM.kmh));if(m.t<CAM.warn+CAM.win+lag)return;if(G.co)net('cr',m.top);
  G.cam=null;G.flash=.8;Snd.shutter();const e=m.e;
  if(m.top>CAM.limit){G.stat.ticket=(G.stat.ticket||0)+1;G.score=Math.max(0,G.score-3000);pop(W/2,H*.36,`超速 ${m.top}!罰單 -3000`,'#ff5a6e',50);say('ticket');buzz([60,40,60]);for(let i=0;i<4;i++)mk('emis',e.x+(i-1.5)*90,e.y+60,{vx:(i-1.5)*160,vy:-80});aim(e,320,cnt(7),.17,2)}
  else{e.stun=CAM.stun;clearBullets(true);G.beams=[];pop(W/2,H*.36,`時速 ${m.top},合法!`,'#8dffb0',50);pop(e.x,e.y+120,'鏡頭過熱,傷害 ×2','#ffd23f',34);say('legal');Snd.power()}}
function drawCam(){const m=G.cam,b=G.boss;if(b&&b.stun>0){for(let i=0;i<3;i++){const a=G.t*5+i*2.094;txt('?',b.x+Math.cos(a)*120,b.y-70+Math.sin(a)*26,54,'#ffd23f','center',9)}}
  if(!m)return;const P=G.P,v=kmh(),bad=v>CAM.limit,now=m.t>=CAM.warn,left=CAM.warn-m.t,col=bad?'#ff4a5f':'#8dffb0',k=Math.min(1,m.t*4),s=150-60*clamp(m.t/CAM.warn,0,1);
  c.strokeStyle=col;c.lineWidth=now?12:7;for(const[a,d]of[[-1,-1],[1,-1],[1,1],[-1,1]]){c.beginPath();c.moveTo(P.x+a*s,P.y+d*(s-34));c.lineTo(P.x+a*s,P.y+d*s);c.lineTo(P.x+a*(s-34),P.y+d*s);c.stroke()}
  c.globalAlpha=k;const Y=H*.36;rr(W/2-210,Y-62,420,112,16,'rgba(10,6,24,.82)');c.lineWidth=4;c.strokeStyle='#ff4a5f';c.stroke();txt(now?'拍照!':`測速中 ${Math.max(0,left).toFixed(1)}`,W/2,Y-18,38,'#fff','center',7);txt(`速限 ${CAM.limit}  慢下來!`,W/2,Y+26,30,'#ffd23f','center',6);c.globalAlpha=1;
  const X=clamp(P.x,90,W-90);txt(v+' km/h',X,P.y+s+36,36,col,'center',9)}

/* ---------- 按住縮殼、放開反彈(手指滑出按鈕也不會斷) ---------- */
{const b=$('bShell');let id=null;const up=e=>{if(e.pointerId!==id)return;id=null;b.classList.remove('on');shellOff()};
  b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(id!==null)return;id=e.pointerId;try{b.setPointerCapture(id)}catch(_){}b.classList.add('on');shellOn()});
  for(const v of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(v,up);
  addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(!e.repeat&&(k==='x'||k==='j'))shellOn()});addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(k==='x'||k==='j')shellOff()})}
function tryCrab(){newGame(2,OPT.diff);G.trial=true;G.P.y=G.floor-120;G.script=G.script.filter(s=>s[0]>=BOSS_T-4);G.st=BOSS_T-5}
$('bCrab').addEventListener('click',()=>{Snd.init();Snd.ui();tryCrab()});
