import {points,total,itemIcon} from './track.js';
import {ranking} from './race.js';
import {roster} from './karts.js';
const el=id=>document.getElementById(id);
export const ordinal=n=>['1st','2nd','3rd','4th'][n-1];
export function formatTime(t){if(!Number.isFinite(t))return '—';return `${String(Math.floor(t/60)).padStart(2,'0')}:${(t%60).toFixed(3).padStart(6,'0')}`;}
function drawMinimap(r){const c=el('minimap'),g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.save();g.translate(13,5);g.scale(.118,.118);g.lineJoin='round';g.beginPath();points.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.closePath();g.strokeStyle='#bba88b';g.lineWidth=65;g.stroke();g.strokeStyle='#435258';g.lineWidth=43;g.stroke();for(const k of r.karts){g.fillStyle=roster[k.id].color;g.beginPath();g.arc(k.x,k.y,k.id===0?42:31,0,Math.PI*2);g.fill();}g.restore();}
export function updateHud(r){const k=r.karts[0],place=ranking(r).indexOf(k)+1;el('place').textContent=ordinal(place);el('lap').textContent=`LAP ${Math.min(3,k.lap+1)}/3`;el('lapbar').firstElementChild.style.width=`${Math.max(0,Math.min(100,k.progress/(total*3)*100))}%`;el('time').textContent=formatTime(r.time);el('best').textContent=`BEST LAP ${formatTime(k.best)}`;el('speed').innerHTML=`${String(Math.round(k.speed*.78)).padStart(3,'0')} <em>KM/H</em>`;el('speedbar').style.width=`${Math.min(100,k.speed/420*100)}%`;
  const names={boost:'Cinder Boost',shield:'Tide Shield',oil:'Violet Oil'},hints={boost:'Ignite a burst of speed',shield:'Block the next impact',oil:'Leave a spinning trap'};el('itemName').textContent=names[k.item]||'Empty';el('itemHint').textContent=hints[k.item]||'Drive over a glowing pad';const g=el('itemIcon').getContext('2d');g.clearRect(0,0,76,76);itemIcon(g,k.item,38,38,29);drawMinimap(r);
  el('lights').textContent=r.phase==='countdown'?(r.count<=0?'GO!':String(Math.max(1,Math.ceil(r.count)))):'';
  const panel=el('panel');panel.hidden=!['ready','finish','paused'].includes(r.phase);if(panel.hidden)return;
  const panelData=r.phase==='finish'?['CHECKERED FLAG / 3 LAPS',place===1?'You crossed first':`Finished ${ordinal(place)}`,`Race time ${formatTime(k.finishTime)} · Best lap ${formatTime(k.best)}`,'Race again']:r.phase==='paused'?['RACE SUSPENDED','Paused','Take a breath. The causeway waits.','Resume']:['NIGHT RACE / 3 LAPS','Ride the fire','Thread the lanterns, claim item pads and risk the lava shortcut to beat three rivals.','Start race'];
  ['panelKicker','panelTitle','panelText','action'].forEach((id,i)=>el(id).textContent=panelData[i]);
}
