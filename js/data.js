/* 遊戲資料:難度、關卡、敵人、BOSS 招式、台詞。調平衡主要改這個檔。 */
const DIFFS=[
  {id:'easy',name:'輕鬆',desc:'5 條命,子彈慢,適合暖身',lives:5,sp:.74,fr:.62,hp:.8,wave:1,cn:.75,mul:1},
  {id:'normal',name:'普通',desc:'3 條命,標準火力',lives:3,sp:.95,fr:1,hp:1.15,wave:1.4,cn:1,mul:1.5},
  {id:'hard',name:'困難',desc:'敵人更多更硬,子彈更快',lives:3,sp:1.15,fr:1.35,hp:1.35,wave:1.6,cn:1.25,mul:2.5},
  {id:'hell',name:'地獄',desc:'2 條命,敵人死掉還會回敬你',lives:2,sp:1.32,fr:1.7,hp:1.5,wave:1.75,cn:1.5,mul:4,revenge:true},
];

/* 逐關爬升:乘在難度上。sp 彈速 fr 射擊頻率 hp 血量 wave 敵量 cn 彈幕密度。第一關當教學關,第五關才是全力 */
const RAMP=[
  {sp:.68,fr:.5,hp:.65,wave:.58,cn:.6},
  {sp:.77,fr:.64,hp:.76,wave:.7,cn:.72},
  {sp:.83,fr:.73,hp:.83,wave:.8,cn:.8},
  {sp:.88,fr:.81,hp:.87,wave:.88,cn:.86},
  {sp:.93,fr:.89,hp:.91,wave:.95,cn:.92},
];
const stageDiff=(di,n)=>{const d={...DIFFS[di],i:di};for(const k in RAMP[n])d[k]*=RAMP[n][k];return d};

/* waves:[開始可出現的秒數, 波次名稱] */
const STAGES=[
  {name:'稻田上空',sub:'大笨鳥的早餐時間',speed:130,dim:.12,fx:'cloud',boss:'boss1',mid:['carrier'],
   waves:[[0,'birdV'],[0,'birdS'],[0,'birdV'],[8,'balloon'],[14,'tanks'],[20,'birdS'],[24,'hawks'],[44,'drones'],[52,'birdX']]},
  {name:'城市黃昏',sub:'垃圾車不落地',speed:170,dim:.05,fx:'cloud',boss:'boss2',mid:['spider'],
   waves:[[0,'drones'],[0,'tanks'],[0,'hawks'],[8,'birdX'],[14,'mines'],[20,'gunship'],[20,'balloon'],[34,'droneLine']]},
  {name:'東海岸',sub:'前有測速照相',speed:190,dim:0,fx:'cloud',boss:'boss3',mid:['sub'],
   waves:[[0,'mantas'],[0,'birdX'],[0,'hawks'],[8,'mines'],[14,'gunship'],[20,'balloon'],[26,'droneLine'],[34,'mantaX']]},
  {name:'不夜夜市',sub:'珍奶半糖去冰',speed:170,dim:0,fx:'spark',boss:'boss4',mid:['bomber'],
   waves:[[0,'droneLine'],[0,'mantas'],[0,'hawks'],[6,'mines'],[10,'gunship'],[16,'tanks'],[20,'balloon'],[28,'mantaX'],[34,'gunship2']]},
  {name:'火山要塞',sub:'87 對 88',speed:210,dim:0,fx:'ember',boss:'boss5',mid:['sub','bomber'],
   waves:[[0,'hawks'],[0,'mantaX'],[0,'tanks'],[4,'gunship'],[8,'mines'],[12,'droneLine'],[18,'gunship2'],[20,'balloon'],[26,'birdX']]},
];
/* 角色:移動速度全部一樣,差在火力形狀、縮殼容量和大招。
   lives/bombs/mis 開局加成  cap 縮殼最多接幾顆  refl 反彈傷害  rage 狂暴集氣倍率  rageT 狂暴秒數  gun 主砲形狀(game.js 的 GUNS) */
const CHARS=[
  {id:'gui',name:'阿龜',kind:'均衡',desc:'什麼都會一點,最好上手',ship:'player',pil:'pilot',col:'#ff8a1e',bomb:'嘴砲波',lives:0,mis:0,cap:45,refl:1,rage:1,rageT:7,gun:'fan',
   over:'「這不是我的問題,是鳥太多。」',say:{}},
  {id:'bear',name:'黑肚',kind:'重砲',desc:'多 1 條命,砲彈又大又痛,縮殼能接 60 顆',ship:'ship2',pil:'pilot2',col:'#e8b84a',bomb:'蜂蜜轟炸',lives:1,mis:0,cap:60,refl:1,rage:.85,rageT:7,gun:'heavy',
   over:'「先讓我睡一下……冬眠完再打。」',say:{
    start:['smug','黑肚報到。早餐還沒吃,快點打完。','胸前這個 V,是勝利的 V。'],next:['smug','下一站有便當嗎?','打完了?那我可以睡了嗎?'],
    power:['smug','吃飽了,火力就上來了。'],bomb:['shout','蜂蜜轟炸!黏死你們!','吼——!'],rage:['shout','誰吵我睡覺!!!','起床氣模式!'],
    reflect:['shout','這些我不吃,還你們!','退菜!'],hit:['hurt','好痛……我的便當灑了。','肉厚,還撐得住。'],last:['alarm','剩最後一條命,不能再睡了。'],
    boss:['shout','解決。有人要一起吃宵夜嗎?'],kill:['smug','嗯,又一隻。','慢慢來,一掌一個。'],legal:['smug','我本來就走很慢。']}},
  {id:'bird',name:'小鵲',kind:'狙擊',desc:'火力集中正前方,打 BOSS 最快,開局自帶飛彈',ship:'ship3',pil:'pilot3',col:'#4f8dff',bomb:'尖叫音爆',lives:0,mis:1,cap:36,refl:1.15,rage:1,rageT:7,gun:'focus',
   over:'「剛剛那個不算,重來!」',say:{
    start:['smug','小鵲起飛!這片天空是我家的。','看好了,什麼叫做準。'],next:['smug','下一個,快點快點!','太慢了啦,跟上!'],
    power:['smug','更準了,你們完蛋了。'],bomb:['shout','嘎啊啊啊啊——!','耳朵借我一下!'],rage:['shout','全家都來了,一起上!','護巢模式!'],
    reflect:['shout','掉了東西喔,還你!','瞄準,發射!'],hit:['hurt','我的尾羽!你賠得起嗎!','嘎!偷襲!'],last:['alarm','最後一條命……我認真了。'],
    boss:['shout','一槍一個,收工!'],kill:['smug','命中。','下一個。','正中紅心。'],legal:['smug','守速限也是一種準。']}},
  {id:'cat',name:'虎妞',kind:'狂暴',desc:'攻擊範圍最寬,狂暴集氣快一半、持續更久',ship:'ship4',pil:'pilot4',col:'#ff9ac2',bomb:'哈氣衝擊',lives:0,mis:0,cap:40,refl:1,rage:1.5,rageT:9,gun:'wide',
   over:'「哼,我只是讓你們一次。」',say:{
    start:['smug','虎妞出門了。我是石虎,不是貓。','過馬路要慢,打架要快。'],next:['smug','走吧,別停在路中間。','還沒玩夠呢。'],
    power:['smug','爪子磨好了。'],bomb:['shout','哈——!!!','不要摸我!!'],rage:['shout','炸毛了!全部讓開!','抓狂給你看!'],
    reflect:['shout','不喜歡,推下桌!','還給你,喵……不是,吼!'],hit:['hurt','喵!……我沒有叫。','毛都亂了!'],last:['alarm','九條命……怎麼只剩一條?'],
    boss:['shout','抓到了。無聊,換下一個。'],kill:['smug','抓到一隻。','太好抓了。','再來。'],legal:['smug','路殺最討厭了,開慢點。']}},
];
const MID_T=34,BOSS_T=74;           // 中 BOSS、BOSS 登場秒數

/* w:繪製寬度  rx,ry:受擊橢圓  body:碰撞比例 */
const ET={
  bird:{hp:3,w:92,rx:34,ry:28,sc:100},
  hawk:{hp:4,w:88,rx:32,ry:32,sc:150},
  drone:{hp:9,w:92,rx:36,ry:32,sc:200},
  tank:{hp:13,w:78,rx:36,ry:44,sc:300,ground:1},
  balloon:{hp:26,w:124,rx:48,ry:52,sc:500},
  mine:{hp:7,w:80,rx:32,ry:32,sc:180},
  gunship:{hp:46,w:150,rx:58,ry:50,sc:900},
  manta:{hp:7,w:104,rx:40,ry:32,sc:220},
  emis:{hp:2,w:26,rx:16,ry:20,sc:50},
  carrier:{hp:420,w:380,rx:150,ry:90,sc:5000,mid:1},
  spider:{hp:520,w:360,rx:120,ry:110,sc:6000,mid:1,ground:1},
  sub:{hp:560,w:190,rx:66,ry:180,sc:7000,mid:1},
  bomber:{hp:640,w:380,rx:150,ry:100,sc:8000,mid:1},
  boss1:{hp:2500,w:520,rx:150,ry:130,sc:30000,boss:1},
  boss2:{hp:3200,w:430,rx:150,ry:180,sc:45000,boss:1},
  boss3:{hp:3200,w:500,rx:180,ry:130,sc:60000,boss:1},
  boss4:{hp:4100,w:500,rx:170,ry:180,sc:80000,boss:1},
  boss5:{hp:5000,w:540,rx:170,ry:200,sc:150000,boss:1},
};

/* 彈幕零件。每個零件是 (e,dt)=>{},同一招可以疊好幾個一起跑。
   k 子彈外觀:0 粉圓 1 音符 2 黃圓 3 藍針 4 珍珠 5 火球 */
let _id=0;
// 前面關卡與輕鬆難度的預警時間較長
const ease=(t,k)=>t*(1+Math.max(0,1-G.D.fr)*k*1.6);
const every=(e,id,iv,dt)=>{const T=e.tm;if(T[id]===undefined)T[id]=0;T[id]-=dt*G.D.fr;if(T[id]<=0){T[id]+=iv;return true}return false};
const E_={
  fan:(iv,n,sp,v,k=0,ox=0,oy=0)=>{const id=_id++;return(e,dt)=>{if(every(e,id,iv,dt))aim(e,v,Math.max(1,Math.round(n*Math.min(1,G.D.cn))),sp,k,ox,oy)}},
  ring:(iv,n,v,k=0,ox=0,oy=0,w=0)=>{const id=_id++;return(e,dt)=>{if(every(e,id,iv,dt)){e.rc=(e.rc||0)+1;ring(e,cnt(n),v,e.rc*.17,k,ox,oy,w)}}},
  spiral:(iv,arms,v,rot,k=0,ox=0,oy=0,w=0)=>{const id=_id++;return(e,dt)=>{if(every(e,id,iv,dt))ring(e,arms,v,e.t*rot,k,ox,oy,w)}},
  wall:(iv,v,k=2)=>{const id=_id++;return(e,dt)=>{if(every(e,id,iv,dt)){const gap=Math.floor(rnd(1,11));for(let i=0;i<13;i++)if(Math.abs(i-gap)>1)shot(i*60,-10,0,v,k)}}},
  rain:(iv,v,k=0)=>{const id=_id++;return(e,dt)=>{if(every(e,id,iv,dt))shot(rnd(20,700),-10,rnd(-40,40),v*rnd(.8,1.2),k)}},
  split:(iv,v,n,k=4,ox=0,oy=0)=>{const id=_id++;return(e,dt)=>{if(every(e,id,iv,dt)){const a=Math.atan2(near(e).y-e.y-oy,near(e).x-e.x-ox)+rnd(-.35,.35);const b=shot(e.x+ox,e.y+oy,Math.cos(a)*v,Math.sin(a)*v,k,18);b.split=rnd(.8,1.3);b.n=cnt(n)}}},
  beam:(iv,ox=0,oy=0,w=46,follow=false)=>{const id=_id++;return(e,dt)=>{if(every(e,id,iv,dt)){const a=Math.atan2(near(e).y-e.y-oy,near(e).x-e.x-ox);beam(e,ox,oy,a,w,.9,.7,0)}}},
  spin:(n,rot,w=34)=>{const id=_id++;return(e,dt)=>{if(every(e,id,99,dt)){const k=Math.max(2,Math.round(n*Math.min(1,G.D.cn)));for(let i=0;i<k;i++)beam(e,0,0,Math.PI/2+Math.PI/k+i/k*6.283,w,1.3,4.6,rot)}}},
  cols:(iv,n,w=60)=>{const id=_id++;return(e,dt)=>{if(every(e,id,iv,dt)){const s=Math.floor(rnd(0,6));for(let i=0;i<n;i++)beam(null,60+((s+i*2)%6)*120,-10,Math.PI/2,w,1,.6,0)}}},
  call:(iv,p)=>{const id=_id++;return(e,dt)=>{if(every(e,id,iv,dt)&&G.en.length<22)spawnWave(p)}},
  mis:(iv,ox,oy)=>{const id=_id++;return(e,dt)=>{if(every(e,id,iv,dt))for(const d of[-1,1])mk('emis',e.x+d*ox,e.y+oy,{vx:d*200,vy:60})}},
  cam:()=>{const id=_id++;return(e,dt)=>{if(every(e,id,99,dt)&&!G.cam){G.cam={e,t:0,top:0};Snd.warn()}}}, // 測速,規則在 shell.js
  charge:()=>(e,dt)=>{const c=e.at,w=ease(.8,.9);if(c<w){e.shk=5;if(c<w*.6||!e.cx)e.cx=near(e).x;e.dive=c/w}else if(c<w+.7){e.x+=(e.cx-e.x)*dt*5;e.y+=1150*dt*(e.y<G.floor-150?1:0);if(!e.slam&&e.y>=G.floor-150){e.slam=1;G.shake=22;ring(e,cnt(22),230,0,5);Snd.boom(1)}}else{e.slam=e.dive=0;e.y+=(e.hy-e.y)*dt*2.4}e.lock=c<w+2.2},
};
/* BOSS:階段 → 招式輪替。m=移動幅度/速度 */
const BOSSES={
  boss1:{name:'鋼羽大笨鳥王',line:'主人,那隻鳥有戴皇冠欸。拔下來!',hy:250,phases:[
    {m:[170,.6],a:[['羽毛扇',5,E_.fan(.75,5,.17,300,0,0,60)],['迴旋羽',5,E_.spiral(.11,3,230,1.7,3)]]},
    {m:[190,.9],a:[['俯衝',4,E_.charge()],['羽毛風暴',6,E_.ring(.6,16,210,0,0,0,.5),E_.fan(1.3,3,.12,390,2,0,60)],['呼叫小弟',4,E_.call(1.6,'birdV'),E_.fan(.8,3,.25,280)]]},
    {m:[210,1.2],a:[['皇冠暴走',7,E_.spiral(.09,4,250,2.6,0),E_.fan(.9,5,.1,400,2,0,60)],['俯衝',3.6,E_.charge()],['羽刃交錯',6,E_.spiral(.13,4,210,1.6,3,-150,-40,.4),E_.spiral(.13,4,210,-1.6,3,150,-40,-.4)]]}]},
  boss2:{name:'垃圾車要塞',line:'少女的祈禱響起了,快跑!',hy:260,phases:[
    {m:[130,.5],a:[['音符旋轉',6,E_.spiral(.12,4,220,1.9,1)],['喇叭齊射',5,E_.fan(.5,1,0,360,2,-170,-10),E_.fan(.5,1,0,360,2,170,-10),E_.ring(1.3,14,180,1)]]},
    {m:[150,.7],a:[['垃圾分類',6,E_.wall(1.05,250,2),E_.fan(1.4,3,.2,320,1)],['飛彈回收',5,E_.mis(1.1,160,0),E_.ring(.8,16,200,1)],['壓縮衝撞',4,E_.charge()]]},
    {m:[160,.9],a:[['最大音量',7,E_.spiral(.1,4,260,2.8,1),E_.spiral(.16,4,190,-1.9,0)],['雷射掃街',6,E_.spin(3,.34),E_.ring(1.1,12,170,1)],['大型垃圾',6,E_.split(.8,260,10,5),E_.wall(1.5,230,2)]]}]},
  boss3:{name:'測速照相蟹',line:'超速?我本來就會飛,罰單寄去天上。',hy:240,phases:[
    {m:[190,.7],a:[['測速開始',4.6,E_.cam(),E_.fan(.8,5,.3,220,3)],['拍照存證',5,E_.beam(1.15,0,60),E_.fan(.9,3,.3,280,3)],['雙鉗機槍',5,E_.fan(.17,1,0,400,2,-150,130),E_.fan(.17,1,0,400,2,150,130)]]},
    {m:[200,.9],a:[['測速開始',4.6,E_.cam(),E_.ring(.7,14,190,3)],['區間測速',6,E_.cols(1.5,3),E_.fan(1,3,.2,300,3)],['警示燈',6,E_.spiral(.12,3,230,2.2,0,-150,-50),E_.spiral(.12,3,230,-2.2,3,150,-50)],['橫衝直撞',4,E_.charge()]]},
    {m:[220,1.2],a:[['測速開始',4.6,E_.cam(),E_.spiral(.15,5,200,1.5,3)],['連拍模式',6,E_.beam(.62,0,60,38),E_.ring(.7,16,220,3)],['全線封鎖',7,E_.cols(1.4,3,54),E_.spiral(.14,4,240,2.4,2)],['罰單雨',6,E_.rain(.05,300,2),E_.fan(.8,5,.14,360,0)]]}]},
  boss4:{name:'珍奶大魔神',line:'全糖的耶。阿龜今天要喝到飽!',hy:270,phases:[
    {m:[140,.6],a:[['噴射珍珠',6,E_.split(.7,280,9,4,0,150),E_.fan(1.1,3,.25,300,0)],['吸管砲陣',5,E_.spiral(.13,6,220,1.1,4)]]},
    {m:[160,.8],a:[['霓虹光束',6,E_.spin(4,.3,30),E_.fan(.8,3,.2,300,0)],['攪拌',6,E_.spiral(.09,3,250,3.1,4,0,0,.5),E_.ring(1,14,180,0)],['外送飛彈',5,E_.mis(.9,190,-60),E_.fan(.6,5,.2,300,0)]]},
    {m:[180,1],a:[['珍珠暴雨',6,E_.rain(.045,310,4),E_.split(1.1,240,12,4,0,150)],['半糖衝撞',3.8,E_.charge()],['大杯狂潮',8,E_.spiral(.1,5,240,2.2,4,0,0,.35),E_.spiral(.1,5,240,-2.2,0,0,0,-.35)],['霓虹風車',6,E_.spin(5,-.34,28),E_.fan(1,3,.2,320,0)]]}]},
  boss5:{name:'黑龜 88 號',line:'山寨的還敢掛 88 號?今天就讓你下架!',hy:280,phases:[
    {m:[150,.6],a:[['龜殼齊射',5,E_.ring(.5,18,220,5),E_.fan(1,3,.15,380,2,0,190)],['龍息',5,E_.fan(.09,2,.5,360,5,0,190)]]},
    {m:[170,.8],a:[['熔岩光刃',6,E_.spin(4,.36,36),E_.ring(1.1,14,190,5)],['黑色空襲',5,E_.call(1.5,'hawks'),E_.beam(1.2,0,190,42)],['飛龜撞擊',4,E_.charge()]]},
    {m:[190,1],a:[['火山爆發',7,E_.split(.6,300,11,5),E_.rain(.09,280,5)],['交叉火網',7,E_.spiral(.09,4,250,2.4,5,-120,0),E_.spiral(.09,4,250,-2.4,0,120,0)],['追擊飛彈',5,E_.mis(.7,170,40),E_.cols(1.5,2)]]},
    {m:[210,1.3],a:[['88 號終焉',9,E_.spiral(.08,5,260,2.9,5,0,0,.3),E_.spiral(.12,5,200,-2.1,0,0,0,-.3),E_.fan(1.2,3,.1,430,2,0,190)],['飛龜撞擊',3.6,E_.charge()],['熔岩牢籠',7,E_.spin(6,.28,30),E_.fan(.7,3,.22,340,2,0,190)],['末日火雨',6,E_.wall(1,270,5),E_.beam(1,0,190,40)]]}]},
};
const MIDS={
  carrier:{hy:210,m:[180,.6],a:[['',5,E_.fan(.55,1,0,300,2,-120,30),E_.fan(.55,1,0,300,2,120,30),E_.ring(1.5,14,180,0)],['',4,E_.call(1.6,'birdV'),E_.fan(1,5,.18,270,0)]]},
  spider:{hy:230,m:[150,.8],a:[['',5,E_.beam(1.4,0,120),E_.fan(.9,3,.3,280,2)],['',5,E_.spiral(.14,4,220,1.7,0)]]},
  sub:{hy:240,m:[210,.5],a:[['',5,E_.mis(.9,50,0),E_.fan(.8,3,.2,300,3)],['',5,E_.ring(.55,14,210,3,0,0,.4)]]},
  bomber:{hy:220,m:[190,.8],a:[['',5,E_.split(.75,250,9,5,0,60),E_.fan(1.2,3,.15,360,2)],['',5,E_.spiral(.12,3,230,2,0,-90,40),E_.spiral(.12,3,230,-2,2,90,40)]]},
};

const SAY={
  start:['smug','阿龜空戰隊出動!大笨鳥們,今天是你們的請假日。','起飛!誰說烏龜只能在地上爬?'],
  next:['smug','下一站!油……喔油是無限的,那就繼續!','過關!阿龜要升職了嗎?'],
  power:['smug','火力升級!現在連天氣預報都怕我。','升級了!手感來了!'],
  laser:['smug','雷射模式!一條線解決你的人生。'],spread:['smug','散彈模式!雨露均霑,人人有份。'],
  missile:['smug','追蹤飛彈上線,鳥鳥們跑不掉了。'],
  bomb:['shout','嘴砲波!!吵死你們!','全部給我閉嘴!'],
  rage:['shout','狂暴模式!我自己都怕我自己!','誰都別攔我!……真的沒人攔?'],
  reflect:['shout','還你!全部還你!','龜殼退貨,不收運費!','你的子彈,我嫌難吃!'],
  ticket:['alarm','罰單?!我這台又沒有車牌!','超速三千,阿龜的便當錢啊!'],
  legal:['smug','守法好市民,就是我。','慢慢來,比較快。烏龜都懂。'],
  hit:['hurt','哎呀!我的翅膀!保險會理賠嗎?','痛!剛剛那顆子彈是故意的吧?'],
  last:['alarm','剩最後一條命,拜託認真一點。'],warn:['alarm','警告!大傢伙來了,主人手不要抖。'],
  boss:['shout','打爆!我就說我嘴砲是有實力的。','魔王下線,換我上新聞。'],
  mid:['alarm','中型的來了!體型不大,脾氣很大。'],
  kill:['smug','又一隻!','穩穩的。','這就是阿龜的實力。','連擊中,請勿打擾。'],
};
