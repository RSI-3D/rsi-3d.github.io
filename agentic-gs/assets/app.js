/* Agentic GS — self-contained, no tracking, no requests to third parties. */
'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const el=id=>document.getElementById(id);
const scenes=Object.keys(DATA.controls.allocation[0].sc);
const sceneName=s=>({drjohnson:'Dr Johnson',treehill:'Treehill'}[s]||s.slice(0,1).toUpperCase()+s.slice(1));
const limited=matchMedia('(prefers-reduced-motion: reduce)').matches;
let zh=/^zh/i.test(new URL(location.href).searchParams.get('lang')||'');
const t=(en,ch)=>zh?ch:en;
const num=(x,n=3)=>Number(x).toFixed(n).replace('-','−');
const sign=(x,n=3)=>(x>0?'+':'')+num(x,x&&Math.abs(x)<.5*10**(-n)?n+2:n);
const commas=x=>Math.round(x).toLocaleString('en-US');
const ico=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const html=(id,text)=>{el(id).innerHTML=text};
const each=(id,func)=>{el(id).onclick=e=>{const b=e.target.closest('button[data-k]');if(b)func(b.dataset.k)}};
const tabs=(id,items,value,onchange)=>{
  const active=document.activeElement?.closest('#'+id+' button')?.dataset.k;
  html(id,items.map(([k,v])=>'<button data-k="'+k+'" aria-pressed="'+(k===value)+'">'+v+'</button>').join(''));
  each(id,onchange);
  if(active)el(id).querySelector('[data-k="'+active+'"]')?.focus({preventScroll:true});
};
function table(id,cols,rows,attrs=()=>'',caption=''){
 html(id,'<div class="tableWrap" tabindex="0"><table aria-label="'+caption+'"><thead><tr>'+cols.map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map((row,i)=>'<tr '+attrs(i)+'>'+row.map((x,j)=>j?'<td>'+x+'</td>':'<th scope="row">'+x+'</th>').join('')+'</tr>').join('')+'</tbody></table></div>');
}
const files=new Map();
function url(path){
 if(!window.embedded)return path;
 if(!files.has(path)){
  const packed=window.embedded[path];
  if(!packed)throw Error('Missing '+path);
  const raw=atob(packed),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  const type={mp4:'video/mp4',webp:'image/webp',csv:'text/csv;charset=utf-8',txt:'text/plain'}[path.split('.').pop()];
  files.set(path,URL.createObjectURL(new Blob([bytes],{type})));
  delete window.embedded[path];
 }
 return files.get(path);
}
const asset=k=>url('assets/media/'+k);

// Stream on range-capable hosts. A host returning the complete file for
// a one-byte range request supplies a reusable, seekable local copy instead.
const movieFiles=new Map();
function movie(name){
 const path=name.startsWith('grid-')?url('assets/training/'+name+'.mp4'):name.startsWith('study-')?url('assets/film/'+name+'.mp4'):asset(name+'.mp4');
 if(!/^https?:$/.test(location.protocol)||path.startsWith('blob:'))return Promise.resolve(path);
 if(!movieFiles.has(path)){
   movieFiles.set(path,fetch(path,{headers:{Range:'bytes=0-0'}}).then(async r=>{
     if(r.status===200){
       const payload=await r.blob();
       return URL.createObjectURL(payload.type==='video/mp4'?payload:payload.slice(0,payload.size,'video/mp4'));
     }
     if(r.body)await r.body.cancel();
     return path;
   }).catch(()=>path));
 }
 return movieFiles.get(path);
}
let expanded=null;
function restore(){
 if(document.fullscreenElement){document.exitFullscreen().catch(()=>{});return}
 if(expanded){expanded.classList.remove('maximised');expanded=null;document.body.classList.remove('lock')}
}
async function maximise(box){
 if(expanded||document.fullscreenElement){restore();return}
 if(box.requestFullscreen)try{await box.requestFullscreen();return}catch(err){}
 expanded=box;box.classList.add('maximised');document.body.classList.add('lock');
}
document.addEventListener('fullscreenchange',()=>$$('.expand').forEach(b=>b.innerHTML=ico(document.fullscreenElement?'shrink':'expand')));
const stage=(id,movie=true,single=false)=>{
 const box=el(id);
 const media=movie?'<video muted playsinline loop preload="none" disablepictureinpicture></video>':'<img alt="" draggable="false">';
 box.innerHTML='<div class="surface" style="--split:48%"><div class="layer whole">'+media+'</div>'+
 (single?'':'<div class="layer masked">'+media+'</div><span class="tag left"></span><span class="tag right"></span><div class="divider"><i>'+ico('handle')+'</i></div><input type="range" min="0" max="1000" value="480" class="wipe">')+
 '<div class="tools">'+(movie&&!single?'<button class="play"></button>':'')+'<button class="expand">'+ico('expand')+'</button></div></div>';
 const surface=box.firstElementChild,range=surface.querySelector('input');
 if(range){
  range.oninput=()=>{surface.style.setProperty('--split',range.value/10+'%');range.setAttribute('aria-valuetext',(range.value/10).toFixed(0)+'%')};
  range.ondblclick=()=>{range.value=500;range.oninput()};
  range.oninput();
 }
 const fs=surface.querySelector('.expand');
 fs.onclick=()=>maximise(box);
 let mediaNodes=Array.from(surface.querySelectorAll('img,video')).reverse();
 function mark(a,b){
  const tags=surface.querySelectorAll('.tag');
  if(tags.length){tags[0].innerHTML=a;tags[1].innerHTML=b}
  if(range)range.setAttribute('aria-label',t('Drag to compare','拖动分隔线对比')+' · '+a.replace(/<[^>]*>/g,'')+' / '+b.replace(/<[^>]*>/g,''));
  fs.setAttribute('aria-label',t('Toggle fullscreen','切换全屏'));
  if(!movie&&tags.length)tags.forEach((x,i)=>mediaNodes[i].alt=x.textContent);
 }
 let defer=!movie, pending;
 if(!movie){
   const watcher=new IntersectionObserver(entries=>{
     if(!entries.some(e=>e.isIntersecting))return;
     watcher.disconnect();
     defer=false;
     if(pending)setImages(...pending);
     pending=null;
   },{rootMargin:'400px 0px'});
   watcher.observe(box);
 }
 function setImages(a,b){
  if(defer){pending=[a,b];return}
  [a,b].forEach((f,i)=>{if(mediaNodes[i].dataset.key!==f){
   mediaNodes[i].dataset.key=f;mediaNodes[i].src=asset(f+'.webp');
  }});
 }
 return {box,surface,media:mediaNodes,play:surface.querySelector('.play'),mark,setImages};
};
const residualDemo=stage('residualViewer',false);
residualDemo.setImages('residual-off','residual-on');
let controlCase='allocation',controlMetric='psnr';
function drawControls(){
 const allocation=controlCase==='allocation';
 const [a,b]=DATA.controls[controlCase];
 const names=allocation?[t('Parameters only','仅高斯参数'),t('With residuals','加入残差场')]:[t('1 s extended','1 秒延时版'),t('Native 10 s','原生 10 秒版')];
 el('allocationNotes').hidden=!allocation;
 el('timeNotes').hidden=allocation;
 const file=el('controlFile'),name=controlCase+'-control.csv';
 file.dataset.path='data/'+name;
 file.href=url(file.dataset.path);
 file.download='Agentic-GS-'+name;
 tabs('controlTabs',[['allocation',t('Fixed model size','固定模型大小')],['time',t('Fixed training budget','固定训练时限')]],controlCase,k=>{
   controlCase=k;controlMetric=k==='time'?'lpips':'psnr';drawControls();
   try{history.replaceState(null,'',k==='time'?'#budget-evidence':'#allocation-evidence')}catch(_){}
 });
 const rows=[
  ['seconds',t('Training (s)','训练耗时 (s)'),3],
  ['gaussians',t('Gaussians','高斯数量'),0],
  ['model_bytes',t('Size (MB)','模型大小 (MB)'),2],
  ['psnr','PSNR ↑ (dB)',3],['ssim','SSIM ↑',4],['lpips','LPIPS ↓',4],['fps',t('Render FPS ↑','渲染 FPS ↑'),0]
 ];
 const data=rows.map(([k,label,places])=>[label,...[a,b].map(({mean},i)=>{
   const value=k==='model_bytes'?mean[k]/1e6:mean[k];
   const txt=places?num(value,places):commas(value);
   const best=['psnr','ssim','fps'].includes(k)?Math.max:k==='lpips'?Math.min:null;
   return best&&best(a.mean[k],b.mean[k])===mean[k]?'<strong>'+txt+'</strong>':txt;
 })]);
 table('controlTable',[t('13-scene mean','13 景均值'),...names],data,()=>'',t('Controlled comparison','控制变量对照'));
 const controls=[['psnr','PSNR ↑'],['lpips','LPIPS ↓'],['fps','FPS ↑']];
 tabs('controlFields',controls,controlMetric,k=>{controlMetric=k;drawControls()});
 const metric=controlMetric,delta=scenes.map(s=>b.sc[s][metric]-a.sc[s][metric]);
 const good=d=>metric==='lpips'?d<0:d>0;
 const peak=Math.max(...delta.map(Math.abs)),digits=metric==='psnr'?3:metric==='lpips'?4:0;
 const unit=metric==='psnr'?' dB':'',wins=delta.filter(good).length;
 const mean=b.mean[metric]-a.mean[metric];
 el('controlDelta').textContent=names[1]+' − '+names[0]+'　'+sign(mean,digits)+unit;
 html('controlPlot',scenes.map((s,i)=>{
   const d=delta[i],dir=d>0?'higher':'lower';
   const pretty=v=>num(v,digits);
   const title=sceneName(s)+' · '+pretty(a.sc[s][metric])+' → '+pretty(b.sc[s][metric])+unit;
   const label={0:t('Mip-NeRF 360 · Outdoor','Mip-NeRF 360 · 室外'),5:t('Mip-NeRF 360 · Indoor','Mip-NeRF 360 · 室内'),9:t('Other scenes','其余场景')}[i];
   const part=label?'<div class="mobileGroup">'+label+'</div>':'';
   return part+'<div class="changeCell '+(good(d)?'gain':'cost')+'" title="'+title+'"><span>'+sceneName(s)+'</span><i class="'+dir+'" style="--length:'+Math.abs(d/peak*49)+'%"></i><b>'+sign(d,digits)+'</b></div>';
 }).join(''));
 const key=metric.toUpperCase(),better=metric==='lpips'?t('lower','降低'):t('higher','提高');
 const note=allocation?t('Seed 0.','种子 0。'):t('Scene means over four paired seeds.','每景取四个配对种子的均值。');
 el('controlCaption').textContent=t(
  names[1]+' had '+better+' '+key+' in '+wins+' of 13 scenes. '+note,
  names[1]+'在 '+wins+' 个场景的 '+key+' '+better+'。'+note
 )+(metric==='fps'?t(' Overall FPS uses the reciprocal of mean frame time.',' 总体帧率由平均帧耗时换算。'):'');
}

function downloads(){
 html('downloads',[
 ['filter-handoffs','Opacity compensation · Three experiments','不透明度补偿 · 三组对照'],['allocation-control','Fixed model size · 13 scenes','等容量对照 · 13 景'],['time-control','10 s paired tests · 4 seeds','10 秒配对对照 · 四种子'],
 ['compression','Agentic GS Light','Agentic GS Light'],['compression-arms','Compression · Design comparison','压缩 · 方案对照'],['compression-scenes','Compression by scene','压缩逐景结果'],['compression-development','Compression · All full trials','压缩 · 完整实验记录'],
 ['performance','Agentic GS Fast','Agentic GS Fast'],['comparison-scenes','14 configurations by scene','14 种配置的逐景对照'],['final-rsi','Fast · Summary','Fast · 汇总'],['final-rsi-scenes','Fast · Scenes','Fast · 逐景结果'],['garden-residual','Garden · Residuals on and off','Garden 残差校正对照'],['training-scenes','Training snapshots','训练回放快照'],['film-snapshots','Earlier Garden replays','早期 Garden 回放'],['film-comparisons','Earlier experiments','早期实验对比'],
 ['benchmark','FastGS · Selected method','FastGS · 入选方法'],['benchmark-dev','Benchmark trajectory','Bench 开发轨迹'],
 ['experiments','Aggregate results','各版本汇总'],['scenes','Per-scene results','逐景结果'],['calibration','Four-seed calibration','四种子校准'],['archive-C','C archive index','C 组档案目录'],['credits','Credits and licenses','署名与许可']
 ].map(([file,en,cn])=>'<a download href="'+(file==='credits'?'credits.txt':'data/'+file+'.csv')+'" class="file">'+ico('download')+t(en,cn)+' <i>'+(file==='credits'?'TXT':'CSV')+'</i></a>').join(''));
 $$('a[download]:not(#filmDownload)').forEach(a=>{
    const p=a.dataset.path||a.getAttribute('href'); a.dataset.path=p;
    a.setAttribute('download','Agentic-GS-'+p.split('/').pop());a.href=url(p);
 });
}
/* Chapter player. All time values are media time, independent of scoring. */
const studyPlayer=(()=>{
 const panel=el('featureFilm'),video=el('studyVideo'),button=el('cinePlay'),bar=el('cineTime'),download=el('filmDownload');
// Each new player starts muted. Language changes reuse its media element.
function filmAudio(video, control, translate) {
  const indicator = control.querySelector('[data-sound-indicator]');
  video.defaultMuted = true;
  video.muted = true;
  video.loop = true;
  video.playsInline = true;

  function update() {
    const on = !video.muted && video.volume > 0;
    control.setAttribute('aria-pressed', String(on));
    control.setAttribute('aria-label', translate('Film sound', '影片声音'));
    control.title = on ? translate('Mute', '静音') : translate('Unmute', '打开声音');
    indicator.setAttribute('d', on
      ? 'M15.5 8a5.6 5.6 0 0 1 0 8M18.7 4.8a10 10 0 0 1 0 14.4'
      : 'M16 9.5l5 5m0-5-5 5');
  }

  control.addEventListener('click', () => {
    const audible = !video.muted && video.volume > 0;
    if (video.volume === 0) video.volume = 1;
    video.muted = audible;
    update();
  });
  video.addEventListener('volumechange', update);
  update();
  return update;
}
 const updateSound=filmAudio(video,el('cineSound'),t);
 const chapters=$$('#chapters button'),jumps=chapters.map(item=>Number(item.dataset.start));
 const duration=Number(bar.max);
 panel.querySelectorAll('.markers i').forEach((line,j)=>{line.style.left=100*jumps[j+1]/duration+'%'});
 let nearby=false, autoplay=true, visible=false, dragging=false, ready=false, desired=0, locale='', frame,token=0,selected=-1;
 const format=sec=>Math.floor(sec/60)+':'+String(Math.floor(sec%60)).padStart(2,'0');
 const active=()=>autoplay&&!dragging&&ready&&(visible||document.fullscreenElement===panel||expanded===panel)&&!document.hidden;
 function draw(s){
  if(!Number.isFinite(s))return;
  if(!dragging)bar.value=s;
  $('.markers span').style.width=(s/duration)*100+'%';
  const now=format(s)+' / '+format(duration);
  if(now!==el('counter').textContent){el('counter').textContent=now;bar.setAttribute('aria-valuetext',now)}
  const index=s>=jumps[2]?2:s>=jumps[1]?1:0;
  if(index!==selected){
    selected=index;
    chapters.forEach((item,i)=>item.setAttribute('aria-pressed',String(i===index)));
  }
 }
 function label(){
  const name=autoplay?t('Pause film','暂停影片'):t('Play film','播放影片');
  button.innerHTML=ico(autoplay?'pause':'play');
  button.setAttribute('aria-label',name);button.title=name;
  updateSound();
  download.title=t('Download film','下载影片');
  el('cineZoom').title=t('Fullscreen','全屏');
 }
 function update(){
  cancelAnimationFrame(frame);
  if(ready&&!dragging&&!video.seeking){desired=video.currentTime;draw(desired)}
  if(!video.paused&&!document.hidden)frame=requestAnimationFrame(update);
 }
 function sync(){
  video.autoplay=active();
  if(!video.autoplay){video.pause();return}
  if(video.paused){
    const key=token;
    video.play().catch(e=>{if(key===token&&active()&&e.name!=='AbortError'){if(e.name==='NotAllowedError'&&!video.muted){video.muted=true;sync();return}autoplay=false;label()}});
  }
 }
 function seek(s){
  desired=Math.min(duration-.02,Math.max(0,s));
  if(ready)video.currentTime=desired;
  draw(desired);
 }
 async function refresh(){
   const id=++token,language=zh?'zh':'en';
   label();
   if(locale===language&&ready){sync();return}
   if(ready&&!video.seeking)desired=video.currentTime;
   ready=false;locale=language;
   video.autoplay=false;video.pause();video.onloadedmetadata=null;
   video.removeAttribute('src');video.poster=url('assets/film/poster-'+language+'.webp');video.load();
   download.removeAttribute('href');
   draw(desired);
   if(!nearby)return;
   const path=await movie('study-'+language);
   if(id!==token)return;
   download.href=path;download.setAttribute('download','Agentic-GS-'+language+'.mp4');
   video.onloadedmetadata=()=>{
     if(id!==token)return;
     ready=true;seek(desired);sync();
   };
   video.src=path;video.load();
 }
 video.onplaying=update;video.onpause=update;
 video.onseeked=()=>{if(ready&&!dragging){desired=video.currentTime;draw(desired)}};
 video.onended=()=>{if(autoplay){seek(0);sync()}};
 button.onclick=()=>{autoplay=!autoplay;label();sync()};
 video.onclick=()=>button.click();
 el('cineZoom').onclick=()=>maximise(panel);
 video.ondblclick=()=>maximise(panel);
 chapters.forEach((b,i)=>{
   b.onclick=()=>{dragging=false;seek(jumps[i]+(i?.38:.06));autoplay=true;label();sync()};
   b.onkeydown=e=>{
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
       e.preventDefault();const next=(i+(['ArrowUp','ArrowLeft'].includes(e.key)?2:1))%3;
       chapters[next].focus();chapters[next].click();
    }
   };
 });
 bar.oninput=()=>{dragging=true;video.pause();seek(+bar.value)};
 bar.onchange=bar.onblur=bar.onpointercancel=()=>{dragging=false;sync()};
 document.addEventListener('visibilitychange',sync);
 document.addEventListener('fullscreenchange',sync);
 const preload=new IntersectionObserver(entries=>{
   if(!entries.at(-1).isIntersecting)return;
   nearby=true;preload.disconnect();refresh();
 },{rootMargin:'48px 0px'});
 preload.observe(panel);
 new IntersectionObserver(entries=>{visible=entries.at(-1).isIntersecting;sync()}).observe(panel);
 return {refresh};
})();

function projectNavigation(){
 const parent=el('parentProject'),directory=el('caseDirectory');
 if(typeof window.studyChinese==='boolean'){
  // The offline study opens in a new tab above the parent or the directory.
  parent.onclick=e=>{e.preventDefault();window.close()};
  parent.title=t('Return to RSI-3D','返回 RSI-3D');
 }else if(document.body.hasAttribute('data-rsi-site')){
  const query=zh?'?lang=zh':'';
  parent.href='../index.html'+query;
  directory.href='../cases.html'+query;
  directory.hidden=false;
 }
}
function drawPage(){
 projectNavigation();
 document.documentElement.lang=zh?'zh-CN':'en';
 $$('[data-z]').forEach(node=>{node.dataset.en??=node.textContent;node.textContent=t(node.dataset.en,node.dataset.z)});
 $$('[data-label]').forEach(node=>{node.dataset.english??=node.getAttribute('aria-label');node.setAttribute('aria-label',t(node.dataset.english,node.dataset.label))});
 paradigmFigure.render();figureLanguage();
 residualDemo.mark(t('Residuals off','关闭残差校正'),t('Residuals on','开启残差校正'));
 drawControls();downloads();studyPlayer.refresh();
}
const menu=el('menu');
function closeMenu(){el('nav').classList.remove('open');menu.setAttribute('aria-expanded','false')}
menu.onclick=()=>menu.setAttribute('aria-expanded',String(el('nav').classList.toggle('open')));
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))closeMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeMenu();if(expanded)restore()}});
el('language').onclick=()=>{
 const current=$$('main > section').filter(section=>section.getBoundingClientRect().top<=innerHeight*.33).at(-1), pos=current?.getBoundingClientRect().top;
 zh=!zh;
 const u=new URL(location.href);if(zh)u.searchParams.set('lang','zh');else u.searchParams.delete('lang');
 try{history.replaceState(null,'',u)}catch(_){}
 drawPage();
 if(current&&pos<0)window.scrollBy({top:current.getBoundingClientRect().top-pos,behavior:'instant'});
};
const nav=$$('#nav a');
// Old bookmarks now lead to the published measurements or the methods.
const retiredSections=new Map([
 ['study','performance'],['origins','performance'],['histories','protocol'],
 ['archive-evidence','protocol'],['evolution','protocol'],['collaboration','protocol'],
 ['transfer-evidence','protocol'],['results','performance']
]);
function targetEvidence(key){
 const destination=retiredSections.get(key);
 if(destination){
   try{history.replaceState(null,'','#'+destination)}catch(_){}
   el(destination).scrollIntoView({block:'start',behavior:'instant'});
 }else if(key==='reproduction'){
   el(key).open=true;
   el(key).scrollIntoView({block:'center',behavior:'instant'});
 }else if(key==='allocation-evidence'||key==='budget-evidence'){
   controlCase=key==='allocation-evidence'?'allocation':'time';
   controlMetric='psnr';
   el('controls').open=true;
   drawControls();
   el('controls').scrollIntoView({block:'start',behavior:'instant'});
 }
 highlight();
}
window.addEventListener('hashchange',()=>targetEvidence(location.hash.slice(1)));
$$('#findings a, #caseLink').forEach(a=>a.addEventListener('click',e=>{
 if(a.hash===location.hash){e.preventDefault();targetEvidence(a.hash.slice(1))}
}));
function highlight(){
 const header=el('top'),edge=header.offsetHeight+2,band=el('training').getBoundingClientRect();
 const dark=el('news').getBoundingClientRect().bottom>edge || (band.top<=edge&&band.bottom>edge);
 header.classList.toggle('onPaper',!dark);
 header.classList.toggle('night',dark);
 const current=window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-3?nav.at(-1):nav.filter(a=>el(a.hash.slice(1)).getBoundingClientRect().top<=Math.min(200,innerHeight*.33)).at(-1);
 nav.forEach(a=>{if(a===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
}
window.addEventListener('scroll',highlight,{passive:true});
window.addEventListener('resize',highlight);
drawPage();highlight();
if(location.hash)requestAnimationFrame(()=>targetEvidence(location.hash.slice(1)));
