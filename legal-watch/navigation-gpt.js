'use strict';
(()=>{
const $=id=>document.getElementById(id);
const nav=$('dv-popover'),menu=$('burger'),shade=$('dv-shade');
function setMenu(flag){
  nav.hidden=shade.hidden=!flag;
  menu.setAttribute('aria-expanded',String(flag));
  menu.setAttribute('aria-label',flag?'ปิดเมนู':'เปิดเมนู');
  menu.innerHTML=flag?'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="m5 5 14 14M5 19 19 5"/></svg>':'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5h18M3 12h13M3 19h18"/></svg>';
}
menu.onclick=()=>{setMenu(nav.hidden);if(!nav.hidden)nav.querySelector('a').focus({preventScroll:true})};
document.addEventListener('click',e=>{if(!nav.hidden&&!e.composedPath().includes(menu)&&!e.composedPath().includes(nav))setMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!nav.hidden){setMenu(false);menu.focus()}});
document.addEventListener('focusin',e=>{if(!nav.hidden&&!nav.contains(e.target)&&!menu.contains(e.target))setMenu(false)});
nav.onclick=e=>{if(e.target.closest('a'))setMenu(false)};
shade.onclick=()=>{setMenu(false);menu.focus()};
window.addEventListener('pagehide',()=>setMenu(false));
  const btn=document.getElementById('shareHome'),msg=document.getElementById('shareMessage');

  let timer;
  function toast(t){clearTimeout(timer);msg.textContent=t;timer=setTimeout(()=>msg.textContent='',3600)}
  btn.onclick=async()=>{
    // Never include search, preferences or form values.
    const url='https://thuntee.com/legal-watch/'+(/^#doc\/[1-9]\d{1,11}$/.test(location.hash)?location.hash:'');
    if(navigator.share){
      try{await navigator.share({title:document.title,url});return}
      catch(e){if(e.name==='AbortError')return}
    }
    try{await navigator.clipboard.writeText(url);toast('คัดลอกลิงก์แล้ว')}
    catch{window.prompt('คัดลอกลิงก์',url)}
  };

})();
