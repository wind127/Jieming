/* Stateless transforms except for the current sheet's stable codebook. */
(() => {
  'use strict';
  const detectors = [
    ['person','姓名'], ['email','邮箱'], ['phone','电话'], ['path','路径'],
    ['ip','网络'], ['secret','凭据'], ['id','证件']
  ];
  const automatic = detectors.map(([type])=>type);
  const names = {...Object.fromEntries(detectors),project:'项目',org:'机构',custom:'自定'};
  const limit = 120000;
  const owned = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  const fresh = () => ({raw:'',reply:'',terms:[],disabled:[],keep:[],book:new Map(),sent:null,prompt:false,sample:''});
  const nameList = Object.values(names).join('|');
  const tokenRE = new RegExp('\\[(?:'+nameList+')-[A-Z2-9]{4}\\]', 'g');
  const possibleRE = new RegExp('[\\[【［]\\s*(?:'+nameList+')\\s*[-_ －—]\\s*[A-Za-z0-9]{1,10}\\s*[\\]】］]', 'g');
  function code(type, used) {
    const abc='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for(let i=0;i<32;i++){
      let r=crypto.getRandomValues(new Uint8Array(4));
      const key='['+names[type]+'-'+Array.from(r,n=>abc[n%32]).join('')+']';
      if(!used.has(key)) return key;
    }
    throw Error('无法生成唯一代号，请新建会话。');
  }
  function regions(s) {
    const a=JMDetect(s.raw).filter(x=>!s.disabled.includes(x.type));
    // Union overlapping spans so a custom substring cannot expose a credential's suffix.
    for(const {value,type} of s.terms){
      if(!value) continue;
      let i=-1;
      while((i=s.raw.indexOf(value,i+1))!==-1){
        a.push({type,start:i,end:i+value.length,manual:true});
        if(a.length>60000) throw Error('匹配过于密集，请缩小范围或移除过短的自定义词。');
      }
    }
    a.sort((x,y)=>x.start-y.start || y.end-x.end || Number(!!y.manual)-Number(!!x.manual));
    const spans=[];
    for(const item of a){
      const last=spans.at(-1);
      if(!last || item.start>=last.end) spans.push({...item});
      else {
        if(item.type==='secret') last.type='secret';
        last.end=Math.max(last.end,item.end);
      }
    }
    if(spans.length>5000) throw Error('匹配超过 5,000 处，请分段处理。');
    return spans;
  }
  function transform(text, spans, pick) {
    let cursor=0, output='', compare='';
    const highlights=[];
    for(const x of spans){
      const body=text.slice(cursor,x.start);
      output+=body;
      compare+=body+' ';
      const start=output.length;
      output+=pick(x);
      highlights.push({...x,start,end:output.length});
      cursor=x.end;
    }
    return {output:output+text.slice(cursor),compare:compare+text.slice(cursor),highlights};
  }
  function mask(s) {
    if(s.raw.length>limit) throw Error('原文超过 12 万字符，请分段处理。');
    const arr=regions(s);
    const existing=new Set(s.raw.match(tokenRE)||[]);
    const used=new Set([...existing,...s.book.values()]);
    const items=new Map(),literal=new Set(s.keep);
    const source=[];
    for(const span of arr) {
      const value=s.raw.slice(span.start,span.end);
      if(!items.has(value)){
        const type=span.type;
        const prev=s.book.get(value);
        const key=prev?.startsWith('['+names[type]+'-') && !existing.has(prev) ? prev : code(type,used);
        used.add(key);
        items.set(value,{value,type,key,count:0,keep:literal.has(value),idx:items.size});
      }
      const rec=items.get(value);
      rec.count++;
      if(!rec.keep) source.push({...span,type:rec.type,key:rec.key,idx:rec.idx});
    }
    const all=[...items.values()];
    // Do not retain abandoned keystrokes in the live book.
    s.book=new Map(all.map(x=>[x.value,x.key]));
    const result=transform(s.raw,source,x=>x.key);
    if(result.output.length>limit) throw Error('脱敏结果超过 12 万字符，请分段处理。');
    return {...result,source,all,entries:all.filter(x=>!x.keep)};
  }
  const snapshot = r => ({entries:r.entries.map(({value,type,key,count})=>({value,type,key,count})),compare:r.compare});
  function restore(reply,shot) {
    if(reply.length>limit) throw Error('回复超过 12 万字符，请分段处理。');
    const items=shot.entries.map((it,idx)=>({...it,idx,seen:0}));
    const dict=new Map(items.map(it=>[it.key,it]));
    const unknown=new Set();
    const source=[];
    let bytes=reply.length;
    for(const hit of reply.matchAll(possibleRE)){
      const e=dict.get(hit[0]);
      if(!e){unknown.add(hit[0]); continue;}
      bytes+=e.value.length-hit[0].length;
      if(bytes>1000000 || source.length>=10000) throw Error('还原结果过长，请检查是否有大量重复的代号。');
      e.seen++;
      source.push({start:hit.index,end:hit.index+hit[0].length,idx:e.idx,type:e.type,key:e.key});
    }
    const result=transform(reply,source,x=>dict.get(x.key).value);
    const audit=JMAudit(shot.compare,result.compare);
    return {...result,all:items,source,unknown:[...unknown],audit,changes:items.filter(x=>x.count!==x.seen)};
  }

  // Only propose an edit when one unambiguous, non-placeholder span
  // accounts for the entire numerical difference on a second comparison.
  function singleEdit(reply,shot,r){
    const {missing,added}=r.audit;
    if(!reply.trim()||missing.length!==1||added.length!==1||r.changes.length||r.unknown.length)return null;
    const from=added[0].value,to=missing[0].value;
    if(added[0].count!==1||missing[0].count!==1||from.length>32||to.length>32)return null;
    const start=reply.indexOf(from),end=start+from.length;
    if(start<0||reply.lastIndexOf(from)!==start||r.source.some(x=>x.start<end&&start<x.end))return null;
    const corrected=reply.slice(0,start)+to+reply.slice(end);
    if(corrected.length>limit)return null;
    let offset=0,delta=0;
    r.source.forEach((x,i)=>{
      if(x.end<=start){offset+=1-(x.end-x.start);delta=r.highlights[i].end-x.end;}
    });
    const compare=r.compare.slice(0,start+offset)+to+r.compare.slice(end+offset);
    const check=JMAudit(shot.compare,compare);
    if(check.missing.length||check.added.length)return null;
    return {from,to,corrected,start:start+delta,end:end+delta};
  }

  // A .jm file holds one sheet only. The version fixes the algorithm and cost.
  const enc=new TextEncoder();
  const header=enc.encode('JM01');
  async function derive(password,salt) {
    if(!globalThis.crypto?.subtle) throw Error('当前环境不支持 Web Crypto，请用新版浏览器在本机打开。 Open the file locally in a modern browser with Web Crypto.');
    const base=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  }
  async function seal(s,password) {
    if(password.length<10 || !password.trim()) throw Error('请使用至少 10 个字符的口令。 Use at least 10 characters.');
    const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
    const plain=enc.encode(JSON.stringify({...s,sample:'',book:[...s.book]}));
    if(plain.length>7_999_952) throw Error('会话过大，请分段保存。 Session too large. Save in smaller parts.');
    const key=await derive(password,salt);
    const sealed=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:header},key,plain);
    return new Blob([header,salt,iv,sealed],{type:'application/octet-stream'});
  }
  function validate(s) {
    const str=(x,max=limit)=>typeof x==='string'&&x.length<=max;
    const typed=x=>owned(names,x.type)&&str(x.value)&&x.value;
    const validKey=k=>str(k,12)&&k.match(tokenRE)?.[0]===k;
    const arr=(a,fn,max=5000)=>Array.isArray(a)&&a.length<=max&&a.every(fn);
    const distinct=a=>a.length===new Set(a).size;
    const bounded=(a,fn)=>a.reduce((n,item)=>n+fn(item),0)<=limit;
    if(!str(s.raw)||!str(s.reply)||!arr(s.terms,x=>typed(x)&&x.value.length<=256,100)
      ||!arr(s.disabled,x=>automatic.includes(x),7)||!arr(s.keep,x=>str(x))||!arr(s.book,x=>str(x[0])&&validKey(x[1]))
      ||!distinct(s.book.map(x=>x[1]))||typeof s.prompt!=='boolean'
      ||(s.sent!==null&&(!str(s.sent.compare)||!arr(s.sent.entries,x=>typed(x)&&validKey(x.key)&&Number.isInteger(x.count)&&x.count>0&&x.count<=5000)
      ||!distinct(s.sent.entries.map(x=>x.key))||!bounded(s.sent.entries,x=>x.value.length*x.count))))
      throw Error('会话数据格式错误。');
    return {...fresh(),raw:s.raw,reply:s.reply,terms:s.terms.map(({value,type})=>({value,type})),disabled:s.disabled,keep:s.keep,book:new Map(s.book),prompt:s.prompt,
      sent:s.sent?{compare:s.sent.compare,entries:s.sent.entries.map(({value,type,key,count})=>({value,type,key,count}))}:null};
  }
  async function unseal(bytes,password) {
    const buf=new Uint8Array(bytes);
    if(buf.length<48||buf.length>8000000||!header.every((x,i)=>x===buf[i])) throw Error('请选择借名保存的 .jm 会话文件。 Choose a .jm file saved by Jieming.');
    const key=await derive(password,buf.slice(4,20));
    try{
      const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(20,32),additionalData:header},key,buf.slice(32));
      return validate(JSON.parse(new TextDecoder().decode(clear)));
    }catch{throw Error('口令有误或文件不完整，原会话未变动。 Incorrect passphrase or damaged file. Your session is unchanged.');}
  }
  globalThis.JM={names,automatic,fresh,limit,mask,restore,snapshot,singleEdit,seal,unseal};
})();
