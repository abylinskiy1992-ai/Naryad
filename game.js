'use strict';
const $=id=>document.getElementById(id);
const canvas=$('game'),touch=matchMedia('(pointer:coarse)').matches;
const clock=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(Math.floor(s)%60).padStart(2,'0');
let ready=false,ended=false,held=null,audio=null,noise=null,lastFx=0,lastFlake=0,muted=false,seconds=0,progress=0,phase=0,best=Infinity,modern=true;
try{best=Number(localStorage.getItem('naryad.best-v1'))||Infinity;muted=localStorage.getItem('naryad.mute')==='1'}catch{}
function startAudio(){
 if(muted)return;
 try{
  if(!audio){
   audio=new (window.AudioContext||window.webkitAudioContext)();
   noise=audio.createBuffer(1,Math.floor(audio.sampleRate*.33),audio.sampleRate);
   let buf=noise.getChannelData(0);for(let i=0;i<buf.length;i++)buf[i]=Math.random()*2-1;
  }
  if(audio.state==='suspended')audio.resume().catch(()=>{});
 }catch{audio=null}
}
function effect(force,win=false){
 if(!audio||muted||!noise)return;
 const t=audio.currentTime;
 if(!win&&t-lastFx<.057)return;
 lastFx=t;
 const a=audio.createBufferSource(),g=audio.createGain(),f=audio.createBiquadFilter();
 a.buffer=noise;a.loop=true;a.playbackRate.value=.78+Math.random()*.38;
 f.type='bandpass';f.Q.value=win?.8:2.4;f.frequency.value=win?1100:960+force*1420;
 f.frequency.exponentialRampToValueAtTime(win?140:550,t+(win?.85:.09));
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(win?.4:.035+.13*force,t+.009);
 g.gain.exponentialRampToValueAtTime(.0001,t+(win?1.18:.118));
 a.connect(f);f.connect(g);g.connect(audio.destination);a.start(t,Math.random()*.24);a.stop(t+(win?1.2:.13));
}
function chips(x,y,power){
 if(performance.now()-lastFlake<46||!modern)return;
 lastFlake=performance.now();
 for(let j=0;j<Math.ceil(power*3);j++){
   let node=document.createElement('i');node.style.left=x*100+'%';node.style.top=y*100+'%';
   $('bits').appendChild(node);const d=(Math.random()-.5)*68;
   const anim=node.animate([{transform:'translate(0,0)'},{transform:'translate('+d*.5+'px,-'+(7+Math.random()*20)+'px)',opacity:.9},{transform:'translate('+d+'px,23px)',opacity:0}],{duration:260+Math.random()*160});
   anim.onfinish=()=>node.remove();
 }
}
function toggleIcon(){
 $('speaker').setAttribute('href',muted?'#silent':'#sound');
 $('audio').setAttribute('aria-label',muted?'Включить звук':'Выключить звук');
}
toggleIcon();
const hint=touch?'Води пальцем по пятнам':'Зажми ЛКМ и води вилкой по пятнам';
$('instruction').textContent=hint;
if(touch)$('tip').querySelector('svg').style.display='none';
function info(){
 $('time').textContent=clock(seconds);$('percent').textContent=progress+'%';
 $('bar').style.width=progress+'%';$('gauge').setAttribute('aria-valuenow',String(progress));
 $('tip').style.opacity=phase===0||progress>=86&&phase===1?'1':'0';
 $('instruction').textContent=progress>=86?'Дочисти подсвеченные пятна':hint;
 $('hud').classList.toggle('play',phase===1);
}
function cancel(){
 held=null;state.events.length=0;state.events.push([0,0,3]);$('target').style.opacity=0;
}
function showMenu(won){
 cancel();state.paused=true;ended=won;
 $('hud').hidden=true;$('dialog').hidden=false;
 $('headline').textContent=won?'Наряд сдан':'Пауза';
 $('status').textContent=won?'ЧИСТОТА 100%':'НАРЯД';
 $('summary').textContent='Время '+clock(seconds)+(won?' · Рекорд '+clock(best):' · Чистота '+progress+'%');
 $('proceed').textContent=won?'Ещё раз':'Продолжить';$('retry').hidden=won;
 $('proceed').focus({preventScroll:true});
}
function resume(reset){
 if(reset){state.reset=1;progress=seconds=phase=0;info()}
 startAudio();ended=state.paused=false;
 $('hud').hidden=false;$('dialog').hidden=true;
 canvas.focus({preventScroll:true});
}
const state=window.naryad={paused:false,reset:0,events:[],update(p,s,x,y,force,round,pressed){
 if(!ready){ready=true;$('load').hidden=true;$('hud').hidden=false;info()}
 if(this.paused)return;
 if(Math.floor(s)!==Math.floor(seconds)||progress!==p||phase!==round){
  phase=round;progress=p;seconds=s;info();
 } else seconds=s;
 if(force>0){effect(force);chips(x,y,force)}
 $('target').classList.toggle('press',!!pressed);
 if(round===2&&!ended){
  ended=true;effect(1,true);
  if(seconds<best){best=seconds;try{localStorage.setItem('naryad.best-v1',String(best))}catch{}}
  $('target').style.opacity='0';$('tip').style.opacity=0;
  setTimeout(()=>showMenu(true),900);
 }
}};
function send(e,k){
 if(!ready||state.paused||ended||!e.isPrimary)return;
 const x=Math.min(1,Math.max(0,e.clientX/innerWidth)),y=Math.min(1,Math.max(0,e.clientY/innerHeight));
 const mark=$('target');
 mark.style.opacity=e.pointerType==='touch'&&k===2?'0':'1';mark.style.left=x*100+'%';mark.style.top=y*100+'%';
 if(state.events.length>96)state.events.splice(1,1);
 state.events.push([x,y,k]);
}
canvas.addEventListener('pointerdown',e=>{
 if(e.button!==0||!e.isPrimary||!ready||ended||state.paused)return;
 e.preventDefault();startAudio();held=e.pointerId;canvas.setPointerCapture(held);send(e,1);
});
canvas.addEventListener('pointermove',e=>{
 if(held!==null&&e.pointerId!==held)return;
 if(held!==null&&(e.buttons&1)===0){send(e,2);held=null;return}
 send(e,0);
});
canvas.addEventListener('pointerup',e=>{if(held===e.pointerId){send(e,2);held=null}});
canvas.addEventListener('pointercancel',cancel);
canvas.addEventListener('lostpointercapture',e=>{if(held===e.pointerId)cancel()});
canvas.addEventListener('pointerleave',()=>{if(held===null)cancel()});
window.addEventListener('resize',cancel);
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('selectstart',e=>e.preventDefault());
let auto=()=>{if(ready&&!ended&&!state.paused&&phase===1)showMenu(false);else cancel()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)auto()});
window.addEventListener('blur',auto);
$('stop').onclick=()=>showMenu(false);
$('proceed').onclick=()=>resume(ended);
$('retry').onclick=()=>resume(true);
$('audio').onclick=()=>{
 muted=!muted;toggleIcon();try{localStorage.setItem('naryad.mute',muted?'1':'0')}catch{}
 if(!muted){startAudio();effect(.5)}else if(audio)audio.suspend().catch(()=>{});
};
if(!document.fullscreenEnabled)$('full').hidden=true;
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('full').hidden=true}};
window.addEventListener('keydown',e=>{
 if(!ready||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.code==='Escape'&&!ended){state.paused?resume(false):showMenu(false)}
 if(e.code==='KeyM')$('audio').click();
 if(e.code==='KeyF'&&!$('full').hidden)$('full').click();
},true);
$('reload').onclick=()=>location.reload();
function fail(e){
 console.error(e);$('load').hidden=false;$('reload').hidden=false;
 $('message').textContent=location.protocol==='file:'?'Для запуска нужен HTTP-сервер. Открой игру по адресу сайта.':'Не удалось загрузить игру. Проверь поддержку WebGL 2 и подключение.';
}
const dir='Build/WebBuild.';
const config={
 dataUrl:dir+'data.unityweb',frameworkUrl:dir+'framework.js.unityweb',codeUrl:dir+'wasm.unityweb',
 streamingAssetsUrl:'StreamingAssets',companyName:'Ascaliot',productName:'Наряд',productVersion:'1.0',
 devicePixelRatio:Math.min(devicePixelRatio||1,touch?1.4:1.55,1920/Math.max(innerWidth,innerHeight)),
 showBanner:(m,type)=>{if(type==='error')fail(m);else console.warn(m)}
};
let script=document.createElement('script');script.src=dir+'loader.js';
script.onerror=fail;
script.onload=()=>createUnityInstance(canvas,config,n=>{
 $('loading').style.width=Math.round(n*100)+'%';
 $('message').textContent=n>=.99?'Запуск…':'Загрузка · '+Math.round(n*100)+'%';
}).catch(fail);
document.body.appendChild(script);
