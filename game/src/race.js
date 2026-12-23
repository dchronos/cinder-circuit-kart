import {at,locate,total,padSpots,halfWidth,shortcut} from './track.js';
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const angleDelta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));

// -------- shared particle pool (tire smoke, boost embers, lava sparks, confetti) --------
const particles=[];
export function spawnParticle(x,y,vx,vy,life,color,size){particles.push({x,y,vx,vy,life,top:life,color,size});}
export function updateParticles(dt){
  for(let i=particles.length-1;i>=0;i--){
    const p=particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;if(p.life<=0)particles.splice(i,1);
  }
}
export function drawParticles(g){
  for(const p of particles){const a=p.life/p.top;if(a<=0)continue;g.globalAlpha=a;g.fillStyle=p.color;g.fillRect(p.x-2,p.y-2,p.size*a+4,p.size*a+4);}
  g.globalAlpha=1;
}

export function placeKart(k,s,lane=0){Object.assign(k,at(s,lane));k.heading=k.angle;k.progress=s;k.s=((s%total)+total)%total;k.lane=lane;k.vx=0;k.vy=0;k.drift=0;k.driftDir=0;k.boostTrail=0;}
export function createRace(){
  const karts=Array.from({length:4},(_,id)=>{const k={id,speed:0,boost:0,shield:false,item:null,spin:0,spinAngle:0,slip:0,lap:0,best:Infinity,lapStart:0,finished:false,lane:0,hitLock:0,drift:0,driftDir:0,boostTrail:0};placeKart(k,-47-Math.floor(id/2)*65,id%2?29:-29);return k;});
  return {karts,pads:padSpots.map(([s,lane,type])=>({...at(s,lane),type,cool:0})),oils:[],phase:'ready',count:3,time:0,events:[],order:[],shake:0,celebrate:0,celebrateTime:0};
}
export function updateLap(r,k,s){
  let delta=s-k.s;if(delta>total/2)delta-=total;if(delta<-total/2)delta+=total;
  k.s=s;k.progress+=delta;
  const crossed=Math.floor(k.progress/total);
  if(crossed>k.lap){k.lap=crossed;k.best=Math.min(k.best,r.time-k.lapStart);k.lapStart=r.time;if(k.id===0){r.events.push('lap');r.shake=.25;}}
  if(k.lap>=3&&!k.finished){k.finished=true;k.finishTime=r.time;r.order.push(k.id);if(k.id===0){r.phase='finish';r.events.push('win');r.celebrate=4.5;r.celebrateTime=r.time;r.shake=.6;}}
}
export function useItem(r,k){
  if(!k.item)return;
  if(k.item==='boost'){k.boost=1.75;k.speed+=85;k.boostTrail=.9;if(k.id===0){r.events.push('boost');r.shake=.35;}}
  if(k.item==='shield')k.shield=true;
  if(k.item==='oil')r.oils.push({x:k.x-Math.cos(k.heading)*60,y:k.y-Math.sin(k.heading)*60,owner:k.id,life:11});
  k.item=null;
}
export function hitKart(r,k){
  if(k.spin>0||k.hitLock>0)return false;
  if(k.shield){k.shield=false;k.hitLock=.35;k.speed*=.85;r.shake=.22;if(k.id===0)r.events.push('shield');return true;}
  k.spin=1.05;k.spinAngle=0;k.speed*=.62;r.shake=.5;if(k.id===0)r.events.push('spin');return true;
}
export function advanceSpin(k,dt){
  if(k.spin<=0)return;
  k.spin=Math.max(0,k.spin-dt);k.spinAngle=TAU*(1-k.spin/1.05);
}
// -------- player driving with drift --------
function drivePlayer(k,input,dt){
  const p=locate(k.x,k.y),off=p.d>halfWidth-10&&!p.lava;
  const limit=k.boost>0?470:330;
  k.speed=clamp(k.speed+(input.throttle?260:input.brake?-420:-140)*dt,0,limit);
  if(off)k.speed=Math.min(k.speed,105);
  const grip=p.lava?1.6:(k.drift>0?3.6:5.6);
  const turn=k.drift>0?4.2:2.9;
  if(k.spin<=0){
    k.heading+=input.steer*turn*dt*Math.min(1,k.speed/70);
    // drift builds when steering into a turn at speed
    if(input.steer!==0&&k.speed>60){
      k.driftDir=Math.sign(input.steer);
      k.drift=clamp(k.drift+dt*(k.speed/160),0,.55);
    }else{k.drift=Math.max(0,k.drift-dt*1.6);if(k.drift===0)k.driftDir=0;}
    // drift-release mini boost when straightening out of a turn
    if(input.steer===0&&k.driftDir!==0&&k.drift<.05&&k.speed>90){k.speed=Math.min(k.speed+22,limit);k.driftDir=0;}
    if(!input.steer&&Math.abs(angleDelta(p.angle,k.heading))<.75)k.heading+=angleDelta(p.angle,k.heading)*dt*1.6;
  }
  const desiredX=Math.cos(k.heading)*k.speed,desiredY=Math.sin(k.heading)*k.speed;
  k.vx+=(desiredX-k.vx)*Math.min(1,grip*dt);k.vy+=(desiredY-k.vy)*Math.min(1,grip*dt);
  k.slip=angleDelta(k.heading,Math.atan2(k.vy,k.vx));if(k.speed<20)k.slip=0;
  // tire smoke when drifting hard
  if(k.drift>0.25&&Math.random()<.35)spawnParticle(k.x-Math.cos(k.heading)*22,k.y-Math.sin(k.heading)*22,-Math.cos(k.heading)*40+k.driftDir*20,-Math.sin(k.heading)*40-k.driftDir*20,.22,'#8a8f94',2.4+k.drift*4);
  k.x+=k.vx*dt;k.y+=k.vy*dt;
  const q=locate(k.x,k.y),edge=q.lava?shortcut.width-12:halfWidth-12;
  if(q.d>edge){const f=(q.d-edge)/q.d;k.x+=(q.x-k.x)*f;k.y+=(q.y-k.y)*f;k.speed*=.94;}
}
// -------- rival AI: lookahead racing line, shortcuts, item use, defending --------
function driveRival(r,k,dt){
  const current=((k.progress%total)+total)%total;
  const lookahead=95+k.speed*.55;
  const target=((current+lookahead)%total+total)%total;
  const p=at(target,k.id===1?-22:k.id===2?26:6+Math.sin(current/170+k.id)*10);
  // use shortcut when on the northern stretch and not right behind another kart
  const ahead=r.karts.some(o=>o.id!==k.id&&!o.finished&&Math.abs(((o.progress-k.progress)%total+total)%total)<220&&o.progress>k.progress);
  const useShortcut=k.id!==2&&current>shortcut.start&&current<shortcut.end&&!ahead;
  const gain=useShortcut?(shortcut.end-shortcut.start)/Math.hypot(shortcut.b.x-shortcut.a.x,shortcut.b.y-shortcut.a.y):1;
  const s=k.progress+k.speed*dt*gain;
  const mod=((s%total)+total)%total;
  let tp=at(s,k.id===1?-22:k.id===2?26:6+Math.sin(s/170+k.id)*10);
  if(useShortcut&&mod>shortcut.start&&mod<shortcut.end){const t=(mod-shortcut.start)/(shortcut.end-shortcut.start),a=shortcut.a,b=shortcut.b;tp={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,angle:Math.atan2(b.y-a.y,b.x-a.x)};}
  const steer=angleDelta(tp.angle,k.heading);
  k.heading+=steer*Math.min(1,dt*7)*(k.spin>0?.45:1);
  k.speed+=( (k.id===0?219:k.id===1?205:k.id===2?195:188) + Math.sin(r.time*.9+k.id*3)*10 + (k.boost>0?95:0) - k.speed)*dt*2.1;
  if(k.drift>0){k.heading+=k.driftDir*k.drift*dt*3;}
  k.x=tp.x;k.y=tp.y;k.slip=steer;k.nextS=mod;
  // item behaviour: boost on straights, shield when player close behind, oil when leading
  if(k.item&&Math.sin(r.time*1.4+k.id)>.88){
    const playerBehind=r.karts[0]&&!r.karts[0].finished&&Math.abs(((r.karts[0].progress-k.progress)%total+total)%total)<160;
    if(k.item==='boost'&&Math.abs(steer)<.5)useItem(r,k);
    else if(k.item==='shield'&&playerBehind)useItem(r,k);
    else if(k.item==='oil'&&k.progress>r.karts[0].progress)useItem(r,k);
  }
}
export function ranking(r){return [...r.karts].sort((a,b)=>a.finished&&b.finished?a.finishTime-b.finishTime:a.finished?-1:b.finished?1:b.progress-a.progress);}
export function stepRace(r,input,dt){
  if(r.phase==='countdown'){r.count-=dt;if(r.count<=0){r.phase='race';r.lapStart=r.time;for(const k of r.karts)k.lapStart=r.time;}return;}
  if(r.phase!=='race')return;
  if(r.celebrate>0){r.celebrate-=dt;if(r.celebrate<=0){r.celebrate=0;for(const k of r.karts)if(!k.finished)k.finished=true;}}
  r.time+=dt;r.shake=Math.max(0,r.shake-dt*1.4);for(const p of r.pads)p.cool=Math.max(0,p.cool-dt);for(const o of r.oils)o.life-=dt;
  r.oils=r.oils.filter(o=>o.life>0);
  updateParticles(dt);
  const conf=r.celebrate>0;
  for(const k of r.karts){
    if(k.finished&&!conf)continue;
    k.boost=Math.max(0,k.boost-dt);k.hitLock=Math.max(0,k.hitLock-dt);advanceSpin(k,dt);
    if(k.boostTrail>0){k.boostTrail=Math.max(0,k.boostTrail-dt*2);if(Math.random()<.5)spawnParticle(k.x-Math.cos(k.heading)*34,k.y-Math.sin(k.heading)*34,-Math.cos(k.heading)*30,-Math.sin(k.heading)*30,.18,'#ffcf66',3);}
    if(k.id===0){if(input.use)useItem(r,k);drivePlayer(k,input,dt);}else driveRival(r,k,dt);
    updateLap(r,k,k.id===0?locate(k.x,k.y).s:k.nextS);
    for(const p of r.pads)if(!k.item&&p.cool===0&&Math.hypot(k.x-p.x,k.y-p.y)<33){k.item=p.type;p.cool=5;if(k.id===0)r.events.push('item');}
    for(const o of r.oils)if(o.owner!==k.id&&o.life>0&&Math.hypot(k.x-o.x,k.y-o.y)<31&&hitKart(r,k))o.life=0;
  }
  if(conf&&Math.random()<.4){const a=Math.random()*TAU;spawnParticle(650+Math.cos(a)*300,790+Math.sin(a)*180,Math.cos(a)*60,Math.sin(a)*40,.7,['#ffcf66','#e57738','#f7dfb0'][Math.floor(Math.random()*3)],4);}
}
