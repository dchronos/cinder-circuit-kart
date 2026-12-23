export const roster=[{name:'Cinder',color:'#f7dfb0',dark:'#a96e43',number:'07'},{name:'Tide',color:'#72c6d8',dark:'#34748b',number:'12'},{name:'Moss',color:'#a4bd73',dark:'#526b40',number:'23'},{name:'Ember',color:'#e97a62',dark:'#8b3e38',number:'36'}];
function shape(g,coords,fill){g.beginPath();coords.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();}
export function drawKart(g,k,t){
  const r=roster[k.id];g.save();g.translate(k.x,k.y);
  if(k.id===0){g.strokeStyle='#f8d19a';g.lineWidth=2;g.setLineDash([7,5]);g.beginPath();g.arc(0,0,36,0,Math.PI*2);g.stroke();g.setLineDash([]);}
  // boost flame trail, bigger and faster when boosting
  if(k.boost>0){g.save();g.rotate(k.heading);for(let i=0;i<7;i++){g.fillStyle=i%2?'#ffde86':'#e57738';g.globalAlpha=.95-i*.12;shape(g,[[-18,-7+i*2.5],[-72-14*Math.sin(t*44+i),-4+i*2.5],[-19,7-i]],g.fillStyle);}g.restore();}
  if(k.boostTrail>0&&Math.random()<.6){g.save();g.rotate(k.heading);g.fillStyle='#ffcf66';g.globalAlpha=.5;shape(g,[[-16,-6],[-50-10*Math.sin(t*30),-2],[-16,6]],'#ffcf66');g.fill();g.restore();}
  // slip marks when cornering hard
  if(Math.abs(k.slip||0)>.19){g.save();g.rotate(k.heading-k.slip);g.strokeStyle='#202326';g.lineWidth=4;for(let y of [-15,15]){g.beginPath();g.moveTo(-12,y);g.quadraticCurveTo(-40,y+4,-66,y+12*k.slip);g.stroke();}g.restore();}
  // lean into drift
  const lean=k.drift*k.driftDir*.28;
  g.rotate(k.heading+(k.spinAngle||0)+lean);
  g.fillStyle='#182022';g.beginPath();g.ellipse(3,7,34,24,0,0,Math.PI*2);g.fill();
  for(const x of [-17,17])for(const y of [-17,17]){g.fillStyle='#151a1d';g.beginPath();g.roundRect(x-8,y-6,16,12,3);g.fill();g.fillStyle='#68635a';g.fillRect(x-4,y-4,8,8);g.strokeStyle='#24282a';g.lineWidth=1;g.beginPath();g.moveTo(x,y-5);g.lineTo(x,y+5);g.stroke();}
  shape(g,[[-27,-13],[-18,-20],[15,-17],[32,-9],[32,9],[15,17],[-18,20],[-27,13]],r.dark);
  const front=k.id===1?36:k.id===2?24:31;
  shape(g,[[-25,-11],[-12,-15],[12,-12],[front,-6],[front,6],[12,12],[-12,15],[-25,11]],r.color);
  g.fillStyle='#25282a';g.beginPath();g.ellipse(-4,0,14,11,0,0,Math.PI*2);g.fill();
  g.fillStyle=r.dark;g.beginPath();g.ellipse(-7,0,9,10,0,0,Math.PI*2);g.fill();g.fillStyle='#f1d9ad';g.beginPath();g.arc(-5,0,7,0,Math.PI*2);g.fill();g.fillStyle='#26363c';g.fillRect(-2,-6,5,12);
  g.fillStyle='#a97648';g.fillRect(17,-7,11,14);g.shadowColor='#ffd17b';g.shadowBlur=12;g.fillStyle='#ffe5a1';g.fillRect(21,-5,6,10);g.shadowBlur=0;
  g.fillStyle=r.dark;g.fillRect(-30,-15,5,30);g.fillStyle=r.color;g.fillRect(-29,-14,3,28);
  g.strokeStyle='#c8b497';g.lineWidth=2;g.beginPath();g.moveTo(-18,-9);g.lineTo(-21,-26);g.stroke();shape(g,[[-21,-26],[-39,-28],[-34,-19],[-20,-20]],r.color);
  g.restore();
  if(k.shield){g.strokeStyle='#8cebd6';g.lineWidth=3;g.beginPath();g.arc(k.x,k.y,39,0,Math.PI*2);g.stroke();g.strokeStyle='#8cebd6';g.globalAlpha=.35;g.lineWidth=1.5;g.beginPath();g.arc(k.x,k.y,31,0,Math.PI*2);g.stroke();g.globalAlpha=1;}
  g.save();g.font='bold 12px system-ui';g.textAlign='center';g.fillStyle='#162328';g.fillRect(k.x-29,k.y-48,58,17);g.fillStyle=r.color;g.fillText(k.id===0?'YOU':r.name.toUpperCase(),k.x,k.y-35);g.restore();
  // drift meter under player kart
  if(k.id===0&&k.drift>0.12){const w=48*k.drift;g.fillStyle='#f7dfb0';g.globalAlpha=.75;g.fillRect(k.x-w/2,k.y-62,w,5);g.globalAlpha=1;}
}
