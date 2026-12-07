(function dailyModule(){
'use strict';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateText=(iso,options={})=>!iso?'Sin fecha':new Intl.DateTimeFormat('es-ES',{timeZone:'UTC',...options}).format(new Date(iso+'T12:00:00Z'));
const norm=v=>String(v||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const selectedPeople=(group,people)=>group==='Todos'?people.filter(p=>p.group!=='Contactos'):people.filter(p=>p.group===group);
const isTransport=b=>/vuelo|traslado|alquiler|transporte|tren|autob[uú]s|coche|ferry|barco/i.test(b.kind||'');
const dateMatch=(b,d)=>{const start=b.startDate||b.date;return start&&b.endDate?start<=d&&d<b.endDate:b.date===d;};
function related(plan,activities){
 const text=norm((plan.title||'')+' '+(plan.place||''));
 return activities.filter(a=>a.date===plan.date&&[...norm(a.title).split(/\s+/),...norm(a.location).split(/\s+/)].some(t=>t.length>=7&&text.includes(t)));
}
const button=(kind,id,content)=>`<button type="button" class="day-record" data-action="view-day-detail" data-detail-kind="${esc(kind)}" data-detail-id="${esc(id)}">${content}<span class="day-chevron" aria-hidden="true">›</span></button>`;
const row=(s,sub)=>`<span class="day-record-main"><strong>${esc(s)}</strong><small>${esc(sub||'')}</small></span>`;
const bookingRow=b=>button('bookings',b.id,row(b.title,b.travelers||'Viajeros por confirmar')+`<span class="day-mini-label">${esc(b.status||'Por confirmar')}</span>`);
const segment=(label,icon,theme,inside,amount)=>`<section class="day-segment day-segment--${theme}" aria-label="${esc(label)}"><div class="day-segment-title"><span aria-hidden="true">${icon}</span><h3>${esc(label)}</h3>${amount?`<span class="day-segment-count">${amount}</span>`:''}</div><div class="day-segment-content">${inside}</div></section>`;
function makeDay(date,plans,bookings,activities,people,i){
 const locations=[...new Set(plans.map(p=>p.region).filter(Boolean))].join(' · ');
 const activity=plans.length?plans.map(p=>{
   const linked=related(p,activities).length;
   const names=selectedPeople(p.group,people).map(p=>p.name);
   return button('itinerary',p.id,`<span class="day-record-icon" aria-hidden="true">📍</span>${row(p.title,p.place||'Lugar por concretar')}<span class="day-people">👥 ${esc(names.join(' · ')||p.group||'Sin asignar')}</span><span class="day-mini-label">${esc(p.status||'Por definir')}</span>${linked?'<span class="day-mini-label">Con opciones investigadas</span>':''}`);
 }).join(''):'<p class="day-empty">Sin actividades registradas.</p>';
 const rides=bookings.filter(b=>isTransport(b)&&dateMatch(b,date));
 const routes=plans.map(p=>p.place).filter(x=>/[→↔]/.test(x||''));
 const transit=(rides.length?rides.map(bookingRow).join(''):button('empty-transport',date,row('Transporte por concretar','Consultar qué falta por organizar')))+(routes.length?`<p class="day-info">↗ Ruta planteada: ${esc(routes.join(' · '))}. Medio y horario por confirmar.</p>`:'');
 const stays=bookings.filter(b=>b.kind==='Alojamiento'&&dateMatch(b,date));
 const lodging=stays.length?stays.map(bookingRow).join(''):button('empty-lodging',date,row('Sin alojamiento vinculado','Consultar los detalles pendientes'));
 const weather=button('weather',date,row('Pronóstico todavía no disponible','Temperatura · lluvia · viento'));
 return `<article class="day-overview" id="dia-${esc(date)}"><header class="day-heading"><span class="day-number">${String(i+1).padStart(2,'0')}</span><div><h2>${esc(dateText(date,{weekday:'long',day:'numeric',month:'long'}))}</h2><p>${esc(locations||'Destino por concretar')} · ${esc(date.slice(0,4))}</p></div><span class="day-count">${plans.length} ${plans.length===1?'plan':'planes'}</span></header>
 <div class="day-overview-grid">${segment('Actividades y viajeros','🎟️','activity',activity,plans.length)}${segment('Transporte','🚌','transport',transit)}${segment('Alojamiento','🛏️','lodging',lodging)}${segment('Previsión del tiempo','⛅','weather',weather)}</div></article>`;
}
function render(o){
 const zones=['Todas',...new Set(o.plans.map(p=>p.region).filter(Boolean))];
 const groups=['Todos los grupos','Todos','Laura y Peri','Amigos'];
 const filtered=o.plans.filter(p=>(o.filter.itineraryRegion==='Todas'||p.region===o.filter.itineraryRegion)&&(o.filter.itineraryGroup==='Todos los grupos'||p.group===o.filter.itineraryGroup));
 const map=new Map();
 filtered.filter(p=>p.date).sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id)).forEach(p=>{if(!map.has(p.date))map.set(p.date,[]);map.get(p.date).push(p);});
 const dates=[...map.keys()].sort();
 const options=(xs,val)=>xs.map(x=>`<option value="${esc(x)}" ${x===val?'selected':''}>${esc(x)}</option>`).join('');
 const filters=`<div class="filterrow day-filters"><select data-filter="itineraryRegion" aria-label="Filtrar por zona">${options(zones,o.filter.itineraryRegion)}</select><select data-filter="itineraryGroup" aria-label="Filtrar por grupo">${options(groups,o.filter.itineraryGroup)}</select><span class="count-pill">${dates.length} días · ${filtered.length} planes</span></div>`;
 return o.pagehead('EL VIAJE DÍA A DÍA','Itinerario completo','Resumen por día: qué hacemos, con quién, traslados, alojamiento y previsión. Pulsa un elemento para ver sus detalles.',o.buttonAdd('itinerary','Añadir plan'))+filters+`<div class="day-collection">${dates.length?dates.map((d,i)=>makeDay(d,map.get(d),o.bookings,o.activities,o.people,i)).join(''):'<div class="empty">No hay jornadas con estos filtros.</div>'}</div>`;
}
function openDetail(kind,id,db,editAllowed=false){
 let title='',subtitle='',status='',body='';
 const field=(label,value)=>value?`<div class="day-detail-field"><b>${esc(label)}</b><p>${esc(value)}</p></div>`:'';
 if(kind==='empty-lodging'||kind==='empty-transport'){
   title=kind==='empty-lodging'?'Alojamiento por concretar':'Transporte por concretar';
   subtitle=dateText(id,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
   body='<p>No hay una reserva vinculada a esta fecha en los datos compartidos. Esto no significa que no exista una reserva: puede estar pendiente de registrar o de asignar sus fechas.</p><button class="btn btn-outline" type="button" data-nav="reservas">Consultar vuelos y reservas →</button>';
 }else if(kind==='weather'){
   title='Previsión del tiempo';
   subtitle=dateText(id,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
   body='<p>La previsión para esta fecha todavía no está disponible. Este espacio queda preparado para temperatura, lluvia y viento cuando se acerque el viaje.</p><p>Para actividades sensibles al clima, como los vuelos en globo, confirma las condiciones con el operador.</p>';
 }else if(kind==='itinerary'){
   const p=db.itinerary.find(x=>x.id===id);if(!p)return;
   title=p.title;subtitle=[p.place,dateText(p.date,{day:'numeric',month:'long',year:'numeric'})].filter(Boolean).join(' · ');status=p.status;
   const names=selectedPeople(p.group,db.people||[]).map(x=>x.name).join(' · ')||p.group;
   const links=related(p,db.activities||[]);
   body=field('Participantes',names)+field('Plan',p.description)+field('Notas y próximos pasos',p.note)+(links.length?`<div class="day-detail-field"><b>Actividades relacionadas</b>${links.map(a=>button('activities',a.id,row(a.title,'Consultar opciones y precios'))).join('')}</div>`:'');
 }else if(kind==='activities'){
   const a=db.activities.find(x=>x.id===id);if(!a)return;
   title=a.title;subtitle=[a.location,dateText(a.date,{day:'numeric',month:'long',year:'numeric'})].filter(Boolean).join(' · ');status=a.status;
   body=field('Descripción',a.description)+field('Información y pendientes',a.details)+(a.packages?.length?`<div class="day-detail-field"><b>Opciones y precios orientativos</b><div class="day-packages">${a.packages.map(p=>`<div><span>${esc(p[0])}</span><strong>${esc(new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'}).format(Number(p[1])))}</strong></div>`).join('')}</div><small>Precios de referencia, no reservas confirmadas.</small></div>`:'')+(a.url&&/^https:\/\//i.test(a.url)?`<a class="btn btn-outline" target="_blank" rel="noopener noreferrer" href="${esc(a.url)}">Consultar web oficial ↗</a>`:'');
 }else if(kind==='bookings'){
   const b=db.bookings.find(x=>x.id===id);if(!b)return;
   title=b.title;subtitle=[b.kind,b.date?dateText(b.date,{day:'numeric',month:'long',year:'numeric'}):'Fecha por confirmar'].join(' · ');status=b.status;
   body=field('Viajeros',b.travelers||'Sin asignar')+field('Detalles',b.description)+field('Referencia',b.reference||'No registrada')+(b.url&&/^https:\/\//i.test(b.url)?`<a class="btn btn-outline" target="_blank" rel="noopener noreferrer" href="${esc(b.url)}">Consultar reserva ↗</a>`:'');
 }else return;
 const root=document.getElementById('modalRoot');if(!root)return;
 root.innerHTML=`<div class="modal-backdrop" id="editorBackdrop"><section class="modal day-detail-modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle"><div class="modal-head"><div><div class="eyebrow">${esc(subtitle)}</div><h2 id="modalTitle">${esc(title)}</h2>${status?`<div class="day-detail-status"><span class="day-status">${esc(status)}</span></div>`:''}</div><button class="iconbtn" data-action="close-modal" aria-label="Cerrar detalles">✕</button></div><div class="modal-body day-detail-body">${body}</div><div class="modal-foot"><span class="muted">México ’27 · Ficha de detalle</span><div class="day-detail-actions">${editAllowed&&['itinerary','activities','bookings'].includes(kind)?`<button class="btn btn-primary" data-action="edit" data-type="${esc(kind)}" data-id="${esc(id)}">Editar</button>`:''}<button class="btn btn-outline" data-action="close-modal">Cerrar</button></div></div></section></div>`;
 root.querySelector('[data-action="close-modal"]')?.focus();
}
window.MXDayCards={render,openDetail};
})();
