import {STATUSES, STORAGE_KEY, today, isOverdue, inNextWeek, filterTasks, validateData, sampleData} from './model.js';
const $ = id => document.getElementById(id);
const escape = v => String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let storageFailed=false, recoveryNeeded=false;
let data;
try {const saved=localStorage.getItem(STORAGE_KEY);data=saved?validateData(JSON.parse(saved)):sampleData();} catch {data=sampleData();storageFailed=true;recoveryNeeded=true;}
let currentProject='', view='board', filters={search:'',area:'',owner:'',priority:''};
let toastTimer;
function toast(message){$('toast').textContent=message;$('toast').style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').style.display='none',4500);}
function persist(next){if(recoveryNeeded && !confirm('No se pudo leer el guardado anterior. Guardar reemplazará esos datos. ¿Continuar?')) return false;try{const valid=validateData(next);localStorage.setItem(STORAGE_KEY,JSON.stringify(valid));data=valid;storageFailed=false;recoveryNeeded=false;render();return true;}catch(error){toast('No se pudo guardar. Exporta una copia y revisa el espacio o los permisos del navegador.');return false;}}
function change(mutator){const next=structuredClone(data);mutator(next);return persist(next);}
function history(t,text){t.history.push({at:new Date().toISOString(),text});t.history=t.history.slice(-200);}
function projectName(id){return data.projects.find(p=>p.id===id)?.name || '';}
function dateLabel(date){return date?new Intl.DateTimeFormat('es-CL',{day:'2-digit',month:'short'}).format(new Date(date+'T12:00:00')):'Sin fecha';}
function options(values,selected){return values.map(v=>`<option value="${escape(v)}" ${v===selected?'selected':''}>${escape(v)}</option>`).join('');}
function moveTask(id,status){if(!STATUSES.includes(status))return;const original=data.tasks.find(t=>t.id===id);if(!original || original.status===status)return;if(change(next=>{const t=next.tasks.find(t=>t.id===id);history(t,`Estado: ${t.status} → ${status}`);t.status=status;}))toast(status==='Hecha'?'✓ Tarea marcada como hecha':'Estado actualizado');}
function render(){
  $('page-title').textContent=currentProject?projectName(currentProject):'Todos los proyectos';
  $('all-projects').classList.toggle('active',!currentProject);
  $('project-list').innerHTML=data.projects.map(p=>`<button class="side-link ${currentProject===p.id?'active':''}" data-project="${escape(p.id)}"><span class="project-dot"></span><span>${escape(p.name)}</span><span class="project-count">${data.tasks.filter(t=>t.project===p.id && t.status!=='Hecha').length}</span></button>`).join('');
  $('demo-notice').hidden=!data.demo;
  $('demo-notice').style.display=data.demo?'flex':'none';
  const scoped=filterTasks(data.tasks,{project:currentProject});
  const stats=[['▦','Tareas abiertas',scoped.filter(t=>t.status!=='Hecha').length],['◷','Atrasadas',scoped.filter(t=>isOverdue(t)).length],['▣','Próximos 7 días',scoped.filter(t=>inNextWeek(t)).length],['✓','Finalizadas',scoped.filter(t=>t.status==='Hecha').length]];
  $('stats').innerHTML=stats.map(s=>`<article class="stat"><span class="stat-icon">${s[0]}</span><div><small>${s[1]}</small><strong>${s[2]}</strong></div></article>`).join('');
  for(const [key,label] of [['area','Todas las áreas'],['owner','Todos los responsables']]){const values=[...new Set(scoped.map(t=>t[key]).filter(Boolean))].sort();if(!values.includes(filters[key]))filters[key]='';$(key+'-filter').innerHTML=`<option value="">${label}</option>`+options(values,filters[key]);}
  const tasks=filterTasks(data.tasks,{...filters,project:currentProject}).sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'));
  $('result-count').textContent=`${tasks.length} ${tasks.length===1?'tarea':'tareas'} · ${currentProject?projectName(currentProject):data.projects.length+' proyectos'}${Object.values(filters).some(Boolean)?' · Filtros activos':''}`;
  $('save-state').textContent=storageFailed?'⚠ Guardado no disponible · Exporta una copia':'● Guardado local activo';
  document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('selected',b.dataset.view===view));
  if(view==='board')renderBoard(tasks);else if(view==='agenda')renderAgenda(tasks);else renderReport(tasks);
}
function card(t){return `<article class="task" draggable="true" data-task="${escape(t.id)}"><div class="task-top"><span class="tag">${escape(t.area||'General')}</span><span class="priority ${t.priority}">${t.priority}</span></div><button class="task-title" data-edit="${escape(t.id)}">${escape(t.title)}</button><div class="task-project">${escape(projectName(t.project))}</div>${t.notes?`<p>${escape(t.notes.length>130?t.notes.slice(0,130)+'…':t.notes)}</p>`:''}<div class="task-meta"><span>♙ ${escape(t.owner||'Sin asignar')}</span><span class="${isOverdue(t)?'late':''}">◷ ${isOverdue(t)?'Vencida · ':''}${dateLabel(t.due)}</span></div><div class="task-bottom"><button class="complete" data-complete="${escape(t.id)}" aria-label="${t.status==='Hecha'?'Reabrir':'Completar'} ${escape(t.title)}">${t.status==='Hecha'?'↺ Reabrir':'✓ Completar'}</button><select data-move="${escape(t.id)}" aria-label="Estado de ${escape(t.title)}">${options(STATUSES,t.status)}</select></div></article>`;}
function renderBoard(tasks){const labels=['Pendientes','En curso','En revisión','Hechas'];const icons=['☷','▷','◷','✓'];$('content').innerHTML=`<div class="board">${STATUSES.map((s,i)=>`<section class="column" data-status="${s}" aria-label="${labels[i]}"><h2 class="column-heading"><span>${icons[i]} &nbsp;${labels[i]}</span><span>${tasks.filter(t=>t.status===s).length}</span></h2>${tasks.filter(t=>t.status===s).map(card).join('')||'<p class="empty">Sin tareas en esta etapa</p>'}<button class="add-column" data-add="${s}">+ Añadir tarea</button></section>`).join('')}</div>`;}
function renderAgenda(tasks){$('content').innerHTML=`<div class="agenda">${tasks.length?tasks.map(t=>`<article class="agenda-row"><span class="${isOverdue(t)?'late':''}">${dateLabel(t.due)}</span><button class="task-title" data-edit="${escape(t.id)}">${t.status==='Hecha'?'✓ ':''}${escape(t.title)}</button><span class="agenda-project">${escape(projectName(t.project))}</span><span class="agenda-owner">${escape(t.owner||'Sin asignar')}</span><select data-move="${escape(t.id)}" aria-label="Estado de ${escape(t.title)}">${options(STATUSES,t.status)}</select></article>`).join(''):'<p class="empty">No hay tareas con estos filtros.</p>'}</div>`;}
function renderReport(tasks){const row=(name,done,total)=>`<div class="progress-row"><div class="progress-label"><span>${escape(name)}</span><span>${done} / ${total}</span></div><div class="progress"><span style="width:${total?Math.round(done/total*100):0}%"></span></div></div>`;$('content').innerHTML=`<div class="report"><article class="report-card"><h3>Avance por proyecto</h3>${data.projects.filter(p=>!currentProject||p.id===currentProject).map(p=>{const ts=tasks.filter(t=>t.project===p.id);return row(p.name,ts.filter(t=>t.status==='Hecha').length,ts.length);}).join('')}<p>Tareas completadas respecto al total. Se aplican los filtros actuales.</p></article><article class="report-card"><h3>Distribución del trabajo</h3>${STATUSES.map(s=>row(s,tasks.filter(t=>t.status===s).length,tasks.length)).join('')}<p>${tasks.filter(t=>isOverdue(t)).length} tareas vencidas · ${tasks.filter(t=>!t.owner).length} sin responsable · ${tasks.filter(t=>!t.due).length} sin fecha</p></article></div>`;}
function openTask(id='',status='Pendiente'){
  const t=data.tasks.find(t=>t.id===id);$('task-form').reset();$('task-id').value=t?.id||'';$('dialog-title').textContent=t?'Editar tarea':'Nueva tarea';
  $('task-project').innerHTML=data.projects.map(p=>`<option value="${escape(p.id)}">${escape(p.name)}</option>`).join('');$('task-project').value=t?.project||currentProject||data.projects[0].id;
  $('task-status').innerHTML=options(STATUSES,t?.status||status);
  for(const key of ['title','area','owner','due','notes'])$('task-'+key).value=t?.[key]||'';
  $('task-priority').value=t?.priority||'Media';$('areas').innerHTML=[...new Set(data.tasks.map(t=>t.area).filter(Boolean))].map(a=>`<option value="${escape(a)}"></option>`).join('');
  $('delete-task').hidden=!t;$('history-section').hidden=!t;$('task-history').innerHTML=t?t.history.slice().reverse().map(h=>`<li>${escape(new Date(h.at).toLocaleString('es-CL'))} · ${escape(h.text)}</li>`).join(''):'';
  $('task-dialog').showModal();
}
$('task-form').addEventListener('submit',event=>{event.preventDefault();const title=$('task-title').value.trim();if(!title){$('task-title').setCustomValidity('Escribe un título.');$('task-title').reportValidity();return;}
  const values={title};for(const key of ['project','area','owner','due','priority','status','notes'])values[key]=$('task-'+key).value.trim();
  const id=$('task-id').value;const ok=change(next=>{const existing=next.tasks.find(t=>t.id===id);if(existing){if(existing.status!==values.status)history(existing,`Estado: ${existing.status} → ${values.status}`);else history(existing,'Datos de la tarea actualizados');Object.assign(existing,values);}else{next.tasks.push({id:crypto.randomUUID(),...values,history:[{at:new Date().toISOString(),text:'Tarea creada'}]});}});
  if(ok){$('task-dialog').close();toast(id?'Tarea actualizada':'Tarea creada');}
});
$('task-title').addEventListener('input',()=>$('task-title').setCustomValidity(''));
$('delete-task').onclick=()=>{if(!confirm('¿Eliminar esta tarea y su historial?'))return;if(change(next=>{next.tasks=next.tasks.filter(t=>t.id!==$('task-id').value);})){ $('task-dialog').close();toast('Tarea eliminada');}};
$('new-task').onclick=()=>openTask();$('close-dialog').onclick=()=>$('task-dialog').close();
$('add-project').onclick=()=>{$('project-form').reset();$('project-dialog').showModal();};$('close-project').onclick=()=>$('project-dialog').close();
$('project-form').onsubmit=e=>{e.preventDefault();const name=$('project-name').value.trim();if(!name)return;if(data.projects.some(p=>p.name.toLocaleLowerCase()===name.toLocaleLowerCase())){toast('Ya existe un proyecto con ese nombre.');return;}const id=crypto.randomUUID();if(change(next=>next.projects.push({id,name}))){currentProject=id;$('project-dialog').close();render();toast('Proyecto creado');}};
$('all-projects').onclick=()=>{currentProject='';render();};
$('project-list').onclick=e=>{const b=e.target.closest('[data-project]');if(b){currentProject=b.dataset.project;render();}};
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;render();});
for(const key of ['area','owner','priority'])$(key+'-filter').onchange=e=>{filters[key]=e.target.value;render();};
$('search').oninput=e=>{filters.search=e.target.value;render();};$('reset-filters').onclick=()=>{filters={search:'',area:'',owner:'',priority:''};$('search').value='';$('priority-filter').value='';render();};
$('content').addEventListener('click',e=>{const edit=e.target.closest('[data-edit]'),complete=e.target.closest('[data-complete]'),add=e.target.closest('[data-add]');if(edit)openTask(edit.dataset.edit);if(add)openTask('',add.dataset.add);if(complete){const t=data.tasks.find(t=>t.id===complete.dataset.complete);if(t)moveTask(t.id,t.status==='Hecha'?'Pendiente':'Hecha');}});
$('content').addEventListener('change',e=>{if(e.target.matches('[data-move]')){moveTask(e.target.dataset.move,e.target.value);render();}});
$('content').addEventListener('dragstart',e=>{const el=e.target.closest('[data-task]');if(el){e.dataTransfer.setData('text/plain',el.dataset.task);e.dataTransfer.effectAllowed='move';}});
$('content').addEventListener('dragover',e=>{const col=e.target.closest('.column');if(col){e.preventDefault();col.classList.add('drag-over');}});
$('content').addEventListener('dragleave',e=>{const col=e.target.closest('.column');if(col&&!col.contains(e.relatedTarget))col.classList.remove('drag-over');});
$('content').addEventListener('dragend',()=>document.querySelectorAll('.drag-over').forEach(c=>c.classList.remove('drag-over')));
$('content').addEventListener('drop',e=>{const col=e.target.closest('.column');if(col){e.preventDefault();col.classList.remove('drag-over');moveTask(e.dataTransfer.getData('text/plain'),col.dataset.status);}});
$('clear-demo').onclick=()=>{if(confirm('¿Quitar las tareas de ejemplo? Tus tareas propias y proyectos se conservarán.')){if(change(next=>{next.tasks=next.tasks.filter(t=>!t.id.startsWith('sample-'));next.demo=false;}))toast('Tablero listo para tus tareas');}};
$('export').onclick=()=>{const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`flash-planner-${today()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Copia de seguridad exportada');};
$('import').onclick=()=>$('import-file').click();
$('import-file').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>20*1024*1024)throw new Error('El archivo supera 20 MB.');const imported=validateData(JSON.parse(await file.text()));if(confirm(`Importar ${imported.tasks.length} tareas y ${imported.projects.length} proyectos reemplazará el tablero actual. Exporta antes si quieres conservarlo. ¿Continuar?`)){if(persist(imported)){currentProject='';filters={search:'',area:'',owner:'',priority:''};$('search').value='';$('priority-filter').value='';render();toast('Copia importada correctamente');}}}catch(error){toast(error instanceof SyntaxError?'El archivo no contiene JSON válido.':error.message);}finally{e.target.value='';}};
window.addEventListener('storage',e=>{if(e.key===STORAGE_KEY){toast('Hay cambios en otra pestaña. Recarga para trabajar con la última versión.');document.querySelectorAll('button,select,input,textarea').forEach(el=>el.disabled=true);}});
render();if(storageFailed)toast('No se pudo leer el guardado. No se reemplazará sin confirmación.');
