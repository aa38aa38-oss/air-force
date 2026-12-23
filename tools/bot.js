/* 測試用:在瀏覽器主控台貼上,自動閃避機器人(react:反應間隔影格數,18 約等於一般人)跑完一關並回報數據 */
function bot(stage,diff,opt={}){opt.crab?(OPT.diff=diff,tryCrab()):newGame(stage,diff);G.lives=99;const R={stage:stage+1,diff:DIFFS[diff].id,maxE:0,maxB:0,hits:[],boss:null,mid:null,bad:0,lv:0};let bossIn=0,midIn=0,tms=0;const dt=1/60,P=G.P;
  const T0=performance.now();for(let i=0;i<60*(opt.max||260)&&G.state==='play';i++){if(opt.until&&opt.until(R))break;
    if(i%(opt.react||3)===0){let best=1e9,bx=0,by=0;const tx=G.boss?G.boss.x:(G.en.filter(e=>e.y>0&&e.y<P.y-60).sort((a,b)=>b.y-a.y)[0]||{x:360}).x;const it=G.items.filter(i=>i.k!=='C'&&i.y>H*.3)[0];
      for(let a=0;a<17;a++){const sp=a?(a<9?1:.45):0,q=a*.7854,dx=Math.cos(q)*sp,dy=Math.sin(q)*sp;let c=0;for(const h of[.08,.18,.32,.5]){const x=clamp(P.x+dx*680*h,34,686),y=clamp(P.y+dy*680*h,200,G.floor);
          for(const b of G.eb){const d=hyp(b.x+b.vx*h-x,b.y+b.vy*h-y);if(d<46)c+=(46-d)*(h<.2?6:2)}for(const e of G.en)if(!e.T.ground){const d=hyp((e.x+e.vx*h-x)/(e.rx+40),(e.y+e.vy*h-y)/(e.ry+50));if(d<1)c+=200*(1-d)}
          for(const b of G.beams){const X=b.x+(b.e?b.e.x:0),Y=b.y+(b.e?b.e.y:0),al=(x-X)*Math.cos(b.a)+(y-Y)*Math.sin(b.a),pr=Math.abs(-(x-X)*Math.sin(b.a)+(y-Y)*Math.cos(b.a));if(al>0&&pr<b.w*.5+26)c+=120}
          if(h===.32)c+=Math.abs(x-(it?it.x:tx))*.05+Math.abs(y-(it?it.y:G.floor-120))*.04}
        if(c<best){best=c;bx=dx;by=dy}}stick.x=bx;stick.y=by;if(!opt.noshell){const near=G.eb.filter(b=>hyp(b.x-P.x,b.y-P.y)<(opt.greedy?240:170)).length;if(!P.shell&&P.dcd<=0&&(best>200||near>=(opt.greedy?3:6)))shellOn();else if(P.shell&&(P.abs>27||P.sht>.35&&near<2||P.sht>1.6))shellOff()}if(G.cam&&!opt.speed&&G.cam.t>.9){stick.x*=.3;stick.y*=.3}}
    if(G.rage>=100)useRage();const h0=G.stat.hits;step(dt);if(opt.draw&&i%4===0)render();if(G.stat.hits>h0){R.hits.push(+G.st.toFixed(0)+(G.boss?'B'+G.boss.p:''));P.hitN=1}
    R.sumB=(R.sumB||0)+G.eb.length;R.n=(R.n||0)+1;R.maxE=Math.max(R.maxE,G.en.length);R.maxB=Math.max(R.maxB,G.eb.length);const m=G.en.find(e=>e.T.mid);if(m&&!midIn)midIn=G.t;if(!m&&midIn&&R.mid===null)R.mid=+(G.t-midIn).toFixed(1);
    if(G.boss&&G.boss.in&&!bossIn){bossIn=G.t;R.lv=P.pow+P.lv+'m'+P.mis}if(!G.boss&&bossIn&&R.boss===null)R.boss=+(G.t-bossIn).toFixed(1);if(!isFinite(P.x+P.y+G.score))R.bad++}
  stick.x=stick.y=0;R.end=G.state;R.st=+G.st.toFixed(0);R.kill=G.stat.kills+'/'+G.stat.seen;R.refl=G.stat.refl||0;R.ticket=G.stat.ticket||0;R.avgB=+(R.sumB/R.n).toFixed(1);R.ms=Math.round(performance.now()-T0);return R}
