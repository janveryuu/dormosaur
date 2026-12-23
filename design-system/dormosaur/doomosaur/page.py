import base64
b=lambda p,m='image/png':f"data:{m};base64,"+base64.b64encode(open(p,'rb').read()).decode()
A={n:b(f'art/{n}.png') for n in ('base-smug','base-roar','mask-strip','cape','ball-tight','doom-ball','doom-cracked','doom-battle','doom-royal','doom-roar')}
html='''<!DOCTYPE html><html><head><meta charset="utf-8"><title>DOOMOSAUR style frame</title><style>
@font-face{font-family:Jacq;src:url(%(font)s)}
*{box-sizing:border-box;margin:0}
img,.px{image-rendering:pixelated}
.wrap{display:flex;flex-wrap:wrap;gap:28px;justify-content:center;align-items:flex-start}
.stage{flex:1 1 300px;max-width:340px;color:var(--foreground)}
.dormo{all:unset;cursor:pointer;display:block;position:relative;width:304px;height:304px;margin:0 auto;-webkit-tap-highlight-color:transparent}
.dormo:focus-visible{outline:3px solid #DDAF45;outline-offset:4px}
.dormo:active .rig{transform:translateY(3px)}
.rig,.rig>*{position:absolute;inset:0}
.rig>img{width:100%%;height:100%%}
.mask{background:url(%(mask-strip)s) 0 0/600%% 100%%}
.hit{animation:hit .22s steps(4)}
@keyframes hit{25%%{transform:translate(-4px,6px)}50%%{transform:translate(4px,2px)}75%%{transform:translate(-2px,4px)}}
.name{font:400 64px/1 Jacq,serif;text-align:center;margin-top:10px}
.hint{font-size:14px;text-align:center;color:var(--muted-foreground);margin-top:6px}
.poses{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:22px}
.poses figure{text-align:center;font-size:13px;color:var(--muted-foreground)}
.poses img{width:100%%;display:block}
/* phone */
.phone{width:348px;flex:none;background:#151C19;color:#F3EFDF;border-radius:38px;overflow:hidden;position:relative;font-family:-apple-system,"Segoe UI",Roboto,sans-serif;border:6px solid #050C09;height:800px}
.cape{position:absolute;left:0;top:0;width:100%%;height:252px;background:url(%(cape)s) 50%% 0/100%% 100%%}
.head{position:relative;padding:44px 20px 0;height:216px}
.head h1{font:400 54px/.86 Jacq,serif;color:#FBF6E4;text-shadow:0 3px 0 #0A2719}
.head p{font-size:14px;line-height:19px;margin-top:12px;color:#E4EEDD;width:150px}
.head img{position:absolute;right:-8px;top:34px;width:192px}
.body{position:relative;padding:0 16px;display:grid;gap:12px;margin-top:0}
.pl{--k:#050C09;background:var(--k);clip-path:polygon(0 6px,3px 6px,3px 3px,6px 3px,6px 0,calc(100%% - 6px) 0,calc(100%% - 6px) 3px,calc(100%% - 3px) 3px,calc(100%% - 3px) 6px,100%% 6px,100%% calc(100%% - 6px),calc(100%% - 3px) calc(100%% - 6px),calc(100%% - 3px) calc(100%% - 3px),calc(100%% - 6px) calc(100%% - 3px),calc(100%% - 6px) 100%%,6px 100%%,6px calc(100%% - 3px),3px calc(100%% - 3px),3px calc(100%% - 6px),0 calc(100%% - 6px));padding:3px}
.in{clip-path:polygon(0 3px,3px 3px,3px 0,calc(100%% - 3px) 0,calc(100%% - 3px) 3px,100%% 3px,100%% calc(100%% - 3px),calc(100%% - 3px) calc(100%% - 3px),calc(100%% - 3px) 100%%,3px 100%%,3px calc(100%% - 3px),0 calc(100%% - 3px))}
.steel{background:linear-gradient(#F3F6F1 0 3px,#CBD3CD 3px calc(100%% - 6px),#98A5A0 calc(100%% - 6px));color:#0E1C15;padding:15px 18px 17px;position:relative}
.steel i{position:absolute;width:6px;height:6px;background:#697774;box-shadow:inset 3px 3px 0 #F3F6F1}
.row{display:flex;align-items:center;gap:12px}
.steel .t{font-size:14px;font-weight:650;flex:1}
.tag{background:#1B5637;color:#F3F6F1;font-size:13px;font-weight:650;padding:4px 9px;font-variant-numeric:tabular-nums}
.steel h2{font-size:29px;line-height:34px;letter-spacing:-.6px;margin-top:6px}
.steel small{font-size:14px;color:#2C3A35}
.iron{background:linear-gradient(#4A5854 0 3px,#2B3632 3px calc(100%% - 3px),#1B2320 calc(100%% - 3px));padding:12px 14px}
.iron b{font-size:16px;display:block;line-height:21px}.iron span{font-size:13px;color:#BFCAC3;line-height:18px}
.time{width:70px;font-variant-numeric:tabular-nums}.time b{font-size:14px}
.war{background:linear-gradient(#4C9A66 0 3px,#1B5637 3px calc(100%% - 6px),#103A26 calc(100%% - 6px));padding:12px 14px 15px}
.war h3{font:400 25px/.95 Jacq,serif;color:#FBF6E4}.war span{font-size:13px;line-height:18px;color:#DCE9DB}
.gold{background:linear-gradient(#FBE08A 0 3px,#DDAF45 3px calc(100%% - 6px),#A67522 calc(100%% - 6px));color:#1E1503;font-weight:750;font-size:15px;padding:13px 14px 16px}
.sec{font:400 27px/1 Jacq,serif;margin:4px 2px -4px}
.tabs{position:absolute;left:12px;right:12px;bottom:14px}
.tabs .in{background:linear-gradient(#98A5A0 0 3px,#434F4C 3px calc(100%% - 6px),#222B29 calc(100%% - 6px));display:flex;padding:7px 8px 10px;gap:4px}
.tabs div div{flex:1;height:44px;display:grid;place-items:center;color:#DDE4DF}
.tabs .on{flex:2.1;background:#103A26;color:#FBE08A;display:flex;align-items:center;justify-content:center;gap:7px;font-size:14px;font-weight:700}
svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
@media(prefers-reduced-motion:reduce){.hit{animation:none}}
</style></head><body><div class="wrap">
<div class="stage">
 <button class="dormo" aria-label="Flip Doomosaur's mask"><div class="rig"><img id="base" src="%(base-smug)s" alt=""><div class="mask px" id="mask"></div></div></button>
 <div class="name">Doomosaur</div><p class="hint" id="hint">Tap him to drop the mask</p>
 <div class="poses">
  <figure><img src="%(doom-roar)s" alt="Doomosaur roaring">Victory</figure>
  <figure><img src="%(doom-ball)s" alt="Doomosaur curled into a ball">Launched</figure>
  <figure><img src="%(doom-cracked)s" alt="Doomosaur with half his mask broken off">The ending</figure>
 </div>
</div>
<div class="phone"><div class="cape px"></div>
 <div class="head"><h1>Kneel,<br>Mika</h1><p>Wednesday, January 6<br>2 classes left to conquer</p><img src="%(doom-royal)s" alt="Doomosaur"></div>
 <div class="body">
  <div class="pl"><div class="in steel"><i style="left:6px;top:7px"></i><i style="right:6px;top:7px"></i><i style="left:6px;bottom:10px"></i><i style="right:6px;bottom:10px"></i>
   <div class="row"><span class="t">Next to fall</span><span class="tag">in 42 min</span></div><h2>MATH 102</h2><small>Calculus 2 · 1:00 to 2:30 PM · Room 304</small></div></div>
  <div class="pl"><div class="in war row"><img src="%(ball-tight)s" alt="" style="width:54px;height:54px;object-fit:contain"><div style="flex:1"><h3>Smash your sched</h3><span>Your week is the fortress.</span></div><div class="pl" style="padding:3px"><div class="in gold">Attack</div></div></div></div>
  <div class="sec">Today</div>
  <div class="pl"><div class="in iron row"><div class="time"><b>1:00 PM</b><span>2:30 PM</span></div><div style="flex:1"><b>MATH 102</b><span>Calculus 2 · Room 304</span></div></div></div>
  <div class="pl"><div class="in iron row"><div class="time"><b>3:00 PM</b><span>6:00 PM</span></div><div style="flex:1"><b>CHEM 11L</b><span>Chemistry Lab · Lab 2</span></div></div></div>
 </div>
 <div class="tabs"><div class="pl"><div class="in"><div class="on"><svg viewBox="0 0 24 24"><path d="M3 11l9-8 9 8v10h-6v-7H9v7H3z"/></svg>Today</div><div><svg viewBox="0 0 24 24"><path d="M4 5h16v16H4zM4 10h16M8 3v4M16 3v4"/></svg></div><div><svg viewBox="0 0 24 24"><path d="M7 3v18M4 3v5a3 3 0 006 0V3M17 21V3c-3 1-4 5-4 9h4"/></svg></div><div><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/></svg></div></div></div></div>
</div></div>
<script>
const m=document.getElementById('mask'),b=document.getElementById('base'),r=document.querySelector('.rig'),h=document.getElementById('hint');
let f=0,dir=0,t;const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const draw=()=>m.style.backgroundPosition=(f*20)+'%% 0';
function step(){f+=dir;draw();if(dir>0&&f===4){r.classList.remove('hit');void r.offsetWidth;r.classList.add('hit')}if((dir>0&&f<5)||(dir<0&&f>0))t=setTimeout(step,dir>0?[70,55,45,40,70][f]:55)}
document.querySelector('.dormo').onclick=()=>{clearTimeout(t);dir=dir>0?-1:1;h.textContent=dir>0?'Tap again to lift it':'Tap him to drop the mask';if(still){f=dir>0?5:0;draw()}else step()};
if(location.hash==='#down'){f=5;draw()}
</script></body></html>''' % {**A,'font':b('jacq.ttf','font/ttf')}
open('frame.html','w',encoding='utf-8').write(html); print(len(html))
