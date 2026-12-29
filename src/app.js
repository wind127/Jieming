(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const input=$('input'),out=$('out'),modal=$('modal');
 const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const count=n=>n.toLocaleString('zh-CN');
 const hint='请原样保留方括号中的代号，不要翻译、拆分或猜测其含义。保留原文中的数字和单位。';
 const demos={
   handover:{name:'项目交接',type:'project',term:'晴空计划',text:'请帮我润色这段项目交接说明。\n\n「晴空计划」的项目负责人是林知夏。\n最新方案保存在 ~/晴空/提案.pdf，文件大小为 24 MB。\n请在 6 月 18 日前将反馈发至 lin@example.com。\n如需加急，请联系林知夏，电话 +1 (202) 555-0100。'},
   log:{name:'排查报错',type:'project',term:'飞书签',text:'帮我根据这段日志分析连接超时的原因。\n\n应用：飞书签 v2.4.1\n请求地址：http://localhost:8080/api\n日志位置：~/demo/server.log\n错误：连接超过 3000 ms，重试 3 次后失败。'},
   review:{name:'校对译文',term:'Blue Orchard',type:'org',text:'Translate this update into Chinese.\n\nBlue Orchard reduced page load time from 2.4 s to 1.8 s. The new build is 24 MB. Send feedback to editor@example.org by June 18, 2026.'}
 };
 function sampleSheet(id) {
   const demo=demos[id];
   return {...JM.fresh(),raw:demo.text,sample:id,terms:[{value:demo.term,type:demo.type}]};
 }
 let seq=0;
 const sheet=data=>({data,id:++seq,back:false});
 const sheets=[sheet(sampleSheet('handover'))];
 const previousReply=new WeakMap();
 let current=sheets[0],s=current.data,back=false;
 let result,masked,shot,invalid=false,showCount=100,toastId,selection='',dragDepth=0;
 function toast(text,duration=3050){
   clearTimeout(toastId);$('toast').textContent=text;$('toast').hidden=false;
   toastId=setTimeout(()=>$('toast').hidden=true,duration);
 }
 function closeMenus(){
   $('sessions').hidden=$('examples').hidden=true;
   $('sheets').setAttribute('aria-expanded','false');$('samples').setAttribute('aria-expanded','false');
 }
 function menu(trigger,id,content,run){
   const el=$(id),opened=!el.hidden;
   closeMenus();if(opened)return;
   el.innerHTML=content;el.hidden=false;$(trigger).setAttribute('aria-expanded','true');
   el.onclick=e=>{const b=e.target.closest('button');if(b){closeMenus();run(b.dataset.do);}};
 }
 const menuItem=(action,ic,name,active=false)=>'<button data-do="'+action+'" aria-current="'+active+'">'+icon(ic,16)+escape(name)+'</button>';
 document.addEventListener('click',e=>{if(!e.target.closest('.relative'))closeMenus()});
 document.addEventListener('focusin',e=>{if(!e.target.closest('.relative')) closeMenus()});
 // Safety dialogs show both languages, including the action that commits the change.
 const label=value=>Array.isArray(value)?escape(value[0])+' <span lang="en">'+escape(value[1])+'</span>':escape(value);
 const warning=(zh,en)=>'<p>'+escape(zh)+'</p><p lang="en">'+escape(en)+'</p>';
 function pop(title,content,ok,apply,init,wide=false){
   closeMenus();
   if(modal.open) modal.close();
   modal.className=wide?'wide':'';
   const cancel=Array.isArray(title)?['取消','Cancel']:'取消';
   modal.innerHTML='<div class="bar"><h2 id="modalTitle">'+label(title)+'</h2><button id="cancelTop" class="square end" aria-label="关闭 / Close">'+icon('close',20)+'</button></div><div class="content">'+content+'<div role="alert" class="error" id="error"></div></div><div class="actions">'+(apply?'<button id="cancel" class="secondary">'+label(cancel)+'</button>':'')+'<button id="ok" class="primary">'+label(ok||'知道了')+'</button></div>';
   const done=()=>modal.close();
   $('cancelTop').onclick=done;if($('cancel'))$('cancel').onclick=done;
   const button=$('ok');
   button.onclick=async()=>{
     button.disabled=true;
     try{if(!apply||await apply()!==false){if(button===$('ok'))done();}}
     catch(err){if(button===$('ok'))$('error').textContent=err.message||'操作未完成。';}
     finally{button.disabled=false;}
   };
   modal.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&e.target.tagName==='INPUT'){e.preventDefault();button.click()}};
   modal.showModal();if(init)init();
 }
 modal.addEventListener('close',()=>{if(!modal.open)modal.replaceChildren()});
 modal.onclick=e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close()}};
 function activate(item,returnMode=item.back){
   current=item;s=current.data;back=current.back=returnMode;
   $('maskTab').setAttribute('aria-pressed',!back);$('restoreTab').setAttribute('aria-pressed',back);
   $('title').textContent=back?'把代号换回来':'给隐私借个名字';
   $('subtitle').innerHTML=back?'粘贴 AI 回复，还原原值，<br>核对代号和数字的变化。':'把敏感信息换成代号，<br>拿到 AI 回复后再一键还原。';
   $('inTitle').textContent=back?'AI 回复':'原始文本';
   $('outTitle').textContent=back?'还原预览':'脱敏预览';
   $('resultIcon').innerHTML=icon(back?'undo':'mask',21);
   $('listTitle').textContent=back?'核对清单':'脱敏清单';
   input.setAttribute('aria-label',$('inTitle').textContent);
   input.placeholder=back?'在这里粘贴带有代号的 AI 回复…':'粘贴文本，或拖入纯文本文件…';
   $('selectNote').textContent=back?'只还原完全匹配的代号':'划选文字可手动脱敏';
   $('prompt').checked=s.prompt;
   $('prompt').closest('.attach').hidden=$('listTools').hidden=back;
   $('auditNote').hidden=$('checkStats').hidden=!back;
   $('copyLabel').textContent=back?'复制还原文本':'复制脱敏文本';
   input.value=back?s.reply:s.raw;
   out.classList.toggle('inbound',back);
   input.scrollTop=out.scrollTop=0;
   $('pick').hidden=true;selection='';showCount=100;
   render();
 }
 function addSheet(data=JM.fresh(),returnMode=false){
   const item=sheet(data);sheets.push(item);activate(item,returnMode);
 }
 function switchMode(v){
   if(back!==v){activate(current,v);if(!input.value)input.focus({preventScroll:true});}
 }
 $('maskTab').onclick=()=>switchMode(false);
 $('restoreTab').onclick=()=>switchMode(true);
 function paint(text,spans,interactive=false){
   let cursor=0,html='';
   for(const span of spans){
     html+=escape(text.slice(cursor,span.start))+'<mark class="'+span.type+'" data-idx="'+span.idx+'"'+(interactive?' title="定位对应内容"':'')+'>'+escape(text.slice(span.start,span.end))+'</mark>';
     cursor=span.end;
   }
   return html+escape(text.slice(cursor));
 }
 function errorNotice(message){
   $('notice').innerHTML=icon('warning')+'<span>'+label(message)+'</span>';$('notice').hidden=false;
 }
 function render(){
   const raw=input.value;
   $('length').textContent=count([...raw].length)+' 字';
   $('clear').disabled=!raw;
   $('samples').hidden=back&&!s.sample;
   $('samples').innerHTML=back?'试用回复':(s.sample?'示例':'加载示例')+icon('down',12);
   $('samples').title=back?'试用一段含数字变化的 AI 回复':'切换虚构示例';
   $('notice').hidden=true;$('audit').replaceChildren();$('more').replaceChildren();
   $('checkStats').textContent=$('auditNote').textContent='';
   try{
     invalid=false;
     try{masked=JM.mask(s)}catch(err){
       if(!back||!s.sent)throw err;
       masked=null;
     }
     shot=s.sent||JM.snapshot(masked);
     result=back?JM.restore(raw,shot):masked;
   }catch(e){
     invalid=true;result=null;
     errorNotice(e.message);
     $('copy').disabled=$('expand').disabled=$('saveText').disabled=true;
     $('under').replaceChildren();out.replaceChildren();$('counter').textContent='请检查输入';
     $('badge').textContent='—';$('rows').replaceChildren();return;
   }
   if(!masked){
     errorNotice(['当前原文超出处理范围。仍可按上次复制或下载的清单还原。','The source exceeds the limit. Restoration uses the mapping from your last copy or download.']);
   }else if(back&&s.sent&&JSON.stringify(shot)!==JSON.stringify(JM.snapshot(masked))){
     errorNotice(['原文已修改。目前按上次复制或下载时的清单还原。','The source changed. Restoration uses the mapping from your last copy or download.']);
     $('notice').insertAdjacentHTML('beforeend','<button id="useCurrent">改用当前清单 <span lang="en">Use current mapping</span></button>');
     $('useCurrent').onclick=()=>{s.sent=null;render()};
   }
   const n=result.source.length;
   $('counter').textContent=(back?'已还原 ':'已替换 ')+count(n)+' 处';
   $('badge').textContent=count(result.all.length);
   const empty=!raw.trim();
   $('copy').disabled=$('saveText').disabled=$('expand').disabled=empty;
   $('under').innerHTML=paint(raw,result.source)+(raw.endsWith('\n')?' ':'');
   $('under').scrollTop=input.scrollTop;
   const prefix=!back&&s.prompt?'<span class="instruction">'+escape(hint)+'\n\n</span>':'';
   const fix=back?JM.singleEdit(s.reply,shot,result):null;
   const highlights=fix?[...result.highlights,{start:fix.start,end:fix.end,type:'quantity',idx:-1}].sort((a,b)=>a.start-b.start):result.highlights;
   out.innerHTML=empty?'<span class="placeholder">'+(back?'还原结果将显示在这里':'脱敏后的文本将显示在这里')+'</span>':prefix+paint(result.output,highlights,true);
   if(back) renderAudit(fix);
   else if(!empty&&(s.disabled.length||result.all.some(x=>x.keep))){
     errorNotice(['部分内容未启用脱敏，复制前请核对预览中的原值。','Some details are unmasked. Check the preview before copying.']);
   }else if(!empty&&!n){
     errorNotice(['没有匹配的内容。你可以划选姓名、项目名等文字，手动设为脱敏词。','No matches. Select names or other private details and mask them manually.']);
   }
   renderRows();
 }
 function renderAudit(fix){
   const {audit,changes,unknown}=result;
   if(!s.raw.trim()&&!s.sent){
     errorNotice(['当前会话没有原文，请先在「文本脱敏」中粘贴原文，或打开之前保存的会话。','Paste the source under 文本脱敏 or open a saved session first.']);
     $('auditNote').textContent='暂无可用的原文';
     $('auditNote').className='';
     $('copy').disabled=$('saveText').disabled=true;
     return;
   }
   if(!s.reply.trim()){
     $('checkStats').textContent='等待粘贴回复';
     $('auditNote').className='';
     $('auditNote').textContent=s.sample?'点「试用回复」体验核对':'将自动核对数字';
     return;
   }
   const errors=changes.length+unknown.length;
   const nums=audit.missing.length+audit.added.length;
   $('checkStats').textContent='原文含 '+count(audit.total)+' 处数字';
   $('auditNote').textContent=errors+nums?'有变化，请核对下方清单':'未发现代号或数字变化';
   if(fix&&fix.from.length+fix.to.length<24){
     $('auditNote').textContent='请核对  '+fix.to+' → '+fix.from;
   }
   $('auditNote').className=errors+nums?'warn':'good';
   const flag=(label,list)=>list.length?'<div class="flags"><strong>'+label+'</strong>'+list.slice(0,60).map(x=>'<span class="flag">'+escape(x.value)+(x.count>1?' × '+x.count:'')+'</span>').join('')+(list.length>60?' 另有 '+(list.length-60)+' 项':'')+'</div>':'';
   $('audit').innerHTML=flag('未识别的代号',unknown.map(value=>({value})))+flag('回复中少了',audit.missing)+flag('回复中多了',audit.added)+
     (changes.length?'<div class="flags warn">'+icon('warning',15)+changes.length+' 个代号的出现次数有变化，请核对下表。</div>':'')+
     (!nums?'<div class="flags good">'+icon('check',16)+'核对范围内的数字和单位未发现增减。</div>':'')+
     '<div class="flags occ">按出现次数比对，不判断语义和归属。数字换了位置也可能通过，请再读一遍。</div>';
   if(fix){
     const node=out.querySelector('.quantity');
     node.title='查看数字变化';
     node.onclick=()=>$('audit').scrollIntoView({block:'nearest'});
     const box=document.createElement('div');box.className='fixline';
     box.innerHTML='<div>'+icon('warning',17)+'<span>原文 <b>'+escape(fix.to)+'</b></span><span>回复 <b>'+escape(fix.from)+'</b></span></div><button id="fixNum" class="secondary">'+icon('undo',15)+'改用原文数值</button>';
     $('audit').replaceChildren(box,$('audit').lastElementChild);
     $('fixNum').onclick=()=>{
       previousReply.set(s,s.reply);
       input.value=s.reply=fix.corrected;
       render();
     };
   }else if(previousReply.has(s)){
     $('audit').insertAdjacentHTML('beforeend','<button id="undoNum">'+icon('undo',15)+'撤销数值修改</button>');
     $('undoNum').onclick=()=>{
       input.value=s.reply=previousReply.get(s);previousReply.delete(s);render();
     };
   }
 }
 const kind=type=>'<span class="kind '+type+'">'+icon(type,16)+JM.names[type]+'</span>';
 function renderRows(){
   if(!result)return;
   const rows=result.all.slice(0,showCount);
   const fallback=back?'没有可还原的代号。仍可对照原文核对数字。':'粘贴文本后，识别出的内容会列在这里。也可以手动添加词语。';
   $('rows').innerHTML=rows.length?rows.map((x,i)=>{
     const diff=back&&s.reply.trim()&&x.count!==x.seen;
     const label=back?'':'<input aria-label="脱敏第 '+(i+1)+' 项" data-toggle="'+i+'" type="checkbox" '+(x.keep?'':'checked')+'>';
     const raw='<span class="value" dir="auto" title="'+escape(x.value.slice(0,300))+'">'+escape(x.value.slice(0,300))+'</span>';
     const placeholderCell='<div class="name"><span class="token">'+escape(x.keep?'保留原文':x.key)+'</span></div>';
     const [source,target]=back ? [placeholderCell,raw] : [raw,placeholderCell];
     const occ=back&&s.reply.trim()?x.count+' → '+x.seen+' 处':x.count+' 处';
     return '<div class="row '+x.type+(x.keep?' dim':'')+(diff?' changed':'')+'"><div class="label">'+label+kind(x.type)+'</div>'+source+'<div class="flow">'+icon('right',17)+'</div>'+target+'<span class="occ'+(diff?' warn':'')+'">'+occ+'</span><button class="locate" data-find="'+i+'" title="定位第 '+(i+1)+' 项" '+(back&&!x.seen?'disabled':'')+'>'+icon('pin',15)+'<span>定位</span></button></div>';
   }).join(''):'<div class="empty">'+fallback+'</div>';
   $('more').innerHTML=result.all.length>showCount?'<button>再显示 '+Math.min(100,result.all.length-showCount)+' 项</button>':'';
 }
 $('more').onclick=()=>{showCount+=100;renderRows()};
 $('rows').onchange=e=>{
   const i=e.target.dataset.toggle;if(i===undefined||back)return;
   const val=result.all[i].value;
   s.keep=s.keep.filter(x=>x!==val);if(!e.target.checked)s.keep.push(val);
   render();document.querySelector('[data-toggle="'+i+'"]')?.focus({preventScroll:true});
 };
 function locate(i){
   const x=result?.all[i];if(!x)return;
   const val=back?x.key:x.value;
   let pos=result.source.find(y=>y.idx===Number(i))?.start??input.value.indexOf(val);
   if(pos<0)return;
   input.focus({preventScroll:true});input.setSelectionRange(pos,pos+val.length);
   const m=$('under').querySelector('[data-idx="'+i+'"]');
   const f=out.querySelector('[data-idx="'+i+'"]');
   const move=(el,target)=>{if(el)target.scrollTop=el.offsetTop-target.clientHeight*.36};
   if(m)move(m,input);else input.scrollTop=(pos/input.value.length)*input.scrollHeight;
   move(f,out);
   $('pick').hidden=true;
   $('left').scrollIntoView({block:'nearest'});
 }
 $('rows').onclick=e=>{const b=e.target.closest('[data-find]');if(b)locate(b.dataset.find)};
 out.onclick=e=>{if(e.target.matches('mark')&&getSelection().isCollapsed)locate(e.target.dataset.idx)};
 input.onscroll=()=>{$('under').scrollTop=input.scrollTop;$('under').scrollLeft=input.scrollLeft};
 function selectionUpdate(){
   const selected=input.value.slice(input.selectionStart,input.selectionEnd).trim();
   selection=selected;
   $('pick').hidden=back||!selected||selected.length>256||document.activeElement!==input;
 }
 input.addEventListener('mouseup',selectionUpdate);
 input.addEventListener('keyup',selectionUpdate);
 input.addEventListener('select',selectionUpdate);
 input.onblur=e=>{if(e.relatedTarget!==$('pick'))$('pick').hidden=true};
 $('pick').onblur=()=>{$('pick').hidden=true};
 $('pick').onmousedown=e=>e.preventDefault();
 $('pick').onclick=()=>termModal(selection);
 $('add').onclick=()=>termModal('');
 function termModal(value){
   const options=['custom','person','project','org','email','phone','path','ip','id','secret'].map(k=>'<option value="'+k+'">'+JM.names[k]+'</option>').join('');
   const terms=s.terms.map((x,i)=>'<button data-term="'+i+'" title="移除此词"><span>'+escape(x.value)+'</span>'+icon('close',13)+'</button>').join('');
   pop('添加脱敏词','<p>替换本会话里所有相同的文字，区分大小写。重叠的内容会合并处理。</p><label for="phrase">需要隐藏的文字</label><textarea id="phrase" autocomplete="off" spellcheck="false" maxlength="256" placeholder="例如未公开的项目名"></textarea><label for="category">代号类型</label><select id="category">'+options+'</select>'+(terms?'<h3>已添加</h3><div class="terms">'+terms+'</div>':''),'添加并替换',()=>{
     const word=$('phrase').value.trim(),type=$('category').value;
     if(!word)throw Error('请填写要脱敏的文字。');
     if(s.terms.length>=100&&!s.terms.some(x=>x.value===word))throw Error('本会话最多可添加 100 个词语。');
     s.terms=s.terms.filter(x=>x.value!==word).concat({value:word,type});
     s.keep=s.keep.filter(x=>!x.includes(word)&&!word.includes(x));render();
     toast(s.raw.includes(word)?'已更新脱敏清单':'已添加，原文出现此词时会替换');
   },()=>{
     $('phrase').value=value;$('phrase').focus();$('phrase').select();
     $('phrase').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('ok').click()}};
     modal.querySelectorAll('[data-term]').forEach(b=>b.onclick=()=>{s.terms.splice(+b.dataset.term,1);render();termModal($('phrase').value)});
   });
 }
 $('rules').onclick=()=>{
   const hints=['有上下文的中英文姓名','常见电子邮件地址','手机、座机及部分国际号码','Windows 路径、用户主目录','IP 和部分内网地址','密钥、密码、Cookie 等','身份证号和带标注的编号'];
   pop('识别规则','<p>规则仅对当前会话生效。取消勾选的类型会保留原值，手动添加的词仍会替换。</p>'+JM.automatic.map((type,i)=>'<label class="rule">'+kind(type)+'<span>'+hints[i]+'</span><input type="checkbox" class="switch" data-rule="'+type+'" '+(s.disabled.includes(type)?'':'checked')+'></label>').join('')+'<small>按格式和上下文识别，可能漏掉无标注的姓名、地址或项目名。请划选原文补充。</small>','应用规则',()=>{
     s.disabled=[...modal.querySelectorAll('[data-rule]:not(:checked)')].map(el=>el.dataset.rule);render();
   });
 };

 // Handle paste in the app only. The first paste replaces the demo, never appends to it.
 function newInput(text,whole=true){
   const value=text.replace(/\r\n?/g,'\n');
   if(value.length>JM.limit){toast('文本超过 12 万字符，请分段处理。');return;}
   if(!back&&s.sample&&whole){
     addSheet({...JM.fresh(),raw:value});
   }else{
     input.value=value;edit();
   }
   input.focus({preventScroll:true});
   input.setSelectionRange(value.length,value.length);
   input.scrollTop=0;out.scrollTop=0;
 }
 function edit(){
   $('pick').hidden=true;
   previousReply.delete(s);
   if(back) s.reply=input.value;
   else {
     if(s.sample&&input.value!==s.raw){
       const old=demos[s.sample];
       if(!input.value.includes(old.term))s.terms=s.terms.filter(x=>x.value!==old.term);
       s.sample='';
     }
     s.raw=input.value;
     s.keep=s.keep.filter(w=>s.raw.includes(w));
   }
   showCount=100;render();
 }
 input.oninput=edit;
 function pasteValue(text){
   if(!text){toast('剪贴板里没有可用的纯文本。');return;}
   if((!back&&s.sample)||!input.value||document.activeElement!==input||(input.selectionStart===0&&input.selectionEnd===input.value.length)){
     newInput(text);
   }else{
     const from=input.selectionStart,to=input.selectionEnd;
     if(input.value.length+text.length-(to-from)>JM.limit){toast('粘贴后超过 12 万字符，请分段处理。');return;}
     input.setRangeText(text,from,to,'end');edit();
   }
 }
 document.addEventListener('paste',e=>{
   if(modal.open||!e.clipboardData)return;
   const v=e.clipboardData.getData('text/plain');
   if(e.target===input&&(back||!s.sample)&&v&&input.value.length+v.length-(input.selectionEnd-input.selectionStart)<=JM.limit)return;
   e.preventDefault();
   if(e.target!==input&&input.value&&(back||!s.sample))replaceText(v);else pasteValue(v);
 });
 async function pasteButton(){
   const original=current,wasBack=back,oldText=input.value;
   const unchanged=()=>original===current&&wasBack===back&&oldText===input.value&&!modal.open;
   try{
     const value=await navigator.clipboard.readText();
     if(!unchanged())return;
     replaceText(value);
   }catch{
     if(!unchanged())return;
     input.focus();input.select();toast('浏览器未允许读取剪贴板，请直接按 Ctrl + V。');
   }
 }
 $('paste').onclick=pasteButton;
 function replaceText(value){
   if(!value){toast('没有读取到文本。');return;}
   if(!input.value||(!back&&s.sample)){newInput(value);return;}
   pop(['替换当前输入？','Replace current text?'],warning('替换'+(back?'这段回复':'原文')+'后，将重新生成右侧预览。'+(back?'原文保持不变。':'需要同时保留两段原文时，可在「会话」中新建。'),
     back?'Replace the reply and refresh the preview? The source stays unchanged.':'Replace the source and refresh the preview? Start a new session under 会话 to keep both texts.'),['替换','Replace'],()=>newInput(value));
 }
 $('clear').onclick=()=>{
   const clear=()=>{
     if(!back&&s.sample){addSheet();input.focus();return;}
     newInput('');
   };
   if(!back&&s.sample)clear();
   else pop(back?['清空回复？','Clear reply?']:['清空原文？','Clear source?'],back?
     warning('保留原文和对应清单。','The source and mapping will remain.'):
     warning('自定义词和上次复制的对应清单会保留。要移除整份内容，请在「会话」中关闭本会话。','Custom terms and the last exported mapping will remain. Close this session under 会话 to remove them.'),['清空','Clear'],clear);
 };
 $('samples').onclick=()=>{
   if(back){
     const id=s.sample;
     const get=t=>masked.entries.find(x=>x.type===t)?.key;
     const sample=id==='handover'&&['project','person','email','path','phone'].every(get)?
       '各位好，\n\n「'+get('project')+'」由'+get('person')+'负责。\n新版方案（42 MB）已存放在 '+get('path')+'。\n请在 6 月 18 日前将意见发至 '+get('email')+'。\n如有紧急需求，请直接联系'+get('person')+'，电话 '+get('phone')+'。':
       id==='review'&&get('org')&&get('email')?get('org')+' 将页面加载时间从 2.4 秒缩短至 1.8 秒。新版大小为 42 MB。请在 2026 年 6 月 18 日前将反馈发至 '+get('email')+'。':
       id==='log'&&get('project')&&get('ip')&&get('path')?'建议先检查 '+get('project')+' v2.4.1 能否访问 '+get('ip')+'。\n\n再查看 '+get('path')+'，核对 3 次重试是否均超过 3500 ms。':masked.output.replace('3000','3500').replace('24 MB','42 MB');
     replaceText(sample);return;
   }
   menu('samples','examples',Object.keys(demos).map(id=>menuItem(id,'sample',demos[id].name,id===s.sample)).join(''),id=>addSheet(sampleSheet(id)));
 };
 $('prompt').onchange=()=>{s.prompt=$('prompt').checked;render()};
 $('promptAbout').onclick=()=>pop('附上 AI 提示词','<p>打开开关后，下方文字会出现在预览开头，与脱敏文本一起复制或下载。</p><p>'+hint+'</p>');
 function payload(){return (!back&&s.prompt?hint+'\n\n':'')+result.output}
 function remember(){
   if(!back)s.sent=JM.snapshot(masked);
 }
 function download(blob,name){
   const url=URL.createObjectURL(blob);
   const a=document.createElement('a');a.href=url;a.download=name;
   document.body.appendChild(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(url),30000);
 }
 async function copyText(text){
   const context=current,wasBack=back,snap=!back?JM.snapshot(masked):null;
   try{
     if(!navigator.clipboard?.writeText) throw Error();
     await navigator.clipboard.writeText(text);
   }catch{
     const temp=document.createElement('textarea');temp.readOnly=true;temp.value=text;
     temp.style.cssText='position:fixed;inset:0 auto auto 0;opacity:0';
     (modal.open?modal:document.body).appendChild(temp);
     temp.focus();temp.select();let copied=false;
     try{copied=document.execCommand('copy')}catch{}
     temp.remove();
     if(!copied){
       if(snap)context.data.sent=snap;
       pop(['请选择文字复制','Copy manually'],warning('浏览器限制了自动复制。请在下面按 Ctrl + C。','Automatic copying is blocked. Press Ctrl + C below.')+'<textarea id="manual" readonly></textarea>',['完成','Done'],null,()=>{$('manual').value=text;$('manual').select()});return;
     }
   }
   if(snap)context.data.sent=snap;
   toast(wasBack?'已复制还原文本，包含原值，请只在可信位置使用。 Restored values copied. Paste only in a trusted location.':'已复制预览。拿到回复后，切换到「回复还原」。 Preview copied. Use 回复还原 for the reply.',5000);
 }
 function transfer(save=false){
   if(invalid||!result||!input.value.trim()||$('copy').disabled)return;
   const text=payload();
   const run=()=>{
     if(save){
       remember();download(new Blob([text],{type:'text/plain;charset=utf-8'}),back?'借名-还原.txt':'借名-脱敏.txt');
     }else copyText(text);
   };
   if(back&&save)pop(['下载含原值的文本？','Download restored text?'],
     warning('文件将以明文保存，可能包含姓名、联系方式或凭据。请保留在可信位置。','This plain text file may include names, contact details or credentials. Save it only in a trusted location.'),['下载','Download TXT'],run);
   else if(!back&&(!result.entries.length||s.disabled.length||result.all.some(x=>x.keep))){
     pop(['仍有原文会被保留','Unmasked text remains'],
       warning((result.entries.length?'部分项目或识别规则已关闭。':'当前内容没有替换任何文字。')+'请确认你已核对预览。',
         (result.entries.length?'Some items or detection rules are off.':'Nothing was masked.')+' Check the preview for private details before continuing.'),
       save?['继续下载','Download anyway']:['继续复制','Copy anyway'],run);
   }else if(back&&result.source.some(x=>x.type==='secret')){
     pop(['还原结果中包含凭据','Restored credentials'],
       warning('请确认目标位置可信，避免把还原结果粘回 AI 或直接执行其中的命令。','Copy only to a trusted location. Do not paste credentials back into an AI tool or run restored commands without reviewing them.'),['仍要复制','Copy anyway'],run);
   }else run();
 }
 $('copy').onclick=()=>transfer();
 $('saveText').onclick=()=>transfer(true);
 $('expand').onclick=()=>pop($('outTitle').textContent,'<div class="bigpaper" tabindex="0">'+escape(payload())+'</div>','完成',null,null,true);
 $('openText').onclick=()=>$('txtFile').click();
 async function loadFile(file){
   if(!file)return;
   if(file.name.toLowerCase().endsWith('.jm')){
     if(file.size>8000000){toast('会话文件过大。');return;}
     openArchive(file);return;
   }
   if(file.size>JM.limit*4+3){toast('文件过大，请分段处理。');return;}
   try{
     const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
     if(text.includes('\0')||/[\u0001-\u0008\u000e-\u001a]/.test(text))throw Error();
     replaceText(text);
   }catch{toast('无法读取，请使用 UTF-8 编码的纯文本文件。')}
 }
 for(const id of ['txtFile','jmFile'])$(id).onchange=e=>{loadFile(e.target.files[0]);e.target.value=''};
 document.addEventListener('dragenter',e=>{
   if(!modal.open&&e.dataTransfer?.types.includes('Files')){dragDepth++;$('drop').hidden=false;}
 });
 document.addEventListener('dragleave',()=>{if(--dragDepth<=0){dragDepth=0;$('drop').hidden=true}});
 document.addEventListener('dragover',e=>{if(e.dataTransfer?.types.includes('Files'))e.preventDefault()});
 document.addEventListener('drop',e=>{
   dragDepth=0;$('drop').hidden=true;
   if(!e.dataTransfer?.types.includes('Files'))return;
   e.preventDefault();if(modal.open)return;
   if(e.dataTransfer.files.length!==1)toast('一次请拖入一个纯文本或会话文件。');
   else loadFile(e.dataTransfer.files[0]);
 });
 const passField='<label for="pass">会话口令 <span lang="en">Passphrase</span></label><input id="pass" type="password" autocomplete="new-password" maxlength="256" placeholder="至少 10 个字符 / 10+ characters">';
 function saveArchive(){
   if(invalid||!masked){toast('请先解决输入长度或匹配数量问题。 Reduce the input length or number of matches first.');return;}
   pop(['保存加密会话','Save encrypted session'],
     warning('仅保存当前会话的原文、代号、规则和回复。请用独立的长口令，忘记后无法找回。','This saves the current source, mapping, rules and reply. Use a unique passphrase of at least 10 characters. A forgotten passphrase cannot be recovered.')+
     passField+'<label for="again">再次输入口令 <span lang="en">Repeat passphrase</span></label><input id="again" type="password" autocomplete="new-password" maxlength="256"><small>生成 .jm 文件，仅供自己继续使用。请勿连同口令一起分享。 <span lang="en">Keep the .jm file private. Never share it with the passphrase.</span></small>',['加密并下载','Encrypt and save'],async()=>{
     if($('pass').value!==$('again').value)throw Error('两次输入的口令不一致。 Passphrases do not match.');
     const target=$('ok');
     const blob=await JM.seal(s,$('pass').value);
     if(target===$('ok')&&modal.open)download(blob,'借名-会话'+current.id+'.jm');
   },()=>$('pass').focus());
 }
 function openArchive(file){
   pop(['打开加密会话','Open encrypted session'],
     warning('解锁后将添加到当前页面，不会覆盖已有会话。仅打开自己创建的文件。','Unlocking adds a new session and keeps existing sessions. Only open files you created.')+passField,['打开会话','Open session'],async()=>{
     const pass=$('pass').value,target=$('ok');
     if(!pass)throw Error('请输入口令。 Enter your passphrase.');
     const data=await JM.unseal(await file.arrayBuffer(),pass);
     if(modal.open&&target===$('ok')){addSheet(data,!!data.reply);toast('会话已打开。 Session opened.');}
   },()=>$('pass').focus());
 }
 $('sheets').onclick=()=>{
   const list=sheets.map(x=>menuItem(String(x.id),'file',x.data.sample?'示例 · '+demos[x.data.sample].name+' #'+x.id:'会话 '+x.id+' · '+count([...x.data.raw].length)+' 字',x===current)).join('');
   menu('sheets','sessions',menuItem('new','plus','新建会话')+menuItem('save','lock','保存加密会话')+menuItem('load','folder','打开加密会话')+'<hr><small>仅在此页面内保留</small>'+list+'<hr>'+menuItem('close','close','关闭当前会话'),action=>{
     if(action==='new'){addSheet();input.focus();}
     else if(action==='load')$('jmFile').click();
     else if(action==='save')saveArchive();
     else if(action==='close')pop(['关闭当前会话？','Close this session?'],
       warning('本页将移除当前会话的原文、回复和对应清单。已经下载的文件不受影响。需要稍后还原时，请先保存加密会话。','This removes the source, reply and mapping from this page. Downloads stay intact. Save an encrypted session first if you need to restore a reply later.'),['关闭会话','Close session'],()=>{
       sheets.splice(sheets.indexOf(current),1);if(!sheets.length)addSheet();else activate(sheets.at(-1));
     });
     else activate(sheets.find(x=>x.id===Number(action)));
   });
 };
 $('help').onclick=()=>pop('借名使用指南',
   '<h3>先试一次往返</h3><p>首页是虚构示例。点「回复还原」再点「试用回复」，看看 24 MB 变成了多少。这个过程无需连接 AI。</p>'+
   '<h3>给 AI 的内容</h3><p>在示例上直接按 Ctrl + V 或拖入一个 UTF-8 文本文件。划选遗漏的姓名或项目名即可添加相同的词。核对右侧预览，再按 Ctrl + Enter 复制。借名不会替你发送。</p>'+
   '<h3>拿到回复后</h3><p>在同一会话切到「回复还原」，粘贴带代号的回复。只会还原完全一致的代号。清单提示出现次数和数字的增减，不判断语义。不要直接执行还原后的命令。</p>'+
   '<h3>别丢了对应关系</h3><p>每份文本请新建一个会话。优先使用上次复制或下载脱敏文本时的清单。刷新或关闭页面会丢失会话，如需保留，请在「会话」中保存加密文件。</p>'+
   '<h3>隐私边界</h3><p>借名不会联网或主动写入浏览器存储。系统剪贴板历史、浏览器扩展和下载目录仍可能保留内容。规则可能漏掉未标注人名、内部名称、地址或特殊格式。外发前请逐字检查。</p>'+
   '<p>每侧最多 12 万字符，每份原文最多 5,000 处匹配。Windows 可用 Ctrl + Shift + Enter 切换模式。</p>');
 document.addEventListener('keydown',e=>{
   if(modal.open||e.isComposing)return;
   if(e.key==='Escape'){closeMenus();$('pick').hidden=true;}
   if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){
     e.preventDefault();if(e.shiftKey)switchMode(!back);else transfer();
   }
 });
 activate(current);
})();
