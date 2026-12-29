/* An editorial process diagram. All editions use the same two human decisions.
 * The conventional lane illustrates a workflow, not a measured control run. */
'use strict';
const paradigmFigure=(()=>{
 const get=id=>document.getElementById(id);
 const panel=get('researchFlow'),notes=get('caseNote'),link=get('caseLink');
 const choices=Array.from(get('paradigmCases').querySelectorAll('button'));
 const ink='#112441',slate='#41587a',pale='#aabbd1',blue='#2454d3';
 const esc=figureInk.escape;
 let selected='overview';
 function content(){
   const cases={
    overview:{
     prompt:t('Frame the question','提出问题'),measure:t('Set the criteria','设定评价标准'),
     actions:[t('Test a change','检验改动'),t('Compare results','对照基线'),t('Retest','改变条件复验')],
     details:[t('Edit the code','Agent 根据假设修改代码'),t('Compare with baseline','记录改进与退步'),t('Vary the constraints','检验改动的适用范围')],
     decision:t('Assess the evidence','评估实验证据'),future:t('Choose the next test','决定下一步研究方向'),
     note:t('An agent uses each result to revise its code. Researchers decide which changes merit further testing.',
       'Agent 根据实验反馈迭代代码，研究者判断哪些改动值得继续验证。'),
     label:t('Compare results','查看性能对比'),href:'#performance'
    },
    reconstruction:{
     prompt:t('Reconstruct faster','缩短重建时间'),measure:t('Preserve image quality','衡量重建画质'),
     paths:['0.5 s','1 s','10 s'],
     actions:[t('Training budgets','训练时限'),t('Compare designs','比较方案'),t('Repeat the fit','重训复测')],
     details:[t('Start from the same code','从同一份代码出发'),t('Measure time and quality','测量耗时和画质'),t('Check all 13 scenes','在 13 个场景复测')],
     decision:t('Compare quality','对比重建画质'),future:t('Check time limits','核对训练耗时'),
     note:t('We trained each Fast configuration again on all 13 development scenes. The largest difference in mean PSNR from the original runs was 0.010 dB.',
       '在 13 个开发场景上重新训练 Fast 的三个档位，平均 PSNR 与定稿值的最大差异为 0.010 dB。'),
     label:t('View replication results','查看复现结果'),href:'#reproduction'
    },
    compression:{
     prompt:t('Reduce file size','压缩模型体积'),measure:t('Preserve detail','保留场景细节'),
     paths:[],
     actions:[t('Fit once','共享训练'),t('Prune and refine','剪枝与微调'),t('Encode each size','按档编码')],
     details:[t('Start from Fast','从 Fast 出发'),t('Recover fine details','恢复场景细节'),t('11 standalone files','11 份文件独立解码')],
     decision:t('Compare curves','比较率失真曲线'),future:t('Size and quality','对比体积与画质'),
     note:t('Light trains once per scene. It prunes and refines the model at each step, then exports 11 files that decode independently.',
       'Light 每景训练一次，逐档剪枝与微调，导出 11 份可独立解码的文件。'),
     label:t('View compression results','查看压缩曲线'),href:'#compression'
    }
   };
   return cases[selected];
 }
 const stroke=(path,c,w=1.7,attr='')=>'<path d="'+path+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round" '+attr+'/>';
 const circle=(x,y,r,fill,c='none',w=1.7)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+c+'" stroke-width="'+w+'"/>';
 const txt=(x,y,word,size,color=ink,weight=520,anchor='middle',attr='')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+size+'" fill="'+color+'" font-weight="'+weight+'" '+attr+'>'+esc(word)+'</text>';
 const mid=(x,y,k,shape)=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+shape+'</g>';
 const tip=(x,y,color,angle=0)=>mid(x,y,1,'<path d="M-8 -4.5L0 0L-8 4.5" fill="none" stroke="'+color+'" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" transform="rotate('+angle+')"/>');
 const track=(a,b,y,c)=>stroke('M'+a+' '+y+'H'+b,c)+tip(b,y,c);
 // The same five positions track who defines, runs and evaluates a test.
 const frame=(x,y,w,h,line,fill='#fff',r=10)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+line+'" stroke-width="1.15"/>';
 const conventional=()=>t('Conventional research','传统研究流程');
 const researcher=()=>t('Researcher','研究者');
 const cycle=()=>t('Revise and repeat','根据反馈迭代');
 const roles=()=>[researcher(),'Agent',researcher()];
 const manual=()=>[t('Set criteria','设定标准'),t('Edit code','修改代码'),t('Run tests','开展实验'),t('Check results','核对结果'),t('Review evidence','评估证据')];
 // Camera frustum, displaced samples, fitted curves, repeated runs and a frontier.
 function glyph(i,c){
   const draw=(path,w=1.55,attr='')=>stroke(path,c,w,attr);
   const ghost=path=>draw(path,1.25,'opacity=".5" stroke-dasharray="2.5 3"');
   const dot=(x,y)=>circle(x,y,2.2,'white',c,1.55);
   if(i===0)return draw('M-16 0L5 -10L15 -5V9L5 14L-16 0M5 -10V14M-16 0L15 -5M-16 0L15 9')+dot(-16,0);
   if(i===1)return ghost('M-17 9L-6 -3L5 5L17 -11')+draw('M-17 9L-6 -3L5 -11L17 -11')+dot(-17,9)+dot(-6,-3)+dot(5,-11)+dot(17,-11);
   if(i===2)return draw('M-17 11H18',1.15)+ghost('M-17 8C-9 8 -14 -6 -5 -6S1 8 17 8')+draw('M-17 8C-6 8 -2 8 1 -5S8 -14 10 -4S13 8 17 8');
   if(i===3)return draw('M-15 1V-6Q-15 -10 -11 -10H13L8 -14M13 -10L8 -6M15 -1V6Q15 10 11 10H-13L-8 14M-13 10L-8 6')+circle(0,0,2.5,c);
   return draw('M-16 -12V12H17M-12 6L-4 -5L12 -11')+dot(-4,-5)+dot(12,-11)+circle(2,3,1.6,c)+circle(12,-1,1.6,c);
 }
 function steps(c){
   const details=[...c.details];
   if(selected==='reconstruction')details[0]=c.paths.join('  /  ');
   return [c.prompt,...c.actions,c.decision].map((title,i)=>({title,sub:[c.measure,...details,c.future][i]}));
 }
 function wide(c){
   const x=i=>128+236*i;
   const line='#dbe3ee',smoke='#64758c',accent='#305acc';
   let s=frame(1,5,1198,158,'#e3e8f0','#fafbfd',14);
   s+=txt(28,43,conventional(),21,'#42546e',605,'start');
   s+=txt(1172,42,t('Researchers run each experiment','研究者执行每一轮实验'),16,smoke,470,'end');
   manual().forEach((name,i)=>{
     const cx=x(i);
     s+=frame(cx-101,64,202,76,line);
     s+=mid(cx,86,.79,glyph(i,smoke))+txt(cx,123,name,17.5,'#465b76',535);
     if(i<4)s+=track(cx+106,cx+130,102,pale);
   });
   s+=frame(1,181,1198,300,'#d5e2fa','#f5f8ff',14);
   s+=txt(28,220,'Agentic GS',22,ink,635,'start');
   s+=txt(1172,219,t('Researchers set the criteria and review the evidence','研究者设定标准并评估证据'),16,slate,475,'end');
   const labels=roles();
   [0,2,4].forEach((k,index)=>{
     const cx=x(k),gap=index===1?42:65,radius=index===1?336:100;
     const lineColor=index===1?'#9db6f2':'#c3d0e3';
     s+=stroke('M'+(cx-radius)+' 255H'+(cx-gap)+'M'+(cx+gap)+' 255H'+(cx+radius),lineColor,1.2);
     s+=txt(cx,260,labels[index],16,index===1?blue:slate,575);
   });
   steps(c).forEach(({title,sub},i)=>{
     const cx=x(i),agent=i>0&&i<4;
     s+=frame(cx-101,278,202,126,agent?'#b5caf8':'#d1dcec');
     s+=mid(cx,310,1.12,glyph(i,agent?blue:slate));
     s+=txt(cx,356,title,17.4,agent?'#163e9c':ink,605);
     s+=txt(cx,382,sub,14.5,slate,440);
     if(i<4)s+=track(cx+106,cx+130,341,i===1||i===2?accent:'#8499ba');
   });
   s+=stroke('M836 405V431Q836 444 823 444H687 M513 444H377Q364 444 364 431V410',accent,1.5)+tip(364,410,accent,-90);
   s+=txt(600,449,cycle(),16,blue,535);
   return s;
 }
 function compact(c){
   let s=frame(1,3,380,122,'#e0e6ee','#fafbfd',12);
   s+=txt(17,30,conventional(),18,slate,610,'start');
   s+=txt(17,52,t('Researchers run each experiment','研究者执行每一轮实验'),14,slate,450,'start');
   [t('Plan','提出问题'),t('Experiment','开展实验'),t('Review','评估证据')].forEach((title,i)=>{
     const cx=65+126*i;
     s+=frame(cx-51,67,102,41,'#dce3ec')+txt(cx,93,title,14.8,slate,555);
     if(i<2)s+=track(cx+54,cx+70,87.5,pale);
   });
   s+=frame(1,139,380,456,'#d5e2fa','#f5f8ff',12);
   s+=txt(17,172,'Agentic GS',19,ink,630,'start');
   steps(c).forEach(({title,sub},i)=>{
     const y=188+81*i,agent=i>0&&i<4;
     s+=frame(16,y,316,66,agent?'#b5caf8':'#d1dcec');
     s+=mid(45,y+33,.94,glyph(i,agent?blue:slate));
     s+=txt(77,y+27,title,16.5,agent?'#163e9c':ink,610,'start');
     s+=txt(77,y+49,sub,14.25,slate,440,'start');
     if(i<4)s+=stroke('M174 '+(y+66)+'v12','#91a5c6',1.25)+mid(174,y+78,.74,tip(0,0,slate,90));
   });
   s+=txt(331,171,t('Researcher · Agent · Researcher','研究者 · Agent · 研究者'),13.7,slate,510,'end');
   s+=stroke('M332 464H345Q356 464 356 453V313Q356 302 345 302H336',blue,1.55)+tip(336,302,blue,180);
   s+=mid(358,383,1,'<g transform="rotate(-90)">'+frame(-48,-11,96,22,'none','#f5f8ff')+txt(0,5,t('Agent loop','Agent 迭代'),14,blue,550)+'</g>');
   return s;
 }
 function markup(narrow=false,print=false){
   const c=content(),width=narrow?382:print?1440:1200,height=narrow?600:print?810:493;
   const heading=t('A shift in research practice','科研范式的转变');
   const desc=t('Researchers define the question and decide how to evaluate it. In Agentic GS, an agent tests a code change against a baseline and checks it again under new constraints. Researchers review the evidence and choose the next question.',
   '研究者提出问题，设定评价标准。在 Agentic GS 中，Agent 修改代码，对照基线，再改变约束复验。研究者依据实验结果决定下一步。');
   let s='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'" role="img" aria-labelledby="wfTitle wfDesc" font-family="Inter, PingFang SC, Microsoft YaHei, Noto Sans CJK SC, Arial, sans-serif" letter-spacing="-.015em"><title id="wfTitle">'+heading+'</title><desc id="wfDesc">'+desc+' '+esc(c.note)+'</desc><defs></defs><rect width="100%" height="100%" fill="#fff"/>';
   if(print){
      const serif='font-family="Newsreader, Noto Serif CJK SC, Georgia, serif" letter-spacing="-.033em"';
      s+='<text x="58" y="74" font-size="54" fill="'+ink+'" '+serif+'>Agentic <tspan fill="'+blue+'" font-style="italic">GS</tspan></text>';
      s+=txt(1382,71,heading,34,ink,485,'end',serif)+stroke('M58 100H1382','#9bacbf',1);
      s+=mid(60,126,1.1,wide(c))+stroke('M58 697H1382','#b7c6d9',1.2);
      const caseTitle=choices.find(b=>b.dataset.case===selected).textContent;
      s+=txt(59,739,caseTitle,20,blue,575,'start')+txt(1382,739,'RSI-3D Team',18,slate,520,'end');
      s+=txt(59,779,c.note,16.2,slate,445,'start');
   }else s+=narrow?compact(c):wide(c);
   return s+'</svg>';
 }
 function preview(){
   return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" font-family="Inter, Noto Sans CJK SC, sans-serif">'+
     '<rect width="1200" height="630" fill="white"/><text x="43" y="73" font-family="Newsreader, Georgia, serif" font-size="55" font-weight="460" fill="'+ink+'" letter-spacing="-2">Agentic <tspan font-style="italic" fill="'+blue+'">GS</tspan></text>'+
     txt(1152,66,t('A new research paradigm for 3D vision','三维视觉研究的新范式'),28,ink,490,'end','font-family="Newsreader, Noto Serif CJK SC, serif"')+
     stroke('M46 100H1154','#c3d0df',1.2)+mid(49,123,.92,wide(content()))+
     stroke('M46 584H1154','#c3d0df',1.2)+txt(46,613,'Agentic GS Fast   ·   Agentic GS Light',17,slate,500,'start')+
     txt(1154,613,'RSI-3D Team',16,slate,515,'end')+'</svg>';
 }
 const vector=()=>withFigureFonts(markup(false,true));
 const raster=()=>figureCanvas(vector());
 const small=matchMedia('(max-width:825px)');
 function render(){
   const c=content();
   choices.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.case===selected)));
   panel.innerHTML=markup(small.matches);
   notes.textContent=c.note;link.href=c.href;link.querySelector('span').textContent=c.label;
 }
 choices.forEach((b,i)=>{
   b.onclick=()=>{selected=b.dataset.case;render()};
   b.onkeydown=e=>{
     if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
     e.preventDefault();const next=choices[(i+(e.key==='ArrowRight'?1:-1)+choices.length)%choices.length];next.focus();next.click();
   };
 });
 small.addEventListener('change',render);
 get('saveParadigm').onclick=async()=>{
   const filename='Agentic-GS-paradigm-'+selected+t('-en','-zh')+'.png';
   (await raster()).toBlob(blob=>downloadFigure(blob,filename));
 };
 return {render,vector,raster,preview};
})();
