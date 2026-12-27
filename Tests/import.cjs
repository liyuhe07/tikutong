const fs=require('node:fs'),assert=require('node:assert/strict');
const readFile=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
const code=['engine','import','sample'].map(n=>readFile('site/'+n+'.js')).join('\n');
const {io,notes,csv,quiz}=new Function(code+';return {io:BankIO,notes:SAMPLE_NOTES,csv:SAMPLE_CSV,quiz:createQuiz}')();
assert.equal(notes,readFile('examples/知识点.txt'));
assert.equal(csv,readFile('examples/题库模板.csv').replace(/^\uFEFF/,''));
const sample=io.read(csv);
assert.deepEqual(sample,io.read(readFile('examples/题库模板.csv')));
assert.deepEqual(sample.map(c=>c.items.length),[4,4,3]);
assert.deepEqual(sample[0].items[1].key,[0,2]);
assert.deepEqual(sample,io.read(JSON.stringify(sample)));
assert.equal(io.read(readFile('examples/题库.json'))[0].items.length,4);
assert.equal(io.read('题干,答案\r\n"hello, ""world""",1')[0].items[0].q,'hello, "world"');
assert.equal(io.read('题干\t答案\n两个字\t测试')[0].items[0].key,'测试');
assert.equal(io.read('题干,答案\n"两\n行",42')[0].items[0].q,'两\n行');
const blanks=io.read(notes),generated=io.generate(blanks);
assert.equal(blanks[0].items[0].q,'法国的首都是____。');
for(const [i,c] of generated.entries()) for(const [j,q] of c.items.entries()){
  assert.equal(q.type,'单选题');
  assert.equal(q.options.length,c.items.length);
  assert.equal(new Set(q.options).size,q.options.length);
  assert.equal(q.options[q.key[0]],blanks[i].items[j].key);
}
for(const bad of ['', '[]','一行普通文字','[[ ]]','问题 | ', '题干,答案\n"abc,甲',
  '题干,答案\nq,a,b','题干,题型,A,B,答案\nq,单选,a,b,C',
  '题干,题型,A,B,答案\nq,多选,a,b,AA','题干,题型,答案\nq,判断,可能',
  '[{"q":"Q","options":["1","1"],"answer":"B"}]','const BANK = [];alert(1)']){
  assert.throws(()=>io.read(bad),Error,bad);
}
assert.throws(()=>io.generate(io.read('q | a')));
const entry=io.entry('测试',io.read('# __proto__\n问 | 答'));
const Q=quiz(entry.chapters),d=entry.progress,s=Q.start(d,'0','__proto__',['0-1']);
s.items['0-1'].draft='答';
assert(Q.submit(d,s,'0-1'));
assert.equal(Object.prototype.total,undefined);
assert.deepEqual(io.restore(JSON.parse(JSON.stringify({...entry,format:'xgt-bank-1'}))),entry);
assert.throws(()=>io.restore({format:'xgt-bank-1',chapters:sample,progress:d}));
console.log('题库解析、知识点生成、错误定位、备份还原通过');
