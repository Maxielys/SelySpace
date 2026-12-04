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

function renderSelectedDay() {
  const key = state.selectedDate;

  document.getElementById("selectedDateTitle").textContent =
    new Date(key + "T12:00:00").toLocaleDateString("es-PE", {
      weekday: "long",
      day: "numeric",
      month: "long"
    });

  const items = [
    ...state.tasks.filter(t => t.date === key).map(t => ({
      title: t.title,
      type: "Tarea"
    })),
    ...state.exams.filter(e => e.date === key).map(e => ({
      title: e.title,
      type: "Examen"
    }))
  ];

  document.getElementById("selectedDayEvents").innerHTML =
    items.length
      ? items.map(i => `
          <div class="compact-item">
            <i class="task-dot ${i.type === "Examen" ? "exam" : ""}"></i>
            <div class="compact-main">
              <strong>${esc(i.title)}</strong>
              <small>${i.type}</small>
            </div>
          </div>
        `).join("")
      : '<div class="empty-state">No hay actividades registradas para esta fecha.</div>';
}
 
async function checkSelyReminders() {
  if (!("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  if (!("serviceWorker" in navigator)) return;

  try {
    const registration = await navigator.serviceWorker.ready;
    const today = dateKey(new Date());

    const reminders = [];

    state.tasks.filter(t => !t.done).forEach(t => {
      const days = selyDays(t.date);

      if (days === null) return;

      if (days < 0) {
        reminders.push({
          title: "Tienes una tarea atrasada 📝",
          body: "No olvides revisar: " + t.title,
          id: "task-" + t.title + "-" + t.date
        });
      } else if (days <= 1) {
        reminders.push({
          title: "Recordatorio de Sely 🐰",
          body: days === 0
            ? "Tu tarea vence hoy: " + t.title
            : "Tu tarea vence mañana: " + t.title,
          id: "task-" + t.title + "-" + t.date
        });
      }
    });

    state.exams.forEach(e => {
      const days = selyDays(e.date);

      if (days !== null && days >= 0 && days <= 2) {
        reminders.push({
          title: "¡Se acerca un examen! 📚",
          body: (e.subject || e.title || "Tienes un examen") +
            (days === 0 ? " es hoy." :
            days === 1 ? " es mañana." : " es en dos días."),
          id: "exam-" + (e.subject || e.title) + "-" + e.date
        });
      }
    });

    for (const reminder of reminders) {
      const key = "selyReminder-" + today + "-" + reminder.id;

      if (localStorage.getItem(key)) continue;

      await registration.showNotification(reminder.title, {
        body: reminder.body,
        icon: "./icons/icon-192.png"
      });

      localStorage.setItem(key, "sent");
    }

  } catch (error) {
    console.log("No se pudieron revisar los recordatorios:", error);
    }
}

function renderSelyDailySummary() {
  const today = dateKey(new Date());                    

  const pending = state.tasks.filter(t => !t.done);
  const completed = state.tasks.filter(t => t.done);

  const todayTasks = pending.filter(t => t.date === today);

  const upcomingExams = state.exams.filter(e => {
    const days = selyDays(e.date);
    return days !== null && days >= 0 && days <= 7;
  });

  const total = state.tasks.length;
  const progress = total
    ? Math.round(completed.length / total * 100)
    : 0;

  let greeting = "¡Vamos a por un nuevo día! 🤍";
  const hour = new Date().getHours();

  if (hour < 12) greeting = "¡Buenos días! 🌷";
  else if (hour < 19) greeting = "¡Buenas tardes! 💜";
  else greeting = "¡Buenas noches! 🌙";

  const greetingElement = document.getElementById("selyGreeting");
  const tasksElement = document.getElementById("selyTasks");
  const examsElement = document.getElementById("selyExams");
  const messageElement = document.getElementById("selyMessage");

  if (greetingElement) greetingElement.textContent = greeting;
  if (tasksElement) tasksElement.textContent = pending.length;
  if (examsElement) examsElement.textContent = upcomingExams.length;

  if (messageElement) {
    messageElement.textContent =
      "📚 " + todayTasks.length + " tareas para hoy · " +
      "📈 " + progress + "% de progreso";
  }
}
function renderAll(){
  updateProfile();
  renderHome();
  renderTasks();
  renderExams();
  renderProjects();
  renderCalendar();
  updateTheme();
  renderSelyDailySummary();
}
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

// ======================================
// CEREBRO LOCAL DE SELY
// ======================================

function selyNormalize(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function selyDate(date) {
  if (!date) return null;
  return new Date(date + "T12:00:00");
}

function selyDays(date) {
  const today = selyDate(dateKey(new Date()));
  const target = selyDate(date);

  if (!target || isNaN(target.getTime())) return null;

  return Math.round((target - today) / 86400000);
}

// ======================================
// RESUMEN DIARIO DE SELY
// ======================================


function generateSelyDailySummary() {
  

  const todayTasks = pending.filter(t => t.date === today);

  const upcomingExams = state.exams.filter(e => {
    const days = selyDays(e.date);
    return days !== null && days >= 0 && days <= 7;
  });

  const overdue = pending.filter(t => selyDays(t.date) < 0);

  const total = state.tasks.length;
  const progress = total
    ? Math.round(completed.length / total * 100)
    : 0;

  let greeting = "¡Vamos a por un nuevo día! 🤍";
  const hour = new Date().getHours();

  if (hour < 12) greeting = "¡Buenos días! 🌷";
  else if (hour < 19) greeting = "¡Buenas tardes! 💜";
  else greeting = "¡Buenas noches! 🌙";

  const priorityValue = { alta: 0, media: 1, baja: 2 };

  const recommended = [...pending].sort((a, b) => {
    const dayA = selyDays(a.date);
    const dayB = selyDays(b.date);

    if (dayA !== dayB) return (dayA ?? 9999) - (dayB ?? 9999);

    return (priorityValue[a.priority] ?? 1) -
      (priorityValue[b.priority] ?? 1);
  })[0];

  const recommendation = recommended
    ? "Te recomiendo comenzar por «" + recommended.title +
      "». Su entrega es " + niceDate(recommended.date) + "."
    : "¡No tienes tareas pendientes! Disfruta tu progreso. ✨";

  return {
    greeting,
    pending: pending.length,
    todayTasks: todayTasks.length,
    exams: upcomingExams.length,
    overdue: overdue.length,
    progress,
    recommendation
  };
}



 
function selyReply(message) {
  const text = selyNormalize(message);

  const pending = state.tasks.filter(t => !t.done);
  const completed = state.tasks.filter(t => t.done);

  const upcomingExams = state.exams
    .filter(e => selyDays(e.date) >= 0)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (
    text.includes("pendiente") ||
    text.includes("mis tareas") ||
    text.includes("tareas tengo")
  ) {
    if (!pending.length) {
      return "¡Qué bien! 🤍 No tienes tareas pendientes. ¡Disfruta ese avance!";
    }

    return "Tienes " + pending.length +
      " tareas pendientes:\n" +
      pending.map(t =>
        "• " + t.title + " — " + niceDate(t.date) +
        " (prioridad " + (t.priority || "media") + ")"
      ).join("\n");
  }

  if (
    text.includes("completad") ||
    text.includes("terminad") ||
    text.includes("hecho")
  ) {
    return completed.length
      ? "¡Mira todo lo que has conseguido! ✨\n" +
        completed.map(t => "• " + t.title).join("\n")
      : "Todavía no has completado tareas. ¡Puedes empezar con una pequeña! 🤍";
  }

  if (
    text.includes("examen") ||
    text.includes("evaluacion")
  ) {
    if (!upcomingExams.length) {
      return "No tienes próximos exámenes registrados. ¡Seguimos organizándonos! 📚";
    }

    return "Estos son tus próximos exámenes:\n" +
      upcomingExams.map(e =>
        "• " + e.title + " — " + niceDate(e.date) +
        (e.subject ? " (" + e.subject + ")" : "")
      ).join("\n");
  }

  if (
    text.includes("manana") ||
    text.includes("mañana")
  ) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const key = dateKey(tomorrow);

    const tasks = state.tasks.filter(t => t.date === key && !t.done);
    const exams = state.exams.filter(e => e.date === key);

    if (!tasks.length && !exams.length) {
      return "¡Tu día de mañana está despejado! 🌷 No tienes tareas pendientes ni exámenes registrados.";
    }

    return "Esto tienes para mañana:\n" +
      [...tasks.map(t => "📚 " + t.title),
       ...exams.map(e => "📝 " + e.title)].join("\n");
  }

  if (
    text.includes("progreso") ||
    text.includes("avance")
  ) {
    const total = state.tasks.length;
    const percent = total
      ? Math.round(completed.length / total * 100)
      : 0;

    return "Tu progreso actual es del " + percent +
      "% 🌸\nHas completado " + completed.length +
      " de " + total + " tareas.";
  }

  // TAREAS ATRASADAS
  if (
    text.includes("atrasada") ||
    text.includes("vencida") ||
    text.includes("retrasada")
  ) {
    const overdue = pending
      .filter(t => selyDays(t.date) < 0)
      .sort((a, b) => a.date.localeCompare(b.date));

    if (!overdue.length) {
      return "¡Buenas noticias! 🌷 No tienes tareas atrasadas.";
    }

    return "Estas tareas necesitan tu atención:\n" +
      overdue.map(t =>
        "• " + t.title + " — venció el " + niceDate(t.date)
      ).join("\n") +
      "\n\nTe recomiendo comenzar por la más antigua. 🤍";
  }

  // ACTIVIDADES DE HOY
  if (
    text.includes("hoy") ||
    text.includes("dia de hoy")
  ) {
    const today = dateKey(new Date());
    const todayTasks = pending.filter(t => t.date === today);
    const todayExams = state.exams.filter(e => e.date === today);

    if (!todayTasks.length && !todayExams.length) {
      return "¡Tu día está libre de actividades registradas! ✨ Puedes aprovechar para adelantar algo o descansar.";
    }

    return "Este es tu plan para hoy:\n" +
      [
        ...todayTasks.map(t => "📚 " + t.title),
        ...todayExams.map(e => "📝 " + e.title)
      ].join("\n") +
      "\n\n¡Vamos paso a paso! 💜";
  }

  // PLANIFICACIÓN SEMANAL
  if (
    text.includes("semana") ||
    text.includes("organiza mi dia") ||
    text.includes("organiza mi semana") ||
    text.includes("planifica")
  ) {
    const weekTasks = pending
      .filter(t => {
        const days = selyDays(t.date);
        return days !== null && days >= 0 && days <= 7;
      })
      .sort((a, b) => a.date.localeCompare(b.date));

    const weekExams = state.exams
      .filter(e => {
        const days = selyDays(e.date);
        return days !== null && days >= 0 && days <= 7;
      })
      .sort((a, b) => a.date.localeCompare(b.date));

    if (!weekTasks.length && !weekExams.length) {
      return "No tienes actividades registradas para los próximos siete días. 🌸";
    }

    return "Tu planificación para los próximos 7 días:\n" +
      [
        ...weekTasks.map(t =>
          "📚 " + t.title + " — " + niceDate(t.date)
        ),
        ...weekExams.map(e =>
          "📝 " + e.title + " — " + niceDate(e.date)
        )
      ].join("\n") +
      "\n\nTe recomiendo distribuir estas actividades durante la semana. 🤍";
  }

  // RECOMENDACIÓN DE LA SIGUIENTE TAREA
  if (
    text.includes("que hago primero") ||
    text.includes("por donde empiezo") ||
    text.includes("recomiend") ||
    text.includes("prioridad") ||
    text.includes("que debo hacer")
  ) {
    const priorityValue = { alta: 0, media: 1, baja: 2 };

    const ordered = [...pending].sort((a, b) => {
      const dayA = selyDays(a.date);
      const dayB = selyDays(b.date);

      const overdueA = dayA !== null && dayA < 0 ? 0 : 1;
      const overdueB = dayB !== null && dayB < 0 ? 0 : 1;

      if (overdueA !== overdueB) return overdueA - overdueB;
      if (dayA !== dayB) return (dayA ?? 9999) - (dayB ?? 9999);

      return (priorityValue[a.priority] ?? 1) -
        (priorityValue[b.priority] ?? 1);
    });

    if (!ordered.length) {
      return "¡No tienes tareas pendientes! 🥹 Disfruta tu progreso.";
    }

    const first = ordered[0];

    return "Mi recomendación es que comiences por:\n\n📚 " +
      first.title +
      "\n📅 Entrega: " + niceDate(first.date) +
      "\n⚡ Prioridad: " + (first.priority || "media") +
      "\n\nCuando termines, seguimos con la siguiente. ¡Tú puedes! 💜";
  }
  
  if (
    text.includes("hola") ||
    text.includes("buenos dias") ||
    text.includes("buenas tardes") ||
    text.includes("buenas noches")
  ) {
    return "¡Holaaa! 🤍 Me alegra acompañarte. Puedes preguntarme por tus tareas, exámenes y progreso.";
  }

  if (
    text.includes("ayuda") ||
    text.includes("que puedes hacer")
  ) {
    return "¡Puedo ayudarte a organizarte! 🐰\nPregúntame:\n• ¿Qué tareas tengo pendientes?\n• ¿Qué tengo para mañana?\n• ¿Cuáles son mis próximos exámenes?\n• ¿Cómo va mi progreso?";
  }

  return "Aún estoy aprendiendo a responder eso. 🤍 Por ahora puedo consultar tus tareas, exámenes y progreso. ¡Pregúntame algo de tu organización!";
}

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

// CONEXIÓN DEL CHAT DE SELY

const selyChat = document.getElementById("selyChat");
const openSelyChat = document.getElementById("openSelyChat");
const closeSelyChat = document.getElementById("closeSelyChat");

openSelyChat.addEventListener("click", () => {
  selyChat.hidden = false;
  selyChat.scrollIntoView({ behavior: "smooth", block: "center" });
  document.getElementById("selyChatInput").focus();
});

closeSelyChat.addEventListener("click", () => {
  selyChat.hidden = true;
});

const selyChatForm = document.getElementById("selyChatForm");
const selyChatInput = document.getElementById("selyChatInput");
const selyChatMessages = document.getElementById("selyChatMessages");

function addSelyMessage(message, sender) {
  const bubble = document.createElement("div");

  bubble.className = "sely-bubble " +
    (sender === "user" ? "sely-bubble-user" : "sely-bubble-bot");

  bubble.textContent = message;
  selyChatMessages.appendChild(bubble);
  selyChatMessages.scrollTop = selyChatMessages.scrollHeight;
}

selyChatForm.addEventListener("submit", event => {
  event.preventDefault();

  const message = selyChatInput.value.trim();
  if (!message) return;

  addSelyMessage(message, "user");
  selyChatInput.value = "";

  const answer = selyReply(message);

  addSelyMessage(answer, "bot");
});

document.querySelectorAll(".sely-suggestion").forEach(button => {
  button.addEventListener("click", () => {
    selyChatInput.value = button.textContent;
    selyChatForm.requestSubmit();
  });
});

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js")
      .catch(err => console.log("Service worker no disponible:", err));
  });
}
checkSelyReminders();
}

document.addEventListener("DOMContentLoaded", init);