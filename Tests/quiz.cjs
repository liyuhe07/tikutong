const vm=require('node:vm'),file=require('node:fs'),assert=require('node:assert/strict');
const source=['engine','import','sample'].map(s=>file.readFileSync(__dirname+'/../site/'+s+'.js','utf8')).join('\n');
const {Q,BANK}=vm.runInThisContext('(()=>{'+source+'\nconst BANK=BankIO.read(SAMPLE_CSV);return {Q:createQuiz(BANK),BANK}})()');
const db=Q.fresh();let n=0,shuffled=0;
for (let c=0;c<BANK.length;c++){
  const ids=BANK[c].items.map(q=>q.id);
  const s=Q.start(db,String(c),BANK[c].name,ids);
  for(const id of ids){
    const q=Q.index[id],x=s.items[id];n++;
    if(q.options.length){
      for(let bits=0;bits<1<<x.order.length;bits++){
        const pick=x.order.filter((_,i)=>bits>>i&1);
        assert.equal(Q.correct(q,{pick}),pick.map(i=>q.options[i]).sort().join('|')===q.key.map(i=>q.options[i]).sort().join('|'));
      }
      if(q.type==='判断题')assert.deepEqual(x.order,[0,1]);
      if(q.type.includes('选')){
        let p=x.order;
        for(let i=0;i<100;i++){
          const next=Q.shuffle(p,p);assert.notDeepEqual(p,next);
          const shown=next.filter(k=>q.key.includes(k));assert(Q.correct(q,{pick:shown}));shuffled++;p=next;
        }
      }
      x.pick=[...q.key];
    }else{
      assert(!Q.correct(q,{draft:q.key+'甲'}));x.draft=' 《 '+q.key+' 》 ';
    }
    assert(Q.submit(db,s,id));assert(x.ok,id);assert(!Q.submit(db,s,id));
  }
  assert(Q.finish(db,s));assert.equal(s.phase,'done');assert.equal(Q.mastered(s),ids.length);
}
assert.equal(n,11);assert.equal(shuffled,600);assert.equal(Q.book(db)[0].size,0);
const fresh=Q.fresh();
let s=Q.start(fresh,'extra','重做',['1-1','1-2','1-3']);
function submit(id,good,star=false){
 let x=s.items[id];x.star=star;x.pick=good?Q.index[id].key:[x.order.find(i=>!Q.index[id].key.includes(i))];
 assert(Q.submit(fresh,s,id));
}
submit('1-1',false,true);submit('1-2',true,true);submit('1-3',true);
assert(Q.finish(fresh,s));assert.equal(Q.nextSet(s).length,2);
for(let round=1;round<=4;round++){
  let last=s.items;assert(Q.advance(fresh,s));assert.equal(s.round,round);
  for(let id of s.ids){
    assert(!s.items[id].star);assert.notDeepEqual(last[id].order,s.items[id].order);
    submit(id,id!=='1-1'||round!==2);
  }
  assert(Q.finish(fresh,s));assert.equal(Q.nextSet(s).length,[2,2,1,1,0][round]);
  assert.deepEqual(Q.parse(JSON.stringify(fresh)),fresh);
}
assert.equal(Q.book(fresh)[0].size,0);assert.equal(Q.book(fresh)[3].size,2);assert.equal(Q.book(fresh)[2].size,1);
assert.deepEqual(Q.parse(JSON.stringify(db)),db);
let mid=Q.start(fresh,'extra','混练',['1-4','1-3']);mid.items['1-4'].draft='草稿';mid.items['1-3'].pick=[2,1];mid.scroll=120;
assert(!Q.finish(fresh,mid));assert.deepEqual(Q.parse(JSON.stringify(fresh)),fresh);
assert.throws(()=>Q.parse('{}'));
console.log(n+' 题通过，'+shuffled+' 次重排、所有选项组合、重复提交、标星去重、连续答对、答错归零与存档恢复均符合预期。');

// Chapter archives are independent of the active queue, extras and cumulative history.
{
  const restored=d=>Q.parse(JSON.stringify(d));
  const submitOne=(d,run,id,miss,star=false)=>{
    const item=run.items[id],q=Q.index[id];
    item.star=star;
    if(q.options.length)item.pick=q.key.slice();else item.draft=q.key;
    assert(Q.submit(d,run,id,miss));
  };
  const chapter=(d,c)=>Q.start(d,String(c),BANK[c].name,BANK[c].items.map(q=>q.id),true);
  const complete=(d,run,misses=[])=>{
    for(const id of run.ids)if(!Q.answered(run.items[id]))submitOne(d,run,id,misses.includes(id));
    assert(Q.finish(d,run));
  };
  const d=Q.fresh();
  const pre=Q.start(d,'extra','单题练习',['0-2']);
  complete(d,pre,['0-2']);
  assert.deepEqual(d.firstSets,{});
  let current=chapter(d,0);
  submitOne(d,current,'0-2',true);
  assert.deepEqual(restored(d).firstSets,{});
  current=chapter(d,0);
  for(const id of current.ids.slice(0,-1))submitOne(d,current,id,['0-1','0-3'].includes(id),['0-1','0-4'].includes(id));
  assert(!Q.finish(d,current));assert.equal(d.firstSets[0],undefined);
  const last=current.ids.at(-1);
  submitOne(d,current,last,['0-1','0-3'].includes(last),['0-1','0-4'].includes(last));
  assert.deepEqual(d.firstSets[0].wrong,['0-1','0-3']);
  assert.deepEqual(d.firstSets[0].marked,['0-4']);
  const original=structuredClone(d.firstSets[0]);
  assert.deepEqual(restored(d).firstSets[0],original);
  assert(Q.finish(d,current));
  assert(Q.advance(d,current));complete(d,current);
  assert(Q.advance(d,current));complete(d,current);
  assert.equal(current.phase,'done');
  const legacy=structuredClone(d);delete legacy.firstSets;
  assert.deepEqual(restored(legacy).firstSets[0],original);
  legacy.history['0-4'].first=false;
  assert.deepEqual(restored(legacy).firstSets[0].combined,['0-1','0-3','0-4']);
  const retry=Q.replay(d,0);assert.deepEqual(retry.base,original.wrong);
  submitOne(d,retry,'0-1',true);retry.scroll=158;
  const other=chapter(d,1);complete(d,other,['1-1']);
  const another=Q.replay(d,1);const partial=restored(d).sessions[Q.retryKey(0)];
  assert.deepEqual(partial,retry);assert.equal(partial.scroll,158);
  assert.deepEqual(another.base,['1-1']);assert.deepEqual(d.sessions.extra,pre);
  complete(d,retry);assert.equal(retry.phase,'result');
  for(let r=1;r<=4;r++){
    const order=retry.items['0-1'].order;
    assert(Q.advance(d,retry));assert.deepEqual(retry.ids,['0-1']);
    assert.notDeepEqual(retry.items['0-1'].order,order);
    complete(d,retry,r===2?['0-1']:[]);
    assert.equal(retry.phase,r===4?'done':'result');assert.deepEqual(restored(d),d);
  }
  assert.equal(d.sessions[0],current);
  assert.deepEqual(Q.replay(d,0,true).base,['0-1','0-3','0-4']);
  assert.deepEqual(Q.replay(d,0).base,original.wrong);
  complete(d,chapter(d,0),['0-4']);assert.deepEqual(d.firstSets[0],original);
  complete(d,chapter(d,2));complete(d,chapter(d,2),['2-1']);
  assert.deepEqual(d.firstSets[2].wrong,[]);assert.throws(()=>Q.replay(d,2));
  assert.deepEqual(restored(d),d);
  for(const bad of [['1-1'],['0-1','0-1'],['0-4'],['NaN']]){
    const copy=structuredClone(d);copy.firstSets[0].wrong=bad;assert.throws(()=>restored(copy));
  }
  const old=Q.fresh();const initial=chapter(old,0);
  for(const id of initial.ids)submitOne(old,initial,id,id==='0-1',id==='0-3');
  const expected=structuredClone(old.firstSets);
  assert(Q.finish(old,initial));delete old.firstSets;
  assert.deepEqual(restored(old).firstSets,expected);
  for(let i=0;i<2;i++){assert(Q.advance(old,initial));complete(old,initial)}
  assert.deepEqual(restored(old).firstSets,expected);
  assert.equal(Object.keys(db.firstSets).length,3);
  console.log('通过首轮错题固定、零错题、标星分组、各章独立重做、中途恢复、整章重练、旧存档迁移和异常存档测试。');
}
