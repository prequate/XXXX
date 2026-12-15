/* English Default engine. One smoothed rAF loop drives every pinned scene, scrubbed entrance and progress mark.
   Lifted from The English Default (BHU 2026). Content lives in story.js; this file should not need topic edits. */
(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s);},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s));};
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function ease(t){t=clamp(t,0,1);return 1-Math.pow(1-t,3);}
function eio(t){t=clamp(t,0,1);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;}
function lerp(a,b,t){return a+(b-a)*t;}
function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e;}
function fmt(n,d){return Number(n).toLocaleString('en-US',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});}
function countTo(node,to,dec,ms){if(reduce){node.textContent=fmt(to,dec);return;}var t0=performance.now();(function f(t){var p=clamp((t-t0)/(ms||1300),0,1);node.textContent=fmt(to*ease(p),dec);if(p<1)requestAnimationFrame(f);})(t0);}
function svg(w,h,inner,label){return '<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+(label||'')+'">'+inner+'</svg>';}
/* story.js scene functions get these helpers */
window.ED={$:$,$$:$$,clamp:clamp,ease:ease,eio:eio,lerp:lerp,el:el,fmt:fmt,countTo:countTo,svg:svg,reduce:reduce,Y:'#FFCE38',Y2:'#F5BA20',INK:'#171602',PAPER:'#F4F3EE'};
var STORY=window.STORY||{},SC=STORY.scenes||{};

/* ---------- sound: synthesised, no audio files ---------- */
var AC=null,master=null,sndOn=true;
function actx(){if(AC)return AC;var C=window.AudioContext||window.webkitAudioContext;if(!C)return null;AC=new C();master=AC.createGain();master.gain.value=.3;master.connect(AC.destination);return AC;}
function tone(f,f2,d,g,type,t0){var c=actx();if(!c)return;var o=c.createOscillator(),v=c.createGain(),now=c.currentTime+(t0||0);o.type=type||'sine';o.frequency.setValueAtTime(f,now);if(f2)o.frequency.exponentialRampToValueAtTime(f2,now+d);v.gain.setValueAtTime(.0001,now);v.gain.linearRampToValueAtTime(g,now+.006);v.gain.exponentialRampToValueAtTime(.0001,now+d);o.connect(v);v.connect(master);o.start(now);o.stop(now+d+.05);}
var SFX={tick:function(){tone(1100,900,.04,.08,'triangle');},step:function(){tone(320,600,.14,.14);},chime:function(){tone(660,null,.5,.16);tone(990,null,.6,.1,'sine',.09);}};
function sfx(n){if(!sndOn)return;try{SFX[n]();}catch(e){}}
/* sound is always on; browsers only let audio start after the first tap or key press */
(function(){function wake(){var c=actx();if(c&&c.state==='suspended')c.resume();removeEventListener('pointerdown',wake,true);removeEventListener('keydown',wake,true);}addEventListener('pointerdown',wake,true);addEventListener('keydown',wake,true);})();

/* ---------- the film: Watch film in the top bar opens it full screen, with sound ---------- */
(function(){var f=$('#fov'),v=$('#fovv'),b=$('#watch'),inpage=$('#filmv');if(!f||!v||!b)return;
 function open(){if(inpage&&!inpage.paused)inpage.pause();f.hidden=false;document.documentElement.classList.add('fov-open');v.muted=false;v.currentTime=0;var p=v.play();if(p&&p.catch)p.catch(function(){});$('#fovx').focus();}
 function close(){v.pause();f.hidden=true;document.documentElement.classList.remove('fov-open');b.focus();}
 b.onclick=open;$('#fovx').onclick=close;f.addEventListener('click',function(e){if(e.target===f)close();});
 addEventListener('keydown',function(e){if(!f.hidden&&e.key==='Escape')close();else if(f.hidden&&(e.key==='f'||e.key==='F')&&!/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||''))open();});
 v.addEventListener('ended',close);})();

/* ---------- in-page film: plays when scrolled into view, chapters jump to each part ---------- */
(function(){var v=$('#filmv');if(!v)return;var chs=$$('.chap'),snd=$('#fsnd'),T=chs.map(function(c){return +c.dataset.t;}),user=false,auto=false,ended=false;
 function start(withSound){v.muted=!withSound;var p=v.play();if(p&&p.catch)return p.catch(function(){});return Promise.resolve();}
 function autoplay(){if(user||ended||!v.paused)return;auto=true;v.muted=false;var p=v.play();
  if(p&&p.catch)p.catch(function(){v.muted=true;v.play().then(function(){if(snd)snd.hidden=false;}).catch(function(){});});}
 if(snd)snd.onclick=function(){v.muted=false;snd.hidden=true;if(v.paused)start(true);};
 v.addEventListener('volumechange',function(){if(!v.muted&&snd)snd.hidden=true;});
 v.addEventListener('pause',function(){if(!auto&&!v.ended)user=true;auto=false;});
 v.addEventListener('play',function(){user=false;ended=false;});
 v.addEventListener('ended',function(){ended=true;});
 if('IntersectionObserver' in window){new IntersectionObserver(function(es){es.forEach(function(e){
   if(e.intersectionRatio>=.55)autoplay();else if(e.intersectionRatio<.2&&!v.paused){auto=true;v.pause();}});},{threshold:[0,.2,.55,.8]}).observe(v);
  new IntersectionObserver(function(es){if(es[0].isIntersecting)v.preload='auto';},{rootMargin:'800px 0px'}).observe(v);}
 chs.forEach(function(c,i){c.onclick=function(){v.currentTime=T[i]+.01;ended=false;user=false;start(true);if(snd)snd.hidden=true;};});
 function mark(){var t=v.currentTime,k=0;for(var i=0;i<T.length;i++)if(t>=T[i])k=i;var end=k+1<T.length?T[k+1]:(v.duration||62.6);
  chs.forEach(function(c,i){c.classList.toggle('on',i===k&&(t>0||!v.paused));c.style.setProperty('--cp',i<k?1:i===k?clamp((t-T[k])/(end-T[k]),0,1).toFixed(3):0);});}
 v.addEventListener('timeupdate',mark);v.addEventListener('seeked',mark);})();

/* ---------- author trio: Tanmay rises first, then Himani and Bhavika, scrubbed to the scroll ---------- */
(function(){var t=$('.trio');if(!t)return;var ps=$$('.pf',t),lag=[.22,0,.36];if(reduce){ps.forEach(function(p){p.style.setProperty('--p',1);});return;}
 var raf=0;function upd(){raf=0;var r=t.getBoundingClientRect(),vh=innerHeight,b=clamp((vh-r.top)/(vh*.6),0,2);
  ps.forEach(function(p,i){p.style.setProperty('--p',ease(clamp((b-lag[i])/.7,0,1)).toFixed(3));});}
 function req(){if(!raf)raf=requestAnimationFrame(upd);}
 addEventListener('scroll',req,{passive:true});addEventListener('resize',req);upd();})();

/* ---------- QR: always points at the page itself ---------- */
var base=location.origin+location.pathname;
function qrSvg(url,cell){try{var q=qrcode(0,'M');q.addData(url);q.make();return q.createSvgTag({cellSize:cell||8,margin:2,scalable:true});}catch(e){return '';}}
function paintQR(){var s=qrSvg(base),t=base.replace(/^https?:\/\//,'');
 if($('#qrmini'))$('#qrmini').innerHTML=s+(STORY.qrLabel||'Scan to follow along');
 ['#qrbig','#ovq'].forEach(function(id){if($(id))$(id).innerHTML=s;});['#qru','#ovu'].forEach(function(id){if($(id))$(id).textContent=t;});
 $$('.pqr').forEach(function(b){b.innerHTML=qrSvg(base,6)+'<span>Scan to vote from your phone</span>';});
 $$('.lq').forEach(function(q){q.innerHTML=qrSvg(q.dataset.u);});}
function ov(on){if($('#ov'))$('#ov').classList.toggle('on',on);}
if($('#qrb'))$('#qrb').onclick=function(){ov(true);};
if($('#ovx'))$('#ovx').onclick=function(){ov(false);};
if($('#ov'))$('#ov').onclick=function(e){if(e.target.id==='ov')ov(false);};

/* ---------- hero marquee: optional chips that flip to a word ---------- */
(function(){var m=STORY.marquee;if(!m||!$('#mq1'))return;var h=m.items.concat(m.items).map(function(s){return '<span data-n="'+s+'">'+s+'</span>';}).join('');$('#mq1').innerHTML=h;if(reduce||!m.flipTo)return;
 var sp=$$('.marq span');setInterval(function(){var s=sp[Math.floor(Math.random()*sp.length)];if(s.classList.contains('en')){s.classList.remove('en');s.textContent=s.dataset.n;}else{s.classList.add('en');s.textContent=m.flipTo;}},500);})();

/* ---------- ask the room: guess first, then reveal ---------- */
var ASK=STORY.ask||{},tally={n:0,ok:0};
$$('.ask').forEach(function(box){var d=ASK[box.dataset.q];if(!d)return;
 box.innerHTML='<div class="eyebrow" style="margin:0">Ask the room</div><div class="qq">'+d.q+'</div><div class="opts">'+d.o.map(function(o,j){return '<button data-j="'+j+'">'+o+'</button>';}).join('')+'</div><button class="go">Show the answer</button><div class="rev"><div><span class="A">'+d.A+'</span><p class="why">'+d.a+'</p>'+(d.h?'<p class="how">How we know: '+d.h+'</p>':'')+'</div></div>';
 var pick=-1;
 box.reveal=function(){if(box.classList.contains('done'))return;box.classList.add('done');$$('.opts button',box)[d.ok].classList.add('ok');sfx('chime');
  if(pick>-1){tally.n++;if(pick===d.ok)tally.ok++;if($('#score'))$('#score').textContent='You called '+tally.ok+' of '+tally.n+' before the reveal.';}};
 box.addEventListener('click',function(e){var b=e.target.closest('button');if(!b||box.classList.contains('done'))return;
  if(b.classList.contains('go'))return box.reveal();
  $$('.opts button',box).forEach(function(x){x.classList.remove('pick');});b.classList.add('pick');pick=+b.dataset.j;sfx('tick');
  if(matchMedia('(max-width:900px)').matches)setTimeout(box.reveal,450);});});
function revealNext(){var vh=innerHeight,c=$$('.ask:not(.done)').filter(function(a){var r=a.getBoundingClientRect();return r.bottom>0&&r.top<vh;});if(c[0])c[0].reveal();}

/* ---------- scene setup: story.js may build art before the loop starts ---------- */
if(STORY.setup)STORY.setup(window.ED);

/* ---------- the loop, smoothed ---------- */
var scenes=$$('.scene').map(function(s){var n=+getComputedStyle(s).getPropertyValue('--n')||3,caps=$$('.caps>div',s),tk=$('.ticks',s);if(tk)for(var i=0;i<n;i++)tk.appendChild(el('i'));return {el:s,n:n,caps:caps,ticks:tk?$$('i',tk):[],step:-1,sp:0};});
var scrub=$$('.rise,.tip,.wipe');
function frame(){var vh=innerHeight;
 scenes.forEach(function(s){var r=s.el.getBoundingClientRect();if(r.bottom<-vh*.4||r.top>vh*1.4)return;var p=clamp(-r.top/Math.max(1,r.height-vh),0,1);
  s.sp=reduce?p:s.sp+(p-s.sp)*.16;if(Math.abs(p-s.sp)<.0005)s.sp=p;var q=s.sp,st=Math.min(s.n-1,Math.floor(q*s.n)),loc=clamp(q*s.n-st,0,1);
  if(st!==s.step){if(s.step>-1)sfx('step');s.caps.forEach(function(c,j){c.classList.toggle('on',j===st);c.classList.toggle('was',j<st);});s.ticks.forEach(function(t,j){t.classList.toggle('on',j<=st);});s.step=st;}
  var f=s.el.id==='hero'?hero:SC[s.el.id];if(f)f(q,st,loc);});
 if(!reduce)scrub.forEach(function(e){var r=e.getBoundingClientRect();if(r.top>vh*1.2||r.bottom<-200)return;var v=clamp((vh*1.02-r.top)/(vh*.45),0,1);e.style.setProperty('--e',ease(v).toFixed(3));});
 if($('#prog'))$('#prog').style.width=(scrollY/Math.max(1,document.documentElement.scrollHeight-vh)*100)+'%';
 requestAnimationFrame(frame);}
/* hero: the framed photo opens to full bleed, then the caption takes over */
var hImg=$('#heroImg'),hCap=$('#heroCap'),hWrap=$('.hwrap');
function hero(p){if(!hImg)return;var t=eio(clamp(p/.55,0,1)),u=clamp((p-.45)/.3,0,1);hImg.style.setProperty('--ci',lerp(12,0,t)+'px');hImg.style.setProperty('--cr2',lerp(32,0,t)+'px');hImg.style.setProperty('--h',p);
 if(hWrap){hWrap.style.opacity=1-u;hWrap.style.transform='translateY('+(-u*60)+'px)';}if(hCap)hCap.classList.toggle('on',p>.68);}
requestAnimationFrame(frame);

/* ---------- presenter: stops, keys, pace clock ---------- */
(function(){var endEl=function(){return $('#appendix')||$('footer');};
 function stops(){var a=[];$$('[data-stop],.scene,.askwrap').forEach(function(s){var top=s.getBoundingClientRect().top+scrollY;if(s.classList.contains('scene')){var n=+getComputedStyle(s).getPropertyValue('--n')||3,h=s.offsetHeight-innerHeight;if(s.id==='hero'){a.push(0);a.push(top+h*.95);return;}for(var k=0;k<n;k++)a.push(top+h*((k+.6)/n));}else a.push(top+(s.classList.contains('askwrap')?Math.max(0,(s.offsetHeight-innerHeight)/2):0));});return a.sort(function(x,y){return x-y;});}
 function go(d){var a=stops(),y=scrollY,t=null,i;if(d>0){for(i=0;i<a.length;i++)if(a[i]>y+12){t=a[i];break;}}else{for(i=a.length-1;i>=0;i--)if(a[i]<y-12){t=a[i];break;}}if(t!=null)scrollTo({top:t,behavior:reduce?'auto':'smooth'});}
 var clock=$('#clock'),run=false,el0=0,t0=0,MIN=STORY.minutes||12,TOT=MIN*60;function mmss(s){s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+('0'+s%60).slice(-2);}
 if(clock){clock.textContent=MIN+':00';clock.title=MIN+' minute pace clock (T)';}
 function paint(){if(!clock)return;var e=el0+(run?(Date.now()-t0)/1000:0);if(!e&&!run)return;var done=scrollY/Math.max(1,endEl().getBoundingClientRect().top+scrollY-innerHeight),due=clamp(done,0,1)*TOT;clock.textContent=mmss(e)+' of '+MIN+':00';clock.classList.toggle('late',e>due+40);}
 if(clock){clock.onclick=function(){if(run){el0+=(Date.now()-t0)/1000;run=false;}else{t0=Date.now();run=true;}paint();};clock.ondblclick=function(){run=false;el0=0;clock.textContent=MIN+':00';clock.classList.remove('late');};setInterval(paint,500);}
 addEventListener('keydown',function(e){if(/INPUT|TEXTAREA/.test(e.target.tagName)||e.metaKey||e.ctrlKey||e.altKey)return;if($('#film')&&$('#film').classList.contains('on'))return;var k=e.key;
  if(k==='Escape')return ov(false);if(k==='ArrowRight'||k==='PageDown'){e.preventDefault();go(1);}else if(k==='ArrowLeft'||k==='PageUp'){e.preventDefault();go(-1);}
  else if(k==='r'||k==='R')revealNext();else if(k==='q'||k==='Q')ov(!($('#ov')&&$('#ov').classList.contains('on')));else if((k==='t'||k==='T')&&clock)clock.onclick();});})();

/* ---------- journey rail: one dot per chapter (data-j on sections) ---------- */
(function(){var N=STORY.rail||[],jr=$('#jr'),secs=$$('[data-j]');if(!jr||!N.length)return;
 N.forEach(function(n,i){var a=el('a','','<span>'+n+'</span><i></i>');a.href='#';a.onclick=function(e){e.preventDefault();var t=secs.filter(function(s){return +s.dataset.j===i;})[0];if(t)scrollTo({top:t.getBoundingClientRect().top+scrollY+2,behavior:'smooth'});};jr.appendChild(a);});
 var as=$$('a',jr),last=-2;function upd(){var y=innerHeight*.5,cur=-1;secs.forEach(function(s){if(s.getBoundingClientRect().top<y)cur=+s.dataset.j;});var ap=$('#appendix'),app=ap?ap.getBoundingClientRect().top<y:false;jr.classList.toggle('on',cur>=0&&!app&&scrollY>innerHeight*.8);if(cur!==last){last=cur;as.forEach(function(a,i){a.classList.toggle('cur',i===cur);a.classList.toggle('done',i<cur);});jr.style.setProperty('--jp',Math.max(0,cur)/Math.max(1,N.length-1));}}
 addEventListener('scroll',upd,{passive:true});upd();})();

/* ---------- the film: a one-minute autoplay cut of the story ---------- */
(function(){var F=STORY.film,film=$('#film');if(!F||!F.length||!film)return;
 var DUR=STORY.filmBeat||6200,stage=$('#fstage'),bg=$('#fbg'),bar=$('#fbar i'),i=-1,acc=0,t0=0,playing=false,drone=null,muted=false,NOTES=[220,247,277,330,370,440,494,554,660,740,880];
 F.map(function(f){return f[0];}).filter(function(n,k,a){return n&&a.indexOf(n)===k;}).forEach(function(n){var im=el('img');im.src=n;im.alt='';im.dataset.n=n;bg.appendChild(im);});
 function fx(st){$$('[data-c]',st).forEach(function(n){var to=+n.dataset.c,d=+(n.dataset.d||0),down=n.dataset.down,s0=performance.now();(function f(t){var p=Math.min(1,(t-s0)/1800),e=1-Math.pow(1-p,3),v=down?to*(1-e):to*e;n.textContent=fmt(v,d);if(p<1)requestAnimationFrame(f);})(s0);});}
 function startDrone(){var c=actx();if(!c||drone)return;if(c.state==='suspended')c.resume();var g=c.createGain(),f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=520;g.gain.value=0;g.gain.linearRampToValueAtTime(.16,c.currentTime+2.5);var os=[110,164.8,220.6].map(function(fr){var o=c.createOscillator();o.type='sawtooth';o.frequency.value=fr;o.connect(f);o.start();return o;});f.connect(g);g.connect(master);drone={g:g,os:os};}
 function stopDrone(){if(!drone)return;var d=drone;drone=null;try{d.g.gain.linearRampToValueAtTime(0,AC.currentTime+.4);setTimeout(function(){d.os.forEach(function(o){o.stop();});},500);}catch(e){}}
 function cue(k){if(muted)return;var n=NOTES[k%NOTES.length];tone(n,null,1.2,.12);tone(n*1.5,null,1.4,.07,'sine',.12);if(F[k][2]){for(var j=0;j<6;j++)tone(1200,1000,.03,.05,'triangle',.6+j*.09);tone(90,45,.5,.2,'sine',.45);}}
 function show(k){i=k;stage.innerHTML='<div class="fs">'+F[k][1]+'</div>';film.classList.remove('flash');void film.offsetWidth;if(F[k][2])film.classList.add('flash');fx(stage);$$('img',bg).forEach(function(im){var on=im.dataset.n===F[k][0];if(on){im.classList.remove('on');void im.offsetWidth;}im.classList.toggle('on',on);});cue(k);}
 function loop(){if(!playing)return;var e=acc+(Date.now()-t0),k=Math.floor(e/DUR);bar.style.width=clamp(e/(DUR*F.length)*100,0,100)+'%';if(k>=F.length){playing=false;$('#fplay').textContent='Replay';stopDrone();return;}if(k!==i)show(k);requestAnimationFrame(loop);}
 function play(from){if(from!=null){acc=from*DUR;i=-1;}t0=Date.now();playing=true;$('#fplay').textContent='Pause';startDrone();if(master)master.gain.value=muted?0:.3;loop();}
 function pause(){acc+=Date.now()-t0;playing=false;$('#fplay').textContent='Play';stopDrone();}
 function open(){film.classList.add('on');play(0);}function close(){playing=false;stopDrone();film.classList.remove('on');if(master)master.gain.value=.3;}
 $$('#watch,#watch2').forEach(function(b){b.onclick=open;});$('#fclose').onclick=close;
 $('#fplay').onclick=function(){if(playing)pause();else if(acc>=DUR*F.length-50)play(0);else play();};
 $('#fmute').onclick=function(){muted=!muted;this.textContent=muted?'Unmute':'Mute';if(master)master.gain.value=muted?0:.3;};
 $('#fbar').onclick=function(e){var r=this.getBoundingClientRect();play(Math.floor((e.clientX-r.left)/r.width*F.length));};
 addEventListener('keydown',function(e){if(!film.classList.contains('on'))return;if(e.key==='Escape')close();else if(e.key===' '){e.preventDefault();$('#fplay').onclick();}else if(e.key==='m'||e.key==='M')$('#fmute').onclick();});})();

/* ---------- live room poll over ntfy.sh: anonymous, no accounts, no backend ---------- */
(function(){var POLLS=STORY.polls,TOPIC=STORY.pollTopic;if(!POLLS||!TOPIC||!$('.poll'))return;
 if(/CHANGE-ME/.test(TOPIC))console.error('STORY.pollTopic is still the placeholder: set it to a unique random string (new-site.sh does this)');
 var BASE='https://ntfy.sh/'+TOPIC,KEY='ed-'+TOPIC,me=(function(){try{var k=localStorage.getItem(KEY+'-me');if(!k){k=Math.random().toString(36).slice(2,10);localStorage.setItem(KEY+'-me',k);}return k;}catch(e){return Math.random().toString(36).slice(2,10);}})();
 var host=/[?&]host\b/.test(location.search),since=0,votes={},seen={},es=null,isPhone=matchMedia('(max-width:900px)').matches;
 function tally2(p){var t={},n=0;Object.keys(votes).forEach(function(u){var v=votes[u][p];if(v!=null){t[v]=(t[v]||0)+1;n++;}});return {t:t,n:n};}
 function handle(m){if(!m||m.event!=='message'||seen[m.id])return;seen[m.id]=1;var d;try{d=JSON.parse(m.message);}catch(e){return;}
  if(d.reset){if(m.time>since){since=m.time;votes={};}return;}if(m.time<since||!d.p||!d.u)return;(votes[d.u]=votes[d.u]||{})[d.p]=d.v;}
 function load(){return fetch(BASE+'/json?poll=1&since=12h').then(function(r){return r.text();}).then(function(tx){var ms=tx.split('\n').filter(Boolean).map(function(l){try{return JSON.parse(l);}catch(e){return null;}}).filter(Boolean);
  ms.forEach(function(m){if(m.event==='message'){try{var d=JSON.parse(m.message);if(d.reset&&m.time>since)since=m.time;}catch(e){}}});ms.forEach(handle);render();}).catch(function(){});}
 function live(){if(es||!window.EventSource)return;es=new EventSource(BASE+'/sse');es.onmessage=function(e){try{handle(JSON.parse(e.data));render();}catch(x){}};}
 function send(p,v){try{localStorage.setItem(KEY+'-'+p,v);}catch(e){}(votes[me]=votes[me]||{})[p]=v;render();
  var body=JSON.stringify({p:p,v:v,u:me}),tries=0;(function go(){fetch(BASE,{method:'POST',body:body}).then(function(r){if(!r.ok&&tries++<4)setTimeout(go,1500*tries);}).catch(function(){if(tries++<4)setTimeout(go,1500*tries);});})();
  if(isPhone)setTimeout(load,2500);}
 function mine(p){try{return localStorage.getItem(KEY+'-'+p);}catch(e){return null;}}
 function render(){$$('.poll').forEach(function(box){var p=box.dataset.p,r=tally2(p),my=mine(p);$('.pn',box).textContent=r.n+(r.n===1?' vote':' votes');
  $$('.pbar',box).forEach(function(b){var c=r.t[b.dataset.v]||0,pc=r.n?c/r.n*100:0;$('i',b).style.width=pc+'%';$('em',b).textContent=r.n?Math.round(pc)+'%':'';b.classList.toggle('mine',my===b.dataset.v);});});}
 $$('.poll').forEach(function(box){var p=box.dataset.p,P=POLLS[p];if(!P)return;
  box.innerHTML='<div class="phd"><span class="live"><b></b>Live poll</span><span class="pn">0 votes</span></div><h3 class="pq">'+P.q+'</h3><p class="phint">Scan the QR or open the link on your phone and tap. Results update on every screen.</p>'+P.o.map(function(o){return '<button class="pbar" data-v="'+o+'"><span>'+o+'</span><i></i><em></em></button>';}).join('')+(host?'<button class="preset">Reset this room</button>':'');
  box.addEventListener('click',function(e){var b=e.target.closest('[data-v]');if(b)send(p,b.dataset.v);if(e.target.closest('.preset')){fetch(BASE,{method:'POST',body:JSON.stringify({reset:1})});since=Date.now()/1000;votes={};render();}});
  new IntersectionObserver(function(es2){es2.forEach(function(x){if(x.isIntersecting){load();if(!isPhone||host)live();}});},{rootMargin:'200px'}).observe(box);});})();

/* ---------- entrances for cards built after load ---------- */
(function(){var io=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target);}});},{rootMargin:'0px 0px -10% 0px'});
 $$('.pcard,.rdr,.cli').forEach(function(e){e.classList.remove('tip','rise');io.observe(e);});})();

/* ---------- copy citation ---------- */
(function(){var cb=$('#citecopy');if(cb)cb.onclick=function(){try{navigator.clipboard.writeText($('#cite').textContent);cb.textContent='Copied';}catch(e){}setTimeout(function(){cb.textContent='Copy citation';},1800);};})();

paintQR();
})();
