const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const read=name=>fs.readFileSync(path.join(__dirname,'src',name),'utf8').replace(/\r\n?/g,'\n').trim();
const js=['detect','audit','core','icons','app'].map(f=>read(f+'.js')).join('\n;\n');
if(/<\/script/i.test(js)) throw Error('Unsafe inline script boundary');
const pieces={CSS:read('style.css'),ART:read('flight.svg'),MARK:read('mark.svg'),FAV:encodeURIComponent(read('mark.svg')),JS:js,HASH:createHash('sha256').update(js).digest('base64')};
const html=read('page.html').replace(/__(\w+?)__/g,(_,k)=>pieces[k])+'\n';
fs.mkdirSync(path.join(__dirname,'docs'),{recursive:true});
for(const file of ['Jieming.html','docs/index.html']){
  fs.writeFileSync(path.join(__dirname,file),html);
  console.log(file,Buffer.byteLength(html),'bytes');
}
