/* Rate–distortion panels. Each vertex is a measurement, including reversals. */
'use strict';
const compressionFigure=(()=>{
 const get=id=>document.getElementById(id),root=get('compression');
 const plot=get('rdPlot'),tip=get('rdTip'),legend=get('rdLegend');
 const all=selector=>Array.from(root.querySelectorAll(selector));
 const checked=(button,on)=>button.setAttribute('aria-pressed',String(on));
 const esc=figureInk.escape;
 const round=(x,n)=>Number(x).toFixed(n);
 const {ink,secondary,gray,colors,lineInk,primary,mark,tx,path,trace,background,contours,number,halo,family,labelWidth}=figureInk;
 // Use the training panel's colour pairs (mark, type) across all four views.
 const style={
   'Agentic GS Light':[lineInk,primary],'KISS-GS':colors['fastgs-big'],SplatTok:colors['instant-quality'],
   'COSA-GS':colors['perf-quality'],SpeedyGS:colors['perf-ultrafast'],
   'HAC++':colors['perf-qualityplus'],PCGS:colors.skipgs,
   A:colors['perf-quality'],B:colors['instant-quality'],C:colors['fastgs-big'],D:colors.skipgs,S:[lineInk,primary]
 };
 const armNames=()=>({A:t('Separate fits','分档训练'),B:t('Shared fit','共享训练'),
   C:t('Progressive','渐进码流'),D:t('Combined design','组合方案'),S:'Agentic GS Light'});
 const name=key=>armNames()[key]||key;
 let idx=0,metric=0,cohort='published',showTable=false,sortKey='method',desc=false;
 let pinned=null,frame,ready=false;
 const muted=new Set();
 const isOurs=k=>k==='Agentic GS Light'||k==='S';
 const dataset=()=>idx?FIGURES[idx].title:t('All 13 scenes','全部 13 景');
 const data=()=>COMPRESSION.sets[idx][cohort];
 const keys=()=>cohort==='published'?Object.keys(data()):['S','A','B','C','D'];
 const visible=()=>keys().filter(k=>!muted.has(k));
 const human=v=>round(v,QUALITY[metric].precision)+QUALITY[metric].unit;
 const series=()=>visible().flatMap(key=>data()[key].map((row,i)=>({key,i,row})));
 function scope(){
    const n=FIGURES[idx].count;
    if(cohort==='arms')return t('Mean over '+n+' scenes · Development seed 0 · Independent research runs with different fitting costs.',n+' 景等权均值 · 开发种子 0。各组的训练和导出成本不同。');
    return t('Mean over '+n+' scenes · Agentic GS Light, seed 0 · External methods use their published protocols.',n+' 景等权均值 · Agentic GS Light 使用种子 0。外部方法沿用各自公开的评测协议。');
 }
 function svg(w,h,print=false){
   const q=QUALITY[metric],mobile=w<610,compact=w<930;
   const lines=data(),active=visible(),featured=active.find(isOurs),allRows=Object.values(lines).flat();
   // Keep the scale fixed when a curve is hidden. Leave room for the three
   // labels above PSNR / SSIM and below LPIPS.
   const domain=qualityScale(allRows.map(row=>row[metric+1]),0);
   const span=domain.hi-domain.lo;
   const lo=domain.lo-span*(metric===2?.32:.18),hi=domain.hi+span*(metric===2?.18:.32);
   const {step,digits:places}=domain;
   const minSize=.30,maxSize=cohort==='published'?32:14;
   const left=print?98:mobile?(places>2?42:35):compact?49:58,right=w-(print?56:mobile?11:27);
   const top=print?146:mobile?12:9,bottom=h-(print?121:mobile?57:67);
   const sx=x=>left+(right-left)*Math.log2(x/minSize)/Math.log2(maxSize/minSize);
   const sy=y=>bottom-(bottom-top)*(y-lo)/(hi-lo);
   const font=mobile?11.3:compact?12.8:print?16:14;
   const axis=mobile?t('Mean size','平均体积'):t('Compressed size per scene','每场景压缩体积');
   const title=dataset()+' · '+q.label+' / '+axis;
   const points={};
   for(const k of active){
      points[k]=lines[k].map((row,i)=>({k,i,row,x:sx(row[0]),y:sy(row[metric+1])}));
      if(points[k].some(p=>p.x<left||p.x>right))throw new Error('Size outside plot range');
   }
   let out='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" font-family="Inter, Arial, PingFang SC, Noto Sans CJK SC, Microsoft YaHei, sans-serif" role="group" aria-label="'+esc(title)+'" style="font-variant-numeric:tabular-nums;letter-spacing:-.012em"><title>'+esc(title)+'</title>'+background('rd');
   if(print){
      out+='<text x="54" y="75" fill="'+ink+'" '+family+' font-size="55" font-weight="460" letter-spacing="-2.1">Agentic <tspan fill="#2a54c0" font-style="italic">GS</tspan></text>';
      out+=tx(right,68,(cohort==='arms'?t('Design comparison','方案对照'):'Agentic GS Light')+'  /  '+dataset(),31,ink,475,'end',family);
      out+=path('M54 99H'+right,'#96a5bd')+tx(54,137,q.label,17,ink,580);
      out+=tx(54,h-23,scope(),15,gray)+tx(right,h-23,'RSI-3D Team',15,gray,550,'end');
      out+=path('M54 '+(h-49)+'H'+right,'#cbd4e2');
   }
   for(const x of [.5,1,2,4,8,16,32]){
      if(x>maxSize)continue;
      const u=sx(x);
      out+=path('M'+u+' '+top+'V'+bottom,'#d6e0ec',.9,'stroke-dasharray="3 5"');
      out+=tx(u,bottom+(mobile?21:25),x,font,secondary,535,'middle');
      if(mobile)continue;
      for(let i=0;i<4;i++){
         const z=sx(x*2**(i/4));
         if(z<right+1)out+=path('M'+z+' '+bottom+'v'+(i?3:6),i?'#bccada':'#7c8da4');
      }
   }
   for(let n=Math.ceil(lo/step);n<=Math.floor(hi/step);n++){
      const y=sy(n*step);
      if(bottom-y>10)out+=path('M'+left+' '+y+'H'+right,'#e1e6ef');
      out+=tx(left-(mobile?7:13),y+font*.35,round(n*step,places),font,secondary,455,'end');
      out+=path('M'+(left-4)+' '+y+'h4','#a7b5c9',1.05);
   }
   const axisSize=mobile?11.6:compact?13:print?17:15;
   out+='<text x="'+(left+right)/2+'" y="'+(bottom+(mobile?48:54))+'" fill="'+ink+'" font-size="'+axisSize+'" font-weight="555" text-anchor="middle">'+axis+'<tspan fill="'+gray+'" font-weight="405"> ('+t('MB, log scale','MB，对数坐标')+')</tspan></text>';
   if(featured)out+=contours('rd',points[featured],bottom,mobile,compact,print);
   out+=path('M'+left+' '+bottom+'H'+right,'#93a6c0',1.12);

   // Draw all strokes before the markers. A single complete measurement
   // (e.g. PCGS over 13 scenes) is always a single dot.
   const order=[...active].reverse();
   for(const k of order){
      if(points[k].length<2)continue;
      const own=isOurs(k),d=trace(points[k]);
      const thick=own?(mobile?2.3:print?3.4:2.95):(mobile?1.55:print?2.25:1.95);
      out+='<g data-line="'+esc(k)+'">'+path(d,'white',own?6:thick+1.7,'stroke-opacity=".94" stroke-linejoin="round"')+
           path(d,style[k][0],thick,'stroke-linejoin="round" stroke-linecap="round"')+'</g>';
   }
   const readout=mobile?[1,9]:[1,5,9];
   const highlights=p=>isOurs(p.k)&&readout.includes(p.i);
   const labels=curveLabels(points,featured,readout,{left,top,right,bottom,mobile,compact,print,w});
   out+=labels.leaders;
   if(!print)out+='<path id="rdCursor" stroke-width="1" stroke-opacity=".66" stroke-dasharray="4 4" fill="none" visibility="hidden"/>';
   for(const k of order){
      out+='<g class="rdSeries" data-curve-name="'+esc(k)+'">';
      for(const p of points[k]){
         const {x,y,i,row}=p,special=highlights(p);
         const label=name(k)+' · '+round(row[0],4)+' MB · '+q.name+' '+human(row[metric+1]);
         const attrs=print?'':' role="button" tabindex="0" aria-label="'+esc(label)+'" data-method="'+esc(k)+'" data-sample="'+i+'" data-px="'+x+'" data-py="'+y+'" data-left="'+left+'" data-bottom="'+bottom+'"';
         const scale=special?(mobile?.65:compact?.82:print?1.11:1):(mobile?.48:compact?.615:print?.87:.765);
         out+='<g class="rdPoint"'+attrs+'>'+mark(x,y,special?null:style[k][0],scale);
         if(!print)out+='<circle class="rdHit" cx="'+x+'" cy="'+y+'" r="'+(special?mobile?9:15:mobile?6.5:9)+'" fill="transparent"/>';
         out+='</g>';
      }
      out+='</g>';
   }
   return out+'<g class="rdAnnotations" pointer-events="none">'+labels.text+'</g></svg>';
 }

 // Choose an unobstructed side of each measured polyline. A label is
 // attached to an actual sample, never to an interpolated rate.
 function curveLabels(lines,featured,readout,area){
   const {left,top,right,bottom,mobile,compact,print}=area;
   const collision=[],taken=[],segments=[],anchorsInPlot=Object.values(lines).flat();
   const intersects=(x,y,b,g=0)=>x>=b.x-g&&x<=b.x+b.w+g&&y>=b.y-g&&y<=b.y+b.h+g;
   const overlaps=(a,b,g=0)=>a.x<=b.x+b.w+g&&a.x+a.w+g>=b.x&&a.y<=b.y+b.h+g&&a.y+a.h+g>=b.y;
   const crosses=(a,b,c,d)=>{
     const side=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
     return side(a,b,c)*side(a,b,d)<0&&side(c,d,a)*side(c,d,b)<0;
   };
   for(const pts of Object.values(lines)){
      pts.forEach((p,i)=>{
        const margin=isOurs(p.k)&&readout.includes(i)?(mobile?11:21):mobile?4:7;
        collision.push({x:p.x-margin,y:p.y-.75*margin,w:margin*2,h:margin*1.5});
        if(!i)return;
        const a=pts[i-1],n=Math.ceil(Math.hypot(p.x-a.x,p.y-a.y)/7);
        segments.push([a,p]);
        for(let j=1;j<n;j++)collision.push({x:a.x+(p.x-a.x)*j/n-2,y:a.y+(p.y-a.y)*j/n-2,w:4,h:4});
      });
   }
   let leaders='',text='';
   const links=[];
   function choose(anchors,width,height,own){
      let pick=null,score=Infinity;
      const start=own?(mobile?16:32):(mobile?12:18);
      for(const p of anchors){
         const endPoint=p.i===lines[p.k].length-1||p.i===0;
         for(const gap of [start,start+13,start+25,start+40,start+58,start+82,start+112]){
            if(gap>score+4)break;
            for(const [dx,dy] of [[0,-1],[-.75,-.72],[.75,-.72],[1,0],[-1,0],[.75,.72],[-.75,.72],[0,1]]){
               const x=Math.max(left+2,Math.min(right-width-1,p.x+gap*dx-(dx>0?0:dx<0?width:width/2)));
               const y=p.y+gap*dy-(dy>0?0:dy<0?height:height/2);
               const b={x,y,w:width,h:height};
               if(y<top-4||y+height>bottom-5||taken.some(r=>overlaps(b,r,6)))continue;
               const to={x:Math.max(x,Math.min(x+width,p.x)),y:Math.max(y,Math.min(y+height,p.y))};
               const length=Math.hypot(to.x-p.x,to.y-p.y);
               let cost=length+(endPoint||own?0:7);
               if(own&&dy!==0&&((dy<0)===(metric===2)))cost+=24;
               if(own&&dx!==0)cost+=5;
               if(cost>=score||length<start*.56)continue;
               if(collision.some(c=>overlaps(b,c,mobile?2:4)))continue;
               if(links.some(([a,z])=>crosses(a,z,p,to)||intersects(z.x,z.y,b,4)))continue;
               if(taken.some(r=>[.25,.5,.75].some(u=>intersects(p.x+(to.x-p.x)*u,p.y+(to.y-p.y)*u,r,3))))continue;
               for(const [a,z] of segments)if(crosses(a,z,p,to))cost+=42;
               if(cost>=score)continue;
               // A leader running along another series can point at the wrong marker.
               for(const point of anchorsInPlot){
                  if(point===p)continue;
                  const deltaX=to.x-p.x,deltaY=to.y-p.y;
                  const u=((point.x-p.x)*deltaX+(point.y-p.y)*deltaY)/(length*length);
                  if(u<=0||u>=1)continue;
                  if(Math.hypot(point.x-(p.x+u*deltaX),point.y-(p.y+u*deltaY))<(mobile?4:8))cost+=55;
               }
               if(cost<score){score=cost;pick={p,b,to,length}}
            }
         }
      }
      return pick;
   }
   function place(key,pts,own=false){
      const title=name(key);
      const size=own?(mobile?12:compact?15:print?20:17.5):(mobile?11:compact?12.7:print?17.5:15.5);
      const qualitySize=print?35:compact?23:bottom-top<360?25:30;
      const units=compact?12:print?17:14.5;
      const wt=own?645:565;
      const showTitle=!own||(!mobile&&pts[0].i===9);
      const titleHeight=showTitle?size+4:0;
      const height=own?titleHeight+(mobile?18:qualitySize+4):size+3;
      const reserve=mobile?117:compact?174:print?243:211;
      const width=Math.max(showTitle?labelWidth(title,size,wt)+4:0,own?(metric===0?reserve:reserve*.87):0);
      const found=choose(pts,width,height,own);
      if(!found)return;
      const {p,b,to,length}=found, [color,type]=style[key];
      if(mobile&&!own&&length>69)return;
      taken.push(b);links.push([p,to]);
      const dx=(to.x-p.x)/length,dy=(to.y-p.y)/length;
      const d='M'+(p.x+dx*5)+' '+(p.y+dy*5)+'L'+(to.x-dx*4)+' '+(to.y-dy*4);
      leaders+='<g data-leader="'+esc(key)+'">'+path(d,'white',3,'stroke-opacity=".85"')+path(d,color,mobile?.86:1.25,'stroke-opacity=".62"')+'</g>';
      text+='<g data-label-for="'+esc(key)+'" data-index="'+p.i+'">';
      if(showTitle)text+=tx(b.x,b.y+size*.92,title,size,type,wt,'start',halo);
      if(own){
         const q=QUALITY[metric],sizeMB=round(p.row[0],3)+' MB';
         const y=b.y+height-2,v=round(p.row[metric+1],q.precision);
         text+=mobile?tx(b.x,y,v+q.unit+' · '+round(p.row[0],2)+' MB',11.4,type,610,'start',halo)
               :number(b.x,y,v,q.unit,sizeMB,qualitySize,units);
      }
      text+='</g>';
   }
   if(featured)for(const i of [...readout].reverse())place(featured,[lines[featured][i]],true);
   // Sparse and central series have fewer feasible positions.
   const names=Object.keys(lines).filter(k=>k!==featured);
   names.sort((a,b)=>lines[a].length-lines[b].length);
   for(const k of names)place(k,lines[k]);
   return {leaders,text};
 }
 function glyph(k,asIcon=false){
   const important=isOurs(k);
   return '<svg aria-hidden="true" viewBox="0 0 44 32" class="methodGlyph">'+mark(22,16,important?null:style[k][0],important?.86:asIcon?.9:.98)+'</svg>';
 }
 function drawLegend(){
   const choices=keys();
   if(choices.map(name).join('|')!==legend.dataset.labels){
     legend.dataset.labels=choices.map(name).join('|');
     legend.innerHTML=choices.map(k=>'<button data-curve="'+esc(k)+'" data-series="'+(isOurs(k)?'ours':'ref')+'" style="--hue:'+style[k][1]+'"><i>'+glyph(k,true)+'</i>'+esc(name(k))+'</button>').join('');
   }
   all('[data-curve]').forEach(btn=>checked(btn,!muted.has(btn.dataset.curve)));
 }
 function drawTable(){
   const columns=[['method',t('Method','方法')],[0,t('Size','体积')+' (MB)'],[1,'PSNR (dB)'],[2,'SSIM'],[3,'LPIPS']];
   const ascending=sortKey!=='method'&&(sortKey===0||sortKey===3)!==desc;
   const records=series();
   if(sortKey!=='method')records.sort((a,b)=>(a.row[sortKey]-b.row[sortKey])*(ascending?1:-1));
   const headings=columns.map(([key,label])=>'<th scope="col" '+(key===sortKey?'aria-sort="'+(ascending||key==='method'?'ascending':'descending')+'"':'')+'><button data-rank="'+key+'">'+esc(label)+(key===sortKey&&key!=='method'?(ascending?' ↑':' ↓'):'')+'</button></th>');
   get('rdTable').innerHTML='<div class="rdList" tabindex="0"><table aria-label="'+esc(dataset())+'"><thead><tr>'+headings.join('')+'</tr></thead><tbody>'+records.map(({key,row})=>'<tr class="'+(isOurs(key)?'rdOwn':'')+'"><th scope="row" style="--mark:'+style[key][0]+'"><span class="rowIdentity">'+glyph(key)+esc(name(key))+'</span></th>'+row.map((x,i)=>'<td class="'+(i===metric+1?'rdSelected':'')+'">'+round(x,i===1?3:4)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 }
 function dismiss(){
   pinned=null;tip.hidden=true;highlight();
   plot.querySelector('#rdCursor')?.setAttribute('visibility','hidden');
   plot.querySelectorAll('.activePoint').forEach(el=>el.classList.remove('activePoint'));
 }
 function inspect(pt){
   if(!pt)return;
   const {method,sample,px,py,left,bottom}=pt.dataset;
   const row=data()[method][sample],x=+px,y=+py;
   plot.querySelectorAll('.activePoint').forEach(el=>el.classList.remove('activePoint'));
   pt.classList.add('activePoint');highlight(method);
   const cursor=get('rdCursor');
   cursor.setAttribute('d','M'+left+' '+y+'H'+x+'V'+bottom);
   cursor.setAttribute('stroke',style[method][0]);cursor.setAttribute('visibility','visible');
   tip.style.setProperty('--point',style[method][0]);
   tip.innerHTML='<b>'+esc(name(method))+'</b><strong>'+round(row[0],4)+' MB · '+human(row[metric+1])+(metric?' '+QUALITY[metric].name:'')+'</strong><span>'+QUALITY.map((q,i)=>i===metric?'':q.name+' '+round(row[i+1],q.precision)).filter(Boolean).join(' · ')+'</span>';
   tip.hidden=false;
   tip.style.left=Math.max(0,Math.min(x-tip.offsetWidth/2,plot.clientWidth-tip.offsetWidth-1))+'px';
   tip.style.top=(y>tip.offsetHeight+24?y-tip.offsetHeight-17:y+19)+'px';
 }
 function render(){
   const w=plot.clientWidth;
   if(!ready||!w||showTable)return;
   const h=w<600?Math.max(w<315?506:435,Math.min(520,innerHeight*.56)):
     Math.max(350,Math.min(575,innerHeight-327,Math.max(398,w*.44)));
   plot.innerHTML=svg(w,Math.round(h));
   if(pinned){
     const {method,sample}=pinned.dataset;
     pinned=plot.querySelector('[data-method="'+method+'"][data-sample="'+sample+'"]');
     if(pinned)inspect(pinned);
   }
 }
 function summary(){
   const arm=cohort==='arms',q=QUALITY[metric];
   const method=visible()[0],records=data()[method];
   const start=records[isOurs(method)||arm?1:0],end=records[isOurs(method)||arm?9:records.length-1];
   const key=name(method);
   get('rdFinding').textContent=records.length===1?
     t(key+' has one setting covering all 13 scenes.',key+' 只有一个档位覆盖全部 13 个场景。'):
     t(key+' · '+q.name+' '+human(start[metric+1])+' → '+human(end[metric+1])+' as mean size grows from '+round(start[0],2)+' to '+round(end[0],2)+' MB.',
       key+' · 平均体积从 '+round(start[0],2)+' MB 增到 '+round(end[0],2)+' MB，'+q.name+' 从 '+human(start[metric+1])+' 变为 '+human(end[metric+1])+'。');
   if(!idx&&!arm&&isOurs(method)){
     const speed=FIGURES[0].data.find(r=>r[0]==='a1');
     const speedValue=human(speed[q.speed]),rdValue=human(end[metric+1]);
     const sizeLight=round(end[0],3)+' MB',one=round(COMPRESSION.speedMB,1)+' MB';
     get('rdFinding').textContent=t(
       'At the 8 MB target, Agentic GS Light averaged '+sizeLight+' ('+q.name+' '+rdValue+'). The separately trained Fast model at 1 s averaged '+one+' ('+speedValue+').',
       'Agentic GS Light 在 8 MB 档平均为 '+sizeLight+'，'+q.name+' 为 '+rdValue+'。Fast 的 1 秒档单独训练，均值为 '+one+'、'+speedValue+'。');
   }
   get('rdScope').textContent=scope();
   get('rdReferenceNote').hidden=arm;
   get('rdRefs').innerHTML=arm?'':Object.entries(COMPRESSION.refs).map(([k,urls])=>'<a href="'+esc(urls[Math.min(urls.length-1,Math.max(idx-1,0))])+'" target="_blank" rel="noopener noreferrer">'+esc(k)+' ↗</a>').join('');
 }
 function refresh(next=idx,quality=metric){
   ready=true;dismiss();idx=next;metric=quality;
   all('[data-rd-ds]').forEach(b=>checked(b,+b.dataset.rdDs===idx));
   all('[data-cohort]').forEach(b=>checked(b,b.dataset.cohort===cohort));
   checked(get('rdPlotMode'),!showTable);checked(get('rdTableMode'),showTable);
   get('rdCanvas').hidden=showTable;root.querySelector('.qualityTabs').hidden=showTable;get('rdTable').hidden=!showTable;
   drawLegend();summary();
   if(showTable)drawTable();else render();
 }
 function switchCohort(k){
   cohort=k;muted.clear();sortKey='method';desc=false;refresh();
 }
 all('[data-rd-ds]').forEach(b=>b.onclick=()=>performanceFigure.select(+b.dataset.rdDs,metric));
 all('[data-cohort]').forEach(b=>b.onclick=()=>switchCohort(b.dataset.cohort));
 // Keep neighbouring curves distinguishable where their rates coincide.
 function highlight(key){
   const on=key&&!muted.has(key);
   plot.querySelectorAll('[data-curve-name],[data-line],[data-label-for],[data-leader]').forEach(el=>{
     const d=el.dataset;
     el.classList.toggle('rdMuted',Boolean(on&&key!==(d.curveName||d.line||d.labelFor||d.leader)));
   });
 }
 legend.onpointerover=e=>{if(e.pointerType!=='touch')highlight(e.target.closest('button')?.dataset.curve)};
 legend.onpointerleave=()=>highlight();
 legend.onfocusin=e=>{if(e.target.matches(':focus-visible'))highlight(e.target.dataset.curve)};
 legend.onfocusout=()=>highlight();
 legend.onclick=e=>{
   const button=e.target.closest('[data-curve]');if(!button)return;
   const k=button.dataset.curve;
   if(muted.has(k))muted.delete(k);else if(visible().length===1)muted.clear();else muted.add(k);
   refresh();
 };
 get('rdTable').onclick=e=>{
   const btn=e.target.closest('[data-rank]');if(!btn)return;
   const k=btn.dataset.rank==='method'?'method':+btn.dataset.rank;
   desc=sortKey===k&&!desc;sortKey=k;drawTable();
   get('rdTable').querySelector('[data-rank="'+k+'"]').focus({preventScroll:true});
 };
 get('rdPlotMode').onclick=()=>{showTable=false;refresh()};
 get('rdTableMode').onclick=()=>{showTable=true;refresh()};
 const point=e=>e.target.closest('[data-method]');
 plot.onpointerover=e=>{if(!pinned&&e.pointerType!=='touch'&&point(e))inspect(point(e))};
 plot.onpointerout=e=>{if(!pinned&&point(e)&&!e.relatedTarget?.closest?.('[data-method]'))dismiss()};
 plot.onfocusin=e=>{if(point(e)?.matches(':focus-visible')){dismiss();inspect(point(e))}};
 plot.onfocusout=()=>{if(!pinned)dismiss()};
 plot.onclick=e=>{
   const pt=point(e);if(!pt||pinned===pt){dismiss();return}
   pinned=pt;inspect(pt);
 };
 plot.onkeydown=e=>{
   if(!point(e))return;
   if([' ','Enter'].includes(e.key)){e.preventDefault();point(e).dispatchEvent(new MouseEvent('click',{bubbles:true}))}
   const dir=({ArrowLeft:-1,ArrowRight:1})[e.key];if(!dir)return;
   e.preventDefault();const arr=Array.from(plot.querySelectorAll('[data-method]'));dismiss();
   arr[(arr.indexOf(point(e))+dir+arr.length)%arr.length].focus();
 };
 const expand=(button,on)=>{get(button.getAttribute('aria-controls')).hidden=!on;button.setAttribute('aria-expanded',String(on))};
 const save=get('rdSave');
 [save,get('rdAbout')].forEach(b=>b.onclick=()=>expand(b,b.getAttribute('aria-expanded')!=='true'));
 document.addEventListener('click',e=>{if(!save.contains(e.target))expand(save,false);if(!plot.contains(e.target))dismiss()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){expand(save,false);dismiss()}});
 function vector(){return withFigureFonts(svg(1440,810,true))}
 function raster(){return figureCanvas(vector())}
 const filename=ext=>'Agentic-GS-'+(cohort==='arms'?'Arms':'Light')+'-'+figureSlugs[idx]+'-'+QUALITY[metric].name+t('-en','-zh')+'.'+ext;
 get('rdSVG').onclick=()=>downloadFigure(svgBlob(vector()),filename('svg'));
 get('rdPNG').onclick=async()=>{const file=filename('png');(await raster()).toBlob(blob=>downloadFigure(blob,file))};
 new ResizeObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(render)}).observe(root);
 window.addEventListener('resize',()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(render)},{passive:true});
 document.fonts.ready.then(render);
 get('viewArms')?.addEventListener('click',()=>{showTable=false;switchCohort('arms')});
 return {refresh,vector,raster};
})();
