/* A single SVG renderer for the page and the two publication formats. */
'use strict';
// Both plots follow the same dataset and quality selection. All scales use
// measured values. LPIPS keeps the conventional increasing vertical axis.
const QUALITY=[
 {name:'PSNR',label:'PSNR (dB) ↑',speed:3,precision:3,unit:' dB'},
 {name:'SSIM',label:'SSIM ↑',speed:10,precision:4,unit:''},
 {name:'LPIPS',label:'LPIPS ↓',speed:11,precision:4,unit:''}
];
const figureSlugs=['All-13','Mip360','Tanks-Temples','Deep-Blending'];
function qualityScale(values,extra=.16){
 const min=Math.min(...values),max=Math.max(...values),span=Math.max(.0001,max-min);
 const raw=span/4.8,base=10**Math.floor(Math.log10(raw));
 const step=[1,2,2.5,4,5,10].find(n=>n*base>=raw)*base;
 const digits=Math.max(0,-Math.floor(Math.log10(step))+((step/base).toFixed(1)==='2.5'?1:0));
 return {lo:min-span*extra,hi:max+span*extra,step,digits};
}
function withFigureFonts(image){
 const fonts=FIGURE_TYPE.map(([family,style,content])=>'@font-face{font-family:'+(family==='Plate'?'Newsreader':family)+';font-style:'+style+';font-weight:100 900;src:url(data:font/woff2;base64,'+content+') format("woff2")}');
 return image.replace('<defs>','<defs><style>'+fonts.join('')+'</style>');
}
const svgBlob=source=>new Blob([source],{type:'image/svg+xml;charset=utf-8'});
async function figureCanvas(source){
 const url=URL.createObjectURL(svgBlob(source));
 try{
   const img=new Image();img.src=url;await img.decode();
   const page=document.createElement('canvas');page.width=2880;page.height=1620;
   page.getContext('2d').drawImage(img,0,0,page.width,page.height);
   return page;
 }finally{URL.revokeObjectURL(url)}
}
function downloadFigure(blob,filename){
 const u=URL.createObjectURL(blob),a=document.createElement('a');
 a.download=filename;a.href=u;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(u),30000);
}
// The two panels and their SVG exports share the same typography, marks
// and line engraving. Per-panel gradient IDs also work when printed together.
const figureInk=(()=>{
 const primary='#1d49c6',lineInk='#2559e0',ink='#12223d',secondary='#304865',gray='#596c84';
 // The key stays with a method across datasets, sorts, chart, table and downloads.
 const colors={
   'instant-default':['#9964d6','#7345ab'],'instant-quality':['#6845bf','#55349c'],
   'perf-ultrafast':['#48af84','#29805f'],'perf-balanced':['#14a698','#017b72'],
   'perf-quality':['#078788','#07676d'],'perf-qualityplus':['#05729a','#095f81'],
   'fastgs':['#ec9229','#a8600a'],'fastgs-big':['#e05d2a','#ac471e'],
   'skipgs':['#cc4473','#ab305c'],'sadgs':['#89a637','#5d771d'],'3dgs':['#6c7790','#4b5a75']
 };
 const pigment=k=>colors[k]||[lineInk,primary];
 const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const tx=(x,y,str,size,col,wt=470,align='start',style='')=>'<text x="'+x+'" y="'+y+'" fill="'+col+'" font-size="'+size+'" text-anchor="'+align+'" font-weight="'+wt+'" '+style+'>'+escape(str)+'</text>';
 const path=(d,c,width=1,extra='')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+width+'" fill="none" '+extra+'/>';
 const dot=(x,y,r,c,other='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" '+other+'/>';
 const mark=(x,y,c,r=1)=>{
   if(c){
     return dot(x,y,r*10.9,c,'opacity=".115"')+dot(x,y,7.4*r,'#fff')+dot(x,y,5.85*r,c);
   }
   let mark='';
   for(let n=6;n>0;n--){
     const angle=-32;
     mark+='<ellipse cx="'+x+'" cy="'+y+'" transform="rotate('+angle+' '+x+' '+y+')" rx="'+(r*(7+n*3.15))+'" ry="'+(r*(6+n*1.44))+'" fill="'+lineInk+'" fill-opacity="'+(.115-.014*n)+'" stroke="'+lineInk+'" stroke-opacity="'+(.70-.089*n)+'" stroke-width="'+(.88*r)+'"/>';
   }
   return mark+dot(x,y,7.65*r,'#fff')+dot(x,y,5.25*r,lineInk);
 };
 const family='font-family="Newsreader, Georgia, serif" style="font-variant-numeric:lining-nums proportional-nums"';
 const halo='paint-order="stroke" stroke="white" stroke-opacity=".96" stroke-width="3.5" stroke-linejoin="round"';
 const ctx=document.createElement('canvas').getContext('2d');
 const labelWidth=(s,size,weight)=>{
   ctx.font=weight+' '+size+'px Inter, Arial, sans-serif';
   return Math.ceil(ctx.measureText(s).width);
 };

 const trace=pts=>'M'+pts.map(a=>a.x+','+a.y).join('L');
 function background(id){
   let output='';
   output+='<defs><linearGradient id="'+id+'Wash" x1="0" y1="0" x2=".12" y2="1"><stop stop-color="'+lineInk+'" stop-opacity=".115"/><stop offset="1" stop-color="'+lineInk+'" stop-opacity="0"/></linearGradient>';
   output+='<linearGradient id="'+id+'Trail" x2="0" y2="1"><stop stop-color="'+lineInk+'" stop-opacity=".46"/><stop offset=".82" stop-color="'+lineInk+'" stop-opacity=".02"/><stop offset="1" stop-color="'+lineInk+'" stop-opacity="0"/></linearGradient>';
   output+='</defs><rect width="100%" height="100%" fill="#fff"/>';

   return output;
 }
 function contours(id,own,bottom,mobile,compact,print){
   let output='';
   const line=trace(own);
   const area=line+'V'+bottom+'H'+own[0].x+'Z';
   output+='<path d="'+area+'" fill="url(#'+id+'Wash)"/>';
   // Fine engraved lines below the measured polyline fade into the paper.
   const n=mobile?23:compact?35:print?55:46;
   let shade='';
   for(let i=1;i<n;i++){
     const r=i/n,yy=a=>a.y+(bottom-a.y)*r;
     shade+='M'+own.map(a=>a.x.toFixed(1)+','+yy(a).toFixed(1)).join('L');
   }
   output+=path(shade,'url(#'+id+'Trail)',mobile?.56:.7);

   return output;
 }
 function number(x,y,value,unit,label,qualitySize,units){
   return '<text x="'+x+'" y="'+y+'" fill="'+ink+'" '+halo+' '+family+' font-size="'+qualitySize+'" letter-spacing="-.04em" font-weight="490">'+value+'<tspan font-family="Inter,Arial,sans-serif" font-size="'+units+'" dx="4" font-weight="480" fill="'+secondary+'" letter-spacing="-.015em">'+unit.trim()+'</tspan><tspan font-family="Inter,Arial,sans-serif" dx="9" font-size="'+units+'" font-weight="460" fill="'+gray+'" letter-spacing="-.02em">·  '+label+'</tspan></text>';
 }
 return {ink,secondary,gray,lineInk,primary,colors,pigment,path,tx,dot,mark,family,halo,labelWidth,escape,trace,background,contours,number};
})();
const performanceFigure=(()=>{
 const by=id=>document.getElementById(id);
 const root=by('performance'),plot=by('scenePlot'),tip=by('plotTip');
 const datasets=Array.from(root.querySelectorAll('[data-ds]')),legend=Array.from(root.querySelectorAll('[data-series]'));
 const {ink,secondary,gray,lineInk,colors,pigment,path,tx,dot,mark,family,halo,labelWidth,escape}=figureInk;
 const selected=new Set(['ours','ref']);
 const bounds=[[26.53,29.97,.5,2100],[26.76,30.20,.5,2200],[22.97,27.17,.5,1600],[29.33,31.78,.5,2200]];
 const datasetTitle=()=>idx?FIGURES[idx].title:t('All 13 scenes','全部 13 景');
 const repos={'instant-default':'InstantGS','instant-quality':'InstantGS','perf-ultrafast':'PERF-GS','perf-balanced':'PERF-GS','perf-quality':'PERF-GS','perf-qualityplus':'PERF-GS',fastgs:'FastGS','fastgs-big':'FastGS',skipgs:'SkipGS',sadgs:'SAD-GS','3dgs':'3DGS'};
 const fmt=(a,n=2)=>a.toLocaleString('en-US',{minimumFractionDigits:n,maximumFractionDigits:n});
 const select=(dataset,field)=>{
   idx=dataset;metric=field;
   if(showTable && field!==null){order=QUALITY[field].speed;reverse=false}
   refresh();
 };
 const values=()=>FIGURES[idx].data.filter(r=>selected.has(r[4]));
 const flag=(b,on)=>b.setAttribute('aria-pressed',String(on));
 let metric=0,idx=0,showTable=false,order=2,reverse=false,pinned='',animation,started=false;
 const scope=()=>t('Mean over '+FIGURES[idx].count+' scenes · RTX 4090 · Seed 0. Agentic GS Fast and InstantGS share the same training clock.',FIGURES[idx].count+' 景等权均值 · RTX 4090 · 种子 0。Agentic GS Fast 与 InstantGS 使用相同的训练计时口径。');
 const axis=()=>t('Training time per scene','每场景训练耗时');
 const scaleNote=()=>t('seconds, log scale','秒，对数坐标');
 const marker=(x,y,k,r=1)=>mark(x,y,colors[k]?.[0],r);
 legend.forEach(b=>{
   const ours=b.dataset.series==='ours';
   const mark=ours?marker(22,16,'a1',.88):['instant-quality','perf-balanced','fastgs','skipgs'].map((k,i)=>dot(7+i*10,16,6.9,pigment(k)[0],'stroke="white" stroke-width="1.6"')).join('');
   b.querySelector('i').innerHTML='<svg aria-hidden="true" viewBox="0 0 44 32">'+mark+'</svg>';
 });
 function svg(w,h,print=false){
   const data=values(),mobile=w<610,compact=w<930;
   const [psLo,psHi,psStep,maxX]=bounds[idx],q=QUALITY[metric];
   const {lo,hi,step,digits:places}=metric===0?{lo:psLo,hi:psHi,step:psStep,digits:1}:qualityScale(FIGURES[idx].data.map(r=>r[q.speed]),.22);
   const left=print?98:mobile?(places>2?42:35):compact?49:58,right=w-(print?56:mobile?11:27);
   const top=print?146:mobile?12:9,bottom=h-(print?121:mobile?57:67);
   const sx=s=>left+(right-left)*Math.log(s/.262)/Math.log(maxX/.262);
   const sy=p=>bottom-(bottom-top)*(p-lo)/(hi-lo);
   const pts=data.map(r=>({k:r[0],name:r[1],s:r[2],p:r[q.speed],x:sx(r[2]),y:sy(r[q.speed]),our:r[4]==='ours'}));
   const own=pts.filter(a=>a.our),digits=mobile?11.3:compact?12.8:print?16:14;
   const mid=(left+right)/2;
   const short=bottom-top<360;
   let output='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" role="group" aria-label="'+escape(datasetTitle()+' · '+q.label+' / '+axis())+'" font-family="Inter, Arial, PingFang SC, Noto Sans CJK SC, Microsoft YaHei, sans-serif" style="font-variant-numeric:tabular-nums;letter-spacing:-0.012em">';
   output+='<title>'+escape('Agentic GS Fast · '+datasetTitle())+'</title>';
   output+=figureInk.background('speed');
   if(print){
     output+='<text x="54" y="75" fill="'+ink+'" '+family+' font-size="55" font-weight="460" letter-spacing="-2.1">Agentic <tspan fill="#2a54c0" font-style="italic">GS</tspan> Fast</text>';
     output+=tx(right,68,datasetTitle(),31,ink,475,'end',family);
     output+=path('M54 99H'+right,'#96a5bd')+tx(54,137,q.label,17,ink,580);
     output+=tx(54,h-23,scope(),15,gray)+tx(right,h-23,'RSI-3D Team',15,gray,550,'end');
     output+=path('M54 '+(h-49)+'H'+right,'#cbd4e2');
   }
   // Measured limits and true logarithmic spacing. Unlabelled ticks subdivide each decade.
   const ticks=(mobile?[.5,1,10,100,1000]:[.5,1,3,10,30,100,300,1000,3000]).filter(s=>s<maxX*.98);
   for(const s of ticks){
     const x=sx(s),major=Number.isInteger(Math.log10(s));
     if(major)output+=path('M'+x+' '+top+'V'+bottom,'#d6e0ec',.9,'stroke-dasharray="3 5"');
     output+=tx(x,bottom+(mobile?21:25),fmt(s,s<1?1:0),digits,major?secondary:gray,major?535:445,'middle');
   }
   if(!mobile)for(let exp=-1;exp<=3;exp++){
     for(let unit=1;unit<10;unit++){
       const s=unit*Math.pow(10,exp),x=sx(s);
       if(x<left||x>right)continue;
       output+=path('M'+x+' '+bottom+'v'+(ticks.includes(s)?6:3),ticks.includes(s)?'#7c8da4':'#bccada',1);
     }
   }
   for(let p=Math.ceil(lo/step)*step;p<=hi;p+=step){
     const y=sy(p);
     if(bottom-y>10)output+=path('M'+left+' '+y+'H'+right,'#e1e6ef',1);
     output+=tx(left-(mobile?7:13),y+digits*.35,p.toFixed(places),digits,secondary,455,'end');
     output+=path('M'+(left-4)+' '+y+'h4','#a7b5c9',1.05);
   }
   const axisSize=mobile?11.6:compact?13:print?17:15;
   output+='<text x="'+mid+'" y="'+(bottom+(mobile?48:54))+'" fill="'+ink+'" font-size="'+axisSize+'" font-weight="555" text-anchor="middle">'+axis()+'<tspan fill="'+gray+'" font-weight="405"> ('+scaleNote()+')</tspan></text>';
   if(own.length){
     const line=figureInk.trace(own);
     output+=figureInk.contours('speed',own,bottom,mobile,compact,print);
     output+=path(line,'white',6)+path(line,lineInk,mobile?2.3:print?3.4:2.95,'stroke-linejoin="round"');
   }
   output+=path('M'+left+' '+bottom+'H'+right,'#93a6c0',1.12);
   const obstacles=pts.map(a=>{
     const b=a.our?(mobile?12:19):(mobile?7:9);
     return {x:a.x-b,y:a.y-b*.78,w:2*b,h:b*1.7};
   });
   for(let i=1;i<own.length;i++){
     const a=own[i-1],b=own[i];
     for(let u=.02;u<1;u+=.025)obstacles.push({x:a.x+(b.x-a.x)*u-2,y:a.y+(b.y-a.y)*u-2,w:4,h:4});
   }
   const collide=(a,b,pad=4)=>a.x<b.x+b.w+pad&&a.x+a.w+pad>b.x&&a.y<b.y+b.h+pad&&a.y+a.h+pad>b.y;
   const presets={
     'instant-default':'br','instant-quality':'tr','perf-ultrafast':'bl','perf-balanced':'ll',
     'perf-quality':'tl','perf-qualityplus':'tr',fastgs:'tr','fastgs-big':'tr',skipgs:'br',sadgs:'bc','3dgs':'tl'
   };
   const titles={},leaders={},labels={};
   const qualitySize=print?35:compact?23:short?25:30;
   function place(a){
     const {k,x,y,our}=a;
     // The legend and accessible labels carry the full release name.
     const name=our?a.name.replace(/^Agentic GS Fast \((.+)\)$/,'Fast · $1'):a.name;
     const size=our?(mobile?(w<315?11.75:13):compact?15:print?20:short?16:17.5):(mobile?11:compact?12.7:print?17.5:15.5);
     const wt=our?645:565;
     const subsize=mobile?(w<315?10.6:11.5):compact?13:print?15:15.5;
     const annotate=our||print;
     const details=fmt(a.p,our?q.precision:q.precision-1)+q.unit+'  ·  '+fmt(a.s,our?3:a.s<30?2:1)+' s';
     const full=our&&!mobile;
     const width=Math.max(labelWidth(name,size,wt),annotate?labelWidth(details,subsize,500):0,full?Math.max(qualitySize*5.7,compact?153:print?210:183):0);
     const height=full?size+qualitySize+7:annotate?size+subsize+(mobile?7:10):size+3;
     const gap=mobile?(w<315?8.5:10):our?25:compact?15:print?26:21;
     const first=our?({a05:'br',a1:'up',a10:'rr'})[k]:presets[k];
     let box;
     for(const more of [0,10,21,35,51,68]){
       const g=gap+more;
       const options={
        rr:[g+4,-height/2],ll:[-g-width-4,-height/2],tc:[-width/2,-height-g],bc:[-width/2,g],
        tl:[-width-g,-height-g*.68],tr:[g,-height-g*.68],bl:[-width-g,g*.68],br:[g,g*.68],
        up:[-width*(print?.86:.79),-height-g*1.40],down:[-width*.13,g+2]
       };
       const choices=mobile&&our?[k==='a05'?'down':k==='a10'?'rr':'br','tr','up','down','tc','bc','rr','ll','br']:our?[first,'rr','down','br','tc','tl','bl','up']: [first,'rr','ll','tr','tl','br','bl','tc','bc'];
       for(const key of choices){
         const [dx,dy]=options[key];
         const b={x:Math.max(left+2,Math.min(right-width,x+dx)),y:y+dy,w:width,h:height};
         if(b.y<(print?top-10:-2)||b.y+height>bottom-5||obstacles.some(c=>collide(b,c,mobile?2:5)))continue;
         box=b;break;
       }
       if(box)break;
     }
     if(!box){
       // Narrow screens sometimes exhaust the eight compass positions.
       let best=Infinity;
       for(let by=top;by+height<bottom-3;by+=3)for(let bx=left+2;bx+width<=right;bx+=3){
          const b={x:bx,y:by,w:width,h:height};
          const dx=Math.max(bx-x,x-bx-width,0),dy=Math.max(by-y,y-by-height,0);
          const score=dx*dx+dy*dy+.05*((bx+.5*width-x)**2+(by+.5*height-y)**2);
          if(score>=best||obstacles.some(c=>collide(b,c,2)))continue;
          best=score;box=b;
       }
     }
     if(!box)return;
     obstacles.push(box);labels[k]=box;
     const lx=Math.max(box.x,Math.min(box.x+width,x)),ly=Math.max(box.y,Math.min(box.y+height,y));
     const d=Math.hypot(lx-x,ly-y);
     if(d>=(mobile?11:our?32:12)){
       const lead='M'+x+' '+y+'L'+(lx-5*(lx-x)/d)+' '+(ly-5*(ly-y)/d);
       leaders[k]=path(lead,pigment(k)[0],mobile?.88:1.25,'stroke-opacity=".55"');
     }
     titles[k]=tx(box.x,box.y+size*.91,name,size,pigment(k)[1],wt,'start',halo);
     if(full){
       const yText=box.y+height-2;
       const units=compact?12:print?17:14.5;
       titles[k]+=figureInk.number(box.x,yText,fmt(a.p,q.precision),q.unit,fmt(a.s,3)+' s',qualitySize,units);
     }else if(annotate){
       titles[k]+=tx(box.x,box.y+height-2,details,subsize,our?ink:gray,our?530:425,'start',halo);
     }
   }
   // Allocate the tight clusters before the isolated labels.
   const crowd=a=>pts.reduce((n,b)=>n+(Math.abs(a.x-b.x)<140&&Math.abs(a.y-b.y)<68),0);
   own.forEach(place);
   pts.filter(a=>!a.our).sort((a,b)=>crowd(b)-crowd(a)).forEach(place);
   output+=Object.values(leaders).join('');
   if(!print)output+='<path data-hair="" stroke="#647fa7" stroke-width="1.05" stroke-dasharray="4 4" fill="none" visibility="hidden"/>';
   for(const a of pts){
     const {x,y,k,our}=a;
     const title=escape(a.name+', '+fmt(a.s,3)+' s, '+fmt(a.p,q.precision)+q.unit);
     output+='<g style="--mark:'+pigment(k)[0]+';--mark-ink:'+pigment(k)[1]+'" class="point '+(our?'primary':'reference')+(print?'':' datum')+'" '+(print?'':'role="button" aria-label="'+title+'" tabindex="0" data-key="'+k+'" data-x="'+x+'" data-y="'+y+'" data-left="'+left+'" data-bottom="'+bottom+'"')+'>';
     if(print)output+='<title>'+title+'</title>';
     output+=marker(x,y,k,mobile?.7:compact?.86:print?1.11:1);
     if(!print){
       output+=dot(x,y,our?18:12,'transparent','class="hit"');
       const z=labels[k];
       if(z)output+='<rect x="'+z.x+'" y="'+z.y+'" width="'+z.w+'" height="'+z.h+'" fill="transparent"/>';
     }
     output+=(titles[k]||'')+'</g>';
   }
   return output+'</svg>';
 }
 function source(r){
   if(r[7])return '<a href="'+escape(r[7])+'" target="_blank" rel="noopener noreferrer">'+escape(repos[r[0]])+' ↗</a>';
   if(r[4]==='ours')return t('Seed 0','种子 0');
   return t('Local measurement','本地实测');
 }
 function table(){
   const compactHeading=(en,cn,sm,sc)=>'<span class="longHead">'+t(en,cn)+'</span><span class="briefHead">'+t(sm,sc)+'</span>';
   const headings=[t('Method','方法'),compactHeading('Training time','训练时长','Time','耗时')+' <i>(s)</i>', 'PSNR <i>(dB)</i>', 'SSIM','LPIPS'];
   const lowerIsBetter=k=>k===2||k===11;
   const sorted=values().sort((a,b)=>(a[order]-b[order])*(lowerIsBetter(order)!==reverse?1:-1));
   const [lo,hi,_,high]=bounds[idx];
   const pos=(r,key)=>100*(key===2?Math.log(r[2]/.262)/Math.log(high/.262):(r[3]-lo)/(hi-lo));
   const metric=(r,key)=>{
      const anchors=values().map(row=>'<i style="left:'+pos(row,key).toFixed(3)+'%"></i>').join('');
      return '<div class="metricCell"><em>'+fmt(r[key],3)+'</em><span class="strip" aria-hidden="true" title="'+(key===2?t('Time in seconds · log scale','用时（秒）· 对数刻度'):t('PSNR in dB · linear scale','PSNR（dB）· 线性刻度'))+'">'+anchors+'<b style="left:'+pos(r,key).toFixed(3)+'%"></b></span></div>';
   };
   const nameCell=r=>{
     const name=escape(r[1]);
     const compactName=r[4]==='ours'?name.replace(/^Agentic GS Fast \((.+)\)$/,'Fast · $1'):name;
     const symbol='<svg class="methodGlyph" aria-hidden="true" viewBox="0 0 44 32">'+marker(22,16,r[0],.83)+'</svg>';
     return '<span class="rowIdentity">'+symbol+name+'</span><button class="readRow" aria-expanded="false" aria-label="'+escape(r[1]+' · SSIM / LPIPS')+'">'+compactName+'</button>';
   };
   const heading=(v,i)=>{
     const key=[null,2,3,10,11][i],chosen=key===order,ascending=lowerIsBetter(key)!==(chosen&&reverse);
     const arrow='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="'+(ascending?'M8 2v12M3 9l5 5 5-5':'M8 14V2M3 7l5-5 5 5')+'"/></svg>';
     const content=!key?v:'<button data-sort="'+key+'">'+v+arrow+'</button>';
     return '<th scope="col" '+(chosen?'aria-sort="'+(ascending?'ascending':'descending')+'"':'')+'>'+content+'</th>';
   };
   const row=r=>'<tr class="row-'+r[4]+'" style="--mark:'+pigment(r[0])[0]+';--mark-ink:'+pigment(r[0])[1]+'"><th scope="row">'+nameCell(r)+'</th><td>'+metric(r,2)+'</td><td>'+metric(r,3)+'</td><td><span class="metricTag">SSIM </span>'+fmt(r[10],4)+'</td><td><span class="metricTag">LPIPS </span>'+fmt(r[11],4)+'</td></tr>';
   by('timeTable').innerHTML='<div class="tableWrap" tabindex="0"><table aria-label="'+escape(datasetTitle())+'"><thead><tr>'+
     headings.map(heading).join('')+'</tr></thead><tbody>'+sorted.map(row).join('')+'</tbody></table></div>';
 }
 by('timeTable').onclick=e=>{
   const more=e.target.closest('.readRow');
   if(more){more.setAttribute('aria-expanded',String(more.getAttribute('aria-expanded')!=='true'));return}
   const sort=e.target.closest('[data-sort]');
   if(!sort)return;
   reverse=order===+sort.dataset.sort&&!reverse;
   order=+sort.dataset.sort;table();by('timeTable').querySelector('[data-sort="'+order+'"]').focus({preventScroll:true});
 };
 function dismiss(){
   pinned='';tip.hidden=true;
   plot.querySelectorAll('.over').forEach(g=>g.classList.remove('over'));
   plot.querySelector('[data-hair]')?.setAttribute('visibility','hidden');
 }
 function focus(g){
   if(!g)return;
   const {key,x,y,left,bottom}=g.dataset;
   plot.querySelectorAll('.over').forEach(el=>el.classList.remove('over'));
   g.classList.add('over');
   const hair=plot.querySelector('[data-hair]');
   hair.setAttribute('d','M'+left+' '+y+'H'+x+'V'+bottom);
   hair.setAttribute('visibility','visible');
   const r=FIGURES[idx].data.find(a=>a[0]===key);
   tip.style.setProperty('--point',pigment(key)[0]);
   hair.setAttribute('stroke',pigment(key)[0]);
   tip.innerHTML='<b>'+escape(r[1])+'</b><strong>'+fmt(r[QUALITY[metric].speed],QUALITY[metric].precision)+(metric?' '+QUALITY[metric].name:' dB')+' &nbsp;·&nbsp; '+fmt(r[2],3)+' s</strong><span>'+escape(r[5])+' · '+escape(r[4]==='ours'?t('Seed 0','种子 0'):t('Reproduced','本地复现'))+'</span>';
   tip.hidden=false;
   tip.style.left=Math.min(plot.clientWidth-tip.offsetWidth-2,Math.max(2,x-tip.offsetWidth/2))+'px';
   const text=g.querySelector('text')?.getBoundingClientRect();
   const above=y-tip.offsetHeight>24;
   const validDown=+y+tip.offsetHeight+24<plot.clientHeight-25;
   const toBottom=!above||(validDown&&text&&text.top<plot.getBoundingClientRect().top+Number(y)-7);
   tip.style.top=(toBottom?+y+23:y-tip.offsetHeight-22)+'px';
 }
 function render(){
   if(showTable)return;
   const width=plot.clientWidth;
   if(!width)return;
   const top=plot.getBoundingClientRect().top;
   // A full chart should fit once the performance section is in view.
   const header=root.closest('.comparison')
     ? top-root.getBoundingClientRect().top+by('top').offsetHeight+32
     : top+scrollY;
   const available=innerHeight-header-80;
   const height=width<600?Math.max(width<315?506:435,Math.min(520,innerHeight*.56)):Math.max(350,Math.min(575,available,Math.max(398,width*.44)));
   plot.innerHTML=svg(width,Math.round(height));
   if(pinned)focus(plot.querySelector('[data-key="'+pinned+'"]'));
   else dismiss();
 }
 function refresh(){
   dismiss();
   datasets.forEach(b=>flag(b,+b.dataset.ds===idx));
   legend.forEach(b=>flag(b,selected.has(b.dataset.series)));
   flag(by('plotMode'),!showTable);flag(by('tableMode'),showTable);
   by('plotCanvas').hidden=by('yAxis').hidden=showTable;
   by('timeTable').hidden=!showTable;
   by('perfScope').textContent=scope();
   const rows=values();
   const q=QUALITY[metric];
   const strongest=rows.reduce((a,b)=>((a[q.speed]-b[q.speed])*(metric===2?-1:1)>=0?a:b));
   const value=fmt(strongest[q.speed],q.precision)+q.unit;
   by('plotFinding').textContent=t(
     strongest[1]+' had the '+(metric===2?'lowest':'highest')+' mean '+q.name+' ('+value+') among the '+rows.length+' configurations shown.',
     '在当前显示的 '+rows.length+' 种配置中，'+strongest[1]+' 的平均 '+q.name+(metric===2?' 最低':' 最高')+'（'+value+'）。'
   );
   document.querySelectorAll('[data-quality]').forEach(b=>flag(b,+b.dataset.quality===metric));
   compressionFigure.refresh(idx,metric);
   const links=new Map(FIGURES[idx].data.filter(r=>r[7]).map(r=>[r[7],source(r)]));
   by('refLinks').innerHTML=Array.from(links.values()).join('');
   if(showTable)table();else render();
   if(!started){
      started=true;

      document.fonts.ready.then(render);
      const redraw=()=>{cancelAnimationFrame(animation);animation=requestAnimationFrame(render)};
      window.addEventListener('resize',redraw,{passive:true});
      new ResizeObserver(redraw).observe(root);
   }
 }
 plot.onpointerover=e=>{if(e.pointerType!=='touch'&&!pinned)focus(e.target.closest('[data-key]'))};
 plot.onpointerout=e=>{
   if(e.pointerType==='touch'||pinned)return;
   if(e.target.closest('[data-key]')&&!e.relatedTarget?.closest?.('[data-key]'))dismiss();
 };
 plot.onfocusin=e=>{if(e.target.matches(':focus-visible')){dismiss();focus(e.target.closest('[data-key]'))}};
 plot.onfocusout=()=>{if(!pinned)dismiss()};
 function toggle(g){if(g.dataset.key===pinned)dismiss();else{pinned=g.dataset.key;focus(g)}}
 plot.onclick=e=>{const g=e.target.closest('[data-key]');if(g)toggle(g);else dismiss()};
 plot.onkeydown=e=>{
   const g=e.target.closest('[data-key]');
   if(!g)return;
   if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle(g)}
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
     e.preventDefault();dismiss();
     const points=Array.from(plot.querySelectorAll('[data-key]')).sort((a,b)=>a.dataset.x-b.dataset.x);
     points[(points.indexOf(g)+(e.key==='ArrowRight'?1:-1)+points.length)%points.length].focus();
   }
 };
 document.querySelectorAll('[data-quality]').forEach(b=>b.onclick=()=>select(idx,+b.dataset.quality));
 datasets.forEach((b,i)=>{
    b.onclick=()=>{idx=i;refresh()};
    b.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){
       e.preventDefault();const next=datasets[(i+(e.key==='ArrowRight'?1:-1)+datasets.length)%datasets.length];next.focus();next.click();
    }};
 });
 legend.forEach(b=>b.onclick=()=>{
    const group=b.dataset.series;
    if(!selected.has(group))selected.add(group);
    else if(selected.size===1)legend.forEach(btn=>selected.add(btn.dataset.series));
    else selected.delete(group);
    refresh();
 });
 by('plotMode').onclick=()=>{showTable=false;refresh()};
 by('tableMode').onclick=()=>{showTable=true;refresh()};
 const expand=(b,on)=>{by(b.getAttribute('aria-controls')).hidden=!on;b.setAttribute('aria-expanded',String(on))};
 const save=by('savePlot');
 [by('aboutComparison'),save].forEach(b=>b.onclick=()=>expand(b,b.getAttribute('aria-expanded')!=='true'));
 document.addEventListener('click',e=>{
    if(!save.contains(e.target))expand(save,false);
    if(!plot.contains(e.target))dismiss();
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){
    if(!by('exports').hidden){expand(save,false);save.focus()}
    dismiss();
 }});
 function vector(){return withFigureFonts(svg(1440,810,true))}
 async function raster(){return figureCanvas(vector())}
 function saveAs(blob,ext){
    const suffix=metric?'-'+QUALITY[metric].name:'';
    downloadFigure(blob,'Agentic-GS-'+figureSlugs[idx]+suffix+t('-en','-zh')+'.'+ext);
 }
 by('getVector').onclick=()=>saveAs(svgBlob(vector()),'svg');
 by('getPNG').onclick=async()=>{const page=await raster();page.toBlob(blob=>saveAs(blob,'png'))};
 return {refresh,vector,raster,select};
})();
const figureLanguage=performanceFigure.refresh;
