'use strict';
const $=s=>document.getElementById(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const names={'01':'รายการประกาศ','02':'สรุปในหนึ่งนาที','03':'เทียบตัวบท','04':'ผลที่คาดต่อแต่ละกลุ่ม','05':'วันสำคัญและสิ่งที่ต้องทำ','06':'OPEN · ขอบเขตดุลพินิจ','07':'OPEN · กลไกกำกับ','09':'กฎหมายลำดับรอง','10':'OPEN · งบประมาณและโครงการ','12':'OPEN · ผลที่ผ่านการทวน'};
const base='https://dvote.thuntee.com/legal-watch/api/',key='thuntee.lw28.pref',fields=['job','biz','area','topic'];
const fmt=v=>new Date(typeof v==='number'?v*1000:v+'T00:00:00+07:00').toLocaleDateString('th-TH',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Bangkok'});
let items=[],prefs={},ready=false,last='',controller;
async function api(path,data){
 const r=await fetch(base+path,{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(14000),...(data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})});
 if(!r.ok)throw Error();return r.json()
}
try{prefs=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
for(const k of fields)$(k).value=prefs[k]||'';
$('follow').checked=!!prefs.follow;
const match=x=>fields.some(k=>prefs[k]&&[x.title,...x.parts.flatMap(p=>Object.values(p.data))].join(' ').toLowerCase().includes(prefs[k].toLowerCase()));
function save(){try{localStorage.setItem(key,JSON.stringify(prefs));return true}catch{return false}}
$('save').onclick=()=>{
 prefs=Object.fromEntries(fields.map(k=>[k,$(k).value.trim()]));prefs.follow=$('follow').checked;
 $('saved').textContent=save()?'บันทึกแล้ว · กรองรายการตรงความสนใจได้ด้านล่าง':'อุปกรณ์นี้ไม่ให้บันทึกตัวเลือก';
 $('filter').value=fields.some(k=>prefs[k])?'mine':'';render()
};
$('clear').onclick=()=>{
 prefs={};fields.forEach(k=>$(k).value='');$('follow').checked=false;$('filter').value='';
 try{localStorage.removeItem(key);$('saved').textContent='ลบตัวเลือกแล้ว'}catch{$('saved').textContent='เบราว์เซอร์ไม่ให้เข้าถึงพื้นที่เก็บข้อมูล'}render()
};
$('skip').onclick=()=>{$('mine').open=false;$('filter').value='';render();$('q').focus()};
function events(x,today){
 const a=[];for(const p of x.parts){
  if(p.k==='09')a.push('กฎหมายลูก · '+p.data['สถานะ']);
  if(p.k!=='05')continue;
  const lines=k=>p.data[k].split('\n');
  lines('สถานะวัน').forEach((s,i)=>{
   if(s!=='ชัดเจน')return;
   for(const k of ['วันมีผล','ครบกำหนด']){
    const d=lines(k)[i];
    if(/^\d{4}-\d{2}-\d{2}$/.test(d)&&d===today)a.push(k+'วันนี้ · '+p.clause+' · '+lines('ผู้ดำเนินการ')[i])
   }
  })
  }
 return a
}
function notify(){
 $('feed').replaceChildren();if(!prefs.follow)return;
 const seen=new Set(prefs.seen||[]),out=[],today=new Date(Date.now()+25200000).toISOString().slice(0,10);
 for(const x of items.filter(match)){
  const tag=[x.id,x.rev,...x.parts.map(p=>p.k+'-'+p.version)].join('/');
  const notes=events(x,today),fresh=notes.filter((v,i)=>!seen.has(tag+'@'+i+'@'+v));
  if(!seen.has(tag)||fresh.length)out.push('<p><a href="#doc/'+x.id+'">'+esc(x.title)+'</a> · '+esc(fresh.join(' · ')||'มีรายการหรือรุ่นใหม่')+'</p>');
  seen.add(tag);notes.forEach((v,i)=>seen.add(tag+'@'+i+'@'+v))
 }
 if(out.length){$('feed').innerHTML='<section><h2>รายการที่ติดตาม</h2>'+out.join('')+'</section>';prefs.seen=[...seen].slice(-300);save()}
}
function report(x){
 const options=[{k:'01',version:x.rev},...x.parts].map(p=>'<option value="'+p.k+'-'+p.version+'">'+names[p.k]+' · รุ่น '+p.version+'</option>').join('');
 return '<details><summary>แจ้งข้อผิดพลาดหรือทักท้วง</summary><form data-id="'+x.id+'"><label>ส่วนที่สงสัย<select name="part">'+options+'</select></label><label>เรื่องที่แจ้ง<select name="reason"><option value="source">เอกสารหรือแหล่งอ้างอิง</option><option value="text">ถ้อยคำหรือข้อสรุป</option><option value="date">กำหนดเวลา</option><option value="privacy">ข้อมูลระบุตัวบุคคล</option><option value="challenge">ทักท้วงหลักฐาน</option><option value="evidence">เสนอหลักฐานเพิ่มเติม</option></select></label><label>ลิงก์หลักฐานราชการ .go.th (ถ้ามี)<input type="url" name="evidence" maxlength="240" placeholder="https://…"></label><p class="note">งดข้อมูลส่วนตัวและลิงก์ที่มีรหัสเข้าถึง ส่งเฉพาะลิงก์สาธารณะไม่มีพารามิเตอร์ ทีมตรวจทานเท่านั้นที่เห็นเรื่องแจ้ง</p><button class="primary">ส่งให้ตรวจ</button><p role="status"></p></form></details>'
}
function card(x,full){
 const source='<a href="'+esc(x.url)+'#page=1" target="_blank" rel="noopener noreferrer">เปิดต้นฉบับ PDF หน้า 1</a>';
 const head='<article><span class="tag">ตรวจข้อมูลประกาศแล้ว · รุ่น '+x.rev+'</span><h2>'+(full?esc(x.title):'<a href="#doc/'+x.id+'">'+esc(x.title)+'</a>')+'</h2><p>ประกาศ '+fmt(x.day)+' · เล่ม '+x.book+' ตอน'+esc(x.issue.replace(/^(\d+) ง พิเศษ$/,'พิเศษ $1 ง'))+' หน้า '+x.page+'</p><p>'+source+' · ตรวจล่าสุด '+fmt(x.checked)+'</p>';
 if(!full)return head+'<a href="#doc/'+x.id+'">ดูรายละเอียดและแจ้งแก้ไข →</a></article>';
 const parts=x.parts.map(p=>{
  let rows=Object.entries(p.data).map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+(k==='ลิงก์หลักฐาน'&&/^https:\/\//.test(v)?'<a target="_blank" rel="noreferrer" href="'+esc(v)+'">เปิดหลักฐาน</a>':esc(v))+'</dd>').join('');
  return '<hr><h3>'+names[p.k]+'</h3><p class="note">คนทวนแล้ว · รุ่นส่วน '+p.version+' · '+fmt(p.verified)+'</p><dl>'+rows+'</dl><a href="'+esc(x.url)+'#page='+p.page+'" target="_blank" rel="noreferrer">'+esc(p.clause)+' · หน้าพิมพ์ '+esc(p.printed)+' · PDF หน้า '+p.page+'</a>'
 }).join('');
 return head+(!x.parts.some(p=>p.k==='05')?'<p class="warn">ยังไม่ยืนยันวันมีผลและสิ่งที่ต้องดำเนินการ โปรดดูตัวบทต้นฉบับ</p>':'')+parts+(!parts?'<p>ยังไม่มีบทวิเคราะห์ที่ผ่านการทวนเพื่อเผยแพร่</p>':'')+'<p class="note">D-vote · ยังไม่มีผลสำรวจที่เผยแพร่ได้</p><details><summary>รุ่นและขอบเขตการตรวจ</summary>เลขเอกสาร '+x.id+' · รุ่นปัจจุบัน '+x.rev+' · เทียบชื่อ เล่ม ตอน หน้า และวันประกาศกับต้นทาง รุ่นที่พักหรือยังไม่เปิดจะไม่แสดงเนื้อหา</details>'+report(x)+'</article>'
}
function render(){
 const hash=location.hash.slice(1),id=hash.startsWith('doc/')?hash.slice(4):'',q=$('q').value.trim().toLowerCase(),f=$('filter').value;
 if(hash==='mine')$('mine').open=true;
 $('tools').hidden=!!id;
 if(!ready)return;
 const view=items.filter(x=>id?x.id===id:[x.title,x.book,x.id,...x.parts.flatMap(p=>Object.values(p.data))].join(' ').toLowerCase().includes(q)&&(!f||(f==='mine'?match(x):x.parts.some(p=>f==='open'?['06','07','10','12'].includes(p.k):p.k===f))));
 $('status').textContent=view.length?(id?'รายละเอียดประกาศ':'เปิดอ่านได้ '+view.length+' เรื่อง'):id?'รายการนี้ไม่เปิดอ่านหรืออยู่ระหว่างทวนใหม่':'ยังไม่มีรายการตรงเงื่อนไขที่ผ่านการตรวจ ดูฉบับเต็มได้ที่ราชกิจจานุเบกษา';
 $('list').innerHTML=(id?'<a href="#">← ทั้งหมด</a>':'')+view.map(x=>card(x,!!id)).join('');
 notify()
}
$('list').addEventListener('submit',async e=>{
 e.preventDefault();const f=e.target,x=items.find(x=>x.id===f.dataset.id),button=f.querySelector('button'),msg=f.querySelector('[role=status]');button.disabled=true;
 try{
  const data=new FormData(f),[k,v]=data.get('part').split('-');
  const r=await api('report',{id:x.id,rev:x.rev,k,version:+v,reason:data.get('reason'),evidence:data.get('evidence').trim()});
  $('ticket').value=r.ticket;msg.textContent='รับเรื่องแล้ว กรุณาเก็บเลขนี้ไว้ตรวจสถานะหรือถอนเรื่อง '+r.ticket
 }catch{msg.textContent='ยังส่งไม่ได้ ลองตรวจรุ่นและลิงก์หลักฐานแล้วส่งอีกครั้ง';button.disabled=false}
});
for(const k of ['lookup','withdraw'])$(k).onclick=async()=>{
 try{const r=await api('receipt',{ticket:$('ticket').value.trim(),withdraw:k==='withdraw'});$('state').textContent=({queued:'รอทีมตรวจ',checked:'ทวนแล้ว',corrected:'แก้ไขแล้ว',duplicate:'รวมกับเรื่องที่แจ้งไว้',held:'พักเพื่อตรวจ',withdrawn:'ถอนแล้ว'})[r.state]||'ไม่พบเลขรับ'}catch{$('state').textContent='ตรวจเลขรับและลองใหม่'}
};
async function refresh(){
 try{
  const r=await api('list');if(!Array.isArray(r.items))throw Error();
  const next=JSON.stringify(r.items);if(ready&&next===last)return;
  items=r.items;last=next;ready=true;render()
 }catch{
  items=[];ready=false;$('list').innerHTML='<button id="retry">ลองใหม่</button>';$('retry').onclick=refresh;$('feed').replaceChildren();$('status').textContent='ตรวจรุ่นล่าสุดไม่ได้ กรุณาลองใหม่หรืออ่านต้นฉบับจากราชกิจจาฯ'
 }
}
$('q').oninput=$('filter').onchange=render;window.onhashchange=()=>{render();if(location.hash.startsWith('#doc/'))$('list').scrollIntoView()};
window.addEventListener('pagehide',()=>{ready=false;items=[];$('feed').replaceChildren();$('list').replaceChildren()});
window.addEventListener('pageshow',refresh);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
setInterval(()=>{if(!document.hidden)refresh()},90000);
