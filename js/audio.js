/* 音效與音樂:全部用 Web Audio 即時合成,沒有音檔、沒有版權問題 */
const Snd=(()=>{
  let ac,master,mus,sfx,noise,timer,step=0,next=0,song=null;const last={};
  const on={mus:true,sfx:true};
  function init(){
    if(ac){if(ac.state!=='running')ac.resume();return}
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return;ac=new C();
    const cp=ac.createDynamicsCompressor();master=ac.createGain();master.gain.value=.8;master.connect(cp);cp.connect(ac.destination);
    mus=ac.createGain();sfx=ac.createGain();mus.connect(master);sfx.connect(master);apply();
    noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    timer=setInterval(sched,60);ac.resume();
  }
  function apply(){if(ac){mus.gain.value=on.mus?.34:0;sfx.gain.value=on.sfx?.55:0}}
  function tone(f,f2,len,vol,type='square',t=ac.currentTime,out=sfx){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2!==f)o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+len);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g);g.connect(out);o.start(t);o.stop(t+len+.02)}
  function nz(len,vol,f,f2,t=ac.currentTime,out=sfx,type='lowpass'){const s=ac.createBufferSource(),g=ac.createGain(),b=ac.createBiquadFilter();s.buffer=noise;b.type=type;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(Math.max(30,f2),t+len);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);s.connect(b);b.connect(g);g.connect(out);s.start(t,Math.random()*.5);s.stop(t+len+.02)}
  // 同一種音效設最短間隔,彈幕多時才不會爆音
  const gate=(k,ms,f)=>(...a)=>{if(!ac||!on.sfx||ac.state!=='running')return;const n=performance.now();if(n-(last[k]||0)<ms)return;last[k]=n;f(...a)};
  /* 每首:bpm、根音走向、旋律(半音,null=休止) */
  const m=(r)=>440*Math.pow(2,(r-69)/12);
  const SONGS={
    title:{bpm:112,roots:[45,45,41,43],lead:[12,null,15,null,19,null,15,null,17,null,15,null,12,null,10,null],drive:.6},
    s0:{bpm:146,roots:[45,41,48,43],lead:[12,12,19,null,15,17,19,null,24,22,19,null,17,15,12,null]},
    s1:{bpm:150,roots:[40,40,43,38],lead:[12,null,12,15,null,17,null,15,19,null,17,15,null,12,10,null]},
    s2:{bpm:156,roots:[42,38,45,40],lead:[24,19,15,19,22,19,14,19,20,15,12,15,19,15,12,10]},
    s3:{bpm:160,roots:[43,46,39,41],lead:[12,null,24,null,12,15,null,17,null,19,null,22,19,17,15,null]},
    s4:{bpm:166,roots:[38,38,39,36],lead:[12,13,12,null,19,null,18,null,12,13,15,null,18,15,13,null]},
    boss:{bpm:176,roots:[40,40,41,39],lead:[12,12,null,12,18,null,17,null,12,12,null,12,19,18,15,13],hard:1},
    final:{bpm:186,roots:[36,39,37,42],lead:[24,19,18,19,24,19,18,15,24,19,18,19,27,25,24,18],hard:1},
  };
  function sched(){if(!song||!on.mus||ac.state!=='running'){next=0;return}const S=song,sl=60/S.bpm/4;if(!next||next<ac.currentTime-.2)next=ac.currentTime+.05;
    while(next<ac.currentTime+.18){const i=step%16,bar=Math.floor(step/16)%4,sec=Math.floor(step/64)%3,r=S.roots[bar],t=next;
      if(i%4===0||(S.hard&&i%4===3)){tone(150,45,.13,.8,'sine',t,mus)}
      if(i===4||i===12){nz(.13,.45,3500,900,t,mus)}
      nz(.03,i%4===2?.22:.1,9000,8000,t,mus,'highpass');
      if(i%2===0||S.hard)tone(m(r-12+(i%8===6?12:0)),m(r-12+(i%8===6?12:0)),sl*1.5,.3,'sawtooth',t,mus);
      const l=S.lead[(i+(sec===2?4:0))%16];if(l!=null&&sec!==0)tone(m(r+l+12),m(r+l+12),sl*1.7,.11,'square',t,mus);
      if(sec!==1&&i%2===1)tone(m(r+[0,7,12,15][(i>>1)%4]+12),m(r+[0,7,12,15][(i>>1)%4]+12),sl,.07,'triangle',t,mus);
      step++;next+=sl}}
  return{init,on,apply,
    play(k){if(song!==SONGS[k]){song=SONGS[k];step=0;next=0}},stop(){song=null},
    suspend(){ac&&ac.suspend()},resume(){ac&&ac.resume()},
    shoot:gate('s',95,()=>tone(900,300,.05,.05,'square')),
    hit:gate('h',60,()=>{const v=.9+Math.random()*.2;nz(.04,.1,5000*v,2000*v)}),
    ting:gate('tg',90,()=>tone(2100,1700,.05,.07,'triangle')),
    // 連擊越高音越高,五聲音階所以怎麼疊都好聽
    chain:gate('cn',70,n=>{if(n<2)return;const i=Math.min(n-2,19),f=m(62+[0,2,4,7,9][i%5]+12*Math.floor(i/5)*.999);tone(f,f*1.01,.11,.13,'triangle')}),
    boom:gate('b',55,(b=0)=>{nz(b?.7:.28,b?.9:.4,b?1400:2200,60);tone((b?120:180)*(.92+Math.random()*.16),35,b?.6:.22,b?.7:.3,'sine')}),
    big:gate('B',300,()=>{for(let i=0;i<6;i++)nz(.6,.8,1800,50,ac.currentTime+i*.17);tone(200,25,1.6,.8,'sawtooth')}),
    pick:gate('p',50,()=>{tone(660,660,.06,.2);tone(990,990,.1,.2,'square',ac.currentTime+.06)}),
    coin:gate('c',45,()=>tone(1300,1750,.07,.1)),
    graze:gate('g',50,()=>tone(2400,2800,.03,.06,'sine')),
    power:gate('w',100,()=>[0,4,7,12].forEach((n,i)=>tone(m(69+n),m(69+n),.1,.2,'square',ac.currentTime+i*.055))),
    shell:gate('d',80,()=>{tone(500,140,.12,.35,'triangle');nz(.08,.3,900,300)}),
    absorb:gate('ab',45,()=>tone(700+Math.min(45,G.P.abs)*28,900+Math.min(45,G.P.abs)*28,.05,.12,'triangle')),
    reflect:gate('rf',100,()=>{tone(180,1500,.22,.35,'sawtooth');nz(.35,.7,900,8000);tone(90,40,.4,.6,'sine')}),
    shutter:gate('sh',200,()=>{nz(.05,.8,7000,3000);nz(.09,.6,5000,1500,ac.currentTime+.09)}),
    bomb:gate('o',300,()=>{nz(1.1,1,5000,50);tone(80,700,.35,.4,'sawtooth');tone(300,28,1.1,.7,'sine',ac.currentTime+.2)}),
    rage:gate('r',300,()=>{tone(110,880,.5,.35,'sawtooth');nz(.5,.4,400,7000)}),
    hurt:gate('u',200,()=>{tone(500,50,.5,.5,'sawtooth');nz(.5,.7,2500,80)}),
    warn:gate('a',300,()=>{for(let i=0;i<3;i++){tone(620,620,.22,.25,'sawtooth',ac.currentTime+i*.7);tone(440,440,.25,.25,'sawtooth',ac.currentTime+i*.7+.3)}}),
    charge:gate('q',200,()=>tone(200,1500,.7,.12,'sawtooth')),
    zap:gate('z',120,()=>{tone(1200,120,.4,.22,'sawtooth');nz(.35,.3,6000,500)}),
    ui:gate('i',40,()=>tone(700,1000,.06,.16)),
  };
})();
