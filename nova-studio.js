/* NOVA Studio — v27.13: command palette + live system hub. Additive layer. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const escHtml = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const appNames = () => Object.keys(Apps).filter(id => Apps[id] && Apps[id].name && (!Apps[id].store || (State.installed || []).includes(id)));
  const launch = id => { if (Apps[id]) { WM.open(id); closeCommand(); closeHub(); } };
  let hubTimer = 0, selected = 0, results = [];

  const hub = document.createElement('div');
  hub.className = 'nova-overlay'; hub.id = 'novaHub'; hub.setAttribute('aria-hidden','true');
  hub.innerHTML = `<section class="nova-hub" role="dialog" aria-modal="false" aria-label="NOVA Hub">
    <header class="nh-head"><div class="nh-logo">N</div><div><div class="nh-title">NOVA Control Hub</div><div class="nh-sub">Your desktop. Your command.</div></div><button class="nh-close" type="button" aria-label="Close">×</button></header>
    <div class="nh-hero"><div class="nh-time" id="nhTime">--:--:--</div><div class="nh-date" id="nhDate">Loading date…</div><div class="nh-greeting">Good to see you, Youssef.</div></div>
    <div class="nh-section">Quick launch <small>Open an app instantly</small></div><div class="nh-grid" id="nhLaunch"></div>
    <div class="nh-section">Live session <small>Browser-reported values</small></div><div class="nh-stats"><div class="nh-stat"><b id="nhWindows">0</b><span>Open windows</span></div><div class="nh-stat"><b id="nhUptime">0m</b><span>Session time</span></div><div class="nh-stat"><b id="nhMemory">—</b><span>JS heap</span></div></div>
    <div class="nh-status" id="nhNetwork"><i class="nh-dot"></i><span>Checking connection…</span></div>
    <footer class="nh-foot"><span>NOVA DESKTOP · STUDIO EDITION</span><button id="nhInstall" type="button" hidden>Install NOVA</button><span>BUILD 27.13</span></footer>
  </section>`;
  document.body.appendChild(hub);

  const command = document.createElement('div');
  command.className = 'nova-command'; command.id = 'novaCommand'; command.setAttribute('aria-hidden','true');
  command.innerHTML = `<section class="nc-box" role="dialog" aria-modal="true" aria-label="NOVA command palette"><div class="nc-inputrow"><span class="nc-search">⌕</span><input class="nc-input" id="ncInput" type="text" placeholder="Search apps, files, or type a calculation…" autocomplete="off" spellcheck="false"><span class="nc-esc">ESC</span></div><div class="nc-results" id="ncResults"></div><div class="nc-hint"><span><kbd>↑</kbd> <kbd>↓</kbd> Navigate</span><span><kbd>Enter</kbd> Open</span><span><kbd>Esc</kbd> Close</span></div></section>`;
  document.body.appendChild(command);

  const hubButton = document.createElement('button');
  hubButton.id = 'btnNovaHub'; hubButton.className = 'tb-btn'; hubButton.type = 'button'; hubButton.title = 'NOVA Control Hub'; hubButton.setAttribute('aria-label','NOVA Control Hub');
  hubButton.innerHTML = '<span class="nh-mark">NOVA</span>';
  const searchBtn = $('#btnSearch');
  if (searchBtn && searchBtn.parentNode) searchBtn.insertAdjacentElement('afterend', hubButton);

  function openHub(){ closeCommand(); hub.classList.add('open'); hub.setAttribute('aria-hidden','false'); hubButton.classList.add('on'); updateHub(); clearInterval(hubTimer); hubTimer=setInterval(updateHub,1000); }
  function closeHub(){ hub.classList.remove('open'); hub.setAttribute('aria-hidden','true'); hubButton.classList.remove('on'); clearInterval(hubTimer); }
  function updateHub(){
    const now = new Date();
    $('#nhTime').textContent = new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true}).format(now);
    $('#nhDate').textContent = new Intl.DateTimeFormat('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'}).format(now);
    $('#nhWindows').textContent = WM.wins.filter(w=>!w.min).length;
    const elapsed = Math.max(0,Math.floor((Date.now()-startedAt)/1000));
    $('#nhUptime').textContent = elapsed>=3600 ? Math.floor(elapsed/3600)+'h '+Math.floor(elapsed%3600/60)+'m' : Math.floor(elapsed/60)+'m';
    const mem = performance && performance.memory;
    $('#nhMemory').textContent = mem && mem.usedJSHeapSize ? (mem.usedJSHeapSize/1048576).toFixed(0)+' MB' : 'N/A';
    const net = $('#nhNetwork');
    net.classList.toggle('offline',!navigator.onLine);
    net.querySelector('span').textContent = navigator.onLine ? 'Network available · Browser is online' : 'Offline · Some features may be unavailable';
  }
  function renderLaunch(){
    const ids = ['explorer','browser','settings','taskmgr','notepad','calc','terminal','weather'];
    $('#nhLaunch').innerHTML = ids.filter(id=>Apps[id]).map(id=>`<button class="nh-launch" type="button" data-launch="${id}">${icon(Apps[id].icon)}<span>${escHtml(Apps[id].name)}</span></button>`).join('');
    $('#nhLaunch').querySelectorAll('[data-launch]').forEach(b=>b.addEventListener('click',()=>launch(b.dataset.launch)));
  }
  function closeCommand(){ command.classList.remove('open'); command.setAttribute('aria-hidden','true'); }
  function openCommand(){ closeHub(); command.classList.add('open'); command.setAttribute('aria-hidden','false'); $('#ncInput').value=''; selected=0; renderResults(''); setTimeout(()=>$('#ncInput').focus(),30); }
  function buildResults(query){
    const q=query.trim().toLowerCase(); const out=[];
    if(!q) return appNames().slice(0,9).map(id=>({type:'app',id,label:Apps[id].name,desc:'Application',icon:Apps[id].icon}));
    appNames().forEach(id=>{const a=Apps[id]; if(a.name.toLowerCase().includes(q)||(a.kw||'').toLowerCase().includes(q))out.push({type:'app',id,label:a.name,desc:'Application',icon:a.icon});});
    try { FS.walk((node,path)=>{if(node.name.toLowerCase().includes(q))out.push({type:'file',path,label:node.name,desc:path,icon:node.type==='folder'?'folder':(node.kind==='img'?'img':'txt')});}); } catch(e){}
    if(/^[\d\s+\-*/().%^]+$/.test(q)&&/\d/.test(q)&&q.length<50){try{const value=Function('"use strict";return ('+q.replace(/\^/g,'**')+')')();if(typeof value==='number'&&Number.isFinite(value))out.unshift({type:'calc',value,label:q+' = '+value,desc:'Calculation',icon:'calc'});}catch(e){}}
    return out.slice(0,14);
  }
  function renderResults(q){
    results=buildResults(q); selected=Math.min(selected,Math.max(0,results.length-1));
    const host=$('#ncResults');
    host.innerHTML=results.length?'<div class="nc-label">'+(q?'Results':'Suggested apps')+'</div>'+results.map((r,i)=>`<button class="nc-result ${i===selected?'active':''}" type="button" data-index="${i}">${icon(r.icon)}<span class="nc-name">${escHtml(r.label)}</span><span class="nc-desc">${escHtml(r.desc)}</span></button>`).join(''):'<div class="nc-empty">No matching apps or files found.</div>';
    host.querySelectorAll('[data-index]').forEach(b=>b.addEventListener('click',()=>runResult(+b.dataset.index)));
  }
  function runResult(i){const r=results[i];if(!r)return;if(r.type==='app')launch(r.id);else if(r.type==='file'){try{openPath(r.path);}catch(e){if(typeof notify==='function')notify('NOVA Search','Could not open that item.','explorer');}closeCommand();}else if(r.type==='calc'){if(typeof copyText==='function')copyText(String(r.value));if(typeof notify==='function')notify('Calculation','Result copied: '+r.value,'calc');closeCommand();}}

  const startedAt=Date.now();
  renderLaunch();
  hubButton.addEventListener('click',()=>hub.classList.contains('open')?closeHub():openHub());
  hub.addEventListener('click',e=>{if(e.target===hub)closeHub();});
  hub.querySelector('.nh-close').addEventListener('click',closeHub);
  command.addEventListener('click',e=>{if(e.target===command)closeCommand();});
  $('#ncInput').addEventListener('input',e=>{selected=0;renderResults(e.target.value);});
  $('#ncInput').addEventListener('keydown',e=>{
    if(e.key==='ArrowDown'){e.preventDefault();selected=Math.min(results.length-1,selected+1);renderResults(e.target.value);}
    else if(e.key==='ArrowUp'){e.preventDefault();selected=Math.max(0,selected-1);renderResults(e.target.value);}
    else if(e.key==='Enter'){e.preventDefault();runResult(selected);}
    else if(e.key==='Escape'){e.preventDefault();closeCommand();}
  });
  document.addEventListener('keydown',e=>{
    const key=e.key.toLowerCase();
    if((e.ctrlKey||e.metaKey)&&key==='k'){e.preventDefault();openCommand();return;}
    if((e.ctrlKey||e.metaKey)&&e.shiftKey&&key==='n'){e.preventDefault();openHub();return;}
    if(e.key==='Escape'){if(command.classList.contains('open'))closeCommand();else if(hub.classList.contains('open'))closeHub();}
  });
  window.addEventListener('online',updateHub); window.addEventListener('offline',updateHub);
  let installPrompt = null;
  const installButton = $('#nhInstall');
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt=e; installButton.hidden=false; });
  installButton.addEventListener('click', async () => {
    if(!installPrompt) return;
    installPrompt.prompt();
    try { await installPrompt.userChoice; } catch(e) {}
    installPrompt=null; installButton.hidden=true;
  });
  window.addEventListener('appinstalled',()=>{ installButton.hidden=true; if(typeof notify==='function')notify('NOVA','NOVA Desktop was installed.','settings'); });
  if('serviceWorker' in navigator && (location.protocol==='https:' || location.hostname==='localhost' || location.hostname==='127.0.0.1')) {
    window.addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js').catch(err=>console.warn('NOVA offline support unavailable:',err)));
  }
  window.NOVA_STUDIO={version:'27.13',openHub,closeHub,openCommand,closeCommand};
})();
