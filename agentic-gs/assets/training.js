/* Each stream is one GPU recording mosaic with a single presentation clock.
   The tiles are copies of the same decoded frame, never separate media clocks. */
'use strict';
const trainingReplay=(()=>{
 const player=el('scenePlayer'),media=el('atlasVideo'),board=el('sceneTiles'),panel=el('trainingFrames');
 const play=el('runGrid'),restart=el('gridRestart'),speed=el('gridSpeed'),seek=el('gridSeek');
 const budgets=Array.from(document.querySelectorAll('[data-budget]'));
 const title=k=>k==='drjohnson'?'Dr Johnson':k[0].toUpperCase()+k.slice(1);
 const fmt=n=>n.toLocaleString('en-US');
 const fps=24;
 let tag='one',pack=TRAINING_DATA.one,featured=0,solo=false,live=!limited,inView=false;
 let ready=false,loading=false,drag=false,activated=false,gen=0,last=-1,wanted=0,loopTimer,callback,ending=false;
 const preferred={one:.2,half:.1,ten:1};
 const tiles=pack.scenes.map((s,i)=>{
    const button=document.createElement('button');
    button.type='button';button.className='viewTile';button.dataset.scene=s.key;
    button.innerHTML='<canvas aria-hidden="true"></canvas><span class="sceneBadge">'+title(s.key)+'</span><span class="tileGlyph"></span><span class="viewTelemetry"><b></b><span></span><span></span></span><span class="tileState"></span>';
    button.onclick=()=>{
       if(featured===i)solo=!solo;
       else{featured=i;solo=false}
       arrange();
       if(matchMedia('(max-width:780px)').matches&&panel.getBoundingClientRect().top<25){
         player.scrollIntoView({block:'start',behavior:'instant'});
       }
    };
    board.append(button);
    const canvas=button.querySelector('canvas');
    const ctx=canvas.getContext('2d',{alpha:false});
    const metrics=button.querySelector('.viewTelemetry');
    return {button,canvas,ctx,metrics,badge:button.querySelector('.tileState'),icon:button.querySelector('.tileGlyph'),sample:-1};
 });
 function arrange(){
   board.classList.toggle('solo',solo);
   tiles.forEach((tile,i)=>{
     const chosen=i===featured,name=title(pack.scenes[i].key);
     tile.button.classList.toggle('heroTile',chosen);
     tile.button.setAttribute('aria-pressed',String(chosen));
     const action=chosen&&solo?t('Show all scenes','显示全部场景'):chosen?t('Inspect','单独查看'):t('Enlarge','放大');
     tile.button.setAttribute('aria-label',action+' · '+name);
     tile.icon.innerHTML=ico(chosen&&solo?'shrink':'expand');
     tile.badge.textContent=pack.scenes[i].samples.at(-1)[0].toFixed(3)+' s';
     if(tile.sample>=0&&chosen)readout(tile,pack.scenes[i].samples[tile.sample]);
   });
 }
 function readout(tile,row){
   const c=tile.metrics.children;
   c[0].textContent=row[3].toFixed(2)+' dB';
   c[1].textContent=fmt(row[1])+t(' steps',' 步');
   c[2].textContent=(row[2]/1e6).toFixed(2)+t('M Gaussians','M 高斯');
   tile.metrics.title=t('Single-view PSNR','单视角 PSNR')+' · '+fmt(row[2])+t(' Gaussians',' 个高斯');
 }
 function announce(){
   const label=live?t('Pause replay','暂停回放'):t('Play replay','播放回放');
   play.innerHTML=ico(live?'pause':'play');play.setAttribute('aria-label',label);play.title=label;
   restart.title=t('Replay from the start','从头回放');speed.title=t('Playback speed','播放速度');
   el('gridExpand').title=t('Fullscreen','全屏');
   budgets.forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.budget===tag));b.disabled=!TRAINING_DATA[b.dataset.budget]});
 }
 function clock(frame){
   const time=frame*pack.seconds/pack.frames;
   el('nowGrid').textContent=time.toFixed(3);
   el('endGrid').textContent=' / '+Number(pack.seconds.toFixed(3))+' s';
   seek.value=frame;
   seek.parentElement.style.setProperty('--fraction',(frame/pack.frames*100)+'%');
   seek.setAttribute('aria-valuetext',time.toFixed(3)+t(' seconds',' 秒'));
 }
 function draw(mediaTime){
    if(!ready||media.readyState<2||!media.videoWidth)return;
    const frame=Math.max(0,Math.min(pack.frames,Math.round(mediaTime*fps)));
    if(frame===last)return;
    const tNow=frame*pack.seconds/pack.frames;
    const w=media.videoWidth/4,h=media.videoHeight/4;
    for(let i=0;i<tiles.length;i++){
      const tile=tiles[i],s=pack.scenes[i];
      let j=s.samples.length-1;
      while(j>0&&s.samples[j][0]>tNow+1e-8)j--;
      if(j===tile.sample)continue;
      const [x,y,k]=s.slot;
      if(tile.canvas.width!==k*w||tile.canvas.height!==k*h){
         tile.canvas.width=k*w;tile.canvas.height=k*h;
      }
      tile.ctx.drawImage(media,x*w,y*h,k*w,k*h,0,0,k*w,k*h);
      if(i===featured)readout(tile,s.samples[j]);
      tile.sample=j;
      tile.button.classList.toggle('done',j===s.samples.length-1);
    }
    last=frame;
    if(!drag)clock(frame);
    panel.setAttribute('aria-busy','false');
 }
 const active=()=>!document.hidden&&(inView||document.fullscreenElement===player||player.classList.contains('maximised'));
 function cancel(){
   if(callback==null)return;
   if(media.cancelVideoFrameCallback)media.cancelVideoFrameCallback(callback);
   else cancelAnimationFrame(callback);
   callback=null;
 }
 function schedule(){
    if(callback!=null||!ready||!active()||media.paused)return;
    if(media.requestVideoFrameCallback){
       callback=media.requestVideoFrameCallback((_,info)=>{
          callback=null;
          if(!media.seeking&&!drag)draw(info.mediaTime);
          schedule();
       });
    }else callback=requestAnimationFrame(()=>{
       callback=null;
       if(!media.seeking&&!drag)draw(Math.floor(media.currentTime*fps+.0001)/fps);
       schedule();
    });
 }
 function jump(frame){
    clearTimeout(loopTimer);ending=false;
    wanted=Math.min(pack.frames,Math.max(0,frame));
    clock(wanted);
    if(!ready)return;
    // Request the middle of the encoded frame even when dragging backwards.
    media.currentTime=(wanted+.30)/fps;
 }
 function playRate(){
    if(ready)media.playbackRate=+speed.value*pack.frames/(fps*pack.seconds);
 }
 function sync(){
    clearTimeout(loopTimer);
    if(!live||!active()||drag||!ready){media.pause();cancel();return}
    if(ending||media.ended){
      loopTimer=setTimeout(()=>{if(live&&active()&&!drag){jump(0);sync()}},1850);
      return;
    }
    if(media.paused){
       const id=gen;
       media.play().catch(e=>{
          if(id===gen&&ready&&active()&&!drag&&e.name==='NotAllowedError'){live=false;announce()}
       });
    }
    schedule();
 }
 function failed(){
   loading=false;ready=false;live=false;
   cancel();announce();
   panel.setAttribute('aria-busy','false');
   panel.classList.add('failed');el('gridRetry').hidden=false;
 }
 async function open(){
    const id=++gen;
    activated=true;loading=true;ready=false;last=-1;ending=false;
    clearTimeout(loopTimer);cancel();media.pause();
    media.onloadeddata=media.onseeked=media.onerror=null;
    media.removeAttribute('src');media.load();
    tiles.forEach(tile=>{tile.sample=-1;tile.button.classList.remove('done')});
    panel.classList.remove('failed');panel.setAttribute('aria-busy','true');el('gridRetry').hidden=true;
    seek.max=pack.frames;clock(wanted);arrange();announce();
    try{
      const file=await movie('grid-'+tag);
      if(id!==gen)return;
      media.onloadeddata=()=>{
         if(id!==gen||ready)return;
         ready=true;loading=false;playRate();
         // loadeddata can arrive before frame zero is available to drawImage.
         // Seek inside it explicitly, then release the shared playback clock.
         jump(wanted);
      };
      media.onerror=()=>{if(id===gen)failed()};
      media.onseeked=()=>{
         if(id!==gen||media.seeking||!ready)return;
         draw(Math.floor(media.currentTime*fps+.0001)/fps);
         sync();
      };
      media.preload="auto";media.src=file;media.load();
    }catch(e){if(id===gen)failed()}
 }
 function toggle(){
    if(!live&&(ending||media.ended||+seek.value===pack.frames))jump(0);
    live=!live;announce();sync();
 }
 function release(){if(drag){drag=false;sync()}}
 seek.addEventListener('pointerdown',()=>{drag=true;sync()});
 seek.oninput=()=>{drag=true;sync();jump(+seek.value)};
 seek.onchange=seek.onblur=seek.onpointercancel=release;
 window.addEventListener('pointerup',release);
 seek.addEventListener('keydown',e=>{if(e.key===' '){e.preventDefault();toggle()}});
 play.onclick=toggle;
 restart.onclick=()=>{live=true;drag=false;jump(0);announce();sync()};
 speed.onchange=()=>{preferred[tag]=+speed.value;playRate()};
 budgets.forEach(b=>b.onclick=()=>{
    if(tag===b.dataset.budget)return;
    tag=b.dataset.budget;pack=TRAINING_DATA[tag];drag=false;
    wanted=0;speed.value=String(preferred[tag]);
    open();
 });
 el('gridRetry').onclick=()=>{wanted=0;live=true;open()};
 el('gridExpand').onclick=()=>maximise(player);
 document.addEventListener('visibilitychange',sync);
 document.addEventListener('fullscreenchange',sync);
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&solo){solo=false;arrange()}
 });
 el('gridSource').onclick=()=>{
    const d=el('trainingSetup');d.hidden=!d.hidden;
    el('gridSource').setAttribute('aria-expanded',String(!d.hidden));
 };
 media.muted=true;media.defaultMuted=true;media.onplaying=schedule;media.onpause=cancel;
 media.onended=()=>{
    if(!ready||drag)return;
    draw(pack.frames/fps);
    ending=true;sync();
 };
 el('language').addEventListener('click',()=>{announce();arrange();clock(+seek.value)});
 new IntersectionObserver(entries=>{
    inView=entries.at(-1).isIntersecting;
    if(inView&&!activated)open();
    sync();
 },{threshold:0}).observe(player);
 const prep=new IntersectionObserver(entries=>{
    if(!entries.at(-1).isIntersecting)return;
    prep.disconnect();if(!activated)open();
 },{rootMargin:'180px 0px'});
 prep.observe(player);
 arrange();announce();clock(0);
 return {get frame(){return last},get tag(){return tag},get ready(){return ready},get featured(){return featured}};
})();
