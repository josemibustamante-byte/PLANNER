export const STATUSES = ['Pendiente', 'En curso', 'En revisión', 'Hecha'];
export const PRIORITIES = ['Alta', 'Media', 'Baja'];
export const STORAGE_KEY = 'flash-planner-v1';
export function today() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
export function isDate(value) { if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false; const d = new Date(value+'T12:00:00'); return !isNaN(d) && `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}` === value; }
export function isOverdue(task, date = today()) { return task.status !== 'Hecha' && Boolean(task.due) && task.due < date; }
export function inNextWeek(task, date = today()) { if (task.status === 'Hecha' || !task.due || task.due < date) return false; const end = new Date(date+'T12:00:00'); end.setDate(end.getDate()+7); return task.due <= `${end.getFullYear()}-${String(end.getMonth()+1).padStart(2,'0')}-${String(end.getDate()).padStart(2,'0')}`; }
export function filterTasks(tasks, filters = {}) { const query = (filters.search || '').toLocaleLowerCase('es'); return tasks.filter(t => (!filters.project || t.project === filters.project) && (!filters.area || t.area === filters.area) && (!filters.owner || t.owner === filters.owner) && (!filters.priority || t.priority === filters.priority) && (!query || [t.title,t.notes,t.owner,t.area].join(' ').toLocaleLowerCase('es').includes(query))); }
export function validateData(data) {
  if (!data || data.version !== 1 || !Array.isArray(data.projects) || !Array.isArray(data.tasks) || data.projects.length > 500 || data.tasks.length > 20000 || !data.projects.length) throw new Error('El archivo no es una copia válida de Flash Planner.');
  const text = (v,max) => typeof v === 'string' && v.length <= max;
  const projectIds = new Set(); const taskIds = new Set();
  for (const p of data.projects) { if (!p || !text(p.id,100) || !p.id || !text(p.name,70) || !p.name.trim() || projectIds.has(p.id)) throw new Error('Proyectos inválidos o duplicados.'); projectIds.add(p.id); }
  for (const t of data.tasks) {
    if (!t || !text(t.id,100) || !t.id || taskIds.has(t.id) || !text(t.title,180) || !t.title.trim() || !projectIds.has(t.project) || !STATUSES.includes(t.status) || !PRIORITIES.includes(t.priority) || !text(t.area,60) || !text(t.owner,80) || !text(t.notes,5000) || !(t.due === '' || (typeof t.due === 'string' && isDate(t.due))) || !Array.isArray(t.history) || t.history.length > 200 || t.history.some(h=>!h || !text(h.at,40) || !Number.isFinite(Date.parse(h.at)) || !text(h.text,250))) throw new Error('Hay tareas con datos inválidos.');
    taskIds.add(t.id);
  }
  return { version:1, demo:data.demo === true, projects:data.projects.map(p=>({id:p.id,name:p.name})), tasks:data.tasks.map(t=>({id:t.id,title:t.title,project:t.project,status:t.status,priority:t.priority,area:t.area,owner:t.owner,notes:t.notes,due:t.due,history:t.history.map(h=>({at:h.at,text:h.text}))})) };
}
export function sampleData() {
  const date = (offset) => {const d=new Date(); d.setDate(d.getDate()+offset); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
  const items = [
    ['Revisar geometría del set Romo 4','holds','Diseño','Alta','Pendiente',-1,'Comprobar radios, textura y espesor antes de preparar la matriz.'],
    ['Preparar moldes del nuevo set','holds','Fabricación','Media','Pendiente',3,'Revisar materiales y planificar la primera prueba de moldeo.'],
    ['Actualizar catálogo de colores','holds','Comercial','Baja','Pendiente',6,'Seleccionar las combinaciones para la próxima colección.'],
    ['Modelar nueva presa tipo pinza','holds','Diseño','Alta','En curso',2,'Afinar el agarre y comprobar la posición de los tornillos.'],
    ['Ordenar archivos y versiones 3D','holds','Diseño','Media','En curso',4,'Separar originales, prototipos y archivos listos para fabricar.'],
    ['Revisar acabado del primer prototipo','holds','Calidad','Alta','En revisión',1,'Validar la textura y el acabado superficial.'],
    ['Confirmar presupuesto de materiales','general','Administración','Media','En revisión',5,'Comparar cotizaciones y registrar el presupuesto final.'],
    ['Definir medidas de la matriz','holds','Diseño','Alta','Hecha',-2,'Medidas base definidas para la primera versión.'],
    ['Organizar espacio de trabajo','general','Personal','Baja','Hecha',-1,'Herramientas y materiales ordenados.'],
  ];
  return {version:1,demo:true,projects:[{id:'holds',name:'Flash Holds · Presas'},{id:'general',name:'Otros proyectos'}],tasks:items.map((t,i)=>({id:`sample-${i}`,title:t[0],project:t[1],area:t[2],priority:t[3],status:t[4],due:date(t[5]),notes:t[6],owner:'Josemi',history:[{at:new Date().toISOString(),text:'Tarea de ejemplo creada'}]}))};
}
