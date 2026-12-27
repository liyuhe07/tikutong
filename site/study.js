(()=>{
'use strict';
let BANK,Quiz,index,all,types,today,start,count,submit,chain,nextSet,finish,advance,mastered,book,answered,retryKey,firstIds,replay;
const bridge=window.webkit?.messageHandlers?.study, $=sel=>document.querySelector(sel);
const post=(op,value='')=>bridge?.postMessage({op,value});
let db,page='home',key='',back='home',roundView=false,month=new Date(),tab=0,group=-1,filter=0,query='',sort=0;
let goTimer,saveTimer,toastTimer,screenTimer,reply,restoreCandidate,elapsed=Date.now();
const fmt=n=>String(n).padStart(2,'0'), esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const pct=(a,b)=>b?Math.round(100*a/b)+'%':'—',sum=a=>a.reduce((s,n)=>s+n,0),getS=()=>db.sessions[key], full=s=>count(s)===s.ids.length;
const icons={
 home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1Z',
 book:'M12 6Q7 2 2 5v15q5-3 10 0 5-3 10 0V5q-5-3-10 1v14',
 wrong:'M6 3h14v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm4 0v9l3-2 3 2V3M4 18h16',
 me:'M17 8a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM3 21a9 7 0 0 1 18 0Z',
 back:'m15 4-8 8 8 8',next:'m9 6 6 6-6 6',arrow:'M3 12h17m-7-7 7 7-7 7',close:'M6 6l12 12M6 18 18 6',
 ok:'m4.5 12 5 5 10-11',star:'m12 2 3.1 6.4 7 1-5.1 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5.1-5 7-1Z',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
 target:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM1 12h5m12 0h5M12 1v5m0 12v5',
 time:'M3 10a9 9 0 1 1 1 7M1 6l2 5 5-2M12 7v6l4 2',
 gear:'m10 2-1 2.4-2 .9-2.2-.8-2.2 4 1.7 1.9v3.2l-1.7 1.9 2.2 4 2.2-.8 2 .9 1 2.4h4l1-2.4 2-.9 2.2.8 2.2-4-1.7-1.9v-3.2l1.7-1.9-2.2-4-2.2.8-2-.9L14 2Zm5.6 10a3.6 3.6 0 1 1-7.2 0 3.6 3.6 0 0 1 7.2 0Z',
 repeat:'M3 12a9 9 0 0 1 16-5l2 3m0-6v6h-6M21 12a9 9 0 0 1-16 5l-2-3m0 6v-6h6',
 menu:'M3 6h18M3 12h18M3 18h18',down:'m6 9 6 6 6-6',
 export:'M12 3v12M7 8l5-5 5 5M4 13v8h16v-8',restore:'M12 3v12M7 10l5 5 5-5M4 15v6h16v-6'
};
const icon=(n,w=21,solid=false)=>`<svg aria-hidden="true" width="${w}" height="${w}" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${w<17?2.2:1.65}" fill="${solid?'currentColor':'none'}"><path d="${icons[n]}"/></svg>`;
const art=(done=false)=>`<svg class="art" viewBox="0 0 104 76" stroke="currentColor" stroke-width="1.3" fill="none" stroke-linecap="round"><g transform="rotate(-12 42 39)"><rect x="9" y="10" width="68" height="48" rx="7"/><path d="M20 22h23M20 30h23"/></g><rect x="24" y="22" width="69" height="47" rx="7" style="fill:var(--bg)"/>${done?'<circle cx="58" cy="45" r="13"/><path d="m52 45 4 4 8-9"/>':'<path d="M36 35h20M36 44h44M36 53h31M73 22v13l5-3 5 3V22"/>'}</svg>`;
const btn=(a,label,cls='',attrs='')=>`<button type="button" class="${cls}" data-act="${a}" ${attrs}>${label}</button>`;
const ib=(act,n,label)=>btn(act,icon(n),'icon',`aria-label="${label}"`);
const row=(act,n,title,subtitle='',end='')=>btn(act,`${n?icon(n):''}<span class="f1">${title}${subtitle?`<small>${subtitle}</small>`:''}</span>${end}${icon('next',16)}`,'row');
const strip=(a,b)=>`<div class="strip"><div class="track"><div style="width:${pct(a,b)}"></div></div><span>${a} / ${b}</span></div>`;
const metrics=arr=>'<div class="metrics">'+arr.map(([t,v])=>`<div><small>${t}</small><b>${v}</b></div>`).join('')+'</div>';
const segment=(vals,num,act)=>'<div class="segment">'+vals.map((t,i)=>btn(act+':'+i,t,i===num?'on':'')).join('')+'</div>';
const top=(title,left='',right='')=>`<div class="top ${left?'center':''}">${left}<h1>${title}</h1>${right||'<span class="icon"></span>'}</div>`;
const select=(name,choices,current)=>`<select aria-label="${name}" data-setting="${name}">${choices.map(([v,t])=>`<option value="${v}" ${String(v)===String(current)?'selected':''}>${t}</option>`).join('')}</select>`;
const names=['首页','章节','错题本','我的'], pages=['home','chapters','wrong','me'];
function tabs(){return '<nav>'+pages.map((n,i)=>btn('page:'+n,icon(['home','book','wrong','me'][i],22)+names[i],page===n?'on':'')).join('')+'</nav>'}
function layout(head,main,dock='',quiz=false){
  $('#app').innerHTML=`<header class="${quiz?'quizHead':''}">${head}</header><main class="${quiz?'feed':''}">${main}</main>${dock?'<div class="dock">'+dock+'</div>':''}${pages.includes(page)?tabs():''}`;
}
function sheet(title,content){
  clearTimeout(goTimer);
  const box=$('#sheet');
  box.innerHTML=`<div class="top"><h2>${title}</h2>${ib('close','close','关闭')}</div>`+content;
  if(!box.open)box.showModal();
  box.scrollTop=0;
}
function confirmAction(title,description,act,confirmLabel='确定'){
  reply=act;sheet(title,`<p class="caption mt mb">${description}</p>`+btn('confirm',confirmLabel,'primary wide')+btn('close','取消','wide mt'));
}
function toast(msg){
  clearTimeout(toastTimer);const t=$('#toast');t.textContent=msg;t.classList.add('show');
  toastTimer=setTimeout(()=>t.classList.remove('show'),1550);
}
const isMac=!!bridge;
document.documentElement.classList.add('mac');
let library, saved='', pending=null, draft='', draftName='';
const storageKey='xgt-desktop-v1';
const current=()=>library.banks[library.active];
const settingsButton=()=>ib('settings','gear','设置');
function persist(next=library){
  const text=JSON.stringify(next);
  if(text===saved)return true;
  try{
    if(new Blob([text]).size>20000000)throw Error('题库总容量超过 20 MB');
    if(bridge)post('save',text);
    else localStorage.setItem(storageKey,text);
    saved=text;
    return true;
  }catch{
    toast('空间不足或无法保存，请先导出备份');
    return false;
  }
}
function write(){
  clearTimeout(saveTimer);
  if(db)persist();
}
function activate(next){
  clearTimeout(saveTimer);
  clearTimeout(screenTimer);
  clearTimeout(goTimer);
  library=next;
  BANK=current().chapters;
  Quiz=createQuiz(BANK);
  ({index,all,types,today,start,count,submit,chain,nextSet,finish,advance,mastered,book,answered,retryKey,firstIds,replay}=Quiz);
  db=current().progress;
  page=back=settingsBack=searchBack='home';key='';roundView=false;
  group=-1;query='';filter=sort=0;tab=-1;month=new Date();elapsed=Date.now();
  pending=null;draft=draftName='';
  render();post('ready',String(all.length));
}
function switchBank(i){
  const next={...library,active:i};
  if(persist(next))activate(next);
}
function addBank(bank){
  const banks=library?.banks.slice()||[];
  const base=bank.name.slice(0,50);
  for(let i=2;banks.some(b=>b.name===bank.name);i++)bank.name=base+' ('+i+')';
  const next={format:'xgt-library-1',active:banks.length,banks:[...banks,bank]};
  if(persist(next)){activate(next);toast('已添加到我的题库')}
}
function showLibrary(){
  sheet('我的题库',btn('importBank',icon('restore')+'导入题库','primary wide mt')+
    '<p class="caption mt mb">各题库分别保存进度。导入会新建题库，原有记录保留。</p>'+
    library.banks.map((b,i)=>row('switchBank:'+i,i===library.active?'ok':'book',esc(b.name),
      b.chapters.length+' 章 · '+sum(b.chapters.map(c=>c.items.length))+' 题 · 已练 '+Object.keys(b.progress.history).length+' 题')).join('')+
    row('export','export','备份当前题库与记录')+row('restore','restore','从备份添加题库')+
    (library.banks.length>1?btn('removeBank','移除当前题库','caption wide mt'):''));
}
function removeBank(){
  confirmAction('移除「'+esc(current().name)+'」？','该题库和练习记录将从本机移除。建议先备份。',()=>{
    const next={...library,active:0,banks:library.banks.filter((_,i)=>i!==library.active)};
    if(persist(next))activate(next);
  },'确认移除');
}
function importBank(error=''){
  sheet('导入题库',`<p class="caption mt mb">支持各学科题库。选择 UTF-8 文件，或直接粘贴表格和知识点。内容只在本机处理。</p>
    ${btn('fileBank',icon('restore')+'选择文件','soft wide')}
    <p class="muted center">CSV · TSV · JSON · TXT · Markdown</p>
    <label class="label block" for="bankName">题库名称</label>
    <input id="bankName" maxlength="60" placeholder="我的题库" value="${esc(draftName)}">
    <div class="line"><label for="bankText">题库内容</label>${btn('exampleNotes','知识点示例','caption')}${btn('exampleCSV','表格示例','caption')}</div>
    <textarea id="bankText" spellcheck="false" placeholder="一行一道题，例如&#10;地球的天然卫星是[[月球]]。&#10;一年有多少个月？ | 12">${esc(draft)}</textarea>
    <p class="muted mt">表格首行可用「章节、题型、题干、A、B、C、D、答案」。知识点用 [[答案]] 挖空，每行一题。</p>
    ${error?'<p class="error mt" role="alert">'+esc(error)+'</p>':''}
    ${btn('previewBank','生成并预览'+icon('arrow',18),'primary wide mt')}`);
  if(error)$('#sheet .error').scrollIntoView({block:'nearest'});
}
function readDraft(){
  draft=$('#bankText').value;
  draftName=$('#bankName').value.trim();
}
function selectFile(){
  if(bridge){post('importBank');return}
  const input=document.createElement('input');
  input.type='file';input.accept='.txt,.md,.csv,.tsv,.json';
  input.onchange=async()=>{
    const file=input.files[0];if(!file)return;
    try{
      if(file.size>12000000)throw Error('文件太大，请拆分后导入');
      const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
      loadBankFile(file.name,text);
    }catch(e){importBank(e instanceof TypeError?'请将文件另存为 UTF-8 编码':e.message)}
  };
  input.click();
}
function loadBankFile(name,text){
  draft=text;draftName=name.replace(/\.[^.]+$/,'').slice(0,60);importBank();
}
function previewBank(convert=false){
  try{
    const chapters=BankIO.read(draft);
    pending=BankIO.entry(draftName,convert?BankIO.generate(chapters):chapters);
    showPreview(convert);
  }catch(e){importBank(e.message)}
}
function showPreview(convert,offset=0){
  const chapters=pending.chapters,questions=chapters.flatMap(c=>c.items);
  const summary=types.map(type=>[type,questions.filter(q=>q.type===type).length])
    .filter(([,n])=>n).map(([type,n])=>type+' '+n).join(' · ');
  const canGenerate=chapters.some(c=>new Set(c.items.filter(q=>q.type==='填空题').map(q=>q.key)).size>=2);
  const list=questions.slice(offset,offset+10).map((q,i)=>{
    const answer=q.options.length?q.key.map(k=>String.fromCharCode(65+k)).join(''):q.key;
    return `<article class="sample"><small>${offset+i+1} · ${esc(chapters[q.ch].name)} · ${q.type}</small><p>${esc(q.q)}</p>
      ${q.options.map((v,k)=>'<div>'+String.fromCharCode(65+k)+'. '+esc(v)+'</div>').join('')}<b>答案　${esc(answer)}</b></article>`;
  }).join('');
  sheet('确认题目',`<h3 class="mt">${esc(pending.name)} · ${chapters.length} 章 · ${questions.length} 题</h3>
    <p class="muted">${summary}</p>
    ${convert?'<p class="caption mt">干扰项取自同章其他答案，请检查是否存在多个合理答案。练习时选项会打乱。</p>':''}
    ${canGenerate||convert?btn(convert?'originalBank':'generateChoices',convert?'恢复原题型':'把填空生成单选题','soft wide mt'):''}
    <div class="line mt">${btn('editBank','返回编辑','soft')}${btn('addBank','保存并使用题库','primary f1')}</div>
    ${list}<div class="line">${offset?btn('previewPage:'+(offset-10),'上一页','soft'):''}
    ${offset+10<questions.length?btn('previewPage:'+(offset+10),'下一页','soft'):''}</div>`);
  $('#sheet').dataset.convert=String(convert);
}
function remember(){
  if(page!=='quiz'||roundView||!getS()||db.settings.single||!$('main'))return;
  const main=$('main'),s=getS();
  if(main._restoreTop===main.scrollTop)return;
  s.scroll=main.scrollTop;
  const top=main.getBoundingClientRect().top;
  let lo=0,hi=s.ids.length-1;
  while(lo<hi){
    const mid=(lo+hi)>>1;
    if(main.children[mid].getBoundingClientRect().bottom<=top)lo=mid+1;else hi=mid;
  }
  const rect=main.children[lo]?.getBoundingClientRect();
  if(rect&&rect.height)s.anchor={id:s.ids[lo],fraction:Math.min(1,Math.max(0,(top-rect.top)/rect.height))};
}
function apply(){
  const opt=db.settings;
  document.documentElement.style.setProperty('--size',opt.size+'px');
  document.documentElement.classList.toggle('dark',opt.light==='dark'||opt.light==='system'&&matchMedia('(prefers-color-scheme:dark)').matches);
  post('theme',opt.light);post('awake',page==='quiz'&&opt.awake?'yes':'no');
}
function render(){
  clearTimeout(goTimer);clearTimeout(screenTimer);$('#sheet').close();apply();
  ({home,chapters,wrong,me,settings,quiz,result,search})[page]();
}
function go(where){
  remember();page=where;query='';roundView=false;
  if(page==='wrong'){tab=-1;group=-1;sort=0}
  render();write();
}
function openSession(k,origin=page){
  key=String(k);back=origin;db.last=key;roundView=false;
  page=getS().phase==='quiz'?'quiz':'result';render();write();
}
function begin(c,random=false){
  const run=()=>{start(db,String(c),BANK[c].name,BANK[c].items.map(q=>q.id),random);openSession(c)};
  const old=db.sessions[c];
  if(old)confirmAction('重新练习'+esc(BANK[c].name),'本章进度将重新计算。首轮错题、独立重做进度和历史统计会保留。',run,'重新开始');else run();
}
function special(ids,label){
  if(!ids.length){toast('暂无符合条件的题目');return}
  const run=()=>{start(db,'extra',label,ids,true);openSession('extra')};
  if(db.sessions.extra&&db.sessions.extra.phase!=='done')confirmAction('开始新的专项练习？','将替换当前专项进度，章节进度和答题历史会保留。',run,'开始练习');else run();
}
function status(s){
  if(!s)return '未开始';
  if(s.phase==='done')return '已掌握';
  if(s.phase==='result')return '待重做 '+nextSet(s).length+' 题';
  return (s.round?'错题第 '+s.round+' 轮':s.extra?'练习中':'章节练习')+' · '+count(s)+' / '+s.ids.length;
}
function home(){
  const k=[db.last,...Object.keys(db.sessions)].find(k=>db.sessions[k]&&db.sessions[k].phase!=='done');
  const s=db.sessions[k],n=BANK.findIndex((c,i)=>!db.sessions[i]),total=sum(BANK.map((c,i)=>mastered(db.sessions[i])));
  const pending=book(db)[0].size;
  const hero=s?`<small>继续练习</small><h1>${esc(s.name)}</h1><p class="caption">${s.phase==='result'?status(s):s.round?'错题第 '+s.round+' 轮':'已完成 '+count(s)+' 题'}</p>${strip(count(s),s.ids.length)}${btn('open:'+k,(s.phase==='result'||s.round?'继续重做':'继续练习')+icon('arrow'),'primary wide')}`:
    `<small>${n===-1?'复习完成':'章节练习'}</small><h1>${n===-1?'全部章节已掌握':esc(BANK[n].name)}</h1><p class="caption mb">${n===-1?'可以回顾历史错题':BANK[n].items.length+' 道题 · '+new Set(BANK[n].items.map(q=>q.type)).size+' 种题型'}</p>${btn(n===-1?'book:3':'begin:'+n,(n===-1?'回顾错题':'开始练习')+icon('arrow'),'primary wide mt')}`;
  layout(top('题库通','',settingsButton()),`<div class="line library">${btn('library',icon('book',18)+'<span>'+esc(current().name)+'</span>'+icon('down',15),'bankTitle')}${btn('importBank',icon('restore',16)+'导入题库','soft')}</div><section class="hero">${art(n===-1&&!s)}${hero}</section>
    <h2>复习概览</h2>${metrics([['已掌握',total+' / '+all.length],['待重做',pending+' 题']])}
    <div class="box">${row('book:-1','wrong','首轮错题','按章节重做','<small>'+archiveCount()+' 题</small>')}${row('book:0','repeat','待重做','',pending?'<small>'+pending+' 题</small>':'')}${row('book:2','target','高频错题')+row('book:3','time','历史错题')}</div>
    <h2>快速练习</h2><div class="box">${row('custom','grid','专项练习','按章节、题型或题量组合')+row('search','search','搜索题目')}</div>`);
}
function chapters(){
  layout(top('章节练习','',ib('search','search','搜索题目'))+segment(['全部 '+BANK.length,'进行中','已掌握'],filter,'filter'),
    BANK.map((c,i)=>{
      let s=db.sessions[i],done=s?.phase==='done';
      if(filter===1&&(!s||done)||filter===2&&!done)return '';
      return btn('chapter:'+i,`<span class="f1">${esc(c.name)}<small>${s?(done?'✓ ':'● ')+status(s):''}</small></span><small>${c.items.length} 题</small>${icon('next',16)}`,'row '+(s&&!done&&db.last==i?'current':''));
    }).join('')||'<div class="empty">暂无符合条件的章节</div>');
}
function chapter(c){
  const s=db.sessions[c];
  sheet(esc(BANK[c].name),`<p class="muted mt mb">${BANK[c].items.length} 题 · ${status(s)}</p>`+
    (s?btn('open:'+c,s.phase==='done'?'查看章节结果':s.phase==='result'?'开始重做 '+nextSet(s).length+' 题':'继续练习','primary wide mb'):'')+
    (db.firstSets[c]?row('archive:'+c,'wrong','首轮错题','', '<small>'+firstIds(db.firstSets[c]).length+' 题</small>'):'')+
    row('begin:'+c,'book',s?'整章重新练习':'按原顺序练习')+row('random:'+c,'repeat','随机顺序练习')+
    row('custom:'+c,'grid','按题型练习')+row('chapterBook:'+c,'wrong','本章错题'));
}
let selectedCh=[],customType=-1,customLimit=0;
function custom(c){
  selectedCh=c===undefined?[]:[Number(c)];customType=-1;customLimit=0;drawCustom();
}
function customIds(){
  return all.filter(q=>(!selectedCh.length||selectedCh.includes(q.ch))&&(customType<0||types[customType]===q.type)).map(q=>q.id)
}
function drawCustom(){
  const ids=customIds();
  sheet('专项练习',`<p class="caption mt">独立保存进度，不影响章节练习。</p>${db.sessions.extra?row('open:extra','time','上次专项',status(db.sessions.extra)):''}
    <div class="label">章节范围 · 不选默认全部</div><div class="grid" style="grid-template-columns:repeat(3,1fr)">${BANK.map((c,i)=>btn('choose:'+i,esc(c.name),selectedCh.includes(i)?'good':'')).join('')}</div>
    <div class="label">题型</div>${segment(['全部','单选','多选','填空','判断'],customType+1,'kind')}<div class="label">题量</div>
    ${segment(['全部',10,20,50,100],[0,10,20,50,100].indexOf(customLimit),'limit')}
    ${btn('makeCustom','开始练习 '+Math.min(ids.length,customLimit||ids.length)+' 题','primary mt wide')}`);
}
function matched(){
  const set=page==='wrong'?book(db)[tab]:null;
  const list=all.filter(q=>(!set||set.has(q.id))&&(group<0||group===q.ch)&&(!query||[q.q,...q.options].join(' ').includes(query)));
  if(sort)list.sort((a,b)=>(db.history[b.id]?.wrong||0)-(db.history[a.id]?.wrong||0));
  return list;
}
function listing(){
  const list=matched();
  $('main').innerHTML=(list.length?list.map(q=>{
    const h=db.history[q.id], flagged=Object.values(db.sessions).some(s=>s.items[q.id]?.star);
    return btn('detail:'+q.id,`<div class="line"><span>${esc(BANK[q.ch].name)} · 第 ${q.n} 题 · ${q.type} ${flagged?'★':''}</span>${h?.wrong?'错 '+h.wrong+' 次':''}</div><span class="clip">${esc(q.q)}</span>`,'preview');
  }).join(''):'<div class="empty">'+(page==='search'?'没有找到匹配的题目':['暂无待重做的题目','答题时点星号，标记不确定的题','累计答错两次的题目会出现在这里','暂无历史错题'][tab])+'</div>');
  const dock=$('.dock');
  if(dock)dock.hidden=!list.length;
}
function archiveCount(){
  return sum(Object.values(db.firstSets).map(set=>firstIds(set).length));
}
function archiveRow(c){
  const set=db.firstSets[c],retry=db.sessions[retryKey(c)];
  if(!set)return '';
  const meta=set.combined?'首轮待重做 '+set.combined.length+' 题':
    '答错 '+set.wrong.length+' 题'+(set.marked.length?' · 另有 '+set.marked.length+' 题标星':'');
  const end=retry&&retry.phase!=='done'?'继续':firstIds(set,true).length?'重做':'全对';
  return row('archive:'+c,'',esc(BANK[c].name),meta,'<small>'+end+'</small>');
}
function archivePage(head){
  const saved=BANK.map((_,c)=>archiveRow(c)).join('');
  const count=Object.keys(db.firstSets).length;
  layout(head,`<div class="line mb mt"><h2>首轮错题</h2><small>已保存 ${count} / ${BANK.length} 章</small></div>
    <p class="caption">只保留各章第一次整章做完时的错题。重做清零后，仍可以从这里重新练。</p>
    ${saved?'<div class="box mt">'+saved+'</div>':'<div class="empty">做完一整章后，错题会自动保存在这里。</div>'}
    ${count<BANK.length?btn('page:chapters','去章节练习','soft wide mt'):''}`);
}
function archiveSheet(c){
  const set=db.firstSets[c],s=db.sessions[retryKey(c)],active=s&&s.phase!=='done';
  const n=firstIds(set).length,total=firstIds(set,true).length;
  const action=active?'重新练习':'开始重做';
  const summary=set.combined?'旧记录合计 '+total+' 题，含标星题。':
    '首轮答错 '+n+' 题'+(set.marked.length?'，另有 '+set.marked.length+' 题答对但标星':'')+'。';
  let content='<p class="caption mt mb">'+esc(set.date)+' · '+summary+'</p>';
  if(active)content+=btn('open:'+retryKey(c),'继续上次重做 · '+(s.phase==='result'?'还剩 '+nextSet(s).length+' 题':count(s)+' / '+s.ids.length),'primary wide mb');
  if(n)content+=btn('retry:'+c,action+' '+n+' 题',(active?'soft':'primary')+' wide mb');
  if(set.marked.length)content+=btn('retry:'+c+':all',n?'含标星题一起练 · '+total+' 题':'练习标星题 · '+total+' 题',(n||active?'soft':'primary')+' wide mb');
  if(!total)content+='<p class="muted mb">这章首轮全部答对。</p>';
  if(total)content+='<p class="muted mb">每章单独保存重做进度。新错题和标星题会进入下一轮，连续答对两次后移出。</p>';
  const previews=(ids,title)=>!ids.length?'':'<h3 class="mt">'+title+'</h3>'+ids.map(id=>{
    const q=index[id];
    return btn('detail:'+id+':archive','<div class="line"><span>第 '+q.n+' 题 · '+q.type+'</span></div><span class="clip">'+esc(q.q)+'</span>','preview');
  }).join('');
  content+=previews(firstIds(set),set.combined?'首轮待重做':'首轮答错')+previews(set.marked,'答对但标星');
  sheet(esc(BANK[c].name)+' · 首轮错题',content);
}
function startRetry(c,includeMarked){
  const k=retryKey(c),existing=db.sessions[k];
  const run=()=>{replay(db,c,includeMarked);openSession(k)};
  if(existing&&existing.phase!=='done'){
    confirmAction('重新开始本章错题？','将替换本章上次重做进度。首轮错题、原章进度和其他章节都保留。',run,'重新开始');
  }else run();
}
function wrong(){
  const head=top('错题本','',tab===-1?'':ib('find','search','筛选错题'))+
    segment(['首轮','待重做','不确定','高频','历史'],tab+1,'bookTab');
  if(tab===-1){archivePage(head);return}
  layout(head+
    `<div class="line"><div>${select('group',[[-1,'全部章节'],...BANK.map((c,i)=>[i,esc(c.name)])],group)}${icon('down',14)}</div>${btn('sort',sort?'按错次':'按题号','caption')}</div><input id="query" type="search" placeholder="搜索错题" hidden>`,
    '',btn('redoBook',tab===0?'继续重做':'练习筛选结果','primary wide'));
  listing();
}
function search(){
  layout(top('搜索题目',ib('homepage','back','返回'))+'<input id="query" type="search" placeholder="搜索题干或选项" aria-label="搜索题干或选项">','<div class="empty">输入关键词，在 '+all.length+' 道题中查找。</div>');
  $('#query').focus();
}
function detail(id,fromArchive=false){
  const q=index[id],h=db.history[id];
  sheet(esc(BANK[q.ch].name)+' · 第 '+q.n+' 题',`<p class="caption mt">${q.type} · 累计答错 ${h?.wrong||0} 次</p><p class="prompt mt">${esc(q.q)}</p>
    ${q.options.map((v,i)=>`<p class="item mt">${String.fromCharCode(65+i)}　${esc(v)}</p>`).join('')}
    <details class="mt"><summary>查看正确答案</summary><p class="mt">${esc(q.options.length?q.key.map(i=>q.options[i]).join('；'):q.key)}</p></details>
    ${btn('practice:'+id,'练习这道题','primary wide mt')}${fromArchive?btn('archive:'+q.ch,'回到首轮错题','wide mt'):btn('chapter:'+q.ch,'回到章节','wide mt')}`);
}
function redoBook(){
  const list=matched(),ids=list.map(q=>q.id);
  if(!ids.length)return;
  if(tab!==0){special(ids,['','不确定题','高频错题','历史错题'][tab]);return}
  let rows='';
  for(const [k,s] of Object.entries(db.sessions)){
    const n=nextSet(s).filter(id=>ids.includes(id)).length;
    if(n)rows+=row('open:'+k,'repeat',esc(s.name)+' · '+n+' 题',s.round||s.phase==='result'?status(s):'完成本轮后进入重做');
  }
  sheet('继续原进度',rows+btn('mix','单独混练筛选结果','soft wide mt')+'<p class="muted mt">混练单独保存。完成章节中的重做轮次，才能清空该章错题。</p>');
}
function drawCalendar(){
  const y=month.getFullYear(),m=month.getMonth();
  const inMonth=new Date(y,m+1,0).getDate();
  let cells=[...'一二三四五六日'].map(d=>'<small>'+d+'</small>').join('')+'<span></span>'.repeat((new Date(y,m,1).getDay()+6)%7);
  for(let i=1;i<=inMonth;i++){
    let day=today(new Date(y,m,i));cells+=btn('day:'+day,i,(day===today()?'today ':'')+(db.days[day]?'studied':''));
  }
  $('#cal').innerHTML=`<div class="line">${ib('prevMonth','back','上个月')}<h3>${y} 年 ${m+1} 月</h3>${ib('nextMonth','next','下个月')}</div><div class="calendar">${cells}</div>`;
}
function me(){
  let h=Object.values(db.history),n=sum(h.map(x=>x.attempts)),w=sum(h.map(x=>x.wrong));
  let streak=0,cursor=new Date();if(!db.days[today(cursor)])cursor.setDate(cursor.getDate()-1);
  while(db.days[today(cursor)]){streak++;cursor.setDate(cursor.getDate()-1)}
  layout(top('我的','',settingsButton()),metrics([['累计答题',n],['首次正确率',pct(h.filter(x=>x.first).length,h.length)],['总正确率',pct(n-w,n)]])+
    metrics([['今日答题',sum(Object.values(db.days[today()]||{}).map(x=>x.total))],['连续学习',streak+' 天'],['学习时长',Math.floor(db.seconds/60)+' 分']])+
    '<h2>练习日历</h2><div id="cal" class="mb"></div><h2>题型正确率</h2><div class="box">'+
    types.map(k=>{
      let a=all.filter(q=>q.type===k&&db.history[q.id]).map(q=>db.history[q.id]),t=sum(a.map(x=>x.attempts));
      return `<div class="row">${k}<small>${t} 次　${pct(t-sum(a.map(x=>x.wrong)),t)}</small></div>`;
    }).join('')+'</div><div class="box">'+row('settings','gear','练习设置与备份')+row('book:2','target','高频错题排行')+'</div>');
  drawCalendar();
}
function settings(){
  let o=db.settings;
  let pref=(label,n,list)=>`<label class="row item">${label}${select(n,list||[['yes','开启'],['no','关闭']],list?o[n]:o[n]?'yes':'no')}</label>`;
  layout(top('练习设置',ib('return','back','返回')),`<div class="label">显示</div><div class="box">
    ${pref('阅读字号','size',[14,15,16,17,18,19,20].map(i=>[i,i+' pt']))}
    ${pref('外观','light',[['system','跟随系统'],['light','浅色'],['dark','深色']])}
    ${pref('刷题方式','single',[['false','连续刷题'],['true','单题模式']])}
    ${pref('选项排版','layout',[['auto','短双列 · 长单列'],['list','始终单列']])}</div>
    <div class="label">练习</div><div class="box">${pref('答对后前进','auto',[[0,'手动'],[300,'0.3 秒'],[600,'0.6 秒'],[1000,'1 秒'],[1500,'1.5 秒']])}
    ${bridge?pref('触感反馈','haptic')+pref('答题时屏幕常亮','awake'):''}</div>
    <p class="muted">答错或标记不确定时停留。错题需要连续两次答对且未标星，才能移出重做列表。</p>
    <div class="label">本地数据</div><div class="box">${row('library','book','我的题库',esc(current().name))+row('export','export','备份当前题库与记录')+row('restore','restore','从备份添加题库')}</div>
    <p class="muted">题库通 v1.3.1 · ${BANK.length} 章 · ${all.length} 题<br>主要开发者 @liyuhe07 · 数据仅保存在本机。备份含题目和作答，请妥善保管。</p>`);
}
function reviewBackup(text){
  try{
    restoreCandidate=BankIO.restore(JSON.parse(text));
    confirmAction(db?'添加备份题库？':'替换损坏的本地库？',esc(restoreCandidate.name)+' · 已练 '+Object.keys(restoreCandidate.progress.history).length+(db?' 题。现有题库和进度将保留。':' 题。继续将覆盖无法读取的存档。'),()=>addBank(restoreCandidate),'添加题库');
  }catch{toast('请使用开源版题库与记录备份')}
}
const measure=document.createElement('canvas').getContext('2d');
function pair(q){
  if(q.type==='判断题')return true;
  if(db.settings.layout==='list'||q.options.length!==4)return false;
  measure.font=db.settings.size+'px -apple-system, "PingFang SC",sans-serif';
  const room=($('#app').clientWidth-36-7)/2-20-19-18-db.settings.size-6;
  return q.options.every(t=>measure.measureText(t).width<=room);
}
function choices(q,x,closed){
  const multi=q.type==='多选题',judge=q.type==='判断题',dual=pair(q);
  let html=`<div class="options ${dual?'pair':''} ${multi?'multi':''} ${judge?'judgment':''}">`;
  x.order.forEach((v,i)=>{
    const checked=x.pick.includes(v),yes=closed&&q.key.includes(v),bad=closed&&checked&&!yes;
    let cls=bad?'wrong':yes?(checked?'right':'missed'):checked?'chosen':'';
    let mark=bad?icon('close',15):checked||yes?icon('ok',15):'';
    let content=judge?mark+q.options[v]:`<span class="mark">${mark}</span><span class="letter">${String.fromCharCode(65+i)}</span><span class="text">${esc(q.options[v])}</span>`;
    html+=btn('pick:'+q.id+':'+v,content,'opt '+cls+(judge&&yes?' judgeOn':''),`aria-pressed="${checked}" ${closed?'disabled':''}`);
  });
  return html+'</div>'+(multi&&!closed?`<div class="toolbar"><small>${x.pick.length?'已选 '+x.pick.length+' 项':'可选多项'}</small>${btn('submit:'+q.id,'提交答案','primary',x.pick.length?'':'disabled')}</div>`:'');
}
function blank(q,x,closed){
  return `<div class="field"><input autocomplete="off" enterkeyhint="done" autocorrect="off" spellcheck="false" aria-label="第${q.n}题答案" data-fill="${q.id}" placeholder="输入答案" maxlength="160" value="${esc(x.draft)}" ${closed?'readonly':''}>${closed?icon(x.ok?'ok':'close',19):''}</div>`+
    (closed?'':`<div class="toolbar">${btn('skip:'+q.id,'不会，查看答案','caption')+btn('submit:'+q.id,'提交答案','primary',x.draft.trim()?'':'disabled')}</div>`);
}
function question(id,pos){
  const s=getS(),x=s.items[id],q=index[id],closed=answered(x);
  let label=s.extra?esc(BANK[q.ch].name)+' · '+q.n:s.round?'原题 '+q.n:'';
  const actual=q.options.length?x.order.map((v,i)=>q.key.includes(v)?q.type==='判断题'?q.options[v]:String.fromCharCode(65+i):'').join(''):q.key;
  const fb=closed&&!x.ok?`<div class="feedback" role="status">${icon('close',15)}　正确答案　<strong>${esc(actual)}</strong></div>`:'';
  let note=x.star?'已标记不确定':s.round&&closed?'连续答对 '+chain(s,id)+' / 2 次':closed&&!x.ok?'已加入重做':closed?'已答对':'';
  return `<div class="line qtop"><div class="flex"><b>${fmt(pos+1)}</b><small>${q.type} ${label}</small></div>
    <div class="flex"><small>${note}</small>${roundView?'':btn('star:'+id,icon('star',21,x.star),'icon',`aria-label="标记不确定" aria-pressed="${x.star}"`)}</div></div>
    <p class="prompt">${esc(q.q)}</p>${q.options.length?choices(q,x,closed):blank(q,x,closed)}${fb}`;
}
function head(s){
  return top(esc(s.name)+(s.round?' · 错题第 '+s.round+' 轮':s.extra?'':' · 章节练习'),ib('exit','back','返回'),ib('card','grid','答题卡'))+'<div id="progress">'+strip(count(s),s.ids.length)+'</div>';
}
function foot(s){
  if(roundView)return btn('exit','返回本轮结果','soft wide');
  if(full(s))return btn('finish','查看本轮结果'+icon('arrow',18),'primary wide');
  if(db.settings.single)return '<div class="line">'+btn('prev','上一题','soft f1',s.at===0?'disabled':'')+btn('next','下一题','primary f1')+'</div>';
  return btn('nextEmpty','还有 '+(s.ids.length-count(s))+' 题未答 · 前往未答题','soft wide mt');
}
function quiz(){
  const s=getS(),single=db.settings.single&&!roundView;
  const visible=single?[s.ids[s.at]]:s.ids;
  const body=visible.map((id,i)=>`<section class="question" id="q${id}">${question(id,single?s.at:i)}</section>`).join('');
  layout(head(s),body+(single?'':'<div id="end">'+foot(s)+'</div>'),single?foot(s):'',true);
  const main=$('main');
  if(!roundView&&!single){
    const pos=s.anchor&&s.ids.indexOf(s.anchor.id),target=pos>=0?main.children[pos]:null;
    if(target)main.scrollTop=target.getBoundingClientRect().top-main.getBoundingClientRect().top+target.offsetHeight*s.anchor.fraction;
    else if(isMac&&s.scroll>0){
      const first=s.ids.findIndex(id=>!answered(s.items[id]));
      main.scrollTop=first>=0?main.children[first].getBoundingClientRect().top-main.getBoundingClientRect().top:s.scroll;
    }else main.scrollTop=s.scroll||0;
    main._restoreTop=main.scrollTop;
  }
  main.addEventListener('scroll',()=>{
    if(!roundView&&!single&&main._restoreTop!==main.scrollTop){
      main._restoreTop=null;remember();clearTimeout(saveTimer);saveTimer=setTimeout(write,150);
    }
  },{passive:true});
}
function refresh(id){
  const s=getS(),section=$('#q'+id);
  document.querySelectorAll('.question [data-act=finish]').forEach(b=>b.remove());
  section.innerHTML=question(id,s.ids.indexOf(id));
  $('#progress').innerHTML=strip(count(s),s.ids.length);
  ($('#end')||$('.dock')).innerHTML=foot(s);
  remember();write();
}
function jump(i,smooth=true){
  const s=getS();if(i<0||i>=s.ids.length)return;
  clearTimeout(goTimer);
  if(!roundView&&db.settings.single){s.at=i;quiz();write();return}
  const main=$('main'),el=$('#q'+s.ids[i]);
  const y=el.getBoundingClientRect().top-main.getBoundingClientRect().top+main.scrollTop;
  main.scrollTo({top:y,behavior:smooth&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'auto'});
}
function nextEmpty(after=-1){
  const s=getS(),cond=id=>!answered(s.items[id]);
  const i=s.ids.findIndex((id,j)=>j>after&&cond(id));jump(i<0?s.ids.findIndex(cond):i);
}
function answer(id,skip=false){
  const s=getS(),x=s.items[id];if(!submit(db,s,id,skip))return;
  refresh(id);
  if(db.settings.haptic)post('haptic',x.ok?'ok':'bad');
  if(full(s)){
    const section=$('#q'+id);
    if(!db.settings.single && id!==s.ids.at(-1)){
      section.insertAdjacentHTML('beforeend',btn('finish','查看本轮结果'+icon('arrow',18),'primary wide mt'));
      $('#end').innerHTML='';
    }
    if(!x.ok||x.star||!db.settings.auto)toast('本轮已完成，可查看结果');
  }
  if(x.ok&&!x.star&&db.settings.auto){
    goTimer=setTimeout(()=>{
      if(page!=='quiz'||s!==getS()||$('#sheet').open)return;
      if(full(s))endRound();else nextEmpty(s.ids.indexOf(id));
    },db.settings.auto);
  }
}
function card(){
  const s=getS();
  sheet('答题卡',`<p class="muted">黑底已答对　× 答错　★ 不确定</p><div class="grid">`+s.ids.map((id,i)=>{
    const x=s.items[id];
    return btn('jump:'+i,(x.ok===false?'× ':'')+(i+1)+(x.star?'<sup>★</sup>':''),x.ok?'good':x.ok===false?'bad':'');
  }).join('')+'</div>'+foot(s));
}
function endRound(){
  const s=getS();if(finish(db,s)){page='result';write();render()}
}
function result(){
  const s=getS(),left=nextSet(s),done=s.phase==='done',last=s.series.at(-1);
  const breakdown=left.map(id=>{
    const x=s.items[id],q=index[id];
    return btn('inspect:'+id,`<span>${s.extra?esc(BANK[q.ch].name)+' ':''}第 ${q.n} 题 · ${q.type.slice(0,2)}</span><small>${x.star?'★ 不确定':!x.ok?'答错':'连续答对 1 / 2 次'}</small>`,'row item');
  }).join('');
  const trend=s.series.map((r,i)=>`<div class="trend"><span>${i?'第 '+i+' 轮':'首次练习'}</span><div class="track"><div style="width:${pct(r.left,s.series[0].left||1)}"></div></div><span>${r.left}</span></div>`).join('');
  layout(top(done?'练习完成':'本轮结果',ib('exit','back','返回')),`<div class="result">${art(done)}<h1>${esc(s.name)}${done?'已掌握':s.round?' · 第 '+s.round+' 轮完成':' · 首轮完成'}</h1>
  <small>${done?s.base.length+' 道题已完成':'本轮答对 '+last.correct+' 题'} · 首轮正确率 ${pct(s.series[0].correct,s.series[0].total)}</small></div>
  ${metrics([['本轮',last.total+' 题'],['已掌握',last.total-left.length+' 题'],['待重做',left.length+' 题']])}
  ${done?'':'<h2>下一轮重做</h2><p class="muted mt">连续答对两次且未标记不确定后移出。</p>'+breakdown}
  <div class="box mt"><h3 class="mt">每轮剩余题目</h3>${trend}</div>${btn('review','查看本轮作答','soft wide mb')}${!s.extra||key.startsWith('retry-')?btn('book:-1','按章节查看首轮错题','wide'):''}${done?btn('book:3','查看历史错题','wide'):''}`,
  done?btn('exit','返回','primary wide'):btn('advance','继续重做 '+left.length+' 题'+icon('arrow',18),'primary wide')+btn('exit','稍后继续','wide'));
}
let settingsBack='home',searchBack='home';
function act(a,b,c){
  clearTimeout(goTimer);
  const s=db&&getS(),x=s?.items[b],q=index?.[b];
  if(a==='confirm'){const f=reply;$('#sheet').close();reply=null;f?.();return}
  if(!['choose','kind','limit','fileBank','previewBank','exampleCSV','exampleNotes'].includes(a))$('#sheet').close();
  switch(a){
    case 'library':showLibrary();break;
    case 'switchBank':switchBank(+b);break;
    case 'removeBank':removeBank();break;
    case 'importBank':draft=draftName='';importBank();break;
    case 'fileBank':readDraft();selectFile();break;
    case 'exampleCSV':loadBankFile('表格示例',SAMPLE_CSV);break;
    case 'exampleNotes':loadBankFile('知识点示例',SAMPLE_NOTES);break;
    case 'previewBank':readDraft();previewBank();break;
    case 'editBank':importBank();break;
    case 'generateChoices':previewBank(true);break;
    case 'originalBank':previewBank();break;
    case 'previewPage':showPreview($('#sheet').dataset.convert==='true',+b);break;
    case 'addBank':addBank(pending);break;
    case 'page':go(b);break;
    case 'settings':settingsBack=page;go('settings');break;
    case 'return':go(settingsBack);break;
    case 'homepage':go(searchBack);break;
    case 'search':searchBack=page;group=-1;sort=0;go('search');break;
    case 'filter':filter=+b;render();break;
    case 'chapter':chapter(+b);break;
    case 'begin':case 'random':begin(+b,a==='random');break;
    case 'open':
      if(db.sessions[b].phase==='result')advance(db,db.sessions[b]);
      openSession(b);break;
    case 'custom':custom(b);break;
    case 'choose':if(selectedCh.includes(+b))selectedCh=selectedCh.filter(n=>n!==+b);else selectedCh.push(+b);drawCustom();break;
    case 'kind':customType=+b-1;drawCustom();break;
    case 'limit':customLimit=[0,10,20,50,100][b];drawCustom();break;
    case 'makeCustom':special(Quiz.shuffle(customIds()).slice(0,customLimit||all.length),customType<0?'专项练习':types[customType]+'专项');break;
    case 'chapterBook':group=+b;tab=0;sort=0;page='wrong';render();break;
    case 'archive':archiveSheet(+b);break;
    case 'retry':startRetry(+b,c==='all');break;
    case 'book':case 'bookTab':
      tab=a==='book'?+b:+b-1;
      if(a==='book'||tab===-1)group=-1;
      sort=tab===2?1:0;page='wrong';query='';roundView=false;render();break;
    case 'find':$('#query').hidden=!$('#query').hidden;if(!$('#query').hidden)$('#query').focus();else{query='';$('#query').value='';listing()}break;
    case 'sort':sort=1-sort;$('#app [data-act="sort"]').textContent=sort?'按错次':'按题号';listing();break;
    case 'detail':detail(b,c==='archive');break;
    case 'redoBook':redoBook();break;
    case 'practice':special([b],'单题练习');break;
    case 'mix':special(matched().map(q=>q.id),'错题混练');break;
    case 'day':sheet(b,Object.entries(db.days[b]||{}).map(([n,d])=>`<div class="row"><span>${esc(n)}</span><small>${d.total} 题 · 正确 ${d.good} 题 · 完成 ${d.finished} 轮</small></div>`).join('')||'<div class="empty">当天没有练习记录</div>');break;
    case 'prevMonth':case 'nextMonth':month=new Date(month.getFullYear(),month.getMonth()+(a==='prevMonth'?-1:1),1);drawCalendar();break;
    case 'exit':
      if(roundView){roundView=false;page='result';render()}else go(back);break;
    case 'advance':if(advance(db,s))openSession(key,back);break;
    case 'review':case 'inspect':roundView=true;page='quiz';render();if(b)jump(s.ids.indexOf(b),false);break;
    case 'star':
      if(!roundView&&s.phase==='quiz'){
        x.star=!x.star;refresh(b);toast(x.star?'已标记不确定，加入下一轮':'已取消不确定标记');
      }break;
    case 'pick':
      if(!x||answered(x)||roundView||!x.order.includes(+c))break;
      if(q.type==='多选题'){x.pick=x.pick.includes(+c)?x.pick.filter(v=>v!==+c):[...x.pick,+c];refresh(b)}
      else{x.pick=[+c];answer(b)}break;
    case 'skip':case 'submit':answer(b,a==='skip');break;
    case 'card':card();break;
    case 'jump':jump(+b,false);break;
    case 'nextEmpty':nextEmpty();break;
    case 'next':if(s.at<s.ids.length-1)jump(s.at+1);else nextEmpty();break;
    case 'prev':jump(s.at-1);break;
    case 'finish':endRound();break;
    case 'export':{
      let t=JSON.stringify({format:'xgt-bank-1',...current()});
      if(bridge)post('export',t);else{
        const anchor=document.createElement('a');anchor.href=URL.createObjectURL(new Blob([t],{type:'application/json'}));anchor.download='题库通-'+today()+'.json';anchor.click();setTimeout(()=>URL.revokeObjectURL(anchor.href),30000);
      }break;
    }
    case 'restore':
      if(bridge)post('restore');else{
        const input=document.createElement('input');input.type='file';input.accept='.json';
        input.onchange=async()=>{if(input.files[0])reviewBackup(await input.files[0].text())};input.click();
      }break;
  }
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(b&&!b.disabled)act(...b.dataset.act.split(':'));
});
document.addEventListener('change',e=>{
  const n=e.target.dataset.setting,v=e.target.value;if(!n)return;
  if(n==='group'){group=+v;listing();return}
  db.settings[n]=['size','auto'].includes(n)?+v:['light','layout'].includes(n)?v:['true','yes'].includes(v);
  apply();write();
});
document.addEventListener('input',e=>{
  const id=e.target.dataset.fill;
  if(id){
    getS().items[id].draft=e.target.value;
    $('#q'+id+' .primary').disabled=!e.target.value.trim();
    write();
  }
  if(e.target.id==='query'){query=e.target.value.trim();listing()}
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('#sheet').open){
    if(page==='quiz'||page==='result')act('exit');
    else if(page==='settings')act('return');
    else if(page==='search')act('homepage');
    else if(page!=='home')go('home');
    return;
  }
  const id=e.target.dataset.fill;
  if(id&&e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();e.target.blur();answer(id)}
});
document.addEventListener('pointerdown',()=>clearTimeout(goTimer),{passive:true});
document.addEventListener('wheel',()=>clearTimeout(goTimer),{passive:true});
function checkpoint(){if(db){remember();write()}clearTimeout(goTimer);elapsed=Date.now()}
window.addEventListener('pagehide',checkpoint);
document.addEventListener('visibilitychange',checkpoint);
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>{if(db)apply()});
let oldWidth=innerWidth;
window.addEventListener('resize',()=>{
  if(oldWidth===innerWidth)return;oldWidth=innerWidth;
  if(page==='quiz'){remember();clearTimeout(screenTimer);screenTimer=setTimeout(quiz,100)}
});
setInterval(()=>{
  let now=Date.now();
  if(db&&page==='quiz'&&!roundView&&!document.hidden){db.seconds+=Math.min(10,Math.round((now-elapsed)/1000));write()}
  elapsed=now;
},10000);
function boot(text){
  try{
    let next;
    if(text){
      const raw=JSON.parse(text);
      if(raw.format!=='xgt-library-1'||!Number.isInteger(raw.active)||!raw.banks[raw.active])throw Error('题库格式无效');
      next={format:raw.format,active:raw.active,banks:raw.banks.map(b=>BankIO.restore({...b,format:'xgt-bank-1'}))};
      saved=text;
    }else next={format:'xgt-library-1',active:0,banks:[BankIO.entry('示例题库',BankIO.read(SAMPLE_CSV))]};
    activate(next);
    if(!text)persist();
  }catch(e){
    db=null;library=null;
    $('#app').innerHTML='<main><h1 class="mt">学习记录无法读取</h1><p class="mt">原数据已保留，请先另存原数据，恢复会替换损坏的本地库。</p>'+btn('restore','选择备份','primary wide mt')+'</main>';
    console.error(e);
  }
}
Object.assign(window,{boot,reviewBackup,checkpoint,loadBankFile,showImport:()=>{if(db){checkpoint();draft=draftName='';importBank()}}});
if(bridge)post('load');
else {
  let data='';
  try{data=localStorage.getItem(storageKey)}catch{}
  boot(data);
}
})();
