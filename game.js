'use strict';
const canvas=document.getElementById('game'), ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
const W=1100,H=600,keys={},C={lime:'#d1f66b',orange:'#ff7146',ink:'#101b26'};
let mode='title',previousMode='play',time=0,last=0,camera=0,shake=0,score=0,combo=0,comboTimer=0,wave=0,enemies=[],particles=[],floaters=[],introStep=0,lock=100,sound=false,audioCtx,hitCount=0;
const hero={x:230,y:468,hp:100,face:1,action:'idle',timer:0,cool:0,inv:0,walkDistance:0,struck:new Set()};
const backdrop=new Image();let backdropReady=false;backdrop.onload=()=>backdropReady=true;backdrop.src='assets/carpark.png?v=motorbike';
const enemySheet=new Image();let enemyReady=false;enemySheet.onload=()=>enemyReady=true;enemySheet.src='assets/enemy-sheet.png';
const heroPoses = new Image();
heroPoses.src = 'assets/hero-poses.png';
// Each atlas cell uses the same scale and foot anchor. Strike boxes use those same coordinates.
const poseWidth = 180, poseHeight = 172, poseOriginX = 78, poseFloor = 164;
const walkStart = 10, walkFrames = 8, strideLength = 144;
const strikes = {
 punch: {frames: [1, 2, 3], duration: .28, contact: .20, recovery: .10, cooldown: .32,
  damage: 23, knockback: 17, points: 100, shake: 3, box: [46, -123, 67, -106]},
 kick: {frames: [4, 5, 6], duration: .43, contact: .29, recovery: .15, cooldown: .65,
  damage: 32, knockback: 32, points: 150, shake: 6, box: [64, -119, 87, -93]},
};
const grinderSprite=new Image();let grinderReady=false;grinderSprite.onload=()=>{grinderReady=true};grinderSprite.src='assets/angle-grinder.png?v=generated-prop';
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function line(x,y,x2,y2,c,width=2){ctx.strokeStyle=c;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()}
function poly(points,c){ctx.fillStyle=c;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.fill()}
function text(str,x,y,size=12,c='#e8edde',align='left'){ctx.fillStyle=c;ctx.font=`bold ${size}px monospace`;ctx.textAlign=align;ctx.fillText(str,x,y);ctx.textAlign='left'}
function ellipse(x,y,rx,ry,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()}
function noise(n){return (Math.sin(n*127.1+311.7)*43758.5453)%1}
function glow(x,y,r,c){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
function tone(freq=100,duration=.1,type='square',vol=.04){if(!sound)return;audioCtx??=new (window.AudioContext||window.webkitAudioContext)();const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.setValueAtTime(freq,audioCtx.currentTime);o.frequency.exponentialRampToValueAtTime(Math.max(30,freq/3),audioCtx.currentTime+duration);g.gain.setValueAtTime(vol,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+duration)}
function city(){const g=ctx.createLinearGradient(0,0,0,600);g.addColorStop(0,'#101b2d');g.addColorStop(.5,'#324250');g.addColorStop(1,'#152429');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 for(let i=0;i<20;i++){let x=i*90-(camera*.18)%90,h=65+Math.abs(noise(i+3))*145;rect(x,240-h,68,h,'#1b2b3c');rect(x+6,236-h,55,4,'#34454e');for(let r=0;r<6;r++)for(let c=0;c<4;c++)if(noise(i*8+r*7+c)>.1)rect(x+10+c*13,252-h+r*21,5,9,r%3===0?'#96795b':'#415567')}
 glow(860,80,160,'#b7cdba10');ellipse(860,76,23,23,'#becbc1');ellipse(850,69,23,23,'#263744');
}
function bike(x,y,scale=1){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ellipse(0,7,78,12,'#07172270');for(let a of [-52,49]){ellipse(a,0,27,29,'#0b1520');ellipse(a,0,17,19,'#7b9093');ellipse(a,0,11,13,'#253f4b');ellipse(a,0,5,6,'#bdc5b9')}line(-52,0,-32,-52,'#a6b5ad',7);line(-38,-42,-56,-53,'#687f86',5);poly([[-45,-32],[-27,-59],[13,-55],[33,-29],[8,-18],[-28,-20]],'#e9833e');poly([[-25,-55],[4,-55],[18,-39],[-34,-39]],'#ffab58');rect(-4,-61,43,9,'#14222d');poly([[31,-52],[57,-46],[63,-32],[29,-33]],'#c76b36');rect(-24,-25,48,25,'#50646b');for(let i=0;i<4;i++)rect(-19,-21+i*6,35,2,'#203640');line(-15,-5,33,9,'#a7b8af',6);line(27,8,58,5,'#9baca7',8);rect(-46,-57,13,15,'#d5e3bb');rect(-38,-69,25,5,'#243b45');line(-34,-51,-33,-69,'#7e9694',4);if(lock>0){rect(-63,-10,16,10,'#e3db53');ellipse(-55,-6,3,3,'#766d32')}ctx.restore()}
function moped(x,y,color='#dca55c',rider=false){ctx.save();ctx.translate(x,y);ellipse(0,5,63,10,'#08172266');for(let i of [-39,39]){ellipse(i,0,16,19,'#101b23');ellipse(i,0,8,10,'#8d9c94');rect(i-4,-8,7,15,'#354850')}poly([[-47,-20],[-29,-37],[10,-32],[24,-11],[46,-25],[48,-7],[-43,-7]],color);rect(-32,-41,34,7,'#10202a');line(38,-15,25,-65,'#acc3b4',5);line(25,-65,38,-65,'#acc3b4',4);rect(27,-58,12,9,'#edf1c0');glow(44,-50,32,'#e8fbb821');if(rider)person(0,-32,-1,'#81775e','idle',0,true);ctx.restore()}
function van(x,y){ctx.save();ctx.translate(x,y);ellipse(110,68,152,18,'#0b182275');poly([[-28,-58],[-10,-99],[160,-99],[207,-64],[225,-16],[225,54],[-30,54]],'#657777');rect(-24,-91,170,130,'#87918a');rect(-17,-84,156,115,'#758680');rect(-10,-77,144,100,'#80918a');rect(149,-88,24,49,'#243e49');poly([[179,-83],[201,-59],[211,-40],[178,-40]],'#263e49');line(178,-80,204,-50,'#749393',3);rect(148,-31,66,70,'#667e77');rect(158,-21,15,4,'#263d3e');rect(-29,34,254,15,'#324d4c');rect(211,4,14,14,'#e9d3a1');rect(-30,10,7,21,'#f58262');for(let v of [16,174]){ellipse(v,52,26,32,'#101e25');ellipse(v,52,14,19,'#4b6364');ellipse(v,52,7,10,'#82968b')}rect(72,-50,44,21,'#5e736e');text('NO QUESTIONS',-2,-43,9,'#bac1aa');text('ASKED.',31,-29,9,'#bac1aa');line(-16,-4,127,-4,'#93a197',2);rect(189,38,29,9,'#dcda9f');ctx.restore()}
function generatedStreet(){
 ctx.drawImage(backdrop,-50-camera,-60,1540,700);
 ctx.save();ctx.translate(3030-camera,0);ctx.scale(-1,1);ctx.drawImage(backdrop,0,-60,1540,700);ctx.restore();
 ctx.fillStyle='#071c3022';ctx.fillRect(0,0,W,H);
 if(lock>0&&(mode==='title'||mode==='intro'||enemies.some(e=>e.grinder&&e.hp>0)))glow(762-camera,400,34,'#ffb4412c');
 for(let i=0;i<65;i++){let x=(i*79-time*53)%W,y=(i*131+time*205)%H;line(x,y,x-5,y+13,'#b2d4e324',1)}
}
function drawEnemy(e,x,y){if(!enemyReady){person(x,y,e.face,e.boss?'#986b57':'#66737b',e.action,e.step,true);return}let frame=0;if(e.action==='walk')frame=1+Math.floor(e.step/3)%2;if(e.action==='punch'||e.grinder)frame=4;if(e.action==='hurt')frame=5;let cw=enemySheet.width/6,ch=enemySheet.height/2;ctx.save();ctx.translate(x,y);ctx.scale(e.face,1);ellipse(0,3,31,8,'#07162166');ctx.drawImage(enemySheet,frame*cw,e.boss?ch:0,cw,ch,-81,-166,162,170);if(e.grinder&&grinderReady){ctx.save();ctx.translate(128,-1);ctx.scale(-1,1);ctx.drawImage(grinderSprite,20,-57,108,40);ctx.restore()}ctx.restore()}
function street(){if(backdropReady){generatedStreet();return}city();ctx.save();ctx.translate(-camera,0);
 rect(-200,232,3000,177,'#344647');rect(-200,246,3000,153,'#354747');for(let row=0;row<18;row++){let yy=251+row*8;line(-200,yy,2800,yy,'#263a3c',1);for(let col=0;col<68;col++)line(col*43+(row%2)*20,yy,col*43+(row%2)*20,yy+8,'#263a3c',1)}
 rect(-100,220,2900,15,'#465753');rect(-100,233,2900,5,'#172f35');
 for(let x=40;x<2600;x+=360){rect(x,248,143,91,'#1a3039');rect(x+5,253,133,80,'#294551');rect(x+9,257,125,3,'#72928c');rect(x+70,253,5,83,'#172e35');rect(x+6,291,131,5,'#172e35');for(let a=0;a<3;a++)rect(x+12+a*42,261,24,4,'#9cc1af24');}
 // Loading bay and neon sign.
 rect(405,258,184,141,'#152c31');rect(413,262,168,135,'#263f42');for(let y=269;y<398;y+=11){rect(415,y,164,3,'#142e34');rect(416,y+3,164,2,'#3b5350')}
 rect(425,190,146,47,'#182c31');rect(431,196,134,35,'#203535');glow(497,215,100,'#d0f78514');text('NIGHT SHIFT',498,219,18,'#d4f4a4','center');rect(464,235,67,3,C.lime);
 rect(640,262,50,110,'#182e34');rect(645,268,40,96,'#2a4346');rect(672,316,5,4,'#d0bf7d');text('EXIT',649,259,10,'#c8d8a1');rect(702,283,60,36,'#244149');text('STAFF',713,297,9,'#c7ccb5');text('PARKING',710,309,9,'#c7ccb5');
 // Drainpipes and air conditioning.
 for(let x of [22,357,790,1300,1770,2160]){rect(x,233,7,161,'#1a343b');rect(x+2,233,2,157,'#59716b');rect(x-2,298,12,4,'#1c3034')}
 rect(269,264,58,41,'#6e817a');rect(272,268,50,31,'#3d5352');for(let y=271;y<299;y+=5)rect(276,y,42,2,'#192f34');line(294,308,294,342,'#738178',4);line(294,342,318,342,'#738178',4);
 // Curb and wet tarmac.
 rect(-200,399,3000,15,'#71827a');rect(-200,414,3000,8,'#152c34');for(let x=-100;x<2700;x+=87)rect(x,400,2,14,'#354e50');
 rect(-200,422,3000,178,'#20333b');for(let i=0;i<300;i++){let x=Math.abs(noise(i+4))*2600,y=427+Math.abs(noise(i+54))*170;rect(x,y,5+Math.abs(noise(i+9))*25,1,i%3===0?'#63746638':'#0c202938')}
 for(let x=0;x<2700;x+=260){poly([[x,437],[x+8,437],[x-63,590],[x-71,590]],'#a1ab7950');rect(x-61,583,191,4,'#a1ab7950')}
 for(let x of [120,930,1590,2230]){rect(x,127,7,278,'#172c33');rect(x-2,130,3,272,'#536e68');line(x,130,x+52,130,'#617970',5);rect(x+37,128,40,9,'#1b3239');rect(x+42,137,29,4,'#e4dba6');glow(x+55,160,140,'#e9e4aa16');poly([[x+43,145],[x+69,145],[x+180,417],[x-60,417]],'#fff2b505');ellipse(x+55,449,97,11,'#d3cf8c0b');rect(x+35,459,43,2,'#d4d38940')}
 van(1080,356);moped(1420,426,'#c6955c');moped(1517,463,'#6e9d9a');bike(842,430,1.05);
 // Bollards, wheel stand, litter.
 for(let x of [780,901]){rect(x,376,6,62,'#8b9990');rect(x-3,376,12,7,'#bdc6a3');rect(x-3,432,12,7,'#142d33')}
 rect(66,356,44,48,'#152f32');for(let x=70;x<106;x+=7)rect(x,361,2,37,'#416257');rect(62,351,51,7,'#4c695b');text('♻',82,382,16,'#95b093');rect(337,463,14,4,'#bac5aa70');rect(620,528,9,5,'#c8c7a474');
 ctx.restore();
 // Fine foreground rain.
 for(let i=0;i<65;i++){const x=(i*79-time*53)%W,y=(i*131+time*205)%H;line(x,y,x-5,y+13,'#a1c2c91c',1)}
 const vignette=ctx.createRadialGradient(550,290,170,550,290,660);vignette.addColorStop(0,'transparent');vignette.addColorStop(1,'#07121a90');ctx.fillStyle=vignette;ctx.fillRect(0,0,W,H);
}
function person(x,y,face=1,shirt='#668ba4',action='idle',step=0,enemy=false){ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(face,1);ellipse(0,3,30,8,'#08172255');let bob=action==='walk'?Math.sin(step)*3:Math.sin(time*2)*1;ctx.translate(0,bob);let punch=action==='punch',kick=action==='kick',dodge=action==='dodge';if(dodge){ctx.translate(0,23);ctx.scale(1,.74)}
 let stride=action==='walk'?Math.sin(step)*12:0;const skin=enemy?'#b48d73':'#93604b',light=enemy?'#d3a38a':'#b17a5e',dark=enemy?'#805f58':'#643f38';
 // Legs and shoes.
 poly([[-18,-49],[-1,-48],[-7+stride,-7],[-23+stride,-7]],'#172635');poly([[0,-49],[17,-46],[18-stride,-8],[3-stride,-8]],'#233647');rect(-21+stride,-30,6,20,'#344755');rect(5-stride,-29,5,19,'#38505c');rect(-25+stride,-8,21,8,'#28262b');rect(-27+stride,-4,24,5,'#111d28');rect(2-stride,-8,24,8,'#332e30');rect(2-stride,-2,26,5,'#15212b');
 if(kick){poly([[3,-46],[18,-49],[62,-32],[60,-18],[29,-23]],'#273e50');rect(57,-33,24,14,'#25292d');rect(74,-30,10,12,'#18222a')}
 // Silhouette and striped office shirt.
 poly([[-17,-103],[12,-103],[25,-83],[18,-47],[-19,-47],[-27,-78]],'#142731');poly([[-16,-101],[11,-101],[21,-79],[15,-49],[-18,-49],[-23,-80]],shirt);rect(-18,-55,34,6,'#1a2b39');rect(-3,-55,6,5,'#b0b7a0');if(!enemy){for(let i=-15;i<19;i+=6)rect(i,-95,2,38,'#b5c8c566');line(-5,-100,0,-53,'#293e53',2);poly([[-12,-104],[-2,-98],[-6,-88],[-17,-98]],'#a5bbbd');poly([[3,-101],[10,-103],[17,-96],[3,-88]],'#8daab5')}
 // Face, receding hair, ear, features.
 rect(-12,-132,26,27,dark);rect(-15,-127,31,22,skin);rect(-11,-135,22,6,'#3c3232');rect(-14,-132,5,12,'#363034');rect(11,-130,5,10,'#373136');rect(-9,-129,19,20,light);rect(9,-122,11,10,skin);rect(17,-119,4,5,light);rect(-6,-124,4,3,'#302a2d');rect(8,-124,4,3,'#302a2d');rect(-4,-125,4,1,'#dcbaa0');rect(9,-125,3,1,'#dcbaa0');rect(0,-112,12,3,dark);rect(2,-112,8,1,'#dcc2a3');rect(-8,-107,17,7,skin);
 if(enemy){rect(-14,-136,29,12,shirt);rect(-18,-127,36,5,shirt);rect(-13,-116,29,14,'#22323a');rect(-8,-113,17,2,'#69777a')}
 // Arms with readable fighting poses.
 if(punch){poly([[12,-98],[27,-94],[36,-86],[67,-89],[71,-77],[31,-72],[18,-79]],shirt);rect(35,-88,33,13,skin);rect(63,-92,19,19,light);rect(77,-89,6,12,skin);poly([[-20,-96],[-29,-82],[-25,-63],[-11,-69],[-13,-82]],shirt);rect(-24,-76,14,13,light)}else{poly([[-19,-98],[-31,-83],[-27,-66],[-16,-70],[-13,-86]],shirt);rect(-28,-76,12,16,skin);rect(-26,-66,14,13,light);poly([[15,-98],[27,-89],[32,-70],[20,-66],[11,-84]],shirt);rect(22,-78,12,17,skin);rect(20,-68,16,13,light);rect(19,-71,18,5,enemy?'#4c4e50':'#a9bfbd')}
 ctx.restore()}
function strikePhase(strike, timer) {
 if (timer > strike.contact) return 0;
 return timer > strike.recovery ? 1 : 2;
}
function currentHeroPose() {
 if (mode === 'win') return 9;
 const strike = strikes[hero.action];
 if (strike) return strike.frames[strikePhase(strike, hero.timer)];
 if (hero.action === 'walk') return walkStart + Math.floor(hero.walkDistance / strideLength * walkFrames);
 if (hero.action === 'dodge') return 7;
 if (hero.action === 'hurt') return 8;
 return 0;
}
function drawHeroPose(frame) {
 ctx.drawImage(heroPoses, frame % 6 * poseWidth, Math.floor(frame / 6) * poseHeight,
  poseWidth, poseHeight, -poseOriginX, -poseFloor, poseWidth, poseHeight);
}
function drawHero(x, y) {
 if (!heroPoses.naturalWidth) {
  person(x, y, hero.face, '#6d96ad', hero.action);
  return;
 }
 ctx.save();
 ctx.translate(x, y);
 ctx.scale(hero.face, 1);
 if (hero.inv > 0 && Math.floor(time * 16) % 2 === 0) ctx.globalAlpha = .85;
 ellipse(0, 3, 31, 8, '#07162166');
 drawHeroPose(currentHeroPose());
 ctx.restore();
}
function deskScene(){street();drawEnemy({face:-1,action:'punch',grinder:true,step:0},831,437);ctx.fillStyle='#0e192580';ctx.fillRect(0,0,W,H);rect(0,0,549,600,'#182c35');rect(33,47,482,262,'#131f2c');rect(41,55,466,245,'#3f5b63');ctx.save();ctx.beginPath();ctx.rect(46,60,456,235);ctx.clip();ctx.translate(-300,-120);street();ctx.restore();rect(267,52,10,250,'#172a35');rect(39,184,470,8,'#172a35');rect(31,300,486,12,'#697b78');rect(36,313,475,5,'#0a1d28');glow(160,380,160,'#a5def016');rect(95,322,156,97,'#101e2b');rect(102,329,142,79,'#557c84');for(let i=0;i<8;i++)rect(110,341+i*7,45+(i%3)*21,2,'#b8d5c777');rect(165,419,12,23,'#344f58');rect(144,439,54,5,'#71877e');rect(23,447,496,16,'#a08468');rect(31,463,478,8,'#514e45');rect(44,470,13,130,'#142733');rect(482,470,13,130,'#142733');rect(307,432,28,20,'#d8d4b6');rect(330,435,9,12,'#d8d4b6');rect(319,413,2,12,'#b8d4c542');rect(365,370,58,114,'#11222c');rect(372,377,44,102,'#263a42');
 ctx.save();ctx.beginPath();ctx.rect(280,305,175,142);ctx.clip();if(heroPoses.naturalWidth){ctx.translate(386,520);ctx.scale(-1,1);drawHeroPose(0)}else person(387,520,-1,'#6d96ad');ctx.restore();
 rect(325,432,50,6,'#202f36');rect(348,420,35,10,'#a97659');rect(377,412,18,17,'#7d9eae');rect(23,447,496,16,'#a08468');rect(31,463,478,8,'#514e45');rect(388,490,7,45,'#62777b');text('17:42',58,94,19,'#d4e1bf');text('JUST ONE MORE EMAIL.',56,119,10,'#d4e1bfa0');}
function hud(){rect(24,22,231,66,'#0a1b26dc');rect(25,23,3,64,C.lime);text('THE COMMUTER',41,45,13);text('01',230,44,11,C.lime,'right');rect(41,57,193,11,'#34484a');rect(42,58,191*hero.hp/100,9,C.lime);text('HP',42,80,8,'#96aa9e');text(String(score).padStart(6,'0'),W/2,49,23,'#eef0d3','center');text('HIGH SCORE  '+String(Math.max(score,Number(localStorage.getItem('lockBest')||0))).padStart(6,'0'),W/2,68,8,'#9bad9e','center');rect(875,22,201,66,'#0a1b26dc');text('WHEEL LOCK',891,45,11,'#b7c8aa');text(Math.ceil(lock)+'%',1060,45,11,lock<30?C.orange:C.lime,'right');rect(891,57,169,6,'#34484a');rect(891,57,169*lock/100,6,lock<30?C.orange:'#e9b669');text('WAVE '+wave+' / 3',891,80,8,'#96aa9e');if(combo>1&&comboTimer>0){text(combo+' HITS',1028,148,31,C.lime,'right');text('KEEP IT GOING',1028,166,9,'#e8edbe','right')}if(mode==='play'&&time<startTime+4)text('GET TO YOUR BIKE. TAKE OUT THE GRINDER!',W/2,125,14,C.lime,'center');}
let startTime=0;
const lines=[['17:42 · THE OFFICE','One last email. Then home. Easy.'],['A SOUND FROM THE CARPARK','Hang on… is that an angle grinder?'],['THE COMMUTER','A van. Mopeds. And some muppet cutting MY wheel lock.'],['17:43 · CLOCKING OUT','I’ve still got twelve payments left on that.']];
function beginIntro(){clearInputs();mode='intro';introStep=0;camera=0;showLine();canvas.focus()}
function showLine(){tone(320,.08,'sine',.025)}
function next(){if(mode==='title'){beginIntro();return}if(mode==='intro'){introStep++;if(introStep>=lines.length)startGame();else showLine()}else if(mode==='pause')togglePause();else if(mode==='win'||mode==='lost')startGame()}
function spawnWave(){wave++;let data=wave===1?[[830,439,true],[1020,486,false],[1180,454,false]]:wave===2?[[hero.x+580,465,false],[hero.x+700,515,false],[hero.x+820,433,false]]:[[2040,479,false],[2220,440,false],[2280,512,false]];data.forEach((a,i)=>enemies.push({x:a[0],y:a[1],hp:wave===3&&i===2?150:wave===1?65:85,maxHp:wave===3&&i===2?150:wave===1?65:85,grinder:a[2],boss:wave===3&&i===2,face:-1,action:'idle',timer:0,cool:1+i*.3,step:0,hit:0,lastHit:-1,dead:0,ride:wave===2?1.2:0}));if(wave>1)floaters.push({x:hero.x,y:hero.y-170,text:wave===2?'MOPED CREW INCOMING':'THE VAN CREW',life:2,color:C.lime});}
function startGame(){clearInputs();hero.x=230;hero.y=478;hero.hp=100;hero.action='idle';hero.face=1;hero.timer=0;hero.walkDistance=0;hero.struck.clear();hero.inv=1;hero.cool=0;camera=0;lock=100;score=0;combo=0;wave=0;enemies=[];particles=[];floaters=[];hitCount=0;mode='play';startTime=time;spawnWave();canvas.focus()}
function hitParticles(x,y,color,n=10){for(let i=0;i<n;i++)particles.push({x,y,vx:(Math.random()-.5)*350,vy:-Math.random()*230,life:.2+Math.random()*.25,color})}
function attack(kind) {
 if (mode !== 'play' || hero.cool > 0 || hero.action === 'hurt') return;
 const strike = strikes[kind];
 hero.action = kind;
 hero.timer = strike.duration;
 hero.cool = strike.cooldown;
 hero.struck.clear();
 tone(kind === 'kick' ? 105 : 160, .1, 'triangle', .05);
}
function resolveAttack(strike) {
 const [near, top, far, bottom] = strike.box;
 const left = hero.x + (hero.face === 1 ? near : -far);
 const right = hero.x + (hero.face === 1 ? far : -near);
 for (const enemy of enemies) {
  if (enemy.hp <= 0 || hero.struck.has(enemy) || Math.abs(enemy.y - hero.y) > 34) continue;
  const hitLeft = Math.max(left, enemy.x - 24);
  const hitRight = Math.min(right, enemy.x + 24);
  const hitTop = Math.max(hero.y + top, enemy.y - 144);
  const hitBottom = Math.min(hero.y + bottom, enemy.y - 55);
  if (hitLeft >= hitRight || hitTop >= hitBottom) continue;

  const impactX = (hitLeft + hitRight) / 2;
  const impactY = (hitTop + hitBottom) / 2;
  hero.struck.add(enemy);
  enemy.hp -= strike.damage;
  enemy.knockback = hero.face * strike.knockback / .22;
  enemy.hit = .22;
  enemy.action = 'hurt';
  enemy.grinder = false;
  hitCount++;
  combo++;
  comboTimer = 2.4;
  score += strike.points;
  shake = strike.shake;
  hitParticles(impactX, impactY, C.orange, 13);
  floaters.push({x: impactX, y: impactY - 32, text: hero.action === 'kick' ? 'THWACK!' : combo % 3 === 0 ? 'CRACK!' : 'POW!', life: .65, color: combo % 3 === 0 ? C.lime : '#f7e5b9'});
  tone(70, .15, 'sawtooth', .08);
  if (enemy.hp <= 0) {
   score += 400;
   hitParticles(impactX, impactY, C.lime, 17);
  }
 }
}
function dodge(){if(mode!=='play'||hero.cool>0||hero.action==='hurt')return;hero.action='dodge';hero.timer=.32;hero.cool=.55;hero.inv=.45;tone(210,.13,'sine',.03)}
function endGame(win){mode=win?'win':'lost';localStorage.setItem('lockBest',String(Math.max(score,Number(localStorage.getItem('lockBest')||0))));if(win)tone(660,.6,'triangle',.04)}
function togglePause(){if(mode==='play'||mode==='intro'){previousMode=mode;mode='pause';clearInputs()}else if(mode==='pause'){mode=previousMode;canvas.focus()}}
function update(dt) {
 if (mode !== 'play') return;
 hero.cool = Math.max(0, hero.cool - dt);
 hero.inv = Math.max(0, hero.inv - dt);
 hero.timer = Math.max(0, hero.timer - dt);
 const strike = strikes[hero.action];
 if (strike && strikePhase(strike, hero.timer) === 1) resolveAttack(strike);
 comboTimer -= dt;
 if (comboTimer <= 0) combo = 0;

 const previousX = hero.x, previousY = hero.y;
 if (hero.timer <= 0) {
  const dx = Number(Boolean(keys.ArrowRight || keys.d)) - Number(Boolean(keys.ArrowLeft || keys.a));
  const dy = Number(Boolean(keys.ArrowDown || keys.s)) - Number(Boolean(keys.ArrowUp || keys.w));
  if (dx) hero.face = dx;
  hero.x += dx * 225 * dt;
  hero.y += dy * 145 * dt;
 } else if (hero.action === 'dodge') {
  hero.x += hero.face * 440 * dt;
 }
 hero.x = Math.max(90, Math.min(2380, hero.x));
 hero.y = Math.max(432, Math.min(558, hero.y));
 if (hero.timer <= 0) {
  const distance = Math.hypot(hero.x - previousX, hero.y - previousY);
  hero.action = distance ? 'walk' : 'idle';
  hero.walkDistance = distance ? (hero.walkDistance + distance) % strideLength : 0;
 }
 camera+=((Math.max(0,Math.min(1400,hero.x-380)))-camera)*Math.min(1,dt*5);if(keys.j)attack('punch');if(keys.k)attack('kick');
 for(let e of enemies){if(e.hit>0){e.x+=(e.knockback||0)*Math.min(dt,e.hit);e.hit=Math.max(0,e.hit-dt);if(e.hp>0)continue}if(e.hp<=0){e.dead+=dt;continue}if(e.ride>0){e.ride-=dt;e.x-=210*dt;e.action='idle';continue}e.cool-=dt;if(e.grinder){lock-=dt*2.5;e.action='grind';if(lock<=0){lock=0;endGame(false);return}continue}let dx=hero.x-e.x,dy=hero.y-e.y;e.face=dx>0?1:-1;e.step+=dt*11;if(Math.abs(dx)>68||Math.abs(dy)>20){e.action='walk';e.x+=Math.sign(dx)*(e.boss?88:70)*dt*(Math.abs(dx)>55?1:0);e.y+=Math.sign(dy)*55*dt*(Math.abs(dy)>12?1:0)}else{e.action='idle';if(e.cool<0){e.action='punch';e.timer=.28;e.cool=e.boss?.85:1.3;if(hero.inv<=0){hero.hp=Math.max(0,hero.hp-(e.boss?13:8));hero.inv=.6;hero.action='hurt';hero.timer=.16;shake=5;hitParticles(hero.x,hero.y-90,'#f1c7a3');tone(60,.18,'sawtooth',.06);combo=0;if(hero.hp<=0){endGame(false);return}}}}if(e.timer>0){e.timer-=dt;e.action='punch'}}
 if(enemies.length&&enemies.every(e=>e.hp<=0&&e.dead>.65)){if(wave<3){spawnWave();hero.hp=Math.min(100,hero.hp+18);floaters.push({x:hero.x,y:hero.y-130,text:'+18 HEALTH',life:1.5,color:C.lime})}else endGame(true)}
 for(let p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=600*dt;p.life-=dt}particles=particles.filter(p=>p.life>0);for(let f of floaters){f.y-=dt*40;f.life-=dt}floaters=floaters.filter(f=>f.life>0);shake=Math.max(0,shake-dt*25);}
function draw(){ctx.save();if(shake>0)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);if(mode==='intro'||mode==='pause'&&previousMode==='intro'){if(introStep<2)deskScene();else{street();drawHero(680,480);drawEnemy({face:-1,action:'punch',grinder:true,step:0},830,438);text('THAT’S MY BIKE.',710,306,17,C.lime)}}else{street();if(mode==='title'){drawHero(689,489);drawEnemy({face:-1,action:'punch',grinder:true,step:0},831,437);drawEnemy({face:-1,action:'idle',boss:true,step:0},1012,477);glow(762,400,30,'#ffb43f33');text('17:42 · SOMEWHERE IN SOUTH LONDON',1070,574,10,'#a7c4b5','right')}else{const objects=[{x:hero.x,y:hero.y,hero:true},...enemies];objects.sort((a,b)=>(a.y+(a.hero?20:0))-(b.y+(b.hero?20:0))).forEach(o=>{let x=o.x-camera;if(x<-120||x>W+120)return;if(o.hero)drawHero(x,o.y);else if(o.hp<=0){if(o.dead<1.2){ctx.save();ctx.globalAlpha=Math.max(0,1-o.dead/1.2);ctx.translate(x,o.y);ctx.rotate(o.face*1.4);drawEnemy({...o,action:'hurt'},0,0);ctx.restore()}}else{if(o.ride>0){moped(x,o.y-7,o.boss?'#a47453':'#588b8f');drawEnemy(o,x,o.y-29)}else drawEnemy(o,x,o.y);if(o.hit>0){glow(x,o.y-85,60,'#ffb27335')}if(o.hp<o.maxHp){rect(x-25,o.y-150,50,4,'#11272c');rect(x-25,o.y-150,50*o.hp/o.maxHp,4,C.orange)}if(o.boss)text('VAN MAN',x,o.y-163,9,C.orange,'center')}});for(let p of particles)rect(p.x-camera,p.y,4,4,p.color);for(let f of floaters){ctx.globalAlpha=Math.min(1,f.life*2);text(f.text,f.x-camera,f.y,17,f.color,'center');ctx.globalAlpha=1}hud();if(wave>1&&hero.x<1300&&enemies.some(e=>e.x-hero.x>600&&e.hp>0))text('GO →',1040,320,22,C.lime,'right')}}ctx.restore()}
function loop(ts){const dt=Math.min(.033,(ts-last)/1000||.016);last=ts;if(mode!=='pause')time+=dt;update(dt);renderFrame();requestAnimationFrame(loop)}
window.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key))e.preventDefault();keys[e.key.length===1?e.key.toLowerCase():e.key]=true;if(e.repeat)return;if(e.key==='Enter'&&mobileControls)requestMobilePresentation();if(e.key==='Enter')next();if(e.key.toLowerCase()==='p'||e.key==='Escape')togglePause();if(e.key===' ')dodge();if(e.key.toLowerCase()==='j')attack('punch');if(e.key.toLowerCase()==='k')attack('kick')});window.addEventListener('keyup',e=>keys[e.key.length===1?e.key.toLowerCase():e.key]=false);window.addEventListener('blur',()=>{Object.keys(keys).forEach(k=>keys[k]=false);if(mode==='play')togglePause()});

let mobileControls=false,rotatedMobile=false,mobilePresentationRequested=false;
let viewport={width:0,height:0,screenWidth:0,screenHeight:0,dpr:1,scale:1,x:0,y:0,rotated:false};
let touchButtons=[],systemButtons=[];
const pointerKeys=new Map();
function wrapText(message,x,y,maxWidth,size=18,color='#eee9db'){
 ctx.font=`bold ${size}px monospace`;let lineText='',yy=y;
 for(const word of message.split(' ')){const nextLine=lineText+word+' ';if(ctx.measureText(nextLine).width>maxWidth&&lineText){text(lineText.trim(),x,yy,size,color);lineText=word+' ';yy+=size*1.5}else lineText=nextLine}text(lineText.trim(),x,yy,size,color);
}
function menuButton(label,x,y,width=280){rect(x,y,width,48,'#dedbc7');text(label,x+width/2,y+30,17,'#172330','center')}
function drawInterface(){
 if(mode==='title'){
  const shade=ctx.createLinearGradient(0,0,750,0);shade.addColorStop(0,'#08121bf2');shade.addColorStop(1,'#08121b00');ctx.fillStyle=shade;ctx.fillRect(0,0,790,H);
  text('LOCK & LOAD',68,208,62,'#eee9db');text('THE CARPARK',72,247,20,'#eaa15a');
  menuButton('START GAME',72,300);text('ENTER / CLICK TO START',72,379,12,'#aeb9b3');
  text('ARROWS / WASD  MOVE',72,445,13,'#b3beb7');text('J  PUNCH    K  KICK    SPACE  DODGE',72,472,13,'#b3beb7');
 }else if(mode==='intro'){
  rect(30,470,1040,106,'#0b1827ed');rect(30,470,4,106,'#eaa15a');text(lines[introStep][0],52,498,13,'#eaa15a');wrapText(lines[introStep][1],52,530,790,18);text(introStep===3?'GET OUTSIDE >':'CONTINUE >',1040,550,13,'#ddd8bd','right');
 }else if(['pause','win','lost'].includes(mode)){
  rect(0,0,W,H,'#07131ce0');const win=mode==='win',paused=mode==='pause';
  text(paused?'PAUSED':win?'BIKE SECURED':'CLOCKED OUT',W/2,230,48,'#eee9db','center');
  const message=paused?'':win?score.toLocaleString()+' POINTS':lock<=0?'They got the motorbike.':'The van crew got the better of you.';
  text(message,W/2,278,17,'#b6c1b8','center');menuButton(paused?'RESUME':win?'PLAY AGAIN':'TRY AGAIN',410,320);
  if(paused){text('RESTART',W/2,410,15,'#adb9b2','center');text('REPLAY INTRO',W/2,451,15,'#adb9b2','center')}
 }
 if(!mobileControls){text(sound?'M: SOUND ON':'M: SOUND OFF',W-190,589,10,'#b1bcb0','right');text('P: PAUSE',W-94,589,10,'#b1bcb0','right');text('F: FULL',W-12,589,10,'#b1bcb0','right');}
}
function toggleSound(){sound=!sound;if(sound)tone(420,.2,'sine',.05)}
function lockLandscape(){try{const result=screen.orientation?.lock?.('landscape');result?.catch?.(()=>{})}catch{}}
function requestMobilePresentation(){if(!mobileControls||mobilePresentationRequested)return;mobilePresentationRequested=true;if(document.fullscreenElement){lockLandscape();return}try{const result=canvas.requestFullscreen?.({navigationUI:'hide'});if(result?.then)result.then(lockLandscape).catch(lockLandscape);else lockLandscape()}catch{lockLandscape()}}
function toggleFullscreen(){if(document.fullscreenElement){document.exitFullscreen?.();try{screen.orientation?.unlock?.()}catch{};return}if(mobileControls){mobilePresentationRequested=false;requestMobilePresentation();return}canvas.requestFullscreen?.()}
function clearInputs(){for(const key of Object.keys(keys))keys[key]=false;pointerKeys.clear()}
function resizeViewport(){
 const screenWidth=window.innerWidth,screenHeight=window.innerHeight,dpr=Math.min(window.devicePixelRatio||1,2);
 mobileControls=mobileControls||navigator.maxTouchPoints>0||matchMedia('(any-pointer: coarse)').matches||screenWidth<=820;
 rotatedMobile=mobileControls&&screenHeight>screenWidth;
 document.documentElement.classList.toggle('landscape-mobile',rotatedMobile);
 const width=rotatedMobile?screenHeight:screenWidth,height=rotatedMobile?screenWidth:screenHeight;
 const scale=Math.min(width/W,height/H);
 const x=(width-W*scale)/2,y=(height-H*scale)/2;
 viewport={width,height,screenWidth,screenHeight,dpr,scale,x,y,rotated:rotatedMobile};
 canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.imageSmoothingEnabled=false;
 const size=Math.max(54,Math.min(70,width*.075)),gap=6,left=12;
 const controlTop=Math.max(8,height-(size*3+gap*2)-10);
 const make=(key,label,x,y)=>({key,label,x,y,w:size,h:size});
 touchButtons=[
  make('ArrowLeft','←',left,controlTop+size+gap),make('ArrowUp','↑',left+size+gap,controlTop),
  make('ArrowDown','↓',left+size+gap,controlTop+2*(size+gap)),make('ArrowRight','→',left+2*(size+gap),controlTop+size+gap),
  make('j','PUNCH',width-12-2*size-gap,controlTop+size+gap),make('k','KICK',width-12-size,controlTop),
  make(' ','DODGE',width-12-size,controlTop+2*(size+gap))
 ];
 const toolbarY=Math.max(8,height-40);
 systemButtons=[{label:'SOUND',x:width/2-101,y:toolbarY,w:64,h:34,action:toggleSound},
 {label:'PAUSE',x:width/2-32,y:toolbarY,w:64,h:34,action:togglePause},
 {label:'FULL',x:width/2+37,y:toolbarY,w:64,h:34,action:toggleFullscreen}];
}

function renderFrame(){
 const v=viewport;ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#05080d';ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.setTransform(v.dpr*v.scale,0,0,v.dpr*v.scale,v.dpr*v.x,v.dpr*v.y);ctx.save();ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();draw();drawInterface();ctx.restore();
 if(mobileControls){
  ctx.setTransform(v.dpr,0,0,v.dpr,0,0);
  if(mode==='play')for(const b of touchButtons){
   rect(b.x,b.y,b.w,b.h,keys[b.key]?'#e6ca8b':'#182737e8');ctx.strokeStyle=keys[b.key]?'#ffe8b5':'#6b7e8c';ctx.lineWidth=1.5;ctx.strokeRect(b.x+.75,b.y+.75,b.w-1.5,b.h-1.5);
   text(b.label,b.x+b.w/2,b.y+b.h/2+(b.key.startsWith('Arrow')?8:4),b.key.startsWith('Arrow')?26:11,keys[b.key]?'#101a24':'#f1e6cb','center');
  }
  for(const b of systemButtons){rect(b.x,b.y,b.w,b.h,'#14202ee8');text(b.label==='SOUND'?(sound?'SOUND ON':'SOUND OFF'):b.label==='PAUSE'&&mode==='pause'?'RESUME':b.label,b.x+b.w/2,b.y+21,9,'#c9d1ca','center')}
 }
}
function pointerPosition(e){const box=canvas.getBoundingClientRect();const screenX=(e.clientX-box.left)*viewport.screenWidth/box.width,screenY=(e.clientY-box.top)*viewport.screenHeight/box.height;return viewport.rotated?{x:screenY,y:viewport.height-screenX}:{x:screenX,y:screenY}}
function containsPoint(b,p){return p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h}
function releasePointer(id){const key=pointerKeys.get(id);pointerKeys.delete(id);if(key&&!Array.from(pointerKeys.values()).includes(key))keys[key]=false}
function holdButton(e,p){const button=touchButtons.find(b=>containsPoint(b,p));if(button&&pointerKeys.get(e.pointerId)===button.key)return;releasePointer(e.pointerId);if(button){pointerKeys.set(e.pointerId,button.key);keys[button.key]=true;if(button.key===' ')dodge();else if(button.key==='j')attack('punch');else if(button.key==='k')attack('kick')}}
canvas.addEventListener('pointerdown',e=>{
 e.preventDefault();canvas.focus();if(e.pointerType==='touch'&&!mobileControls){mobileControls=true;resizeViewport()}if(mobileControls)requestMobilePresentation();
 const p=pointerPosition(e);
 if(mobileControls){const button=systemButtons.find(b=>containsPoint(b,p));if(button){button.action();return}}
 const x=(p.x-viewport.x)/viewport.scale,y=(p.y-viewport.y)/viewport.scale;
 if(!mobileControls&&y>572&&y<H){if(x>W-90)toggleFullscreen();else if(x>W-180)togglePause();else if(x>W-330)toggleSound();return}
 if(mode==='title'||mode==='intro'){if(x>=0&&x<=W&&y>=0&&y<=H)next();return}
 if(mode==='pause'){if(y>428&&y<H)beginIntro();else if(y>380&&y<H)startGame();else if(y>=0&&y<H)togglePause();return}
 if(mode==='win'||mode==='lost'){if(y>=0&&y<H)startGame();return}
 if(mobileControls){canvas.setPointerCapture(e.pointerId);holdButton(e,p)}
});
canvas.addEventListener('pointermove',e=>{if(canvas.hasPointerCapture(e.pointerId)&&mode==='play')holdButton(e,pointerPosition(e))});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>releasePointer(e.pointerId));
window.addEventListener('keydown',e=>{if(e.repeat)return;if(e.key.toLowerCase()==='m')toggleSound();if(e.key.toLowerCase()==='f')toggleFullscreen();if(e.key.toLowerCase()==='r'&&mode==='pause')startGame()});
window.addEventListener('resize',()=>{clearInputs();resizeViewport()});window.addEventListener('orientationchange',()=>{clearInputs();resizeViewport()});screen.orientation?.addEventListener?.('change',resizeViewport);
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInputs();if(mode==='play')togglePause()}});
resizeViewport();
requestAnimationFrame(loop);
