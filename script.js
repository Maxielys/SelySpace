const STORAGE_KEY = "studyplanner_v1";
const state = {tasks:[], exams:[], projects:[], name:"", dark:false, filter:"todas", month:new Date().getMonth(), year:new Date().getFullYear(), selectedDate:dateKey(new Date())};
let timerSeconds = 25*60, timerInterval = null, timerRunning = false, currentMode = "Estudio", toastTimeout;

function dateKey(date){const y=date.getFullYear(),m=String(date.getMonth()+1).padStart(2,"0"),d=String(date.getDate()).padStart(2,"0");return `${y}-${m}-${d}`;}
function loadState(){try{const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||"{}");state.tasks=Array.isArray(saved.tasks)?saved.tasks:[];state.exams=Array.isArray(saved.exams)?saved.exams:[];state.projects=Array.isArray(saved.projects)?saved.projects:[];state.name=saved.name||"";state.dark=!!saved.dark;}catch(e){console.warn("No se pudieron leer los datos guardados",e);}}
function saveState(){localStorage.setItem(STORAGE_KEY,JSON.stringify({tasks:state.tasks,exams:state.exams,projects:state.projects,name:state.name,dark:state.dark}));}
function esc(value=""){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function niceDate(value){if(!value)return "Sin fecha";const [y,m,d]=value.split("-").map(Number);return new Date(y,m-1,d).toLocaleDateString("es-PE",{day:"numeric",month:"short",year:"numeric"});}
function showToast(message){const el=document.getElementById("toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>el.classList.remove("show"),2400);}
function initials(name){return name.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase()||"E";}
function updateProfile(){const name=state.name||"Estudiante";document.getElementById("welcomeTitle").textContent=`¡Hola, ${name}!`;document.getElementById("sideName").textContent=name;document.getElementById("sideAvatar").textContent=initials(name);document.getElementById("topAvatar").textContent=initials(name);document.getElementById("settingsName").value=state.name;}
function updateTheme(){document.body.classList.toggle("dark",state.dark);document.getElementById("themeToggle").textContent=state.dark?"☀":"☾";document.getElementById("themeToggle").title=state.dark?"Activar modo claro":"Activar modo oscuro";saveState();}
function navigate(page){const valid=["inicio","tareas","calendario","examenes","proyectos","progreso","enfoque","ajustes"];if(!valid.includes(page))return;document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id===`page-${page}`));document.querySelectorAll("[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===page));document.getElementById("pageCrumb").textContent=({inicio:"Inicio",tareas:"Mis tareas",calendario:"Calendario",examenes:"Exámenes",proyectos:"Proyectos",progreso:"Mi progreso",enfoque:"Modo enfoque",ajustes:"Configuración"})[page];document.getElementById("sidebar").classList.remove("open");if(page==="calendario")renderCalendar();window.scrollTo({top:0,behavior:"smooth"});}
function taskStats(){const done=state.tasks.filter(t=>t.done).length,pending=state.tasks.length-done,percent=state.tasks.length?Math.round(done/state.tasks.length*100):0;return{done,pending,percent};}
function renderHome(){const s=taskStats();document.getElementById("statPending").textContent=s.pending;document.getElementById("statDone").textContent=s.done;document.getElementById("statExams").textContent=state.exams.length;document.getElementById("statProjects").textContent=state.projects.length;document.getElementById("taskNavCount").textContent=s.pending;document.getElementById("progressPercent").textContent=s.percent+"%";document.getElementById("progressRing").style.setProperty("--progress",s.percent+"%");document.getElementById("progressMessage").textContent=s.percent===100&&state.tasks.length?"¡Excelente trabajo! Has completado todo.":"Cada tarea completada cuenta.";const list=[...state.tasks].filter(t=>!t.done).sort((a,b)=>(a.date||"9999").localeCompare(b.date||"9999")).slice(0,4);document.getElementById("homeTaskList").innerHTML=list.length?list.map(t=>`<div class="compact-item"><i class="task-dot"></i><div class="compact-main"><strong>${esc(t.title)}</strong><small>${esc(t.subject||"Sin asignatura")}</small></div><span class="compact-date">${niceDate(t.date)}</span></div>`).join(""):'<div class="empty-state">Todavía no tienes tareas pendientes. ¡Agrega la primera!</div>';document.getElementById("progressDone").textContent=s.done;document.getElementById("progressPending").textContent=s.pending;document.getElementById("progressNumber").textContent=s.percent+"%";document.getElementById("largeProgressText").textContent=s.percent+"%";document.getElementById("largeProgressBar").style.width=s.percent+"%";document.getElementById("progressDetailMessage").textContent=state.tasks.length?`${s.done} de ${state.tasks.length} tareas completadas.`:"Agrega y completa tareas para ver tu progreso.";}
function renderTasks(){const filtered=state.tasks.filter(t=>state.filter==="todas"||(state.filter==="pendientes"&&!t.done)||(state.filter==="completadas"&&t.done));document.getElementById("taskCountLabel").textContent=`${filtered.length} ${filtered.length===1?"actividad":"actividades"}`;document.getElementById("taskList").innerHTML=filtered.length?filtered.map(t=>`<div class="task-row ${t.done?"completed":""}"><input class="task-check" type="checkbox" data-task-check="${t.id}" ${t.done?"checked":""} aria-label="Marcar tarea como completada"><div class="task-info"><strong>${esc(t.title)}</strong><small>${esc(t.subject||"Sin asignatura")} · ${niceDate(t.date)}</small></div><span class="priority ${esc(t.priority)}">${({alta:"Alta",media:"Media",baja:"Baja"})[t.priority]||"Media"}</span><button class="row-delete" data-delete-task="${t.id}" aria-label="Eliminar tarea">×</button></div>`).join(""):'<div class="empty-state">No hay actividades en esta categoría.</div>';document.querySelectorAll("[data-filter]").forEach(b=>b.classList.toggle("active",b.dataset.filter===state.filter));}
function renderExams(){document.getElementById("examList").innerHTML=state.exams.length?state.exams.map(e=>`<article class="info-card"><span class="eyebrow">EVALUACIÓN</span><h3>${esc(e.title)}</h3><p>${esc(e.subject||"Sin asignatura")} · ${niceDate(e.date)}</p><p>${esc(e.topics||"Sin temas añadidos")}</p><div class="card-meta"><span class="tag">Fecha: ${niceDate(e.date)}</span></div><div class="card-actions"><button class="row-delete" data-delete-exam="${e.id}" aria-label="Eliminar examen">Eliminar ×</button></div></article>`).join(""):'<div class="empty-state">Todavía no has registrado exámenes.</div>';}
function renderProjects(){document.getElementById("projectList").innerHTML=state.projects.length?state.projects.map(p=>`<article class="info-card"><span class="eyebrow">PROYECTO</span><h3>${esc(p.title)}</h3><p>${esc(p.members||"Sin integrantes indicados")}</p><p>${esc(p.notes||"Sin descripción adicional")}</p><div class="card-meta"><span class="tag">Entrega: ${niceDate(p.date)}</span><span class="tag">${p.progress}% de avance</span></div><div class="progress-track" style="margin-top:12px"><i style="width:${Math.max(0,Math.min(100,Number(p.progress)||0))}%"></i></div><div class="card-actions"><button class="row-delete" data-delete-project="${p.id}" aria-label="Eliminar proyecto">Eliminar ×</button></div></article>`).join(""):'<div class="empty-state">Aún no tienes proyectos registrados.</div>';}
function renderCalendar(){const first=new Date(state.year,state.month,1),last=new Date(state.year,state.month+1,0),offset=(first.getDay()+6)%7,total=Math.ceil((offset+last.getDate())/7)*7;document.getElementById("calendarMonth").textContent=first.toLocaleDateString("es-PE",{month:"long",year:"numeric"});let cells="";for(let i=0;i<total;i++){const day=i-offset+1,date=new Date(state.year,state.month,day),key=dateKey(date),inMonth=day>0&&day<=last.getDate(),tasks=state.tasks.filter(t=>t.date===key),exams=state.exams.filter(e=>e.date===key);cells+=`<button class="calendar-day ${!inMonth?"muted-day":""} ${key===dateKey(new Date())?"today":""} ${key===state.selectedDate?"selected":""}" data-calendar-date="${key}"><span class="day-number">${date.getDate()}</span><span class="day-markers">${tasks.length?'<i></i>':""}${exams.length?'<i class="exam"></i>':""}</span></button>`;}document.getElementById("calendarDays").innerHTML=cells;renderSelectedDay();}
function renderSelectedDay(){const key=state.selectedDate;document.getElementById("selectedDateTitle").textContent=new Date(key+"T12:00:00").toLocaleDateString("es-PE",{weekday:"long",day:"numeric",month:"long"});const items=[...state.tasks.filter(t=>t.date===key).map(t=>({title:t.title,type:"Tarea"})),...state.exams.filter(e=>e.date===key).map(e=>({title:e.title,type:"Examen"}))];document.getElementById("selectedDayEvents").innerHTML=items.length?items.map(i=>`<div class="compact-item"><i class="task-dot ${i.type==="Examen"?"exam":""}"></i><div class="compact-main"><strong>${esc(i.title)}</strong><small>${i.type}</small></div></div>`).join(""):'<div class="empty-state">No hay actividades registradas para esta fecha.</div>';}
function renderAll(){updateProfile();renderHome();renderTasks();renderExams();renderProjects();renderCalendar();updateTheme();}
function field(label,name,type="text",placeholder="",required=true,extra=""){return `<div class="form-field"><label for="f_${name}">${label}</label><input class="form-control" id="f_${name}" name="${name}" type="${type}" placeholder="${placeholder}" ${required?"required":""} ${extra}></div>`;}
function textarea(label,name,placeholder=""){return `<div class="form-field"><label for="f_${name}">${label}</label><textarea class="form-control" id="f_${name}" name="${name}" placeholder="${placeholder}"></textarea></div>`;}
function openModal(kind){const title=document.getElementById("modalTitle"),fields=document.getElementById("formFields");let markup="";if(kind==="task"){title.textContent="Nueva tarea";markup=field("Nombre de la actividad","title","text","Ej. Terminar la investigación")+`<div class="form-grid">${field("Asignatura","subject","text","Ej. Historia",false)}${field("Fecha de entrega","date","date","",true)}</div><div class="form-field"><label for="f_priority">Prioridad</label><select class="form-control" id="f_priority" name="priority"><option value="media">Media</option><option value="alta">Alta</option><option value="baja">Baja</option></select></div>`;}else if(kind==="exam"){title.textContent="Nuevo examen";markup=field("Nombre del examen","title","text","Ej. Evaluación de matemáticas")+`<div class="form-grid">${field("Asignatura","subject","text","Ej. Matemáticas",false)}${field("Fecha del examen","date","date","",true)}</div>`+textarea("Temas que debes estudiar","topics","Anota los temas del examen...");}else{title.textContent="Nuevo proyecto";markup=field("Nombre del proyecto","title","text","Ej. Proyecto de ciencias")+field("Integrantes","members","text","Nombres del equipo",false)+field("Fecha de entrega","date","date","",false)+`<div class="form-field"><label for="f_progress">Avance (%)</label><input class="form-control" id="f_progress" name="progress" type="number" min="0" max="100" value="0"></div>`+textarea("Descripción o responsabilidades","notes","Organización del proyecto...");}fields.innerHTML=markup;document.getElementById("itemForm").dataset.kind=kind;document.getElementById("modalBackdrop").classList.add("open");document.getElementById("modalBackdrop").setAttribute("aria-hidden","false");setTimeout(()=>fields.querySelector("input")?.focus(),50);}
function closeModal(){document.getElementById("modalBackdrop").classList.remove("open");document.getElementById("modalBackdrop").setAttribute("aria-hidden","true");}
function submitForm(event){event.preventDefault();const form=new FormData(event.currentTarget),data=Object.fromEntries(form.entries());const kind=event.currentTarget.dataset.kind;data.id=Date.now().toString()+Math.random().toString(16).slice(2,6);if(kind==="task"){data.done=false;state.tasks.unshift(data);showToast("Tarea guardada correctamente.");}else if(kind==="exam"){state.exams.unshift(data);showToast("Examen guardado correctamente.");}else{data.progress=Math.max(0,Math.min(100,Number(data.progress)||0));state.projects.unshift(data);showToast("Proyecto guardado correctamente.");}saveState();renderAll();closeModal();}
function deleteItem(type,id){const key=type==="task"?"tasks":type==="exam"?"exams":"projects";if(!confirm("¿Seguro que deseas eliminar este elemento?"))return;state[key]=state[key].filter(x=>x.id!==id);saveState();renderAll();showToast("Elemento eliminado.");}
function toggleTask(id,checked){const task=state.tasks.find(t=>t.id===id);if(task){task.done=checked;saveState();renderAll();}}
function setTheme(){state.dark=!state.dark;updateTheme();}
function exportData(){const blob=new Blob([JSON.stringify({tasks:state.tasks,exams:state.exams,projects:state.projects,name:state.name,dark:state.dark},null,2)],{type:"application/json"});const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="studyplanner-respaldo.json";a.click();URL.revokeObjectURL(url);showToast("Respaldo descargado.");}
function importData(file){const reader=new FileReader();reader.onload=()=>{try{const data=JSON.parse(reader.result);state.tasks=Array.isArray(data.tasks)?data.tasks:[];state.exams=Array.isArray(data.exams)?data.exams:[];state.projects=Array.isArray(data.projects)?data.projects:[];state.name=data.name||"";state.dark=!!data.dark;saveState();renderAll();showToast("Respaldo importado correctamente.");}catch(e){alert("El archivo no parece ser un respaldo válido de StudyPlanner.");}};reader.readAsText(file);}
function resetTimer(){clearInterval(timerInterval);timerInterval=null;timerRunning=false;timerSeconds=25*60;currentMode="Estudio";document.getElementById("timerDisplay").textContent="25:00";document.getElementById("timerMode").textContent="Tiempo de estudio";document.getElementById("timerStart").textContent="Comenzar";}
function chooseTimer(minutes,mode,button){clearInterval(timerInterval);timerInterval=null;timerRunning=false;timerSeconds=minutes*60;currentMode=mode;document.getElementById("timerDisplay").textContent=`${String(minutes).padStart(2,"0")}:00`;document.getElementById("timerMode").textContent=mode;document.getElementById("timerStart").textContent="Comenzar";document.querySelectorAll(".focus-mode-btn").forEach(b=>b.classList.toggle("active",b===button));}
function toggleTimer(){const button=document.getElementById("timerStart");if(timerRunning){clearInterval(timerInterval);timerInterval=null;timerRunning=false;button.textContent="Continuar";return;}timerRunning=true;button.textContent="Pausar";timerInterval=setInterval(()=>{timerSeconds--;const m=Math.floor(timerSeconds/60),s=timerSeconds%60;document.getElementById("timerDisplay").textContent=`${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`;if(timerSeconds<=0){clearInterval(timerInterval);timerInterval=null;timerRunning=false;button.textContent="Comenzar";showToast("¡Tiempo terminado! Toma un descanso.");if("Notification"in window&&Notification.permission==="granted")new Notification("StudyPlanner",{body:"¡Tu sesión de enfoque terminó!"});}},1000);}
function init(){loadState();updateProfile();updateTheme();document.getElementById("todayLabel").textContent=new Date().toLocaleDateString("es-PE",{weekday:"short",day:"numeric",month:"short"});renderAll();
document.addEventListener("click",e=>{const page=e.target.closest("[data-page]");if(page)navigate(page.dataset.page);const link=e.target.closest("[data-page-link]");if(link){e.preventDefault();navigate("inicio");}const action=e.target.closest("[data-action]");if(action){if(action.dataset.action==="add-task")openModal("task");if(action.dataset.action==="add-exam")openModal("exam");if(action.dataset.action==="add-project")openModal("project");}const check=e.target.closest("[data-task-check]");if(check)toggleTask(check.dataset.taskCheck,check.checked);const delTask=e.target.closest("[data-delete-task]");if(delTask)deleteItem("task",delTask.dataset.deleteTask);const delExam=e.target.closest("[data-delete-exam]");if(delExam)deleteItem("exam",delExam.dataset.deleteExam);const delProject=e.target.closest("[data-delete-project]");if(delProject)deleteItem("project",delProject.dataset.deleteProject);const day=e.target.closest("[data-calendar-date]");if(day){state.selectedDate=day.dataset.calendarDate;renderCalendar();}});
document.getElementById("taskFilters").addEventListener("click",e=>{const b=e.target.closest("[data-filter]");if(b){state.filter=b.dataset.filter;renderTasks();}});
document.getElementById("menuToggle").addEventListener("click",()=>document.getElementById("sidebar").classList.toggle("open"));document.getElementById("themeToggle").addEventListener("click",setTheme);
const notificationButton = document.getElementById("notificationToggle");

notificationButton.addEventListener("click", async () => {
  if (!("Notification" in window)) {
    showToast("Tu navegador no admite notificaciones.");
    return;
  }

  if (!("serviceWorker" in navigator)) {
    showToast("No se encontró el servicio de notificaciones.");
    return;
  }

  if (Notification.permission === "granted") {
    showToast("¡Las notificaciones ya están activadas! 🤍");
    return;
  }

  if (Notification.permission === "denied") {
    showToast("Actívalas desde los ajustes de tu navegador.");
    return;
  }

  const permission = await Notification.requestPermission();

  if (permission === "granted") {
    const registration = await navigator.serviceWorker.ready;

    registration.showNotification("¡SelySpace está lista! 🐰", {
      body: "Ahora puedes recibir notificaciones de tu compañera Sely.",
      icon: "./icons/icon-192.png"
    });
  } else {
    showToast("No se concedió el permiso de notificaciones.");
  }
});
document.getElementById("settingsTheme").addEventListener("click",setTheme);
document.getElementById("prevMonth").addEventListener("click",()=>{state.month--;if(state.month<0){state.month=11;state.year--;}renderCalendar();});document.getElementById("nextMonth").addEventListener("click",()=>{state.month++;if(state.month>11){state.month=0;state.year++;}renderCalendar();});
document.getElementById("modalClose").addEventListener("click",closeModal);document.getElementById("modalCancel").addEventListener("click",closeModal);document.getElementById("modalBackdrop").addEventListener("click",e=>{if(e.target.id==="modalBackdrop")closeModal();});document.getElementById("itemForm").addEventListener("submit",submitForm);
document.getElementById("saveName").addEventListener("click",()=>{state.name=document.getElementById("settingsName").value.trim();saveState();updateProfile();showToast("Nombre actualizado.");});document.getElementById("exportData").addEventListener("click",exportData);document.getElementById("importData").addEventListener("change",e=>{if(e.target.files[0])importData(e.target.files[0]);e.target.value="";});
document.getElementById("clearData").addEventListener("click",()=>{if(confirm("Esto eliminará todas tus tareas, exámenes, proyectos y preferencias guardadas. ¿Continuar?")){state.tasks=[];state.exams=[];state.projects=[];state.name="";state.dark=false;saveState();renderAll();showToast("Tus datos fueron eliminados.");}});


document.querySelectorAll(".focus-mode-btn").forEach(b =>
  b.addEventListener("click", () =>
    chooseTimer(Number(b.dataset.minutes), b.dataset.mode, b)
  )
);

document.getElementById("timerStart").addEventListener("click", toggleTimer);

document.getElementById("timerReset").addEventListener("click", () => {
  const active = document.querySelector(".focus-mode-btn.active");
  chooseTimer(Number(active.dataset.minutes), active.dataset.mode, active);
});

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js")
      .catch(err => console.log("Service worker no disponible:", err));
  });
}

}

document.addEventListener("DOMContentLoaded", init);
