'use strict';
const canvas=document.getElementById('game'), ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
const W=1100,H=600,keys={},C={lime:'#d1f66b',orange:'#ff7146',ink:'#101b26'};
let mode='title',previousMode='play',time=0,last=0,camera=0,shake=0,score=0,combo=0,comboTimer=0,wave=0,enemies=[],particles=[],floaters=[],cutscene=null,sceneStep=0,sound=false,audioCtx;
const hero={x:230,y:468,hp:100,face:1,action:'idle',timer:0,cool:0,inv:0,walkDistance:0,struck:new Set()};
const backdrop=new Image();let backdropReady=false;backdrop.onload=()=>backdropReady=true;backdrop.src='assets/carpark-bmw.jpg';
const enemySheet=new Image();let enemyReady=false;enemySheet.onload=()=>enemyReady=true;enemySheet.src='assets/enemy-sheet.png';
const crewSheets={bruiser:new Image(),flanker:new Image(),guard:new Image()};
for(const [style,sheet] of Object.entries(crewSheets)) sheet.src='assets/enemy-'+style+'.png';
const heroPoses = new Image();
heroPoses.src = 'assets/hero-poses.png';
// Each atlas cell uses the same scale and foot anchor. Strike boxes use those same coordinates.
const poseWidth = 180, poseHeight = 172, poseOriginX = 78, poseFloor = 164;
const walkStart = 10, walkFrames = 8, strideLength = 144;
const strikes = {
 punch: {frames:[1,2,3],duration:.26,contact:.19,recovery:.105,cooldown:.30,
  damage:17,knockback:8,points:100,impact:4,step:100,box:[54,-130,76,-110],newPose:0},
 cross: {frames:[1,2,3],duration:.29,contact:.20,recovery:.12,cooldown:.34,
  damage:23,knockback:12,points:125,impact:6,step:146,box:[46,-123,67,-106]},
 hook: {frames:[1,2,3],duration:.39,contact:.26,recovery:.16,cooldown:.52,
  damage:34,knockback:38,points:180,impact:10,step:122,box:[45,-130,64,-108],newPose:1,heavy:true},
 kick: {frames:[4,5,6],duration:.43,contact:.29,recovery:.15,cooldown:.58,
  damage:29,knockback:31,points:150,impact:8,step:102,box:[64,-119,87,-93],heavy:true},
 finisher: {frames:[4,5,6],duration:.44,contact:.30,recovery:.16,cooldown:.61,
  damage:42,knockback:50,points:220,impact:12,step:165,box:[64,-119,87,-93],heavy:true},
};
const enemyStyles = {
 bruiser: {hp:100,speed:76,laneSpeed:62,reach:77,depth:27,windup:.38,recovery:.53,damage:10},
 flanker: {hp:86,speed:105,laneSpeed:96,reach:70,depth:26,windup:.27,recovery:.61,damage:8},
 guard: {hp:116,speed:68,laneSpeed:67,reach:82,depth:29,windup:.46,recovery:.5,damage:12},
 charger: {hp:108,speed:89,laneSpeed:74,reach:146,depth:31,windup:.53,recovery:.66,damage:15,dash:72},
 leader: {hp:197,speed:109,laneSpeed:86,reach:142,depth:32,windup:.47,recovery:.59,damage:17,dash:64},
};
let hitStop=0, impactBursts=[], damageFlash=0;
const comboPoses = new Image();
comboPoses.src = 'assets/dave-combo.png';
const titleArt = new Image();
titleArt.src = 'assets/title-wolverhampton.jpg';
const introArt = new Image();
introArt.src = 'assets/intro-wolverhampton.jpg';
const touchArt = new Image();
touchArt.src = 'assets/touch-icons.png';
const grinderPose = new Image();
grinderPose.src = 'assets/grinder-pose.png';
const enemyFalls = new Image();
enemyFalls.src = 'assets/enemy-falls-clean.png';
const enemyCrewFalls=new Image();
enemyCrewFalls.src='assets/enemy-falls-crew.png';
const storyArt = new Image();
storyArt.src = 'assets/wolverhampton-story.jpg';
const wreckArt = new Image();
wreckArt.src = 'assets/carpark-wreck.jpg?v=triple-black';
const raidStory = new Image();
raidStory.src = 'assets/raid-story.jpg';
const raidPoses = new Image();
raidPoses.src = 'assets/dave-raid-poses.png';
const grinderFight = new Image();
grinderFight.src = 'assets/grinder-fight.png';
const grinderActionPoses = new Image();
grinderActionPoses.src = 'assets/grinder-actions.png';
const gunPoses = new Image();
gunPoses.src = 'assets/raid-aim.png';
const escapeStreet = new Image();
escapeStreet.src = 'assets/getaway-street.jpg';
const escapeVehicles = new Image();
escapeVehicles.src = 'assets/getaway-vehicles.png';
const escapeDuration=4.4;
const convoy=[
 {frame:0,delay:.05,from:-145,y:420,width:266,speed:480},
 {frame:1,delay:.52,from:-195,y:462,width:174,speed:475},
 {frame:2,delay:.94,from:-202,y:500,width:174,speed:470},
];
const crawlArt=new Image();
crawlArt.src='assets/dave-sneaking.png';
const parkedMopedArt=new Image();
parkedMopedArt.src='assets/moped-parked.png';
const footpathArt=new Image();
footpathArt.src='assets/canal-cut-through.jpg';
let parkedMopeds=[];
const carparkOffset = 1320;
const grinderX = carparkOffset + 830;
const carparkWaves = [
 {gate: 540, positions: [[470,451,'bruiser'],[560,499,'flanker'],[625,540,'guard']]},
 {gate: 1050, positions: [[940,462,'charger'],[1040,526,'flanker'],[1140,492,'bruiser']], mopeds: true},
 {gate: 1660, positions: [[1510,447,'guard'],[1590,494,'bruiser'],[1680,535,'charger'],[1740,480,'flanker']]},
 {gate: 2100, positions: [[1825,458,'guard'],[1885,526,'bruiser'],[1960,474,'charger'],[2025,532,'flanker'],[2070,487,'guard']]},
 {gate: 2380, positions: [[grinderX,439]]},
];
const towpathWaves = [
 {gate: 940, positions: [[500,464,'flanker'],[635,510,'bruiser'],[720,521,'flanker'],[852,478,'guard']]},
 {gate: 970, positions: [[835,490,'charger']], depth:[470,506]},
];
const gunRuns={
 yard:{
  art:'assets/loading-yard-panorama.jpg',width:3060,door:{left:2601,right:3014,top:13,bottom:408},
  sections:[
   {label:'VEHICLE ENTRANCE',start:155,gate:905,cover:[{left:352,right:510,y:481,prop:1}],
    threats:[[690,478,'pistol'],[835,478,'flanker']],alert:[[827,536,'pistol']]},
   {label:'LOADING DOCKS',start:926,gate:1810,cover:[{left:1105,right:1260,y:518,prop:3},{left:1415,right:1545,y:464,prop:2}],
    threats:[[1045,484,'bruiser'],[1180,453,'guard']],
    backup:[[1440,517,'pistol'],[1580,451,'pistol']], rush:[[1650,544,'rusher']]},
   {label:'WORKSHOP SHUTTER',start:1831,gate:2770,cover:[{left:2035,right:2192,y:476,prop:1},{left:2325,right:2455,y:526,prop:2}],
    threats:[[2275,468,'pistol'],[2410,526,'flanker'],[2545,533,'automatic'],[2660,455,'rusher'],[2700,505,'guard']]},
  ],
 },
 armory:{
  art:'assets/locked-stores-panorama.jpg',width:3060,door:{left:2572,right:3022,top:0,bottom:409,split:true},
  sections:[
   {label:'SECURITY CAGE',start:155,gate:900,cover:[{left:425,right:559,y:532,prop:3}],
    threats:[[680,508,'pistol'],[795,449,'charger'],[855,528,'guard']],alert:[[710,445,'automatic']],shutter:{left:361,right:446,y:492,shutter:true}},
   {label:'PARTS AISLES',start:921,gate:1820,cover:[{left:1110,right:1258,y:458,prop:2},{left:1390,right:1565,y:512,prop:0}],
    threats:[[1295,503,'automatic'],[1490,463,'guard'],[1585,465,'pistol'],[1725,530,'rusher']]},
   {label:'PUMP HALL GATE',start:1841,gate:2760,cover:[{left:2040,right:2190,y:529,prop:1},{left:2330,right:2498,y:464,prop:3}],
    threats:[[2245,466,'guard'],[2470,528,'automatic'],[2580,520,'rusher'],[2650,461,'automatic']]},
  ],
 },
};
for(const run of Object.values(gunRuns)) {
 const art=new Image();
 art.src=run.art;
 run.image=art;
 const quiet=run.sections.flatMap(section=>section.cover);
 const shutters=run.sections.flatMap(section=>section.shutter?[section.shutter]:[]);
 run.cover={quiet,alert:[...quiet,...shutters]};
}
const stockCover=[
 {left:260,right:390,y:481,frame:1,prop:1},
 {left:470,right:602,y:526,frame:0,prop:2},
 {left:731,right:854,y:458,frame:1,prop:3},
];
const dispatchCover=[
 {left:287,right:421,y:530,frame:0,prop:1},
 {left:550,right:680,y:471,frame:1,prop:3},
 {left:770,right:880,y:533,frame:0,prop:0},
];
const worksWaves = [
 {id:'scope', label:'WAREHOUSE ROOFLINE', gate:1000, positions:[]},
 {id:'yard', label:'BAY 3 LOADING YARD', gate:2770, positions:[], armed:true},
 {id:'workshop', label:'BAY 3 WORKSHOP', gate:975, positions:[[560,464,'guard'],[755,513,'flanker'],[895,475,'charger']], depth:[450,531]},
 {id:'stock', label:'RECEIVING AISLES', panel:4, gate:1000, stealth:true, cover:stockCover,
  positions:[[458,464],[641,522],[860,486]],
  routes:[[405,535],[608,722],[764,934]]},
 {id:'dispatch', label:'DISPATCH OFFICE', panel:5, gate:1000, stealth:true, cover:dispatchCover, card:3,
  positions:[[425,460],[608,516],[795,477],[935,515]],
  routes:[[367,515],[481,645],[723,845],[898,976]]},
 {id:'armory', label:'LOCKED STORES', panel:6, gate:2760, armed:true, automatic:true, positions:[]},
 {id:'leader', label:'THE PUMP HALL', panel:7, gate:1015, positions:[[930,480]], cover:[{left:454,right:592,y:512,frame:1,prop:0}]},
];
const warehouseArt=new Image();
warehouseArt.src='assets/warehouse-rooms.jpg';
const weaponPoses=new Image();
weaponPoses.src='assets/raid-secondary.png';
const warehouseCoverArt=new Image();
warehouseCoverArt.src='assets/warehouse-cover-atlas.png';
const warehouseControls=new Image();
warehouseControls.src='assets/warehouse-controls.png';
const roofArt=new Image();
roofArt.src='assets/warehouse-roof.jpg';
const lookoutArt=new Image();
lookoutArt.src='assets/roof-lookout-walk.png';
const memoryArt=new Image();
memoryArt.src='assets/dave-and-mick.jpg';
const raidShutter={left:690,right:785,y:520,shutter:true};
const pumpPartition={left:654,right:737,y:459,shutter:true};
const chapterArt=new Image();
chapterArt.src='assets/bay3-rooms.jpg';
const chapterProps=new Image();
chapterProps.src='assets/bay3-props.png';
const fallDuration = .55;
const saveKey='lockAndLoad.checkpoint.v1';
const checkpoints={
 towpath:{chapter:3,wave:1,label:'The towpath'},
 bridge:{chapter:3,wave:2,label:'Under the bridge'},
 ...Object.fromEntries(worksWaves.map((room,i)=>[room.id,{chapter:2,wave:i+1,label:room.label}])),
 dawn:{chapter:2,wave:worksWaves.length,label:'The morning after'},
};
let mission=1,defeated=0,bikeWrecked=false,towpathKey=null,checkpointNotice=0;
const workshopStops=[
 {x:790,y:460,label:'FRAME REGISTER',objective:'FIND THE REGISTER OF STOLEN FRAMES'},
 {x:305,y:519,label:'VAN MANIFEST',objective:'MATCH THE FRAME NUMBERS TO THE VAN MANIFEST'},
 {x:945,y:486,label:'RECEIVING',objective:'TAKE THE RECORDS TO THE RECEIVING DOOR'}
];
let workshopStep=0;
let gunSection=0,gunBeat=0,roofAlert=false,gunExitTime=0;
let checkpoint=readCheckpoint();
let bestScore=readBestScore();
const magazineSize=6;
let ammo=magazineSize,reloadTime=0,shotTime=0,fireCooldown=0,fireBuffer=0,coverFeedback=0,tracers=[],projectiles=[];
let alerted=false,raidAlarm=false,crouched=false,passcard=null,hasCard=false,hasAutomatic=false;
let aimHold=0,lockedTarget=null;
let scope=null,scopePointer=null;
const dodgeLabel=()=>mobileControls?'DODGE':'SPACE';
const counterLabel=()=>mobileControls?'PUNCH / KICK':'J / K';
const worksRoom=()=>mission===2?worksWaves[wave-1]:null;
const isArmed=()=>Boolean(worksRoom()?.armed);
const gunRun=()=>gunRuns[worksRoom()?.id];
const gunLeg=()=>gunRun()?.sections[gunSection];
const weaponReady=()=>isArmed()&&(!worksRoom().automatic||hasAutomatic)&&(!gunLeg()?.backup||gunBeat>0);
const isStealth=()=>Boolean(worksRoom()?.stealth);
const isScoped=()=>worksRoom()?.id==='scope';
const magazine=()=>hasAutomatic?16:magazineSize;
const carparkCrewSize = carparkWaves.slice(0,-1).reduce((sum,wave)=>sum+wave.positions.length,0);

function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function line(x,y,x2,y2,c,width=2){ctx.strokeStyle=c;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()}
function poly(points,c){ctx.fillStyle=c;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.fill()}
function text(str,x,y,size=12,c='#e8edde',align='left'){ctx.fillStyle=c;ctx.font=`bold ${size}px monospace`;ctx.textAlign=align;ctx.fillText(str,x,y);ctx.textAlign='left'}
function ellipse(x,y,rx,ry,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()}
function noise(n){return (Math.sin(n*127.1+311.7)*43758.5453)%1}
function glow(x,y,r,c){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
function tone(freq=100,duration=.1,type='square',vol=.04,delay=0){if(!sound)return;audioCtx??=new (window.AudioContext||window.webkitAudioContext)();const o=audioCtx.createOscillator(),g=audioCtx.createGain(),start=audioCtx.currentTime+delay;o.type=type;o.frequency.setValueAtTime(freq,start);o.frequency.exponentialRampToValueAtTime(Math.max(30,freq/3),start+duration);g.gain.setValueAtTime(vol,start);g.gain.exponentialRampToValueAtTime(.001,start+duration);o.connect(g);g.connect(audioCtx.destination);o.start(start);o.stop(start+duration)}
function city(){const g=ctx.createLinearGradient(0,0,0,600);g.addColorStop(0,'#101b2d');g.addColorStop(.5,'#324250');g.addColorStop(1,'#152429');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 for(let i=0;i<20;i++){let x=i*90-(camera*.18)%90,h=65+Math.abs(noise(i+3))*145;rect(x,240-h,68,h,'#1b2b3c');rect(x+6,236-h,55,4,'#34454e');for(let r=0;r<6;r++)for(let c=0;c<4;c++)if(noise(i*8+r*7+c)>.1)rect(x+10+c*13,252-h+r*21,5,9,r%3===0?'#96795b':'#415567')}
 glow(860,80,160,'#b7cdba10');ellipse(860,76,23,23,'#becbc1');ellipse(850,69,23,23,'#263744');
}
function bike(x,y,scale=1){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ellipse(0,7,78,12,'#07172270');for(let a of [-52,49]){ellipse(a,0,27,29,'#0b1520');ellipse(a,0,17,19,'#7b9093');ellipse(a,0,11,13,'#253f4b');ellipse(a,0,5,6,'#bdc5b9')}line(-52,0,-32,-52,'#a6b5ad',7);line(-38,-42,-56,-53,'#687f86',5);poly([[-45,-32],[-27,-59],[13,-55],[33,-29],[8,-18],[-28,-20]],'#e9833e');poly([[-25,-55],[4,-55],[18,-39],[-34,-39]],'#ffab58');rect(-4,-61,43,9,'#14222d');poly([[31,-52],[57,-46],[63,-32],[29,-33]],'#c76b36');rect(-24,-25,48,25,'#50646b');for(let i=0;i<4;i++)rect(-19,-21+i*6,35,2,'#203640');line(-15,-5,33,9,'#a7b8af',6);line(27,8,58,5,'#9baca7',8);rect(-46,-57,13,15,'#d5e3bb');rect(-38,-69,25,5,'#243b45');line(-34,-51,-33,-69,'#7e9694',4);rect(-63,-10,16,10,'#e3db53');ellipse(-55,-6,3,3,'#766d32');ctx.restore()}
const mopedWidth=174;
function drawMopedSprite(x,y,face=1,rider=0,scale=1,shadow=true) {
 ctx.save();
 ctx.translate(x,y);
 ctx.scale(face*scale,scale);
 if(shadow) ellipse(0,3,mopedWidth*.45,7,'#08172266');
 if(rider&&escapeVehicles.naturalWidth) {
  const cell=escapeVehicles.width/3;
  // The rider frames share a wide atlas cell with the van. Only the first 140 pixels contain the bike.
  const sourceTop=rider===1?37:39;
  const sourceHeight=escapeVehicles.height-sourceTop;
  const height=mopedWidth*sourceHeight/140;
  ctx.drawImage(escapeVehicles,rider*cell,sourceTop,140,sourceHeight,-mopedWidth/2,-height,mopedWidth,height);
 } else if(parkedMopedArt.naturalWidth) {
  const height=mopedWidth*parkedMopedArt.height/parkedMopedArt.width;
  ctx.drawImage(parkedMopedArt,-mopedWidth/2,-height,mopedWidth,height);
 }
 ctx.restore();
}
function van(x,y){ctx.save();ctx.translate(x,y);ellipse(110,68,152,18,'#0b182275');poly([[-28,-58],[-10,-99],[160,-99],[207,-64],[225,-16],[225,54],[-30,54]],'#657777');rect(-24,-91,170,130,'#87918a');rect(-17,-84,156,115,'#758680');rect(-10,-77,144,100,'#80918a');rect(149,-88,24,49,'#243e49');poly([[179,-83],[201,-59],[211,-40],[178,-40]],'#263e49');line(178,-80,204,-50,'#749393',3);rect(148,-31,66,70,'#667e77');rect(158,-21,15,4,'#263d3e');rect(-29,34,254,15,'#324d4c');rect(211,4,14,14,'#e9d3a1');rect(-30,10,7,21,'#f58262');for(let v of [16,174]){ellipse(v,52,26,32,'#101e25');ellipse(v,52,14,19,'#4b6364');ellipse(v,52,7,10,'#82968b')}rect(72,-50,44,21,'#5e736e');text('NO QUESTIONS',-2,-43,9,'#bac1aa');text('ASKED.',31,-29,9,'#bac1aa');line(-16,-4,127,-4,'#93a197',2);rect(189,38,29,9,'#dcda9f');ctx.restore()}
function generatedStreet(overview) {
 if (overview) {
  ctx.drawImage(backdrop,-50,-60,1540,700);
 } else {
  // Mirror the office frontage to extend the approach without showing the bike early.
  const frontage = 700;
  const sourceWidth = frontage / 1540 * backdrop.width;
  ctx.drawImage(backdrop,0,0,sourceWidth,backdrop.height,-80-camera,-60,frontage,700);
  ctx.save();
  ctx.translate(carparkOffset-50-camera,0);
  ctx.scale(-1,1);
  ctx.drawImage(backdrop,0,0,sourceWidth,backdrop.height,0,-60,frontage,700);
  ctx.restore();
  const image = bikeWrecked && wreckArt.naturalWidth ? wreckArt : backdrop;
  ctx.drawImage(image,carparkOffset-50-camera,-60,1540,700);
 }
 rect(0,0,W,H,'#071c3022');
 for (let i=0;i<65;i++) {
  const x=(i*79-time*53)%W, y=(i*131+time*205)%H;
  line(x,y,x-5,y+13,'#b2d4e324',1);
 }
}
function drawGrinder(x,y) {
 if (!grinderPose.naturalWidth) return;
 const bob = Math.sin(time*44)*.9;
 const feet=y-31;
 ellipse(x,feet+2,38,8,'#08172266');
 const height=89,width=Math.round(grinderPose.width*height/grinderPose.height);
 ctx.drawImage(grinderPose,x-83,feet-height+bob,width,height);
 glow(x-67,feet-8+bob,26,'#ffb24b33');
}
// Scales are based on head and torso size. The last opaque row is the ground contact.
const crewFallScales=[.9,.82,.75,.86];
const crewFallGround=[[161,157,159,161],[163,161,164,167],[166,160,163,165]];
function drawFallen(enemy,x,age=enemy.dead) {
 const styleRows={bruiser:0,flanker:1,guard:2};
 const row=styleRows[enemy.style];
 const knockedDown=enemy.hp>0&&enemy.knockdown>0;
 const frame=knockedDown?(enemy.knockdown<.25?3:age<.18?0:age<.275?1:2):age<.18?0:age<fallDuration?1:2;
 if(row!==undefined&&enemyCrewFalls.naturalWidth) {
  const cellWidth=enemyCrewFalls.width/4,cellHeight=enemyCrewFalls.height/3;
  ctx.save();
  ctx.translate(x,enemy.y);
  ctx.scale(enemy.face,1);
  const scale=crewFallScales[frame];
  ellipse(-9,3,frame===2?70:41,7,'#08172266');
  ctx.drawImage(enemyCrewFalls,frame*cellWidth,row*cellHeight,cellWidth,cellHeight,
   -117*scale,-crewFallGround[row][frame]*scale,cellWidth*scale,cellHeight*scale);
  ctx.restore();
  return;
 }
 if (!enemyFalls.naturalWidth) {
  drawEnemy({...enemy,action:'hurt'},x,enemy.y);
  return;
 }
 ctx.save();
 ctx.translate(x,enemy.y);
 ctx.scale(enemy.face,1);
 ellipse(-27,3,frame===2?63:38,7,'#08172266');
 ctx.drawImage(enemyFalls,(frame===3?1:frame)*216,(enemy.boss||enemy.style==='charger')?168:0,216,168,-126,-160,216,168);
 ctx.restore();
}
function drawEnemy(enemy,x,y) {
 if (enemy.grinder && grinderPose.naturalWidth) {
  drawGrinder(x,y);
  return;
 }
 if (enemy.grinderBoss && enemy.action!=='hurt') {
  const pose=enemy.phase==='windup'?(enemy.pattern==='rush'?2:0):
   enemy.phase==='swing'?(enemy.pattern==='rush'?3:1):
   enemy.phase==='exposed'?4:null;
  if(pose!==null&&grinderActionPoses.naturalWidth) {
   ctx.save();
   ctx.translate(x,y);
   ctx.scale(enemy.face,1);
   ellipse(0,3,31,8,'#08172266');
   ctx.drawImage(grinderActionPoses,pose*264,0,264,182,-94,-171,264,182);
   ctx.restore();
   return;
  }
  if(!grinderFight.naturalWidth) return;
  const fallbackPose=enemy.phase==='windup'?1:enemy.phase==='swing'?2:0;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(enemy.face,1);
  ellipse(0,3,31,8,'#08172266');
  ctx.drawImage(grinderFight,fallbackPose*264,0,264,182,-94,-171,264,182);
  ctx.restore();
  return;
 }
 if (enemy.ranged && (enemy.aim>0||enemy.burst>0) && enemy.action!=='hurt' && gunPoses.naturalWidth) {
  drawGunPose(1,x,y,enemy.face);
  return;
 }
 if(enemy.boss&&enemy.bossStage===1&&['tell','sequence','recoil'].includes(enemy.phase)&&gunPoses.naturalWidth) {
  drawGunPose(1,x,y,enemy.face);
  return;
 }
 const crewSheet=crewSheets[enemy.style];
 if(crewSheet?.naturalWidth) {
  let frame=0;
  if(enemy.action==='walk') frame=1+Math.floor(enemy.step/3)%2;
  if(enemy.action==='guard') frame=3;
  if(enemy.action==='windup') frame=4;
  if(enemy.action==='punch') frame=5;
  if(enemy.action==='hurt') frame=6;
  const cellWidth=crewSheet.width/4,cellHeight=crewSheet.height/2;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(enemy.face,1);
  ellipse(0,3,31,8,'#08172266');
  ctx.drawImage(crewSheet,frame%4*cellWidth,Math.floor(frame/4)*cellHeight,cellWidth,cellHeight,-81,-166,162,170);
  ctx.restore();
  return;
 }
 if (!enemyReady) {
  person(x,y,enemy.face,enemy.boss?'#986b57':'#66737b',enemy.action,enemy.step,true);
  return;
 }
 let frame=0;
 if (enemy.action==='walk') frame=1+Math.floor(enemy.step/3)%2;
 if (enemy.action==='windup'||enemy.action==='guard') frame=3;
 if (enemy.action==='punch') frame=4;
 if (enemy.action==='hurt') frame=5;
 const cw=enemySheet.width/6, ch=enemySheet.height/2;
 ctx.save();
 ctx.translate(x,y);
 ctx.scale(enemy.face,1);
 ellipse(0,3,31,8,'#08172266');
 const heavy=enemy.boss||enemy.style==='charger';
 ctx.drawImage(enemySheet,frame*cw,heavy?ch:0,cw,ch,-81,heavy?-167:-157,162,170);
 ctx.restore();
}
function street(overview=false){if(backdropReady){generatedStreet(overview);return}city();ctx.save();ctx.translate(-camera,0);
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
 van(1080,356);drawMopedSprite(1420,426);drawMopedSprite(1517,463);bike(842,430,1.05);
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
 if (hero.action === 'dodge'||hero.action==='knife'||isStealth()&&crouched&&!strike) return 7;
 if (hero.action === 'hurt') return 8;
 return 0;
}
function drawHeroPose(frame, sheet=heroPoses) {
 ctx.drawImage(sheet, frame % 6 * poseWidth, Math.floor(frame / 6) * poseHeight,
  poseWidth, poseHeight, -poseOriginX, -poseFloor, poseWidth, poseHeight);
}
function drawGunPose(frame,x,y,face) {
 ctx.save();
 ctx.translate(x,y);
 ctx.scale(face,1);
 ellipse(0,3,31,8,'#08172266');
 ctx.drawImage(gunPoses,frame*216,0,216,184,-83,-174,216,184);
 ctx.restore();
}
function drawHero(x, y) {
 if (!heroPoses.naturalWidth) {
  person(x, y, hero.face, '#6d96ad', hero.action);
  return;
 }
 if(isStealth()&&crouched&&crawlArt.naturalWidth&&['idle','walk','knife'].includes(hero.action)) {
  const cycle=[1,2,0,2];
  const frame=hero.action==='knife'?3:hero.action==='walk'?cycle[Math.floor(hero.walkDistance/strideLength*8)%cycle.length]:0;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(hero.face,1);
  ellipse(0,3,30,7,'#08172266');
  ctx.drawImage(crawlArt,frame%2*180,Math.floor(frame/2)*148,180,148,-82,-140,180,148);
  ctx.restore();
  return;
 }
 if(hero.action==='knife'&&weaponPoses.naturalWidth) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(hero.face,1);
  ctx.drawImage(weaponPoses,0,0,216,184,-82,-174,216,184);
  ctx.restore();
  return;
 }
 if(weaponReady()&&(aimHold>0||reloadTime>0||keys.l)&&['idle','walk'].includes(hero.action)) {
  const sheet=hasAutomatic?weaponPoses:gunPoses;
  if(sheet.naturalWidth&&raidPoses.naturalWidth) {
   const sx=hasAutomatic?216:0;
   const moving=hero.action==='walk';
   ctx.save();
   ctx.translate(x,y);
   ctx.scale(hero.face,1);
   ellipse(0,3,31,8,'#08172266');
   if(moving) {
    const frame=currentHeroPose();
    ctx.drawImage(raidPoses,frame%6*180,Math.floor(frame/6)*172+94,180,78,-78,-70,180,78);
   } else ctx.drawImage(sheet,sx,103,216,81,-82,-71,216,81);
   const recoil=shotTime/(hasAutomatic?.09:.14);
   const reloadDuration=hasAutomatic?1.10:.85;
   const reloadProgress=reloadTime>0?1-reloadTime/reloadDuration:0;
   const reloadDrop=reloadProgress<.18?reloadProgress/.18:
    reloadProgress<.68?1:Math.max(0,(1-reloadProgress)/.32);
   const reloadTilt=reloadTime>0?reloadDrop*.38:0;
   ctx.translate(0,-71+reloadDrop*6);
   ctx.rotate(reloadTilt-recoil*.038);
   ctx.drawImage(sheet,sx,0,216,106,-82-recoil*2,-103,216,106);
   ctx.restore();
   return;
  }
 }
 ctx.save();
 ctx.translate(x, y);
 ctx.scale(hero.face, 1);
 if (hero.inv > 0 && Math.floor(time * 16) % 2 === 0) ctx.globalAlpha = .85;
 ellipse(0, 3, 31, 8, '#07162166');
 const move=strikes[hero.action];
 if(hero.action==='idle'&&mode==='play') ctx.translate(0,Math.sin(time*7)*1.4);
 if(move?.newPose!==undefined&&strikePhase(move,hero.timer)===1&&comboPoses.naturalWidth) {
  ctx.drawImage(comboPoses,move.newPose*180,(mission===2?176:0),180,176,-78,-168,180,176);
 } else {
  drawHeroPose(currentHeroPose(),mission===2&&raidPoses.naturalWidth?raidPoses:heroPoses);
 }
 ctx.restore();
}
function deskScene(){street(true);drawEnemy({face:-1,action:'punch',grinder:true,step:0},831,437);ctx.fillStyle='#0e192580';ctx.fillRect(0,0,W,H);rect(0,0,549,600,'#182c35');rect(33,47,482,262,'#131f2c');rect(41,55,466,245,'#3f5b63');ctx.save();ctx.beginPath();ctx.rect(46,60,456,235);ctx.clip();ctx.translate(-300,-120);street(true);ctx.restore();rect(267,52,10,250,'#172a35');rect(39,184,470,8,'#172a35');rect(31,300,486,12,'#697b78');rect(36,313,475,5,'#0a1d28');glow(160,380,160,'#a5def016');rect(95,322,156,97,'#101e2b');rect(102,329,142,79,'#557c84');for(let i=0;i<8;i++)rect(110,341+i*7,45+(i%3)*21,2,'#b8d5c777');rect(165,419,12,23,'#344f58');rect(144,439,54,5,'#71877e');rect(23,447,496,16,'#a08468');rect(31,463,478,8,'#514e45');rect(44,470,13,130,'#142733');rect(482,470,13,130,'#142733');rect(307,432,28,20,'#d8d4b6');rect(330,435,9,12,'#d8d4b6');rect(319,413,2,12,'#b8d4c542');rect(365,370,58,114,'#11222c');rect(372,377,44,102,'#263a42');
 ctx.save();ctx.beginPath();ctx.rect(280,305,175,142);ctx.clip();if(heroPoses.naturalWidth){ctx.translate(386,520);ctx.scale(-1,1);drawHeroPose(0)}else person(387,520,-1,'#6d96ad');ctx.restore();
 rect(325,432,50,6,'#202f36');rect(348,420,35,10,'#a97659');rect(377,412,18,17,'#7d9eae');rect(23,447,496,16,'#a08468');rect(31,463,478,8,'#514e45');rect(388,490,7,45,'#62777b');text('17:42',58,94,19,'#d4e1bf');text('JUST ONE MORE EMAIL.',56,119,10,'#d4e1bfa0');}
function missionWaves() {return mission===1?carparkWaves:mission===2?worksWaves:towpathWaves}
function activeCover() {
 const room=worksRoom();
 if(!room) return [];
 const run=gunRun();
 if(run) return run.cover[raidAlarm?'alert':'quiet'];
 const cover=room.cover||[];
 if(raidAlarm&&room.id==='dispatch') return [...cover,raidShutter];
 const leader=room.id==='leader'?enemies.find(e=>e.boss):null;
 if(leader?.bossStage>=1) return [...cover,{...pumpPartition,drop:leader.bossStage===1&&leader.phase==='transition'?Math.max(0,leader.phaseTime/.85)*80:0}];
 return cover;
}
function arenaDepth() {return missionWaves()[wave-1]?.depth||[432,558]}
function readCheckpoint() {
 try {
  const saved=JSON.parse(localStorage.getItem(saveKey));
  if(saved&&Object.hasOwn(checkpoints,saved.id)&&Number.isSafeInteger(saved.score)&&saved.score>=0) {
   const maxSection=(gunRuns[saved.id]?.sections.length||1)-1;
   const section=Number.isInteger(saved.section)?Math.max(0,Math.min(maxSection,saved.section)):0;
   return {id:saved.id,score:saved.score,alarm:saved.alarm===true,roofAlert:saved.roofAlert===true,section};
  }
 } catch {}
 return null;
}
function readBestScore() {
 try {
  const saved=Number(localStorage.getItem('lockBest'));
  return Number.isSafeInteger(saved)&&saved>=0?saved:0;
 } catch {
  return 0;
 }
}
function saveCheckpoint(id) {
 checkpoint={id,score,alarm:raidAlarm,roofAlert,section:gunLeg()?gunSection:0};
 checkpointNotice=time+2.1;
 try {localStorage.setItem(saveKey,JSON.stringify(checkpoint))} catch {}
}
function clearCheckpoint() {
 checkpoint=null;
 try {localStorage.removeItem(saveKey)} catch {}
}
function objective() {
 if(mission===2) {
  const room=worksRoom();
  if(room.id==='workshop') {
   if(workshopStep===2&&enemies.some(e=>e.hp>0)) return 'THE CREW HAS BLOCKED THE EXIT';
   return workshopStops[workshopStep].objective;
  }
  if(room.id==='leader') {
   const leader=enemies.find(e=>e.boss&&e.hp>0);
   if(leader?.phase==='open') return 'COUNTER NOW  ·  THE LEADER IS OPEN';
   if(leader?.bossStage===2) return leader.steamActive?'STEAM VENTING  ·  CLEAR THE LOWER LANE':'WATCH THE STEAM  ·  DODGE BOTH CHARGES';
   return leader?.bossStage===1?'USE THE STEEL PARTITION  ·  CLOSE IN AFTER THE BURST':'READ THE WINDUP  ·  DODGE AND COUNTER';
  }
  if(room.stealth) {
   if(passcard) return alerted?'PICK UP THE PASS  ·  CLEAR THE GUARDS':'PICK UP THE DISPATCH PASS';
   if(room.id==='dispatch'&&!hasCard) return alerted?'ALARM  ·  GET THE PASS AND CLEAR THE GUARDS':'GET THE PASS FROM THE MARKED GUARD';
   return alerted?'ALARM  ·  CLEAR THE GUARDS TO EXIT':'STAY LOW  ·  MAKE IT TO THE EXIT';
  }
  if(room.automatic&&!hasAutomatic) return 'PICK UP THE AUTOMATIC';
  const leg=gunLeg();
  if(gunExitTime>0) return 'OPENING THE GATE';
  if(leg.backup&&gunBeat===0) return 'LOADING DOCKS  ·  FIGHT THROUGH THE CREW';
  if(leg.backup&&gunBeat===1) {
   return mobileControls?'BACKUP ARRIVING  ·  SHOOT OR KEEP FIGHTING':'BACKUP ARRIVING  ·  L TO SHOOT';
  }
  if(enemies.every(e=>e.hp<=0)) return gunSection===gunRun().sections.length-1?'WALK TO THE GATE SWITCH  ›':'CLEAR  ·  KEEP MOVING  ›';
  return leg.label+'  ·  '+(gunSection===0?(mobileControls?'FIRE  ·  RELOAD  ·  DODGE':'L FIRE  ·  R RELOAD  ·  SPACE DODGE'):'CLEAR THE WAY');
 }
 if(mission===3) {
  if(towpathKey) return 'PICK UP THE BAY 3 KEY';
  return wave===1?'CUT ALONG THE TOWPATH ON FOOT':'DODGE BACK  ·  PUNISH THE RIDER’S CHARGE';
 }
 if (wave<carparkWaves.length) return waveCleared()?'GO  ›':'FIGHT YOUR WAY TO THE MOTORBIKE';
 const boss=enemies.find(enemy=>enemy.grinderBoss&&enemy.hp>0);
 if (boss?.phase==='windup') return boss.pattern==='rush'?dodgeLabel()+'  ·  DODGE THE RUSH LATE':'SWEEP  ·  STEP OUT OF THE MARKED LANE';
 if (boss?.phase==='exposed') return counterLabel()+'  ·  COUNTER NOW';
 return bikeWrecked ? 'BAIT THE SWING, DODGE, THEN COUNTER' : 'GET TO THE MOTORBIKE';
}
function drawPlayHint(label,top,size,color) {
 ctx.font='bold '+size+'px monospace';
 const width=Math.ceil(ctx.measureText(label).width)+24;
 rect((W-width)/2,top,width,size+11,'#0a1723e8');
 text(label,W/2,top+size+3,size,color,'center');
}
function hud() {
 rect(24,22,231,66,'#0a1b26dc');
 rect(25,23,3,64,C.lime);
 text('DAVE',41,45,15);
 rect(41,57,193,11,'#34484a');
 rect(42,58,191*hero.hp/100,9,C.lime);
 text('HP',42,80,8,'#96aa9e');
 text(String(score).padStart(6,'0'),W/2,46,23,'#eef0d3','center');
 text('HIGH SCORE  '+String(Math.max(score,bestScore)).padStart(6,'0'),W/2,65,9,'#9bad9e','center');
 rect(840,22,236,66,'#0a1b26dc');
 const location=mission===1?'01  WOLVERHAMPTON CAR PARK':
  mission===3?(wave===1?'02  CANAL TOWPATH':'02  UNDER THE BRIDGE'):
  '03  '+worksRoom().label;
 text(location,856,45,12,'#e8edde');
 const progress=mission===1
  ? (wave<carparkWaves.length ? 'CREW DOWN  '+defeated+' / '+carparkCrewSize : bikeWrecked ? 'MOTORBIKE WRECKED' : 'LOCK UNDER ATTACK')
  : (isStealth()?stealthStatus():isArmed()?(!weaponReady()?(gunLeg()?.backup?'HAND-TO-HAND':'COLLECT WEAPON'):reloadTime>0?'RELOADING…':'AMMO  '+ammo+' / '+magazine()):'HAND-TO-HAND');
 text(progress,856,68,11,bikeWrecked&&mission===1||progress==='IN SIGHT'||alerted?C.orange:C.lime);
 if(gunLeg()) {
  for(let i=0;i<gunRun().sections.length;i++) rect(1012+i*16,61,10,5,i<=gunSection?C.lime:'#456269');
  if(coverFeedback>0) text('COVER BLOCKED THE SHOT',hero.x-camera,hero.y+23,10,'#f6db9b','center');
 }
 if(mission===2&&['stock','dispatch','armory'].includes(worksRoom().id)) {
  text(raidAlarm?'SECURITY  ·  ALERT':'SECURITY  ·  QUIET',856,83,8,raidAlarm?C.orange:'#a1b8b7');
 }
 if (combo>1&&comboTimer>0) text(combo+' HITS',1048,143,28,C.lime,'right');
 if (mode==='play') {
  if(checkpointNotice>time) {
   rect(W/2-96,26,192,27,'#10242aee');
   text('CHECKPOINT SAVED',W/2,44,12,C.lime,'center');
  }
  const label=objective();
  drawPlayHint(label,86,mobileControls?19:14,C.lime);
  if(isStealth()) {
   const hint=mobileControls?'CROUCH  ·  USE COVER  ·  KNIFE FROM BEHIND':'C  CROUCH  ·  USE COVER  ·  X  TAKEDOWN';
   drawPlayHint(hint,mobileControls?119:115,mobileControls?17:12,'#dce9e5');
  }
  if(mission===1&&wave===1) {
   const hint=mobileControls?'KICK A GUARD  ·  THEN PUNCH TO THROW':'K TO BREAK GUARD  ·  J TO THROW';
   drawPlayHint(hint,mobileControls?119:115,mobileControls?17:12,'#dce9e5');
  }
 }
}
const intro = {
 lines:[
  ['17:42 · WOLVERHAMPTON','Dave opens a photo to send to Mick. They took it the night the BMW finally turned over.'],
  ['MICK · LAST SUMMER','That’s your half of the garage back. My kettle stays where it is.'],
  ['DAVE · THE OFFICE','A van and two mopeds. What are they doing here?'],
  ['THE CAR PARK','Sparks jump from the BMW’s front wheel. Someone is cutting the lock.'],
  ['DAVE','That’s my bike.'],
 ],
 shots:[{memory:0},{memory:1},{intro:1},{intro:2},{intro:3}],
 button:'GET OUTSIDE',
 end:()=>{clearCheckpoint();startGame(1)},
};
const wreck = {
 lines:[['17:46 · THE CAR PARK','The grinder catches. The BMW’s front wheel folds. Dave hears the tank hit the concrete.']],
 art:[0],
 button:'FACE THE GRINDER',
 end:()=>{
  const boss=enemies.find(enemy=>enemy.grinder);
  boss.grinder=false;
  boss.grinderBoss=true;
  boss.phase='hunt';
  hero.inv=.5;
  mode='play';
 },
};
const getaway = {
 lines:[['17:51 · THE CAR PARK EXIT','Two mopeds follow the white van out. Dave catches a black wolf painted on the van.']],
 button:'SKIP',
 end:()=>startCutscene(tattooClue),
};
const tattooClue={
 lines:[
  ['17:52 · THE CAR PARK','Dave sees the wolf from the van again, tattooed on the grinder’s wrist. Black Wolves.'],
  ['DAVE','That scooter’s headed for the canal bridge. There’s a footpath down from here.'],
  ['17:55 · THE CANAL STEPS','Dave runs down the steps on foot. The rider has to stop at the towpath bollards.'],
 ],
 art:[1,1,null],button:'TAKE THE STEPS',end:()=>enterCheckpoint('towpath'),
};
const underBridge={
 lines:[['18:01 · THE TOWPATH','The bollards won’t let the moped through. The rider leaves it by the fence and waits for Dave under the bridge.']],
 room:1,button:'FACE THE RIDER',end:()=>enterCheckpoint('bridge'),
};
const aftermath = {
 lines:[
  ['18:03 · THE RAILWAY BRIDGE','A brass key lies beside the rider. Its tag reads BAY 3.'],
  ['DAVE','Bay 3. I’m taking this home. Mick will know the works.'],
  ['20:08 · DAVE’S ARMOURY','The bookcase swings open. An RAF roundel is still pinned above his old training photo.'],
  ['20:11 · GETTING READY','Dave pulls on his orange hoodie and his red and white woolly hat. Red pompom and all.'],
  ['MICK · ON THE PHONE','Bay 3. Dispatch is through receiving. Dave, we can fix the bike again. You don’t have to do this.'],
  ['DAVE','I saw a rack of stripped bikes on the van. I’m going to find out who sent it.'],
  ['20:13 · OUTSIDE DAVE’S TERRACE','The equipment cases go into the back of his Citroën C4 Picasso. The boot shuts.'],
  ['20:42 · BAY 3','Dave parks the Picasso. He spots movement on the roof and takes the long case out of the boot.'],
 ],
 art:[null,null,4,5,null,null,6,7],
 button:'LOOK THROUGH THE SCOPE',
 end:()=>enterCheckpoint('scope'),
};
const workshopDoor={
 lines:[
  ['20:47 · BAY 3','Dave hits the shutter switch. The leader cuts the power mid-open and Dave loses his pistol sliding underneath.'],
  ['DAVE','If they stripped bikes here, they kept records. I want those frame numbers.'],
 ],
 room:2,button:'ENTER THE WORKSHOP',end:()=>enterCheckpoint('workshop'),
};
const roofClear={
 get lines(){return roofAlert?[
  ['RADIO · THE LOADING YARD','“Someone’s outside. Get another pair of eyes on the vehicle gate.”'],
  ['DAVE','They heard that. The loading yard’s still my way in.'],
 ]:[['20:44 · THE LOADING YARD','The roof goes quiet. Dave leaves the long gun in the Picasso and heads for the Bay 3 door.']]},
 art:[3],button:'ENTER THE LOADING YARD',end:()=>enterCheckpoint('yard'),
};
const receiving={
 lines:[['20:51 · RECEIVING','Dave crouches by the parts rack. Wait for the guards to turn, then cross between cover and keep out of sight.']],
 room:4,button:'ENTER RECEIVING',end:()=>enterCheckpoint('stock'),
};
const dispatch={
 get lines(){return raidAlarm?[
  ['RADIO · DISPATCH','He’s through receiving. Drop the lower shutter and put someone on the pass.'],
  ['DAVE','They know I’m here. I’ll take the upper aisle.'],
 ]:[
  ['BEHIND THE DISPATCH DOOR','“Boss is in the pump hall. Keep his automatic ready. And get those frames on the next van.”'],
  ['DAVE','The guard with the pass is still doing his rounds.'],
 ]},
 room:5,button:'ENTER DISPATCH',end:()=>enterCheckpoint('dispatch'),
};
const stores={
 get lines(){return [[
  '21:01 · LOCKED STORES',
  raidAlarm?'The alarm reaches the cage. An extra guard takes up position inside the cage.':
   'The pass opens the cage. There’s an automatic by the door. The Wolves inside haven’t heard the alarm.',
 ]] },
 room:6,button:'ENTER THE STORES',end:()=>enterCheckpoint('armory'),
};
const showdown = {
 lines:[
  ['21:08 · THE PUMP HALL','The leader slams a steel gate between Dave and the automatic. Dave steps into the pump hall empty-handed.'],
  ['BLACK WOLVES LEADER','Your BMW was one line on a list. You want to see the rest?'],
  ['DAVE','Leave it where it is.'],
 ],
 room:7,button:'FIGHT THE LEADER',end:()=>enterCheckpoint('leader'),
};
const epilogue={
 lines:[
  ['05:58 · WOLVERHAMPTON','By dawn, the list is with the police. Several owners will get a call about their bikes.'],
  ['MICK','Tank’s gone. Frame might be all right. Remember what we said the first time?'],
  ['DAVE','Put the kettle on.'],
 ],
 shots:[{memory:3},{memory:3},{memory:3}],
 button:'FINISH',end:()=>endGame(true),
};
const roomExit={scope:roofClear,yard:workshopDoor,workshop:receiving,stock:dispatch,dispatch:stores,armory:showdown};
let sceneStartedAt=0;
function startCutscene(scene) {
 clearInputs();
 cutscene=scene;
 sceneStep=0;
 sceneStartedAt=time;
 mode='cutscene';
 if(scene===epilogue) soundtrackCue('dawn');
 else tone(320,.08,'sine',.025);
 canvas.focus();
}
function beginIntro() {
 roofAlert=false;
 mission=1;
 camera=0;
 bikeWrecked=false;
 hero.action='idle';
 hero.face=1;
 startCutscene(intro);
}
function next() {
 if (mode==='title') {if(checkpoint) resumeCheckpoint();else beginIntro()}
 else if (mode==='cutscene') {
  if (sceneStep===cutscene.lines.length-1) cutscene.end();
  else {
   sceneStep++;
   sceneStartedAt=time;
   tone(320,.08,'sine',.025);
  }
 } else if (mode==='play'&&isScoped()&&roofAlert&&!scope.done) startCutscene(roofClear);
 else if (mode==='pause') togglePause();
 else if (mode==='win') beginIntro();
 else if (mode==='lost') retryMission();
}
function spawnWave() {
 const plan=missionWaves()[wave++];
 spawnCrew(plan);
}
function spawnCrew(plan) {
 const grinder=mission===1&&wave===carparkWaves.length;
 const boss=plan.id==='leader';
 const rider=mission===3&&wave===2;
 const extra=raidAlarm&&plan.id==='dispatch'?[[955,466,'charger']]:[];
 const positions=[...plan.positions,...extra];
 positions.forEach(([x,y,role],i)=>{
  const style=boss?'leader':role||'bruiser';
  const ranged=plan.ranged?.includes(i)||raidAlarm&&plan.id==='dispatch'&&i===2;
  const hp=boss?390:grinder?174:rider?150:ranged?68:enemyStyles[style].hp;
  enemies.push({x,y,hp,maxHp:hp,grinder,boss,rider,ranged,style,automatic:plan.automatic&&ranged,
   phase:'stalk',bossStage:0,phaseTime:0,
   patrol:plan.stealth?(plan.routes[i]||[Math.max(238,x-85),Math.min(973,x+92)]):null,
   seen:0,patrolHold:i%2?.55:0,noticed:false,card:i===plan.card,
   flankSide:i%2?1:-1,guardBroken:0,attackPhase:'approach',swingCount:0,
   aim:0,face:-1,action:'idle',timer:0,cool:.65+i*.21,step:0,hit:0,dead:0,mopedFrame:i%2+1,ride:plan.mopeds&&i<2?.65:0});
 });
}
function startGunSection(index,resuming=false) {
 gunSection=index;
 const leg=gunLeg();
 const onAlert=worksRoom().id==='yard'?roofAlert:raidAlarm;
 const threats=onAlert&&leg.alert?[...leg.threats,...leg.alert]:leg.threats;
 gunBeat=0;
 spawnGunThreats(leg,threats);
 if(resuming) {
  hero.x=leg.start;
  camera=Math.max(0,Math.min(gunRun().width-W,hero.x-350));
  if(worksRoom().automatic&&index>0) hasAutomatic=true;
  ammo=magazine();
 }
}
function spawnGunThreats(leg,threats) {
 for(const [i,[x,y,role]] of threats.entries()) {
  const ranged=role==='pistol'||role==='automatic';
  const style=ranged?'bruiser':role==='rusher'?'charger':role;
  const hp=ranged?68:enemyStyles[style].hp;
  enemies.push({x,y,hp,maxHp:hp,ranged,style,automatic:role==='automatic',sectorStart:leg.start,sectorEnd:leg.gate,
   face:-1,action:'idle',timer:0,cool:.84+i*.29,attackPhase:'approach',phase:'stalk',step:0,hit:0,dead:0,
   rusher:role==='rusher',guardBroken:0,flankSide:i%2?1:-1,swingCount:0,aim:0,burst:0});
 }
}
function updateLoadingDocks(leg) {
 if(!leg?.backup) return;
 const crew=enemies.filter(enemy=>enemy.sectorEnd===leg.gate);
 if(gunBeat===0&&(hero.x>=leg.start+220||crew.some(enemy=>enemy.hp<=enemy.maxHp*.65))) {
  gunBeat=1;
  spawnGunThreats(leg,leg.backup);
  floaters.push({x:hero.x,y:hero.y-188,text:'ARMED BACKUP',life:1.15,color:C.orange});
 } else if(gunBeat===1&&(reloadTime>0||hero.x>=leg.gate-270||crew.every(enemy=>enemy.hp<=0))) {
  gunBeat=2;
  spawnGunThreats(leg,leg.rush);
 }
}
function startGame(chapter,firstWave=1,startingScore=0,alarmAtEntry=false,roofAlertAtEntry=false,section=0) {
 clearInputs();
 mission=chapter;
 workshopStep=0;
 aimHold=0;
 lockedTarget=null;
 Object.assign(hero,{x:chapter===1?230:155,y:chapter===3&&firstWave===2?488:478,hp:100,action:'idle',face:1,timer:0,walkDistance:0,inv:1,cool:0,evadeCooldown:0,kickStreak:0,kickWindow:0,chain:0,chainTime:0,buffer:null,connected:false,dodgeTarget:null,dodgePerfect:false});
 hero.struck.clear();
 hero.knifeTarget=null;
 camera=0;
 score=startingScore;
 combo=0;
 comboTimer=0;
 wave=firstWave-1;
 towpathKey=null;
 checkpointNotice=0;
 defeated=0;
 bikeWrecked=false;
 shake=0;
 hitStop=0;
 damageFlash=0;
 impactBursts=[];
 enemies=[];
 parkedMopeds=[];
 particles=[];
 floaters=[];
 ammo=magazineSize;
 shotTime=0;
 reloadTime=0;
 fireCooldown=fireBuffer=coverFeedback=0;
 tracers=[];
 projectiles=[];
 mode='play';
 raidAlarm=chapter===2&&alarmAtEntry;
 roofAlert=chapter===2&&roofAlertAtEntry;
 gunSection=0;
 gunExitTime=0;
 alerted=raidAlarm&&worksWaves[firstWave-1]?.id==='dispatch';
 spawnWave();
 if(worksRoom()?.stealth) soundtrackCue(alerted?'alarm':'patrol');
 crouched=isStealth()&&!alerted;
 passcard=null;
 hasCard=false;
 hasAutomatic=false;
 if(gunRun()) startGunSection(section,true);
 scopePointer=null;
 scope=isScoped()?newScope():null;
 canvas.focus();
}
function enterCheckpoint(id) {
 const {chapter,wave:firstWave}=checkpoints[id];
 const alarm=raidAlarm;
 startGame(chapter,firstWave,score,alarm,roofAlert);
 saveCheckpoint(id);
}
function resumeCheckpoint() {
 if(!checkpoint) {startGame(1);return}
 const {chapter,wave:firstWave}=checkpoints[checkpoint.id];
 startGame(chapter,firstWave,checkpoint.score,checkpoint.alarm,checkpoint.roofAlert,checkpoint.section);
 if(checkpoint.id==='dawn') startCutscene(epilogue);
}
function retryMission() {
 if(checkpoint&&checkpoints[checkpoint.id].chapter===mission) resumeCheckpoint();
 else startGame(mission);
}
function hitParticles(x,y,color,n=10){for(let i=0;i<n;i++)particles.push({x,y,vx:(Math.random()-.5)*350,vy:-Math.random()*230,life:.2+Math.random()*.25,color})}
function attack(input) {
 if (mode!=='play'||isScoped()||hero.action==='hurt') return;
 const activeStrike=strikes[hero.action];
 const hitCancel=activeStrike&&hero.connected&&hero.timer<=activeStrike.recovery+.045;
 if(hero.action==='dodge'&&hero.timer>0) {
  hero.buffer=input;
  return;
 }
 if(activeStrike&&hero.timer>0&&!hitCancel) {
  hero.buffer=input;
  return;
 }
 if(hero.cool>0&&!hitCancel) {
  hero.buffer=input;
  return;
 }
 const linked=hero.chainTime>0&&hero.connected;
 let kind=input;
 if(input==='punch'&&linked) {
  if(hero.chain===1) kind='cross';
  if(hero.chain===2) kind='hook';
 }
 if(input==='kick'&&linked&&hero.chain>0) kind='finisher';
 const strike=strikes[kind];
 const dx=moveX();
 if(dx) hero.face=dx;
 const grab=input==='punch'&&openingBrawl()?throwTarget(dx):null;
 if(grab) {
  hero.kickStreak=0;
  hero.kickWindow=0;
  throwFighter(grab);
  return;
 }
 if(openingBrawl()) {
  hero.kickStreak=kind==='kick'?(hero.kickWindow>0?hero.kickStreak+1:1):0;
  hero.kickWindow=kind==='kick'?1.4:0;
 }
 hero.action=kind;
 hero.chain=kind==='punch'?1:kind==='cross'?2:0;
 hero.chainTime=.64;
 hero.connected=false;
 hero.timer=strike.duration;
 hero.cool=strike.cooldown;
 hero.buffer=null;
 hero.struck.clear();
 tone(strike.heavy?109:170,.08,'triangle',.045);
}
function openingBrawl() {
 return mission===1&&wave<carparkWaves.length;
}
function waveCleared() {
 return enemies.every(enemy=>enemy.hp<=0&&enemy.dead>=fallDuration+.12);
}
const knockdownDuration=1.25;
function throwTarget(direction=moveX()) {
 let closest=null;
 let best=Infinity;
 for(const enemy of enemies) {
  if(enemy.hp<=0||enemy.knockdown||enemy.ride||!(enemy.counterOpen>0||enemy.guardBroken>0)) continue;
  const dx=enemy.x-hero.x,dy=enemy.y-hero.y;
  if(Math.abs(dx)>85||Math.abs(dy)>30||(direction&&dx*direction<0)) continue;
  const distance=Math.hypot(dx,dy);
  if(distance<best) {
   best=distance;
   closest=enemy;
  }
 }
 return closest;
}
function throwFighter(enemy) {
 hero.face=Math.sign(enemy.x-hero.x)||hero.face;
 hero.action='hook';
 hero.timer=strikes.hook.duration;
 hero.cool=strikes.hook.cooldown;
 hero.buffer=null;
 hero.connected=false;
 hero.chain=0;
 hero.struck.clear();
 for(const fighter of enemies) hero.struck.add(fighter);
 damageEnemy(enemy,22,82,enemy.x,enemy.y-90);
 enemy.face=-hero.face;
 enemy.counterOpen=0;
 enemy.guardBroken=0;
 enemy.knockdown=knockdownDuration;
 enemy.throwDirection=hero.face;
 enemy.knockback=hero.face*410;
 impactAt(enemy.x,enemy.y-90,8,C.lime);
 floaters.push({x:enemy.x,y:enemy.y-154,text:'THROW',life:.65,color:C.lime});
 score+=150;
}
function resolveAttack(strike) {
 const [near,top,far,bottom]=strike.box;
 const left=hero.x+(hero.face===1?near:-far);
 const right=hero.x+(hero.face===1?far:-near);
 const loneKick=openingBrawl()&&strike===strikes.kick;
 if(loneKick&&hero.struck.size) return;
 const candidates=loneKick?[...enemies].sort((a,b)=>
  (Math.abs(a.y-hero.y)*2+Math.abs(a.x-hero.x))-(Math.abs(b.y-hero.y)*2+Math.abs(b.x-hero.x))):enemies;
 for(const enemy of candidates) {
  const depth=Math.abs(enemy.y-hero.y);
  const laneTolerance=openingBrawl()&&strike===strikes.punch?40:34;
  if(enemy.hp<=0||enemy.knockdown>0||hero.struck.has(enemy)||depth>laneTolerance) continue;
  const hitLeft=Math.max(left,enemy.x-24),hitRight=Math.min(right,enemy.x+24);
  const hitTop=Math.max(hero.y+top,enemy.y-144),hitBottom=Math.min(hero.y+bottom,enemy.y-55);
  if(hitLeft>=hitRight||hitTop>=hitBottom) continue;
  const impactX=(hitLeft+hitRight)/2,impactY=(hitTop+hitBottom)/2;
  hero.struck.add(enemy);
  const kick=strike===strikes.kick||strike===strikes.finisher;
  const frontal=enemy.face===-hero.face;
  const canBrace=openingBrawl()&&enemy.ride<=0&&enemy.attackPhase==='approach';
  const braced=canBrace&&enemy.braceTime>0&&frontal;
  const guarding=enemy.style==='guard'&&enemy.action==='guard'&&frontal&&enemy.guardBroken<=0;
  const grinderGuard=enemy.grinderBoss&&enemy.phase!=='exposed';
  const leaderGuard=enemy.boss&&enemy.phase!=='open';
  if(loneKick&&hero.kickStreak>=3&&frontal&&enemy.ride<=0&&!enemy.counterOpen&&
   (enemy.attackPhase==='approach'||enemy.attackPhase==='windup')) {
   if(!enemies.some(other=>other!==enemy&&other.hp>0&&other.attackPhase==='windup')) {
    enemy.kickReply=true;
    enemy.attackPhase='windup';
    enemy.action='windup';
    enemy.timer=.32;
   }
   impactAt(impactX,impactY,3,'#f7c87e');
   floaters.push({x:impactX,y:impactY-26,text:'KICK READ  ·  MIX IT UP',life:.82,color:'#f7c87e'});
   tone(280,.1,'triangle',.055);
   return;
  }
  const riderGuard=enemy.rider&&enemy.attackPhase==='windup'&&enemy.face===-hero.face;
  if(grinderGuard||leaderGuard||riderGuard||guarding&&!strike.heavy||braced&&!kick) {
   impactAt(impactX,impactY,2,'#b5d3eb');
   floaters.push({x:impactX,y:impactY-25,text:braced?'KICK TO BREAK':'BLOCK',life:.5,color:'#b5d3eb'});
   tone(310,.09,'triangle',.04);
   if(loneKick) return;
   continue;
  }
  const guardBreak=guarding||braced;
  const throwOpening=openingBrawl()&&guardBreak;
  if(guardBreak) enemy.guardBroken=throwOpening?1.45:1.2;
  if(canBrace) {
   if(kick||!frontal) {
    enemy.punchCount=0;
    enemy.punchWindow=0;
    enemy.braceTime=0;
   } else {
    enemy.punchCount=enemy.punchWindow>0?enemy.punchCount+1:1;
    enemy.punchWindow=.95;
    if(enemy.punchCount>=2) enemy.braceTime=1.10;
   }
  }
  const riderCounter=enemy.rider&&enemy.attackPhase==='recover';
  const dodgeCounter=enemy.counterOpen>0;
  if(isStealth()&&!alerted) raiseAlarm();
  const damage=strike.damage+(riderCounter?12:0)+(dodgeCounter?Math.round(strike.damage*.35):0);
  const knockback=throwOpening?8:strike.knockback+(dodgeCounter?16:0);
  damageEnemy(enemy,damage,knockback,impactX,impactY);
  if(throwOpening) enemy.cool=Math.max(enemy.cool,.58);
  if(openingBrawl()&&!throwOpening&&enemy.hp>0&&(strike===strikes.hook||strike===strikes.finisher||dodgeCounter&&strike.heavy)) {
   enemy.knockdown=knockdownDuration;
   enemy.face=-hero.face;
   enemy.braceTime=0;
   enemy.punchWindow=0;
   enemy.knockback=hero.face*260;
  }
  if(dodgeCounter) {
   enemy.counterOpen=0;
   score+=125;
  }
  hero.connected=true;
  hero.chainTime=.62;
  combo++;
  comboTimer=2.2;
  score+=strike.points;
  impactAt(impactX,impactY,strike.impact+(dodgeCounter?2:0),dodgeCounter?C.lime:guardBreak?'#d2eafb':'#ffd49a');
  if(dodgeCounter||enemy.grinderBoss||riderCounter||guardBreak||strike.heavy) {
   const label=dodgeCounter||enemy.grinderBoss||riderCounter?'COUNTER!':guardBreak?'GUARD BREAK':hero.action==='finisher'?'FINISHER':'THWACK!';
   floaters.push({x:impactX,y:impactY-28,text:label,life:.58,color:enemy.grinderBoss||dodgeCounter?C.lime:'#f7e5b9'});
  }
  tone(strike.heavy?63:103,strike.heavy?.16:.10,strike.heavy?'sawtooth':'square',.06);
  if(loneKick) return;
 }
}
function impactAt(x,y,power,color) {
 impactBursts.push({x,y,power,color,life:.23});
 shake=Math.max(shake,power);
 hitStop=Math.max(hitStop,power>=8?.066:power>=4?.042:.025);
}
function moveX() {return Number(Boolean(keys.ArrowRight||keys.d))-Number(Boolean(keys.ArrowLeft||keys.a))}
function moveY() {return Number(Boolean(keys.ArrowDown||keys.s))-Number(Boolean(keys.ArrowUp||keys.w))}
function damageEnemy(enemy,damage,knockback,x,y) {
 if(enemy.ride>0) dismount(enemy);
 const phaseFloor=enemy.boss&&enemy.bossStage<2?enemy.maxHp*(2-enemy.bossStage)/3:0;
 enemy.hp=Math.max(phaseFloor,enemy.hp-damage);
 enemy.knockback=hero.face*knockback/.22;
 enemy.hit=.20;
 enemy.attackPhase='approach';
 enemy.kickReply=false;
 enemy.cool=Math.max(enemy.cool,.28);
 enemy.action='hurt';
 enemy.aim=0;
 enemy.burst=0;
 hitParticles(x,y,C.orange,13);
 if(enemy.hp<=0) {
  enemy.face=-hero.face;
  if(enemy.card) {
   const x=Math.min(982,Math.max(104,enemy.x));
   const cover=activeCover().find(c=>x>=c.left-12&&x<=c.right+12&&Math.abs(enemy.y-c.y)<=19);
   passcard={x:cover?cover.right+23:x,y:enemy.y};
  }
  defeated++;
  score+=400;
  hitParticles(x,y,C.lime,17);
 }
}
function dodge() {
 if(mode!=='play'||isScoped()||hero.action==='hurt'||hero.action==='dodge') return;
 const boss=enemies.find(e=>e.grinderBoss&&e.hp>0&&e.phase==='windup'&&e.pattern==='rush'&&e.phaseTime<=.26&&
  Math.abs(e.x-hero.x)<230&&Math.abs(e.y-hero.y)<75);
 const strike=strikes[hero.action];
 const cancelWindow=strike&&hero.timer<=strike.recovery+.055;
 if(hero.evadeCooldown>0&&!boss&&!cancelWindow) return;
 const threat=enemies.filter(enemy=>{
  if(enemy.hp<=0||enemy.ranged||enemy.boss||enemy.grinderBoss||enemy.grinder||enemy.ride>0||enemy.attackPhase!=='windup') return false;
  const style=enemyStyles[enemy.style]||enemyStyles.bruiser;
  return enemy.timer<=Math.min(.20,(enemy.kickReply?.32:style.windup)*.52)&&Math.abs(enemy.x-hero.x)<=style.reach+58&&Math.abs(enemy.y-hero.y)<=style.depth+20;
 }).sort((a,b)=>a.timer-b.timer)[0];
 if(isStealth()) crouched=false;
 shotTime=0;
 const dx=moveX(),dy=moveY(),length=Math.hypot(dx,dy)||1;
 hero.dodgeDirection=dx||dy?dx/length:hero.face;
 hero.dodgeLane=dy/length;
 hero.dodgeSpeed=440;
 if(boss) {
  boss.dodged=true;
  hero.dodgeSpeed=575;
  hero.dodgeLane=0;
  hero.dodgeDirection=Math.sign(boss.x-hero.x)||hero.face;
 }
 hero.dodgeTarget=threat||null;
 hero.dodgePerfect=Boolean(threat);
 hero.buffer=null;
 hero.chain=0;
 hero.connected=false;
 hero.action='dodge';
 hero.timer=.27;
 hero.cool=0;
 hero.evadeCooldown=boss?.28:.48;
 hero.inv=Math.max(hero.inv,.38);
 tone(210,.13,'sine',.03);
}
function reload() {
 if(mode!=='play') return;
 if(isScoped()) {
  if(scope.mag<4&&!scope.reload&&!scope.done) scope.reload=1;
  return;
 }
 if(!weaponReady()||ammo===magazine()||reloadTime>0) return;
 reloadTime=hasAutomatic?1.10:.85;
 tone(230,.08,'triangle',.035);
}
function coverBetween(start,end,lane) {
 const forward=end>start;
 let nearest;
 for(const cover of activeCover()) {
  if(Math.abs(lane-cover.y)>21||cover.drop>24) continue;
  const edge=forward?cover.left:cover.right;
  if(forward?(end<cover.left||start>=cover.right):(end>cover.right||start<=cover.left)) continue;
  const stop=forward?Math.max(start,edge):Math.min(start,edge);
  if(nearest===undefined||Math.abs(stop-start)<Math.abs(nearest-start)) nearest=stop;
 }
 return nearest;
}
function blockedPosition(x,y) {
 return activeCover().some(c=>!(c.drop>24)&&x>c.left-12&&x<c.right+12&&Math.abs(y-c.y)<18);
}
function slideAroundCover(oldX,oldY,x,y,minY,maxY) {
 // Resolve each axis independently. At an edge, steer around the nearest corner.
 if(blockedPosition(x,y)) {
  if(!blockedPosition(oldX,y)&&Math.abs(y-oldY)>.01) return [oldX,y];
  const obstacle=activeCover().find(c=>!(c.drop>24)&&x>c.left-12&&x<c.right+12&&Math.abs(y-c.y)<18);
  if(obstacle&&Math.abs(x-oldX)>.01&&Math.abs(y-obstacle.y)>4) {
   const side=y>=obstacle.y?1:-1;
   const slide=Math.max(minY,Math.min(maxY,oldY+side*Math.abs(x-oldX)*.74));
   if(!blockedPosition(oldX,slide)) return [oldX,slide];
  }
  if(!blockedPosition(x,oldY)) return [x,oldY];
  return [oldX,oldY];
 }
 return [x,y];
}
function slideGuardAroundCover(oldX,oldY,x,y,minY,maxY) {
 if(!blockedPosition(x,y)) return [x,y];
 const obstacle=activeCover().find(c=>!(c.drop>24)&&x>c.left-12&&x<c.right+12&&Math.abs(y-c.y)<18);
 if(obstacle&&Math.abs(x-oldX)>.01) {
  const side=y>=obstacle.y?1:-1;
  const step=Math.max(1.5,Math.abs(x-oldX)*.74);
  return [oldX,Math.max(minY,Math.min(maxY,oldY+side*step))];
 }
 return slideAroundCover(oldX,oldY,x,y,minY,maxY);
}
function gunTarget() {
 if(!weaponReady()) return;
 const visible=(enemy,depth)=>{
  const distance=(enemy.x-hero.x)*hero.face;
  return enemy.hp>0&&distance>12&&distance<620&&Math.abs(enemy.y-hero.y)<=depth&&
   coverBetween(hero.x,enemy.x,hero.y)===undefined;
 };
 if(lockedTarget&&enemies.includes(lockedTarget)&&visible(lockedTarget,34)) return lockedTarget;
 lockedTarget=null;
 for(const enemy of enemies) {
  if(visible(enemy,25)&&(!lockedTarget||Math.abs(enemy.x-hero.x)<Math.abs(lockedTarget.x-hero.x))) lockedTarget=enemy;
 }
 return lockedTarget;
}
function pressFire() {
 if(!weaponReady()&&!isScoped()) return;
 if(isScoped()) {shoot();return}
 fireBuffer=.28;
 shoot();
}
function shoot() {
 if(mode!=='play') return;
 if(isScoped()) {fireScope();return}
 if(!weaponReady()||fireCooldown>0||reloadTime>0||hero.timer>0) return;
 if(ammo===0) {fireBuffer=0;reload();return}
 ammo--;
 aimHold=.48;
 fireBuffer=0;
 shotTime=hasAutomatic?.09:.14;
 fireCooldown=hasAutomatic?.14:.26;
 const target=gunTarget();
 const stop=coverBetween(hero.x,hero.x+hero.face*620,hero.y);
 const endX=target?target.x-hero.face*14:stop??hero.x+hero.face*620;
 // Atlas muzzle positions, transformed with the first recoil pose around the waist.
 const muzzleX=(hasAutomatic?162:156)-82-2;
 const muzzleY=(hasAutomatic?53:42)-103;
 const angle=-.038;
 const startX=hero.x+hero.face*(muzzleX*Math.cos(angle)-muzzleY*Math.sin(angle));
 const startY=hero.y-71+muzzleX*Math.sin(angle)+muzzleY*Math.cos(angle);
 const endY=target?target.y-110:startY;
 // At contact range the barrel can overlap the target. Show the flash and impact alone.
 if((endX-startX)*hero.face>0) tracers.push({startX,endX,y:startY,endY,life:.085});
 tone(hasAutomatic?155:105,hasAutomatic?.065:.13,'square',hasAutomatic?.058:.076);
 hitParticles(startX,startY,'#ffdca2',hasAutomatic?3:5);
 shake=Math.max(shake,hasAutomatic?1.5:3);
 if(target) {
  damageEnemy(target,hasAutomatic?19:34,hasAutomatic?6:14,endX,target.y-110);
  score+=100;
 } else if(stop!==undefined) {
  hitParticles(stop,endY,'#ffe0a3',9);
  tone(425,.07,'triangle',.04);
 }
}
function hurtDave(damage) {
 if(hero.inv>0) return;
 hero.hp=Math.max(0,hero.hp-damage);
 hero.inv=.6;
 hero.action='hurt';
 hero.timer=.22;
 hero.buffer=null;
 hero.chain=0;
 hero.connected=false;
 damageFlash=.22;
 impactAt(hero.x,hero.y-97,7,'#ff9b7b');
 hitParticles(hero.x,hero.y-90,'#f1c7a3');
 tone(60,.18,'sawtooth',.06);
 combo=0;
 if(hero.hp<=0) endGame(false);
}
function updateGrinder(enemy,dt) {
 if(enemy.action==='hurt') enemy.action='idle';
 if(enemy.phase==='hunt') {
  const dx=hero.x-enemy.x,dy=hero.y-enemy.y;
  enemy.face=Math.sign(dx)||enemy.face;
  const rush=(enemy.swings||0)%2===1;
  const reach=rush?205:107;
  if(Math.abs(dx)>reach-5) enemy.x+=enemy.face*104*dt;
  if(Math.abs(dy)>12) enemy.y+=Math.sign(dy)*66*dt;
  if(Math.abs(dx)<=reach&&Math.abs(dy)<=24) {
   enemy.phase='windup';
   enemy.pattern=rush?'rush':'sweep';
   enemy.lane=enemy.y;
   enemy.phaseTime=rush?.72:.61;
   enemy.dodged=false;
   tone(rush?135:220,.17,'triangle',.055);
  }
  return;
 }
 enemy.phaseTime-=dt;
 if(enemy.phaseTime>0) return;
 if(enemy.phase==='windup') {
  const rush=enemy.pattern==='rush';
  const ahead=(hero.x-enemy.x)*enemy.face;
  const inLane=Math.abs(hero.y-enemy.lane)<=(rush?34:24);
  const inReach=ahead>=-18&&ahead<=(rush?222:141);
  enemy.phase='swing';
  enemy.phaseTime=.19;
  enemy.swings=(enemy.swings||0)+1;
  if(rush) enemy.x=Math.max(90,Math.min(2380,enemy.x+enemy.face*128));
  enemy.whiffed=rush?enemy.dodged:!inLane||!inReach;
  if(inLane&&inReach&&!enemy.dodged) hurtDave(rush?32:24);
  hitParticles(enemy.x+enemy.face*76,enemy.y-86,'#ffc16b',15);
  tone(95,.18,'sawtooth',.06);
 } else if(enemy.phase==='swing'&&enemy.whiffed) {
  enemy.phase='exposed';
  enemy.phaseTime=1.65;
  hero.face=Math.sign(enemy.x-hero.x)||hero.face;
 } else {
  enemy.phase='hunt';
 }
}
function updateShooter(enemy,dt) {
 const dx=hero.x-enemy.x,dy=hero.y-enemy.y;
 if(enemy.burst>0) {
  enemy.burstDelay-=dt;
  if(enemy.burstDelay<=0) {
   putRound(enemy,enemy.y,490,12);
   enemy.burst--;
   enemy.burstDelay=.12;
  }
  return;
 }
 if(enemy.aim>0) {
  enemy.aim-=dt;
  if(enemy.aim<=0) {
   if(enemy.automatic) {enemy.burst=3;enemy.burstDelay=0}
   else putRound(enemy,enemy.y,430,13);
   enemy.cool=1.55;

  }
  return;
 }
 enemy.face=Math.sign(dx)||enemy.face;
 enemy.cool-=dt;
 const depth=arenaDepth();
 const oldX=enemy.x,oldY=enemy.y;
 if(Math.abs(dx)>380) enemy.x+=enemy.face*73*dt;
 if(Math.abs(dy)>10) enemy.y+=Math.sign(dy)*47*dt;
 [enemy.x,enemy.y]=slideAroundCover(oldX,oldY,enemy.x,enemy.y,...depth);
 enemy.action=Math.abs(dx)>380||Math.abs(dy)>10?'walk':'idle';
 enemy.step+=dt*10;
 if(enemy.cool<=0&&Math.abs(dy)<=24&&Math.abs(dx)<=545) enemy.aim=enemy.automatic?.72:.66;
}
function updateShots(dt) {
 aimHold=Math.max(0,aimHold-dt);
 shotTime=Math.max(0,shotTime-dt);
 fireCooldown=Math.max(0,fireCooldown-dt);
 fireBuffer=Math.max(0,fireBuffer-dt);
 coverFeedback=Math.max(0,coverFeedback-dt);
 if(reloadTime>0) {
  reloadTime=Math.max(0,reloadTime-dt);
  if(reloadTime===0) {ammo=magazine();aimHold=.4;tone(680,.045,'triangle',.05)}
 }
 for(const tracer of tracers) tracer.life-=dt;
 tracers=tracers.filter(tracer=>tracer.life>0);
 for(const round of projectiles) {
  const oldX=round.x;
  const next=oldX+round.vx*dt;
  const stop=coverBetween(oldX,next,round.y);
  round.x=stop??next;
  if(stop!==undefined) {
   round.life=0;
   hitParticles(stop,round.y-110,'#ffdcaa',7);
   if(Math.abs(round.y-hero.y)<=23&&Math.abs(stop-hero.x)<=240&&Math.sign(hero.x-stop)===Math.sign(round.vx)) {
    if(coverFeedback===0) tone(525,.07,'triangle',.025);
    coverFeedback=.55;
   }
  }
  round.life-=dt;
  if(Math.abs(round.y-hero.y)<=21&&hero.x>=Math.min(oldX,round.x)-12&&hero.x<=Math.max(oldX,round.x)+12&&
   coverBetween(oldX,hero.x,round.y)===undefined) {
   round.life=0;
   hurtDave(round.damage||13);
  }
 }
 projectiles=projectiles.filter(round=>round.life>0&&round.x>0&&round.x<(gunRun()?.width||W));
}
function advanceGunRun(dt) {
 const run=gunRun(),leg=gunLeg();
 if(gunExitTime>0) {
  gunExitTime+=dt;
  if(gunExitTime>=.44) startCutscene(roomExit[worksRoom().id]);
  return;
 }
 if((leg.backup&&gunBeat<2)||hero.x<leg.gate-5||enemies.some(e=>e.hp>0)) return;
 if(gunSection===run.sections.length-1) {
  gunExitTime=dt;
  tone(160,.28,'triangle',.065);
  return;
 }
 enemies=enemies.filter(e=>e.x>=leg.gate-W);
 projectiles=[];
 tracers=[];
 hero.hp=Math.min(100,hero.hp+24);
 hero.inv=Math.max(hero.inv,.65);
 startGunSection(gunSection+1);
 hero.x=gunLeg().start;
 saveCheckpoint(worksRoom().id);
 tone(360,.12,'triangle',.045);
}
function endGame(win) {
 mode=win?'win':'lost';
 bestScore=Math.max(bestScore,score);
 try {localStorage.setItem('lockBest',String(bestScore))} catch {}
 if(win) {
  clearCheckpoint();
  tone(660,.6,'triangle',.04);
 }
}
function togglePause(){if(mode==='play'||mode==='cutscene'){previousMode=mode;mode='pause';clearInputs()}else if(mode==='pause'){mode=previousMode;canvas.focus()}}
function update(dt) {
 if (mode==='cutscene'&&cutscene===getaway&&time-sceneStartedAt>=escapeDuration) {
  getaway.end();
 }
 if (mode !== 'play') return;
 if(isScoped()) {updateScope(dt);return}
 damageFlash=Math.max(0,damageFlash-dt);
 shake=Math.max(0,shake-dt*34);
 for(const burst of impactBursts) burst.life-=dt;
 impactBursts=impactBursts.filter(burst=>burst.life>0);
 if(hitStop>0) {
  hitStop=Math.max(0,hitStop-dt);
  return;
 }
 hero.kickWindow=Math.max(0,hero.kickWindow-dt);
 hero.cool=Math.max(0,hero.cool-dt);
 hero.evadeCooldown=Math.max(0,(hero.evadeCooldown||0)-dt);
 hero.inv=Math.max(0,hero.inv-dt);
 hero.timer=Math.max(0,hero.timer-dt);
 if(hero.action==='knife'&&hero.timer<=.16) resolveKnife();
 hero.chainTime=Math.max(0,hero.chainTime-dt);
 comboTimer-=dt;
 if(comboTimer<=0) combo=0;
 const queuedMove=strikes[hero.action];
 const hitCancel=queuedMove&&hero.connected&&hero.timer<=queuedMove.recovery+.045;
 if(hero.buffer&&(hitCancel||hero.cool===0&&hero.timer===0)) {
  const buffered=hero.buffer;
  hero.buffer=null;
  attack(buffered);
 }

 const previousX=hero.x,previousY=hero.y;
 const strike=strikes[hero.action];
 if(hero.timer<=0) {
  const dx=moveX(),dy=moveY();
  if(dx) hero.face=dx;
  const diagonal=(dx&&dy?.82:1)*(isStealth()&&crouched?.64:1);
  hero.x+=dx*225*dt*diagonal;
  hero.y+=dy*145*dt*diagonal;
 } else if(hero.action==='dodge') {
  hero.x+=hero.dodgeDirection*hero.dodgeSpeed*dt;
  hero.y+=hero.dodgeLane*365*dt;
  const counter=enemies.find(e=>e.grinderBoss&&e.hp>0&&e.dodged&&e.phase!=='hunt');
  if(counter) hero.face=Math.sign(counter.x-hero.x)||hero.face;
 } else if(hero.action==='knife'&&hero.knifeTarget&&hero.timer>.16) {
  const dx=hero.knifeTarget.x-hero.x,dy=hero.knifeTarget.y-hero.y;
  hero.x+=Math.sign(dx)*Math.min(Math.max(0,Math.abs(dx)-38),148*dt);
  hero.y+=Math.sign(dy)*Math.min(Math.abs(dy),67*dt);
 } else if(strike) {
  let step=hero.timer>strike.recovery?strike.step*dt:0;
  for(const enemy of enemies) {
   const distance=(enemy.x-hero.x)*hero.face;
   if(enemy.hp>0&&!(enemy.knockdown>0)&&distance>0&&Math.abs(enemy.y-hero.y)<30) step=Math.min(step,Math.max(0,distance-42));
  }
  hero.x+=hero.face*step+moveX()*104*dt;
  const laneInput=moveY();
  hero.y+=laneInput*78*dt;
  if(!laneInput&&openingBrawl()&&strike===strikes.punch&&hero.timer>strike.contact) {
   const target=enemies.find(enemy=>enemy.hp>0&&!enemy.knockdown&&
    Math.abs(enemy.y-hero.y)<=40&&(enemy.x-hero.x)*hero.face>32&&
    (enemy.x-hero.x)*hero.face<105);
   if(target) {
    const gap=target.y-hero.y;
    hero.y+=Math.sign(gap)*Math.min(Math.max(0,Math.abs(gap)-18),54*dt);
   }
  }
 }
 const plan=missionWaves()[wave-1];
 const leg=gunLeg();
 hero.x=Math.max(90,Math.min(leg?.gate??plan.gate,hero.x));
 const [minY,maxY]=arenaDepth();
 hero.y=Math.max(minY,Math.min(maxY,hero.y));
 [hero.x,hero.y]=slideAroundCover(previousX,previousY,hero.x,hero.y,minY,maxY);
 if(strike&&strikePhase(strike,hero.timer)===1) resolveAttack(strike);
 if(hero.timer<=0) {
  const distance=Math.hypot(hero.x-previousX,hero.y-previousY);
  hero.action=distance?'walk':'idle';
  hero.walkDistance=distance?(hero.walkDistance+distance)%strideLength:0;
 }
 const scrollLimit=mission===1?1900:gunRun()?gunRun().width-W:0;
 const targetCamera=Math.max(0,Math.min(scrollLimit,hero.x-380));
 camera += (targetCamera-camera)*Math.min(1,dt*5);
 if (mission===1 && wave===carparkWaves.length && !bikeWrecked && hero.x>=grinderX-225) {
  bikeWrecked=true;
  hero.action='idle';
  hero.timer=0;
  tone(66,.35,'sawtooth',.09);
  startCutscene(wreck);
  return;
 }
 if(worksRoom()?.automatic&&!hasAutomatic&&Math.abs(hero.x-219)<30&&Math.abs(hero.y-477)<26) {
  hasAutomatic=true;
  ammo=magazine();
  tone(450,.12,'triangle',.06);
 }
 if(passcard&&Math.abs(hero.x-passcard.x)<36&&Math.abs(hero.y-passcard.y)<24) {
  hasCard=true;
  passcard=null;
  tone(470,.12,'triangle',.06);
 }
 updateLoadingDocks(leg);
 updateShots(dt);
 if (mode!=='play') return;
 if(fireBuffer>0||hasAutomatic&&keys.l) shoot();
 for (const enemy of enemies) {
  updateEnemy(enemy,dt);
  if(enemy.sectorEnd) enemy.x=Math.max(enemy.sectorStart-18,Math.min(enemy.sectorEnd-12,enemy.x));
  if (mode!=='play') return;
 }
 if(isStealth()&&hero.x>=985&&(!alerted||enemies.every(e=>e.hp<=0))&&(worksRoom().card===undefined||hasCard)) {
  score+=alerted?0:650;
  startCutscene(roomExit[worksRoom().id]);
  return;
 }
 if(worksRoom()?.id==='workshop') {
  const stop=workshopStops[workshopStep];
  if(Math.abs(hero.x-stop.x)<40&&Math.abs(hero.y-stop.y)<22) {
   if(workshopStep<2) {
    score+=250;
    floaters.push({x:stop.x,y:stop.y-70,text:'RECORD FOUND',life:1,color:C.lime});
    workshopStep++;
    tone(470,.15,'triangle',.05);
    if(workshopStep===2) spawnCrew({positions:[[945,458,'guard'],[990,518,'charger']]});
   } else if(enemies.every(e=>e.hp<=0&&e.dead>=fallDuration)) {
    startCutscene(receiving);
    return;
   }
  }
 } else if(leg) {
  advanceGunRun(dt);
 } else if(towpathKey) {
  if(Math.abs(hero.x-towpathKey.x)<35&&Math.abs(hero.y-towpathKey.y)<26) {
   towpathKey=null;
   tone(520,.18,'triangle',.06);
   startCutscene(aftermath);
  }
 } else if(waveCleared()) {
  if(mission===2) {
   const room=worksRoom();
   if(room.id==='leader') {
    saveCheckpoint('dawn');
    startCutscene(epilogue);
   }
   else if(!room.stealth) startCutscene(roomExit[room.id]);
  } else if(mission===3) {
   if(wave===1) startCutscene(underBridge);
   else {
    const rider=enemies.find(enemy=>enemy.rider);
    towpathKey={x:Math.max(110,Math.min(plan.gate-5,rider.x)), y:Math.max(minY,Math.min(maxY,rider.y))};
   }
  } else if(wave<carparkWaves.length) {
   if(hero.x>=plan.gate-16) {
    spawnWave();
    hero.hp=Math.min(100,hero.hp+14);
    hero.inv=Math.max(hero.inv,.8);
   }
  } else {
   saveCheckpoint('towpath');
   startCutscene(getaway);
  }
 }
 for (const p of particles) {p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=600*dt;p.life-=dt}
 particles=particles.filter(p=>p.life>0);
 for (const f of floaters) {f.y-=dt*40;f.life-=dt}
 floaters=floaters.filter(f=>f.life>0);

}
function dismount(enemy) {
 enemy.ride=0;
 parkedMopeds.push({x:enemy.x+36,y:enemy.y-10});
}
function updateEnemy(enemy,dt) {
 if(enemy.knockdown>0) {
  const previousX=enemy.x;
  enemy.x+=enemy.knockback*Math.min(dt,enemy.hit);
  if(enemy.throwDirection) {
   const other=enemies.find(target=>target!==enemy&&target.hp>0&&!target.knockdown&&!target.ride&&
    !target.grinder&&!target.grinderBoss&&Math.abs(target.y-enemy.y)<32&&
    (target.x-previousX)*enemy.throwDirection>0&&(target.x-enemy.x)*enemy.throwDirection<29);
   if(other) {
    const face=hero.face;
    hero.face=enemy.throwDirection;
    damageEnemy(other,16,32,other.x,other.y-86);
    hero.face=face;
    other.face=-enemy.throwDirection;
    other.knockdown=knockdownDuration;
    impactAt(other.x,other.y-86,5,'#ffd49a');
    enemy.throwDirection=0;
   }
  }
  enemy.hit=Math.max(0,enemy.hit-dt);
  if(enemy.hp<=0) enemy.dead+=dt;
  enemy.knockdown=Math.max(0,enemy.knockdown-dt);
  if(enemy.knockdown===0) {
   enemy.action='idle';
   enemy.cool=.28;
   enemy.throwDirection=0;
  }
  return;
 }
 if (enemy.hit>0) {
  const oldX=enemy.x,oldY=enemy.y;
  enemy.x+=(enemy.knockback||0)*Math.min(dt,enemy.hit);
  if(mission===2&&!enemy.sectorEnd) enemy.x=Math.max(80,Math.min(1010,enemy.x));
  if(isStealth()) [enemy.x,enemy.y]=slideGuardAroundCover(oldX,oldY,enemy.x,enemy.y,...arenaDepth());
  enemy.hit=Math.max(0,enemy.hit-dt);
  if (enemy.hp>0&&!enemy.boss) return;
 }
 if (enemy.hp<=0) {enemy.dead+=dt;return}
 if(enemy===hero.knifeTarget&&hero.action==='knife'&&!alerted) return;
 if(enemy.patrol&&!alerted) {updatePatrol(enemy,dt);return}
 if(enemy.sectorEnd&&Math.abs(hero.x-enemy.x)>575) return;
 if(enemy.rusher&&!enemy.rushStarted) {
  const pressuring=enemies.some(other=>other.sectorEnd===enemy.sectorEnd&&other.ranged&&other.hp>0&&other.aim>0);
  if(!pressuring&&Math.abs(hero.x-enemy.x)>315&&!(gunLeg()?.rush&&gunBeat===2)) return;
  enemy.rushStarted=true;
  floaters.push({x:enemy.x,y:enemy.y-168,text:'RUSHER',life:.8,color:C.orange});
 }
 if(!enemy.grinder&&!enemy.grinderBoss&&!enemy.ride&&Math.abs(enemy.y-hero.y)<25) {
  const gap=enemy.x-hero.x;
  if(Math.abs(gap)<42) {
   const direction=Math.sign(gap)||-enemy.face;
   const x=enemy.x+direction*Math.min(42-Math.abs(gap),195*dt);
   if(!blockedPosition(x,enemy.y)) enemy.x=x;
  }
 }
 if (enemy.boss) {
  updateLeader(enemy,dt);
  enemy.x=Math.max(80,Math.min(1010,enemy.x));
  return;
 }
 if (enemy.grinder) return;
 if (enemy.grinderBoss) {updateGrinder(enemy,dt);return}
 if (enemy.ranged) {updateShooter(enemy,dt);return}
 if (enemy.ride>0) {
  enemy.ride-=dt;
  enemy.x-=210*dt;
  if(enemy.ride<=0) dismount(enemy);
  enemy.action='idle';
  return;
 }
 updateFighter(enemy,dt);
}
function updateFighter(enemy,dt) {
 const style=enemyStyles[enemy.style]||enemyStyles.bruiser;
 const reach=style.reach;
 const dx=hero.x-enemy.x,dy=hero.y-enemy.y;
 enemy.counterOpen=Math.max(0,(enemy.counterOpen||0)-dt);
 enemy.guardBroken=Math.max(0,enemy.guardBroken-dt);
 enemy.punchWindow=Math.max(0,(enemy.punchWindow||0)-dt);
 enemy.braceTime=Math.max(0,(enemy.braceTime||0)-dt);
 if(enemy.attackPhase!=='approach') {
  enemy.timer-=dt;
  if(enemy.timer>0) return;
  if(enemy.attackPhase==='windup') {
   const perfectDodge=enemy===hero.dodgeTarget&&hero.dodgePerfect&&hero.action==='dodge'&&hero.inv>0;
   if(perfectDodge) {
    enemy.kickReply=false;
    hero.kickWindow=0;
    hero.dodgeTarget=null;
    hero.dodgePerfect=false;
    enemy.attackPhase='recover';
    enemy.action='hurt';
    enemy.timer=.52;
    enemy.counterOpen=openingBrawl()?1.0:.72;
    enemy.cool=.3;
    impactAt(enemy.x+enemy.face*38,enemy.y-103,8,C.lime);
    floaters.push({x:enemy.x,y:enemy.y-187,text:'PERFECT DODGE',life:.72,color:C.lime});
    tone(560,.12,'triangle',.055);
    return;
   }
   enemy.attackPhase='strike';
   enemy.action='punch';
   enemy.timer=.14;
   const distance=dx*enemy.face;
   const reply=enemy.kickReply;
   enemy.kickReply=false;
   const lunge=reply?42:style.dash;
   const screened=isStealth()&&coverBetween(enemy.x,hero.x,enemy.y)!==undefined;
   if(lunge&&!screened) {
    const nextX=enemy.x+enemy.face*Math.min(lunge,Math.max(0,distance-55));
    if(!isStealth()||!blockedPosition(nextX,enemy.y)) enemy.x=nextX;
   }
   if(!screened&&distance>=-12&&distance<=(reply?Math.max(113,reach):reach)&&Math.abs(dy)<(reply?34:style.depth)) {
    hurtDave(style.damage+(reply?4:0));
   }
  } else if(enemy.attackPhase==='strike') {
   enemy.attackPhase='recover';
   enemy.action='idle';
   enemy.timer=enemy.rider?.95:style.recovery;
  } else {
   enemy.attackPhase='approach';
   enemy.cool=enemy.style==='guard'?.38:.12;
   enemy.swingCount++;
  }
  return;
 }
 enemy.cool-=dt;
 enemy.face=Math.sign(dx)||enemy.face;
 enemy.step+=dt*13;
 const windups=enemies.filter(other=>other.hp>0&&other.attackPhase==='windup');
 const enoughRoom=openingBrawl()
  ? windups.length<(wave===1&&defeated===0?1:2)&&windups.every(other=>Math.abs(other.timer-style.windup)>.23)
  : windups.length<2;
 const circling=mission===1&&wave===1&&enemy.style==='flanker'&&!enemy.flanked;
 if(!circling&&enemy.cool<=0&&Math.abs(dx)<=reach-4&&Math.abs(dy)<=style.depth-4&&enoughRoom) {
  enemy.attackPhase='windup';
  enemy.action='windup';
  enemy.timer=enemy.rider?.62:style.windup;
  if(enemy.boss||style.dash) tone(210,.12,'triangle',.038);
  return;
 }

 const flanking=enemy.style==='flanker'&&Math.abs(dx)>70&&Math.abs(dx)<220;
 const sideLane=dy+enemy.flankSide*47;
 let lane=flanking?sideLane:dy;
 let advanceFace=enemy.face;
 let advanceDistance=Math.abs(dx);
 if(openingBrawl()) {
  const [top,bottom]=arenaDepth();
  const split=enemy.y>hero.y?1:-1;
  const edgeLane=Math.max(top,Math.min(bottom,hero.y+split*43));
  if(circling&&Math.abs(dx)<260) {
   const side=enemy.flankApproachSide??(Math.sign(enemy.x-hero.x)||1);
   enemy.flankApproachSide=side;
   const routeY=enemy.flankRouteY??(hero.y<(top+bottom)/2?bottom-5:top+5);
   enemy.flankRouteY=routeY;
   const clearLane=Math.abs(dy)>31;
   const rearX=Math.max(105,Math.min(carparkWaves[0].gate+70,hero.x-side*72));
   lane=routeY-enemy.y;
   advanceDistance=clearLane?Math.abs(rearX-enemy.x):0;
   advanceFace=Math.sign(rearX-enemy.x)||enemy.face;
   if(Math.abs(rearX-enemy.x)<12) enemy.flanked=true;
  } else if(enemy.style==='flanker') {
   const front=dx*hero.face<0;
   if(front&&Math.abs(dx)<195&&Math.abs(dy)>24) {
    advanceFace=-hero.face;
    lane=edgeLane-enemy.y;
   } else if(front&&Math.abs(dx)<195) {
    const escape=hero.y-top>bottom-hero.y?top:bottom;
    lane=escape-enemy.y;
   } else if(!front) lane=dy;
  } else if(enemy.style==='guard'&&Math.abs(dx)>85&&Math.abs(dx)<180) {
   const flank=enemies.find(other=>other.hp>0&&other.flankRouteY!==undefined);
   const gateLane=flank&&wave===1?Math.max(top,Math.min(bottom,hero.y+(flank.flankRouteY>hero.y?-40:40))):edgeLane;
   lane=gateLane-enemy.y;
  }
 }
 const spacing=style.dash?reach-22:58;
 const walkX=advanceDistance>(circling&&enemy.flankRouteY!==undefined?8:spacing);
 const walkY=Math.abs(lane)>8;
 const canGuard=(enemy.style==='guard'||enemy.braceTime>0)&&enemy.guardBroken<=0&&Math.abs(dx)<140&&Math.abs(dy)<38;
 enemy.action=canGuard?'guard':walkX||walkY?'walk':'idle';
 const oldX=enemy.x,oldY=enemy.y;
 if(walkX||!circling&&advanceFace!==enemy.face) enemy.x+=advanceFace*style.speed*(enemy.rusher?1.28:1)*dt;
 if(walkY) enemy.y+=Math.sign(lane)*style.laneSpeed*dt;
 const [minY,maxY]=arenaDepth();
 enemy.y=Math.max(minY,Math.min(maxY,enemy.y));
 if(enemy.sectorEnd) [enemy.x,enemy.y]=slideAroundCover(oldX,oldY,enemy.x,enemy.y,minY,maxY);
 else if(isStealth()) [enemy.x,enemy.y]=slideGuardAroundCover(oldX,oldY,enemy.x,enemy.y,minY,maxY);
 for(const other of enemies) {
  if(other===enemy||other.hp<=0||Math.abs(enemy.y-other.y)>20) continue;
  const gap=enemy.x-other.x;
  if(Math.abs(gap)<32) {
   const nextX=enemy.x+(Math.sign(gap)||enemy.flankSide)*46*dt;
   if(!isStealth()||!blockedPosition(nextX,enemy.y)) enemy.x=nextX;
  }
 }
}
function toggleCrouch() {
 if(mode==='play'&&isStealth()&&hero.timer<=0) crouched=!crouched;
}
function raiseAlarm() {
 if(alerted) return;
 alerted=true;
 raidAlarm=true;
 floaters.push({x:hero.x,y:hero.y-148,text:'SPOTTED',life:1.25,color:C.orange});
 soundtrackCue('alarm');
}
const sightReach=211,sightWidth=52;
function sightStop(ax,ay,bx,by) {
 const dx=bx-ax,dy=by-ay;
 let first=1;
 for(const cover of activeCover()) {
  const [left,right]=[cover.left,cover.right];
  const [top,bottom]=[cover.y-19,cover.y+19];
  if((dx===0&&(ax<left||ax>right))||(dy===0&&(ay<top||ay>bottom))) continue;
  const xA=dx?(left-ax)/dx:-Infinity,xB=dx?(right-ax)/dx:Infinity;
  const yA=dy?(top-ay)/dy:-Infinity,yB=dy?(bottom-ay)/dy:Infinity;
  const entry=Math.max(.018,Math.min(xA,xB),Math.min(yA,yB));
  const exit=Math.min(1,Math.max(xA,xB),Math.max(yA,yB));
  if(entry<=exit) first=Math.min(first,entry);
 }
 return first;
}
function coverPocket() {
 if(!crouched) return;
 return activeCover().find(c=>hero.x>c.left+4&&hero.x<c.right-4&&hero.y<=c.y-18&&hero.y>=c.y-38);
}
function guardCanSee(enemy) {
 const forward=(hero.x-enemy.x)*enemy.face;
 if(forward<=0||forward>sightReach||Math.abs(hero.y-enemy.y)>5+forward*sightWidth/sightReach) return false;
 const pocket=coverPocket();
 if(pocket&&enemy.y>=pocket.y-9) return false;
 return sightStop(enemy.x,enemy.y,hero.x,hero.y)>.991;
}
function canReachKnife(enemy) {
 return enemy.hp>0&&Math.abs(enemy.x-hero.x)<=76&&Math.abs(enemy.y-hero.y)<=29&&
  sightStop(hero.x,hero.y,enemy.x,enemy.y)>.991;
}
function isBehind(enemy) {
 return (hero.x-enemy.x)*enemy.face<-11;
}
function quietKnifeTarget() {
 if(!isStealth()||alerted||!crouched) return;
 return enemies.filter(e=>canReachKnife(e)&&isBehind(e))
  .sort((a,b)=>Math.hypot(a.x-hero.x,a.y-hero.y)-Math.hypot(b.x-hero.x,b.y-hero.y))[0];
}
function knifeTarget() {
 return enemies.filter(canReachKnife)
  .sort((a,b)=>Math.hypot(a.x-hero.x,a.y-hero.y)-Math.hypot(b.x-hero.x,b.y-hero.y))[0];
}
function knife() {
 if(mode!=='play'||!isStealth()||hero.cool>0||hero.timer>0) return;
 const target=crouched&&!alerted?quietKnifeTarget():knifeTarget();
 if(crouched&&!alerted&&!target) return;
 hero.action='knife';
 hero.timer=.31;
 hero.cool=.47;
 hero.knifeTarget=target||null;
 if(target) hero.face=Math.sign(target.x-hero.x)||hero.face;
 tone(165,.07,'triangle',.027);
}
function resolveKnife() {
 const target=hero.knifeTarget;
 hero.knifeTarget=null;
 if(!target||!canReachKnife(target)) return;
 const quiet=!alerted&&crouched&&isBehind(target);
 if(!quiet) raiseAlarm();
 const x=(hero.x+target.x)/2,y=target.y-94;
 damageEnemy(target,quiet?target.hp:30,quiet?4:14,x,y);
 impactAt(x,y,quiet?3:6,'#f4d4a4');
 score+=quiet?225:90;
 if(quiet) {
  floaters.push({x:target.x,y:target.y-133,text:'QUIET TAKEDOWN',life:.78,color:C.lime});
  tone(185,.11,'sine',.048);
 }
}
function updatePatrol(enemy,dt) {
 const visible=guardCanSee(enemy);
 const audible=!crouched&&hero.action==='walk'&&Math.abs(hero.x-enemy.x)<91&&
  Math.abs(hero.y-enemy.y)<25&&sightStop(enemy.x,enemy.y,hero.x,hero.y)>.991;
 const sensing=visible||audible;
 enemy.seen=Math.max(0,Math.min(1,enemy.seen+(sensing?dt*(crouched?.93:1.65):-dt*.88)));
 if(enemy.seen>=1) {raiseAlarm();return}
 if(enemy.seen>.29&&!enemy.noticed) {
  enemy.noticed=true;
  tone(366,.15,'triangle',.036);
 }
 if(enemy.seen<.12) enemy.noticed=false;
 if(sensing) {
  if(audible&&!visible) enemy.face=Math.sign(hero.x-enemy.x)||enemy.face;
  enemy.action='idle';
  return;
 }
 if(enemy.patrolHold>0) {
  enemy.patrolHold-=dt;
  enemy.action='idle';
  return;
 }
 const [left,right]=enemy.patrol;
 const nextX=Math.max(left,Math.min(right,enemy.x+enemy.face*46*dt));
 if(nextX===left||nextX===right||blockedPosition(nextX,enemy.y)) {
  enemy.face*=-1;
  enemy.patrolHold=.87;
 }
 if(!blockedPosition(nextX,enemy.y)) enemy.x=nextX;
 enemy.step+=dt*8;
 enemy.action='walk';
}
function drawStealthFloor() {
 const pocket=coverPocket();
 if(pocket&&!alerted) {
  ellipse(hero.x,hero.y+3,23,4,'#b8e1c65e');
 }
 if(alerted) return;
 for(const enemy of enemies) {
  if(enemy.hp<=0||!enemy.patrol) continue;
  const x=enemy.x,y=enemy.y;
  const rays=[-sightWidth,-30,0,30,sightWidth];
  const end=x+enemy.face*sightReach;
  const polygon=[[x,y]];
  for(const depth of rays) {
   const t=sightStop(x,y,end,y+depth);
   polygon.push([x+(end-x)*t,y+depth*t]);
  }
  const beam=ctx.createLinearGradient(x,y,end,y);
  beam.addColorStop(0,enemy.seen>.25?'#fb836375':'#ffe6a345');
  beam.addColorStop(1,enemy.seen>.25?'#ff805b08':'#ffcc6a08');
  poly(polygon,beam);
  for(const corner of [polygon[1],polygon.at(-1)]) line(x,y,corner[0],corner[1],'#f5d59534',1);
 }
}
function drawStealthPrompts() {
 const passRequired=worksRoom().card!==undefined&&!hasCard;
 const exit=!passRequired&&(!alerted||enemies.every(e=>e.hp<=0));
 text(exit?'EXIT  ›':passRequired?'PASS REQUIRED':'CLEAR THE ROOM',1035,mobileControls?247:405,13,exit?C.lime:C.orange,'right');
 if(passcard) {
  glow(passcard.x,passcard.y-12,32,'#fadc6359');
  rect(passcard.x-12,passcard.y-22,24,13,'#f1ce70');
  rect(passcard.x-8,passcard.y-20,6,7,'#58656a');
  text('DISPATCH PASS',passcard.x,passcard.y-33,12,C.lime,'center');
 }
 const target=quietKnifeTarget();
 for(const enemy of enemies) {
  if(enemy.hp<=0) continue;
  if(!alerted&&enemy.seen>0) {
   rect(enemy.x-25,enemy.y-177,50,5,'#172731');
   rect(enemy.x-25,enemy.y-177,50*enemy.seen,5,enemy.seen>.62?C.orange:'#e9b86e');
  }
  if(enemy===target&&hero.action!=='knife') {
   const label=mobileControls?'KNIFE  ·  TAKEDOWN':'X  TAKEDOWN';
   rect(enemy.x-76,enemy.y-215,152,22,'#132721e8');
   text(label,enemy.x,enemy.y-200,13,C.lime,'center');
  }
  if(enemy.card) text('PASS',enemy.x,enemy.y-162,12,C.lime,'center');
 }
}
function stealthStatus() {
 if(alerted) return 'ALARM RAISED';
 const watchers=enemies.filter(e=>e.hp>0&&e.patrol);
 if(watchers.some(guardCanSee)) return 'IN SIGHT';
 if(watchers.some(e=>e.seen>.18)) return 'SUSPICION FADING';
 if(coverPocket()) return 'HIDDEN BEHIND COVER';
 return crouched?'CROUCHED  ·  QUIET':'STANDING';
}
function putRound(enemy,lane,speed,damage) {
 projectiles.push({x:enemy.x,y:lane,vx:enemy.face*speed,life:2.45,damage});
 tone(88,.08,'square',.027);
}
// Short motifs reinforce the on-screen tells. They respect the existing sound toggle.
const cues={
 patrol:[[146,.21,0],[174,.28,.19]],
 alarm:[[266,.19,0],[196,.21,.18],[266,.28,.36]],
 sweep:[[93,.25,0],[123,.26,.20]],
 partition:[[84,.40,0],[116,.31,.30],[174,.23,.52]],
 steam:[[110,.32,0],[82,.34,.22],[138,.35,.43]],
 dawn:[[130.81,.55,0],[164.81,.55,.30],[196,.8,.61]],
};
function soundtrackCue(name) {
 if(!sound) return;
 for(const [pitch,length,delay] of cues[name]) tone(pitch,length,name==='dawn'?'sine':'triangle',.045,delay);
}
function updateSteam(enemy,dt) {
 if(enemy.bossStage!==2||enemy.phase==='transition') return;
 enemy.steamClock=(enemy.steamClock+dt)%5.2;
 enemy.steamActive=enemy.steamClock>=3.05&&enemy.steamClock<4.35;
 if(enemy.steamActive&&Math.abs(hero.y-534)<21&&hero.x>458&&hero.x<695) hurtDave(12);
}
const leaderNames=['01  SWEEP','02  AUTOMATIC BURSTS','03  DOUBLE CHARGE'];
function updateLeader(enemy,dt) {
 const phaseStep=enemy.maxHp/3;
 const nextStage=enemy.hp<=phaseStep?2:enemy.hp<=phaseStep*2?1:0;
 if(nextStage>enemy.bossStage) {
  enemy.bossStage=nextStage;
  enemy.steamClock=0;
  enemy.steamActive=false;
  enemy.phase='transition';
  enemy.phaseTime=.85;
  enemy.action='guard';
  enemy.hit=0;
  projectiles=[];
  shake=10;
  soundtrackCue(nextStage===1?'partition':'steam');
  return;
 }
 if(enemy.bossStage===1&&enemy.phase==='transition') {
  enemy.x+=(918-enemy.x)*Math.min(1,dt*5);
  enemy.y+=(459-enemy.y)*Math.min(1,dt*5);
 }
 updateSteam(enemy,dt);
 const stage=enemy.bossStage;
 const dx=hero.x-enemy.x,dy=hero.y-enemy.y;
 if(enemy.phase==='stalk') {
  enemy.action='walk';
  enemy.face=Math.sign(dx)||enemy.face;
  enemy.step+=dt*14;
  const trigger=stage===1?310:stage===2?172:126;
  if(Math.abs(dx)>trigger) enemy.x+=enemy.face*(stage===2?154:105)*dt;
  if(Math.abs(dy)>15) enemy.y+=Math.sign(dy)*72*dt;
  if(Math.abs(dx)<=trigger&&Math.abs(dy)<=29){
   enemy.phase='tell';
   enemy.phaseTime=stage===0?.58:stage===1?.77:.49;
   enemy.action='windup';
   enemy.lane=hero.y;
   enemy.remaining=stage===0?1:stage===1?3:2;
   soundtrackCue(stage===0?'sweep':stage===1?'partition':'steam');
  }
  return;
 }
 enemy.phaseTime-=dt;
 if(enemy.phaseTime>0) return;
 if(enemy.phase==='tell'||enemy.phase==='sequence') {
  enemy.action=stage===1?'shoot':'punch';
  if(stage===1) {
   putRound(enemy,enemy.lane,525,17);
  } else {
   const range=stage===2?179:128;
   const ahead=dx*enemy.face;
   if(ahead>8) enemy.x+=enemy.face*Math.min(stage===2?96:32,Math.max(0,ahead-62));
   if(ahead>-14&&ahead<range&&Math.abs(hero.y-enemy.lane)<(stage===2?30:36)) hurtDave(stage===2?25:22);
   hitParticles(enemy.x+enemy.face*62,enemy.y-92,'#f5ac64',8);
  }
  enemy.remaining--;
  enemy.phase='sequence';
  enemy.phaseTime=enemy.remaining>0?(stage===1?.13:.31):.24;
  if(enemy.remaining>0&&stage===2) {
   enemy.face=Math.sign(hero.x-enemy.x)||enemy.face;
   enemy.lane=hero.y;
  }
  if(enemy.remaining===0) enemy.phase='recoil';
  return;
 }
 if(enemy.phase==='recoil') {
  enemy.phase='open';
  enemy.action='hurt';
  enemy.phaseTime=stage===0?1.45:stage===1?2.25:1.25;
 } else {
  enemy.phase='stalk';
  enemy.action='guard';
 }
}
function drawLeaderTell(enemy,x) {
 const width=420,left=(W-width)/2,y=146;
 rect(left-9,y-21,width+18,42,'#0a1b26ed');
 text('BLACK WOLVES LEADER  ·  '+leaderNames[enemy.bossStage],W/2,y-4,12,'#f7d2a3','center');
 rect(left,y+3,width,6,'#3b363b');
 rect(left,y+3,width*enemy.hp/enemy.maxHp,6,C.orange);
 for(const divider of [1,2]) rect(left+width*divider/3,y+2,2,8,'#171f26');
 if(enemy.phase==='tell'||enemy.phase==='sequence') {
  const end=x+enemy.face*(enemy.bossStage===1?620:enemy.bossStage===2?176:127);
  const near=x+enemy.face*20;
  if(enemy.bossStage===1) {
   const stop=coverBetween(x,end,enemy.lane)??end;
   line(x,enemy.lane-110,stop,enemy.lane-110,'#fe7661bb',2);
  } else {
   rect(Math.min(near,end),enemy.lane-12,Math.abs(end-near),24,'#ff764e44');
   line(x,enemy.lane,end,enemy.lane,'#fabc77cc',2);
  }
  text(enemy.bossStage===1?'BURST':enemy.bossStage===2?'DOUBLE CHARGE':'SWEEP',x,enemy.y-184,14,C.orange,'center');
 }
 if(enemy.phase==='open') text('COUNTER NOW',x,enemy.y-182,16,C.lime,'center');
 if(enemy.phase==='transition') text('CHANGING STANCE',x,enemy.y-182,14,C.orange,'center');
}
const scopeZoom=1.62,roofW=1500,roofH=500;
const scopeRadius=242;
let roofPeripheral=null;
const scopePatrols=[
 // Endpoints sit on the deck behind the rail, measured in the rooftop artwork.
 {left:[334,299],right:[663,296],height:64,speed:42,offset:1.7},
 {left:[552,441],right:[765,438],height:72,speed:39,offset:4.4},
 {left:[974,205],right:[1198,204],height:54,speed:34,offset:.9},
 {left:[1307,296],right:[1448,296],height:63,speed:37,offset:5.2},
];
const roofRailMask=new Path2D();
function roofRail(left,right,top,endTop,mid,endMid,deck,posts) {
 for(const [y,endY] of [[top,endTop],[mid,endMid]]) {
  roofRailMask.moveTo(left,y);
  roofRailMask.lineTo(right,endY);
  roofRailMask.lineTo(right,endY+3);
  roofRailMask.lineTo(left,y+3);
  roofRailMask.closePath();
 }
 for(const [x,y] of posts) roofRailMask.rect(x-2,y,4,deck-y);
}
roofRail(324,684,262,259,280,277,308,[[327,262],[368,262],[420,262],[492,261],[543,261],[590,260],[641,260]]);
roofRail(960,1220,173,173,189,189,211,[[960,173],[977,173],[997,173],[1037,173],[1077,173],[1117,173],[1158,173],[1198,173]]);
roofRail(1280,1490,262,262,278,278,298,[[1303,262],[1357,262],[1411,262],[1467,262]]);
function newScope() {
 return {x:410,y:269,mag:4,reload:0,cool:0,shot:0,misses:0,done:0,elapsed:0,guards:scopePatrols.map(route=>({route}))};
}
function roofPatrolPose(guard) {
 if(guard.stopped) return guard.stopped;
 const {left,right,height,speed,offset}=guard.route;
 const distance=right[0]-left[0],walkTime=distance/speed,pause=.8;
 const t=(scope.elapsed+offset)%(2*(walkTime+pause));
 const returning=t>=walkTime+pause;
 const legTime=t%(walkTime+pause);
 const traveled=Math.min(distance,legTime*speed);
 const progress=(returning?distance-traveled:traveled)/distance;
 return {x:left[0]+distance*progress,foot:left[1]+(right[1]-left[1])*progress,height,
  face:returning?-1:1,walking:legTime<walkTime,step:traveled};
}
function roofTarget(guard) {
 const {x,foot,height}=roofPatrolPose(guard);
 return {x,y:foot-height*.55};
}
function panScope(dx,dy) {
 scope.x=Math.max(151,Math.min(roofW-86,scope.x+dx));
 scope.y=Math.max(129,Math.min(roofH-75,scope.y+dy));
}
function updateScope(dt) {
 scope.elapsed+=dt;
 if(scope.reload>0) {
  scope.reload=Math.max(0,scope.reload-dt);
  if(scope.reload===0) {scope.mag=4;tone(680,.045,'triangle',.05)}
 }
 const dx=moveX(),dy=moveY(),length=Math.hypot(dx,dy)||1;
 panScope(dx*295*dt/length,dy*185*dt/length);
 scope.cool=Math.max(0,scope.cool-dt);
 scope.shot=Math.max(0,scope.shot-dt);
 if(scope.done>0) {
  scope.done-=dt;
  if(scope.done<=0) startCutscene(roofClear);
 }
}
function fireScope() {
 if(scope.reload>0||scope.cool>0||scope.done>0) return;
 if(scope.mag===0) {reload();return}
 scope.mag--;
 scope.cool=.52;
 scope.shot=.16;
 tone(100,.16,'square',.065);
 const hit=scope.guards.find(guard=>{
  if(guard.down) return false;
  const p=roofTarget(guard),height=guard.route.height;
  return Math.abs(scope.x-p.x)<height*.29&&Math.abs(scope.y-p.y)<height*.44;
 });
 if(hit) {
  hit.stopped=roofPatrolPose(hit);
  hit.down=true;
  hit.downAt=scope.elapsed;
  score+=250;
  if(scope.guards.every(guard=>guard.down)) scope.done=.83;
 } else {
  scope.misses++;
  if(scope.misses===3) {
   roofAlert=true;

   tone(230,.20,'triangle',.06);
  }
 }
}
let litLookoutArt;
function roofLookoutInLight() {
 if(!litLookoutArt) {
  litLookoutArt=document.createElement('canvas');
  litLookoutArt.width=lookoutArt.width;
  litLookoutArt.height=lookoutArt.height;
  const light=litLookoutArt.getContext('2d');
  light.filter='brightness(1.32) contrast(1.04)';
  light.drawImage(lookoutArt,0,0);
 }
 return litLookoutArt;
}
function drawRoofLookout(guard) {
 const pose=roofPatrolPose(guard);
 const {x,foot,height,face,walking,step}=pose;
 const fall=guard.down?scope.elapsed-guard.downAt:0;
 const resting=guard.down&&fall>=.26;
 ctx.save();
 ctx.translate(x,foot);
 ellipse(resting?-face*height*.4:0,1,resting?height*.52:height*.30,height*.054,'#080e16bb');
 if(!lookoutArt.naturalWidth) {
  const scale=height/158;
  ctx.scale(scale,scale);
  if(guard.down) drawFallen({face,dead:fall,y:0},0);
  else drawEnemy({face,action:walking?'walk':'idle',step:step*.47},0,0);
 } else {
  const scale=height/154;
  ctx.scale(face*scale,scale);
  if(resting) {
   ctx.drawImage(lookoutArt,144,352,288,176,-164,-167,288,176);
  } else {
   const frame=walking&&!guard.down?Math.floor(step/(height*.64)*6)%6:6;
   if(guard.down) ctx.rotate(-Math.PI*.5*(fall/.26)**1.45);
   ctx.drawImage(guard.down?lookoutArt:roofLookoutInLight(),frame%3*144,Math.floor(frame/3)*176,144,176,-72,-167,144,176);
  }
 }
 ctx.restore();
}
function drawRoofScene() {
 if(roofArt.naturalWidth) {
  ctx.drawImage(roofArt,0,0,roofW,roofH);
  // Fade below the parapet when the lens points at the lower roof.
  const shadow=ctx.createLinearGradient(0,roofH-55,0,roofH);
  shadow.addColorStop(0,'#0b132000');
  shadow.addColorStop(1,'#0b1320');
  rect(0,roofH-55,roofW,55,shadow);
 }
 for(const guard of scope.guards) drawRoofLookout(guard);
 if(roofArt.naturalWidth) {
  ctx.save();
  ctx.clip(roofRailMask);
  ctx.drawImage(roofArt,0,0,roofW,roofH);
  ctx.restore();
 }
 for(let i=0;i<100;i++) {
  const x=((i*83-scope.elapsed*(21+i%11))%roofW+roofW)%roofW;
  const y=(i*113+scope.elapsed*(168+i%17*4))%590;
  line(x,y,x-3,y+13+i%6,i%5===0?'#c4d9ef60':'#93b4d02d',.8);
 }
}
function drawScope() {
 const cx=W/2,cy=H/2,radius=scopeRadius;
 rect(0,0,W,H,'#080f19');
 if(roofArt.naturalWidth) {
  if(!roofPeripheral) {
   roofPeripheral=document.createElement('canvas');
   roofPeripheral.width=W/2;
   roofPeripheral.height=H/2;
   const blur=roofPeripheral.getContext('2d');
   blur.filter='blur(6px)';
   blur.globalAlpha=.36;
   blur.drawImage(roofArt,-11,-12,W/2+22,H/2+24);
  }
  ctx.drawImage(roofPeripheral,0,0,W,H);
 }
 const outside=ctx.createRadialGradient(cx,cy,radius-10,cx,cy,W*.58);
 outside.addColorStop(0,'#070d1460');
 outside.addColorStop(1,'#070d14f4');
 rect(0,0,W,H,outside);
 ellipse(cx,cy,radius+18,radius+18,'#090d12');
 ellipse(cx,cy,radius+11,radius+11,'#2d363d');
 ellipse(cx,cy,radius+7,radius+7,'#111921');
 ctx.save();
 ctx.beginPath();
 ctx.arc(cx,cy,radius,0,Math.PI*2);
 ctx.clip();
 rect(cx-radius,cy-radius,2*radius,2*radius,'#0b1320');
 const recoil=scope.shot/.16;
 ctx.translate(cx-scope.x*scopeZoom,cy-scope.y*scopeZoom+recoil*recoil*13);
 ctx.scale(scopeZoom,scopeZoom);
 drawRoofScene();
 ctx.restore();
 const glass=ctx.createRadialGradient(cx,cy,118,cx,cy,radius);
 glass.addColorStop(0,'#07202a00');
 glass.addColorStop(.72,'#081c3440');
 glass.addColorStop(1,'#080e1ce0');
 ellipse(cx,cy,radius,radius,glass);
 if(scope.shot>.11) ellipse(cx,cy,radius,radius,'#f5d39816');
 for(const direction of [-1,1]) {
  for(const [dx,dy] of [[direction,0],[0,direction]]) {
   line(cx+dx*15,cy+dy*15,cx+dx*151,cy+dy*151,'#dde3d68f',1);
   line(cx+dx*151,cy+dy*151,cx+dx*(radius-5),cy+dy*(radius-5),'#111c25dd',2);
  }
 }
 ellipse(cx,cy,2,2,'#ffba8c');
 ctx.strokeStyle='#a5b5bf80';
 ctx.lineWidth=1.5;
 ctx.beginPath();
 ctx.arc(cx,cy,radius+3,Math.PI*1.14,Math.PI*1.73);
 ctx.stroke();
 ctx.strokeStyle='#788c9860';
 ctx.beginPath();
 ctx.arc(cx,cy,radius+3,Math.PI*.09,Math.PI*.35);
 ctx.stroke();
 if(roofAlert&&!scope.done&&mode==='play') {
  rect(425,55,250,48,'#14212df0');
  text(mobileControls?'ENTER THE YARD  ›':'ENTER  ·  LEAVE ROOF',550,85,16,C.lime,'center');
 }
 const left=scope.guards.filter(guard=>!guard.down).length;
 text('BAY 3  /  WAREHOUSE ROOFLINE',38,43,16,'#f3e5ce');
 text('LOOKOUTS  '+left+' / 4',38,68,12,C.lime);
 text(scope.reload>0?'RELOADING…':'AMMO  '+scope.mag+' / 4',1057,43,14,'#f3e5ce','right');
 text(roofAlert?'YARD ALERTED':'MISSES  '+scope.misses+' / 3',1057,68,12,scope.misses?C.orange:'#afbdbe','right');
 const hint=mobileControls?'DRAG TO PAN  ·  TAP SHOOT':'DRAG OR ARROWS TO PAN  ·  CLICK OR L TO FIRE  ·  R RELOAD';
 if(mode==='play') {
  if(scope.done>0) text(roofAlert?'YARD ALERTED':'ROOFLINE CLEAR',cx,mobileControls?31:563,13,C.lime,'center');
  else if(mobileControls) text(hint,38,92,11,'#f2dfbc');
  else text(hint,cx,563,13,'#f2dfbc','center');
 }
}
function showStoryPanel(panel) {
 if (panel===0&&wreckArt.naturalWidth) {
  const {width,height}=wreckArt;
  ctx.drawImage(wreckArt,width*.34,height*.37,width*.48,height*.48,0,0,W,H);
  return;
 }
 const image=panel>=4?raidStory:storyArt;
 if (!image.naturalWidth) return;
 const tile=panel%4,width=image.width/2,height=image.height/2;
 ctx.drawImage(image,tile%2*width,Math.floor(tile/2)*height,width,height,0,0,W,H);
}
function drawRoom(panel) {
 const image=panel>=4?warehouseArt:chapterArt;
 if(!image.naturalWidth) {showStoryPanel(3);return}
 const sw=image.width/2,sh=image.height/2;
 ctx.drawImage(image,panel%2*sw,Math.floor(panel%4/2)*sh,sw,sh,0,0,W,H);
}
function drawChapterProp(frame,x,y,w,h) {
 if(!chapterProps.naturalWidth) {rect(x,y,w,h,'#a58c64');return}
 const width=chapterProps.width/3;
 ctx.drawImage(chapterProps,frame*width,0,width,chapterProps.height,x,y,w,h);
}
function drawSteelShutter(shutter,x) {
 const width=shutter.right-shutter.left,y=shutter.y-135-(shutter.drop||0);
 rect(x-5,y-6,width+10,145,'#151d22');
 rect(x,y,width,134,'#364746');
 for(let row=0;row<11;row++) {
  rect(x,y+row*12,width,2,'#17252b');
  rect(x+2,y+row*12+2,width-4,2,'#657674');
 }
 rect(x,y+124,width,9,'#bf975e');
 for(let i=0;i<width-7;i+=16) {
  poly([[x+i,y+133],[x+i+7,y+124],[x+i+13,y+124],[x+i+6,y+133]],'#2d3333');
 }
}
function drawPumpSteam(leader) {
 if(leader.steamClock<2.2||leader.steamClock>=4.35) return;
 const active=leader.steamActive;
 rect(458,513,237,41,active?'#c5dbe32c':'#f7ad6453');
 if(active) {
  for(let i=0;i<22;i++) {
   const life=(time*(.9+i%3*.28)+i*.073)%1;
   const x=560+(i-10)*life*11+Math.sin(i+time*4)*9;
   ellipse(x,536-life*(35+i%4*27),10+life*16,5+life*10,'rgba(198,226,222,'+(.17*(1-life))+')');
  }
 } else {
  line(458,513,695,513,'#f7ad64aa',2);
  text('STEAM',576,507,12,'#ffc387','center');
 }
}
function drawTowpathBollards() {
 for(const [x,y] of [[869,461],[894,513]]) {
  ellipse(x+3,y,12,4,'#080e19aa');
  rect(x-4,y-43,9,44,'#242d35');
  rect(x-3,y-42,2,40,'#6e7574');
  rect(x-5,y-36,11,5,'#dcb365');
  ellipse(x,y-43,4.5,3,'#767a73');
 }
}
// Tight sprite bounds exclude the transparent space above each prop.
const coverSprites=[
 {sx:28,sy:208,w:456,h:274},
 {sx:540,sy:108,w:456,h:374},
 {sx:28,sy:719,w:456,h:275},
 {sx:540,sy:706,w:456,h:288},
];
function drawWarehouseCover(cover,x) {
 if(!warehouseCoverArt.naturalWidth) return;
 const prop=cover.prop??(cover.frame===0?1:3);
 const sprite=coverSprites[prop];
 const width=cover.right-cover.left;
 const height=width*sprite.h/sprite.w;
 const floor=cover.y+5;
 ctx.save();
 ctx.globalAlpha=.11;
 ctx.translate(x,floor+2);
 ctx.scale(width/sprite.w,.18);
 ctx.translate(0,sprite.h);
 ctx.scale(1,-1);
 ctx.drawImage(warehouseCoverArt,sprite.sx,sprite.sy,sprite.w,sprite.h,0,0,sprite.w,sprite.h);
 ctx.restore();
 ellipse(x+width/2,floor+2,width*.44,4,'#07141d88');
 ctx.drawImage(warehouseCoverArt,sprite.sx,sprite.sy,sprite.w,sprite.h,
  x,floor-height,width,height);
}
function drawGunRun() {
 const run=gunRun(),leg=gunLeg();
 if(run.image.naturalWidth) {
  ctx.drawImage(run.image,-camera,0,run.width,H);
  if(gunExitTime>0) {
   const {left,right,top,bottom,split}=run.door;
   const x=left-camera,width=right-left,height=bottom-top;
   const opening=Math.min(1,gunExitTime/.44);
   ctx.save();
   ctx.beginPath();
   ctx.rect(x,top,width,height);
   ctx.clip();
   rect(x,top,width,height,'#121e27');
   glow(x+width*.22,bottom,107,'#f3b16a39');
   const scaleX=run.image.width/run.width,scaleY=run.image.height/H;
   if(split) {
    const half=width/2,travel=opening*half*.58;
    for(const side of [0,1]) {
     const offset=half*side;
     ctx.drawImage(run.image,(left+offset)*scaleX,top*scaleY,half*scaleX,height*scaleY,
      x+offset+(side===0?-travel:travel),top,half,height);
    }
   } else ctx.drawImage(run.image,left*scaleX,top*scaleY,width*scaleX,height*scaleY,x,top-opening*130,width,height);
   ctx.restore();
  }
 } else {
  rect(0,0,W,H,'#203040');
  rect(0,418,W,H-418,'#394042');
 }
 const x=leg.gate-camera;
 const final=gunSection===run.sections.length-1;
 const ready=enemies.every(e=>e.hp<=0);
 if(x>=15&&x<=W+15) {
  const color=ready?C.lime:'#e7a25b';
  if(final) {
   rect(x-7,363,15,117,'#2b393c');
   rect(x-8,363,16,25,'#10252d');
   glow(x,374,26,color+'55');
   rect(x-4,369,8,8,color);
  }
  if(ready||Math.abs(hero.x-leg.gate)<105) {
   const y=mobileControls?250:307,mark=ready?(final?'SWITCH  ›':'GO  ›'):'CLEAR TO ADVANCE';
   const markX=Math.min(x-12,W-151);
   rect(markX,y-15,mark.length*8+14,21,'#101c26e5');
   text(mark,markX+7,y,13,color);
  }
 }
 if(worksRoom().id==='yard') {
  for(let i=0;i<62;i++) {
   const x=((i*103-time*(52+i%5)-camera)%W+W)%W;
   const y=(i*127+time*(223+i%13))%H;
   line(x,y,x-3,y+12,'#abc9e02b');
  }
 }
}
function drawBattle() {
 if(isScoped()) {drawScope();return}
 if(mission===3) drawRoom(wave-1);
 else if(mission===2) {
  const room=worksRoom();
  if(gunRun()) drawGunRun();
  else drawRoom(room.panel??2);
  const floorTone=ctx.createLinearGradient(0,407,0,585);
  floorTone.addColorStop(0,'#13203200');
  floorTone.addColorStop(.44,'#13203229');
  floorTone.addColorStop(1,'#13203216');
  rect(0,407,W,H-407,floorTone);
 } else street();
 if(mission===3&&wave===2) {
  drawMopedSprite(930,472,-1,0,.89);
  drawTowpathBollards();
 }
 for(const moped of parkedMopeds) drawMopedSprite(moped.x-camera,moped.y,-1,0,.89);
 if(towpathKey) {
  const y=towpathKey.y-26+Math.sin(time*5)*3;
  glow(towpathKey.x,y,37,'#ffbf4770');
  drawChapterProp(2,towpathKey.x-23,y-17,46,32);
  text('BAY 3',towpathKey.x,y-22,14,C.lime,'center');
 }

 if(raidAlarm&&['dispatch','armory'].includes(worksRoom()?.id)) {
  const strength=.11+Math.sin(time*3)*.035;
  glow(890,126,160,'rgba(240,63,44,'+strength+')');
 }
 const leader=enemies.find(e=>e.boss&&e.hp>0);
 if(leader?.bossStage===2) drawPumpSteam(leader);
 if(isStealth()) drawStealthFloor();
 if(worksRoom()?.automatic&&!hasAutomatic) {
  const x=219-camera;
  glow(x,458,31,'#fac26b40');
  text('AUTOMATIC',x,447,14,C.lime,'center');
  drawChapterProp(1,x-28,457,56,30);
 }
 if (mission===1 && wave<carparkWaves.length && grinderX-camera<W+90) drawGrinder(grinderX-camera,439);
 if(worksRoom()?.id==='workshop') {
  const stop=workshopStops[workshopStep];
  const x=stop.x-camera,y=stop.y;
  ellipse(x,y,30,8,'#d1f66b60');
  if(workshopStep<2) {
   rect(x-10,y-15,20,14,'#87674a');
   rect(x-8,y-17,16,13,'#e6ddba');
   for(let i=0;i<3;i++) rect(x-5,y-14+i*3,9,1,'#525452');
  }
  text(stop.label,x,y+21,12,C.lime,'center');
 }
 const grabTarget=openingBrawl()?throwTarget():null;
 const objects=[{x:hero.x,y:hero.y,player:true},...enemies,...activeCover().map(c=>({...c,cover:true,x:c.left}))];
 objects.sort((a,b)=>(a.hp<=0?0:a.y+(a.player&&!isStealth()?20:0))-(b.hp<=0?0:b.y+(b.player&&!isStealth()?20:0)));
 for (const entity of objects) {
  const x=entity.x-camera;
  if (x<-150||x>W+150) continue;
  if(entity.cover) {
   if(entity.shutter) drawSteelShutter(entity,x);
   else drawWarehouseCover(entity,x);
   continue;
  }
  if (entity.player) {
   if(openingBrawl()) ellipse(x,entity.y+3,26,5,'#b4d8bc70');
   drawHero(x,entity.y);
   continue;
  }
  if (entity.hp<=0) {drawFallen(entity,x);continue}
  if(entity.knockdown>0) {
   const age=knockdownDuration-entity.knockdown;
   const poseAge=entity.knockdown<.25?entity.knockdown/.25*fallDuration:age*2;
   drawFallen(entity,x,poseAge);
   continue;
  }
  if(entity.ride>0) {
   drawMopedSprite(x,entity.y,-1,entity.mopedFrame,.89);
  } else {
   drawEnemy(entity,x,entity.y);
  }
  if (entity.hit>0) glow(x,entity.y-85,55,'#ffb27335');
  if(entity===grabTarget) {
   rect(x-78,entity.y-210,156,24,'#0a1723ed');
   text(mobileControls?'PUNCH TO THROW':'J TO THROW',x,entity.y-193,15,C.lime,'center');
  }
  if(entity.action==='guard') text(entity.braceTime>0?'BRACED':'GUARD',x,entity.y-172,12,'#c0d8ed','center');
  if(entity.attackPhase==='windup') {
   const style=enemyStyles[entity.style]||enemyStyles.bruiser;
   const warning=entity.kickReply?'COUNTER':entity.enraged?'ENRAGED':entity.style==='charger'?'RUSH':entity.style==='flanker'?'QUICK':entity.style==='guard'?'JAB':'SWING';
   const urgent=entity.timer<=Math.min(.20,(entity.kickReply?.32:style.windup)*.52);
   const warningColor=urgent?'#fff0bb':entity.style==='guard'?'#a9d4ec':C.orange;
   text(warning,x,entity.y-182,12,warningColor,'center');
   const reach=entity.kickReply?113:Math.min(118,Math.max(48,style.reach-17));
   line(x+entity.face*28,entity.y+4,x+entity.face*reach,entity.y+4,urgent?'#fff0bb9a':'#ff845a82',urgent?3:2);
  }
  if(entity.counterOpen>0) {
   glow(x,entity.y-95,55,'#d1f66b35');
   text('COUNTER OPEN',x,entity.y-183,11,C.lime,'center');
  }
  if(entity.grinderBoss) {
   if(entity.phase==='windup') {
    const rush=entity.pattern==='rush';
    const end=x+entity.face*(rush?222:141);
    const depth=rush?34:24;
    rect(Math.min(x,end),entity.lane-depth,Math.abs(end-x),depth*2,rush?'#ff71465c':'#ffb76742');
    const ready=rush&&entity.phaseTime<=.26;
    text(rush?(ready?'DODGE NOW':'RUSH'):'SWEEP',x,entity.y-181,17,ready?C.lime:C.orange,'center');
   }
   if(entity.phase==='exposed') text('COUNTER NOW',x,entity.y-181,14,C.lime,'center');
  }
  if(entity.ranged&&(entity.aim>0||entity.burst>0)) {
   const end=entity.x+entity.face*545;
   const limit=coverBetween(entity.x,end,entity.y)??end;
   const direction=entity.face, warningStart=x+direction*Math.min(42,Math.abs(limit-entity.x));
   line(warningStart,entity.y-110,limit-camera,entity.y-110,'#ff64548c',1.5);
   rect(Math.min(x,limit-camera),entity.y-5,Math.abs(entity.x-limit),10,'#ff815638');
   text('!',x,entity.y-176,19,C.orange,'center');
  }
  if (openingBrawl()||entity.hp<entity.maxHp||entity.boss||entity.grinderBoss) {
   rect(x-28,entity.y-165,56,5,'#11272c');
   rect(x-28,entity.y-165,56*entity.hp/entity.maxHp,5,C.orange);
  }
  if (entity.boss) drawLeaderTell(entity,x);
  if (entity.rider) text(entity.attackPhase==='recover'?'COUNTER NOW':'MOPED RIDER',x,entity.y-174,11,C.lime,'center');
 }
 for(const tracer of tracers) line(tracer.startX-camera,tracer.y,tracer.endX-camera,tracer.endY,'#fff3acaa',2);
 for(const round of projectiles) line(round.x-camera,round.y-110,round.x-camera-round.vx*.055,round.y-110,'#ff925c',4);
 const target=mode==='play'&&isArmed()?gunTarget():null;
 if(target) {
  const x=target.x-camera,y=target.y-110;
  ctx.strokeStyle=fireCooldown>0||reloadTime>0?'#f3c69b85':'#fff2bb';
  ctx.lineWidth=2;
  line(x-9,y,x-5,y,ctx.strokeStyle,2);
  line(x+5,y,x+9,y,ctx.strokeStyle,2);
 }
 for(const burst of impactBursts) {
  const x=burst.x-camera, y=burst.y;
  const progress=1-burst.life/.23;
  const radius=5+burst.power*(.7+progress*2.25);
  ctx.save();
  ctx.globalAlpha=(1-progress)*.95;
  for(let i=0;i<7;i++){
   const angle=i*2*Math.PI/7;
   const inner=radius*.48,outer=radius*(i%2===0?1.45:1);
   line(x+Math.cos(angle)*inner,y+Math.sin(angle)*inner,
    x+Math.cos(angle)*outer,y+Math.sin(angle)*outer,burst.color,burst.power>=8?3:2);
  }
  glow(x,y,radius*.72,burst.color+'88');
  if(progress<.32) rect(x-2,y-2,5,5,'#fff3c9');
  ctx.restore();
 }
 for (const p of particles) rect(p.x-camera,p.y,4,4,p.color);
 for (const f of floaters) {
  ctx.globalAlpha=Math.min(1,f.life*2);
  text(f.text,f.x-camera,f.y,17,f.color,'center');
  ctx.globalAlpha=1;
 }
 if(isStealth()) drawStealthPrompts();
 hud();
 if(openingBrawl()&&waveCleared()) {
  const gate=carparkWaves[wave-1].gate-camera;
  text('GO  ›',Math.min(W-72,gate+36),320,26,C.lime,'center');
 }
 if (mission===1&&wave===carparkWaves.length&&!bikeWrecked&&hero.x<grinderX-360) {
  text('BIKE  →',1040,290,23,C.lime,'right');
 }
}
function drawGetaway() {
 if (escapeStreet.naturalWidth) ctx.drawImage(escapeStreet,0,0,W,H);
 else {rect(0,0,W,H,'#13232f');rect(0,343,W,H-343,'#283b45')}
 const elapsed=time-sceneStartedAt;
 for (const vehicle of convoy) {
  const progress=elapsed-vehicle.delay;
  if (progress<0) continue;
  // Accelerate from the edge of the frame into the road.
  const travel=vehicle.speed*(progress-.54*(1-Math.exp(-progress/.54)));
  const x=vehicle.from+travel;
  if (x>W+170) continue;
  const y=vehicle.y+Math.sin(progress*16+vehicle.frame)*.75;
  ellipse(x+vehicle.width*.5,y+5,vehicle.width*.46,9,'#07121d65');
  glow(x+vehicle.width-8,y-21,45,'#ffe5ac24');
  glow(x+9,y-26,19,'#f7484647');
  if(vehicle.frame>0) {
   drawMopedSprite(x+vehicle.width/2,y,1,vehicle.frame,vehicle.width/mopedWidth,false);
  } else if (escapeVehicles.naturalWidth) {
   const cell=escapeVehicles.width/3;
   ctx.drawImage(escapeVehicles,0,0,cell,escapeVehicles.height,
    x,y-escapeVehicles.height,cell,escapeVehicles.height);
  } else if (vehicle.frame===0) {
   van(x+30,y-66);
  }
 }
 for (let i=0;i<45;i++) {
  const x=(i*83-elapsed*85)%W,y=(i*127+elapsed*241)%H;
  line(x,y,x-7,y+15,'#c3e2e42c');
 }
}
function drawStoryShot(shot) {
 const image=shot.memory!==undefined?memoryArt:introArt;
 if(!image.naturalWidth) return false;
 const panel=shot.memory??shot.intro;
 const sw=image.width/2,sh=image.height/2;
 const age=time-sceneStartedAt;
 const zoom=3+Math.min(16,Math.max(0,age)*4);
 ctx.drawImage(image,panel%2*sw+zoom,Math.floor(panel/2)*sh+zoom/2,sw-zoom*2,sh-zoom,0,0,W,H);
 const fade=Math.max(0,1-age/.28);
 if(fade>0) rect(0,0,W,H,'rgba(4,12,21,'+fade+')');
 return true;
}
function draw() {
 ctx.save();
 if (shake>0&&mode==='play') ctx.translate(Math.sin(time*116)*shake*.6,Math.cos(time*142)*shake*.39);
 if (mode==='title') {
  if(titleArt.naturalWidth) ctx.drawImage(titleArt,0,0,W,H);
  else street(true);
  for(let i=0;i<42;i++) {
   const x=(i*137-time*51)%W, y=(i*113+time*207)%H;
   line(x,y,x-5,y+12,'#afc9dc23');
  }
 } else if (mode==='cutscene'||(mode==='pause'&&previousMode==='cutscene')) {
  if (cutscene===getaway) {
   drawGetaway();
  } else if (cutscene.shots) {
   const shot=cutscene.shots[sceneStep];
   if(!drawStoryShot(shot)) {
    if(cutscene===intro&&sceneStep<3) deskScene();
    else street(true);
   }
  } else if(cutscene.room!==undefined) {
   drawRoom(cutscene.room);
   if(cutscene===underBridge) {
    const elapsed=Math.min(1,(time-sceneStartedAt)*.78);
    const x=930+(1-elapsed)**2*360;
    drawMopedSprite(x,472,-1,elapsed<1?2:0,.89);
    if(elapsed===1) drawEnemy({face:-1,action:'idle',style:'charger'},x-95,494);
    drawTowpathBollards();
   }
  } else if(cutscene===aftermath&&sceneStep<2) {
   drawRoom(1);
   rect(0,0,W,H,'#070e17b8');
   glow(550,276,160,'#f6b84930');
   drawChapterProp(2,472,202,156,125);
   text('BAY 3',550,385,34,'#f5d398','center');
  } else if(cutscene===tattooClue&&sceneStep===2) {
   if(footpathArt.naturalWidth) ctx.drawImage(footpathArt,0,0,W,H);
   else drawRoom(0);
  } else if(cutscene===aftermath&&(sceneStep===4||sceneStep===5)&&memoryArt.naturalWidth) {
   drawStoryShot({memory:2});
  } else if ((cutscene.art[sceneStep]>=4?raidStory:storyArt).naturalWidth) {
   showStoryPanel(cutscene.art[sceneStep]);
  } else {
   street();
  }
 } else {
  drawBattle();
 }
 ctx.restore();
 if(mode==='play'&&damageFlash>0) {
  const vignette=ctx.createRadialGradient(W/2,H/2,175,W/2,H/2,W*.58);
  vignette.addColorStop(0,'transparent');
  vignette.addColorStop(1,'rgba(200,44,34,'+(damageFlash/.22*.55)+')');
  ctx.fillStyle=vignette;
  ctx.fillRect(0,0,W,H);
 }
}
function loop(ts){const dt=Math.min(.033,(ts-last)/1000||.016);last=ts;if(mode!=='pause')time+=dt;update(dt);renderFrame();requestAnimationFrame(loop)}
window.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key))e.preventDefault();keys[e.key.length===1?e.key.toLowerCase():e.key]=true;if(e.repeat)return;if(e.key==='Enter'&&mobileControls)requestMobilePresentation();if(e.key==='Enter')next();if(e.key.toLowerCase()==='p'||e.key==='Escape')togglePause();if(e.key===' ')dodge();if(e.key.toLowerCase()==='c')toggleCrouch();if(e.key.toLowerCase()==='x')knife();if(e.key.toLowerCase()==='j')attack('punch');if(e.key.toLowerCase()==='k')attack('kick');if(e.key.toLowerCase()==='l')pressFire();if(e.key.toLowerCase()==='r')reload()});window.addEventListener('keyup',e=>keys[e.key.length===1?e.key.toLowerCase():e.key]=false);window.addEventListener('blur',()=>{Object.keys(keys).forEach(k=>keys[k]=false);if(mode==='play')togglePause()});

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
  const shade=ctx.createLinearGradient(0,0,720,0);
  shade.addColorStop(0,'#080f1ce8');
  shade.addColorStop(.58,'#080f1c82');
  shade.addColorStop(1,'#080f1c00');
  ctx.fillStyle=shade;
  ctx.fillRect(0,0,W,H);
  text('WOLVERHAMPTON',69,126,16,'#f0a65d');
  rect(70,145,65,3,'#f0a65d');
  text('LOCK &',62,235,101,'#fbebce');
  text('LOAD',62,315,101,'#fbebce');
  rect(70,365,248,49,'#f0a65d');
  text(checkpoint?'CONTINUE   ›':'START GAME   ›',91,397,19,'#151b27');
  if(checkpoint) {
   text(checkpoints[checkpoint.id].label.toUpperCase(),70,440,13,'#d4dbda');
   rect(70,455,170,36,'#0d1826d9');
   text(mobileControls?'NEW GAME':'N  NEW GAME',84,478,13,'#f0a65d');
  } else text(mobileControls?'TAP TO START':'PRESS ENTER TO START',70,447,12,'#d4dbda');
 }else if(mode==='cutscene'){
  const [speaker,dialogue]=cutscene.lines[sceneStep];
  const top=cutscene===getaway||cutscene===underBridge?24:460;
  rect(30,top,1040,114,'#0b1827f4');
  rect(30,top,4,114,'#eaa15a');
  text(speaker,52,top+29,14,'#eaa15a');
  if(cutscene===intro) text('0'+(sceneStep+1)+' / 0'+cutscene.lines.length,1040,top+29,12,'#b7c7c9','right');
  wrapText(dialogue,52,top+59,976,19);
  text(sceneStep===cutscene.lines.length-1?cutscene.button+' >':'CONTINUE >',1040,top+100,13,'#ddd8bd','right');
 }else if(['pause','win','lost'].includes(mode)){
  rect(0,0,W,H,'#07131ce0');const win=mode==='win',paused=mode==='pause';
  text(paused?'PAUSED':win?'ONE LONG NIGHT':'CLOCKED OUT',W/2,230,48,'#eee9db','center');
  const message=paused?'':win?score.toLocaleString()+' POINTS':checkpoint?'Retry from '+checkpoints[checkpoint.id].label+'.':'Dave went down. Try the car park again.';
  text(message,W/2,278,17,'#b6c1b8','center');
  if(win) text(raidAlarm?'WAREHOUSE ALERTED':'WAREHOUSE INFILTRATED QUIETLY',W/2,302,11,'#e4b87f','center');
  menuButton(paused?'RESUME':win?'PLAY AGAIN':'TRY AGAIN',410,320);
  if(paused){text('RESTART',W/2,410,15,'#adb9b2','center');text('REPLAY INTRO',W/2,451,15,'#adb9b2','center')}
 }
 if(!mobileControls){text(sound?'M: SOUND ON':'M: SOUND OFF',W-190,589,10,'#b1bcb0','right');text('P: PAUSE',W-94,589,10,'#b1bcb0','right');text('F: FULL',W-12,589,10,'#b1bcb0','right');}
}
function toggleSound(){sound=!sound;if(sound)tone(420,.2,'sine',.05)}
function lockLandscape(){try{const result=screen.orientation?.lock?.('landscape');result?.catch?.(()=>{})}catch{}}
function requestMobilePresentation(){if(!mobileControls||mobilePresentationRequested)return;mobilePresentationRequested=true;if(document.fullscreenElement){lockLandscape();return}try{const result=canvas.requestFullscreen?.({navigationUI:'hide'});if(result?.then)result.then(lockLandscape).catch(lockLandscape);else lockLandscape()}catch{lockLandscape()}}
function toggleFullscreen(){if(document.fullscreenElement){document.exitFullscreen?.();try{screen.orientation?.unlock?.()}catch{};return}if(mobileControls){mobilePresentationRequested=false;requestMobilePresentation();return}canvas.requestFullscreen?.()}
function clearInputs(){for(const key of Object.keys(keys))keys[key]=false;pointerKeys.clear();scopePointer=null;fireBuffer=0}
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
 touchButtons.push(make('l','SHOOT',width-12-2*size-gap,controlTop+2*(size+gap)),
  make('r','RELOAD',width-12-2*size-gap,controlTop),
  make('c','CROUCH',width-12-2*size-gap,controlTop),
  make('x','KNIFE',width-12-2*size-gap,controlTop+2*(size+gap)));
 const toolbarY=Math.max(8,height-40);
 systemButtons=[{label:'SOUND',x:width/2-101,y:toolbarY,w:64,h:34,action:toggleSound},
 {label:'PAUSE',x:width/2-32,y:toolbarY,w:64,h:34,action:togglePause},
 {label:'FULL',x:width/2+37,y:toolbarY,w:64,h:34,action:toggleFullscreen}];
}

const controlFrames=['ArrowLeft','ArrowUp','ArrowDown','ArrowRight','j','k',' ','l','r','SOUND','PAUSE','FULL'];
function drawTouchIcon(key,x,y,size,pressed=false) {
 const stealthKey=['c','x'].indexOf(key);
 const image=stealthKey>=0?warehouseControls:touchArt;
 const frame=stealthKey>=0?stealthKey:controlFrames.indexOf(key);
 if(!image.naturalWidth||frame<0) return false;
 ctx.save();
 ctx.globalAlpha=pressed?1:.76;
 const cell=image.height;
 const shrink=pressed?3:0;
 ctx.drawImage(image,frame*cell,0,cell,cell,x+shrink,y+shrink,size-2*shrink,size-2*shrink);
 ctx.restore();
 return true;
}
function renderFrame(){
 const v=viewport;ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#05080d';ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.setTransform(v.dpr*v.scale,0,0,v.dpr*v.scale,v.dpr*v.x,v.dpr*v.y);ctx.save();ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();draw();drawInterface();ctx.restore();
 if(mobileControls){
  ctx.setTransform(v.dpr,0,0,v.dpr,0,0);
  if(mode==='play')for(const b of activeTouchButtons()){
   const arrow=b.key.startsWith('Arrow');
   const pressed=Boolean(keys[b.key]||b.key==='c'&&crouched||b.key==='x'&&quietKnifeTarget());
   const center=b.x+b.w/2;
   const hasIcon=drawTouchIcon(b.key,b.x,b.y,b.w,pressed);
   if(!hasIcon) ellipse(center,b.y+b.h/2,b.w*.46,b.h*.46,'#14202ebd');
   if(!arrow) {
    const width=b.label.length*6.3+8;
    rect(center-width/2,b.y+b.h-15,width,13,'#0d1723dc');
    text(b.label,center,b.y+b.h-5,10,'#fff4dc','center');
   } else if(!hasIcon) text(b.label,center,b.y+b.h/2+5,21,'#f1e6cb','center');
  }
  for(const b of systemButtons){
   const label=b.label==='SOUND'?(sound?'ON':'OFF'):b.label==='PAUSE'&&mode==='pause'?'RESUME':b.label;
   if(drawTouchIcon(b.label,b.x+3,b.y,32)) text(label,b.x+47,b.y+20,8,'#e5e4da','center');
   else text(label,b.x+b.w/2,b.y+21,10,'#c9d1ca','center');
  }
 }
}
function pointerPosition(e){const box=canvas.getBoundingClientRect();const screenX=(e.clientX-box.left)*viewport.screenWidth/box.width,screenY=(e.clientY-box.top)*viewport.screenHeight/box.height;return viewport.rotated?{x:screenY,y:viewport.height-screenX}:{x:screenX,y:screenY}}
function containsPoint(b,p){return p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h}
function releasePointer(id){const key=pointerKeys.get(id);pointerKeys.delete(id);if(key&&!Array.from(pointerKeys.values()).includes(key))keys[key]=false}
function activeTouchButtons(){
 return touchButtons.filter(({key})=>{
  if(key==='l'||key==='r') return weaponReady()||isScoped();
  if(key==='c'||key==='x') return isStealth();
  if(isScoped()) return key.startsWith('Arrow');
  return true;
 });
}
function holdButton(e,p){const button=activeTouchButtons().find(b=>containsPoint(b,p));if(button&&pointerKeys.get(e.pointerId)===button.key)return;releasePointer(e.pointerId);if(button){pointerKeys.set(e.pointerId,button.key);keys[button.key]=true;if(button.key===' ')dodge();else if(button.key==='j')attack('punch');else if(button.key==='k')attack('kick');else if(button.key==='l')pressFire();else if(button.key==='r')reload();else if(button.key==='c')toggleCrouch();else if(button.key==='x')knife()}}
canvas.addEventListener('pointerdown',e=>{
 e.preventDefault();canvas.focus();if(e.pointerType==='touch'&&!mobileControls){mobileControls=true;resizeViewport()}if(mobileControls)requestMobilePresentation();
 const p=pointerPosition(e);
 if(mobileControls){const button=systemButtons.find(b=>containsPoint(b,p));if(button){button.action();return}}
 const x=(p.x-viewport.x)/viewport.scale,y=(p.y-viewport.y)/viewport.scale;
 if(!mobileControls&&y>572&&y<H){if(x>W-90)toggleFullscreen();else if(x>W-180)togglePause();else if(x>W-330)toggleSound();return}
 if(mode==='title'&&checkpoint&&x>=70&&x<=240&&y>=455&&y<=491){beginIntro();return}
 if(mode==='title'||mode==='cutscene'){if(x>=0&&x<=W&&y>=0&&y<=H)next();return}
 if(mode==='pause'){if(y>428&&y<H)beginIntro();else if(y>380&&y<H)retryMission();else if(y>=0&&y<H)togglePause();return}
 if(mode==='win'||mode==='lost'){if(y>=0&&y<H)next();return}
 if(isScoped()&&mode==='play'&&roofAlert&&!scope.done&&x>=425&&x<=675&&y>=55&&y<=103) {
  startCutscene(roofClear);
  return;
 }
 if(isScoped()&&mode==='play'&&!(mobileControls&&activeTouchButtons().some(b=>containsPoint(b,p)))) {
  scopePointer={id:e.pointerId,point:p,moved:0};
  canvas.setPointerCapture(e.pointerId);
  return;
 }
 if(mobileControls){canvas.setPointerCapture(e.pointerId);holdButton(e,p)}
});
canvas.addEventListener('pointermove',e=>{
 if(scopePointer?.id===e.pointerId&&mode==='play'&&isScoped()) {
  const p=pointerPosition(e);
  const dx=p.x-scopePointer.point.x,dy=p.y-scopePointer.point.y;
  panScope(-dx/viewport.scale/scopeZoom,-dy/viewport.scale/scopeZoom);
  scopePointer.point=p;
  scopePointer.moved+=Math.hypot(dx,dy);
 } else if(canvas.hasPointerCapture(e.pointerId)&&mode==='play') holdButton(e,pointerPosition(e));
});
canvas.addEventListener('pointerup',e=>{
 if(scopePointer?.id!==e.pointerId) return;
 const tap=scopePointer.moved<5;
 scopePointer=null;
 if(tap&&e.pointerType!=='touch'&&mode==='play'&&isScoped()) shoot();
});
canvas.addEventListener('lostpointercapture',e=>{if(scopePointer?.id===e.pointerId)scopePointer=null;});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>releasePointer(e.pointerId));
window.addEventListener('keydown',e=>{if(e.repeat)return;if(e.key.toLowerCase()==='m')toggleSound();if(e.key.toLowerCase()==='n'&&mode==='title'&&checkpoint)beginIntro();if(e.key.toLowerCase()==='f')toggleFullscreen();if(e.key.toLowerCase()==='r'&&mode==='pause')retryMission()});
window.addEventListener('resize',()=>{clearInputs();resizeViewport()});window.addEventListener('orientationchange',()=>{clearInputs();resizeViewport()});screen.orientation?.addEventListener?.('change',resizeViewport);
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInputs();if(mode==='play')togglePause()}});
resizeViewport();
requestAnimationFrame(loop);
