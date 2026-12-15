'use strict';
/* ============ Nuestra casita ============ */
const CFG={ella:'Sofía',el:'Axel'};
const $=s=>document.querySelector(s);
const R=(a,b)=>a+Math.random()*(b-a), RI=(a,b)=>Math.floor(R(a,b+1)), pick=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t, ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
const cv=$('#c'), g=cv.getContext('2d'), stage=$('#stage');
let W=720,H=1280,DPR=1,T=0;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- guardado ---------- */
const KEY='nuestra-casita-v1';
const S=Object.assign({hearts:0,total:0,best:{},flower:0,lastWater:'',lastGift:'',read:{},music:true,sky:'auto',hint:true,days:0,lastDay:''},
  (()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return {}}})());
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
if(S.lastDay!==today()){S.days++;S.lastDay=today();save()}

/* ---------- imágenes ---------- */
const NAMES=['casa','d_nubes','d_estrellas','d_dulces',
 ...['el','ella'].flatMap(w=>['idle','blink','walk1','walk2','wave','sit'].map(n=>w+'_'+n)),
 ...['cocinar','columpio','sofa','volar','bailar','cama'].map(n=>'p_'+n),
 ...['juntos','beso','abrazo','enojo','dormir','saltar'].map(n=>'v_'+n),
 ...['gris','esmo'].flatMap(w=>['sit','blink','walk1','walk2','sleep','belly','play'].map(n=>'c_'+w+'_'+n)),
 ...['gato_naranja','gato_bola','salchicha','pug','paloma','gato_globos','shiba','abeja'].map(n=>'o_'+n),'el_duck','ella_duck','el_jump','ella_jump',
 ...['robot','robot_hola','robot_dormido','ovillo','raton','camita','dona','cupcake','helado','galleta','chupetin','macaron','gomitas','algodon','cuaderno','croquetas','pluma','rosa'].map(n=>'i_'+n),
 ...['s_caricia','s_beso','s_pochoclo','s_compartir','b_cucharita','b_beso'],
 ...['huevo','tomate','papa','cebolla','queso','pan','fresa','chocolate','harina','leche','torta','empanada','flor0','flor1','flor2','flor3','flor4','flor5','corazon','corazon_oro','estrella','sobre','regalo','tormenta'].map(n=>'i_'+n)];
const IMG={};
function loadAll(){let n=0;return Promise.all(NAMES.map(k=>new Promise(r=>{const i=new Image();i.onload=i.onerror=()=>{n++;$('#ldt').textContent=`Preparando la casita… ${Math.round(n/NAMES.length*100)} %`;r()};i.src='a/'+k+'.webp';IMG[k]=i})))}
const ok=i=>i&&i.complete&&i.naturalWidth;
function img(k,x,y,w,h,o={}){const i=IMG[k];if(!ok(i))return;if(h==null)h=w*i.naturalHeight/i.naturalWidth;g.save();g.globalAlpha*=o.a??1;g.translate(x,y);if(o.rot)g.rotate(o.rot);g.scale((o.flip?-1:1)*(o.sx||1),o.sy||1);
 const ax=o.ax??.5, ay=o.ay??.5;g.drawImage(i,-w*ax,-h*ay,w,h);g.restore()}
const ar=k=>ok(IMG[k])?IMG[k].naturalHeight/IMG[k].naturalWidth:1;

/* ---------- pantalla ---------- */
function resize(){const vw=innerWidth,vh=innerHeight;H=Math.round(clamp(720*vh/vw,1000,1560));const s=Math.min(vw/720,vh/H);
 stage.style.width=720*s+'px';stage.style.height=H*s+'px';DPR=Math.min(2.5,(devicePixelRatio||1))*s;
 cv.width=Math.round(720*DPR);cv.height=Math.round(H*DPR);scene&&scene.resize&&scene.resize()}
addEventListener('resize',resize);
const toLocal=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H]};

/* ---------- sonido ---------- */
let AC=null,master,musicBus,musicMode='calm',nextNote=0,step=0;
function audio(){if(AC){AC.resume();return}try{AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=.7;master.connect(AC.destination);
 musicBus=AC.createGain();musicBus.gain.value=S.music?.5:0;musicBus.connect(master);nextNote=AC.currentTime+.2;setInterval(sched,90)}catch(e){AC=null}}
const now=()=>AC?AC.currentTime:performance.now()/1000;
function tone(f,d=.15,type='triangle',vol=.2,when=0,dest,slide){if(!AC)return;const t=Math.max(AC.currentTime,AC.currentTime+when);const o=AC.createOscillator(),a=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+d);
 a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(vol,t+.012);a.gain.exponentialRampToValueAtTime(.0006,t+d);o.connect(a).connect(dest||master);o.start(t);o.stop(t+d+.05)}
function toneAt(t,f,d,type,vol,dest,slide){if(!AC)return;tone(f,d,type,vol,t-AC.currentTime,dest,slide)}
const sfx={tap(){tone(880,.08,'sine',.12)},heart(){tone(988,.09,'sine',.13);tone(1319,.16,'sine',.11,.07)},bad(){tone(220,.3,'triangle',.16,0,null,110)},
 win(){[523,659,784,1047].forEach((f,i)=>tone(f,.3,'triangle',.14,i*.1))},chime(i){tone(523*Math.pow(2,[0,2,4,7,9,12,14,16,19,21,24,26,28][i%13]/12),.5,'sine',.12)},
 jump(){tone(420,.16,'sine',.12,0,null,820)},whoosh(){tone(300,.18,'sine',.08,0,null,700)},pop(){tone(660,.06,'square',.05);tone(990,.08,'sine',.1,.03)},
 coin(){tone(1175,.07,'square',.05);tone(1568,.15,'square',.05,.06)}};
const CH=[[65.41,[261.6,329.6,392]],[55,[220,261.6,329.6]],[43.65,[174.6,220,261.6,349.2]],[49,[196,246.9,293.7,392]]];
function sched(){if(!AC)return;if(musicMode!=='dance-synth'){nextNote=AC.currentTime+.2;return}while(nextNote<AC.currentTime+.35){const t=nextNote;
 if(musicMode==='calm'){const bar=Math.floor(step/8)%4,c=CH[bar],i=step%8;
  if(i===0){toneAt(t,c[0]*2,1.9,'sine',.16,musicBus);c[1].forEach(f=>toneAt(t,f,2.2,'sine',.025,musicBus))}
  const arp=[0,1,2,1,3,2,1,2][i];toneAt(t,(c[1][arp%c[1].length])*(i>3?2:1),.5,'triangle',.05,musicBus);
  if(i===6&&Math.random()<.5)toneAt(t,c[1][0]*4,.6,'sine',.03,musicBus);nextNote+=60/84/2}
 else{nextNote+=.1}step++}}
function setMusic(on){S.music=on;save();if(musicBus)musicBus.gain.setTargetAtTime(on?.5:0,AC.currentTime,.1);$('#bSound').classList.toggle('off',!on)}

/* ---------- partículas ---------- */
let fx=[];
function heartPath(x,y,s){g.beginPath();g.moveTo(x,y+s*.35);g.bezierCurveTo(x-s*1.2,y-s*.4,x-s*.5,y-s*1.2,x,y-s*.45);g.bezierCurveTo(x+s*.5,y-s*1.2,x+s*1.2,y-s*.4,x,y+s*.35)}
function burst(x,y,n=8,kind='heart'){for(let i=0;i<n;i++)fx.push({k:kind,x:x+R(-20,20),y:y+R(-10,10),vx:R(-90,90),vy:R(-260,-90),life:R(.9,1.6),max:1.6,s:R(9,20),c:pick(['#e56f7c','#f29aa0','#f7c1b6','#e9a3c1'])})}
function floatText(txt,x,y,c='#fff',s=34){fx.push({k:'t',txt,x,y,vx:0,vy:-70,life:1,max:1,s,c})}
function drawFx(dt){fx=fx.filter(p=>(p.life-=dt)>0);for(const p of fx){if(p.k==='cake')continue;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.k==='heart'||p.k==='drop'||p.k==='pop')p.vy+=220*dt;const a=clamp(p.life/p.max*1.8,0,1);g.globalAlpha=a;
 if(p.k==='heart'){g.fillStyle=p.c;heartPath(p.x,p.y,p.s);g.fill()}
 else if(p.k==='spark'){g.fillStyle=p.c||'#ffe9a8';g.beginPath();const r=p.s*(1+Math.sin(T*20+p.x)*.3);for(let i=0;i<8;i++){const a2=i*Math.PI/4,rr=i%2?r*.35:r;g.lineTo(p.x+Math.cos(a2)*rr,p.y+Math.sin(a2)*rr)}g.fill()}
 else if(p.k==='drop'){g.fillStyle='#8fc6ee';g.beginPath();g.ellipse(p.x,p.y,4,7,0,0,7);g.fill()}
 else if(p.k==='steam'){g.fillStyle='rgba(255,255,255,.5)';g.beginPath();g.arc(p.x,p.y,p.s*(1.6-p.life/p.max),0,7);g.fill()}
 else if(p.k==='pop'){g.fillStyle='#fff6dd';g.beginPath();g.arc(p.x,p.y,p.s*.5,0,7);g.fill()}
 else{g.fillStyle=p.c;g.font=`900 ${p.s}px Nunito,sans-serif`;g.textAlign='center';g.lineWidth=6;g.strokeStyle='rgba(40,20,35,.55)';g.strokeText(p.txt,p.x,p.y);g.fillText(p.txt,p.x,p.y)}}g.globalAlpha=1}

/* ---------- corazones ---------- */
function updHud(){$('#hn').textContent=S.hearts}
function addHearts(n,x,y){if(!n)return;S.hearts+=n;S.total+=n;save();updHud();const h=$('#hearts');h.classList.remove('pop');void h.offsetWidth;h.classList.add('pop');if(x!=null)floatText('+'+n+' ♥',x,y,'#ffd9a0')}
let toastT;function toast(t,ms=2400){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>e.hidden=true,ms)}

/* ---------- cielo ---------- */
const SKY=[[0,'#0d112c','#262a55'],[5,'#141a3d','#3a3a6a'],[6.5,'#5b5f99','#efb59b'],[8,'#86b6da','#e6eef0'],[16,'#7caed6','#f1e2cd'],[18,'#5c4f86','#f2a27c'],[19.5,'#2a2b5c','#7a5a8a'],[21,'#11153a','#2b2e5b'],[24,'#0d112c','#262a55']];
function hourNow(){const m={dia:12,tarde:18,noche:23}[S.sky];if(m!=null)return m;const d=new Date();return d.getHours()+d.getMinutes()/60}
const hx=c=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)];
const mix=(a,b,t)=>{const A=hx(a),B=hx(b);return`rgb(${A.map((v,i)=>Math.round(lerp(v,B[i],t))).join(',')})`};
function skyCols(h){for(let i=0;i<SKY.length-1;i++){const[a,t1,b1]=SKY[i],[b,t2,b2]=SKY[i+1];if(h>=a&&h<=b){const t=(h-a)/(b-a);return[mix(t1,t2,t),mix(b1,b2,t)]}}return[SKY[0][1],SKY[0][2]]}
const nightF=h=>h<5.5||h>20.5?1:h<7.5?(7.5-h)/2:h>18.5?(h-18.5)/2:0;
const duskF=h=>Math.max(0,1-Math.abs(h-18.2)/1.4)+Math.max(0,1-Math.abs(h-6.6)/1.1)*.7;
const STARS=Array.from({length:140},()=>[Math.random(),Math.random()*.7,R(.6,2),R(0,6)]);
const CLOUDS=Array.from({length:7},(_,i)=>({x:R(0,900),y:R(.05,.4),s:R(.6,1.3),v:R(5,14),seed:i}));
function cloud(x,y,s,col){g.fillStyle=col;g.beginPath();for(let i=0;i<7;i++){const cx=x+(i-3)*28*s,cy=y-Math.sin(i/6*Math.PI)*24*s,r=(22+Math.sin(i*2.3)*8)*s;g.moveTo(cx+r,cy);g.arc(cx,cy,r,0,7)}g.moveTo(x-90*s,y+18*s);g.roundRect?g.roundRect(x-92*s,y-8*s,184*s,28*s,14*s):g.rect(x-92*s,y-8*s,184*s,28*s);g.fill()}
function drawSky(top,bot){const h=hourNow(),[c1,c2]=skyCols(h),nf=nightF(h),df=duskF(h);const gr=g.createLinearGradient(0,top,0,bot);gr.addColorStop(0,c1);gr.addColorStop(1,c2);g.fillStyle=gr;g.fillRect(0,top,W,bot-top);
 if(nf>0){for(const s of STARS){g.globalAlpha=nf*(.5+.5*Math.sin(T*1.5+s[3]));g.fillStyle='#fff';g.fillRect(s[0]*W,top+s[1]*(bot-top),s[2],s[2])}g.globalAlpha=1;
  if(Math.sin(T*.37)>.995){fx.push({k:'spark',x:R(0,W),y:top+R(20,200),vx:-500,vy:180,life:.6,max:.6,s:6})}}
 // sol o luna
 const day=h>=6&&h<19.5,p=day?(h-6)/13.5:((h+24-19.5)%24)/10.5,sx=lerp(60,W-60,p),sy=top+(bot-top)*(.55-Math.sin(p*Math.PI)*.42);
 if(day){const gl=g.createRadialGradient(sx,sy,0,sx,sy,140);gl.addColorStop(0,df>.3?'rgba(255,210,150,.75)':'rgba(255,245,210,.8)');gl.addColorStop(1,'rgba(255,230,180,0)');g.fillStyle=gl;g.fillRect(sx-140,sy-140,280,280);g.fillStyle=df>.3?'#ffd59a':'#fff4cf';g.beginPath();g.arc(sx,sy,38,0,7);g.fill()}
 else{const gl=g.createRadialGradient(sx,sy,0,sx,sy,120);gl.addColorStop(0,'rgba(220,225,255,.35)');gl.addColorStop(1,'rgba(220,225,255,0)');g.fillStyle=gl;g.fillRect(sx-120,sy-120,240,240);g.fillStyle='#efe9d6';g.beginPath();g.arc(sx,sy,34,0,7);g.fill();g.fillStyle='rgba(180,170,150,.35)';[[-10,-8,8],[12,6,6],[-4,14,5]].forEach(c=>{g.beginPath();g.arc(sx+c[0],sy+c[1],c[2],0,7);g.fill()})}
 const cc=nf>.5?'rgba(70,75,120,.55)':df>.3?'rgba(250,200,190,.7)':'rgba(255,255,255,.78)';
 for(const c of CLOUDS){const x=((c.x+T*c.v)%(W+300))-150;cloud(x,top+c.y*(bot-top),c.s,cc)}
 // pájaros de día
 if(!nf&&!calm){g.strokeStyle='rgba(60,50,70,.55)';g.lineWidth=2.5;for(let i=0;i<3;i++){const bx=((T*30+i*170)%(W+200))-100,by=top+90+i*26+Math.sin(T*2+i)*8,w=Math.sin(T*9+i)*6;g.beginPath();g.moveTo(bx-10,by-w);g.quadraticCurveTo(bx-4,by-4,bx,by);g.quadraticCurveTo(bx+4,by-4,bx+10,by-w);g.stroke()}}
 return{nf,df}}
function hills(y,nf){const cols=nf>.5?['#2b3352','#222a44','#1c2338']:['#9db07e','#86a06a','#6f8f58'];cols.forEach((c,i)=>{g.fillStyle=c;g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=20)g.lineTo(x,y+i*34+Math.sin(x/120+i*2)*18+Math.sin(x/50+i)*5);g.lineTo(W,H);g.fill()})}

/* ---------- la casa ---------- */
const HW=1177,HH=1337;
const ROOMS={
 dormitorio:{n:'Dormitorio',r:[100,262,512,378],f:614,d:'Donde terminan todos los días. Acá se duerme abrazados y se sueña juntos.'},
 estudio:{n:'Estudio',r:[628,262,440,378],f:614,d:'Libros, fotos y recuerdos. Ideal para jugar a la memoria.'},
 sala:{n:'Sala',r:[100,668,482,372],f:1012,d:'Sofá, mantita y pochoclo. Y si suena música, se baila.'},
 cocina:{n:'Cocina',r:[600,668,538,372],f:1012,d:'Acá se cocina en equipo: uno revuelve y la otra prueba.'},
 jardin:{n:'Jardín',r:[110,890,960,447],f:1262,d:'El columpio, el buzón con cartas y una flor que crece cada día que la riegas.'}};
let houseNight=null;
function buildNight(){const i=IMG.casa;if(!ok(i))return;const c=document.createElement('canvas');c.width=HW;c.height=HH;const x=c.getContext('2d');x.drawImage(i,0,0);
 x.globalCompositeOperation='source-atop';x.fillStyle='rgba(22,24,70,.5)';x.fillRect(0,0,HW,HH);x.globalCompositeOperation='lighter';
 [[522,440,170],[965,420,160],[210,780,170],[330,700,220],[870,760,200],[565,180,120],[410,390,90]].forEach(([lx,ly,r])=>{const gl=x.createRadialGradient(lx,ly,0,lx,ly,r);gl.addColorStop(0,'rgba(255,190,110,.55)');gl.addColorStop(1,'rgba(255,170,90,0)');x.fillStyle=gl;x.fillRect(lx-r,ly-r,r*2,r*2)});
 x.globalCompositeOperation='destination-in';x.drawImage(i,0,0);houseNight=c}
function drawHouseSrc(sx,sy,sw,sh,dx,dy,dw,dh,nf){g.drawImage(IMG.casa,sx,sy,sw,sh,dx,dy,dw,dh);if(nf>0&&houseNight){g.globalAlpha=nf;g.drawImage(houseNight,sx,sy,sw,sh,dx,dy,dw,dh);g.globalAlpha=1}}

/* ---------- personajes ---------- */
function actor(who,u){return{who,u,tu:u,st:'idle',face:1,blink:R(1,4),bt:0,wave:0,sit:0,ph:R(0,6)}}
const couple={room:'sala',a:[actor('el',.42),actor('ella',.58)],move:R(2,5),swap:R(14,22),fade:1,fadeDir:0,newRoom:null};
function walkTo(c){const[el,ella]=couple.a;const s=Math.random()<.5?1:-1;el.tu=clamp(c-s*.08,.1,.9);ella.tu=clamp(c+s*.08,.1,.9);[el,ella].forEach(a=>{if(Math.abs(a.tu-a.u)>.01){a.st='walk';a.sit=0}})}
function updCouple(dt,auto=true){for(const a of couple.a){a.blink-=dt;if(a.blink<0){a.bt=.13;a.blink=R(2,5)}a.bt-=dt;a.wave-=dt;
  if(a.st==='walk'){const d=a.tu-a.u;a.face=Math.sign(d)||a.face;const sp=.2*dt;if(Math.abs(d)<=sp){a.u=a.tu;a.st='idle'}else a.u+=Math.sign(d)*sp}
  if(a.st==='sit'){a.sit-=dt;if(a.sit<=0)a.st='idle'}}
 if(!auto)return;couple.move-=dt;if(couple.move<0){couple.move=R(4,8);if(Math.random()<.22)couple.a.forEach(a=>{a.st='sit';a.sit=R(4,7)});else walkTo(R(.22,.78))}}
function actorBox(a,rx,rw,fy,ch){const x=rx+a.u*rw;ch*=TALL[a.who];return[x-ch*.25,fy-ch,ch*.5,ch]}
const TALL={el:1.07,ella:.92};
function drawActor(a,rx,rw,fy,ch,alpha=1){const x=rx+a.u*rw,k=ch/348*TALL[a.who];let key=a.who+'_idle',bob=0,sy=1,rot=0;
 if(a.wave>0)key=a.who+'_wave';else if(a.st==='walk'){key=a.who+(Math.floor(T*7+a.ph)%2?'_walk1':'_walk2');bob=Math.abs(Math.sin(T*14+a.ph))*ch*.03;rot=Math.sin(T*14+a.ph)*.03}
 else if(a.st==='sit')key=a.who+'_sit';else if(a.bt>0)key=a.who+'_blink';
 if(a.st!=='walk'&&!calm)sy=1+Math.sin(T*2.4+a.ph)*.012;
 const i=IMG[key];if(!ok(i))return;const w=i.naturalWidth*k,h=i.naturalHeight*k;
 g.globalAlpha=.22*alpha;g.fillStyle='#1a0e14';g.beginPath();g.ellipse(x,fy,w*.42,ch*.035,0,0,7);g.fill();g.globalAlpha=alpha;
 img(key,x,fy-bob,w,h,{ax:.5,ay:1,sy,rot,flip:a.st==='walk'&&a.face<0,a:alpha});g.globalAlpha=1}
function drawCouple(rx,rw,fy,ch,alpha=1){[...couple.a].sort((p,q)=>p.u-q.u).forEach(a=>drawActor(a,rx,rw,fy,ch,alpha))}
function tapCouple(x,y,rx,rw,fy,ch){for(const a of couple.a){const[bx,by,bw,bh]=actorBox(a,rx,rw,fy,ch);if(x>bx&&x<bx+bw&&y>by&&y<by+bh){a.wave=1.3;a.st=a.st==='sit'?'sit':'idle';burst(x,by+bh*.25,7);sfx.heart();petCount++;if(petCount%3===0)addHearts(1,x,by);return true}}return false}
let petCount=0;

/* ---------- escenas ---------- */
let scene=null;
function go(s,...args){if(scene&&scene.exit)scene.exit();if(MB.game&&(s===house||s===room||s===zoom)){MB.game=false;setPlaylist('casa');const d=$('#spotBar');if(d)d.classList.remove('top')}scene=s;fx=[];$('#panel').hidden=true;$('#toast').hidden=true;$('#bBack').hidden=true;closeSheet();s.enter&&s.enter(...args)}
function panel(html){const p=$('#panel');p.innerHTML=html;p.hidden=false;p.style.top='';p.style.background='';p.style.pointerEvents='';return p}
function closeSheet(){$('#sheet').hidden=true}
function sheet(html){$('#sheetCard').innerHTML=html;$('#sheet').hidden=false;$('#sheetCard').scrollTop=0;return $('#sheetCard')}
$('#sheet').addEventListener('click',e=>{if(e.target.id==='sheet'&&!$('#sheet').dataset.lock)closeSheet()});
function back(label,fn){const b=$('#bBack');b.textContent=label;b.hidden=false;b.onclick=()=>{sfx.tap();fn()}}

/* ===== vista de la casa ===== */
const house={hs:1,hx:0,hy:0,
 layout(){this.hs=Math.min(700/HW,(H-200-130)/HH);const w=HW*this.hs,h=HH*this.hs;this.hx=(W-w)/2;this.hy=H-h-200},
 enter(){this.layout();$('#hud').hidden=false;panel(`<div class="acts q">
  <button class="act" id="qCartas"><img src="a/i_sobre.webp" alt=""><span>Cartas${unread()?'<small>¡nueva!</small>':''}</span></button>
  <button class="act" id="qSue"><img src="a/i_estrella.webp" alt=""><span>Soñar</span></button>
  <button class="act" id="qJue"><img src="a/i_corazon_oro.webp" alt=""><span>Juegos</span></button></div>`);
  $('#panel').style.background='none';$('#panel').style.pointerEvents='none';$('#panel').firstElementChild.style.pointerEvents='auto';$('#qCartas').onclick=()=>{sfx.tap();letters()};$('#qSue').onclick=()=>{sfx.tap();dreams()};$('#qJue').onclick=()=>{sfx.tap();gamesMenu()};
  if(is16()&&!S.read['fiesta-'+today()]){S.read['fiesta-'+today()]=1;save();setTimeout(()=>{if(scene!==house)return;for(let i=0;i<5;i++)setTimeout(()=>{burst(R(100,W-100),R(300,700),14);burst(R(100,W-100),R(300,700),6,'spark')},i*250);sfx.win();addHearts(16);toast('¡Feliz 16! 🎉 Hoy es nuestro día: +16 ♥ y una carta nueva en el buzón',5000)},700)}
  else if(S.hint){setTimeout(()=>scene===house&&toast('Tocá un cuarto para entrar 🏠',3500),600)}},
 exit(){$('#panel').style.background='';$('#panel').style.pointerEvents=''},
 resize(){this.layout()},
 sleeping(){const h=hourNow();return S.sky==='auto'?(h>=23||h<7):S.sky==='noche'},
 update(dt){updCouple(dt);updCats(dt,null);robot.wave-=dt;if(this.sleeping()){couple.room='dormitorio';return}
  couple.swap-=dt;if(couple.swap<0&&couple.fadeDir===0){couple.fadeDir=-1;couple.swap=R(14,24)}
  if(couple.fadeDir){couple.fade+=couple.fadeDir*dt*2.5;if(couple.fade<=0){couple.fade=0;couple.fadeDir=1;couple.room=pick(Object.keys(ROOMS).filter(k=>k!==couple.room));couple.a.forEach((a,i)=>{a.u=a.tu=.4+i*.16;a.st='idle'})}if(couple.fade>=1&&couple.fadeDir>0){couple.fade=1;couple.fadeDir=0}}},
 P(ix,iy){return[this.hx+ix*this.hs,this.hy+iy*this.hs]},
 draw(dt){const{nf}=drawSky(0,H);hills(this.hy+HH*this.hs*.62,nf);
  // pasto
  const gy=this.hy+HH*this.hs*.9;const gr=g.createLinearGradient(0,gy,0,H);gr.addColorStop(0,nf>.5?'#33433f':'#7f9a58');gr.addColorStop(1,nf>.5?'#1d2826':'#5f7d45');g.fillStyle=gr;g.fillRect(0,gy,W,H-gy);
  // humo de chimenea
  if(!calm&&Math.random()<dt*3){const[cx,cy]=this.P(915,40);fx.push({k:'steam',x:cx+R(-8,8),y:cy,vx:R(5,20),vy:R(-40,-25),life:2.5,max:2.5,s:12})}
  drawHouseSrc(0,0,HW,HH,this.hx,this.hy,HW*this.hs,HH*this.hs,nf);
  draw16(this.hy+HH*this.hs*.05,0);
  flowerDraw(this.P.bind(this),this.hs);
  const r=ROOMS[couple.room],[rx]=this.P(r.r[0],0),rw=r.r[2]*this.hs,fy=this.P(0,r.f)[1],ch=r.r[3]*this.hs*(couple.room==='jardin'?.38:.56);
  if(this.sleeping()){const[bx,by]=this.P(287,618);img('p_cama',bx,by,372*this.hs,null,{ax:.5,ay:1,sy:1+Math.sin(T*1.3)*.008});if(Math.random()<dt*.8)fx.push({k:'z',txt:'z',x:bx+R(0,30),y:by-150*this.hs,vx:14,vy:-30,life:2.2,max:2.2,s:R(18,28),c:'#e8ecff'})}
  else drawCouple(rx+rw*.06,rw*.88,fy,ch,couple.fade);
  for(const k in ROOMS){const q=ROOMS[k],[qx]=this.P(q.r[0],0),qw=q.r[2]*this.hs,qf=this.P(0,q.f)[1],qc=q.r[3]*this.hs*(k==='jardin'?.38:.56);drawCats(k,qx+qw*.06,qw*.88,qf,qc)}
  {const[rbx,rby]=this.P(1030,1262);drawRobot(rbx,rby,80*this.hs/0.6*0.6*1.3)}
  // regalo del día
  if(S.lastGift!==today()){const[cgx,cgy]=this.P(640,1100);img('c_esmo_sit',cgx,cgy,64,null,{ax:.5,ay:1,sy:1+Math.sin(T*3)*.015});const[gx,gy2]=this.P(560,1095);img('i_regalo',gx,gy2-Math.abs(Math.sin(T*3))*14,70,null,{ax:.5,ay:1,rot:Math.sin(T*3)*.06});if(Math.sin(T*5)>.9)fx.push({k:'spark',x:gx+R(-30,30),y:gy2-R(30,70),vx:0,vy:-20,life:.5,max:.5,s:6})}
  // cartas nuevas
  if(unread()){const[mx,my]=this.P(300,1060);g.fillStyle='#e56f7c';g.beginPath();g.arc(mx+24,my-6+Math.sin(T*4)*3,13,0,7);g.fill();g.fillStyle='#fff';g.font='900 17px Nunito';g.textAlign='center';g.fillText('!',mx+24,my+Math.sin(T*4)*3)}
  // luciérnagas o mariposas
  if(nf>.4){for(let i=0;i<16;i++){const x=(i*97)%W+Math.sin(T*.6+i)*30,y=this.hy+HH*this.hs*.78+((i*53)%160)+Math.cos(T*.8+i*2)*20,a=.5+.5*Math.sin(T*2.5+i*3);g.fillStyle=`rgba(255,226,140,${a*.3*nf})`;g.beginPath();g.arc(x,y,9,0,7);g.fill();g.fillStyle=`rgba(255,240,190,${a*nf})`;g.beginPath();g.arc(x,y,2.6,0,7);g.fill()}}
  else for(let i=0;i<3;i++){const x=W*.15+i*W*.33+Math.sin(T*.7+i*2)*60,y=this.hy+HH*this.hs*.83+Math.sin(T*1.3+i)*30,f=Math.abs(Math.sin(T*12+i));g.fillStyle=['#f0a3b5','#f6d38a','#b9c9f2'][i];g.beginPath();g.ellipse(x-6*f,y,7*f+1,5,0,0,7);g.ellipse(x+6*f,y,7*f+1,5,0,0,7);g.fill()}
 },
 down(x,y){const ix=(x-this.hx)/this.hs,iy=(y-this.hy)/this.hs;
  if(S.lastGift!==today()&&Math.hypot(ix-560,iy-1060)<70){S.lastGift=today();save();const[gx,gy]=this.P(560,1060);burst(gx,gy,14);burst(gx,gy,6,'spark');sfx.win();addHearts(10,gx,gy-40);toast(`${CATN('esmo')} te trajo el regalo del día: +10 ♥ 🐾`);meow();return}
  if(Math.hypot(ix-300,iy-1110)<70){sfx.tap();letters();return}
  if(Math.hypot(ix-1030,iy-1200)<75){const[rx2,ry2]=this.P(1030,1180);tapRobot(rx2,ry2);return}
  for(const k in ROOMS){const q=ROOMS[k],[qx]=this.P(q.r[0],0),qw=q.r[2]*this.hs,qf=this.P(0,q.f)[1],qc=q.r[3]*this.hs*(k==='jardin'?.38:.56);if(tapCats(x,y,k,qx+qw*.06,qw*.88,qf,qc))return}
  if(!this.sleeping()){const r=ROOMS[couple.room],[rx]=this.P(r.r[0],0),rw=r.r[2]*this.hs,fy=this.P(0,r.f)[1],ch=r.r[3]*this.hs*(couple.room==='jardin'?.38:.56);if(tapCouple(x,y,rx+rw*.06,rw*.88,fy,ch))return}
  for(const k in ROOMS){const[a,b,c,d]=ROOMS[k].r;const yy=k==='jardin'?1040:b;if(ix>a&&ix<a+c&&iy>yy&&iy<b+d){S.hint=false;save();sfx.tap();zoomTo(k);return}}}
};

/* ===== gatitos ===== */
CFG.gatos={gris:'Panda',esmo:'Percha'};
const CATN=w=>CFG.gatos[w];
function mkCat(who,room,u){return{who,room,u,tu:u,st:'sit',t:R(2,5),face:1,blink:R(1,4),bt:0,petN:0,petT:0,hold:0,next:R(18,30)}}
const cats=[mkCat('gris','dormitorio',.55),mkCat('esmo','cocina',.5)];
const CAT_ROOMS={gris:['dormitorio','dormitorio','sala','estudio','sala'],esmo:['cocina','sala','jardin','jardin','estudio','cocina']};
const giftCat=()=>S.lastGift!==today();
function updCats(dt,viewRoom){for(const c of cats){c.blink-=dt;if(c.blink<0){c.bt=.15;c.blink=R(2.5,6)}c.bt-=dt;c.petT-=dt;if(c.petT<0)c.petN=0;
  if(c.hold>0){c.hold-=dt;if(c.hold<=0&&c.st!=='sleep')c.st='sit';continue}
  if(c.chase!=null){const d=c.chase-c.u;if(Math.abs(d)>.05){c.st='walk';c.face=Math.sign(d);c.u+=Math.sign(d)*Math.min(Math.abs(d),.32*dt)}else c.st='play';continue}
  if(c.st==='walk'){const d=c.tu-c.u;c.face=Math.sign(d)||c.face;const sp=(c.who==='esmo'?.17:.11)*dt;if(Math.abs(d)<=sp){c.u=c.tu;c.st='sit';c.t=R(2,5)}else c.u+=Math.sign(d)*sp;continue}
  c.t-=dt;if(c.t<0){const r=Math.random();
   if(c.who==='gris'){if(r<.4){c.st='sleep';c.t=R(8,15)}else if(r<.7){c.st='sit';c.t=R(3,6)}else{c.st='walk';c.tu=R(.15,.85)}}
   else{if(r<.45){c.st='walk';c.tu=R(.1,.9)}else if(r<.7){c.st='play';c.t=R(2,4)}else if(r<.85){c.st='sit';c.t=R(2,4)}else{c.st='sleep';c.t=R(5,9)}}}
  c.next-=dt;if(c.next<0&&c.room!==viewRoom&&c.chase==null){c.next=R(20,35);c.room=pick(CAT_ROOMS[c.who].filter(k=>k!==c.room));c.u=c.tu=R(.2,.8);c.st=c.who==='gris'&&c.room==='dormitorio'?'sleep':'sit';c.t=R(4,9)}}}
function catKey(c){const st=c.st==='walk'?(Math.floor(T*8)%2?'walk1':'walk2'):c.st==='sit'?(c.bt>0||c.hold>0?'blink':'sit'):c.st;return'c_'+c.who+'_'+st}
function catScale(c,ch){const s=IMG['c_'+c.who+'_sit'];return ok(s)?ch*.42/s.naturalHeight:0}
function catPos(c,rx,rw,fy,ch){const k=catScale(c,ch),i=IMG[catKey(c)];const w=ok(i)?i.naturalWidth*k:0,h=ok(i)?i.naturalHeight*k:0;return{x:rx+c.u*rw,y:fy,w,h,k}}
function drawCats(room,rx,rw,fy,ch,alpha=1){for(const c of cats){if(c.room!==room)continue;if(c.who==='esmo'&&giftCat()&&room==='jardin')continue;const p=catPos(c,rx,rw,fy,ch),key=catKey(c);
  g.globalAlpha=.2*alpha;g.fillStyle='#1a0e14';g.beginPath();g.ellipse(p.x,fy,p.w*.4,ch*.02,0,0,7);g.fill();g.globalAlpha=alpha;
  const br=c.st==='sleep'?1+Math.sin(T*1.6)*.03:1+Math.sin(T*3)*.01;
  img(key,p.x,fy,p.w,p.h,{ax:.5,ay:1,sy:br,flip:c.st==='walk'&&c.face<0,a:alpha,rot:c.st==='play'?Math.sin(T*7)*.06:0});g.globalAlpha=1;
  if(c.st==='sleep'&&Math.random()<.012)fx.push({k:'z',txt:'z',x:p.x+p.w*.3,y:fy-p.h,vx:10,vy:-24,life:1.8,max:1.8,s:16+ch*.04,c:'#eef'})}}
let purrNode=null;
function purr(){if(!AC)return;const t=AC.currentTime,o=AC.createOscillator(),lf=AC.createOscillator(),lg=AC.createGain(),a=AC.createGain(),f=AC.createBiquadFilter();o.type='sawtooth';o.frequency.value=48;lf.frequency.value=23;lg.gain.value=.5;
 f.type='lowpass';f.frequency.value=320;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(.35,t+.15);a.gain.linearRampToValueAtTime(.3,t+1);a.gain.linearRampToValueAtTime(0,t+1.4);
 const m=AC.createGain();m.gain.value=.5;lf.connect(lg).connect(m.gain);o.connect(m).connect(f).connect(a).connect(master);o.start(t);lf.start(t);o.stop(t+1.5);lf.stop(t+1.5)}
function meow(){tone(700,.28,'triangle',.08,0,null,480);tone(560,.2,'sine',.05,.05,null,900)}
function tapCats(x,y,room,rx,rw,fy,ch){for(const c of cats){if(c.room!==room||(c.who==='esmo'&&giftCat()&&room==='jardin'))continue;const p=catPos(c,rx,rw,fy,ch);const pad=Math.max(18,ch*.04);
  if(x>p.x-p.w/2-pad&&x<p.x+p.w/2+pad&&y>fy-p.h-pad&&y<fy+pad){c.petN++;c.petT=4;burst(x,y,6);purr();
   if(c.st==='sleep'){toast(`${CATN(c.who)} ronronea entre sueños 💤`);addHearts(1,x,y-30);return true}
   if(c.petN>=3){c.st='belly';c.hold=3.2;c.petN=0;toast(pick([`¡${CATN(c.who)} se puso panza arriba!`,`${CATN(c.who)} quiere más cariño 🐾`]));addHearts(2,x,y-30)}
   else{c.st='sit';c.hold=1.4;if(Math.random()<.35)meow();if(Math.random()<.5)addHearts(1,x,y-30)}
   c.chase=null;return true}}return false}
/* robot guardián */
const robot={wave:0,line:0};
const ROBOT_LINES=()=>is16()?['Bip bup: ¡FELIZ 16! 🎉','Hoy la sincronía está al 100 %','Fiesta detectada en la casita 💗']:[`Bip bup. Sincronía de pareja: ${sync()} %`,'Protegiendo la casita 💗','Detecto mucho amor en esta casa','Bip. Recordatorio: abrazar al humano','Modo guardián activado ✨',`Bup. ${CFG.el} te extraña un montón`];
const sync=()=>is16()?100:Math.min(100,40+Math.floor(S.total/4)+S.days*3);
function drawRobot(x,y,w){const night=nightF(hourNow())>.6;const k=night&&robot.wave<=0?'i_robot_dormido':robot.wave>0?'i_robot_hola':'i_robot';img(k,x,y-(night?0:Math.abs(Math.sin(T*2.2))*w*.08),w,null,{ax:.5,ay:1,rot:robot.wave>0?Math.sin(T*12)*.05:0})}
function tapRobot(x,y){robot.wave=1.8;tone(880,.07,'square',.05);tone(1320,.09,'square',.05,.08);tone(990,.12,'square',.05,.17);fx.push({k:'spark',x,y:y-30,vx:0,vy:-30,life:.6,max:.6,s:12});toast(pick(ROBOT_LINES()))}
/* club de poemas */
const POEM_T=[
 {t:['Eres mi {a} favorito,','el {b} de mis días;','cuando me miras, todo es {c}','y contigo quiero {d}.']},
 {t:['Si el mundo fuera {c},','te escondería en un {a};','te daría mi {b}','y aprendería a {d}.']},
 {t:['Entre libros y gatitos','encontré mi {a}:','tu risa, mi {b},','tu voz, pura {c}. Quiero {d}.']}];
const POEM_W={a:['refugio','lugar','sueño','rincón','verso','universo','abrazo','hogar'],b:['sol','latido','chocolate','domingo','ronroneo','café','cielo','canción'],c:['calma','música','primavera','magia','poesía','luz','dulce','casita'],d:['quedarme','soñar','crecer','bailar','envejecer','perderme','reír','volar']};
const SLOTN={a:'Un lugar',b:'Algo dulce',c:'Una sensación',d:'Un deseo'};
function poemClub(){if(!$('#spotBar'))musicBar('poema');const T0=pick(POEM_T),ch={};const slots=['a','b','c','d'];let i=0;
 const step=()=>{if(i>=slots.length){finish();return}const s=slots[i],opts=POEM_W[s].slice().sort(()=>Math.random()-.5).slice(0,4);
  const c=sheet(`<h3>Club de poemas</h3><p>Elegí una palabra (${i+1}/4) · <b>${SLOTN[s]}</b></p><div class="poem-prev">${render(true)}</div><div class="opts">${opts.map(w=>`<button class="opt" data-w="${w}">${w}</button>`).join('')}</div><div class="row"><button class="ghost" id="cl">Salir</button></div>`);
  c.querySelector('#cl').onclick=closeSheet;c.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{ch[s]=b.dataset.w;sfx.chime(i+3);i++;step()})};
 const render=part=>T0.t.map(l=>l.replace(/\{(\w)\}/g,(m,k)=>ch[k]?`<b>${ch[k]}</b>`:(part?'____':''))).join('<br>');
 const finish=()=>{const txt=T0.t.map(l=>l.replace(/\{(\w)\}/g,(m,k)=>ch[k])).join('\n');S.poems=(S.poems||[]);S.poems.unshift({d:today(),txt});S.poems=S.poems.slice(0,12);save();addHearts(4);sfx.win();
  const c=sheet(`<h3>Tu poema</h3><div class="letter">${txt}\n\n— para ${CFG.el}, de ${CFG.ella} 💌</div><div class="row">${waBtn('Te escribí un poema en nuestra casita ✍️\n\n'+txt,'Mandárselo a '+CFG.el)}<button class="big" id="ot">Escribir otro</button><button class="ghost" id="mp">Mis poemas</button><button class="ghost" id="cl">Cerrar</button></div>`);
  c.querySelector('#ot').onclick=()=>{sfx.tap();poemClub()};c.querySelector('#mp').onclick=()=>{sfx.tap();myPoems()};c.querySelector('#cl').onclick=closeSheet};
 step()}
function myPoems(){const P=S.poems||[];const c=sheet(`<h3>Mis poemas</h3>${P.length?P.map(p=>`<div class="letter" style="margin-bottom:12px">${p.txt}</div>`).join(''):'<p>Todavía no hay poemas. ¡Escribí el primero!</p>'}<div class="row"><button class="big" id="ot">Escribir uno</button><button class="ghost" id="cl">Cerrar</button></div>`);
 c.querySelector('#ot').onclick=()=>{sfx.tap();poemClub()};c.querySelector('#cl').onclick=closeSheet}

/* flor del jardín */
function flowerDraw(P,s){const[fx_,fy_]=P(688,1262);img('i_flor'+clamp(S.flower,0,5),fx_,fy_,96*s/0.595*0.595,null,{ax:.5,ay:1,rot:Math.sin(T*1.8)*.03})}

/* ===== transición de zoom ===== */
const zoom={enter(to,rev){this.to=to;this.rev=rev;this.t=0;$('#hud').hidden=false},
 update(dt){this.t+=dt/.45;if(this.t>=1){this.rev?go(house):go(room,this.to)}},
 draw(){const e=ease(clamp(this.t,0,1)),k=this.rev?1-e:e;house.layout();const r=ROOMS[this.to].r,L=roomLayout(this.to);const{nf}=drawSky(0,H);
  g.globalAlpha=1-k;hills(house.hy+HH*house.hs*.62,nf);g.globalAlpha=1;
  const sx=lerp(0,r[0],k),sy=lerp(0,r[1],k),sw=lerp(HW,r[2],k),sh=lerp(HH,r[3],k);
  const dx=lerp(house.hx,L.x,k),dy=lerp(house.hy,L.y,k),dw=lerp(HW*house.hs,L.w,k),dh=lerp(HH*house.hs,L.h,k);
  g.fillStyle=`rgba(30,21,32,${k*.85})`;g.fillRect(0,0,W,H);drawHouseSrc(sx,sy,sw,sh,dx,dy,dw,dh,nf)}};
function zoomTo(k){go(zoom,k,false)}

/* ===== cuarto por dentro ===== */
function roomLayout(k){const r=ROOMS[k].r,w=W-28,s=w/r[2],h=r[3]*s;return{x:14,y:118,w,h,s}}
const MOMENTS={
 cama:{room:'dormitorio',img:'p_cama',cx:287,b:620,w:380,text:'Shhh… se quedaron dormiditos.'},
 tele:{room:'sala',img:'p_sofa',cx:225,b:1005,w:330,text:'Peli, mantita y pochoclo. Tocá la tele para cambiar de canal 📺'},
 columpio:{room:'jardin',img:'p_columpio',cx:858,b:1250,w:190,text:'Tocá para empujar el columpio.'}};
const ACTS0={
 dormitorio:[['cama','Dormir juntos','p_cama','un ratito'],['soñar','Soñar','i_estrella','3 sueños',1]],
 estudio:[['quiz','¿Cuánto me conocés?','i_regalo','las cajitas',1],['poema','Club de poemas','i_cuaderno','escribe uno',1],['mispoemas','Mis poemas','i_pluma','guardados'],['album','Álbum','v_beso','nuestros momentos'],['memoria','Memoria','v_abrazo','juego',1]],
 sala:[['disco','Tocadiscos','i_corazon_oro','Olivia Rodrigo 🎧'],['tele','Ver una peli','p_sofa','con pochoclo'],['baile','Bailar','p_bailar','juego de ritmo',1]],
 cocina:[['cocina','Cocinar juntos','p_cocinar','juego de recetas',1],['merienda','Torta sorpresa','i_torta','cada día']],
 jardin:[['columpio','Columpio','p_columpio','empujar'],['regar','Regar la flor','i_flor3','1 vez al día'],['cartas','Buzón','i_sobre','cartas'],['carrera','Sueño de dulces','i_fresa','juego',1]]};
const ACTS=new Proxy(ACTS0,{get:(o,k)=>[...(o[k]||[]),['gatos',room.toy?'Terminar de jugar':'Jugar con los gatitos','i_ovillo',room.toy?'':'ovillo']]});
/* ===== la tele ===== */
const HEADLINES=['ÚLTIMO MOMENTO: confirman que Sofía es la más linda del mundo','Panda se enoja otra vez y nadie sabe por qué','Percha tira un vaso de la mesa: “fue sin querer”, declaró','Expertos confirman: Axel extraña a Sofía un montón','Récord: pareja come 3 baldes de pochoclo en una peli','Robot guardián reporta sincronía de pareja al 100 %','Se acerca el 16: fuentes indican que habrá festejo','Estudio revela que los abrazos de cinco minutos son los mejores'];
const NOVELA=[['p_volar','—Prometeme que vamos a volar juntos.'],['v_abrazo','—Aunque estemos lejos, siempre vuelvo a vos.'],['v_beso','—¿Y eso? —Un besito de adelanto.'],['p_bailar','—Bailemos, aunque no sepamos.'],['v_enojo','—¡No me hablés! —…¿un helado? —Bueno, dale.'],['p_cama','Continuará… 💗']];
const CHANNELS=['Nuestra historia','Canal Panda y Percha','Noticias del amor','Novela: Amor a distancia'];
const tv={ch:0,t0:0,noise:0};
function tvSwitch(){tv.ch=(tv.ch+1)%CHANNELS.length;tv.t0=T;tv.noise=.35;tone(1800,.05,'square',.03);toast('📺 '+CHANNELS[tv.ch],1800)}
function drawTV(cx,cy,w){const h=w*.62,x=cx-w/2,y=cy-h/2,t=T-tv.t0;
 g.save();g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=18;g.fillStyle='#4a3030';rrect(x-14,y-14,w+28,h+40,18);g.fill();g.restore();
 g.fillStyle='#2a1d1d';g.fillRect(cx-6,y+h+26,12,16);g.fillRect(cx-40,y+h+40,80,6);
 g.fillStyle='#c9a27a';g.beginPath();g.arc(x+w-6,y+h+12,5,0,7);g.arc(x+w-22,y+h+12,5,0,7);g.fill();
 g.save();rrect(x,y,w,h,10);g.clip();
 const glow=g.createLinearGradient(0,y,0,y+h);
 if(tv.ch===0){const k=Math.floor(t/3.2)%ALBUM.length,[im,cap]=ALBUM[k];g.fillStyle='#f6e3cf';g.fillRect(x,y,w,h);img(im,cx,y+h*.46,Math.min(w*.62,h*.78/ar(im)),null,{sx:1+((t/3.2)%1)*.06,sy:1+((t/3.2)%1)*.06});g.fillStyle='rgba(40,20,30,.65)';g.fillRect(x,y+h-34,w,34);g.fillStyle='#fff';g.font='700 18px Nunito';g.textAlign='center';g.fillText(cap,cx,y+h-11)}
 else if(tv.ch===1){glow.addColorStop(0,'#bfe3f0');glow.addColorStop(1,'#e9f5dd');g.fillStyle=glow;g.fillRect(x,y,w,h);g.fillStyle='#9fc78a';g.fillRect(x,y+h*.78,w,h*.22);
  const px=x+((t*60)%(w+160))-80;img('c_gris_'+(Math.floor(t*6)%2?'walk1':'walk2'),px,y+h*.86,h*.42,null,{ax:.5,ay:1});
  const st=['play','belly','sit','play'][Math.floor(t/1.5)%4];img('c_esmo_'+st,x+w*.72,y+h*.86,h*.38,null,{ax:.5,ay:1,rot:st==='play'?Math.sin(t*8)*.08:0});
  img('i_ovillo',x+w*.72+Math.sin(t*3)*30,y+h*.8,h*.14,null,{rot:t*4});g.fillStyle='#3a2530';g.font='900 17px Nunito';g.textAlign='left';g.fillText('🐾 EN VIVO',x+10,y+24)}
 else if(tv.ch===2){glow.addColorStop(0,'#24376b');glow.addColorStop(1,'#3e5aa0');g.fillStyle=glow;g.fillRect(x,y,w,h);g.fillStyle='#c62f3a';g.fillRect(x,y+10,w*.62,30);g.fillStyle='#fff';g.font='900 17px Nunito';g.textAlign='left';g.fillText('NOTICIAS DEL AMOR',x+10,y+31);
  img('i_robot_hola',x+w*.76,y+h*.72,h*.5,null,{ax:.5,ay:1,rot:Math.sin(t*4)*.05});g.fillStyle='#8a5a3c';g.fillRect(x+w*.55,y+h*.66,w*.45,h*.1);
  const hl=HEADLINES[Math.floor(t/5)%HEADLINES.length];g.fillStyle='#ffd34d';g.fillRect(x,y+h-40,w,40);g.fillStyle='#24376b';g.font='800 18px Nunito';const tw=g.measureText(hl).width;g.fillText(hl,x+w-((t%5)/5)*(tw+w),y+h-14)}
 else{const k=Math.floor(t/3.6)%NOVELA.length,[im,line]=NOVELA[k];glow.addColorStop(0,'#5b3a5e');glow.addColorStop(1,'#e8a3a8');g.fillStyle=glow;g.fillRect(x,y,w,h);for(let i=0;i<14;i++){g.fillStyle='rgba(255,220,230,.35)';heartPath(x+((i*73+t*20)%w),y+((i*41+t*14)%h),6);g.fill()}
  img(im,cx,y+h*.74,h*.62/Math.max(ar(im),.6)*.9,null,{ax:.5,ay:1});g.fillStyle='rgba(20,10,20,.7)';g.fillRect(x,y+h-38,w,38);g.fillStyle='#fff';g.font='italic 600 16px Fraunces,Georgia,serif';g.textAlign='center';g.fillText(line,cx,y+h-13)}
 if(tv.noise>0){tv.noise-=1/60;for(let i=0;i<260;i++){g.fillStyle=Math.random()<.5?'#fff':'#333';g.fillRect(x+Math.random()*w,y+Math.random()*h,3,3)}}
 g.fillStyle='rgba(255,255,255,.06)';for(let yy=y;yy<y+h;yy+=4)g.fillRect(x,yy,w,1);g.restore();
 const gl2=g.createRadialGradient(cx,cy,0,cx,cy,w);gl2.addColorStop(0,'rgba(170,200,255,.12)');gl2.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gl2;g.fillRect(cx-w,cy-w,w*2,w*2)}
const POSE_TXT={s_caricia:['Te acaricia la cabeza 🥰','Mimos de los buenos'],s_beso:['Besito en la frente 💋','Muak, en la frente'],s_pochoclo:['¡Te doy pochoclo en la boca! 🍿','Abrí grande… ¡adentro!'],b_beso:['Beso de buenas noches 💋','Dormí bien, mi niña'],b_cucharita:['Abrazo de cucharita 🥄','Calentitos los dos']};
const room={
 exit(){this.toy=null;cats.forEach(c=>c.chase=null)},
 enter(k){this.k=k;this.m=null;this.toy=null;this.swing=.15;this.sv=0;this.tv=1;$('#hud').hidden=false;couple.room=k;couple.fade=1;couple.fadeDir=0;couple.a.forEach((a,i)=>{if(a.u<.1||a.u>.9)a.u=a.tu=.4+i*.2});this.L=roomLayout(k);this.panel();back('‹ Casa',()=>go(zoom,this.k,true))},
 resize(){this.L=roomLayout(this.k);this.panel()},
 panel(){const r=ROOMS[this.k],L=this.L,top=(L.y+L.h+14)/H*100;
  if(this.m){const m=MOMENTS[this.m];const B=(id,ic,t,sm='',gm=0)=>`<button class="act${gm?' game':''}" data-m="${id}"><img src="a/${ic}.webp" alt=""><span>${t}${sm?`<small>${sm}</small>`:''}</span></button>`;
   const btns=this.m==='tele'?B('s_caricia','s_caricia','Acariciarle la cabeza','',1)+B('s_beso','s_beso','Beso en la frente','',1)+B('s_pochoclo','s_pochoclo','Darle pochoclo','en la boca',1)+B('canal','i_estrella','Cambiar de canal',CHANNELS[tv.ch])
    :this.m==='cama'?B('b_cucharita','b_cucharita',this.spoon?'Soltar abrazo':'Abrazo de cucharita','',1)+B('b_beso','b_beso','Beso en la frente','',1)+B('soñar','i_estrella','Soñar','elegí un sueño')
    :B('empujar','i_corazon','Empujar','',1);
   const p=panel(`<h2>${r.n}</h2><p>${m.text}</p><div class="acts">${btns}<button class="act wide" id="mB"><span>${this.m==='cama'?'Despertar':'Terminar'}</span></button></div>`);
   p.style.top=top+'%';p.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{sfx.tap();this.mAct(b.dataset.m)});$('#mB').onclick=()=>{sfx.tap();this.m=null;this.pose=null;this.spoon=false;this.panel()};return}
  const p=panel(`<h2>${r.n}</h2><p>${r.d}</p><div class="acts">${ACTS[this.k].map(([id,n,ic,sm,gm])=>`<button class="act${gm?' game':''}" data-a="${id}"><img src="a/${ic}.webp" alt=""><span>${n}<small>${sm}</small></span></button>`).join('')}</div>`);
  p.style.top=top+'%';p.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{sfx.tap();this.act(b.dataset.a)})},
 move(x,y){if(this.toy&&this.toy.drag){const L=this.L;const u=clamp((x-L.x-L.w*.08)/(L.w*.84),.06,.94);this.toy.vu=(u-this.toy.u)*20;this.toy.u=u;this.toy.px=x}},
 up(){if(this.toy&&this.toy.drag){this.toy.drag=false}},
 mAct(a){const L=this.L,m=MOMENTS[this.m],[mx,my]=this.P(m.cx,m.b);
  if(a==='canal'){tvSwitch();this.panel();return}if(a==='soñar'){dreams();return}if(a==='empujar'){this.push();return}
  if(a==='b_cucharita'){this.spoon=!this.spoon;this.pose=null;if(this.spoon){toast(pick(POSE_TXT.b_cucharita));burst(mx,my-m.w*L.s*.4,10);sfx.heart();addHearts(1)}this.panel();return}
  this.pose=a;this.poseT=a==='s_pochoclo'?3.2:2.8;toast(pick(POSE_TXT[a]));sfx.heart();if(a!=='s_pochoclo'){setTimeout(()=>{burst(mx,my-m.w*L.s*.55,12)},250)}else{for(let i=0;i<8;i++)fx.push({k:'pop',x:mx+R(-30,30),y:my-m.w*L.s*.5,vx:R(-90,90),vy:R(-260,-140),life:1.2,max:1.2,s:R(8,13)})}
  if(Math.random()<.6)addHearts(1,mx,my-m.w*L.s*.6)},
 act(a){if(a==='gatos'){if(this.toy){this.toy=null;cats.forEach(c=>{c.chase=null;c.st='sit';c.t=2});this.panel();return}const here=cats.filter(c=>c.room===this.k);cats.forEach(c=>{if(c.room!==this.k){c.room=this.k;c.u=c.who==='gris'?-.05:1.05;c.st='walk'}});if(here.length<2)toast('¡Vinieron re rápido! 🐾');meow();this.toy={u:.5,vu:0,spin:0,drag:false};toast('Arrastrá el ovillo de un lado a otro 🧶');this.panel();return}
  if(a==='disco'){tocadiscos();return}
  if(a==='poema'){poemClub();return}if(a==='quiz'){go(quiz);return}if(a==='mispoemas'){myPoems();return}
  if(MOMENTS[a]){this.m=a;this.panel();if(a==='cama')toast('Buenas noches 🌙');return}
  ({'soñar':dreams,album,memoria:memory,baile:danceMenu,cocina:()=>go(cook),cartas:letters,carrera:()=>go(runner),
   regar:()=>{if(S.lastWater===today()){toast('Ya la regaste hoy. Volvé mañana y la ves más grande 🌱');return}S.lastWater=today();S.flower=Math.min(5,S.flower+1);save();
    const[px,py]=this.P(688,1170);for(let i=0;i<26;i++)fx.push({k:'drop',x:px+R(-40,40),y:py-R(0,80),vx:R(-20,20),vy:R(40,140),life:R(.6,1.1),max:1.1});sfx.chime(4);setTimeout(()=>{sfx.win();burst(px,py+40,10);addHearts(3,px,py)},700);
    toast(S.flower>=5?'¡La flor está completa! 🌸':'La flor creció un poquito 🌱')},
   merienda:()=>{const k='torta-'+today();if(S.read[k]){toast('La torta de hoy ya se la comieron 😋 Mañana hay otra');return}S.read[k]=1;save();const L=this.L;fx.push({k:'cake',x:L.x+L.w/2,y:L.y+L.h*.55,life:2.4,max:2.4});sfx.win();setTimeout(()=>{burst(L.x+L.w/2,L.y+L.h*.5,16);addHearts(5,L.x+L.w/2,L.y+L.h*.4)},500);toast(pick(['Torta de fresa para los dos 🍓','Torta de chocolate, la mitad cada uno 🍫','Hoy tocó torta con velitas: pedí un deseo 🎂']))}
  })[a]()},
 P(ix,iy){const r=ROOMS[this.k].r,L=this.L;return[L.x+(ix-r[0])*L.s,L.y+(iy-r[1])*L.s]},
 push(){this.sv+=.9*(Math.sign(Math.sin(this.swing))||1)*-1;this.amp=Math.min(.5,(this.amp||.15)+.08);sfx.whoosh();const[px,py]=this.P(858,1100);burst(px,py,5);if(Math.random()<.5)addHearts(1,px,py-60)},
 update(dt){if(this.pose){this.poseT-=dt;if(this.poseT<=0)this.pose=null}updCouple(dt,!this.m);updCats(dt,this.k);robot.wave-=dt;this.amp=Math.max(.12,(this.amp||.15)-dt*.03);if(this.toy){const t=this.toy;if(!t.drag){t.vu*=Math.pow(.25,dt);t.u=clamp(t.u+t.vu*dt,.06,.94)}t.spin+=t.vu*20*dt+(t.drag?.2:0);this.toyT=(this.toyT||0)+dt;if(this.toyT>4){this.toyT=0;const nb=cats.filter(c=>c.room===this.k&&c.st==='play').length;if(nb)addHearts(nb)}for(const c of cats)if(c.room===this.k)c.chase=t.u}},
 draw(dt){const L=this.L,r=ROOMS[this.k].r,{nf}=drawSky(0,H);g.fillStyle='rgba(30,21,32,.85)';g.fillRect(0,0,W,H);
  g.save();g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=30;g.shadowOffsetY=10;g.fillStyle='#000';rrect(L.x,L.y,L.w,L.h,22);g.fill();g.restore();
  g.save();rrect(L.x,L.y,L.w,L.h,22);g.clip();
  if(this.k==='jardin'){drawSky(L.y,L.y+L.h)}
  drawHouseSrc(r[0],r[1],r[2],r[3],L.x,L.y,L.w,L.h,nf);
  if(this.k==='jardin')flowerDraw(this.P.bind(this),L.s);
  this.decor(dt,nf);
  const fy=this.P(0,ROOMS[this.k].f)[1],ch=L.h*(this.k==='jardin'?.5:.62);
  if(this.m){const m=MOMENTS[this.m],[mx,my]=this.P(m.cx,m.b);
   if(this.m==='cama'){const ck=this.pose&&ok(IMG[this.pose])?this.pose:this.spoon&&ok(IMG.b_cucharita)?'b_cucharita':'p_cama';img(ck,mx,my,(ck==='p_cama'?m.w:300)*L.s,null,{ax:.5,ay:1,sy:1+Math.sin(T*1.2)*.01});g.fillStyle='rgba(15,15,50,.38)';g.fillRect(L.x,L.y,L.w,L.h);const[lx,ly]=this.P(522,440);const gl=g.createRadialGradient(lx,ly,0,lx,ly,200);gl.addColorStop(0,'rgba(255,200,120,.35)');gl.addColorStop(1,'rgba(255,200,120,0)');g.fillStyle=gl;g.fillRect(L.x,L.y,L.w,L.h);if(Math.random()<dt*1.2)fx.push({k:'z',txt:pick(['z','Z']),x:mx+R(-20,40),y:my-m.w*L.s*.55,vx:18,vy:-34,life:2.4,max:2.4,s:R(22,36),c:'#eef'})}
   else if(this.m==='tele'){const[tx,ty]=this.P(521,845);const c=['#9fd2ff','#ffd29f','#ffb3c8','#c8ffcf'][tv.ch];g.globalAlpha=.35+.15*Math.sin(T*7);const gl=g.createRadialGradient(tx,ty,0,tx,ty,220);gl.addColorStop(0,c);gl.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gl;g.fillRect(tx-220,ty-220,440,440);g.globalAlpha=1;
    g.fillStyle='rgba(20,15,35,.35)';g.fillRect(L.x,L.y,L.w,L.h);
    const sk=this.pose&&ok(IMG[this.pose])?this.pose:ok(IMG.s_compartir)?'s_compartir':'p_sofa';img(sk,mx,my,(sk==='p_sofa'?m.w:255)*L.s,null,{ax:.5,ay:1,sy:1+Math.sin(T*2)*.008});
    drawTV(L.x+L.w*.73,L.y+L.h*.33,L.w*.42);
    if(!this.pose&&Math.random()<dt*1.2)fx.push({k:'pop',x:mx+R(-10,10),y:my-m.w*L.s*.42,vx:R(-60,60),vy:R(-220,-140),life:1,max:1,s:R(8,13)})}
   else if(this.m==='columpio'){this.sv+=-Math.sin(this.swing)*9*dt;this.sv*=.995;this.swing+=this.sv*dt;if(Math.abs(this.swing)<.02&&Math.abs(this.sv)<.1)this.sv=.6;
    const[px,py]=this.P(858,1035);const h=m.w*L.s*ar('p_columpio');img('p_columpio',px,py,m.w*L.s,h,{ax:.5,ay:0,rot:this.swing*.5});if(Math.random()<dt*2)fx.push({k:'heart',x:px+R(-40,40),y:py+h*.4,vx:R(-30,30),vy:R(-90,-40),life:1.2,max:1.2,s:R(7,12),c:'#f29aa0'})}}
  else drawCouple(L.x+L.w*.08,L.w*.84,fy,ch);
  if(this.m!=='cama'||true)drawCats(this.k,L.x+L.w*.08,L.w*.84,fy,ch);
  if(this.k==='jardin'){const[rbx,rby]=this.P(1030,1262);drawRobot(rbx,rby,110*L.s)}
  if(this.toy){const tx=L.x+L.w*.08+this.toy.u*L.w*.84;img('i_ovillo',tx,fy-ch*.06,ch*.13,null,{rot:this.toy.spin});if(this.toy.drag){g.strokeStyle='rgba(240,150,170,.8)';g.lineWidth=3;g.beginPath();g.moveTo(tx,fy-ch*.1);g.quadraticCurveTo(tx,L.y+40,this.toy.px||tx,L.y)}}
  g.restore();
  // marco
  g.strokeStyle='rgba(255,240,225,.25)';g.lineWidth=3;rrect(L.x,L.y,L.w,L.h,22);g.stroke()},
 decor(dt,nf){const k=this.k,L=this.L;
  if(k==='cocina'&&Math.random()<dt*2){const[x,y]=this.P(802,800);fx.push({k:'steam',x:x+R(-5,5),y,vx:R(-6,6),vy:-40,life:1.8,max:1.8,s:8})}
  if(k==='sala'&&!this.m){for(let i=0;i<9;i++){const[x,y]=this.P(170+i*42,693+Math.sin(i)*8);g.globalAlpha=.35+.35*Math.sin(T*2+i);g.fillStyle='#ffd98a';g.beginPath();g.arc(x,y+10*L.s,14*L.s,0,7);g.fill()}g.globalAlpha=1}
  if(k==='dormitorio'&&!this.m){const[x,y]=this.P(410,385);g.globalAlpha=.2+.1*Math.sin(T);g.fillStyle=nf>.5?'#cdd5ff':'#fff6d8';g.beginPath();g.arc(x,y,58*L.s,0,7);g.fill();g.globalAlpha=1}
  if(k==='jardin'&&S.lastGift!==today()){const[gx,gy]=this.P(560,1095);img('i_regalo',gx,gy-Math.abs(Math.sin(T*3))*14,70*L.s/0.6,null,{ax:.5,ay:1})}},
 down(x,y){const L=this.L;if(y<L.y||y>L.y+L.h)return;const ix=ROOMS[this.k].r[0]+(x-L.x)/L.s,iy=ROOMS[this.k].r[1]+(y-L.y)/L.s;
  const fy0=this.P(0,ROOMS[this.k].f)[1],ch0=L.h*(this.k==='jardin'?.5:.62);
  if(this.toy){const tx=L.x+L.w*.08+this.toy.u*L.w*.84;if(Math.abs(x-tx)<ch0*.18&&y>fy0-ch0*.3){this.toy.drag=true;this.toy.lx=x;sfx.pop();return}}
  if(!this.m&&tapCats(x,y,this.k,L.x+L.w*.08,L.w*.84,fy0,ch0))return;
  if(this.k==='jardin'&&Math.hypot(ix-1030,iy-1200)<80){tapRobot(x,y);return}
  if(this.m==='tele'&&x>L.x+L.w*.4&&y<L.y+L.h*.55){tvSwitch();this.panel();return}
  if(this.m){if(this.m==='columpio')this.push();else{burst(x,y,6);sfx.heart();if(Math.random()<.3)addHearts(1,x,y)}return}
  const fy=this.P(0,ROOMS[this.k].f)[1],ch=L.h*(this.k==='jardin'?.5:.62);if(tapCouple(x,y,L.x+L.w*.08,L.w*.84,fy,ch))return;
  const hot=HOT[this.k]||[];for(const h of hot){if(Math.hypot(ix-h[0],iy-h[1])<h[2]){h[3].call(this,x,y);return}}
  walkTo(clamp((x-L.x-L.w*.08)/(L.w*.84),.1,.9));sfx.tap();couple.move=R(6,10)}};
const HOT={
 dormitorio:[[295,470,45,function(x,y){burst(x,y,8);sfx.pop();toast('El conejito también los quiere 🐰')}],[287,540,110,function(){this.act('cama')}],[410,385,50,function(x,y){burst(x,y,5,'spark');sfx.chime(7)}]],
 estudio:[[720,440,90,function(){album()}],[880,400,70,function(x,y){toast('Fotos de nosotros 📸');burst(x,y,6,'spark');sfx.chime(5)}],[965,420,40,function(x,y){sfx.tap();burst(x,y,4,'spark')}]],
 sala:[[521,845,60,function(){this.act('tele')}],[290,890,110,function(){this.act('tele')}]],
 cocina:[[680,840,60,function(){toast(pick(['Nota en la heladera: “cómprame helado” 🍦','Nota en la heladera: “te quiero” ❤️','Nota en la heladera: “hoy cocinás vos” 😌']))}],[802,815,40,function(x,y){for(let i=0;i<8;i++)fx.push({k:'steam',x:x+R(-10,10),y,vx:R(-10,10),vy:-60,life:1.5,max:1.5,s:10});sfx.whoosh()}],[790,880,60,function(){this.act('cocina')}]],
 jardin:[[300,1110,60,function(){letters()}],[858,1130,90,function(){this.act('columpio')}],[688,1215,55,function(){this.act('regar')}],[560,1070,50,function(){if(S.lastGift!==today())house.down.call({...house,hx:0,hy:0,hs:1,P:(a,b)=>[a,b]},560,1060)}]]};
function rrect(x,y,w,h,r){g.beginPath();g.roundRect?g.roundRect(x,y,w,h,r):g.rect(x,y,w,h)}

/* ===== cartas ===== */
const LETTERS=[
 {id:'hola',t:'Bienvenida a nuestra casita',need:0,txt:`Hola, mi niña:\n\nTe armé esta casita para que tengamos un lugar solo nuestro, para cuando no estamos juntos. Acá vivimos los dos con Panda y Percha: cocinamos, bailamos, nos quedamos dormidos y hasta soñamos juntos.\n\nTodos los días te espera un regalito, y la flor del jardín crece si la regás. Cuidala por los dos.\n\nTe quiero,\n${CFG.el}`},
 {id:'extranas',t:'Abrila cuando me extrañes',need:0,txt:`Si estás leyendo esto es porque me extrañás. Te cuento un secreto: yo también, más de lo que te digo.\n\nCerrá los ojos un ratito e imaginate que estamos en el sofá de la sala, con la mantita y el pochoclo. Ya falta menos.\n\n${CFG.el}`},
 {id:'triste',t:'Abrila cuando estés triste',need:0,txt:`Ey, mirame.\n\nNo tenés que estar bien todo el tiempo. Si hoy pesa, dejá que pese un rato y después escribime, aunque sea un “hola”.\n\nSos más fuerte de lo que pensás, y no estás sola: me tenés a mí.\n\n${CFG.el}`},
 {id:'dormir',t:'Abrila cuando no puedas dormir',need:0,txt:`¿No podés dormir?\n\nAndá al dormitorio de la casita, acostanos juntos y entrá a un sueño. El de las estrellas es el más tranqui.\n\nY si igual seguís despierta, pensá en algo lindo que hayamos vivido. Yo hago lo mismo.\n\nBuenas noches, Coco.\n${CFG.el}`},
 {id:'grande',t:'La carta grande',need:150,txt:`Llegaste a 150 corazones. O sea que volviste a la casita un montón de veces, y eso ya me pone feliz.\n\nGracias por quererme como me querés, por tu paciencia, por reírte de mis chistes malos y por hacer que los días normales se sientan especiales.\n\nNo sé hacer muchas cosas perfectas, pero sé que quiero seguir eligiéndote todos los días.\n\nTuyo,\n${CFG.el}`}];

const NOTES=['Hoy pensé en vos apenas me desperté.','Tu risa es mi sonido favorito.','Me gustás hasta cuando te enojás un poquito.','Gracias por existir en mi vida.','Sos mi lugar favorito.','Ojalá hoy te pase algo lindo. Y si no, acá estoy yo.','Te debo un abrazo largo. Y otro. Y otro más.','Me encanta cómo me mirás.','Con vos hasta lo aburrido está bueno.','Sos la mejor parte de mis días.','Si pudiera, hoy te cocinaba tu comida favorita.','Te quiero más que ayer y menos que mañana.','No te olvides de tomar agua, que te quiero sana.','Sos mi persona.','Panda y Percha te mandan saludos (y yo también).','Falta menos para esa cita pendiente 👀','Cada 16 es nuestro, pero vos sos mía todos los días.','Honeybee sonando en mi cabeza otra vez 🐝'];
const noteToday=()=>{const d=new Date();return NOTES[(d.getFullYear()*372+d.getMonth()*31+d.getDate())%NOTES.length]};
const unread=()=>!S.read['nota-'+today()]||(S.c16||[]).some(c=>!S.read[c.id])||LETTERS.some(l=>S.total>=l.need&&!(l.lock&&l.lock())&&!S.read[l.id]);
function letters(){const c=sheet(`<h3>Buzón</h3><p>Cartas para vos. Todos los días hay una notita nueva.</p><div class="list">
 <button class="li" data-l="nota"><img src="a/i_corazon.webp" alt=""><span>Notita de hoy<small>${S.read['nota-'+today()]?'leída':'¡nueva!'}</small></span></button>
 ${(S.c16||[]).map(c=>`<button class="li" data-l="${c.id}"><img src="a/i_rosa.webp" alt=""><span>${c.t}<small>${S.read[c.id]?'leída':'¡nueva! 💗'}</small></span></button>`).join('')}
 ${is16()?'':`<div class="li lock"><img src="a/i_rosa.webp" alt=""><span>Próxima carta del 16<small>${days16()===1?'mañana':'en '+days16()+' días'}</small></span></div>`}
 ${LETTERS.map(l=>{const lock=S.total<l.need||(l.lock&&l.lock());return`<button class="li${lock?' lock':''}" data-l="${l.id}"><img src="a/i_sobre.webp" alt=""><span>${l.t}<small>${lock?(l.lockTxt||`se abre con ${l.need} ♥ (llevás ${S.total})`):S.read[l.id]?'leída':'sin abrir'}</small></span></button>`}).join('')}
 </div><div class="row"><button class="ghost" id="cl">Cerrar</button></div>`);
 c.querySelector('#cl').onclick=closeSheet;
 c.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{const id=b.dataset.l;sfx.tap();
  if(id==='nota'){S.read['nota-'+today()]=1;save();openLetter('Notita de hoy',noteToday()+`\n\n— ${CFG.el}`);return}
  const m16=(S.c16||[]).find(x=>x.id===id);if(m16){if(!S.read[id]){S.read[id]=1;save();addHearts(5)}openLetter(m16.t,m16.txt);return}
  const l=LETTERS.find(x=>x.id===id);if(l.lock&&l.lock()){toast('Acertá todo en “¿Cuánto me conocés?” para abrirla 🎁');return}if(S.total<l.need){toast(`Te faltan ${l.need-S.total} ♥ para abrirla`);return}if(!S.read[id]){S.read[id]=1;save();addHearts(2)}openLetter(l.t,l.txt)})}
function openLetter(t,txt){const c=sheet(`<h3>${t}</h3><div class="letter">${txt.replace(/</g,'&lt;')}</div><div class="row">${waBtn(`Leí “${t}” en nuestra casita 💌 `)}<button class="ghost" id="bk">Volver al buzón</button></div>`);sfx.chime(9);c.querySelector('#bk').onclick=()=>{sfx.tap();letters()}}

/* ===== música de Olivia Rodrigo por momento (reproductor oficial de Spotify) ===== */
const SONG={honeybee:['407LgLkk1uM3wMO6jVRe0a','honeybee'],soam:['5Jh1i0no3vJ9u4deXkb4aV','so american'],ume:['6Hdc3IQeyCxG5d14uAcwQW','u + me = <3'],cure:['55pBIZO1cqoldeqpp5WR7H','the cure'],
 stupid:['4LfCY65LvojKjWEnU7fNN4','stupid song'],deja:['6HU7h9RYOaPRFeh0R3UeAr','deja vu'],happier:['2tGvwE8GcFKwNdAXMnlbfl','happier'],drop:['7Hc6qcJG4NtyZgbNvQyd8U','drop dead'],
 good4u:['4ZtFanR9U6ndgddUvNcjcG','good 4 u'],badidea:['3IX0yuEVvDbnqUwMBB3ouC','bad idea right?'],embar:['26QLJMK8G0M06sk7h7Fkse','love is embarrassing'],lacy:['6QT6j7rKt7Vk3IuV2AUO9W','lacy'],
 teen:['7fesNTgTEMEH0ye8MOgEDY','teenage dream'],purple:['4XYCWx98N3h7Y4FtDFmpd5','purple'],xmas:['4UjYZS6Jbt3lee27qmiNOu','take me home (4 christmas)']};
const PLAYLIST={casa:['honeybee','soam','cure','stupid','deja','happier','drop','purple'],baile:['honeybee','soam','ume'],nubes:['drop','cure'],estrellas:['teen','lacy'],
 dulces:['badidea','good4u'],cocina:['embar','deja'],quiz:['stupid','soam'],memoria:['deja','happier'],poema:['lacy','honeybee'],cama:['teen','lacy'],dieciseis:['honeybee','soam','ume']};
const SPOT='https://open.spotify.com/embed/artist/1McMsnEElThX1knmY4oliG?utm_source=generator&theme=0';
const spotFrame=h=>`<iframe class="spot" src="${SPOT}" height="${h}" frameborder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>`;
let MB={key:null,i:0,game:false,ctl:null,api:null,playing:false,ending:false,shown:false,uri:null};
window.onSpotifyIframeApiReady=api=>{MB.api=api;if(MB.key)mbMount()};
(()=>{const sc=document.createElement('script');sc.src='https://open.spotify.com/embed/iframe-api/v1';sc.async=true;document.head.appendChild(sc)})();
const mbList=()=>PLAYLIST[MB.key]||PLAYLIST.casa;
const mbSong=()=>SONG[mbList()[MB.i%mbList().length]];
function mbEl(){let d=$('#spotBar');if(!d){d=document.createElement('div');d.id='spotBar';d.innerHTML='<div id="spotEmbed"></div><div class="sb-row"><span id="sbT"></span><button id="sbN">Siguiente ▸</button><button id="sbX" aria-label="Ocultar">✕</button></div>';$('#ui').appendChild(d);
 d.querySelector('#sbN').onclick=()=>mbNext(true);d.querySelector('#sbX').onclick=closeBar}return d}
function mbLabel(){const L=mbList(),t=$('#sbT');if(t)t.textContent=`♪ ${mbSong()[1]} · ${MB.i%L.length+1}/${L.length}`}
function mbMount(){const d=mbEl();const uri='spotify:track:'+mbSong()[0];mbLabel();
 if(MB.ctl){if(MB.uri!==uri){MB.uri=uri;MB.ending=false;MB.ctl.loadUri(uri);if(MB.playing)setTimeout(()=>MB.ctl.play(),400)}return}
 if(!MB.api){if(!d.querySelector('iframe')){d.querySelector('#spotEmbed').innerHTML=`<iframe class="spot" src="https://open.spotify.com/embed/track/${mbSong()[0]}?utm_source=generator&theme=0" height="80" frameborder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe>`}return}
 d.querySelector('#spotEmbed').innerHTML='<div id="spotTarget"></div>';MB.uri=uri;
 MB.api.createController(d.querySelector('#spotTarget'),{uri,width:'100%',height:80},ctl=>{MB.ctl=ctl;
  ctl.addListener('playback_update',e=>{const{isPaused,position,duration}=e.data||{};if(isPaused===false)MB.playing=true;
   if(duration>0&&position>=duration-900&&!MB.ending){MB.ending=true;mbNext(false)}
   else if(isPaused&&MB.playing&&position===0&&!MB.ending&&duration>0){/* fin silencioso */}});
  ctl.addListener('playback_started',()=>{MB.playing=true;MB.ending=false})})}
function mbNext(manual){MB.i=(MB.i+1)%mbList().length;MB.ending=false;const uri='spotify:track:'+mbSong()[0];mbLabel();
 if(MB.ctl){MB.uri=uri;MB.ctl.loadUri(uri);if(MB.playing||!manual)setTimeout(()=>{MB.ctl.play();MB.playing=true},450)}else{const f=$('#spotBar iframe');if(f)f.src=`https://open.spotify.com/embed/track/${mbSong()[0]}?utm_source=generator&theme=0`}}
function setPlaylist(key){if(is16()&&key==='casa')key='dieciseis';if(!PLAYLIST[key]||MB.key===key)return;MB.key=key;MB.i=0;mbMount()}
function musicBar(key,game=false,top=false){setPlaylist(key);MB.game=game;const d=mbEl();d.hidden=false;d.classList.toggle('top',!!top);MB.shown=true;if(!MB.ctl&&!d.querySelector('iframe')&&!d.querySelector('#spotTarget'))mbMount();$('#bSound').classList.remove('off')}
function closeBar(){const d=$('#spotBar');if(d)d.hidden=true;MB.shown=false;$('#bSound').classList.add('off')}
function tocadiscos(){musicBar('casa');toast('Dale play ▶ y elegí con “Siguiente”',3000)}
function danceMenu(){go(dance)}

/* ===== WhatsApp ===== */
CFG.wa='51931666362';// número de Axel con código de país, sin + (vacío = elige el chat)
const waLink=t=>`https://wa.me/${CFG.wa}?text=${encodeURIComponent(t)}`;
const waBtn=(t,label='Contestarle a '+CFG.el)=>`<a class="wa" href="${waLink(t)}" target="_blank" rel="noopener">💬 ${label}</a>`;

/* ===== álbum ===== */
const ALBUM=[['v_juntos','De la manito, siempre'],['p_cocinar','Uno revuelve, la otra prueba'],['v_beso','Un besito en la mejilla'],['p_columpio','En el columpio del jardín'],['v_abrazo','El abrazo de cinco minutos'],['p_sofa','Noche de peli'],['v_enojo','Peleas que duran poquito'],['p_bailar','Bailando lento'],['v_saltar','¡Celebrando!'],['p_volar','Volando en sueños'],['v_dormir','Dormidos en cualquier lado'],['p_cama','Buenas noches']];
function album(){const c=sheet(`<h3>Nuestro álbum</h3><p>Deslizá para ver las fotos.</p><div class="album" id="alb">${ALBUM.map(([k,t])=>`<figure><img src="a/${k}.webp" alt="${t}"><figcaption>${t}</figcaption></figure>`).join('')}</div><div class="row"><button class="ghost" id="pv">‹</button><button class="big" id="cl">Cerrar</button><button class="ghost" id="nx">›</button></div>`);
 const al=c.querySelector('#alb');c.querySelector('#cl').onclick=closeSheet;c.querySelector('#pv').onclick=()=>al.scrollBy({left:-al.clientWidth,behavior:'smooth'});c.querySelector('#nx').onclick=()=>al.scrollBy({left:al.clientWidth,behavior:'smooth'})}

/* ===== memoria ===== */
function memory(){musicBar('memoria');const pool=ALBUM.map(a=>a[0]).sort(()=>Math.random()-.5).slice(0,8);const deck=[...pool,...pool].sort(()=>Math.random()-.5);let open=[],found=0,moves=0,lock=false;
 const c=sheet(`<h3>Memoria</h3><p id="mi">Encontrá las 8 parejas. Intentos: 0</p><div class="mem">${deck.map((k,i)=>`<button class="mc" data-i="${i}" aria-label="Carta"><img src="a/${k}.webp" alt=""></button>`).join('')}</div><div class="row"><button class="ghost" id="cl">Salir</button></div>`);
 c.querySelector('#cl').onclick=closeSheet;
 c.querySelectorAll('.mc').forEach(b=>b.onclick=()=>{if(lock||b.classList.contains('up'))return;b.classList.add('up');sfx.pop();open.push(b);if(open.length<2)return;moves++;const[a,z]=open;lock=true;
  if(deck[a.dataset.i]===deck[z.dataset.i]){a.classList.add('ok');z.classList.add('ok');found++;open=[];lock=false;sfx.chime(found+3);
   if(found===8){const rew=Math.max(5,24-moves);setTimeout(()=>result('memoria','¡Todas encontradas!',moves,`${moves} intentos`,rew,true),500)}}
  else setTimeout(()=>{a.classList.remove('up');z.classList.remove('up');open=[];lock=false},850);
  c.querySelector('#mi').textContent=`Encontrá las 8 parejas. Intentos: ${moves}`})}

/* ===== cada 16 ===== */
const is16=()=>new Date().getDate()===16;
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
function days16(){const d=new Date(),t=new Date(d.getFullYear(),d.getMonth()+(d.getDate()>16?1:0),16);return Math.round((t-new Date(d.getFullYear(),d.getMonth(),d.getDate()))/864e5)}
const C16=[
 `Feliz 16, mi niña.\n\nOtro mes más eligiéndonos. Puede parecer poco, pero para mí es un montón: cada mes con vos es un mes en el que fui más feliz.\n\nGracias por seguir acá.\n${CFG.el}`,
 `¡Feliz 16, Coco!\n\nHoy toca festejar, aunque sea a la distancia. Poné Honeybee, cerrá los ojos y hacé de cuenta que estoy al lado tuyo. Yo hago lo mismo.\n\nTe quiero.\n${CFG.el}`,
 `Un 16 más.\n\nMe acuerdo de cuando todo empezó en TikTok y no me imaginaba que ibas a ser tan importante. Hoy no me imagino mis días sin vos.\n\nFeliz mes, mi niña.\n${CFG.el}`,
 `Feliz 16 🎉\n\nPanda y Percha también festejan (bueno, en realidad duermen, pero con amor).\n\nCada mes que pasa falta menos para esa cita pendiente. Y te juro que la voy a cumplir.\n${CFG.el}`,
 `Hoy es 16 y quiero decirte algo simple:\n\nGracias. Por tu paciencia, por tus mensajes, por tus enojos que duran poquito y por quererme como me querés.\n\nFeliz mes.\n${CFG.el}`,
 `Feliz 16, Sofi.\n\nSi esto fuera un juego, vos serías el premio más difícil de conseguir y el que más vale la pena. Y yo ya lo tengo.\n\nTe quiero mucho.\n${CFG.el}`];
function carta16(){const d=new Date(),k=d.getFullYear()*12+d.getMonth();return{id:'m16-'+k,t:`Carta del 16 de ${MESES[d.getMonth()]}`,txt:C16[k%C16.length]}}
function check16(){if(!is16())return;const c=carta16();S.c16=S.c16||[];if(!S.c16.some(x=>x.id===c.id)){S.c16.unshift(c);save()}}
check16();
function draw16(top,bot){if(!is16())return;// guirnalda y corazones
 g.strokeStyle='#c25a66';g.lineWidth=3;g.beginPath();g.moveTo(0,top+20);g.quadraticCurveTo(W/2,top+90,W,top+20);g.stroke();
 for(let i=1;i<12;i++){const t=i/12,x=t*W,y=top+20+4*70*t*(1-t);g.fillStyle=['#e56f7c','#f2c14e','#f29aa0','#8fc6ee'][i%4];g.beginPath();g.moveTo(x-16,y);g.lineTo(x+16,y);g.lineTo(x,y+30);g.fill()}
 if(Math.random()<.15)fx.push({k:'heart',x:R(0,W),y:top-10,vx:R(-20,20),vy:R(40,90),life:3,max:3,s:R(6,12),c:pick(['#e56f7c','#f29aa0','#f7c1b6'])})}

/* ===== menús ===== */
const GAMES=[['nubes','Sueño entre nubes','p_volar','Vuela juntando corazones',()=>go(flappy)],['estrellas','Sueño de estrellas','i_estrella','Uní las constelaciones',()=>go(stars)],['dulces','Sueño de dulces','i_dona','Coman dulces, salten y agáchense',()=>go(runner)],
 ['cocina','Cocinar juntos','p_cocinar','Arma las recetas a tiempo',()=>go(cook)],['baile','Bailar','p_bailar','Tocá al ritmo de la música',danceMenu],['memoria','Memoria','v_abrazo','Encontrá las parejas',memory],['quiz','¿Cuánto me conocés?','i_regalo','Las cajitas de Axel',()=>go(quiz)]];
function gamesMenu(){const c=sheet(`<h3>Juegos</h3><p>Cada juego te da corazones ♥</p><div class="list">${GAMES.map(([id,n,ic,d])=>`<button class="li" data-g="${id}"><img src="a/${ic}.webp" alt=""><span>${n}<small>${d}${S.best[id]!=null?' · récord '+S.best[id]:''}</small></span></button>`).join('')}</div><div class="row"><button class="ghost" id="cl">Cerrar</button></div>`);
 c.querySelector('#cl').onclick=closeSheet;c.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{sfx.tap();closeSheet();GAMES.find(x=>x[0]===b.dataset.g)[4]()})}
function dreams(){const c=sheet(`<h3>¿Qué soñamos hoy?</h3><p>Elegí un sueño y entramos juntos.</p><div class="list">${GAMES.slice(0,3).map(([id,n,ic,d])=>`<button class="li" data-g="${id}"><img src="a/${ic}.webp" alt=""><span>${n}<small>${d}${S.best[id]!=null?' · récord '+S.best[id]:''}</small></span></button>`).join('')}</div><div class="row"><button class="ghost" id="cl">Seguir durmiendo</button></div>`);
 c.querySelector('#cl').onclick=closeSheet;c.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{sfx.tap();closeSheet();GAMES.find(x=>x[0]===b.dataset.g)[4]()})}
let deferredInstall=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e});
function menu(){const ios=/iphone|ipad|ipod/i.test(navigator.userAgent),standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
 const c=sheet(`<h3>Menú</h3>
 ${standalone?'<p>Ya la tenés instalada en tu celu ✨</p>':`<p><b>Instalala como app:</b> ${ios?'en Safari tocá el botón Compartir (el cuadrado con flecha) y luego “Agregar a inicio”.':deferredInstall?'tocá el botón de abajo.':'en Chrome abrí el menú ⋮ y tocá “Instalar app” o “Agregar a pantalla principal”.'}</p>${deferredInstall?'<div class="row"><button class="big" id="inst">Instalar en mi celular</button></div>':''}`}
 <p style="margin-top:14px"><b>Cielo de la casita</b></p><div class="row" style="margin-top:0">${[['auto','Hora real'],['dia','Día'],['tarde','Atardecer'],['noche','Noche']].map(([k,n])=>`<button class="li" style="padding:8px 12px;${S.sky===k?'background:#e7b766':''}" data-s="${k}">${n}</button>`).join('')}</div>
 <p style="margin-top:14px">Sincronía de pareja: <b>${sync()} %</b> 🤖<br>Llevás <b>${S.total} ♥</b> en total y ${S.days} ${S.days===1?'día':'días'} visitando la casita.</p>
 <div class="row" style="margin-top:4px"><button class="big" id="tdq">🎧 Nuestra música</button>${waBtn('Estoy en nuestra casita y me acordé de vos 💗','Mandarle un mensaje a '+CFG.el)}</div>
 <p style="font-size:13px;color:#9a7f87">Hecho con amor por ${CFG.el} para ${CFG.ella}.</p>
 <div class="row"><button class="big" id="cl">Listo</button></div>`);
 c.querySelector('#cl').onclick=closeSheet;c.querySelector('#tdq').onclick=()=>{sfx.tap();tocadiscos()};const ib=c.querySelector('#inst');if(ib)ib.onclick=async()=>{deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;closeSheet()};
 c.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{S.sky=b.dataset.s;save();sfx.tap();menu()})}

/* ===== resultado ===== */
function result(id,title,score,label,reward,lowerBetter=false){const prev=S.best[id];const rec=prev==null||(lowerBetter?score<prev:score>prev);if(rec){S.best[id]=score;save()}addHearts(reward);sfx.win();
 const c=sheet(`<h3 style="text-align:center">${title}</h3><div class="res-score">${label}</div><p style="text-align:center">${rec&&prev!=null?'¡Nuevo récord! 🎉<br>':''}Ganaste <b>${reward} ♥</b></p><div class="row"><button class="big" id="ag">Otra vez</button>${waBtn(`${title} — hice ${label} en ${(GAMES.find(x=>x[0]===id)||[0,'un juego'])[1]} 😎 ¿Me superás?`,'Contarle a '+CFG.el)}<button class="ghost" id="bk">Volver a la casa</button></div>`);
 $('#sheet').dataset.lock=1;c.querySelector('#ag').onclick=()=>{delete $('#sheet').dataset.lock;closeSheet();GAMES.find(x=>x[0]===id)[4]()};c.querySelector('#bk').onclick=()=>{delete $('#sheet').dataset.lock;closeSheet();if(scene!==house&&scene!==room)go(house)}}

/* ===== utilidades de juego ===== */
function coverBg(k,scroll,alpha=1){const i=IMG[k];if(!ok(i)){g.fillStyle='#2a1d2b';g.fillRect(0,0,W,H);return}const bh=H,bw=i.naturalWidth*bh/i.naturalHeight;const off=scroll%(bw*2);
 for(let n=Math.floor(-off/bw)-1;n*bw-off<W;n++){const x=n*bw-off;g.save();g.globalAlpha=alpha;if(((n%2)+2)%2){g.translate(x+bw,0);g.scale(-1,1);g.drawImage(i,0,0,bw,bh)}else g.drawImage(i,x,0,bw,bh);g.restore()}}
function gameHud(items){g.font='900 26px Nunito,sans-serif';g.textAlign='left';const ws=items.map(t=>g.measureText(t).width+30);let x=W-16-ws.reduce((a,b)=>a+b+10,-10);const y=216;items.forEach((t,i)=>{g.fillStyle='rgba(30,20,32,.72)';rrect(x,y-30,ws[i],44,22);g.fill();g.fillStyle='#fff';g.fillText(t,x+15,y);x+=ws[i]+10})}
function bigText(t,y,s=46,c='#fff'){g.font=`600 ${s}px Fraunces,Georgia,serif`;g.textAlign='center';g.lineWidth=8;g.strokeStyle='rgba(40,20,35,.5)';g.strokeText(t,W/2,y);g.fillStyle=c;g.fillText(t,W/2,y)}
function gameEnter(label='‹ Salir'){$('#hud').hidden=false;back(label,()=>go(house))}

/* ===== Sueño 1: entre nubes ===== */
const flappy={enter(){gameEnter();musicBar('nubes',true);Object.assign(this,{y:H*.45,vy:0,time:40,lives:3,inv:0,score:0,objs:[],spawn:.5,scroll:0,ready:true,over:false,el:0})},
 update(dt){if(this.ready||this.over)return;this.el+=dt;this.time-=dt;this.scroll+=dt*(140+this.el*3);this.vy+=1500*dt;this.y+=this.vy*dt;if(this.y<130){this.y=130;this.vy=0}if(this.y>H-90){this.y=H-90;this.vy=-200}
  this.inv-=dt;this.spawn-=dt;if(this.spawn<0){this.spawn=R(.45,.75);const r=Math.random(),st=.2+this.el*.006;const k=r<st?'i_tormenta':r<st+.1?'i_corazon_oro':r<st+.25?'i_estrella':'i_corazon';this.objs.push({k,x:W+60,y:R(170,H-140),ph:R(0,6),v:R(250,300)+this.el*4})}
  for(const o of this.objs){o.x-=o.v*dt;o.y+=Math.sin(T*2+o.ph)*20*dt;const d=Math.hypot(o.x-200,o.y-this.y);
   if(!o.dead&&d<(o.k==='i_tormenta'?68:72)){if(o.k==='i_tormenta'){if(this.inv<=0){this.lives--;this.inv=1.4;sfx.bad();this.shake=.35}}else{o.dead=1;const v={i_corazon:1,i_corazon_oro:5,i_estrella:3}[o.k];this.score+=v;floatText('+'+v,o.x,o.y,'#ffe0a0');burst(o.x,o.y,5,o.k==='i_estrella'?'spark':'heart');v>1?sfx.coin():sfx.heart()}}}
  this.objs=this.objs.filter(o=>o.x>-80&&!o.dead);
  if(this.time<=0||this.lives<=0){this.over=true;setTimeout(()=>result('nubes',this.lives<=0?'¡Nos atrapó la tormenta!':'¡Qué lindo sueño!',this.score,this.score+' ♥',this.score),600)}},
 draw(){g.save();if(this.shake>0){this.shake-=1/60;g.translate(R(-8,8),R(-8,8))}coverBg('d_nubes',this.scroll*.5);
  for(const o of this.objs)img(o.k,o.x,o.y,o.k==='i_tormenta'?120:o.k==='i_estrella'?64:58,null,{rot:o.k==='i_tormenta'?0:Math.sin(T*3+o.ph)*.2,sx:1+Math.sin(T*6+o.ph)*.05});
  const rot=clamp(this.vy/1400,-.35,.4);if(!(this.inv>0&&Math.floor(T*14)%2))img('p_volar',200,this.y,240,null,{rot});
  if(!calm&&Math.random()<.3)fx.push({k:'spark',x:150,y:this.y+R(-20,30),vx:-160,vy:R(-20,20),life:.5,max:.5,s:R(3,6),c:'#fff2c8'});
  g.restore();gameHud([`♥ ${this.score}`,`⏱ ${Math.max(0,Math.ceil(this.time))}`,'❤'.repeat(Math.max(0,this.lives))]);
  if(this.ready){bigText('Sueño entre nubes',H*.3);bigText('Tocá para volar juntos',H*.3+56,28);bigText('Juntá ♥ y ⭐, esquivá las tormentas',H*.3+96,24,'#ffe7c4')}},
 down(){audio();if(this.over)return;this.ready=false;this.vy=-560;sfx.whoosh()}};

/* ===== Sueño 2: estrellas ===== */
function heartPts(n){const p=[];for(let i=0;i<n;i++){const t=i/n*Math.PI*2+Math.PI;const x=16*Math.pow(Math.sin(t),3),y=13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t);p.push([.5+x/36,.45-y/36])}p.push(p[0]);return p}
function lemn(n){const p=[];for(let i=0;i<=n;i++){const t=i/n*Math.PI*2,d=1+Math.sin(t)**2;p.push([.5+.46*Math.cos(t)/d,.5+.46*Math.sin(t)*Math.cos(t)/d])}return p}
const SHAPES=[
 {n:'Estrella fugaz',m:'Pedí un deseo… yo ya pedí el mío: vos.',p:(()=>{const p=[];for(let i=0;i<=5;i++){const a=-Math.PI/2+i*4*Math.PI/5;p.push([.5+.45*Math.cos(a),.52+.45*Math.sin(a)])}return p})()},
 {n:'Corazón',m:'Mi corazón es tuyo.',p:heartPts(12)},
 {n:'Nuestra casita',m:'Algún día, una de verdad.',p:[[.15,.95],[.15,.45],[.5,.1],[.85,.45],[.85,.95],[.15,.95],[.4,.95,1],[.4,.68],[.6,.68],[.6,.95]]},
 {n:`${CFG.el[0]} + ${CFG.ella[0]}`,m:`${CFG.el} y ${CFG.ella}, escrito en el cielo.`,p:[[.02,.95],[.2,.1],[.38,.95],[.1,.62,1],[.3,.62],[.95,.22,1],[.8,.1],[.6,.2],[.62,.45],[.9,.58],[.93,.85],[.75,.97],[.55,.88]]},
 {n:'Infinito',m:'Para siempre, ¿dale?',p:lemn(14)}];
const stars={enter(){gameEnter();musicBar('estrellas',true);this.i=0;this.k=0;this.done=0;this.t0=now();this.msg=0;this.wrong=0;this.setup()},
 setup(){const s=SHAPES[this.i],bx=90,by=H*.2,bw=540,bh=Math.min(540,H*.5);this.pts=s.p.map(([x,y,j])=>({x:bx+x*bw,y:by+y*bh,j,on:false}));
  // puntos repetidos (cierre) se fusionan con el primero
  this.pts.forEach((p,i)=>{const f=this.pts.findIndex(q=>Math.hypot(q.x-p.x,q.y-p.y)<4);p.same=f<i?f:-1});this.k=0;this.msg=0},
 update(dt){if(this.msg>0){this.msg-=dt;if(this.msg<=0){this.i++;if(this.i>=SHAPES.length){const secs=Math.round(now()-this.t0);setTimeout(()=>result('estrellas','Constelaciones completas',secs,secs+' s',SHAPES.length*6,true),300);this.i=SHAPES.length-1;this.msg=-1;this.fin=1}else this.setup()}}this.wrong-=dt},
 draw(){coverBg('d_estrellas',T*6);g.fillStyle='rgba(10,10,40,.25)';g.fillRect(0,0,W,H);const s=SHAPES[this.i],P=this.pts;
  // líneas
  g.lineCap='round';for(let i=1;i<this.k;i++){if(P[i].j)continue;const a=P[i-1],b=P[i];g.strokeStyle='rgba(255,230,170,.35)';g.lineWidth=14;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();g.strokeStyle='#fff3cf';g.lineWidth=4;g.stroke()}
  // estrellas
  P.forEach((p,i)=>{if(p.same>=0)return;const lit=P.some((q,j)=>j<this.k&&(j===i||q.same===i));const r=lit?22:16+Math.sin(T*3+i)*3;const gl=g.createRadialGradient(p.x,p.y,0,p.x,p.y,r*3);gl.addColorStop(0,lit?'rgba(255,235,170,.9)':'rgba(255,255,255,.6)');gl.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gl;g.fillRect(p.x-r*3,p.y-r*3,r*6,r*6);g.fillStyle=lit?'#ffeaa8':'#fff';g.beginPath();for(let j=0;j<8;j++){const a2=j*Math.PI/4+T*.3,rr=j%2?r*.22:r*.6;g.lineTo(p.x+Math.cos(a2)*rr,p.y+Math.sin(a2)*rr)}g.fill()});
  if(this.k<P.length){const nx=P[this.k],tgt=nx.same>=0?P[nx.same]:nx;const rr=30+Math.sin(T*5)*6;g.strokeStyle=this.wrong>0?'#ff8a8a':'rgba(255,240,200,.9)';g.lineWidth=3;g.beginPath();g.arc(tgt.x,tgt.y,rr,0,7);g.stroke();g.fillStyle='#ffeaa8';g.font='900 20px Nunito';g.textAlign='center';g.fillText(this.k+1,tgt.x,tgt.y-rr-8)}
  gameHud([`✦ ${this.i+1}/${SHAPES.length}`,`⏱ ${Math.round(now()-this.t0)} s`]);
  bigText(s.n,H*.2-36,36,'#ffeaa8');if(this.msg>0||this.fin){g.globalAlpha=clamp(this.msg>0?Math.min(1,(2.6-this.msg)*3):1,0,1);bigText(s.m,H*.2+Math.min(540,H*.5)+80,30,'#fff');g.globalAlpha=1}
  else bigText('Uní las estrellas en orden',H*.2+Math.min(540,H*.5)+80,24,'#d9d6ff')},
 down(x,y){audio();if(this.msg>0||this.k>=this.pts.length)return;const nx=this.pts[this.k],t=nx.same>=0?this.pts[nx.same]:nx;
  if(Math.hypot(x-t.x,y-t.y)<60){this.k++;sfx.chime(this.k);fx.push({k:'spark',x:t.x,y:t.y,vx:0,vy:0,life:.5,max:.5,s:18});
   if(this.k>=this.pts.length){this.msg=2.6;sfx.win();for(const p of this.pts)fx.push({k:'spark',x:p.x,y:p.y,vx:R(-40,40),vy:R(-60,-10),life:1.2,max:1.2,s:10});addHearts(6)}}
  else if(this.pts.some(p=>Math.hypot(x-p.x,y-p.y)<50)){this.wrong=.4;sfx.bad()}}};

/* ===== Sueño 3: dulces (corredor) ===== */
const SWEETS=['fresa','chocolate','torta','dona','cupcake','helado','galleta','chupetin','macaron','gomitas','algodon'];
const GROUND=[['o_gato_naranja',150,'¡Gato gordo!'],['o_gato_bola',150,'¡Gato bola!'],['o_salchicha',180,'¡Salchicha!'],['o_pug',130,'¡Pug!']];
const AIR=[['o_paloma',150,'¡Paloma!'],['o_gato_globos',125,'¡Gato volador!'],['o_shiba',165,'¡Súper perro!'],['o_abeja',140,'¡Abeja!']];
const runner={enter(){gameEnter();musicBar('dulces',true,true);Object.assign(this,{scroll:0,speed:380,time:50,lives:3,inv:0,score:0,eaten:0,objs:[],spawn:1.4,ready:true,over:false,gy:H*.795,duckHold:false,duckT:0,btn:H-108,sw:null,
  p:[{who:'el',x:250,y:0,vy:0,jumps:0,duck:false},{who:'ella',x:135,y:0,vy:0,jumps:0,duck:false}],queue:[],cat:{x:30}})},
 jump(){this.p.forEach((p,i)=>this.queue.push({t:i?.12:0,p,a:'j'}));sfx.jump()},
 duck(on){this.p.forEach((p,i)=>this.queue.push({t:i?.12:0,p,a:on?'d':'u'}))},
 update(dt){if(this.ready||this.over)return;this.time-=dt;this.speed+=dt*8;this.scroll+=this.speed*dt;this.inv-=dt;
  if(this.duckT>0){this.duckT-=dt;if(this.duckT<=0&&!this.duckHold)this.duck(false)}
  this.queue=this.queue.filter(q=>{q.t-=dt;if(q.t>0)return true;const p=q.p;if(q.a==='j'){if(p.jumps<2){p.duck=false;p.vy=p.jumps?-900:-1080;p.jumps++}}else if(q.a==='d'){p.duck=true;if(p.y<0)p.vy=Math.max(p.vy,900)}else p.duck=false;return false});
  for(const p of this.p){p.vy+=2600*dt;p.y+=p.vy*dt;if(p.y>=0){p.y=0;p.vy=0;p.jumps=0}}
  this.spawn-=dt;if(this.spawn<0){const sp=this.speed/380;this.spawn=R(1.05,1.6)/Math.sqrt(sp);const r=Math.random();
   if(r<.34){const o=pick(GROUND);this.objs.push({k:o[0],x:W+90,y:this.gy,w:o[1],bad:'g',txt:o[2]})}
   else if(r<.6){const o=pick(AIR);this.objs.push({k:o[0],x:W+90,y:this.gy-245,w:o[1],bad:'a',txt:o[2],ph:R(0,6)})}
   else{const pat=RI(0,2);const base=this.gy-R(80,300);for(let j=0;j<4;j++){const k=Math.random()<.08?'i_corazon_oro':pick(SWEETS);this.objs.push({k:'i_'+k.replace('i_',''),x:W+80+j*72,y:pat===0?base:pat===1?base-Math.sin(j/3*Math.PI)*70:this.gy-70,w:60,gold:k==='i_corazon_oro'})}}}
  for(const o of this.objs){o.x-=this.speed*dt;if(o.bad==='a')o.y+=Math.sin(T*5+o.ph)*30*dt;
   for(const p of this.p){const px=p.x,ph=this.ph(p),top=this.gy+p.y-ph;
    if(o.bad==='g'){if(!o.hit&&Math.abs(o.x-px)<o.w*.38&&p.y>-o.w*.62&&this.inv<=0){this.hurt(o)}}
    else if(o.bad==='a'){if(!o.hit&&Math.abs(o.x-px)<o.w*.38&&top<o.y+o.w*.28&&this.gy+p.y>o.y-o.w*.3&&this.inv<=0){this.hurt(o)}}
    else if(!o.dead&&Math.abs(o.x-px)<62&&o.y>top-30&&o.y<this.gy+p.y+20){o.dead=1;const v=o.gold?5:1;this.score+=v;this.eaten++;floatText(o.gold?'+5':pick(['ñam','+1','rico']),o.x,o.y,'#fff',28);burst(o.x,o.y,3);v>1?sfx.coin():sfx.heart()}}}
  this.objs=this.objs.filter(o=>o.x>-160&&!o.dead);
  if(this.time<=0||this.lives<=0){this.over=true;setTimeout(()=>result('dulces',this.lives<=0?'¡Los atraparon los gorditos!':'¡Qué carrera tan dulce!',this.score,this.score+' ♥',this.score),600)}},
 ph(p){return p.duck&&p.y>=0?175*TALL[p.who]:240*TALL[p.who]},
 hurt(o){o.hit=1;this.lives--;this.inv=1.2;sfx.bad();this.shake=.3;floatText(o.txt,o.x,o.y-o.w*.6,'#ffd0d0',30)},
 sprite(p){const f=.68*220/348*TALL[p.who],r=220/348*TALL[p.who];if(p.y<-8)return[p.who+'_jump',f];if(p.duck)return[p.who+'_duck',f];return[p.who+(Math.floor(this.scroll/55+(p.who==='ella'?1:0))%2?'_walk1':'_walk2'),r]},
 draw(){g.save();if(this.shake>0){this.shake-=1/60;g.translate(R(-7,7),R(-7,7))}coverBg('d_dulces',this.scroll*.6);
  for(const o of this.objs){const fl=o.bad==='a'?Math.sin(T*8+o.ph)*.08:0;if(o.bad==='g')img(o.k,o.x,o.y+4,o.w,null,{ax:.5,ay:1,sy:1+Math.sin(T*6+o.x*.01)*.03,a:o.hit?.5:1});else if(o.bad==='a')img(o.k,o.x,o.y,o.w,null,{rot:fl,a:o.hit?.5:1});else img(o.k,o.x,o.y,o.w,null,{rot:Math.sin(T*4+o.x*.02)*.15})}
  // esmoquin corre detrás
  {const c=this.cat;const k=Math.floor(this.scroll/40)%2?'c_esmo_walk1':'c_esmo_walk2';if(ok(IMG[k]))img(k,62,this.gy+2,92,null,{ax:.5,ay:1})}
  for(const p of [...this.p].reverse()){const[k,s]=this.sprite(p),i=IMG[k];if(!ok(i))continue;const w=i.naturalWidth*s,h=i.naturalHeight*s;const sh=clamp(1+p.y/400,.4,1);
   g.fillStyle='rgba(60,30,40,.25)';g.beginPath();g.ellipse(p.x,this.gy+4,50*sh,9*sh,0,0,7);g.fill();
   if(!(this.inv>0&&Math.floor(T*14)%2))img(k,p.x,this.gy+p.y,w,h,{ax:.5,ay:1,rot:p.y<-8?-.06:p.duck?0:Math.sin(T*16)*.02})}
  g.restore();
  // botones
  const by=this.btn,bw=W/2-30;[[20,'▲  Saltar'],[W/2+10,'▼  Agacharse']].forEach(([bx,t],i)=>{const on=i===1&&this.duckHold;g.fillStyle=on?'rgba(217,112,122,.95)':'rgba(251,243,232,.92)';rrect(bx,by,bw,84,42);g.fill();g.fillStyle=on?'#fff':'#3a2530';g.font='900 30px Nunito';g.textAlign='center';g.fillText(t,bx+bw/2,by+53)});
  gameHud([`🍩 ${this.score}`,`⏱ ${Math.max(0,Math.ceil(this.time))}`,'❤'.repeat(Math.max(0,this.lives))]);
  if(this.ready){bigText('Sueño de dulces',H*.3);bigText('Cómanse todos los dulces 🍩',H*.3+56,28);bigText('Salten los gorditos del piso',H*.3+98,24,'#ffe7c4');bigText('y agáchense de los que vuelan',H*.3+132,24,'#ffe7c4')}},
 down(x,y){audio();if(this.over)return;this.sw={x,y};if(this.ready)this.ready=false;
  if(y>=this.btn-20){if(x>W/2){this.duckHold=true;this.duck(true)}else this.jump()}else this.tapPending=true},
 move(x,y){if(!this.sw)return;const dy=y-this.sw.y;if(this.tapPending&&dy>60){this.tapPending=false;this.duck(true);this.duckT=.7}else if(this.tapPending&&dy<-60){this.tapPending=false;this.jump()}},
 up(){if(this.tapPending){this.tapPending=false;this.jump()}if(this.duckHold){this.duckHold=false;this.duckT=.15}this.sw=null}};
addEventListener('keydown',e=>{if(scene!==runner)return;if(e.key==='ArrowUp'||e.key===' '){runner.down(100,H)}if(e.key==='ArrowDown'){runner.duckHold=true;runner.duck(true)}});
addEventListener('keyup',e=>{if(scene===runner&&e.key==='ArrowDown'){runner.duckHold=false;runner.duckT=.15}});

/* ===== ¿Cuánto me conocés? — Las cajitas de Axel ===== */
const QUIZ=[
 {q:'¿Dónde nos conocimos?',ok:'TikTok',no:{'WhatsApp':'Casi… pero ahí llegamos después 📱','Roblox':'Ahí fue donde jugamos, no donde nos conocimos 🎮','En la heladería de Cocardo':'Qué romántico sería… pero no 🍦'},yes:'Gracias, algoritmo, por mandarte a mi For You 💘'},
 {q:'¿Cuál fue nuestra primera cita?',ok:'Pendiente: cita en 2 años',no:{'En Roblox':'Tentador… pero no cuenta como cita oficial 😌','En tus sueños':'Bueno, ahí sí nos vemos todas las noches 💤','Tengo hambre':'Eso no es una cita, eso es un estado de ánimo 🍔'},yes:'La estoy esperando con muchas ganas ⏳💗'},
 {q:'¿Cuándo celebramos aniversario?',ok:'El 16 de todos los meses',no:{'No lo sé':'¿¿Cómo que no sabés?? 😤','Mañana':'Mañana es mañana, no te hagas la boluda 🙄','El 14 de febrero, obvio':'Ese es de todo el mundo. El nuestro viene más seguido 😏'},yes:'Cada 16 es nuestro día 🎉'},
 {q:'¿Cuál es nuestra canción?',ok:'Honeybee',no:{'Cosas Bonitas':'Bonita, sí… pero no es LA canción 🎶','Verte de cerca':'Me gusta, pero no es la nuestra 🎧','La del comercial de gaseosa':'Esa se te pega, pero no 😂'},yes:'🐝 Honeybee, siempre'},
 {q:'¿Qué apodo te digo de cariño?',ok:'Mi niña / Coco',no:{'Soficita':'Esa también, pero no es LA principal 😌','Boludita':'Solo cuando te lo ganas 😂','Señora Cisneros':'Todavía no… todavía 💍👀'},yes:'Mi niña, mi Coco 💗'},
 {q:'¿Cuál es mi comida favorita?',ok:'Arroz con mariscos',no:{'Ceviche':'Rico, pero no es el número uno 🐟','Tallarines':'Casi, casi 🍝','Lo que vos cocines':'Aww… pero no, es otra 😅'},yes:'Me conocés por el estómago 🦐🍚'},
 {q:'¿Qué me gusta hacer en mi tiempo libre?',ok:'Todas las anteriores',no:{'Entrenar':'Sí… pero hay más 💪','Luchar':'También… pero no solo eso 🥋','Estudiar':'También, pero no es lo único 📚','Hacer plata':'Eso también… pero falta 💸'},yes:'Hombre multitarea 😎'},
 {q:'¿Qué es lo que más me gusta de ti?',ok:'Tu personalidad',no:{'Tu forma de tratarme':'Me encanta, pero hay algo que me gusta más 💗','Lo madura que sos':'Eso también suma, pero no es lo principal ✨','Tus memes':'Son buenos… pero no 😂'},yes:'Tu forma de ser me tiene re enamorado 💘'},
 {q:'¿Quién se enoja más rápido?',ok:'Sofi y Panda',no:{'Axel':'¿¿Yo?? Si soy un pan de Dios 😇','Percha':'Percha es pura paz 🐾','Sofi':'Sí… pero no estás sola en esto 👀'},yes:'Las dos fieras de la casa 😤🐱'},
 {q:'¿Qué hago siempre que te extraño?',ok:'Doxearte',no:{'Escribirte':'Muy normal para ser yo 🤔','Llamarte':'Demasiado tierno, sospechoso 📞','Enviarte amenazas de muerte':'Bip… detecto exageración 🤖'},yes:'Sé dónde vivís y te quiero igual 😌🔎'}];
const QTITLES=[[10,'Novia certificada 💯'],[8,'Me conocés un montón 💗'],[6,'Vas bien, pero te falta estudiar 📚'],[3,'Sofía, tenemos que hablar 😤'],[0,'¿Nos conocemos? 🤨']];
function wrapText(t,x,y,maxW,lh){const words=String(t).split(' ');let line='',lines=[];for(const w of words){const test=line?line+' '+w:w;if(g.measureText(test).width>maxW&&line){lines.push(line);line=w}else line=test}lines.push(line);lines.forEach((l,i)=>g.fillText(l,x,y+i*lh));return lines.length}
const quiz={enter(){gameEnter();musicBar('quiz',true);Object.assign(this,{i:0,lives:3,score:0,fails:0,state:'ask',msg:null,boxes:[],t:0,over:false});this.setup()},
 setup(){const Q=QUIZ[this.i];const opts=[Q.ok,...Object.keys(Q.no)].sort(()=>Math.random()-.5);const n=opts.length,cols=2,rows=Math.ceil(n/cols);this.firstTry=true;
  this.boxes=opts.map((o,j)=>{const r=Math.floor(j/cols),c=j%cols,inRow=Math.min(cols,n-r*cols);const x=inRow===1?W/2:W/2+(c-.5)*300;return{o,x,y:H*.46+r*(H*.44/rows),gone:0,open:0,shake:0,ph:R(0,6),drop:0}});this.state='ask';this.msg=null},
 update(dt){this.t+=dt;for(const b of this.boxes){if(b.drop){b.drop+=dt;b.vx=b.vx||R(260,380)*(b.x>W/2?1:-1);b.x+=b.vx*dt;b.vy=(b.vy||-420)+1500*dt;b.y+=b.vy*dt;b.rot=(b.rot||0)+dt*6*Math.sign(b.vx)}if(b.open)b.open+=dt;b.shake-=dt}
  if(this.msg){this.msg.t-=dt;if(this.msg.t<=0){const m=this.msg;this.msg=null;if(m.next)m.next()}}},
 pick(b){if(this.state!=='ask'||b.drop||b.open)return;const Q=QUIZ[this.i];
  if(b.o===Q.ok){b.open=.001;this.state='open';if(this.firstTry){this.score++;addHearts(2,b.x,b.y-120)}sfx.win();burst(b.x,b.y-60,16);burst(b.x,b.y-60,6,'spark');
   this.msg={txt:Q.yes,good:true,t:2.6,next:()=>{this.i++;if(this.i>=QUIZ.length)this.end();else this.setup()}}}
  else{this.firstTry=false;this.fails++;this.lives--;b.drop=.001;sfx.bad();meow();this.catX=b.x;this.catT=1.1;this.msg={txt:Q.no[b.o],good:false,t:2.4,next:()=>{if(this.lives<=0)this.end()}};if(this.lives<=0)this.state='done'}},
 end(){if(this.over)return;this.over=true;this.state='done';const s=this.score,perfect=s===QUIZ.length&&this.lives>0;const title=(QTITLES.find(t=>s>=t[0])||QTITLES[QTITLES.length-1])[1];
  if(perfect&&!S.read.quizPerfect){S.read.quizPerfect=1;save()}
  setTimeout(()=>{result('quiz',title,s,`${s}/${QUIZ.length}`,s*2+(perfect?10:0));if(perfect)setTimeout(()=>toast('¡Se desbloqueó una carta especial en el buzón! 💌',3500),400)},300)},
 draw(dt){const{nf}=drawSky(0,H);drawHouseSrc(ROOMS.cocina.r[0],ROOMS.cocina.r[1],ROOMS.cocina.r[2],ROOMS.cocina.r[3],-90,40,W+180,(W+180)*ROOMS.cocina.r[3]/ROOMS.cocina.r[2],nf*.5);
  g.fillStyle='rgba(35,22,30,.45)';g.fillRect(0,0,W,H);
  // mesa
  const ty=H*.33;g.fillStyle='#8a5a3c';rrect(16,ty,W-32,H-ty+40,26);g.fill();g.fillStyle='#a06c49';rrect(16,ty,W-32,22,12);g.fill();g.fillStyle='rgba(0,0,0,.12)';for(let y=ty+60;y<H;y+=70)g.fillRect(30,y,W-60,3);
  // pregunta
  const Q=QUIZ[Math.min(this.i,QUIZ.length-1)];g.fillStyle='#fbf3e8';rrect(30,236,W-60,ty-250,24);g.fill();g.fillStyle='#c25a66';g.font='900 22px Nunito';g.textAlign='center';g.fillText(`Pregunta ${Math.min(this.i+1,QUIZ.length)} de ${QUIZ.length}`,W/2,274);
  g.fillStyle='#3a2530';g.font='600 34px Fraunces,Georgia,serif';wrapText(Q.q,W/2,322,W-110,40);
  // cajitas
  for(const b of this.boxes){const by=b.y+Math.sin(T*2+b.ph)*4,sh=b.shake>0?Math.sin(T*60)*6:0;
   g.save();g.translate(b.x+sh,by);if(b.rot)g.rotate(b.rot);
   if(b.open){const k=Math.min(1,b.open*3);img('i_corazon_oro',0,-70-k*40,120*k);img('i_regalo',0,0,185,null,{a:1-k*.6,sy:1-k*.15})}else img('i_regalo',0,0,185);
   g.restore();if(b.drop&&b.y>H+200)continue;
   if(!b.drop){g.font='800 22px Nunito';const tw=Math.min(270,Math.max(140,g.measureText(b.o).width+30));g.fillStyle=b.open?'#bfe0b5':'#fbf3e8';rrect(b.x-tw/2,by+86,tw,b.o.length>20?74:46,14);g.fill();g.fillStyle='#3a2530';g.textAlign='center';wrapText(b.o,b.x,by+116,tw-20,26)}}
  // Percha tirando cajitas
  if(this.catT>0){this.catT-=dt;const k=Math.min(1,(1.1-this.catT)*4);img('c_esmo_play',this.catX-60,H*.36+(1-k)*80,130,null,{ax:.5,ay:1,a:k})}
  // mensaje
  if(this.msg){const m=this.msg;g.font='800 26px Nunito';const w=Math.min(W-60,g.measureText(m.txt).width+60);const y=H*.86;g.fillStyle=m.good?'#fff3d6':'#ffe0e0';rrect(W/2-w/2,y-46,w,m.txt.length>30?100:70,22);g.fill();g.fillStyle=m.good?'#5a3a20':'#7a2a33';g.textAlign='center';wrapText(m.txt,W/2,y-2,w-40,30)}
  gameHud(['❤'.repeat(Math.max(0,this.lives))+'♡'.repeat(Math.max(0,3-this.lives)),`✓ ${this.score}`])},
 down(x,y){audio();for(const b of this.boxes){if(b.drop||b.open)continue;if(Math.abs(x-b.x)<95&&y>b.y-90&&y<b.y+130){this.pick(b);return}}}};
LETTERS.push({id:'quiz',t:'La carta de las cajitas',need:0,lock:()=>!S.read.quizPerfect,lockTxt:'se abre si acertás todo en “¿Cuánto me conocés?”',txt:`Diez de diez. Ya sabía que me conocías, pero igual me hizo feliz verlo.\n\nNos conocimos por TikTok, nuestra canción es Honeybee, cada 16 es nuestro día y todavía tenemos una cita pendiente que pienso cumplir.\n\nGracias por ser mi niña, mi Coco y la fiera de la casa junto con Panda. Te quiero mucho.\n\n${CFG.el}`});

/* ===== Cocina ===== */
const RECIPES=[['Torta de fresa',['harina','huevo','leche','chocolate','fresa'],'torta'],['Empanadas',['harina','cebolla','huevo','queso'],'empanada'],['Desayuno juntos',['pan','huevo','queso','tomate'],'pan'],['Papas con queso',['papa','queso','leche','cebolla'],'papa'],['Postre de fresas',['fresa','leche','chocolate'],'fresa']];
const ING=['huevo','tomate','papa','cebolla','queso','pan','fresa','chocolate','harina','leche'];
const cook={enter(){gameEnter();musicBar('cocina',true);Object.assign(this,{time:60,score:0,done:0,ri:0,ci:0,bub:[],fly:[],over:false,pop:0,order:RECIPES.slice().sort(()=>Math.random()-.5)});this.fill()},
 rec(){return this.order[this.ri%this.order.length]},
 fill(){const need=this.rec()[1][this.ci];const want=8;while(this.bub.length<want){const k=this.bub.some(b=>b.k===need)?pick(ING):need;this.bub.push({k,x:R(90,W-90),y:R(H*.5,H-110),vx:R(-60,60),vy:R(-60,60),r:62,sh:0,in:0})}
  if(!this.bub.some(b=>b.k===need)){this.bub[0].k=need}},
 update(dt){if(this.over)return;this.time-=dt;this.pop-=dt;
  for(const b of this.bub){b.in=Math.min(1,b.in+dt*3);b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.x<70||b.x>W-70)b.vx*=-1;if(b.y<H*.47||b.y>H-80)b.vy*=-1;b.x=clamp(b.x,70,W-70);b.y=clamp(b.y,H*.47,H-80);b.sh-=dt}
  this.fly=this.fly.filter(f=>{f.t+=dt*2.2;return f.t<1});
  if(this.time<=0){this.over=true;setTimeout(()=>result('cocina','¡Se acabó el tiempo!',this.done,`${this.done} ${this.done===1?'receta':'recetas'}`,this.score),400)}},
 draw(){const L=roomLayout('cocina');const{nf}=drawSky(0,H);drawHouseSrc(ROOMS.cocina.r[0],ROOMS.cocina.r[1]+40,ROOMS.cocina.r[2],ROOMS.cocina.r[3]-40,-60,0,W+120,H*.62,nf*.5);
  g.fillStyle='rgba(40,25,30,.35)';g.fillRect(0,0,W,H);const fl=g.createLinearGradient(0,H*.44,0,H);fl.addColorStop(0,'rgba(120,80,55,.96)');fl.addColorStop(1,'rgba(80,50,35,.98)');g.fillStyle=fl;g.fillRect(0,H*.44,W,H*.56);
  img('p_cocinar',200,H*.44,330,null,{ax:.5,ay:1,sy:1+Math.sin(T*3)*.01});if(Math.random()<.08)fx.push({k:'steam',x:R(150,190),y:H*.44-200,vx:R(-8,8),vy:-50,life:1.6,max:1.6,s:9});
  // receta
  const[rn,ings,res]=this.rec(),cx=372,cy=250,cw=330,chh=Math.max(290,H*.44-262);g.fillStyle='#fbf3e8';rrect(cx,cy,cw,chh,20);g.fill();g.fillStyle='#3a2530';g.font='600 28px Fraunces,Georgia,serif';g.textAlign='center';g.fillText(rn,cx+cw/2,cy+42);
  const per=Math.min(66,(chh-70)/ings.length);ings.forEach((k,i)=>{const y=cy+66+i*per+per/2;const done=i<this.ci,cur=i===this.ci;if(cur){g.fillStyle='#ffe2c2';rrect(cx+14,y-per/2+3,cw-28,per-6,12);g.fill()}img('i_'+k,cx+50,y,per*.8,null,{a:done?.45:1});g.fillStyle=done?'#9a8a8f':'#3a2530';g.font='800 22px Nunito';g.textAlign='left';g.fillText(k[0].toUpperCase()+k.slice(1),cx+92,y+8);if(done){g.fillStyle='#5aa55a';g.font='900 28px Nunito';g.fillText('✓',cx+cw-50,y+10)}});
  for(const b of this.bub){const s=b.in*(1+Math.sin(T*3+b.x)*.04);g.fillStyle=b.sh>0?'rgba(255,150,150,.9)':'rgba(255,248,236,.92)';g.beginPath();g.arc(b.x+(b.sh>0?R(-5,5):0),b.y,b.r*s,0,7);g.fill();g.strokeStyle='rgba(120,80,60,.25)';g.lineWidth=3;g.stroke();img('i_'+b.k,b.x,b.y,b.r*1.45*s)}
  for(const f of this.fly){const e=ease(f.t);img('i_'+f.k,lerp(f.x,170,e),lerp(f.y,H*.44-120,e)-Math.sin(e*Math.PI)*120,lerp(80,40,e))}
  if(this.pop>0){const s=1+Math.sin((1.4-this.pop)*8)*.1;img('i_'+this.lastRes,W/2,H*.62,220*s);bigText('¡Listo! +5 ♥',H*.62+150,34,'#ffe0a0')}
  gameHud([`🍳 ${this.done}`,`⏱ ${Math.max(0,Math.ceil(this.time))}`])},
 down(x,y){audio();if(this.over)return;for(let i=this.bub.length-1;i>=0;i--){const b=this.bub[i];if(Math.hypot(x-b.x,y-b.y)<b.r){const[,ings,res]=this.rec();
   if(b.k===ings[this.ci]){this.bub.splice(i,1);this.fly.push({k:b.k,x:b.x,y:b.y,t:0});this.ci++;this.score++;sfx.pop();
    if(this.ci>=ings.length){this.done++;this.score+=5;this.lastRes=res;this.pop=1.4;sfx.win();burst(W/2,H*.6,16);this.ri++;this.ci=0;this.time+=4;floatText('+4 s',W/2,H*.5,'#c8ffcf')}this.fill()}
   else{b.sh=.4;this.time-=3;sfx.bad();floatText('-3 s',b.x,b.y-60,'#ffb3b3')}return}}}};

/* ===== Baile ===== */
const SPOTS=[[150,.3],[570,.3],[110,.5],[610,.5],[150,.68],[570,.68],[360,.22]];
const dance={enter(){gameEnter();musicMode='dance';const bpm=96,b=60/bpm;this.b=b;this.spot=true;this.t0=now()+6;musicBar('baile',true);toast('Dale play a honeybee 🐝 y bailamos',4500);this.notes=[];let last=-1;
  for(let i=4;i<68;i++){if(i%8===7)continue;if(i>20&&i%4===2&&Math.random()<.5)this.addNote(i+.5,last);last=this.addNote(i,last);if(i>36&&i%2)i++}
  this.score=0;this.combo=0;this.maxc=0;this.hits=[];this.over=false;this.lastBeat=-1;this.end=this.notes[this.notes.length-1].t+1.5;this.perf=0},
 addNote(beat,last){let s;do{s=RI(0,SPOTS.length-1)}while(s===last);this.notes.push({t:this.t0+beat*this.b,s,st:0});return s},
 exit(){musicMode='calm'},
 update(){const t=now();if(AC&&!this.spot){const bt=Math.floor((t+.25-this.t0)/this.b);if(bt>this.lastBeat){this.lastBeat=bt;const at=this.t0+bt*this.b;if(at>this.t0-.01&&at<this.end-1){toneAt(at,140,.22,'sine',.35,master,45);if(bt%2)toneAt(at,6000,.03,'square',.015,master);
   if(bt%4===0){const c=CH[Math.floor(bt/4)%4];c[1].forEach(f=>toneAt(at,f,this.b*3.8,'triangle',.03,master));toneAt(at,c[0]*2,this.b*3.5,'sine',.13,master)}
   toneAt(at+this.b/2,6000,.02,'square',.01,master)}}}
  for(const n of this.notes)if(!n.st&&t>n.t+.22){n.st=-1;this.combo=0;this.hits.push({x:SPOTS[n.s][0],y:SPOTS[n.s][1]*H,txt:'Uy',c:'#ffb3b3',t:.6})}
  if(!this.over&&t>this.end){this.over=true;const hit=this.notes.filter(n=>n.st>0).length;result('baile','¡Qué bien bailan!',this.score,`${hit}/${this.notes.length}`,Math.round(this.score/4))}},
 draw(dt){const t=now(),beat=(t-this.t0)/this.b,pulse=Math.max(0,1-((beat%1)+1)%1*3);const{nf}=drawSky(0,H);drawHouseSrc(100,668,482,372,-200,-40,W+400,(W+400)*372/482,1);g.fillStyle=`rgba(25,12,35,${.72-pulse*.08})`;g.fillRect(0,0,W,H);
  ['#ff8fb1','#8fd3ff','#ffd28f','#b88fff'].forEach((c,i)=>{const x=W/2+Math.cos(T*.9+i*1.6)*260,y=H*.45+Math.sin(T*.7+i)*260;const gl=g.createRadialGradient(x,y,0,x,y,260);gl.addColorStop(0,c+'55');gl.addColorStop(1,c+'00');g.fillStyle=gl;g.fillRect(x-260,y-260,520,520)});
  img('p_bailar',W/2,H*.5+150,250,null,{ax:.5,ay:1,rot:Math.sin(beat*Math.PI)*.05,sy:1+pulse*.02});
  for(const n of this.notes){if(n.st)continue;const dtn=n.t-t;if(dtn>1.3)continue;const[x,yy]=SPOTS[n.s],y=yy*H,k=clamp(1-dtn/1.3,0,1);
   g.globalAlpha=Math.min(1,k*3);g.strokeStyle='#fff';g.lineWidth=4;g.beginPath();g.arc(x,y,48+(1-k)*120,0,7);g.stroke();g.fillStyle='rgba(255,255,255,.12)';g.beginPath();g.arc(x,y,48,0,7);g.fill();img('i_corazon',x,y,70*(.85+k*.15));g.globalAlpha=1}
  this.hits=this.hits.filter(h=>(h.t-=dt)>0);for(const h of this.hits){g.globalAlpha=Math.min(1,h.t*2);g.font='900 30px Nunito';g.textAlign='center';g.fillStyle=h.c;g.fillText(h.txt,h.x,h.y-60-(.6-h.t)*60);g.globalAlpha=1}
  gameHud([`♫ ${this.score}`,`x${this.combo}`]);if(this.spot&&t<this.t0){bigText('Dale play y prepárense',H*.3,40);bigText(Math.ceil(this.t0-t)+'',H*.3+70,60,'#ffe08a')}else if(t<this.t0+.2){bigText('Bailar',H*.18);bigText('Tocá cada corazón cuando el anillo lo toque',H*.18+48,24,'#ffe7c4')}},
 down(x,y){audio();const t=now();let best=null,bd=1e9;for(const n of this.notes){if(n.st)continue;const[sx,sy]=SPOTS[n.s];if(Math.hypot(x-sx,y-sy*H)<80){const d=Math.abs(t-n.t);if(d<bd){bd=d;best=n}}}
  if(!best||bd>.4)return;const[sx,sy]=SPOTS[best.s];
  if(bd<.1){best.st=2;this.combo++;this.score+=3+Math.floor(this.combo/5);this.hits.push({x:sx,y:sy*H,txt:'¡Perfecto!',c:'#ffe08a',t:.6});burst(sx,sy*H,6);tone(784*Math.pow(2,(best.s%5)/12*2),.2,'triangle',.12)}
  else if(bd<.22){best.st=1;this.combo++;this.score+=1;this.hits.push({x:sx,y:sy*H,txt:'Bien',c:'#c8ffcf',t:.6});tone(659,.15,'triangle',.1)}
  else{best.st=-1;this.combo=0;this.hits.push({x:sx,y:sy*H,txt:'Uy',c:'#ffb3b3',t:.6})}this.maxc=Math.max(this.maxc,this.combo)}};

/* ===== intro ===== */
const intro={enter(){$('#hud').hidden=true;house.layout();const d=document.createElement('div');d.className='intro';d.id='intro';
  d.innerHTML=`<h1>Nuestra casita</h1><p>Un regalo de ${CFG.el} para ${CFG.ella}${is16()?' · ¡Feliz 16! 💗':''}</p><button class="big" id="enter">Entrar</button><p style="font-size:13px;font-weight:700;opacity:.8">Tip: instalala en tu celu desde el menú ☰ así no se pierde nada</p>`;$('#ui').appendChild(d);
  $('#enter').onclick=()=>{audio();sfx.win();d.remove();go(house);musicBar('casa');setTimeout(()=>{if(MB.ctl){MB.ctl.play();}toast('Dale play ▶ abajo y la música no para más 🎶',3500)},1500)}},
 update(dt){updCouple(dt);updCats(dt,null)},draw(dt){house.draw(dt)},down(){}};

/* ---------- bucle ---------- */
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture&&cv.setPointerCapture(e.pointerId);const[x,y]=toLocal(e);if(scene&&scene.down)scene.down(x,y)});
cv.addEventListener('pointermove',e=>{const[x,y]=toLocal(e);if(scene&&scene.move)scene.move(x,y)});
addEventListener('pointerup',e=>{const[x,y]=toLocal(e);if(scene&&scene.up)scene.up(x,y)});addEventListener('pointercancel',()=>{if(scene&&scene.up)scene.up()});
$('#bSound').onclick=()=>{audio();sfx.tap();if($('#spotBar')&&!$('#spotBar').hidden)closeBar();else musicBar(scene===room&&room.m==='cama'?'cama':'casa')};$('#bMenu').onclick=()=>{sfx.tap();menu()};$('#hearts').onclick=()=>toast(`Tenés ${S.hearts} ♥. Se ganan jugando, regando la flor y con el regalo de cada día.`);
let last=performance.now();
function loop(t){const dt=Math.min(.05,(t-last)/1000);last=t;T+=dt;g.setTransform(DPR,0,0,DPR,0,0);g.clearRect(0,0,W,H);
 if(scene){scene.update&&scene.update(dt);scene.draw&&scene.draw(dt)}
 for(const p of fx)if(p.k==='cake'){const k=1-p.life/p.max;img('i_torta',p.x,p.y-k*40,200*(k<.15?k/.15:1),null,{a:Math.min(1,p.life*2)})}
 drawFx(dt);requestAnimationFrame(loop)}
resize();updHud();$('#bSound').classList.add('off');
loadAll().then(()=>{buildNight();$('#loading').remove();go(intro);requestAnimationFrame(loop)});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
document.addEventListener('visibilitychange',()=>{if(AC)document.hidden?AC.suspend():AC.resume()});
