'use strict';
const BankIO = (() => {
  const helpers = createQuiz([]);
  const clean = value => typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';
  const fail = message => { throw Error(message); };
  const letters = 'ABCDEFGH';
  function csv(text, separator) {
    const rows = [];
    let row = [], field = '', quoted = false, end = false, line = 1, start = 1;
    for (let i = 0; i <= text.length; i++) {
      const c = text[i] ?? '\n';
      if (quoted) {
        if (c !== '"') field += c;
        else if (text[i+1] === '"') { field += '"'; i++; }
        else { quoted = false; end = true; }
      } else if (c === separator || c === '\n') {
        row.push(field.trim()); field = ''; end = false;
        if (c === '\n') {
          if (row.some(Boolean)) rows.push({row, line:start});
          row = []; start = line+1;
        }
      } else if (c === '"' && !field && !end) quoted = true;
      else if (end && c.trim()) fail('第 '+line+' 行的引号后有多余内容');
      else if (c === '"') fail('第 '+line+' 行的双引号需要成对转义');
      else field += c;
      if (c === '\n') line++;
    }
    if (quoted) fail('第 '+start+' 行缺少结束引号');
    const header = rows.shift()?.row;
    if (!header || new Set(header).size !== header.length) fail('请检查表头是否为空或重复');
    return rows.map(({row,line}) => {
      if (row.length !== header.length) fail('第 '+line+' 行与表头列数不一致');
      return {...Object.fromEntries(header.map((h,i)=>[h,row[i]])), location:'第 '+line+' 行'};
    });
  }
  function notes(text) {
    const rows = [];
    let chapter = '我的练习';
    for (const [i,raw] of text.split('\n').entries()) {
      const line = raw.trim(), location = '第 '+(i+1)+' 行';
      if (!line) continue;
      if (/^#+\s+/.test(line)) { chapter = line.replace(/^#+\s+/, ''); continue; }
      const fields = line.split('|').map(clean);
      const match = line.match(/^([^\[\]]*)\[\[([^\[\]]+)\]\]([^\[\]]*)$/);
      if (match) rows.push({chapter,q:match[1]+'____'+match[3],answer:match[2],location});
      else if (fields.length === 2) rows.push({chapter,q:fields[0],answer:fields[1],location});
      else fail(location+' 请用「题干 | 答案」或用 [[答案]] 标出一个填空');
    }
    return rows;
  }
  function unpack(data) {
    const array = Array.isArray(data) ? data : data?.chapters ?? data?.questions;
    if (!Array.isArray(array)) fail('JSON 需要题目数组或章节数组');
    return array.flatMap(entry => Array.isArray(entry?.items)
      ? entry.items.map(item => ({...item,chapter:entry.name})) : [entry]);
  }
  function build(rows) {
    if (!rows.length) fail('没有找到题目，请添加题干和答案');
    if (rows.length > 5000) fail('每个题库最多 5,000 题，请分批导入');
    const chapters = new Map();
    rows.forEach((row,i) => {
      const error = msg => fail((clean(row?.location) || '第 '+(i+1)+' 题')+' · '+msg);
      if (!row || typeof row !== 'object') error('需要题目对象');
      const name = clean(row.chapter ?? row.章节) || '我的练习';
      if (name.length > 80) error('章节名过长');
      if (!chapters.has(name)) chapters.set(name,{name,items:[],index:chapters.size});
      const group = chapters.get(name);
      const q = clean(row.q ?? row.question ?? row.题干 ?? row.题目);
      if (!q || q.length > 4000) error('请填写 1–4000 字的题干');
      const answer = row.key ?? row.answer ?? row.答案 ?? row.正确答案;
      let options = row.options ?? [...letters].map(k=>row[k] ?? row['选项'+k]);
      if (!Array.isArray(options)) error('选项须为数组');
      options = options.map(clean);
      while (options.length && !options.at(-1)) options.pop();
      const type = (clean(row.type ?? row.题型).replace(/题$/,'') || (options.length?'单选':'填空'))+'题';
      let key;
      if (type === '填空题') {
        key = clean(answer);
        if (options.length) error('填空题请留空选项');
        if (!key || key.length > 160 || /[\r\n]/.test(key) || !helpers.normalize(key))
          error('填空答案需要 1–160 字的单行文字');
      } else if (type === '判断题') {
        if (options.length && (options.length!==2 || options[0]!=='对' || options[1]!=='错')) error('判断题的选项请留空或依次填对、错');
        options = ['对','错'];
        const a = Array.isArray(answer) && answer.length===1 && [0,1].includes(answer[0]) ? options[answer[0]] : String(answer).trim().toLowerCase();
        const yes = ['对','正确','true','√','是'].includes(a);
        if (!yes && !['错','错误','false','×','否'].includes(a)) error('判断答案应为对或错');
        key = [yes ? 0 : 1];
      } else if (type === '单选题' || type === '多选题') {
        if (options.length<2 || options.length>8 || options.some(x=>!x || x.length>1000) || new Set(options).size!==options.length)
          error('请连续填写 2–8 个不重复的选项');
        if (Array.isArray(answer) && answer.every(Number.isInteger)) key = answer.slice();
        else {
          const value = (Array.isArray(answer)?answer.join(''):clean(answer)).normalize('NFKC').toUpperCase().replace(/[\s,;、]/g,'');
          key = [...value].map(c=>letters.indexOf(c));
        }
        if ((type==='单选题'?key.length!==1:key.length<2) || new Set(key).size!==key.length ||
            key.some(k=>k<0 || k>=options.length)) error('答案须对应现有选项，单选如 B，多选如 AC');
      } else error('题型仅支持单选、多选、判断、填空');
      const ch = group.index, n = group.items.length+1;
      group.items.push({q,type,options,key,ch,n,id:ch+'-'+n});
    });
    return Array.from(chapters.values(),({name,items})=>({name,items}));
  }
  function read(text) {
    text = text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim();
    if (!text) fail('请先选择文件或粘贴题目');
    if (text.length>4000000) fail('文本太长，请拆分题库');
    // Accept earlier local banks only as JSON data, never as executable code.
    if (/^const\s+BANK\s*=/.test(text)) text = text.replace(/^const\s+BANK\s*=/,'').replace(/;\s*$/,'').trim();
    if (/^(?:\{|\[(?!\[))/.test(text)) {
      let data;
      try { data = JSON.parse(text); } catch { fail('JSON 格式有误，请检查引号、逗号和括号'); }
      return build(unpack(data));
    }
    const first = text.split('\n',1)[0];
    const sep = first.includes('\t') ? '\t' : ',';
    return build(/(?:题干|题目|question|\bq\b)/.test(first) && first.includes(sep) ? csv(text,sep) : notes(text));
  }
  function generate(chapters) {
    let converted = 0;
    const result = chapters.map(({name,items})=>{
      const answers = [...new Map(items.filter(q=>q.type==='填空题').map(q=>[helpers.normalize(q.key),q.key])).values()];
      return {name,items:items.map(q=>{
        if (q.type!=='填空题' || answers.length<2) return q;
        const others = answers.filter(a=>helpers.normalize(a)!==helpers.normalize(q.key));
        const options = helpers.shuffle([q.key,...helpers.shuffle(others).slice(0,3)]);
        converted++;
        return {...q,type:'单选题',options,key:[options.indexOf(q.key)]};
      })};
    });
    if (!converted) fail('同一章节至少需要两道答案不同的填空题才能生成单选题');
    return result;
  }
  function entry(name, chapters, progress) {
    const quiz = createQuiz(chapters);
    return {name:clean(name).slice(0,60)||'我的题库', chapters,
      progress:progress===undefined ? quiz.fresh() : quiz.parse(JSON.stringify(progress))};
  }
  function restore(value) {
    if (value?.format !== 'xgt-bank-1' || !value.progress) fail('请选择含题库和进度的开源版备份');
    return entry(value.name,build(unpack(value)),value.progress);
  }
  return {read,generate,entry,restore};
})();
