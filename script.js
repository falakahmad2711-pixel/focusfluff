
// Basic UI: loader, navigation, sections fade, mascot glow, and functionality for Pomodoro, ToDo and Timetable.
// Loader hide
window.addEventListener('load', ()=>{
  const loader = document.getElementById('loader');
  setTimeout(()=>{ loader.style.display='none'; document.querySelector('.section.home') }, 700);
});

// Navigation smooth fade
const links = document.querySelectorAll('.nav-link');
const sections = document.querySelectorAll('.section');
function showSection(id){
  sections.forEach(s=>{ if(s.id===id){ s.classList.add('active') } else { s.classList.remove('active') } });
  links.forEach(l=>{ l.classList.toggle('active', l.dataset.target===id) });
  // scroll to top of page area
  window.scrollTo({top:0,behavior:'smooth'});
}
// attach nav
links.forEach(l=>{
  l.addEventListener('click', (e)=>{
    e.preventDefault();
    showSection(l.dataset.target);
  });
});
// default
showSection('home');

// Mascot hover subtle transform (no spin)
const mascot = document.querySelector('.mascot');
mascot.addEventListener('mouseenter', ()=>mascot.style.transform='translateY(-3px)');
mascot.addEventListener('mouseleave', ()=>mascot.style.transform='none');

// --- Pomodoro ---
let timerInterval = null;
let remaining = 25*60;
let currentType = 'focus';
let sessionsDone = parseInt(localStorage.getItem('ff_sessions')||'0',10) || 0;

const display = document.getElementById('timer-display');
const startBtn = document.getElementById('start-btn');
const pauseBtn = document.getElementById('pause-btn');
const resetBtn = document.getElementById('reset-btn');
const sessionsEl = document.getElementById('sessions');
const modeButtons = document.querySelectorAll('.mode');

function formatTime(sec){
  const m = Math.floor(sec/60).toString().padStart(2,'0');
  const s = (sec%60).toString().padStart(2,'0');
  return `${m}:${s}`;
}

function setMode(btn){
  modeButtons.forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  const mins = parseInt(btn.dataset.min,10);
  currentType = btn.dataset.type;
  remaining = mins*60;
  display.textContent = formatTime(remaining);
  pauseBtn.disabled = true;
  startBtn.disabled = false;
  clearInterval(timerInterval);
}

modeButtons.forEach(b=>{
  b.addEventListener('click', ()=> setMode(b));
});
sessionsEl.textContent = sessionsDone;

// Start/pause/reset logic
startBtn.addEventListener('click', ()=>{
  startBtn.disabled = true;
  pauseBtn.disabled = false;
  timerInterval = setInterval(()=>{
    remaining--;
    display.textContent = formatTime(remaining);
    if(remaining<=0){ clearInterval(timerInterval); onTimerEnd(); }
  },1000);
});

pauseBtn.addEventListener('click', ()=>{
  clearInterval(timerInterval);
  startBtn.disabled = false;
  pauseBtn.disabled = true;
});

resetBtn.addEventListener('click', ()=>{
  clearInterval(timerInterval);
  // reset to mode value
  const active = document.querySelector('.mode.active');
  const mins = parseInt(active.dataset.min,10);
  remaining = mins*60;
  display.textContent = formatTime(remaining);
  startBtn.disabled = false;
  pauseBtn.disabled = true;
});

function onTimerEnd(){
  // gentle chime via WebAudio
  try{
    const ctx = new (window.AudioContext||window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type='sine'; o.frequency.value=880;
    g.gain.value=0.0001;
    o.connect(g); g.connect(ctx.destination);
    o.start();
    const now = ctx.currentTime;
    g.gain.exponentialRampToValueAtTime(0.12, now+0.02);
    o.frequency.exponentialRampToValueAtTime(660, now+0.18);
    g.gain.exponentialRampToValueAtTime(0.0001, now+1.2);
    o.stop(now+1.3);
  }catch(e){ console.log('audio fail',e) }
  // increment session only if focus session ended
  if(currentType==='focus'){ sessionsDone++; localStorage.setItem('ff_sessions', sessionsDone); sessionsEl.textContent = sessionsDone; }
  startBtn.disabled = false;
  pauseBtn.disabled = true;
}

// --- ToDo ---
const todoForm = document.getElementById('todo-form');
const todoInput = document.getElementById('todo-input');
const todoList = document.getElementById('todo-list');

let todos = JSON.parse(localStorage.getItem('ff_todos')||'[]');
function saveTodos(){ localStorage.setItem('ff_todos', JSON.stringify(todos)); }
function renderTodos(){
  todoList.innerHTML='';
  todos.forEach((t,idx)=>{
    const li = document.createElement('li'); li.className='todo-item'+(t.done? ' done':''); 
    const chk = document.createElement('input'); chk.type='checkbox'; chk.checked = t.done;
    chk.addEventListener('change', ()=>{ t.done=!t.done; saveTodos(); renderTodos(); });
    const span = document.createElement('div'); span.className='task'; span.textContent = t.text;
    const del = document.createElement('button'); del.className='btn'; del.textContent='Delete'; del.addEventListener('click', ()=>{ todos.splice(idx,1); saveTodos(); renderTodos(); });
    li.appendChild(chk); li.appendChild(span); li.appendChild(del);
    todoList.appendChild(li);
  });
}
todoForm.addEventListener('submit', (e)=>{ e.preventDefault(); const v = todoInput.value.trim(); if(!v) return; todos.push({text:v,done:false}); todoInput.value=''; saveTodos(); renderTodos(); });
document.getElementById('clear-done').addEventListener('click', ()=>{ todos = todos.filter(t=>!t.done); saveTodos(); renderTodos(); });
document.getElementById('clear-all').addEventListener('click', ()=>{ todos = []; saveTodos(); renderTodos(); });
renderTodos();

// --- Timetable ---
const ttGrid = document.getElementById('timetable-grid');
const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const slots = ['Morning','Noon','Afternoon','Evening','Night','Late'];
let tt = JSON.parse(localStorage.getItem('ff_tt')||'{}');

function buildTimetable(){
  ttGrid.innerHTML='';
  // headings
  days.forEach((d,i)=>{
    const head = document.createElement('div'); head.className='tt-cell'; head.textContent = d; head.style.fontWeight='700'; ttGrid.appendChild(head);
    // create cells per day - here we stack slots vertically per column by grouping: to keep simple we add 6 columns each cell per day+slot collapsed list
  });
  // simple grid: 6 columns x 6 rows => we'll render 36 editable cells
  for(let r=0;r<6;r++){
    for(let c=0;c<6;c++){
      const key = `cell_${r}_${c}`;
      const val = tt[key] || '';
      const cell = document.createElement('div'); cell.className='tt-cell'; cell.contentEditable='true'; cell.dataset.key=key; cell.textContent = val;
      cell.addEventListener('input', ()=>{ tt[cell.dataset.key] = cell.textContent; localStorage.setItem('ff_tt', JSON.stringify(tt)); });
      ttGrid.appendChild(cell);
    }
  }
}
document.getElementById('reset-tt').addEventListener('click', ()=>{ tt={}; localStorage.setItem('ff_tt', JSON.stringify(tt)); buildTimetable(); });
buildTimetable();

// Hide loader after content ready
setTimeout(()=>{ const l = document.getElementById('loader'); if(l) l.style.display='none'; }, 1200);

// Soft fade section change when nav links clicked - already handled by showSection above by toggling .active
