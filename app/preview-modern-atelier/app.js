const items=[
 {id:'jacket-01',name:'Overshirt',type:'oberteil',tone:'jacket',meta:'Salbeigrün · strukturiert'},
 {id:'tee-01',name:'T-Shirt',type:'oberteil',tone:'top',meta:'Sand · Baumwolle'},
 {id:'chino-01',name:'Chino',type:'hose',tone:'pants',meta:'Navy · gerade'},
 {id:'shoe-01',name:'Sneaker',type:'schuh',tone:'shoe',meta:'Terrakotta · clean'},
 {id:'shirt-02',name:'Leinenhemd',type:'oberteil',tone:'top',meta:'Ecru · leicht'},
 {id:'jeans-02',name:'Jeans',type:'hose',tone:'pants',meta:'Indigo · relaxed'},
 {id:'shoe-02',name:'Derby',type:'schuh',tone:'shoe',meta:'Cognac · Leder'},
 {id:'jacket-02',name:'Blouson',type:'oberteil',tone:'jacket',meta:'Navy · kompakt'},
 {id:'tee-03',name:'Merino-Polo',type:'oberteil',tone:'top',meta:'Stein · weich'},
 {id:'chino-03',name:'Wollhose',type:'hose',tone:'pants',meta:'Grau · fallend'},
 {id:'shoe-03',name:'Loafer',type:'schuh',tone:'shoe',meta:'Braun · weich'}
];
const looks=[
 {name:'Soft Structure',reason:'Klar, entspannt, gut proportioniert.',ids:['jacket-01','tee-01','chino-01','shoe-01']},
 {name:'Quiet Weekend',reason:'Leicht, offen und trotzdem angezogen.',ids:['shirt-02','jeans-02','shoe-02']},
 {name:'City Ease',reason:'Eine ruhige Basis mit etwas Charakter.',ids:['jacket-02','tee-03','chino-03','shoe-03']}
];
let activeLook=0, activeFilter='all';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
function item(id){return items.find(x=>x.id===id)}
function garment(x,slot=''){return `<div class="garment garment-${x.tone}" data-id="${x.id}" tabindex="0"><button class="swap" data-slot="${slot}" aria-label="${x.name} austauschen">↻</button><strong>${x.name}<small>${x.meta}</small></strong></div>`}
function renderLook(){const look=looks[activeLook];$('#look-name').textContent=look.name;$('#look-reason').textContent=look.reason;$('#look-pieces').textContent=look.ids.map(id=>item(id).name).join(' · ');$('#collage').innerHTML=look.ids.map((id,i)=>garment(item(id),i)).join('');$('#look-count').textContent=`${looks.length} Vorschläge`;$$('.alt').forEach((el,i)=>el.classList.toggle('selected',i===activeLook));}
function renderAlternatives(){$('#alternative-list').innerHTML=looks.map((x,i)=>`<div class="alt" data-look="${i}"><strong>${String(i+1).padStart(2,'0')} · ${x.name}</strong><span>${x.reason}</span></div>`).join('')}
function renderCloset(){const q=$('#search').value.toLowerCase();const found=items.filter(x=>(activeFilter==='all'||x.type===activeFilter)&&(x.name+' '+x.meta).toLowerCase().includes(q));$('#closet-grid').innerHTML=found.map(x=>`<article class="closet-item">${garment(x)}<div class="closet-copy"><strong>${x.name}</strong><span>${x.meta}</span></div></article>`).join('')||'<p>Keine Teile gefunden.</p>'}
function showView(name){$$('.view').forEach(v=>v.classList.toggle('active',v.id===name));$$('.nav-link').forEach(a=>a.classList.toggle('active',a.dataset.view===name));history.replaceState(null,'','#'+name)}
renderAlternatives();renderLook();renderCloset();
$('#shuffle').addEventListener('click',()=>{activeLook=(activeLook+1)%looks.length;renderLook()});$('#alternative-list').addEventListener('click',e=>{const el=e.target.closest('[data-look]');if(el){activeLook=Number(el.dataset.look);renderLook();showView('heute')}});
$('#collage').addEventListener('click',e=>{const b=e.target.closest('.swap');if(!b)return;const look=looks[activeLook];const slot=Number(b.dataset.slot);const current=look.ids[slot];const alternatives=items.filter(x=>x.type===item(current).type&&!look.ids.includes(x.id));if(alternatives.length){look.ids[slot]=alternatives[0].id;renderLook();$('#toast').textContent=`${item(current).name} gegen ${alternatives[0].name} getauscht.`}else $('#toast').textContent='Für diesen Platz gibt es in der Demo keine weitere Variante.'});
$('#wear').addEventListener('click',()=>{$('#toast').textContent=`${looks[activeLook].name} ist für heute bestätigt.`;$('#wear').textContent='Heute bestätigt ✓'});$('#search').addEventListener('input',renderCloset);$$('.filter').forEach(b=>b.addEventListener('click',()=>{activeFilter=b.dataset.filter;$$('.filter').forEach(x=>x.classList.toggle('active',x===b));renderCloset()}));$$('.nav-link').forEach(a=>a.addEventListener('click',()=>showView(a.dataset.view)));$('#refine').addEventListener('click',()=>{$('#toast').textContent='Stilprofil ist in dieser Vorschau bewusst statisch.';showView('heute')});
window.addEventListener('hashchange',()=>showView(location.hash.slice(1)||'heute'));if(location.hash)showView(location.hash.slice(1));
