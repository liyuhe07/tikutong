'use strict';
function createQuiz(BANK) {
  const all=BANK.flatMap(c=>c.items), index=Object.fromEntries(all.map(q=>[q.id,q]));
  const types=['单选题','多选题','填空题','判断题'];
  const today=(date=new Date())=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
  function fresh(){
    return {version:'xgt-1',settings:{size:16,auto:600,haptic:true,light:'system',awake:false,layout:'auto',single:false},
      sessions:{}, firstSets:{}, last:null, history:{}, days:{}, permutations:{}, seconds:0};
  }
  function shuffle(list,prev){
    let a=list.slice();
    for(let i=a.length-1;i>0;i--){
      let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];
    }
    if(a.length>1 && a.join()===prev?.join()) a.push(a.shift());
    return a;
  }
  function normalize(s){
    return String(s).normalize('NFKC').replace(/[\s\u200B\uFEFF“”‘’"'「」『』《》〈〉、,。.:;!?！？]/gu,'');
  }
  function correct(q,x){
    if(!q.options.length)return normalize(x.draft)!=='' && normalize(q.key)===normalize(x.draft);
    return q.key.length===x.pick.length && q.key.every(i=>x.pick.includes(i));
  }
  function makeRound(db,s,ids){
    s.ids=ids; s.at=0; s.scroll=0;delete s.anchor;s.phase='quiz';s.items={};
    for(const id of ids){
      const q=index[id], options=q.options.map((_,i)=>i);
      const order=q.type.includes('选')?shuffle(options,db.permutations[id]||options):options;
      if(q.type.includes('选'))db.permutations[id]=order;
      s.items[id]={order,star:false,draft:'',pick:[]};
    }
    return s;
  }
  function start(db,k,name,ids,random=false){
    if(!ids.length)throw Error('没有可练习的题目');
    const previous=db.sessions[k];
    if(previous)for(const [id,x] of Object.entries(previous.items)){
      if(x.star&&db.history[id])db.history[id].flagged=true;
    }
    let s={name,run:(previous?.run||0)+1,base:[...ids],round:0,series:[],streak:{},made:today(),extra:k==='extra'||String(k).startsWith('retry-')};
    db.sessions[k]=s;db.last=k;
    return makeRound(db,s,random?shuffle(ids):ids.slice());
  }
  const answered=x=>typeof x.ok==='boolean';
  const count=s=>s.ids.filter(id=>answered(s.items[id])).length;
  const retryKey=c=>'retry-'+c;
  const chapterKey=k=>/^(0|[1-9]\d*)$/.test(k)&&!!BANK[k];
  // The final submission is durable even when the user leaves before opening results.
  function capture(db,s){
    if(s.extra||s.round!==0||count(s)!==s.base.length)return;
    const c=index[s.base[0]].ch;
    if(db.sessions[c]!==s||db.firstSets[c]||s.base.length!==BANK[c].items.length)return;
    db.firstSets[c]={
      date:s.series[0]?.date||today(),
      wrong:s.base.filter(id=>!s.items[id].ok),
      marked:s.base.filter(id=>s.items[id].ok&&s.items[id].star)
    };
  }
  function recover(db,k,s){
    if(!chapterKey(k)||db.firstSets[k])return;
    if(s.round===0){capture(db,s);return}
    // Old versions kept every first retry ID as a key, including mastered ones.
    const first=s.series[0], ids=s.base.filter(id=>Object.hasOwn(s.streak,id));
    if(ids.length!==first.left||first.total!==s.base.length)return;
    const wrong=ids.filter(id=>db.history[id]?.first===false);
    const marked=ids.filter(id=>db.history[id]?.first===true);
    if(first.total-first.correct===ids.length){
      db.firstSets[k]={date:first.date,wrong:ids,marked:[]};
    }else if(wrong.length===first.total-first.correct&&wrong.length+marked.length===ids.length&&
        marked.every(id=>db.history[id].flagged)&&wrong.every(id=>db.history[id].wrong>0)){
      db.firstSets[k]={date:first.date,wrong,marked};
    }else{
      // Prior mixed practice can obscure which of these were starred correct answers.
      db.firstSets[k]={date:first.date,wrong:[],marked:[],combined:ids};
    }
  }
  function firstIds(set,includeMarked=false){
    if(set.combined)return set.combined.slice();
    return includeMarked?[...set.wrong,...set.marked]:set.wrong.slice();
  }
  function replay(db,c,includeMarked=false){
    if(!chapterKey(c)||!db.firstSets[c])throw Error('请先完成整章练习');
    const set=db.firstSets[c],ids=firstIds(set,includeMarked);
    const title=set.combined||includeMarked?'首轮复习':'首轮错题';
    return start(db,retryKey(c),BANK[c].name+' · '+title,ids,true);
  }
  function logDay(db,s){
    const day=db.days[today()]??={};
    if(!Object.hasOwn(day,s.name))Object.defineProperty(day,s.name,{value:{total:0,good:0,finished:0},enumerable:true});
    return day[s.name];
  }
  function submit(db,s,id,skip=false){
    const x=s.items[id],q=index[id];
    if(s.phase!=='quiz'||answered(x)||(!skip&&!(q.options.length?x.pick.length:x.draft.trim())))return false;
    x.ok=!skip&&correct(q,x);x.skipped=skip;
    const h=db.history[id]??={attempts:0,wrong:0,first:x.ok,flagged:false};
    h.attempts++;if(!x.ok)h.wrong++;h.date=today();
    const d=logDay(db,s);d.total++;if(x.ok)d.good++;
    capture(db,s);
    return true;
  }
  function chain(s,id){
    const x=s.items[id];
    if(!answered(x))return s.streak[id]||0;
    return x.ok&&!x.star?(s.streak[id]||0)+1:0;
  }
  function nextSet(s){
    return s.ids.filter(id=>{
      const x=s.items[id];
      return x.star||(!answered(x)?s.round>0:!x.ok||(s.round>0&&chain(s,id)<2));
    });
  }
  function finish(db,s){
    if(s.phase!=='quiz'||count(s)!==s.ids.length)return false;
    const pending=nextSet(s);
    capture(db,s);
    for(const id of s.ids)if(s.items[id].star)db.history[id].flagged=true;
    s.series.push({left:pending.length,correct:s.ids.filter(id=>s.items[id].ok).length,total:s.ids.length,date:today()});
    s.phase=pending.length?'result':'done';
    logDay(db,s).finished++;
    return true;
  }
  function advance(db,s){
    if(s.phase!=='result')return false;
    let ids=nextSet(s);
    for(const id of ids)s.streak[id]=chain(s,id);
    s.round++;makeRound(db,s,shuffle(ids,s.ids));return true;
  }
  function mastered(s){
    if(!s)return 0;
    if(!s.round)return s.ids.filter(id=>s.items[id].ok&&!s.items[id].star).length;
    return s.base.length-nextSet(s).length;
  }
  function book(db){
    const pending=new Set(),star=new Set(),history=new Set(),frequent=new Set();
    for(const [id,h] of Object.entries(db.history)){
      if(h.wrong||h.flagged)history.add(id);
      if(h.wrong>=2)frequent.add(id);
    }
    for(const s of Object.values(db.sessions)){
      for(const id of nextSet(s)){
        history.add(id);pending.add(id);
        if(s.items[id].star)star.add(id);
      }
    }
    return [pending,star,frequent,history];
  }
  function parse(text){
    const d=JSON.parse(text), fail=()=>{throw Error('备份格式或题库版本不匹配')};
    if(d?.version!=='xgt-1'||!d.history||!d.sessions||!d.days||!d.permutations||!d.settings||!Number.isFinite(d.seconds))fail();
    if(![14,15,16,17,18,19,20].includes(d.settings.size)||![0,300,600,1000,1500].includes(d.settings.auto)||
      !['system','dark','light'].includes(d.settings.light)||!['auto','list'].includes(d.settings.layout))fail();
    const valid=id=>typeof id==='string' && Object.hasOwn(index,id);
    for(const [id,h] of Object.entries(d.history))if(!valid(id)||!Number.isInteger(h.attempts)||!Number.isInteger(h.wrong))fail();
    const natural=n=>Number.isSafeInteger(n)&&n>=0;
    if(d.firstSets===undefined)d.firstSets={};
    if(!d.firstSets||typeof d.firstSets!=='object'||Array.isArray(d.firstSets))fail();
    for(const [k,set] of Object.entries(d.firstSets)){
      if(!chapterKey(k)||!set||typeof set.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(set.date)||
        !Array.isArray(set.wrong)||!Array.isArray(set.marked)||
        (set.combined!==undefined&&(!Array.isArray(set.combined)||set.wrong.length||set.marked.length)))fail();
      const ids=firstIds(set,true);
      if(new Set(ids).size!==ids.length||ids.some(id=>!valid(id)||index[id].ch!==+k||!d.history[id])||
        set.wrong.some(id=>!d.history[id].wrong))fail();
    }
    for(const records of Object.values(d.days))for(const r of Object.values(records)){
      if(![r.total,r.good,r.finished].every(natural))fail();
    }
    for(const [id,p] of Object.entries(d.permutations))if(!valid(id)||!Array.isArray(p))fail();
    for(const [k,s] of Object.entries(d.sessions)){
      if(!Array.isArray(s.ids)||!Array.isArray(s.base)||!['done','quiz','result'].includes(s.phase)||!s.ids?.length||!s.base.every(valid)||!s.ids.every(id=>s.base.includes(id))||
        !Array.isArray(s.series)||!Number.isInteger(s.round)||!Number.isInteger(s.at)||!s.ids[s.at]||!s.streak||
        new Set(s.ids).size!==s.ids.length||typeof s.name!=='string')fail();
      if(k.startsWith('retry-')){
        const c=k.slice(6),set=d.firstSets[c];
        if(!chapterKey(c)||!set||!s.extra||![false,true].some(include=>firstIds(set,include).join()===s.base.join()))fail();
      }else if(k!=='extra'&&(!chapterKey(k)||s.base.join()!==BANK[k].items.map(q=>q.id).join()))fail();
      if(s.series.some(r=>![r.left,r.correct,r.total].every(natural))||Object.values(s.streak).some(v=>!natural(v))||
          s.series.length!==s.round+(s.phase==='quiz'?0:1)||!Number.isFinite(s.scroll))fail();
      for(const id of s.ids){
        const x=s.items[id], q=index[id];
        if(!Array.isArray(x.order)||!x.order.every(natural)||x.order.slice().sort().join()!==q.options.map((_,i)=>i).join()||
           !Array.isArray(x.pick)||new Set(x.pick).size!==x.pick.length||!x.pick.every(v=>x.order.includes(v))||typeof x.draft!=='string'||
           (answered(x)&&(!d.history[id]||x.ok!==(!x.skipped&&correct(q,x)))))fail();
      }
      if(s.phase!=='quiz'&&(count(s)!==s.ids.length||(s.phase==='done')!==!nextSet(s).length))fail();
      recover(d,k,s);
    }
    if(d.last!==null&&((typeof d.last!=='string'&&!Number.isInteger(d.last))||!Object.hasOwn(d.sessions,d.last)))fail();
    return d;
  }
  return {all,index,types,today,fresh,shuffle,normalize,correct,start,count,submit,chain,nextSet,finish,advance,mastered,book,parse,answered,retryKey,firstIds,replay};
}
