// Offline-Erweiterung für die bestehende, lokal generierte Profilansicht.
'use strict';
const wardrobe = (() => {
 const words={frei:'Freizeit',buero:'Büro',fest:'Feier'};
 const value=(r,name)=>r.felder[name]?.Wert??'';
 const sure=(r,k)=>['Bestätigt','Korrigiert'].includes(r.felder[k]?.Bestätigung);
 function slot(r){
   const type=value(r,'Kategorie').toLowerCase();
   if(/schuh|stiefel|sneaker|zehentrenner|sandale|slipper|loafer|boot/.test(type))return 'Schuhe';
   if(/jaket|jacke|blouson|mantel|shirt|hemd|pulli|pullover|hoodie|sakko|blazer|top|sweater/.test(type))return 'Oberteil';
   if(/hose|jeans|chino|shorts|rock$/.test(type))return 'Unterteil';
   if(/mütze|schal|hut|gürtel|krawatte/.test(type))return 'Accessoire';
   return '';
 }
 function grade(r,event){
   const category=value(r,'Kategorie').toLowerCase();
   const fit=sure(r,'Passform')?value(r,'Passform').toLowerCase():'';
   const why=[],unknown=[];
   if(!slot(r)||['zu eng','zu weit','passt nicht','untragbar'].includes(fit))return null;
   let points=0;
   if(sure(r,'Kategorie'))points+=2;else unknown.push('Kategorie');
   if(sure(r,'Farbe'))points++;else unknown.push('Farbe');
   if(!fit)unknown.push('Passform');
   else if(['passend','passt','gut','bequem'].includes(fit)){points+=4;why.push('Passform von dir bestätigt')}
   const matches={frei:/sneaker|kapuz|jeans|blouson|stepp|zehentrenner|shirt|schal|mütze|shorts/,
                  buero:/schnürschuh|loafer|hemd|sakko|blazer|chino|schal|mantel|blouson/,
                  fest:/blazer|sakko|schnürschuh|hemd|chino|krawatte|mantel/};
   if(matches[event].test(category)){points+=4;why.push('Kategorie als Vorschlag für '+words[event])}
   if(event!=='frei'&&/zehentrenner|sneaker|kapuz|shorts|mütze/.test(category))return null;
   if(/zipfelmütze|weihnachtsmütze/.test(category))return null;
   if(!value(r,'Farbe'))points-=2;
   return {item:r,score:points-unknown.length,why,unknown}
 }
 function rank(rows,event,pins={}){
   const parts=['Oberteil','Unterteil','Schuhe','Accessoire'];
   const pools=parts.map(role=>rows.filter(r=>slot(r)===role&&grade(r,event)).filter(r=>!pins[role]||pins[role]===r.id));
   if(!pools[0].length||!pools[2].length)return [];
   let choices=[[]];
   for(const pool of pools)if(pool.length)choices=choices.flatMap(group=>pool.map(item=>group.concat(item)));
   const neutral=/schwarz|weiß|weiss|grau|anthrazit|beige|dunkelblau|navy|creme/;
   return choices.map(pieces=>{
     const grades=pieces.map(r=>grade(r,event));
     let score=grades.reduce((sum,g)=>sum+g.score,0);
     const colors=pieces.map(r=>value(r,'Farbe').toLowerCase()).filter(Boolean);
     const quiet=colors.filter(c=>neutral.test(c)).length;
     score+=quiet*2;
     const palette=colors.map(c=>c.split(/\s*[/,·]\s*/)[0]);
     const repeated=palette.length-new Set(palette).size;
     score+=repeated*3;
     const why=[quiet+' neutrale Farbangaben lassen Platz für Akzente.'];
     if(repeated)why.push('Eine Farbe greift den Ton eines anderen Teils auf.');
     if(grades.some(g=>g.why.length))why.push(grades.some(g=>g.why.includes('Passform von dir bestätigt'))?'Bestätigte Passform wurde bevorzugt.':'Kategorien für '+words[event]+' wurden bevorzugt.');
     const count=grades.filter(g=>g.unknown.includes('Passform')).length;
     if(count)why.push('Passform noch offen bei '+count+' von '+pieces.length+' Teilen.');
     return {pieces,score,why}
   }).sort((a,b)=>b.score-a.score)
 }
 return {rank,slot,value,grade,words};
})();
if(typeof module!=='undefined')module.exports=wardrobe;
if(typeof window!=='undefined'){
 const by=id=>document.getElementById(id);
 const node=(t,txt,cls)=>{const a=document.createElement(t);if(txt!=null)a.textContent=txt;if(cls)a.className=cls;return a};
 const {rank,slot,value,grade,words}=wardrobe;
 const storeKey=key+'.looks.1';
 let log=[],pins={},current=null,stored=true;
 function valid(rows){
   if(!Array.isArray(rows)||rows.length>5000)throw Error('Ungültiger Verlauf');
   return rows.map(e=>{
     if(!['saved','worn'].includes(e.type)||!Object.hasOwn(words,e.context)||!Array.isArray(e.ids)||!e.ids.length||e.ids.length>4||
       new Set(e.ids).size!==e.ids.length||!e.ids.every(id=>records.some(r=>r.id===id))||!Number.isFinite(Date.parse(e.time)))throw Error('Ungültiger Eintrag');
     return {type:e.type,context:e.context,ids:[...e.ids],time:e.time}
   })
 }
 try{log=valid(JSON.parse(localStorage.getItem(storeKey)||'[]'))}catch{by('message').textContent='Lokale Daten prüfen. Sicherung laden.';stored=false}
 function save(type,items){
   if(!items.length||!stored)return;
   const evt={type,ids:items.map(r=>r.id),time:new Date().toISOString(),context:by('occasion').value};
   if(type==='worn'&&log.some(e=>e.type==='worn'&&new Date(e.time).toDateString()===new Date().toDateString()&&e.ids.some(id=>evt.ids.includes(id)))){
     by('message').textContent='Schon für heute erfasst. Wähle nur die zusätzlichen Teile aus.';return
   }
   if(type==='saved'&&log.some(e=>e.type==='saved'&&e.context===evt.context&&e.ids.join()===evt.ids.join())){
     by('message').textContent='Diese Kombination ist schon gespeichert.';return
   }
   try{
     const fresh=valid([...log,evt]);
     localStorage.setItem(storeKey,JSON.stringify(fresh));log=fresh;
     by('message').textContent=type==='worn'?'Tragen bestätigt.':'Kombination gemerkt.';
     historyList()
   }catch{by('message').textContent='Speichern blockiert. Im Browser den lokalen Speicher prüfen.'}
 }
 function historyList(){
   const list=by('history');list.replaceChildren();
   by('historyTitle').textContent='Gemerkt '+log.filter(e=>e.type==='saved').length+' · Getragen '+log.filter(e=>e.type==='worn').length;
   for(const e of [...log].reverse()){
     const li=node('li',new Date(e.time).toLocaleDateString('de-DE')+' · '+words[e.context]+' · '+(e.type==='saved'?'Gemerkt':'Getragen')+' ');
     for(const id of e.ids){
       const r=records.find(x=>x.id===id),b=node('button',value(r,'Kategorie')+' '+id);b.onclick=()=>show(r);li.append(b);
     }
     if(e.type==='saved'){
       const load=node('button','Anziehen');
       load.onclick=()=>{by('occasion').value=e.context;pins={};for(const id of e.ids){const r=records.find(x=>x.id===id);pins[slot(r)]=id}render();by('looks').scrollIntoView()};
       li.append(load)
     }
     list.append(li)
   }
 }
 function render(index=0){
   const context=by('occasion').value;
   const options=rank(records,context,pins);
   current=options[index]||options[0];
   by('combo').replaceChildren();by('choices').replaceChildren();by('why').replaceChildren();by('message').textContent='';
   by('wear').disabled=by('saveLook').disabled=!current||!stored;
   if(!current){by('missing').textContent='Kein passender Vorschlag. Anlass wechseln oder Kategorien im Schrank prüfen.';return}
   const tops=new Set();
   for(const [i,opt] of options.entries()){
     const id=opt.pieces[0].id;
     if(tops.has(id))continue;
     tops.add(id);
     const b=node('button',tops.size===1?'Erste Wahl':'Variante '+tops.size, opt===current?'selected':'');
     b.setAttribute('aria-pressed',String(opt===current));
     b.onclick=()=>render(i);by('choices').append(b);
     if(tops.size===3)break
   }
   for(const row of current.pieces){
     const card=node('article',null,'tile'),pic=node('img'),role=slot(row);
     pic.src=pictures[row.id];pic.alt=value(row,'Kategorie')+' '+value(row,'Farbe');
     const open=node('button',value(row,'Kategorie')+' · '+row.id);
     open.onclick=()=>show(row);
     const sw=node('select');sw.setAttribute('aria-label',role+' tauschen');
     const others=records.filter(x=>slot(x)===role&&grade(x,context));
     sw.add(new Option('Teil tauschen …',''));
     for(const other of others)if(other!==row)sw.add(new Option([value(other,'Kategorie'),value(other,'Farbe'),other.id].join(' · '),other.id));
     sw.disabled=sw.length<2;
     sw.onchange=()=>{if(!sw.value)return;for(const p of current.pieces)pins[slot(p)]=p.id;pins[role]=sw.value;render()};
     const ev=grade(row,context);
     card.append(pic,open,node('b',value(row,'Farbe')||'Farbe offen'),node('p',ev.why.join(' · ')||'Ergänzung nach Kategorie'),node('small',ev.unknown.length?'Offen: '+ev.unknown.join(', '):'Kategorie, Farbe und Passform bestätigt'),sw);
     by('combo').append(card)
   }
   by('why').append(...current.why.map(t=>node('li',t)));
   by('missing').textContent=current.pieces.some(r=>slot(r)==='Unterteil')?'':'Teil-Look · Ein passendes Unterteil fehlt in der Auswahl.';
   historyList()
 }
 by('occasion').onchange=by('restart').onclick=()=>{pins={};render()};
 by('saveLook').onclick=()=>save('saved',current.pieces);
 by('wear').onclick=()=>{
   by('wearList').replaceChildren();
   by('confirmWear').disabled=true;
   for(const r of current.pieces){
     const label=node('label'),check=node('input');check.type='checkbox';check.value=r.id;
     check.onchange=()=>{by('confirmWear').disabled=!by('wearList').querySelector(':checked')};
     label.append(check,document.createTextNode(' '+value(r,'Kategorie')+' · '+r.id));by('wearList').append(label)
   }
   by('wearDialog').showModal()
 };
 by('cancelWear').onclick=()=>by('wearDialog').close();
 by('confirmWear').onclick=()=>{
   const ids=[...by('wearList').querySelectorAll(':checked')].map(e=>e.value);
   if(ids.length){save('worn',current.pieces.filter(r=>ids.includes(r.id)));by('wearDialog').close()}
 };
 document.querySelector('dialog').addEventListener('close',()=>{pins={};render()});
 window.lookState={snapshot:()=>log,validate:valid,restore:list=>{
   const checked=valid(list);
   localStorage.setItem(storeKey,JSON.stringify(checked));log=checked;stored=true;pins={};render()
 }};
 render();historyList();
}
