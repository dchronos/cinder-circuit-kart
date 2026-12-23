import {drawTrack,at,total} from './track.js';
import {drawKart} from './karts.js';
import {createRace,placeKart,stepRace,updateParticles,drawParticles,spawnParticle} from './race.js';
import {updateHud} from './hud.js';
import {createAudio} from './audio.js';
const canvas=document.getElementById('game'),g=canvas.getContext('2d'),audio=createAudio();
const keys=new Set();let race=createRace(),camera={x:650,y:790},zoom=1.03,shot=new URLSearchParams(location.search).get('shot');let use=false;
function resize(){document.getElementById('stage').style.setProperty('--scale',Math.min(innerWidth/1280,innerHeight/720));}addEventListener('resize',resize);resize();
function begin(){audio.unlock();if(race.phase==='paused'){race.phase='race';return;}if(race.phase==='ready')race.phase='countdown';else restart();}
function restart(){audio.unlock();const wasShot=!!shot;shot=null;race=createRace();race.phase='countdown';camera={x:650,y:790};if(wasShot){last=performance.now();requestAnimationFrame(frame);}}
function pause(){if(race.phase==='race')race.phase='paused';else if(race.phase==='paused')race.phase='race';}
addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyW','KeyA','KeyS','KeyD','KeyP','KeyR','Enter'].includes(e.code)){e.preventDefault();audio.unlock();keys.add(e.code);if(!e.repeat){if(e.code==='KeyR')restart();if(e.code==='KeyP')pause();if(e.code==='Enter'&&(race.phase==='ready'||race.phase==='finish'||race.phase==='paused'))begin();if(e.code==='Space'){if(race.phase==='ready'||race.phase==='finish')begin();else use=true;}}}});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
document.getElementById('action').onclick=begin;document.getElementById('restart').onclick=restart;document.getElementById('mute').onclick=e=>{audio.unlock();e.target.textContent=audio.toggle()?'SOUND OFF':'SOUND ON';};
function input(){const has=(...codes)=>codes.some(c=>keys.has(c));return {throttle:has('ArrowUp','KeyW'),brake:has('ArrowDown','KeyS'),steer:Number(has('ArrowRight','KeyD'))-Number(has('ArrowLeft','KeyA')),use};}
function stageShot(name){
  race=createRace();race.phase='race';const [p,b,m,e]=race.karts;
  if(name==='grid'){race.phase='countdown';race.count=0;camera={x:600,y:760};zoom=1.32;return;}
  if(name==='cover'){placeKart(p,total/4+20,-22);placeKart(b,total/4-110,34);placeKart(m,total/4-210,-26);placeKart(e,total/4-300,24);for(const k of race.karts){k.lap=1;k.speed=250;}p.item='boost';p.boost=1;p.speed=310;p.boostTrail=.9;camera={x:p.x+150,y:p.y-50};zoom=1.2;return;}
  if(name==='finish'){placeKart(p,total*3+14,-27);placeKart(b,total*3-135,24);placeKart(m,total*3-220,-24);placeKart(e,total*3-310,20);p.lap=3;p.finished=true;p.finishTime=48.726;p.best=15.42;p.speed=295;race.time=p.finishTime;race.order=[0];race.phase='finish';camera={x:750,y:790};zoom=1.12;return;}
  const s=name==='item'?370:210;placeKart(p,total+s,-18);placeKart(b,total+s+(name==='item'?-78:100),25);placeKart(m,total+s+290,-25);placeKart(e,total+s-195,28);for(const k of race.karts){k.lap=1;k.speed=245;}p.item='boost';p.speed=289;p.boost=name==='item'?1:0;p.slip=.24;p.heading+=.19;race.time=24.381;p.best=16.28;const oil=at(s+135,20);race.oils.push({...oil,owner:3,life:8});camera={x:p.x+105,y:p.y-28};zoom=1.38;
}
function weather(){const vignette=g.createRadialGradient(640,360,240,640,360,780);vignette.addColorStop(0,'#0c181800');vignette.addColorStop(1,'#07121899');g.fillStyle=vignette;g.fillRect(0,0,1280,720);}
function render(){g.setTransform(1,0,0,1,0,0);g.fillStyle='#102b33';g.fillRect(0,0,1280,720);g.save();g.translate(640,360);g.scale(zoom,zoom);const p=race.karts[0];const lookahead=70+p.speed*.5;const targetX=p.x+Math.cos(p.heading)*lookahead,targetY=p.y+Math.sin(p.heading)*lookahead-48;const shakeX=race.shake>0?(Math.random()-0.5)*race.shake*26:0,shakeY=race.shake>0?(Math.random()-0.5)*race.shake*26:0;camera.x+=(targetX+shakeX-camera.x)*.06;camera.y+=(targetY+shakeY-camera.y)*.06;g.translate(-camera.x,-camera.y);drawTrack(g,race);updateParticles(1/60);drawParticles(g);for(const k of [...race.karts].sort((a,b)=>a.y-b.y))drawKart(g,k,race.time);if(race.celebrate>0){g.globalAlpha=.12*Math.sin(race.time*12);g.fillStyle='#ffcf66';g.fillRect(-9999,-9999,19999,19999);g.globalAlpha=1;}g.restore();weather();updateHud(race);}
let last=performance.now(),acc=0;function frame(now){acc+=Math.min(.1,(now-last)/1000);last=now;while(acc>=1/60){stepRace(race,input(),1/60);use=false;acc-=1/60;}render();requestAnimationFrame(frame);}if(shot){stageShot(shot);render();window.__shotReady=true;}else requestAnimationFrame(frame);
