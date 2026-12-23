import {at,locate,total,padSpots,halfWidth,shortcut} from './track.js';
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const angleDelta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
export function placeKart(k,s,lane=0){Object.assign(k,at(s,lane));k.heading=k.angle;k.progress=s;k.s=((s%total)+total)%total;k.lane=lane;k.vx=0;k.vy=0;}
export function createRace(){
  const karts=Array.from({length:4},(_,id)=>{const k={id,speed:0,boost:0,shield:false,item:null,spin:0,spinAngle:0,slip:0,lap:0,best:Infinity,lapStart:0,finished:false,lane:0,hitLock:0};placeKart(k,-47-Math.floor(id/2)*65,id%2?29:-29);return k;});
  return {karts,pads:padSpots.map(([s,lane,type])=>({...at(s,lane),type,cool:0})),oils:[],phase:'ready',count:3,time:0,events:[],order:[]};
}
export function updateLap(r,k,s){
  let delta=s-k.s;if(delta>total/2)delta-=total;if(delta<-total/2)delta+=total;
  k.s=s;k.progress+=delta;
  const crossed=Math.floor(k.progress/total);
  // Grid starts behind the line. Only full circuits after the first crossing count.
  if(crossed>k.lap){k.lap=crossed;k.best=Math.min(k.best,r.time-k.lapStart);k.lapStart=r.time;if(k.id===0)r.events.push('lap');}
  if(k.lap>=3&&!k.finished){k.finished=true;k.finishTime=r.time;r.order.push(k.id);if(k.id===0){r.phase='finish';r.events.push('win');}}
}
export function useItem(r,k){
  if(!k.item)return;
  if(k.item==='boost'){k.boost=1.75;k.speed+=65;if(k.id===0)r.events.push('boost');}
  if(k.item==='shield')k.shield=true;
  if(k.item==='oil')r.oils.push({x:k.x-Math.cos(k.heading)*60,y:k.y-Math.sin(k.heading)*60,owner:k.id,life:11});
  k.item=null;
}
export function hitKart(r,k){
  if(k.spin>0||k.hitLock>0)return false;
  if(k.shield){k.shield=false;k.hitLock=.35;return true;}
  k.spin=1.05;k.spinAngle=0;k.speed*=.67;if(k.id===0)r.events.push('spin');return true;
}
export function advanceSpin(k,dt){
  if(k.spin<=0)return;
  k.spin=Math.max(0,k.spin-dt);k.spinAngle=TAU*(1-k.spin/1.05);
}
function drivePlayer(k,input,dt){
  const p=locate(k.x,k.y),off=p.d>halfWidth-10&&!p.lava;
  const limit=k.boost>0?420:300;
  k.speed=clamp(k.speed+(input.throttle?225:input.brake?-360:-125)*dt,0,limit);
  if(off)k.speed=Math.min(k.speed,115);
  const grip=p.lava?2.0:5.3;
  if(k.spin<=0){
    k.heading+=input.steer*2.75*dt*Math.min(1,k.speed/75);
    // Gentle alignment when no steering is held, so newcomers can learn the bends.
    if(!input.steer&&Math.abs(angleDelta(p.angle,k.heading))<.75)k.heading+=angleDelta(p.angle,k.heading)*dt*1.8;
  }
  const desiredX=Math.cos(k.heading)*k.speed,desiredY=Math.sin(k.heading)*k.speed;
  k.vx+=(desiredX-k.vx)*Math.min(1,grip*dt);k.vy+=(desiredY-k.vy)*Math.min(1,grip*dt);
  k.slip=angleDelta(k.heading,Math.atan2(k.vy,k.vx));if(k.speed<20)k.slip=0;
  k.x+=k.vx*dt;k.y+=k.vy*dt;
  const q=locate(k.x,k.y),edge=q.lava?shortcut.width-12:halfWidth-12;
  if(q.d>edge){const f=(q.d-edge)/q.d;k.x+=(q.x-k.x)*f;k.y+=(q.y-k.y)*f;k.speed*=.97;}
}
function driveRival(r,k,dt){
  const desired=[0,219,205,195][k.id]+Math.sin(r.time*.9+k.id*3)*12+(k.boost>0?85:0);
  k.speed+=(desired*(k.spin>0?.46:1)-k.speed)*dt*2.1;
  const current=((k.progress%total)+total)%total;
  const bypass=k.id!==2&&current>shortcut.start&&current<shortcut.end;
  const gain=bypass?(shortcut.end-shortcut.start)/Math.hypot(shortcut.b.x-shortcut.a.x,shortcut.b.y-shortcut.a.y):1;
  const s=k.progress+k.speed*dt*gain,lane=(k.id===1?-24:k.id===2?29:5)+Math.sin(s/180+k.id)*12;
  let p=at(s,lane),mod=((s%total)+total)%total;
  if(k.id!==2&&mod>shortcut.start&&mod<shortcut.end){const t=(mod-shortcut.start)/(shortcut.end-shortcut.start),a=shortcut.a,b=shortcut.b;p={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,angle:Math.atan2(b.y-a.y,b.x-a.x)};}
  k.heading+=angleDelta(p.angle,k.heading)*Math.min(1,dt*8);k.slip=angleDelta(k.heading,p.angle);k.x=p.x;k.y=p.y;k.nextS=mod;
  if(k.item&&Math.sin(r.time*1.3+k.id)>.86)useItem(r,k);
}
export function ranking(r){return [...r.karts].sort((a,b)=>a.finished&&b.finished?a.finishTime-b.finishTime:a.finished?-1:b.finished?1:b.progress-a.progress);}
export function stepRace(r,input,dt){
  if(r.phase==='countdown'){r.count-=dt;if(r.count<=0)r.phase='race';return;}
  if(r.phase!=='race')return;
  r.time+=dt;for(const p of r.pads)p.cool=Math.max(0,p.cool-dt);for(const o of r.oils)o.life-=dt;
  r.oils=r.oils.filter(o=>o.life>0);
  for(const k of r.karts){
    if(k.finished)continue;
    k.boost=Math.max(0,k.boost-dt);k.hitLock=Math.max(0,k.hitLock-dt);advanceSpin(k,dt);
    if(k.id===0){if(input.use)useItem(r,k);drivePlayer(k,input,dt);}else driveRival(r,k,dt);
    updateLap(r,k,k.id===0?locate(k.x,k.y).s:k.nextS);
    for(const p of r.pads)if(!k.item&&p.cool===0&&Math.hypot(k.x-p.x,k.y-p.y)<33){k.item=p.type;p.cool=5;if(k.id===0)r.events.push('item');}
    for(const o of r.oils)if(o.owner!==k.id&&o.life>0&&Math.hypot(k.x-o.x,k.y-o.y)<31&&hitKart(r,k))o.life=0;
  }
}
