// Storage key
const STORAGE_KEY = 'songbook_songs_v1';

// Elements
const songName = document.getElementById('songName');
const songLyrics = document.getElementById('songLyrics');
const saveBtn = document.getElementById('saveBtn');
const clearBtn = document.getElementById('clearBtn');
const songList = document.getElementById('songList');
const totalEl = document.getElementById('total');
const filter = document.getElementById('filter');
const viewerTitle = document.getElementById('viewTitle');
const viewMeta = document.getElementById('viewMeta');
const lyricsEl = document.getElementById('lyrics');
const fontSize = document.getElementById('fontSize');
const fullscreenBtn = document.getElementById('fullscreen');
const overlay = document.getElementById('overlay');
const overlayLyrics = document.getElementById('overlayLyrics');
const overlayTitle = document.getElementById('overlayTitle');
const overlayClose = document.getElementById('overlayClose');
const overlayInc = document.getElementById('overlayInc');
const overlayDec = document.getElementById('overlayDec');
const overlayAuto = document.getElementById('overlayAuto');
const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const importFile = document.getElementById('importFile');
const deleteAll = document.getElementById('deleteAll');
const searchMain = document.getElementById('searchMain');

let songs = [];
let selectedId = null;
let overlayFont = 40;
let autoScrolling = false;
let autoInterval = null;

// Storage helpers
function saveToStorage(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(songs)); }
function loadFromStorage(){ try{ songs = JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; } catch(e){ songs = []; } }

// Song functions
function addSong(title, body){
  if(!title || !body) return alert('Please provide both song name and lyrics.');
  const id = Date.now().toString();
  songs.unshift({id,title,body,created:new Date().toISOString()});
  saveToStorage();
  renderList();
  songName.value=''; songLyrics.value='';
}
function renderList(){
  const q = filter.value.toLowerCase();
  songList.innerHTML='';
  const filtered = songs.filter(s => s.title.toLowerCase().includes(q) || s.body.toLowerCase().includes(q));
  totalEl.textContent = filtered.length;
  filtered.forEach(s => {
    const div = document.createElement('div');
    div.className='song-item' + (s.id===selectedId? ' active':'');
    div.innerHTML = `<div style="flex:1"><strong>${escapeHtml(s.title)}</strong><div class="meta">${new Date(s.created).toLocaleString()}</div></div><div><button data-id="${s.id}" class="btn ghost">View</button></div>`;
    div.addEventListener('click', ()=> selectSong(s.id));
    songList.appendChild(div);
  });
}
function selectSong(id){
  selectedId = id;
  const s = songs.find(x=>x.id===id);
  if(!s) return;
  viewerTitle.textContent = s.title;
  viewMeta.textContent = 'Saved on: ' + new Date(s.created).toLocaleString();
  renderLyrics(s.body, lyricsEl, parseInt(fontSize.value,10));
  renderList();
}
function renderLyrics(text, container, size){
  container.innerHTML='';
  const paras = text.split(/\n{2,}/g).map(p => p.trim()).filter(Boolean);
  paras.forEach(p=>{
    const pEl=document.createElement('p');
    pEl.style.fontSize=(size||18)+'px';
    pEl.innerHTML = escapeHtml(p).replace(/\n/g,'<br>');
    container.appendChild(pEl);
  });
}
function escapeHtml(str){
  return str.replace(/[&<>\"']/g, t=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[t]||t));
}
function escapeRegExp(string){ return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

// Event bindings
saveBtn.addEventListener('click', ()=> addSong(songName.value.trim(), songLyrics.value.trim()));
clearBtn.addEventListener('click', ()=>{ songName.value=''; songLyrics.value=''; });
filter.addEventListener('input', renderList);
fontSize.addEventListener('input', ()=>{ if(selectedId){ const s=songs.find(x=>x.id===selectedId); renderLyrics(s.body,lyricsEl,parseInt(fontSize.value,10)); }});
fullscreenBtn.addEventListener('click', ()=>{ if(!selectedId) return alert('Select a song first.'); const s=songs.find(x=>x.id===selectedId); overlayTitle.textContent=s.title; overlay.style.display='flex'; renderLyrics(s.body,overlayLyrics,overlayFont); document.body.style.overflow='hidden'; });
overlayClose.addEventListener('click', closeOverlay);
overlayInc.addEventListener('click', ()=>{ overlayFont+=6; overlayLyrics.querySelectorAll('p').forEach(p=>p.style.fontSize=overlayFont+'px'); });
overlayDec.addEventListener('click', ()=>{ overlayFont=Math.max(12,overlayFont-6); overlayLyrics.querySelectorAll('p').forEach(p=>p.style.fontSize=overlayFont+'px'); });
overlayAuto.addEventListener('click', ()=>{ if(autoScrolling){ stopAutoScroll(); overlayAuto.textContent='Auto Scroll'; } else { startAutoScroll(); overlayAuto.textContent='Stop'; }});
function closeOverlay(){ overlay.style.display='none'; document.body.style.overflow='auto'; stopAutoScroll(); }
function startAutoScroll(){ autoScrolling=true; const el=overlay.querySelector('.content'); autoInterval=setInterval(()=>{el.scrollBy({top:1,behavior:'smooth'});},60); }
function stopAutoScroll(){ autoScrolling=false; clearInterval(autoInterval); autoInterval=null; }

// Export/Import
exportBtn.addEventListener('click', ()=>{ const data=JSON.stringify(songs,null,2); const blob=new Blob([data],{type:'application/json'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='songbook_export.json'; a.click(); URL.revokeObjectURL(url); });
importBtn.addEventListener('click', ()=> importFile.click());
importFile.addEventListener('change', ()=>{ const f=importFile.files[0]; if(!f) return; const reader=new FileReader(); reader.onload=(e)=>{ try{ const imported=JSON.parse(e.target.result); if(Array.isArray(imported)){ imported.forEach(it=>{ if(!songs.some(s=>s.title===it.title && s.body===it.body)) songs.push({...it,id:Date.now()+Math.random(),created:new Date().toISOString()}); }); saveToStorage(); loadFromStorage(); renderList(); alert('Imported '+imported.length+' songs.'); } else alert('Invalid file format.'); }catch{ alert('Import failed.'); }}; reader.readAsText(f); importFile.value=''; });
deleteAll.addEventListener('click', ()=>{ if(confirm('Delete ALL songs?')){ songs=[]; saveToStorage(); renderList(); lyricsEl.innerHTML=''; viewerTitle.textContent='Select a song from the left'; viewMeta.textContent=''; }});

// Search inside lyrics
searchMain.addEventListener('input', ()=>{ if(!selectedId) return; const s=songs.find(x=>x.id===selectedId); if(!s) return; const q=searchMain.value.toLowerCase(); if(!q) return renderLyrics(s.body,lyricsEl,parseInt(fontSize.value,10)); const html=escapeHtml(s.body).replace(new RegExp('('+escapeRegExp(q)+')','ig'),'<mark>$1</mark>').replace(/\n{2,}/g,'</p><p>'); lyricsEl.innerHTML='<p style="font-size:'+fontSize.value+'px">'+html.replace(/\n/g,'<br>')+'</p>'; });

// Init
loadFromStorage(); renderList();
if(songs.length) selectSong(songs[0].id);
