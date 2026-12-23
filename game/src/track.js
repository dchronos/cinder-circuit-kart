// Centreline geometry is shared by the physics, minimap and painted causeway.
const anchors = [[650,790],[850,790],[1300,790],[1570,690],[1680,470],[1540,260],[1320,260],[1170,110],[930,110],[780,260],[530,245],[315,145],[145,290],[180,540],[310,720]];
const mix = (a,b,t) => a+(b-a)*t;
export const halfWidth = 83;
export const points = [];
for(let i=0;i<anchors.length;i++){
  const a=anchors[(i+anchors.length-1)%anchors.length], b=anchors[i], c=anchors[(i+1)%anchors.length], d=anchors[(i+2)%anchors.length];
  for(let j=0;j<24;j++){
    const t=j/24;
    const v=k=>.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(-a[k]+3*b[k]-3*c[k]+d[k])*t*t*t);
    points.push({x:v(0),y:v(1)});
  }
}
const lengths=[0];
for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length];
  lengths.push(lengths.at(-1)+Math.hypot(b.x-a.x,b.y-a.y));
}
export const total=lengths.at(-1);
export const shortcut={a:points[6*24],b:points[9*24],start:lengths[6*24],end:lengths[9*24],width:47};
export function at(s,lane=0){
  s=((s%total)+total)%total;
  let lo=0,hi=points.length;
  while(hi-lo>1){const m=(lo+hi)>>1;if(lengths[m]<=s)lo=m;else hi=m;}
  const a=points[lo],b=points[(lo+1)%points.length], t=(s-lengths[lo])/(lengths[lo+1]-lengths[lo]);
  const angle=Math.atan2(b.y-a.y,b.x-a.x);
  return {x:mix(a.x,b.x,t)-Math.sin(angle)*lane,y:mix(a.y,b.y,t)+Math.cos(angle)*lane,angle};
}
function project(x,y,a,b){
  const dx=b.x-a.x,dy=b.y-a.y;
  const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy)));
  const px=a.x+t*dx,py=a.y+t*dy;
  return {x:px,y:py,t,d:Math.hypot(x-px,y-py),angle:Math.atan2(dy,dx)};
}
export function locate(x,y){
  let best={d:Infinity};
  for(let i=0;i<points.length;i++){
    const p=project(x,y,points[i],points[(i+1)%points.length]);
    if(p.d<best.d)best={...p,s:mix(lengths[i],lengths[i+1],p.t),lava:false};
  }
  const p=project(x,y,shortcut.a,shortcut.b);
  if(p.d<shortcut.width && best.d>halfWidth-12)return {...p,s:mix(shortcut.start,shortcut.end,p.t),lava:true};
  return best;
}
export const padSpots=[[390,0,'boost'],[710,-37,'shield'],[1190,27,'oil'],[1770,0,'boost'],[2380,26,'shield'],[2920,-30,'oil'],[total-360,0,'boost']];
export const itemColors={boost:'#ffbd5a',shield:'#6bd9c9',oil:'#cd9ce9'};
export function itemIcon(g,type,x,y,r=20){
  g.save();g.translate(x,y);g.scale(r/20,r/20);g.fillStyle=itemColors[type]||'#968d83';g.strokeStyle=g.fillStyle;g.lineWidth=4;g.lineCap='round';
  g.beginPath();
  if(type==='boost'){g.moveTo(-3,18);g.bezierCurveTo(-23,9,-9,-5,-6,-13);g.lineTo(-2,-4);g.quadraticCurveTo(12,-13,6,-21);g.bezierCurveTo(28,-4,18,19,-3,18);g.fill();g.fillStyle='#fff1c4';g.beginPath();g.moveTo(0,13);g.quadraticCurveTo(-8,7,4,-5);g.quadraticCurveTo(13,8,0,13);g.fill();}
  else if(type==='shield'){g.arc(0,0,15,0,Math.PI*2);g.stroke();g.beginPath();g.moveTo(-6,0);g.lineTo(-1,6);g.lineTo(8,-6);g.stroke();}
  else if(type==='oil'){g.ellipse(0,3,17,10,-.3,0,Math.PI*2);g.fill();g.fillStyle='#523461';g.beginPath();g.ellipse(2,0,9,4,-.3,0,Math.PI*2);g.fill();}
  else {g.moveTo(-9,0);g.lineTo(9,0);g.stroke();}g.restore();
}
function loopPath(g){g.beginPath();points.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.closePath();}
function roadStroke(g,width,color){loopPath(g);g.lineWidth=width;g.strokeStyle=color;g.lineJoin='round';g.stroke();}
function hash(n){return ((Math.sin(n*127.1+91.7)*43758.5453)%1+1)%1;}
function lamp(g,x,y,t,i){
  g.fillStyle='#111b20';g.beginPath();g.ellipse(x+5,y+8,17,10,0,0,Math.PI*2);g.fill();
  g.fillStyle='#635044';g.fillRect(x-5,y-17,10,23);g.fillStyle='#b68a58';g.fillRect(x-8,y-22,16,12);
  const glow=g.createRadialGradient(x,y-16,2,x,y-16,49);glow.addColorStop(0,`rgba(255,166,65,${.32+.05*Math.sin(t*4+i)})`);glow.addColorStop(1,'rgba(255,135,30,0)');g.fillStyle=glow;g.fillRect(x-49,y-65,98,98);
  g.fillStyle='#ffdb88';g.fillRect(x-5,y-20,10,8);g.fillStyle='#322522';g.fillRect(x-9,y-24,18,4);
}
let landscape;
function paintLandscape(g){
  g.fillStyle='#102b33';g.fillRect(-1500,-1500,5000,4000);
  for(let i=0;i<4700;i++){
    const x=hash(i*3)*3500-800,y=hash(i*3+1)*2200-650,w=7+hash(i*3+2)*57;
    g.strokeStyle=i%5===0?'#28505a':'#173b43';g.lineWidth=1.2;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+w/2,y-3,x+w,y);g.stroke();
  }
  // Small offshore stacks and reflected lanterns give the water a sense of place.
  for (const [x,y,r] of [[690,535,63],[1020,480,46],[520,450,38],[1430,540,52],[995,655,28]]){
    g.save();g.translate(x,y);g.fillStyle='#173941';g.beginPath();g.ellipse(0,10,r*1.6,r*.68,0,0,Math.PI*2);g.fill();
    for(let j=0;j<7;j++){const a=j*2.4,dx=Math.cos(a)*r*.49,dy=Math.sin(a)*r*.35;g.fillStyle=j%2?'#253034':'#343a3a';g.beginPath();g.moveTo(dx-r*.45,dy+8);g.lineTo(dx-r*.2,dy-r*.48);g.lineTo(dx+r*.28,dy-r*.5);g.lineTo(dx+r*.48,dy+5);g.lineTo(dx+r*.17,dy+r*.28);g.closePath();g.fill();}
    g.restore();
  }
  // Layered basalt island beneath the road, with uneven cliff facets.
  roadStroke(g,300,'#0b2028');roadStroke(g,272,'#20282a');roadStroke(g,244,'#303637');
  for(let i=0;i<240;i++){
    const s=i*total/240,lane=(i%2?1:-1)*(107+hash(i)*23),p=at(s,lane);
    g.save();g.translate(p.x,p.y);g.rotate(p.angle+.3);g.fillStyle=i%3===0?'#444044':'#242d30';g.beginPath();g.moveTo(-15,0);g.lineTo(-4,-12);g.lineTo(15,-7);g.lineTo(20,6);g.lineTo(2,14);g.closePath();g.fill();g.restore();
  }
  const a=shortcut.a,b=shortcut.b;g.lineCap='round';
  for(const [w,col] of [[120,'#292a2b'],[104,'#93412e'],[94,'#462e2c'],[78,'#734134']]){g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();}
  for(let i=0;i<26;i++){const t=i/26,x=mix(a.x,b.x,t),y=mix(a.y,b.y,t);g.strokeStyle='#e47938';g.lineWidth=2;g.beginPath();g.moveTo(x,y-35);g.lineTo(x+13,y-10);g.lineTo(x-8,y+9);g.lineTo(x+8,y+34);g.stroke();}
  g.save();g.translate((a.x+b.x)/2,(a.y+b.y)/2+64);g.fillStyle='#30272a';g.fillRect(-89,-15,178,30);g.strokeStyle='#ba7049';g.strokeRect(-89,-15,178,30);g.fillStyle='#efb16b';g.font='bold 15px system-ui';g.textAlign='center';g.fillText('LAVA BYPASS  ›',0,5);g.restore();
  roadStroke(g,186,'#171c20');roadStroke(g,178,'#b3a58b');roadStroke(g,166,'#655b50');roadStroke(g,154,'#3e4142');roadStroke(g,142,'#414548');
  for(let i=0;i<350;i++){
    const s=i*total/350;for(const side of [-1,1]){const p=at(s,side*83);g.save();g.translate(p.x,p.y);g.rotate(p.angle);g.fillStyle=i%4===0?'#d6b47b':'#998f7d';g.fillRect(-6,-3,11,6);g.restore();}
  }
  for(let i=0;i<90;i++){const p=at(i*total/90);g.save();g.translate(p.x,p.y);g.rotate(p.angle);g.fillStyle='#67615a';g.fillRect(-9,-1,18,2);g.restore();}
  for(let i=0;i<520;i++){let p=at(hash(i+44)*total,(hash(i+500)-.5)*139);g.fillStyle=i%2?'#4a4c4d':'#383d3e';g.fillRect(p.x,p.y,3+hash(i)*9,1);}
  const start=at(0);g.save();g.translate(start.x,start.y);g.rotate(start.angle);
  for(let i=0;i<2;i++)for(let j=0;j<10;j++){g.fillStyle=(i+j)%2?'#252c30':'#f1dfbe';g.fillRect(i*11-11,j*15-75,11,15);}
  for(let row=0;row<2;row++)for(let side of [-1,1]){g.strokeStyle='#b0a58e';g.lineWidth=2;g.strokeRect(-62-row*65,side*29-18,42,36);}
  g.restore();
}
export function drawTrack(g,race){
  if(!landscape){landscape=document.createElement('canvas');landscape.width=3500;landscape.height=2200;const c=landscape.getContext('2d');c.translate(800,650);paintLandscape(c);}
  g.drawImage(landscape,-800,-650);
  for(let i=0;i<54;i++){const s=i*total/54;for(const side of [-1,1]){const p=at(s,side*106);lamp(g,p.x,p.y,race.time,i);}}
  for(const pad of race.pads){if(pad.cool>0)continue;const color=itemColors[pad.type];g.save();g.translate(pad.x,pad.y);g.shadowColor=color;g.shadowBlur=18;g.strokeStyle=color;g.fillStyle='#232c30';g.lineWidth=3;g.beginPath();g.roundRect(-26,-26,52,52,10);g.fill();g.stroke();g.shadowBlur=0;itemIcon(g,pad.type,0,0,19);g.restore();}
  for(const oil of race.oils){g.fillStyle='#241a36';g.strokeStyle='#ba83d3';g.lineWidth=2;g.beginPath();g.ellipse(oil.x,oil.y,24,16,.2,0,Math.PI*2);g.fill();g.stroke();itemIcon(g,'oil',oil.x,oil.y,14);}
  const p=at(42);g.save();g.translate(p.x,p.y);g.rotate(p.angle);g.fillStyle='#242326';g.fillRect(-8,-106,16,212);g.fillStyle='#bb8a55';g.fillRect(-3,-103,6,206);g.fillStyle='#21262a';g.fillRect(-18,-42,36,84);g.strokeStyle='#a67c52';g.strokeRect(-18,-42,36,84);
  for(let i=0;i<3;i++){g.fillStyle=race.phase==='countdown'&&i>=Math.floor(3-race.count)?'#3c3530':'#ffba5d';g.shadowColor='#ffad47';g.shadowBlur=12;g.beginPath();g.arc(0,-25+i*25,8,0,Math.PI*2);g.fill();}g.restore();
}
