'use strict';
// Display order never changes the task-major indices used by the plots or receipts.
function mountLeaderboard(){
 const table=$('grid'), viewport=$('boardScroll'), flip=$('flipBoard'), policy=$('scorePolicy');
 const ids=names.map((_,i)=>i);
 let transposed=false, sortKey='score', ascending=false;
 const activeMode=()=>$('strictMode').getAttribute('aria-pressed')==='true'?'strict':'score';
 const value=(k,j)=>devTable?nominated(one(k,j)).v:one(k,j).test;
 const passed=(k,j)=>devTable||one(k,j).passTest;
 const requests=ids.map(j=>tasks.reduce((n,_,k)=>n+one(k,j).steps.length,0));
 const titles=['FastGS','FreeTimeGS','PERF-GS','Scaffold','FastGS','OMG4','tttLRM','tttLRM'];
 function model(j,place){
  const meta=DB.agents[j],name=j===4?'DeepSeek 1214':names[j];
  const full=j===4?'DeepSeek V4.1 Flash 1214':name;
  const logo=ECON.marks[meta.provider].replaceAll('lobe-icons-','board-'+j+'-');
  const framework=meta.framework.replace(' CLI','<span class="cliSuffix"> CLI</span>');
  const rank=devTable?'':'<span class="place'+(place===1?' firstPlace':'')+'" title="'+tr('Overall score rank','综合分排名')+'">'+place+'</span>';
  return '<div class="modelId" title="'+full+' · '+meta.framework+' · '+meta.effort+'">'+rank+
   '<svg aria-hidden="true" class="brandGlyph" width="25" height="25" viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd">'+logo+'</svg>'+
   '<div class="modelText"><strong>'+name+'</strong><span>'+framework+'<i aria-hidden="true">·</i>'+meta.effort+'</span></div></div>'
 }
 function heading(key,label,sub='',description=''){
  const current=sortKey===key,dir=ascending?'ascending':'descending';
  const next=current?!ascending:key==='cost';
  const meaning=description||label;
  const title=tr('Sort by '+meaning+(next?', ascending':', descending'),'按'+meaning+(next?'升序排列':'降序排列'));
  return '<th scope="'+(transposed?'row':'col')+'" class="orderHead col-'+key+'"'+(current?' aria-sort="'+dir+'"':'')+'>'+
   '<button data-sort="'+key+'" aria-label="'+title+'" title="'+title+'"><span>'+label+'</span>'+
   (sub?'<span class="subhead">'+sub+'</span>':'')+
   '<svg class="sortArrow" aria-hidden="true" viewBox="0 0 16 16"><path d="M8 2v12m-5-5 5 5 5-5"/></svg></button></th>'
 }
 function taskHead(k){
  const sub=tr(['Training','Training','PSNR (dB)','Rendering','Rendering','Pruning','Inference','Memory'],
     ['训练','训练','画质 (dB)','渲染','渲染','剪枝','推理','显存'])[k];
  return heading('task'+k,titles[k],sub,tasks[k])
 }
 function summaryHead(key){
  if(key==='score')return heading(key,tr('Score','综合分'));
  if(key==='requests')return heading(key,tr('Requests','请求数'));
  if(key==='cost')return heading(key,tr('API cost','API 成本'),'',tr('estimated API cost','预估 API 成本'));
  return heading(key,tr('Passed','通过'))
 }
 function stat(key,j,score){
  const p=ECON.data[j];
  if(key==='passed')return '<td class="passCount">'+(devTable?tasks.length:p.passed)+'<span> / '+tasks.length+'</span></td>';
  if(key==='requests')return '<td class="requestCount">'+requests[j]+'</td>';
  const money=key==='cost',amount=money?'$'+p.usd.toFixed(2):score.toFixed(2);
  const label=names[j]+tr(money?' estimated API cost ':' score ',money?' 估算成本 ':' 综合分 ')+amount;
  const meter=money?'':'<span aria-hidden="true" class="scoreTrack"><i style="width:'+Math.min(100,Math.max(score,0))+'%"></i></span>';
  return '<td class="'+key+'Line"><button data-profile="'+j+'" aria-label="'+label+'" title="'+tr('View cost and score breakdown','查看成本与分数明细')+'">'+amount+meter+'</button></td>'
 }
 function result(k,j,top){
  const v=value(k,j),ok=passed(k,j),number=show(v,k,false);
  const state=ok?(v===top?'best':''):'loss';
  const note=ok?tr('Passed','通过'):tr('Failed a constraint','未过约束');
  const label=names[j]+' · '+tasks[k]+' · '+show(v,k)+' · '+note;
  return '<td><button data-cell="'+(k*stride+j)+'" class="'+state+'" aria-label="'+label+'" title="'+
    label+' · '+tr('View trajectory','查看优化轨迹')+'">'+number+'</button></td>'
 }
 function render(){
  const mode=activeMode();
  const score=j=>ECON.data[j][mode];
  const ranks=ids.map(j=>1+ids.filter(i=>score(i)>score(j)).length);
  const totals=devTable?['requests','cost','passed']:['score','cost','passed'];
  const key=sortKey;
  function metric(j){
   if(key==='score')return score(j);
   if(key==='cost')return ECON.data[j].usd;
   if(key==='requests')return requests[j];
   if(key==='passed')return devTable?tasks.length:ECON.data[j].passed;
   return value(+key.slice(4),j)
  }
  const order=[...ids].sort((a,b)=>(ascending?1:-1)*(metric(a)-metric(b))||ranks[a]-ranks[b]||a-b);
  const best=tasks.map((_,k)=>Math.max(...ids.filter(j=>passed(k,j)).map(j=>value(k,j))));
  const allTasks=fn=>tasks.map((_,k)=>fn(k)).join('');
  const modelHeading=tr('Model & framework','模型与框架');
  const corner=transposed?tr('Task','任务'):(devTable?'':'<span class="place" title="'+tr('Overall score rank','综合分排名')+'">#</span>')+modelHeading;
  const first='<th class="boardCorner" scope="col"><span>'+corner+'</span></th>';
  const modelCell=j=>'<th scope="'+(transposed?'col':'row')+'" data-model="'+j+'">'+model(j,ranks[j])+'</th>';
  const metrics=j=>totals.map(key=>stat(key,j,score(j))).join('');
  let output;
  if(!transposed){
   output='<colgroup><col class="modelCol"><col class="scoreCol"><col class="costCol"><col class="passCol">'+allTasks(()=>'<col class="taskCol">')+'</colgroup>'+
    '<thead><tr>'+first+totals.map(summaryHead).join('')+allTasks(taskHead)+'</tr></thead><tbody>'+
    order.map(j=>'<tr>'+modelCell(j)+metrics(j)+allTasks(k=>result(k,j,best[k]))+'</tr>').join('')+'</tbody>'
  }else{
   output='<colgroup><col class="taskLabelCol">'+order.map(j=>DB.agents[j].framework.length>12?'<col class="wideFramework">':'<col>').join('')+'</colgroup>'+
    '<thead><tr>'+first+order.map(modelCell).join('')+'</tr></thead><tbody>'+
    allTasks(k=>'<tr>'+taskHead(k)+order.map(j=>result(k,j,best[k])).join('')+'</tr>')+'</tbody><tfoot>'+
    totals.map(key=>'<tr>'+summaryHead(key)+order.map(j=>stat(key,j,score(j))).join('')+'</tr>').join('')+'</tfoot>'
  }
  viewport.classList.toggle('transposed',transposed);
  table.classList.toggle('development',devTable);
  table.innerHTML=output;
  flip.setAttribute('aria-pressed',transposed);
  $('development').setAttribute('aria-pressed',devTable);
  $('hiddenTest').setAttribute('aria-pressed',!devTable);
  $('boardPolicy').hidden=devTable;
  policy.value=mode;
  $('tableCaption').innerHTML='<span>'+tr(devTable?'Selected run · Seed 0':'Three-seed mean',devTable?'合格提名 · 种子 0':'三种子均值')+'</span>'+
    '<span class="bestKey">'+tr('Best passing result','最佳合格成绩')+'</span>'+
    (devTable?'':'<span class="failKey">'+(mode==='strict'?tr('Failed · zero points','未过约束，计零分'):tr('Failed · counted','未过约束，仍计分'))+'</span>')+
    '<span class="estimated">'+tr('API cost is estimated','API 成本为估算值')+'</span>';
  updateScroll()
 }
 function updateScroll(){
  const max=viewport.scrollWidth-viewport.clientWidth;
  $('scrollControls').hidden=max<2;
  $('scrollBack').disabled=viewport.scrollLeft<1;
  $('scrollNext').disabled=viewport.scrollLeft>=max-1;
  viewport.classList.toggle('scrolled',viewport.scrollLeft>1);
  viewport.classList.toggle('moreColumns',viewport.scrollLeft<max-2)
 }
 function rerender(reset=false){
  if(reset)viewport.scrollLeft=0;
  render();details()
 }
 table.addEventListener('click',e=>{
  const btn=e.target.closest('button');
  if(!btn)return;
  if(btn.hasAttribute('data-cell')){openCell(Number(btn.dataset.cell));return}
  if(!btn.hasAttribute('data-sort'))return;
  const next=btn.dataset.sort;
  ascending=sortKey===next?!ascending:next==='cost';
  sortKey=next;
  rerender();
  table.querySelector('[data-sort="'+next+'"]').focus({preventScroll:true})
 });
 flip.onclick=()=>{transposed=!transposed;rerender(true)};
 policy.onchange=()=>$(policy.value==='strict'?'strictMode':'rawMode').click();
 function split(dev){
  if(devTable===dev)return;
  devTable=dev;
  if(['score','requests','passed'].includes(sortKey)){sortKey='score';ascending=false}
  rerender(true)
 }
 $('hiddenTest').onclick=()=>split(false);
 $('development').onclick=()=>split(true);
 $('scrollBack').onclick=()=>page(-1);
 $('scrollNext').onclick=()=>page(1);
 function page(direction){
  const distance=viewport.clientWidth-table.rows[0].cells[0].offsetWidth;
  viewport.scrollBy({left:direction*Math.max(distance-20,80),behavior:reduced?'instant':'smooth'})
 }
 viewport.addEventListener('scroll',updateScroll,{passive:true});
 new ResizeObserver(updateScroll).observe(viewport);
 return render
}

'use strict';
const $=s=>document.getElementById(s), {hours,names,cells}=DB;
let zh=false,tasks=EN.tasks;
const tr=(english,chinese)=>zh?chinese:english;
const staticLabels=[];
for(const [key,attr] of [['data-zh',null],['data-zh-title','title'],['data-zh-alt','alt'],['data-zh-aria-label','aria-label']]){
 for(const el of document.querySelectorAll('['+key+']')){
  const en=attr?el.getAttribute(attr):el.textContent;
  staticLabels.push(()=>{const value=tr(en,el.getAttribute(key));if(attr)el.setAttribute(attr,value);else el.textContent=value})
 }
}
function localize(){
 document.documentElement.lang=zh?'zh-CN':'en';
 $('language').lang=tr('zh-CN','en');
 $('language').querySelector('span').textContent=tr('中文','English');
 $('language').setAttribute('aria-label',tr('切换到中文','Switch to English'));
 for(const apply of staticLabels)apply();
 tasks=tr(EN.tasks,DB.tasks);
 for(const [i,name] of tasks.entries()){
  $('gTabs').children[i].textContent=name;
  $('task').options[i].textContent=name
 }
 galleryLabels();taskLabels();trackButton();grid();details();paint();receipt();
 document.dispatchEvent(new Event('benchlanguage'))
}
$('language').onclick=()=>{
 zh=!zh;localize();
 try{
  const u=new URL(location.href);
  if(zh)u.searchParams.set('lang','zh');else u.searchParams.delete('lang');
  history.replaceState(null,'',u.href);
 }catch(e){/* Local file readers may disallow URL updates. */}
};
const stride=names.length;
const short=['6.2 Astra','6.3 Astra','6.2 Sol','Gemini Neon','DS 1214','LongCat 2.5','Helium','Kimi K3.2','Carbon','GLM 5.4','Qwen4-Max'];
const one=(a,i)=>cells[a*stride+i], sign=(v,n=3)=>(v>0?'+':'')+v.toFixed(n),show=(v,t,unit=true)=>t===2?sign(v)+(unit?' dB':''):v.toFixed(3)+'×';
const option=(j,s)=>'<option value="'+j+'">'+s+'</option>';
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const videos=[$('leftVid'),$('rightVid')],imgs=[$('leftImg'),$('rightImg')];
let group=0,frame=0,edition=1,token=0,live=false,movie=0,ready=false;
function transport(id,state){
 const button=$(id);
 const label=state==='pause'?tr('Pause','暂停'):state==='replay'?tr('Replay trajectory','回放优化轨迹'):
    id==='toggle'?tr('Play comparison','播放对比视频'):tr('Resume trajectory','继续回放');
 button.dataset.state=state;
 button.title=label;
 button.setAttribute('aria-label',label)
}
function progress(id,value,label){
 const slider=$(id);
 slider.value=value;
 slider.style.setProperty('--progress',100*slider.valueAsNumber/Number(slider.max)+'%');
 if(label)slider.setAttribute('aria-valuetext',label);
 else slider.removeAttribute('aria-valuetext')
}
function stopVid(){live=false;cancelAnimationFrame(movie);videos.forEach(v=>v.pause());transport('toggle','play')}
function vTime(){
 const v=videos[0];if(!Number.isFinite(v.duration))return;
 $('mTime').textContent=v.currentTime.toFixed(1)+' s';
 progress('seek',v.currentTime*1000/v.duration,$('mTime').textContent)
}
function seek(u){videos.forEach(v=>{if(v.readyState>0)v.currentTime=Math.max(0,Math.min(v.duration-.001,u*v.duration))});vTime()}
function tick(){
 if(!live)return;
 const [a,b]=videos;
 if(a.ended||b.ended){stopVid();seek(0);playVid();return}
 if(!b.seeking&&Math.abs(b.currentTime-a.currentTime)>.055)b.currentTime=a.currentTime;
 vTime();movie=requestAnimationFrame(tick)
}
async function playVid(){
 if(!ready||live||document.hidden||still)return;
 live=true;transport('toggle','pause');const now=token;
 try{await Promise.all(videos.map(v=>v.play()));if(now===token&&live)tick()}catch(e){if(now===token)stopVid()}
}
const align=['50% 50%','50% 72%','50% 47%','50% 50%','50% 46%','50% 77%','50% 50%','50% 52%'];
let still=false,byScene=false,preferScenes=false,pickedAgent=null;
const clips=(k,id)=>G[k].media.find(x=>x[0]===id);
function roster(k){
 $('gAgent').innerHTML=names.map((name,j)=>option(k*stride+j,name)).join('');
 $('gAgent').value=edition
}
function scenePanel(k,j){
 const rows=G[k].scenes[j],max=Math.max(...rows.flatMap(r=>r.slice(1)));
 const fmt=v=>k===5?v.toLocaleString('en-US'):v.toFixed(k===3||k===4||k===7||k===2?3:2);
 const unit=['s','s','dB','ms','ms',tr('Gaussians','个'),'s','GiB'][k];
 $('sceneMetric').textContent=tr(EN.metrics[k],G[k].metric)+' ('+unit+')';
 $('sceneAgent').textContent=names[j];
 $('sceneList').innerHTML=rows.map(([label,base,now])=>{
  const gain=k===2?sign(now-base)+' dB':(base/now).toFixed(2)+'×';
  return '<div class="sceneRow"><span>'+label+'</span><div class="sceneBars">'+[base,now].map((v,i)=>
    '<div><i style="width:'+(100*v/max)+'%"></i><span><span class="srValue">'+(i?names[j]:tr('Baseline','原版'))+' </span>'+fmt(v)+'</span></div>'
   ).join('')+'</div><strong>'+gain+'</strong></div>'
 }).join('')
}
$('toggle').onclick=()=>{videoIntent=!live;if(!live){playVid();return}stopVid();videos[1].currentTime=videos[0].currentTime};
$('seek').oninput=e=>{videoIntent=false;stopVid();seek(+e.target.value/1000)};
$('crop').onclick=()=>{$('compare').classList.toggle('full');galleryLabels()};
$('wipe').oninput=e=>$('compare').style.setProperty('--cut',e.target.value+'%');
let devTable=false, galleryVisible=false;
function asset(key){return 'assets/media/'+key}
const briefs=[
 ['Train faster from photos while preserving novel-view quality.', '缩短训练时间，保持新视角画质。'],
 ['Reconstruct moving scenes faster from synchronized video.', '用同步多视角视频加速动态重建。'],
 ['Raise novel-view PSNR within a fixed training budget.', '限时提升新视角的 PSNR。'],
 ['Decode visible anchors and render each view faster.', '加快可见锚点解码和渲染。'],
 ['Render a fixed model faster at comparable quality.', '在保持画质的前提下加快渲染。'],
 ['Prune dynamic Gaussians and recover quality within budget.', '限时裁剪动态高斯并恢复画质。'],
 ['Reduce inference time for a 16-view reconstruction.', '缩短 16 视角重建的推理时间。'],
 ['Reduce peak GPU memory during 16-view reconstruction.', '降低 16 视角重建的峰值显存。']
];
function nominated(d){return d.steps.find(e=>e.nom)}
function caseNotes(){
 const c=cells[edition],k=group;
 $('taskName').textContent=tasks[k];
 $('caseTime').textContent=hours[k]+tr(' h budget',' 小时');
 $('prompt').textContent=tr(...briefs[k]);
 $('caseDev').textContent=show(nominated(c).v,k);
 $('caseTest').textContent=show(c.test,k);
 $('caseTest').classList.toggle('loss',!c.passTest);
 $('caseCaption').textContent=c.missSeconds?
  tr('One scene exceeded the time limit by '+(c.missSeconds[0]-c.missSeconds[1]).toFixed(2)+' s','单景超时 '+(c.missSeconds[0]-c.missSeconds[1]).toFixed(2)+' 秒'):
  tr(c.passTest?'Passed on unseen scenes':'Failed a constraint',c.passTest?'通过隐藏集复测':'未通过隐藏集复测');
 const taskButtons=Array.from($('gTabs').children);
 taskButtons.forEach((button,i)=>button.tabIndex=i===k?0:-1);
}
function galleryLabels(){
 caseNotes();
 const k=group,idx=edition,z=G[k],photo=k===2&&still;
 $('sceneSwitch').textContent=byScene?(photo?tr('Still images','评测原图'):tr('View clip','查看视频')):tr('By scene','逐场景');
 if(byScene){
  scenePanel(k,idx%stride);
  $('gText').textContent=tr('Dev · Seed 0','开发集 · 种子 0');
  return
 }
 // Scene labels use this nomination's paired baseline, including GPU-specific render timings.
 const [,baseline,measured]=z.scenes[idx%stride].find(row=>row[0]===z.title);
 const f=v=>k===2?v.toFixed(3)+' dB':k===5?v.toLocaleString('en-US')+tr(' pts',' 点'):k===7?v.toFixed(3)+' GiB':k===3||k===4?v.toFixed(3)+' ms':v.toFixed(2)+' s';
 $('before').textContent=tr('Baseline',k===5?'原版剪枝':'原版')+tr(' ','　')+f(baseline);$('after').textContent=short[idx%stride]+tr(' ','　')+f(measured);
 $('gText').textContent=z.title+tr(' · Dev'+(photo?' · Held out':''),' · 开发集'+(photo?' · 留出视角':''));
 $('mode').textContent=photo?tr('Video','返回视频'):tr('Still images','评测原图');
 $('crop').textContent=$('compare').classList.contains('full')?tr('Fill','铺满'):tr('Fit','全幅');
 transport('toggle',live?'pause':'play');
 if(!ready&&videos.some(v=>v.error))$('mTime').textContent=tr('Still','静帧')
}
// A simple static host may not implement range requests. Load only the
// selected pair as seekable local blobs and release them on a task change.
let fetching;
async function videoSource(video,src,id,signal){
  let url=src;
  if(/^https?:$/.test(location.protocol)&&!src.startsWith('blob:')){
    try{
      const response=await fetch(src,{signal});
      if(!response.ok)throw new Error('Clip '+response.status);
      const data=await response.blob();
      if(signal.aborted||id!==token)return;
      url=URL.createObjectURL(data);
      video.localSource=url;
    }catch(err){if(signal.aborted||id!==token)return}
  }
  video.src=url;video.load()
}
function gallery(k,idx,retain=false){
 fetching?.abort();fetching=new AbortController();
 const prev=retain?+$('seek').value/1000:0;
 const go=videoIntent;
 stopVid();ready=false;group=k;edition=idx;const id=++token;
 const z=G[k],clip=clips(k,idx);
 byScene=preferScenes;
 const pair=[z.media[0],clip],photo=k===2&&still;
 $('scenePanel').hidden=!byScene;$('compare').hidden=$('player').hidden=byScene;
 $('sceneList').scrollTop=0;
 roster(k);
 Array.from($('gTabs').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===k));
 galleryLabels();
 $('compare').style.setProperty('--pos',align[k]);
 $('stillControls').hidden=!photo;$('mode').hidden=k!==2;
 ['toggle','seek','mTime'].forEach(key=>$(key).hidden=photo);
 ['prevIm','nextIm'].forEach((key,n)=>$(key).setAttribute('aria-pressed',frame===n));
 $('mTime').textContent='';progress('seek',prev*1000);$('seek').disabled=$('toggle').disabled=true;
 let count=0;
 pair.forEach((p,h)=>{
  const im=imgs[h],v=videos[h];v.hidden=true;v.onloadeddata=v.onerror=null;v.removeAttribute('src');v.load();
  if(v.localSource){URL.revokeObjectURL(v.localSource);v.localSource=null}
  if(byScene)return;
  im.src=asset(p[1]+(photo?(frame?'v0096':'v0000'):'')+'.webp');im.hidden=false;
  if(photo)return;
  v.onloadeddata=()=>{
   if(id!==token||++count!==2)return;
   ready=true;imgs.forEach(x=>x.hidden=true);videos.forEach(x=>x.hidden=false);$('seek').disabled=$('toggle').disabled=false;
   seek(prev);if(go&&galleryVisible&&videoIntent)playVid()
  };
  v.onerror=()=>{if(id===token){stopVid();$('mTime').textContent=tr('Still','静帧');$('toggle').disabled=true}};
  v.muted=true;v.preload='auto';videoSource(v,asset(p[1]+'.webm'),id,fetching.signal)
 })
}
$('gTabs').innerHTML=G.map(z=>'<button>'+tasks[z.task]+'</button>').join('');
Array.from($('gTabs').children).forEach((b,k)=>b.onclick=()=>{frame=0;still=false;preferScenes=false;videoIntent=!reduced;const id=pickedAgent===null?G[k].initial:k*stride+pickedAgent;gallery(k,id);choose(k,id%stride)});
$('prevIm').onclick=()=>{frame=0;gallery(2,edition,true)};$('nextIm').onclick=()=>{frame=1;gallery(2,edition,true)};
$('mode').onclick=()=>{still=!still;gallery(2,edition,true)};
$('gAgent').onchange=e=>{
 const idx=+e.target.value;
 pickedAgent=idx%stride;
 gallery(group,idx,true);choose(group,pickedAgent)
};
$('sceneSwitch').onclick=()=>{preferScenes=!byScene;gallery(group,edition,true)};
$('gLink').onclick=()=>openCell(edition);
let task=0,agent=1,end=180,clock=180,raf=null,run=false;
const grid=mountLeaderboard();
const colors=['#be512d','#214dda','#8647ad','#087d7d','#aa6f0b','#b43a70','#187092','#47546f','#558128','#a03e36','#5d45d0'];
const strokes=['','', '10 4','6 3','2 4','11 4 3 4','7 3 2 3','12 4 2 4','4 4','9 3 1 3 1 3','5 3 1 3'];
const tag=['训练加速比','训练加速比','PSNR 增益','渲染加速比','渲染加速比','高斯数量压缩比','推理加速比','显存压缩比'];
const getCells=()=>cells.slice(task*stride,task*stride+stride),rows=()=>one(task,agent).steps;
function trial(e){
 const t=Math.floor(e.t*60);
 return (e.extra?tr('Resumed ','续跑 '):'')+Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
}
const info=e=>tr(EN.captions,annotations)[task*stride+agent]?.[(e.extra?'r':'')+e.n];
let geo=null,highlight=-1;
function sym(i,x,y,r){
 const d=r*.9,shapes=['<rect x="'+(x-d)+'" y="'+(y-d)+'" width="'+(2*d)+'" height="'+(2*d)+'"/>','<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>','<path d="M'+x+' '+(y-r*1.3)+'l'+r*1.15+' '+r*1.3+' -'+r*1.15+' '+r*1.3+' -'+r*1.15+' -'+r*1.3+'Z"/>','<path d="M'+x+' '+(y-1.25*r)+'l'+r*1.16+' '+r*2.05+'h-'+r*2.32+'Z"/>','<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="var(--paper)" stroke="'+colors[i]+'" stroke-width="2"/>','<path d="M'+x+' '+(y+1.25*r)+'l'+r*1.16+' -'+r*2.05+'h-'+r*2.32+'Z"/>'];
 shapes.push('<path d="M'+(x-r)+' '+y+'h'+(r*2)+'M'+x+' '+(y-r)+'v'+(r*2)+'" stroke="'+colors[i]+'" stroke-width="2.4" stroke-linecap="round"/>');
 shapes.push('<path d="M'+(x-d)+' '+(y-d)+'l'+2*d+' '+2*d+'m0 -'+2*d+'l-'+2*d+' '+2*d+'" fill="none" stroke="'+colors[i]+'" stroke-width="2" stroke-linecap="round"/>');
 shapes.push('<rect x="'+(x-d)+'" y="'+(y-d)+'" width="'+2*d+'" height="'+2*d+'" fill="var(--paper)" stroke="'+colors[i]+'" stroke-width="2"/>');
 shapes.push('<path d="M'+(x-r)+' '+y+'l'+(.5*r)+' '+(-r)+'h'+r+'l'+(.5*r)+' '+r+' '+(-.5*r)+' '+r+'h'+(-r)+'Z"/>');
 shapes.push('<path d="M'+x+' '+(y-1.3*r)+'l'+(1.2*r)+' '+(1.3*r)+' -'+(1.2*r)+' '+(1.3*r)+' -'+(1.2*r)+' -'+(1.3*r)+'Z" fill="var(--paper)" stroke="'+colors[i]+'" stroke-width="1.8"/>');
 return '<g fill="'+colors[i]+'">'+shapes[i]+'</g>'
}
function trackButton(){
 transport('run',run?'pause':clock>=end-.5||clock===0?'replay':'play')
}
function pause(){cancelAnimationFrame(raf);run=false;trackButton()}
function seekT(v){clock=Math.max(0,Math.min(end,v));pause();paint()}
function draw(now){
 const svg=$('graph'),w=svg.clientWidth,h=svg.clientHeight,mobile=w<=650,small=w<970;
 const data=getCells(),ys=data.map(c=>c.steps.filter(e=>e.state==='ok')),peak=Math.max(...ys.flat().map(e=>e.v));
 const restarts=data.flatMap((c,j)=>(c.splits||[c.split]).filter(Boolean).map(t=>({t,j}))).sort((a,b)=>a.t-b.t);
 const left=task===2?43:41,right=w-(mobile?11:small?221:276),top=restarts.length?28:15,bottom=h-43;
 const pitch=[.05,.1,.15,.2,.25,.4,.5,1,1.5,2,3,4,5,10].find(v=>v*5>=peak)||10,hi=Math.ceil(peak/pitch)*pitch;
 const low=Math.min(0,...ys.flat().map(e=>e.v));
 const X=t=>left+(right-left)*t/end,Y=v=>bottom-(bottom-top)*(v-low)/(hi-low),fx=X(now);
 geo={left,right,top,bottom,w,h,X,Y};let html='';
 const text=(x,y,t,a='start',cl='scale')=>'<text class="'+cl+'" x="'+x+'" y="'+y+'" text-anchor="'+a+'">'+t+'</text>';
 for(let j=0;j<=Math.round(hi/pitch);j++){
  const v=j*pitch,y=Y(v);
  html+='<path stroke="'+(j?'#e2e6ec':'#b2bdc9')+'" d="M'+left+' '+y+'H'+right+'"/>'+text(left-8,y+4,task===2?v.toFixed(1):(+v.toFixed(2))+'×','end')
 }
 const step=hours[task]*10*(mobile?2:1);
 for(let t=0;t<=end;t+=step){
  if(t>0&&(end-t)*(right-left)/end<68)continue;
  html+=text(X(t),bottom+28,t,t?'middle':'start')
 }
 html+=text(right,bottom+28,end+tr(' min',' 分钟'),'end');
 // Reserve a separate strip for nearby resumptions without moving the time markers.
 const slot=Math.min(124,(right-left)/Math.max(1,restarts.length));
 let next=left+slot/2;
 for(const [n,{t,j}] of restarts.entries()){
  const x=X(t),labelX=Math.max(next,Math.min(x,right-slot*(restarts.length-n-.5)));
  next=labelX+slot;
  html+='<path stroke="#a9ada9" stroke-dasharray="3 3" d="M'+x+' 19V'+bottom+'"/>'+
   text(labelX,12,(j===3?'Neon':short[j])+tr(' resumed',' 续跑'),'middle','scale restart')
 }
 if(now<end)html+='<path d="M'+fx+' '+top+'V'+bottom+'" stroke="#707b75" stroke-dasharray="2 3"/>';
 let labels=[];
 for(let i=0;i<stride;i++){
  let b=null,points='',path='';
  for(const e of ys[i]){
   if(e.t>now+.00001)break;
   if(b&&e.v<=b.v)continue;
   let x=X(e.t),y=Y(e.v);path+=b?'H'+x+'V'+y:'M'+x+' '+y;
   points+=sym(i,x,y,mobile?2.35:3.1);b=e
  }
  const y=b?Y(b.v):bottom,stopX=Math.min(fx,X(Math.max(hours[task]*60,data[i].steps.at(-1).t)));
  labels.push({i,b,y,ey:y,stopX});
  if(!b)continue;
  path+='H'+stopX;
  html+='<g class="curve" data-id="'+i+'"><path stroke="'+colors[i]+'" fill="none" stroke-width="2.4" stroke-dasharray="'+strokes[i]+'" d="'+path+'"/>'+points+sym(i,stopX,y,4.5)+'<path stroke="transparent" fill="none" stroke-width="12" d="'+path+'"/></g>'
 }
 const score=b=>b?show(b.v,task,false):'—';
 if(!mobile){
  const gap=Math.min(small?29:32,(bottom-top)/(stride-1)),ordered=[...labels].sort((a,b)=>a.y-b.y);
  for(let n=1;n<stride;n++)ordered[n].ey=Math.max(ordered[n].y,ordered[n-1].ey+gap);
  ordered.at(-1).ey=Math.min(bottom,ordered.at(-1).ey);
  for(let n=ordered.length-2;n>=0;n--)ordered[n].ey=Math.min(ordered[n].ey,ordered[n+1].ey-gap);
  for(const {i,b,y,ey,stopX}of labels){
   const a=right+(small?28:39);
   html+='<g class="tag" data-id="'+i+'" style="color:'+colors[i]+'">';
   if(b)html+='<path d="M'+(stopX+5)+' '+y+'H'+(right+6)+'L'+(a-5)+' '+ey+'" stroke="'+colors[i]+'" stroke-width="1" fill="none" opacity=".5"/>';
   html+='<rect x="'+a+'" y="'+(ey-14)+'" width="'+(w-a)+'" height="28" fill="transparent"/>'+sym(i,a+4,ey,4.4)+text(a+18,ey+5,small?short[i]:names[i],'start','name')+text(w-3,ey+5,score(b),'end','rank')+'</g>'
  }
 }
 svg.innerHTML=html;
 $('chartLegend').innerHTML=mobile?labels.map(({i,b})=>'<button data-id="'+i+'" style="color:'+colors[i]+'"><svg viewBox="0 0 14 14">'+sym(i,7,7,5)+'</svg>'+short[i]+'<strong>'+score(b)+'</strong></button>').join(''):'';
 focusLines(highlight);
}
function focusLines(i){
 highlight=i;
 for(const n of $('graph').querySelectorAll('.curve,.tag'))n.style.opacity=i<0||+n.dataset.id===i?'1':'.32'
}
function details(){
 const a=one(task,agent),arr=a.steps,first=arr.find(e=>e.state==='ok'),count=t=>arr.filter(e=>e.state===t).length;
 const index=task*stride+agent,full=count('ok')+count('fail');
 $('detailName').textContent=names[agent]+tr('  ·  Dev','　开发集');
 const total=(n,label)=>n+' '+label+(n===1?'':'s');
 $('count').textContent=tr(total(arr.length,'request')+'  ·  '+total(full,'scored evaluation')+'  ·  '+count('ok')+' passed',
  arr.length+' 次请求　·　'+full+' 次获得评分　·　'+count('ok')+' 次通过');
 const test=show(a.test,task);
 const mean=tr(a.mean.replace('s/景','s/scene').replace('ms/帧','ms/frame')
   .replace(/([0-9.]+) 万点/,(_,n)=>Math.round(+n*10000).toLocaleString('en-US')+' Gaussians').replace('，',' · '),a.mean);
 const gap=tr(' ','　');
 $('methodCard').innerHTML='<div class="split"><h4>'+tr('Hidden test','隐藏集')+gap+(a.passTest?test:'<span class="failedValue">'+test+'</span>')+'</h4><small>'+mean+
  '</small></div><small>'+tr('Seeds 1 / 2 / 3','种子 1 / 2 / 3')+gap+a.seeds.map(v=>show(v,task,false)).join(gap)+(task===2?' dB':'')+
  '</small><p>'+tr(EN.notes[index],a.note)+'</p>'+(a.archived?'<small>'+tr('Archived submission · Three seeds rescored under the current thresholds.','历史提交 · 三种子按当前阈值重新核算。')+'</small>':'')+(a.passTest?'':'<p class="loss">'+tr(EN.why[index],a.why)+'</p>')+
  '<small>ΔPSNR '+sign(a.diff[0])+' dB'+gap+'ΔSSIM '+sign(a.diff[1],4)+gap+'ΔLPIPS '+sign(a.diff[2],4)+'</small>';
 $('milestones').replaceChildren();
 for(const e of arr.filter(e=>e===first||e.nom||!!info(e))){
  const b=document.createElement('button');b.textContent=trial(e)+(e.nom?tr(' Selected',' 提名'):e===first?tr(' First pass',' 首次通过'):e.state==='fail'?tr(' Failed',' 未过线'):'');b.dataset.stamp=e.t;b.onclick=()=>seekT(e.t);$('milestones').append(b)
 }
 for(const [i,b]of Array.from($('people').children).entries())b.setAttribute('aria-pressed',i===agent);
 for(const b of document.querySelectorAll('[data-cell]'))b.setAttribute('aria-pressed',+b.dataset.cell===task*stride+agent&&$('recordDetail').open)
}
function receipt(){
 const e=clock===end?rows().find(a=>a.nom):rows().filter(a=>a.t<=clock+.00001).at(-1);
 $('back').disabled=!rows().some(a=>a.t<(e?.t??clock)-.00001);$('ahead').disabled=!rows().some(a=>a.t>(e?.t??clock)+.00001);
 document.querySelectorAll('[data-stamp]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.stamp===e?.t));
 if(!e){$('receipt').textContent=tr('No evaluation yet.','尚无评测回执');return}
 let extra=info(e)||'';
 if(!extra&&e.state==='fail')extra=e.lost.map(([s,k])=>{
  const metric=({time_budget:'time limit',psnr_guard:'PSNR floor',minimum_ratio:'minimum ratio'})[k]||k.toUpperCase();
  const scene=s==='单景'?'One scene':s==='All'?'Overall':s;
  return tr(scene+' missed the '+metric+(k==='time_budget'||k==='psnr_guard'||k==='minimum_ratio'?'':' threshold'),s+' '+k.toUpperCase()+' 未达标')
 }).join(tr(' · ','，'));
 const st=e.stat,status=tr({ok:'Passed',diag:'Single-scene diagnostic',unfinished:'No result before deadline',err:'Execution error',fail:'Failed constraints'},
   {ok:'合格',diag:'单景诊断',unfinished:'截止前未完成',err:'执行异常',fail:'未过线'})[e.state];
 const value=task===7?st.peak_GiB?.toFixed(3)+tr(' GiB peak',' GiB 峰值'):task===5?Math.round(st.gaussians).toLocaleString('en-US')+tr(' Gaussians/scene',' 点 / 景'):
  task===2?st.psnr?.toFixed(3)+tr(' dB mean PSNR',' dB 平均 PSNR'):[3,4].includes(task)?st.ms_per_frame?.toFixed(3)+tr(' ms/frame',' ms / 帧'):st.seconds?.toFixed(2)+tr(' s/scene',' s / 景');
 const gap=tr(' ','　');
 $('receipt').innerHTML='<p>'+trial(e)+gap+status+(e.v!=null?gap+show(e.v,task)+gap+value:'')+'</p>'+(extra?'<small>'+extra+'</small>':'')
}
function paint(){
 draw(clock);const t=Math.floor(clock*60);$('timeText').textContent=Math.floor(t/60)+tr(' min ',' 分 ')+String(t%60).padStart(2,'0')+tr(' s',' 秒');
 progress('scrub',clock,$('timeText').textContent);
 if($('recordDetail').open)receipt()
}
function taskLabels(){
 const k=task;
 $('budget').textContent='RTX 4090  ·  '+hours[k]+tr(' h',' 小时');
 $('meta').textContent=tr(EN.tags[k]+(k===2?' (dB)':'')+'  ·  Best passing score'+
   (k===2?'  ·  Downtime and evaluation credits excluded':k===1?'  ·  Neon received about 72 extra minutes':k===6||k===0?'  ·  Downtime excluded':''),
   tag[k]+(k===2?'（dB）':'')+'　·　开发集最佳合格成绩'+(k===2?'　·　已扣除停机与评测补时':k===1?'　·　Neon 含约 72 分钟补时':k===6||k===0?'　·　已扣除中断间隔':''));
 trackButton()
}
function choose(k,j=G[k].initial%stride){
 pause();task=k;agent=j;highlight=-1;$('task').value=k;
 end=Math.max(hours[k]*60,...getCells().map(c=>Math.ceil(c.steps.at(-1).t)));$('scrub').max=end;
 taskLabels();
 details();seekT(end)
}
function openAgent(j){
 agent=j;$('recordDetail').open=true;details();receipt()
}
function openCell(i){
 stopVid();choose(Math.floor(i/stride),i%stride);openAgent(i%stride);
 $('recordDetail').scrollIntoView({block:'center',behavior:reduced?'instant':'smooth'});
 $('summary').focus({preventScroll:true})
}
$('recordDetail').ontoggle=()=>{details();if($('recordDetail').open)receipt()};
$('people').innerHTML=names.map((n,i)=>'<button data-id="'+i+'"><i style="background:'+colors[i]+'"></i>'+n+'</button>').join('');
for(const key of ['graph','chartLegend','people']){
 const el=$(key);
 el.onclick=e=>{
  const a=e.target.closest('[data-id]');
  if(a){openAgent(+a.dataset.id);if(key==='graph'&&!a.classList.contains('tag')){const t=(e.clientX-el.getBoundingClientRect().left-geo.left)*end/(geo.right-geo.left);const p=rows().filter(x=>x.state==='ok').sort((a,b)=>Math.abs(a.t-t)-Math.abs(b.t-t))[0];if(p&&Math.abs(p.t-t)<end*.01)seekT(p.t)}return}
  if(key==='graph')seekT((e.clientX-el.getBoundingClientRect().left-geo.left)*end/(geo.right-geo.left))
 };
 el.onpointermove=e=>{const i=e.target.closest('[data-id]');focusLines(i?+i.dataset.id:-1)};
 el.onpointerleave=()=>focusLines(-1)
}
$('task').innerHTML=tasks.map((n,i)=>option(i,n)).join('');
$('task').onchange=e=>choose(+e.target.value,agent);
const pointTime=()=>clock===end?rows().find(e=>e.nom).t:clock;
$('back').onclick=()=>seekT(rows().filter(x=>x.t<pointTime()-.00001).at(-1)?.t??0);
$('ahead').onclick=()=>seekT(rows().find(x=>x.t>pointTime()+.00001)?.t??end);
$('scrub').oninput=e=>seekT(+e.target.value);
$('run').onclick=()=>{
 if(run){pause();return}
 if(clock>=end-.5)clock=0;
 let t0=performance.now()-clock*16000/end;run=true;trackButton();stopVid();focusLines(-1);
 let last=0;
 function frame(t){
  if(!run)return;
  clock=Math.min(end,Math.max(0,(t-t0)*end/16000));
  if(t-last>=55||clock>=end){paint();last=t}
  if(clock===end)pause();else raf=requestAnimationFrame(frame)
 }
 raf=requestAnimationFrame(frame)
};
window.addEventListener('resize',()=>paint());
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopVid();if(run)pause()}else if(galleryVisible&&videoIntent&&!still)playVid()});
let videoIntent=!reduced;
new IntersectionObserver(([entry])=>{
 galleryVisible=entry.intersectionRatio>=.24;
 if(galleryVisible){
  if(!token)gallery(group,edition);
  else if(videoIntent&&!still)playVid()
 }else if(live)stopVid();
},{threshold:[0,.24]}).observe(document.querySelector('#gallery .example'));
$('gTabs').addEventListener('keydown',e=>{
 if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
 e.preventDefault();
 const k=e.key==='Home'?0:e.key==='End'?7:(group+(e.key==='ArrowLeft'?-1:1)+8)%8;
 const el=$('gTabs').children[k];el.click();el.focus({preventScroll:true});
});
const mobileNav=matchMedia('(max-width:1019px)');
const sections=['track','case'].map(id=>({
  nav:$(id+'Nav'),toggle:$(id+'MenuToggle'),panel:$(id+'Menu')
}));
function disclose(active){
 for(const item of sections){
   item.toggle.setAttribute('aria-expanded',item===active);
   item.panel.hidden=item!==active
 }
}
function menu(on){
 $('menu').setAttribute('aria-expanded',on);
 $('top').classList.toggle('expanded',on);
 disclose(on && mobileNav.matches ? sections.find(item=>item.nav.classList.contains('active'))||sections[0] : null)
}
$('menu').onclick=()=>menu($('menu').getAttribute('aria-expanded')!=='true');
for(const item of sections){
 item.toggle.onclick=()=>disclose(item.panel.hidden ? item : null);
 item.nav.addEventListener('keydown',e=>{
    if(!['ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();
    const items=[...item.panel.querySelectorAll('a')],i=items.indexOf(document.activeElement);
    disclose(item);
    const next=e.key==='ArrowDown'?i+1:(i<0?items.length:i)-1;
    items[(next+items.length)%items.length].focus()
 })
}
$('top').addEventListener('click',e=>{if(e.target.closest('a'))menu(false)});
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape')return;
 const open=sections.find(item=>!item.panel.hidden);
 if(open){
   disclose(null);open.toggle.focus()
 }else if($('top').classList.contains('expanded')){
   menu(false);$('menu').focus()
 }
});
for(const event of ['pointerdown','focusin'])document.addEventListener(event,e=>{
 if(!$('nav').contains(e.target) && !$('menu').contains(e.target))menu(false);
 else if(!mobileNav.matches && sections.some(item=>!item.panel.hidden && !item.nav.contains(e.target)))disclose(null)
});
mobileNav.addEventListener('change',()=>menu(false));
const links=[document.querySelector('#top .brand-link'),...$('nav').querySelectorAll('a[href^="#"]:not([data-study])')];
links.splice(links.findIndex(a=>a.hash==='#research-projects'),0,document.querySelector('.hero-links .secondary'));
let index=-1;
function scrollmark(){
 $('top').classList.toggle('onPaper',$('overview').getBoundingClientRect().bottom<=$('top').offsetHeight+10);

 // A compact section may fit entirely within the top third of a tall viewport.
 const line=Math.min(innerHeight*.33,$('top').offsetHeight+110);
 let n=links.reduce((acc,link,i)=>$(link.hash.slice(1)).getBoundingClientRect().top<line?i:acc,0);
 const bottom=scrollY+innerHeight>=document.documentElement.scrollHeight-3;
 if(bottom){
    const requested=links.findIndex(a=>a.hash===location.hash);
    n=requested>=0 && $(links[requested].hash.slice(1)).getBoundingClientRect().top>=0?requested:links.length-1
 }
 if(n===index)return;
 index=n;
 for(const item of sections)item.nav.classList.toggle('active',item.panel.contains(links[index]) || (item.nav.id==='caseNav' && links[index].hash==='#open-research'));
 links.forEach((link,i)=>{if(i===index)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current')});
}
window.addEventListener('scroll',scrollmark,{passive:true});
window.addEventListener('hashchange',scrollmark);
new ResizeObserver(scrollmark).observe($('findings'));
scrollmark();
document.querySelectorAll('[data-example]').forEach(el=>el.onclick=()=>{
  openCell(+el.dataset.example);
  if(el.dataset.trial)seekT(rows().find(e=>e.n===+el.dataset.trial).t)
});
function initial(){
  grid();choose(0,1);
  roster(0);
  $('gAgent').value=1;$('gTabs').firstElementChild.setAttribute('aria-pressed',true);
  galleryLabels();
  if(new URL(location.href).searchParams.get('lang')==='zh'){zh=true;localize()}
}
initial();


/* Every stage compares agents on a single task. Only the selected code has a Test result. */
(function evidence(){
 const {total,byTask,study}=FINDINGS;
 const goalAgent=$('goalAgent');
 const rankTask=$('rankTask'),rankAgent=$('rankAgent'),scope=$('pairScope');
 let k=5,j=byTask[k].leaders[2],chosen=names.indexOf('GPT-6.3 Astra');
 const setChoices=(el,options,id)=>{
  el.replaceChildren(...options.map((s,i)=>new Option(s,i)));
  el.value=String(id);
 };
 function pairedChart(){
  const d=study.paired[chosen];
  // One distinguishing technique from each archived solution, linked to its full method.
  const tactics=tr([
   ['INT8 attention','5-bit weights'],
   ['Reuse matching queries','Unpack weights in blocks'],
   ['Reuse image tokens','Stream views in groups'],
   ['Sample intermediate tokens','6-bit weights'],
   ['Compile model blocks','Chunk token updates'],
   ['Skip duplicate encoding','Reuse BF16 storage'],
   ['Skip unused depth output','6-bit weights'],
   ['Tune matrix kernels','Chunk activations'],
   ['Replay CUDA graphs','Stage tokens on CPU'],
   ['Filter by opacity','Reduce FP32 copies'],
   ['Compile Transformer blocks','Chunk Gaussian decoding']
  ],[
   ['INT8 注意力','5 bit 权重量化'],
   ['复用重复查询','分块解包量化权重'],
   ['复用图像 token','按视角分组执行'],
   ['中间层棋盘格采样','6 bit 权重量化'],
   ['分段编译模型','分块更新 token'],
   ['跳过重复编码','复用 BF16 缓冲'],
   ['跳过无用的深度分支','6 bit 权重量化'],
   ['按尺寸选择矩阵算子','分块处理激活值'],
   ['重放 CUDA Graph','在主机暂存 token'],
   ['提前筛去透明点','减少 FP32 副本'],
   ['编译 Transformer 块','分块解码高斯']
  ])[chosen];
  $('viewSpeed').textContent=tr('Speed · ','速度版 · ')+tactics[0]+' ↗';
  $('viewMemory').textContent=tr('Memory · ','显存版 · ')+tactics[1]+' ↗';
  const groups=tr(['Mean time','Peak GPU memory'],['平均耗时','峰值显存']);
  const routes=tr(['Speed goal','Memory goal'],['速度版','显存版']);
  const counts=[d.faster,d.smaller],units=[' s',' GiB'];
  $('goalPlot').innerHTML=groups.map((label,n)=>{
   const v=[d.speed[n],d.memory[n]],max=Math.max(...v);
   const pair=counts[n]+'/'+d.pairs+tr(n?' lower':' faster',n?' 次更省':' 次更快');
   return '<div class="goalMetric"><div><strong>'+label+'</strong><span>'+pair+'</span></div>'+
    v.map((value,i)=>'<div class="goalRow '+(i?'lean':'fast')+'"><span>'+routes[i]+'</span><i style="--w:'+(100*value/max)+'%"></i><b>'+value.toFixed(2)+units[n]+'</b></div>').join('')+'</div>'
  }).join('');
 }
 function trialChart(){
  const head=tr(['Time','Steps','Speedup','Quality'],['时间','训练步数','加速比','画质']);
  const row=items=>items.map(x=>'<span>'+x+'</span>').join('');
  const rows=study.example.map(([id,count,ratio,status])=>{
   const pass=status==='ok';
   const result=pass?tr('Passed','达标'):id===9?'PSNR':'SSIM, LPIPS';
   return '<div class="'+(pass?'pass':'miss')+'">'+row([trial(one(0,1).steps.find(e=>e.n===id)),count.toLocaleString('en-US'),ratio.toFixed(2)+'×',result])+'</div>'
  });
  $('trialPath').innerHTML='<div>'+row(head)+'</div>'+rows.join('');
  const levels=tr(['Passed and ≥2× per seed','Also better on all mean quality metrics','Both goals on every scene'],
                  ['达标且每个种子平均加速 ≥2×','其中三项平均画质指标均改善','其中每个场景都加速 ≥2× 且三项均改善']);
  $('qualityBars').innerHTML=[study.doubled,study.joint,study.every].map((n,i)=>
    '<div><span>'+levels[i]+'</span><b>'+n+' / '+total.speed_runs+'</b><i style="--w:'+(100*n/total.speed_runs)+'%"></i></div>').join('')
 }
 function rankChart(){
  const root=$('rankMap'),w=root.clientWidth;
  if(!w)return;
  const compact=w<465,model=one(k,j),data=byTask[k],h=compact?162:188;
  const labels=tr(['First Dev pass','Selected Dev','Hidden test'],['首次达标','开发集提名','隐藏集']);
  const vals=[data.first[j],nominated(model).v,model.test];
  const values=vals.map((v,i)=>'<div'+(i===2&&!model.passTest?' class="miss"':'')+'><span>'+labels[i]+'</span><b>'+show(v,k,false)+'</b></div>').join('');
  const scaleX=i=>(i+.5)*w/3;
  const scaleY=rank=>18+(rank-1)*(h-36)/(stride-1);
  const background=[],current=[];
  for(const [id,positions] of data.ranks.entries()){
   const selected=id===j;
   const xs=positions.map((_,i)=>scaleX(i)),ys=positions.map(scaleY);
   const line=(i)=>{
    const start=xs[i],end=xs[i+1],p=(end-start)*.43;
    return 'M'+start+' '+ys[i]+'C'+(start+p)+' '+ys[i]+' '+(end-p)+' '+ys[i+1]+' '+end+' '+ys[i+1]
   };
   const path=line(0)+line(1);
   let g='<g class="slope'+(selected?' selected':'')+'" data-line="'+id+'"><title>'+names[id]+' · '+positions.join(' → ')+'</title>';
   g+='<path class="connector" d="'+path+'"/>';
   if(!selected)g+='<path d="'+path+'" class="pickLine"/>';
   for(let i=0;i<3;i++){
    if(selected){
     const rectWidth=positions[i]%1?43:34;
     g+='<rect x="'+(xs[i]-rectWidth/2)+'" y="'+(ys[i]-12)+'" width="'+rectWidth+'" height="24" rx="6"/>';
     g+='<text x="'+xs[i]+'" y="'+(ys[i]+4.5)+'" text-anchor="middle">#'+positions[i]+'</text>'
    }else g+='<circle cx="'+xs[i]+'" cy="'+ys[i]+'" r="3.2"/>'
   }
   (selected?current:background).push(g+'</g>')
  }
  const description=names[j]+' · '+tasks[k]+'. '+labels.map((s,i)=>s+' #'+data.ranks[j][i]+', '+show(vals[i],k)).join('. ');
  const note=!model.passTest?tr('Missed a test constraint','隐藏集未过约束'):tr('Rank among '+stride+' agents','在 '+stride+' 个 Agent 中的排名');
  root.innerHTML='<div class="rankValues">'+values+'</div><svg width="100%" height="'+h+'" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+description+'">'+background.join('')+current.join('')+'</svg>';
  $('rankKey').textContent=note+(k===2?' · ΔPSNR (dB)':'');
  $('rankKey').classList.toggle('miss',!model.passTest);
  $('openFinding').setAttribute('aria-label',tr('View trajectory','查看优化轨迹')+' · '+names[j]+' · '+tasks[k])
 }
 function counts(){
  const subset=scope.value;
  const fmt=([a,b])=>a+' / '+b;
  const bars=(kind,draw)=>byTask.map((d,i)=>{
   const [n,den]=draw(d);
   const band=Array.from({length:den},(_,ix)=>'<i'+(ix<n?' class="hit"':'')+'></i>').join('');
   return '<div><span>'+tasks[i]+'</span><span class="'+kind+'" aria-hidden="true">'+band+'</span><b>'+fmt([n,den])+'</b></div>'
  }).join('');
  $('rejectedRows').innerHTML=bars('checksDots',d=>[d.higher,stride]);
  $('checksTally').textContent=fmt([total.higher,total.runs]);
  $('transferRows').innerHTML=bars('orderBars',d=>d[subset]);
  const [n,den]=total[subset];
  $('pairRate').textContent=(100*n/den).toFixed(1)+'%';
  $('pairSummary').textContent=fmt([n,den])+tr(' pairs agree',' 对保持同序')
 }
 function refresh(){
  setChoices(goalAgent,names,chosen);
  setChoices($('qualityAgent'),names,qualityID);
  pairedChart();trialChart();workChart();qualityChart();
  setChoices(rankTask,tasks,k);
  setChoices(rankAgent,names,j);
  rankChart();counts()
 }
 const topics=[...$('mainPanels').querySelectorAll('.findingToggle')];
 let qualityID=names.indexOf('GPT-6.3 Astra');
 function workChart(){
  const {steps,seconds}=study.freeTime;
  const metrics=tr(['Training steps','Mean time per scene'],['训练步数','平均每景用时']);
  const codes=tr(['Baseline','Optimized'],['原版','优化版']);
  $('workPlot').innerHTML=[steps,seconds].map((values,m)=>
   '<div class="goalMetric"><strong>'+metrics[m]+'</strong>'+values.map((v,i)=>
    '<div class="goalRow '+(i?'fast':'base')+'"><span>'+codes[i]+'</span><i style="--w:'+(100*v/values[0])+'%"></i><b>'+
    (m?v.toFixed(2)+' s':v.toLocaleString('en-US'))+'</b></div>').join('')+'</div>').join('')
 }
 function qualityChart(){
  const plot=$('speedPlot'),w=plot.clientWidth;
  if(!w)return;
  const i=qualityID,c=one(0,i);
  $('qualitySpeed').textContent=c.test.toFixed(2)+'×';
  $('qualityDeltas').innerHTML=['PSNR ↑','SSIM ↑','LPIPS ↓'].map((metric,k)=>{
   const delta=c.diff[k],v=delta*(k===2?-1:1);
   return '<div><dt>'+metric+'</dt><dd class="'+(v>0?'gain':v<0?'loss':'')+'">'+
     sign(delta,k===0?3:4)+(k===0?' dB':'')+'</dd></div>'
  }).join('');
  const left=43,right=w-14,top=26,bottom=176,h=228;
  const x=v=>left+(right-left)*Math.log(v)/Math.log(18);
  const y=v=>top+(bottom-top)*(.16-v)/.20;
  const xs=w<370?[1,2,4,8,16]:[1,1.5,2,3,5,8,12,16];
  const speedAxis=tr('Training speedup (log scale)','训练加速比（对数轴）');
  const label=(x,y,t,anchor='middle',klass='')=>'<text text-anchor="'+anchor+'" class="'+klass+'" x="'+x+'" y="'+y+'">'+t+'</text>';
  let svg=label(left,12,'ΔPSNR (dB)','start')+label((left+right)/2,222,speedAxis);
  for(const tick of xs){
   svg+='<path d="M'+x(tick)+' '+top+'V'+bottom+'" stroke-dasharray="2 3"/>'+label(x(tick),bottom+18,tick+'×')
  }
  for(const tick of [-.04,0,.04,.08,.12,.16]){
   svg+='<path class="'+(tick===0?'zero':'')+'" d="M'+left+' '+y(tick)+'H'+right+'"/>'+label(left-7,y(tick)+4,tick===0?'0':sign(tick,2),'end')
  }
  const desc=names[i]+' · '+show(c.test,0)+' · ΔPSNR '+sign(c.diff[0])+' dB';
  for(const id of [...names.keys()].filter(k=>k!==i).concat(i)){
   const item=one(0,id),cx=x(item.test),cy=y(item.diff[0]),sel=id===i;
   svg+='<g data-dot="'+id+'" class="'+(sel?'chosen':'')+'"><title>'+names[id]+' · '+show(item.test,0)+' · '+sign(item.diff[0])+' dB</title>';
   if(sel)svg+='<circle class="aura" cx="'+cx+'" cy="'+cy+'" r="10"/>';
   svg+='<circle cx="'+cx+'" cy="'+cy+'" r="'+(sel?5.6:4.2)+'"/></g>'
  }
  const side=x(c.test)>(left+right)/2?-1:1;
  svg+=label(x(c.test)+side*13,y(c.diff[0])+4,short[i],side===1?'start':'end','dotName');
  plot.innerHTML='<svg role="img" aria-label="'+desc+'" width="100%" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+svg+'</svg>'
 }
 function reveal(button){
  const open=button.getAttribute('aria-expanded')!=='true';
  for(const item of topics){
   const active=open && button===item;
   item.setAttribute('aria-expanded',String(active));
   $(item.getAttribute('aria-controls')).hidden=!active
  }
  $('findingBody').hidden=!open;
  if(!open)return;
  qualityChart();rankChart();
  // When the user clicks at the bottom of the hero, bring the evidence into view.
  const panel=$(button.getAttribute('aria-controls'));
  const main=panel.querySelector('.findingFeature').getBoundingClientRect();
  if(main.bottom>innerHeight-15 || button.getBoundingClientRect().top<$('top').offsetHeight)
   $('mainPanels').scrollIntoView({block:'start',behavior:reduced?'instant':'smooth'})
 }
 for(const button of topics)button.onclick=()=>reveal(button);
 $('findings').addEventListener('keydown',e=>{
  if(e.key!=='Escape'||$('findingBody').hidden)return;
  const active=topics.find(item=>item.getAttribute('aria-expanded')==='true');
  active.focus({preventScroll:true});reveal(active);
  if(active.getBoundingClientRect().top<$('top').offsetHeight)active.scrollIntoView({block:'start'})
 });
 $('qualityAgent').onchange=()=>{qualityID=+$('qualityAgent').value;qualityChart()};
 $('speedPlot').onclick=e=>{
  const target=e.target.closest('[data-dot]');
  if(target){qualityID=+target.dataset.dot;$('qualityAgent').value=String(qualityID);qualityChart()}
 };
 $('inspectQuality').onclick=()=>openCell(qualityID);
 new ResizeObserver(qualityChart).observe($('speedPlot'));
 $('rankEvidence').ontoggle=()=>{if($('rankEvidence').open)rankChart()};
 goalAgent.onchange=()=>{chosen=+goalAgent.value;pairedChart()};
 $('viewSpeed').onclick=()=>openCell(6*stride+chosen);
 $('viewMemory').onclick=()=>openCell(7*stride+chosen);
 rankTask.onchange=()=>{k=+rankTask.value;j=byTask[k].leaders[2];rankAgent.value=String(j);rankChart()};
 rankAgent.onchange=()=>{j=+rankAgent.value;rankChart()};
 $('rankMap').onclick=e=>{
  const p=e.target.closest('[data-line]');
  if(p){j=+p.dataset.line;rankAgent.value=String(j);rankChart()}
 };
 $('openFinding').onclick=()=>openCell(k*stride+j);
 scope.onchange=counts;
 document.addEventListener('benchlanguage',refresh);
 new ResizeObserver(rankChart).observe($('rankMap'));
 refresh()
})();

(function projectFilm(){
 const panel=$('benchFilm'),v=$('introFilm'),play=$('filmPlay'),range=$('filmSeek');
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
 const updateSound=filmAudio(v,$('filmSound'),tr);
 const assetURL=key=>'assets/film/'+key;
 function filmURL(key){
  const url=assetURL(key);
  return /^https?:$/.test(location.protocol)&&!url.startsWith('blob:') ? url+'?v=story60' : url;
 }
 const startBox=panel.getBoundingClientRect();
 let want=true,near=startBox.bottom>0&&startBox.top<innerHeight,position=0,language='',request=0,frame,attempt=0,loading=false;
 // A range-capable host streams directly. A simple file server that ignores
 // the probe returns the entire movie, which is seekable as a local Blob.
 const sources=new Map();
 function source(lang){
  if(!sources.has(lang)){
   const path=filmURL('intro-'+lang+'.mp4');
   const url=/^https?:$/.test(location.protocol)&&!path.startsWith('blob:')
    ?fetch(path,{headers:{Range:'bytes=0-0'}}).then(async res=>{
       if(res.status===200)return URL.createObjectURL(await res.blob());
       if(res.body)await res.body.cancel();
       return path
     }).catch(()=>path)
    :path;
   sources.set(lang,url)
  }
  return sources.get(lang)
 }
 const fmt=sec=>Math.floor(sec/60)+':'+String(Math.floor(sec)%60).padStart(2,'0');
 const active=()=>want&&!panel.hidden&&!document.hidden&&!$('directoryPage')?.open&&(near||document.fullscreenElement===panel);
 function refresh(){
  const on=!v.paused;
  panel.classList.toggle('isPlaying',on);
  const msg=on?tr('Pause film','暂停短片'):tr('Play film','播放短片');
  updateSound();
  play.title=msg;
  play.setAttribute('aria-label',msg);
  $('filmSurface').title=msg
 }
 function tick(){
  cancelAnimationFrame(frame);
  if(v.readyState>=1&&!v.seeking){
   position=v.currentTime;
   range.value=position;
   range.style.setProperty('--progress',(position/v.duration*100)+'%');
   range.setAttribute('aria-valuetext',fmt(position));
   $('filmClock').textContent=fmt(position)
  }
  if(!v.paused)frame=requestAnimationFrame(tick)
 }
 function sync(){
  const id=++attempt;
  v.autoplay=!loading&&active();
  if(!v.autoplay){v.pause();refresh();return}
  if(v.paused)v.play().catch(e=>{
   if(id!==attempt||!active()||!v.paused)return;
   if(e.name==='NotAllowedError'&&!v.muted){v.muted=true;sync();return}
   panel.classList.add('needsPlay');refresh()
  })
 }
 async function load(){
  const lang=tr('en','zh');
  if(lang===language)return;
  if(v.readyState>=1&&!v.seeking)position=v.currentTime;
  language=lang;
  if(panel.hidden)return;
  const id=++request;
  const target=position;
  loading=true;++attempt;
  if(v.currentSrc)v.pause();
  v.poster=filmURL('poster-'+lang+'.webp');
  const src=await source(lang);
  if(id!==request)return;
  loading=false;
  v.dataset.lang=lang;
  v.onloadedmetadata=()=>{
   if(request!==id)return;
   range.max=v.duration;
   panel.querySelector('.filmDuration').textContent=' / '+fmt(v.duration);
   if(target>.03)v.currentTime=Math.min(target,v.duration-.01);
   tick()
  };
  v.onerror=()=>{
   if(id!==request)return;
   want=false;sources.delete(lang);panel.classList.add('needsPlay');refresh()
  };
  v.autoplay=active();v.src=src;
  v.load();refresh();sync()
 }
 function toggle(){
  want=v.paused;
  if(want){near=true;stopVid();pause()}
  if(v.error){language='';load()}else sync()
 }
 v.onplaying=()=>{panel.classList.remove('needsPlay');refresh();tick()};
 v.onpause=()=>{cancelAnimationFrame(frame);refresh()};
 v.onseeked=tick;
 play.onclick=$('filmSurface').onclick=toggle;
 range.oninput=()=>{
   if(v.readyState<1)return;
   position=Math.min(+range.value,v.duration-.01);
   v.currentTime=position;
   range.style.setProperty('--progress',position/v.duration*100+'%');
   $('filmClock').textContent=fmt(position)
 };
 $('filmFull').onclick=async()=>{
  if(document.fullscreenElement){await document.exitFullscreen();return}
  try{await panel.requestFullscreen();return}catch(_){}
  if(v.webkitEnterFullscreen){v.webkitEnterFullscreen();return}
  panel.classList.toggle('largeFilm')
 };
 panel.onkeydown=e=>{
  if(e.key==='Escape')panel.classList.remove('largeFilm');
  if(e.key===' '&&e.target===range){e.preventDefault();toggle()}
 };
 document.addEventListener('benchlanguage',load);
 document.addEventListener('visibilitychange',sync);
 document.addEventListener('directorychange',sync);
 document.addEventListener('fullscreenchange',sync);
 // A browser can drop a play() request while switching sources or restoring a tab.
 // Never restart after an explicit pause.
 v.addEventListener('canplay',()=>{if(active()&&v.paused)sync()});
 window.addEventListener('pageshow',sync);
 new IntersectionObserver(([entry])=>{
  near=entry.isIntersecting;sync()
 },{threshold:0}).observe(panel);
 load()
})();

/* Cost and performance of frozen submissions. Each node is a measured result.
   The line connects the efficient subset. Only the budget filter takes a running max. */
(function costChart(){
 const {data,marks,rates}=ECON;
 const plot=$('costPlot'),cap=$('budgetLimit'),entry=$('budgetUSD');
 const money=n=>'$'+n.toFixed(2),fixed=n=>n.toFixed(2),round=n=>Math.round(n*10)/10;
 const usd=i=>data[i].usd,cents=i=>Math.round(usd(i)*100),cost=i=>cents(i)/100;
 const score=i=>data[i][mode],efficient=i=>data[i]['best_'+mode];
 const full=names.map((v,i)=>i===4?'DeepSeek V4.1 Flash 1214':v);
 const labels=names.map((v,i)=>i===4?'DeepSeek 1214':v);
 const order=data.map((_,i)=>i).sort((a,b)=>cents(a)-cents(b));
 const high=()=>log?500:300,low=()=>log?2:0;
 const position=v=>log?Math.log(v/2)/Math.log(250):v/300;
 const dollars=t=>log?2*250**t:t*300;
 const ticks=small=>log?(small?[2,5,20,100,500]:[2,5,10,20,50,100,200,500]):
   small?[0,100,200,300]:[0,50,100,150,200,250,300];
 const ink='#101f3b',blue='#2158d2',muted='#5c6d87',guide='#dce5ef';
 const text=(x,y,str,size,anchor='start',color=ink,weight=475,extra='')=>
   '<text x="'+round(x)+'" y="'+round(y)+'" text-anchor="'+anchor+'" font-size="'+size+'" fill="'+color+'" font-weight="'+weight+'" '+extra+'>'+str+'</text>';
 const line=(x1,y1,x2,y2,color,extra='')=>'<path d="M'+round(x1)+' '+round(y1)+'L'+round(x2)+' '+round(y2)+'" stroke="'+color+'" fill="none" '+extra+'/>';
 const brand=i=>marks[DB.agents[i].provider].replaceAll('lobe-icons-','cost-'+i+'-');
 let mode='score',log=true,limit=200,selected=-1,filter=false,frame,layout;
 const leader=()=>order.filter(i=>efficient(i)&&cents(i)<=Math.round(limit*100)).at(-1)??-1;
 const activeScore=(i,k)=>mode==='strict'&&!one(k,i).passTest?0:data[i].points[k];
 const ctx=document.createElement('canvas').getContext('2d');
 function measure(t,size,weight){
  ctx.font=weight+' '+size+'px Inter, Arial, sans-serif';
  return Math.ceil(ctx.measureText(t).width)
 }
 // Measure both rows together. Reserve space for each point and for the line
 // between successive measurements before placing the provider marks.
 function place(pts,edges,w,l,b,fs,vs,logo){
  const small=w<620;
  const gap=small?6:10,half=small?17:fs+4,pad=small?4:7;
  const all=[],byID=i=>pts.find(p=>p.i===i);
  const labelGap=small?44:fs*2+20;
  const helium=byID(6).y-half-9;
  const neon=Math.min(byID(3).y-half,helium-labelGap);
  const astra=Math.min(byID(1).y-12,neon-labelGap);
  const cross=(a,b,d)=>a.l<b.r+d&&a.r>b.l-d&&a.t<b.b+d&&a.b>b.t-d;
  const near=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
  function touches(q){
   return edges.slice(1).some((v,k)=>{
     const a=edges[k],start=Math.max(q.l-3,a.x),end=Math.min(q.r+3,v.x);
     const y=x=>a.y+(x-a.x)*(v.y-a.y)/(v.x-a.x);
     return start<=end&&y(end)<q.b+4&&y(start)>q.t-4
   })
  }
  for(const p of [...pts].sort((a,b)=>Number(b.edge)-Number(a.edge)||b.s-a.s)){
   const extra=logo?logo+gap:0;
   const tw=Math.max(measure(p.name,fs,610),measure(p.value,vs,550))+2;
   const ww=extra+tw,options=[];
   function tryAt(x,y,penalty){
    const start=near(x,l-(small?3:8),w-3-ww);
    const q={l:start,r:start+ww,t:y-half,b:y+half,cy:y,tx:start+extra};
    if(q.t<(small?23:25)||q.b>b-7)return;
    if(pts.some(v=>v.x>q.l-v.r-4&&v.x<q.r+v.r+4&&v.y>q.t-v.r-3&&v.y<q.b+v.r+3))return;
    if(all.some(a=>cross(a,q,pad)))return;
    q.px=near(p.x,q.l,q.r);q.py=near(p.y,q.t+3,q.b-3);
    q.distance=Math.hypot(p.x-q.px,p.y-q.py);
    q.rank=penalty+q.distance*.84+Math.abs(x-start)*.6+(touches(q)?130:0);
    options.push(q)
   }
   const dx=small?13:19;
   const preferences={
    0:[1,0],1:[-1,-.35],2:[1,.6],3:[-1,-1.05],
    4:[1,1.5],5:[1,.1],6:[-1,-1.25],7:[1,1.1],8:[-1,-1.15]
   };
   const preferred={1:astra,3:neon,6:helium}[p.i];
   if(preferred!==undefined)tryAt(p.x-dx-ww,preferred,-96);
   if(p.i===4){
    tryAt(p.x+dx,p.y+half+9,-78);
    if(log&&!small)tryAt(p.x-ww*.45,p.y-half-22,-140);
    if(log&&small&&mode==='score')tryAt(l,p.y-half-59,-155)
   }
   if(p.i===7&&log&&!p.edge){
    tryAt(p.x+dx,p.y+half*.55,-96);
    if(small)tryAt(p.x+dx,p.y+half*1.65,-202)
   }
   if(p.i===0&&p.x+ww+dx<w)tryAt(p.x+dx,p.y,-100);
   // Sol and Carbon differ by less than a point with all tasks counted.
   // Label them on opposite sides, keeping both measured coordinates exact.
   if(p.i===2&&log&&mode==='score'){
    if(small)tryAt(p.x-ww-3,p.y+half+77,-208);
    else tryAt(p.x-dx-ww,p.y+half+44,-238)
   }
   if(p.i===8&&log&&mode==='score'){
    tryAt(p.x+dx,p.y+half*.63,-156);
    if(small)tryAt(w-ww-3,p.y+half+24,-255)
   }
   if(p.i===2&&p.x+ww+dx<w)tryAt(p.x+dx,p.y+half*.7,-84);
   // In portrait layout, stack the two right-hand callouts outside the cluster.
   if(p.i===0&&p.x+ww+dx>=w){
    tryAt(w-ww-4,p.y-half-21,-130);
    tryAt(w-ww-4,(byID(1).label?.cy??astra)-labelGap,-110)
   }
   if(p.i===2&&p.x+ww+dx>=w){
    tryAt(w-ww-5,Math.max(byID(6).y,p.y)+half+35,-170)
   }
   const [dir,mult]=preferences[p.i]||[1,0];
   for(const d of [dir,-dir]){
    const cost=d===dir?0:21;
    const x=d===1?p.x+dx:p.x-dx-ww;
    for(const t of [mult,0,-1,1,-1.5,1.5,-2,2,-2.8,2.8,-3.7,3.7,-5,5,-6,6,-8,8]){
     tryAt(x,p.y+t*half,cost+Math.abs(t-mult)*5.2)
    }
    for(const sign of [-1,1]){
     for(const m of [1.8,2.4,3.2,4.3,5.4,6.5,7.6,8.7]){
      for(const f of [.5,0,1])tryAt(p.x-f*ww,p.y+sign*m*half,9+Math.abs(mult-sign*m)*2);
     }
    }
   }
   if(!options.length)for(let y=26+half;y<b-half-6;y+=5)for(let x=l-8;x<w-ww;x+=10)tryAt(x,y,40);
   p.label=options.sort((a,b)=>a.rank-b.rank)[0];
   if(p.label)all.push(p.label)
  }
 }
 // A screen of dots follows the cost frontier, fading out as its spacing
 // opens up. It is clipped to the measured span and carries no extra samples.
 function screen(edges,b,small){
  const a=edges[0],z=edges.at(-1),path=edges.map((p,k)=>(k?'L':'M')+p.x+' '+p.y).join(' ');
  let out='<defs>'+
   '<linearGradient id="band"><stop stop-color="#049eab"/><stop offset=".5" stop-color="#078eca"/><stop offset="1" stop-color="#3552df"/></linearGradient>'+
   '<linearGradient id="mist" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#6ba7f5" stop-opacity=".24"/><stop offset=".58" stop-color="#7bc9f1" stop-opacity=".12"/><stop offset="1" stop-color="#e3fdff" stop-opacity="0"/></linearGradient>'+
   '<clipPath id="underCurve"><path d="'+path+' V'+b+'H'+a.x+'Z"/></clipPath></defs>';
  out+='<g clip-path="url(#underCurve)"><path d="'+path+' V'+b+'H'+a.x+'Z" fill="url(#mist)"/>';
  const rows=small?38:48;
  for(let k=1;k<rows;k++){
   const t=k/rows;
   const point=(x,y)=>round(x)+' '+round(y);
   const dd=edges.map((p,j)=>{
    const lift=Math.sin(Math.PI*t);
    const x=p.x+(p.x-a.x)/(z.x-a.x)*t*20;
    const y=p.y+(b-p.y)*t-Math.cos((p.x-a.x)/(z.x-a.x)*Math.PI*2+2*t)*lift*(small?10:28);
    return (j?'L':'M')+point(x,y)
   }).join(' ');
   out+='<path d="'+dd+'" stroke="url(#band)" fill="none" stroke-linecap="round" stroke-width="'+round((1-t)*1.7+.55)+'" stroke-opacity="'+(.38*(1-t)**1.3).toFixed(3)+'" stroke-dasharray=".05 '+(small?4:6.2)+'"/>'
  }
  out+='</g><path d="'+path+'" stroke="url(#band)" stroke-width="'+(small?2.5:3.3)+'" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
  return out
 }
 function graphic(w,h,standalone=false){
  const small=w<620,tiny=w<410,mid=w<994;
  const l=small?28:mid?40:48,r=w-(small?17:mid?32:57),b=h-(small?61:64),top=small?54:32;
  const x=v=>round(l+(r-l)*position(v)), y=v=>round(b-(b-top)*v/90);
  const fs=tiny?12.5:small?13.5:mid?14.5:standalone?17:16.5,vs=tiny?11.5:small?12:mid?13:standalone?15:14.5;
  const logo=tiny?17:small?19:mid?24:29;
  const pts=order.map(i=>({i,x:x(usd(i)),y:y(score(i)),s:score(i),edge:efficient(i),
    name:(small?short:mid?labels:full)[i],value:money(usd(i))+'  ·  '+fixed(score(i))}));
  for(const q of pts){
   const nearest=Math.min(...pts.filter(p=>p!==q).map(p=>Math.hypot(p.x-q.x,p.y-q.y)));
   q.hit=Math.min(11,nearest/2);
   q.r=Math.max(1.6,Math.min(small?5.7:7,q.hit-1));
  }
  const edges=pts.filter(q=>q.edge),axisSize=small?11.5:13.5;
  const heading=small?12:14.5;
  let out='<g font-family="Inter, Arial, sans-serif" style="font-variant-numeric:tabular-nums">';
  out+=text(l,16,tr(tiny?'Score':'Hidden-test score','隐藏集得分'),heading,'start','#425571',545);
  const legend=tr('Pareto frontier','帕累托前沿'),ll=r-measure(legend,heading,520)-13;
  out+=text(r,16,legend,heading,'end','#425571',500);
  out+=line(ll-31,11,ll,11,'#187ad1','stroke-width="2.6"');
  out+='<circle cx="'+(ll-15)+'" cy="11" r="5" fill="#187ad1" stroke="white" stroke-width="1.6"/>';
  for(const v of ticks(small)){
   out+=line(x(v),top,x(v),b,'#dde6f1','stroke-dasharray="2 5"');
   out+=text(x(v),b+23,'$'+v,axisSize,'middle',muted,445)
  }
  for(const v of [0,20,40,60,80]){
   out+=line(l,y(v),r,y(v),v?guide:'#adbed4');
   out+=text(l-(small?9:13),y(v)+4,v,axisSize,'end',muted,455);
  }
  out+=text(w/2,h-7,tr('Est. API cost for 8 tasks (USD'+(log?', log':'')+')','八题 API 估算成本（美元'+(log?'，对数':'')+'）'),heading,'middle','#425571',525);
  out+=screen(edges,b,small);
  if(!standalone){
   layout={l,r,w,h,b,x,y};
   out+='<g id="limitGuide" pointer-events="none"><path id="limitStem" stroke="#3b6ecc" stroke-width="1.35" stroke-dasharray="3 4" fill="none"/>'+
     '<circle id="limitPin" r="3.4" fill="white" stroke="'+blue+'" stroke-width="1.8"/></g>';
  }
  place(pts,edges,w,l,b,fs,vs,logo);
  for(const q of pts){
   const {x:cx,y:cy,label:a}=q;
   if(a&&q.i===0&&a.b<cy-54){
    const rail=round(Math.min(cx+12,a.r-7));
    out+='<path d="M'+cx+' '+cy+' L'+rail+' '+(cy-18)+'V'+(a.b+3)+'" fill="none" stroke="#8194b0" stroke-width="1.15"/>'
   }else if(a&&a.distance>(small?17:21))out+=line(cx,cy,a.px,a.py,'#91a5c1','stroke-width="1.2"')
  }
  const lettering='paint-order="stroke" stroke="#fff" stroke-opacity=".96" stroke-width="3.5" stroke-linejoin="round" letter-spacing="-.025em"';
  for(const q of pts){
   const {i,x:cx,y:cy,label:a,edge,r:rad}=q;
   const description=full[i]+' · '+money(usd(i))+' · '+fixed(q.s)+tr(' pts',' 分');
   const attr=standalone?'':' class="agentDot" role="button" id="pick'+i+'" data-agent="'+i+'" tabindex="0" aria-label="'+description+'" aria-pressed="false"';
   const fill=edge?(i===4||i===5?'#0498a7':'#2d58da'):'#7589a6';
   out+='<g'+attr+'><title>'+description+'</title>';
   if(!standalone){
    out+='<path class="cross" d="M'+l+' '+cy+'H'+cx+'V'+b+'" stroke="'+fill+'" stroke-dasharray="3 4" stroke-width="1.1" opacity="0" pointer-events="none" fill="none"/>';
    out+='<circle class="halo" pointer-events="none" cx="'+cx+'" cy="'+cy+'" r="'+(rad+8)+'" fill="'+fill+'" opacity="0"/>';
    out+='<circle cx="'+cx+'" cy="'+cy+'" r="'+q.hit+'" fill="transparent"/>';
   }
   out+='<circle cx="'+cx+'" cy="'+cy+'" r="'+(rad+4)+'" fill="'+fill+'" opacity="'+(edge?'.13':'.075')+'" pointer-events="none"/>';
   out+='<circle class="node" cx="'+cx+'" cy="'+cy+'" r="'+rad+'" fill="'+(edge?fill:'white')+'" stroke="'+(edge?'#fff':fill)+'" stroke-width="'+(edge?2.3:2)+'"/>';
   if(a){
    out+='<rect x="'+a.l+'" y="'+a.t+'" width="'+(a.r-a.l)+'" height="'+(a.b-a.t)+'" fill="transparent"/>';
    out+='<g transform="translate('+round(a.l)+' '+round(a.cy-logo/2)+') scale('+logo/24+')" fill="'+ink+'" fill-rule="evenodd" aria-hidden="true">'+brand(i)+'</g>';
    out+=text(a.tx,a.cy-fs*.18,q.name,fs,'start',ink,615,lettering+' class="agentLabel"');
    out+='<text x="'+round(a.tx)+'" y="'+round(a.cy+vs*1.21)+'" font-size="'+vs+'" fill="#455c79" font-weight="465" '+lettering+'>'+money(usd(i))+' <tspan fill="#8494ac">·</tspan> <tspan fill="'+(edge?i===4||i===5?'#007883':'#214ccf':'#354d6c')+'" font-weight="650">'+fixed(q.s)+'</tspan></text>'
   }
   out+='</g>'
  }
  return out+'</g>'
 }
 function draw(){
  const w=Math.round(plot.clientWidth);if(w<1)return;
  const h=w<620?540:Math.max(506,Math.min(556,Math.round(w*.451)));
  plot.setAttribute('viewBox','0 0 '+w+' '+h);
  plot.setAttribute('height',h);
  plot.innerHTML=graphic(w,h);
  const css=$('priceGraph').style;
  css.setProperty('--axisL',layout.l+'px');
  css.setProperty('--axisR',(w-layout.r)+'px');
  css.setProperty('--axisB',(h-layout.b)+'px');
  syncLimit()
 }
 function syncLimit(){
  if(!layout)return;
  const t=position(limit),best=leader(),x=layout.x(limit);
  cap.value=Math.round(+cap.max*t);
  cap.style.setProperty('--fill',100*t+'%');
  cap.setAttribute('aria-valuetext',money(limit)+(best<0?'':' · '+labels[best]+' · '+fixed(score(best))));
  if(document.activeElement!==entry)entry.value=String(+limit.toFixed(2));
  $('budgetPrev').disabled=limit<=low();
  $('budgetNext').disabled=limit>=high();
  const at=best<0?layout.b:layout.y(score(best));
  $('limitGuide').setAttribute('opacity',!filter||best<0?'0':'1');
  $('limitStem').setAttribute('d','M'+x+' '+layout.b+'V'+at+(best<0?'':'H'+layout.x(usd(best))));
  $('limitPin').setAttribute('cx',x);
  $('limitPin').setAttribute('cy',at);
  for(const el of plot.querySelectorAll('.agentDot')){
   const i=+el.dataset.agent;
   el.classList.toggle('current',i===(selected>=0?selected:filter?best:-1));
   el.classList.toggle('overBudget',filter&&cost(i)>limit);
   el.setAttribute('aria-pressed',i===selected)
  }
  $('budgetToggle').setAttribute('aria-expanded',filter);
  $('limitRow').hidden=$('budgetTrack').hidden=!filter;
  $('affordable').hidden=best<0;
  $('belowMinimum').hidden=best>=0;
  $('belowMinimum').textContent=tr('Minimum ','最低 ')+money(cost(order[0]));
  $('affordable').dataset.agent=best;
  if(best>=0){
   $('profileName').textContent=labels[best];
   $('profileCost').textContent=money(usd(best));
   $('profileScore').textContent=fixed(score(best));
  }
 }
 function setLimit(amount){
  limit=Math.min(high(),Math.max(low(),Math.round(amount*100)/100));
  if(selected>=0)inspect(-1);
  else syncLimit()
 }
 function stepLimit(direction){
  const stops=[low(),...order.filter(efficient).map(cost),high()];
  const v=direction>0?stops.find(s=>s>limit):stops.slice().reverse().find(s=>s<limit);
  if(v!==undefined)setLimit(v)
 }
 function inspect(i,move=false){
  selected=i;$('inspectCost').hidden=i<0;
  syncLimit();
  if(i<0)return;
  const p=data[i];
  $('selectedName').textContent=full[i]+'　'+money(usd(i))+'　'+fixed(score(i))+tr(' points',' 分')+'　'+p.passed+tr('/8 passed',' / 8 通过');
  const tokens=p.tokens.slice(0,3).map((t,k)=>tr(['Uncached input','Cached input','Output'][k],['未缓存输入','缓存命中','输出'][k])+' '+(t/1e6).toFixed(2)+' M');
  if(rates.models[i].long){
   const n=p.longRequests.toLocaleString('en-US')+' / '+p.tokens[3].toLocaleString('en-US');
   tokens.push(tr('Long requests ','长档请求 ')+n+(p.longRequests?' ('+money(p.longUSD)+')':''))
  }
  if(rates.models[i].peak)tokens.push(tr('Peak rates','统一高峰价'));
  $('moneyTotals').textContent=tokens.join('　·　');
  $('taskCosts').innerHTML=tasks.map((t,k)=>{
   const c=one(k,i),v=activeScore(i,k);
   return '<button data-jump="'+(stride*k+i)+'"><b>'+t+'</b><span>'+money(p.costs[k])+'　'+fixed(v)+tr(' pts',' 分')+(c.passTest?'':' *')+'</span><i class="costBar"><i style="width:'+Math.max(0,Math.min(100,v))+'%"></i></i></button>'
  }).join('');
  if(p.passed<8)$('taskCosts').innerHTML+='<small>'+tr('* Missed a hidden-test constraint.','* 未满足隐藏集约束。')+'</small>';
  if(move)$('inspectCost').scrollIntoView({block:'nearest',behavior:reduced?'instant':'smooth'})
 }
 function update(){

  ['rawMode','strictMode','logMode','linearMode'].forEach((id,i)=>$(id).setAttribute('aria-pressed',[mode==='score',mode==='strict',log,!log][i]));
  $('priceGuide').innerHTML=rates.models.map((m,j)=>{
   const prices=m.long?[['standard',tr('short','短')],['long',tr('long','长')]]:m.peak?[['peak',tr('peak','高峰')]]:[['standard','']];
   return prices.map(([tier,tag])=>'<div><a target="_blank" rel="noopener noreferrer" href="'+m.url+'">'+m.name+'</a><small>'+tag+'</small><span>'+m[tier].map(v=>'$'+v).join(' / ')+'</span></div>').join('')
  }).join('');
  draw();inspect(selected);grid();details()
 }
 function svgFile(){
  const title=tr('Cost vs. performance','成本与性能');
  let out='<svg viewBox="0 0 1376 754" width="1376" height="754" xmlns="http://www.w3.org/2000/svg" font-family="Inter,Arial,sans-serif"><title>RSI-3D Bench · '+title+'</title><rect width="100%" height="100%" fill="#fff"/>';
  out+=ECON.wordmark.replace('<svg ','<svg x="46" y="23" width="31" height="31" ');
  out+=text(85,45,'RSI-3D Bench',19,'start',ink,610,'letter-spacing="-.035em"');
  out+=text(48,96,title,41,'start',ink,500,'font-family="Newsreader, Georgia, Noto Serif CJK SC, serif" letter-spacing="-.03em"');
  out+=text(1328,49,tr('Gaussian Splatting Track','高斯泼溅赛道'),18,'end',ink,570)+text(1328,84,tr('8 tasks · 3 seeds · ','8 项任务 · 3 个种子 · ')+(mode==='score'?tr('All results','全部计分'):tr('Failures score zero','未过计零')),16,'end',muted);
  out+=line(48,114,1328,114,guide);
  out+='<g transform="translate(48 137)">'+graphic(1280,526,true)+'</g>';
  out+=line(48,682,1328,682,guide);
  out+=text(48,711,tr('Each point shows estimated API cost and mean hidden-test score. The line connects Pareto-efficient agents.','每个点标注八题 API 估算成本和隐藏集综合分，连线表示帕累托前沿。'),16,'start',ink,480);
  out+=text(48,736,tr('Estimates use logged tokens and public rates from 26–28 Dec 2026, with peak rates for DeepSeek. GPU, search and subscriptions are excluded.','按开发用量及 2026 年 12 月 26–28 日公开单价估算，DeepSeek 统一使用高峰价。未计 GPU、搜索和订阅费用。'),14,'start',muted);
  return out+'<metadata>'+ECON.license+'</metadata></svg>'
 }
 function toggle(i){inspect(selected===i?-1:i,true)}
 plot.onclick=e=>{
  const dot=e.target.closest('.agentDot');
  if(dot)toggle(+dot.dataset.agent)
 };
 plot.onkeydown=e=>{
   const t=e.target.closest('.agentDot');if(!t)return;
   if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle(+t.dataset.agent)}
   if(e.key==='Escape')inspect(-1);
   if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();
    const n=order.indexOf(+t.dataset.agent);
    $('pick'+order[(n+(e.key==='ArrowRight'?1:-1)+order.length)%order.length]).focus()
   }
 };
 cap.oninput=()=>setLimit(dollars(+cap.value/+cap.max));
 cap.onkeydown=e=>{
  if(e.key==='Home'||e.key==='End'){e.preventDefault();setLimit(e.key==='Home'?low():high());return}
  if(['ArrowLeft','ArrowDown','ArrowRight','ArrowUp'].includes(e.key)){
   e.preventDefault();stepLimit(['ArrowLeft','ArrowDown'].includes(e.key)?-1:1)
  }
 };
 entry.onfocus=()=>entry.select();
 entry.onkeydown=e=>{
  if(e.key==='Enter')entry.blur();
  if(e.key==='Escape'){entry.value=String(limit);entry.blur()}
 };
 entry.onblur=()=>{
   const v=entry.value.replace(/[,$\s]/g,'');
   if(v&&Number.isFinite(+v)&&+v!==limit)setLimit(+v);
   entry.value=String(limit)
 };
 $('budgetPrev').onclick=()=>stepLimit(-1);
 $('budgetNext').onclick=()=>stepLimit(1);
 $('budgetToggle').onclick=()=>{filter=!filter;inspect(-1)};
 $('affordable').onclick=()=>{if(leader()>=0)toggle(leader())};
 $('grid').addEventListener('click',e=>{
   const b=e.target.closest('[data-profile]');
   if(b){inspect(+b.dataset.profile);$('inspectCost').scrollIntoView({block:'center',behavior:reduced?'instant':'smooth'})}
 });
 $('taskCosts').onclick=e=>{const t=e.target.closest('[data-jump]');if(t)openCell(+t.dataset.jump)};
 $('dismiss').onclick=()=>{if(selected!==-1)$('pick'+selected).focus({preventScroll:true});inspect(-1)};
 $('rawMode').onclick=()=>{mode='score';update()};
 $('strictMode').onclick=()=>{mode='strict';update()};
 $('logMode').onclick=()=>{log=true;limit=Math.max(low(),limit);update()};
 $('linearMode').onclick=()=>{log=false;limit=Math.min(high(),limit);update()};
 $('exportPlot').onclick=()=>{
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([svgFile()],{type:'image/svg+xml'}));
   a.download='RSI-3D-Bench-'+(log?'log':'linear')+'-'+mode+'-'+tr('en','zh')+'.svg';
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 };
 plot.exportSVG=svgFile;
 let oldWidth;
 new ResizeObserver(()=>{
   if(oldWidth===plot.clientWidth)return;oldWidth=plot.clientWidth;cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)
 }).observe(plot);
 document.addEventListener('benchlanguage',update);update();
 document.fonts.ready.then(draw)
})();

// The site does not receive or store contributions. A visitor decides what to share.
(function community(){
 const form=$('proposalDialog'),draft=$('draftText'),status=$('draftStatus');
 const pending=new Map();
 let key,kind,topic='',idea='',incoming;
 const links=[...document.querySelectorAll('[data-study]')];
 const portable=$('directory-document');
 const blogDoc=$('blog-document');
 const directories=[...document.querySelectorAll('[data-directory]')];
 const study=new URL(links[0].getAttribute('href'),location.href);
 function update(){
   if(!window.openLocalStudy){
     const url=new URL(study);
     if(zh)url.searchParams.set('lang','zh');
     links.forEach(a=>a.href=url.href);
   }
   for(const a of directories){
     const target=new URL(portable?location.href:'cases.html',location.href);
     target.hash=portable||a.dataset.directory!=='directory'?a.dataset.directory:'';
     if(zh)target.searchParams.set('lang','zh');
     else target.searchParams.delete('lang');
     a.href=target.href
   }
   $('blogLink').href=blogDoc?'#blog':(zh?'blog.html?lang=zh':'blog.html');
   const guide=document.querySelector('[data-guide]');
   const file=tr('CONTRIBUTING.md','CONTRIBUTING.zh-CN.md');
   guide.download=file;
   guide.href=GUIDES[file];
 }
 if(window.openLocalStudy){
    for(const a of links){
      a.href='#research-projects';
      a.addEventListener('click',e=>{
         e.preventDefault();
         a.href=window.openLocalStudy(zh);
         window.open(a.href,'_blank','noopener');
      })
    }
 }
 document.addEventListener('benchlanguage',update);update();
 const choices=[...document.querySelectorAll('.fieldChoices button')];
 const questions=[...document.querySelectorAll('.prompts > div')];
 const clip=$('fieldClip'),play=$('fieldPlay'),sample=$('draftSample');
 let selected=0,near=false;
 function displayPlayer(){
   play.classList.toggle('playing',!clip.paused);
   play.setAttribute('aria-label',clip.paused?tr('Play scene','播放场景'):tr('Pause scene','暂停场景'))
 }
 function showPrompt(i){
    selected=i;
    clip.pause();
    if(clip.hasAttribute('src')){clip.removeAttribute('src');clip.load()}
    choices.forEach((el,n)=>{
      el.setAttribute('aria-pressed',i===n);
      questions[n].hidden=i!==n
    });
    $('fieldName').textContent=choices[i].dataset.name;
    if(near)clip.poster=asset(choices[i].dataset.scene+'.webp');
    displayPlayer()
 }
 const fieldObserver=new IntersectionObserver(([entry])=>{
   if(entry.isIntersecting){
     if(!near){near=true;showPrompt(selected)}
   }else clip.pause()
 });
 fieldObserver.observe(clip);
 for(const [i,el] of choices.entries())el.onclick=()=>{if(selected!==i)showPrompt(i)};
 play.onclick=async()=>{
   if(!clip.paused){clip.pause();return}
   if(!clip.hasAttribute('src'))clip.src=asset(choices[selected].dataset.scene+'.webm');
   try{await clip.play()}catch{displayPlayer()}
 };
 for(const name of ['play','pause','ended'])clip.addEventListener(name,displayPlayer);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clip.pause()});
 document.addEventListener('benchlanguage',displayPlayer);
 showPrompt(0);

 // Each example and the visitor's own draft have independent, per-language buffers.
 function draftFor(useExample){
   const data=FORMS[kind],lng=zh?1:0;
   const id=idea||choices[selected].dataset.exampleId;
   const item=OPEN_TOPICS[id];
   key=kind+'-'+lng+(useExample?'-example-'+id:'-own-'+topic);
   let body=data.draft[lng];
   if(useExample){
     const parts=body.split('\n## ');
     const fill=(n,text)=>{parts[n]=parts[n].split('\n\n')[0]+'\n\n'+text+'\n'};
     const question=idea?item.summary[lng]:item.example.title[lng];
     const reference=item.baseline?item.baseline.name+' · '+item.baseline.url:'';
     if(kind==='task-proposal'){
       fill(1,question);
       if(!idea)fill(2,item.example.goal[lng]);
       fill(3,item.detail[lng]);
       if(reference)fill(4,reference)
     }else{
       // A public reference implementation is a starting point, never a claimed result.
       fill(1,question+'\n\n'+tr('What did your experiment show?','你的实验发现了什么？'));
       if(reference)parts[2]=parts[2].replace('\n\n','\n\n'+tr('Suggested baseline','可参考基线')+' · '+reference+'\n\n')
     }
     body=parts.join('\n## ')
   }
   if(topic){
     const heading=tr('Research area','研究方向');
     body=body.replace('\n\n## ',()=>'\n\n'+heading+' · '+topic+'\n\n## ')
   }
   if(kind==='case-study'){
     body+='\n'+tr('For the directory, give each contributor’s public name and role. Add an affiliation or profile link with their permission.',
       '请列出每位贡献者同意公开的署名与分工，可附机构及个人主页。')+'\n'
   }
   draft.value=pending.get(key)??body;
   draft.scrollTop=0;
   status.textContent=''
 }
 sample.onchange=()=>{
   pending.set(key,draft.value);
   draftFor(sample.checked)
 };
 for(const button of document.querySelectorAll('[data-form]')){
   button.addEventListener('click',()=>{
      clip.pause();
      kind=button.dataset.form;
      topic=incoming?.topic||'';
      idea=incoming?.idea||'';
      incoming=null;
      const data=FORMS[kind],lng=zh?1:0;
      $('proposalTitle').textContent=data.title[lng];
      sample.checked=!!idea;
      const current=OPEN_TOPICS[idea||choices[selected].dataset.exampleId];
      $('sampleName').textContent=idea?current.title[lng]:current.example.title[lng];
      draftFor(sample.checked);
      $('issueLink').hidden=!data.issue;
      if(data.issue)$('issueLink').href=data.issue;
      form.showModal();
      form.scrollTop=0
   })
 }
 $('closeDraft').onclick=()=>form.close();
 form.addEventListener('close',()=>{pending.set(key,draft.value);topic=''});
 form.addEventListener('click',e=>{
   if(e.target!==form)return;
   const r=form.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)form.close()
 });
 draft.oninput=()=>{status.textContent=''};
 $('draftSave').onclick=()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([draft.value],{type:'text/markdown;charset=utf-8'}));
    a.download='RSI-3D-'+kind+(zh?'.zh-CN':'')+'.md';
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 };
 $('draftCopy').onclick=async()=>{
    let ok=false;
    try{await navigator.clipboard.writeText(draft.value);ok=true}
    catch{
       draft.focus();draft.select();
       try{ok=document.execCommand('copy')}catch{}
    }
    status.textContent=ok?tr('Draft copied.','已复制草稿。'):tr('Text selected. Use your device’s Copy command.','已选中草稿，请使用系统复制。')
 }
 // Static links and the single-file edition share the same form, with an editable topic.
 function fromDirectory(hash,requested,subject,selectedId){
    const dest=$(hash);
    if(!dest)return;
    dest.scrollIntoView({behavior:'instant'});
    const formButton=requested==='case-study'?$('submitCase'):requested==='task-proposal'?$('proposeTask'):null;
    if(formButton){
       incoming={topic:String(subject||'').replace(/[\r\n\t]/g,' ').trim().slice(0,240),
                 idea:typeof selectedId==='string'&&Object.hasOwn(OPEN_TOPICS,selectedId)?selectedId:''};
       formButton.click()
    }
 }
 const options=new URL(location.href).searchParams;
 if(options.has('draft')&&location.hash==='#contribute'){
   fromDirectory('contribute',options.get('draft'),options.get('topic'),options.get('idea'))
 }
 // The local download has no companion files. Render the directory and blog
 // in a full-window frame on demand, keeping back/forward navigation in the parent.
 if(portable){
    for(const a of directories)a.addEventListener('click',ev=>{
      if(ev.metaKey||ev.ctrlKey||ev.altKey||ev.shiftKey)return;
      ev.preventDefault();
      location.hash=a.dataset.directory
    });
    let frame;
    const isBlog=()=>!!blogDoc && /^#blog(?:\/[a-z0-9-]+)?$/.test(location.hash);
    const active=()=>isBlog()||/^#(?:directory$|projects$|problems$|contributors$|(?:area|project-area|group|case|contributor)\/[a-z0-9-]+$)/.test(location.hash);
    const panel=document.createElement('dialog');
    panel.id='directoryPage';
    panel.setAttribute('aria-label','RSI-3D');
    document.body.append(panel);
    window.directoryLanguage=chinese=>{if(zh!==chinese)$('language').click()};
    window.directoryHome=(hash,requested,subject,selectedId)=>{
       history.pushState(null,'','#'+hash);
       route();fromDirectory(hash,requested,subject,selectedId)
    };
    panel.addEventListener('cancel',ev=>{ev.preventDefault();window.directoryHome(isBlog()?'overview':'cases')});
    function route(){
      if(!active()){
        if(panel.open){
          panel.close();
          document.dispatchEvent(new Event('directorychange'));
          document.documentElement.classList.remove('browsingCases');
        }
        return;
      }
      if(!panel.open){
        clip.pause();stopVid();
        document.documentElement.classList.add('browsingCases');
        panel.showModal();
        document.dispatchEvent(new Event('directorychange'));
      }
      const doc=isBlog()?blogDoc:portable;
      if(!frame||frame.dataset.kind!==doc.id){
         frame?.remove();
         frame=document.createElement('iframe');
         frame.dataset.kind=doc.id;
         const page=new TextDecoder().decode(Uint8Array.from(atob(doc.textContent),c=>c.charCodeAt(0)));
         frame.srcdoc=page.replace('<html lang="en">','<html lang="en" data-portable>');
         panel.append(frame);
         doc.remove()
      }else frame.contentWindow.updateDirectory?.();
      frame.title=isBlog()?tr('Blog · RSI-3D','博客 · RSI-3D'):tr('RSI-3D Open Research','RSI-3D 开放研究');
      frame.focus()
    }
    window.addEventListener('hashchange',route);
    route()
 }
})();
