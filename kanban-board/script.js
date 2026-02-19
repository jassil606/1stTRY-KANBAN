let boards = JSON.parse(localStorage.getItem("boards")) || [];
let activeBoard=null;

let draggedTask=null;
let sourceColumn=null;

let editing=false;
let editColumn=null;
let editTaskId=null;
let currentColumn=null;

let dragBoardIndex=null;

const board = document.getElementById("board");
const boardTitle = document.getElementById("boardTitle");
const boardList = document.getElementById("boardList");
const welcome = document.getElementById("welcome");

const modal = document.getElementById("modal");
const taskTitle = document.getElementById("taskTitle");
const taskDesc = document.getElementById("taskDesc");
const taskPriority = document.getElementById("taskPriority");
const taskDate = document.getElementById("taskDate");

const drawer = document.getElementById("drawer");
const drawerTitle = document.getElementById("drawerTitle");
const drawerDesc = document.getElementById("drawerDesc");
const drawerMeta = document.getElementById("drawerMeta");

/* INIT */
function init(){

boards = JSON.parse(localStorage.getItem("boards")) || [];

activeBoard = boards.length ? boards[0] : null;

renderBoards();
render();
}

/* THEME */
function setTheme(theme){

const themes={

indigo:["#1e293b","#312e81"],
blue:["#0f172a","#1e40af"],
green:["#052e16","#14532d"],
sunset:["#2b0a0a","#7c2d12"]

};

document.documentElement.style.setProperty("--bg1",themes[theme][0]);
document.documentElement.style.setProperty("--bg2",themes[theme][1]);
}

/* CREATE BOARD */
function createBoard(){

let name = prompt("Board name:");
if(!name) return;

name = name.trim();
if(name==="") return;

const newBoard={
id:Date.now(),
name,
columns:[
{id:"todo",name:"To Do",color:"#60a5fa",tasks:[]},
{id:"progress",name:"In Progress",color:"#f59e0b",tasks:[]},
{id:"done",name:"Done",color:"#22c55e",tasks:[]}
]
};

boards.push(newBoard);
activeBoard=newBoard;

saveAll();
renderBoards();   // FIRST
render();         // SECOND
}

/* RENDER */
function render(){

/* EMPTY STATE */
if(!activeBoard){

welcome.style.display="flex";
board.style.display="none";
boardTitle.innerText="No Board Selected";

board.innerHTML = `
<div style="opacity:.6;padding:40px;text-align:center;">
No boards yet.<br>
Click <b>+ Board</b> to create one.
</div>`;
return;
}

/* HAS BOARD */
welcome.style.display="none";
board.style.display="flex";

/* ORIGINAL CODE CONTINUES */
board.innerHTML="";
boardTitle.innerText=activeBoard.name;
boardTitle.ondblclick=()=>renameBoard(activeBoard.id);


activeBoard.columns.forEach(col => {

const column = document.createElement("div");
column.className = "column";

column.style.borderTop = "4px solid " + col.color;

column.innerHTML = `
<h3 class="column-title" ondblclick="renameColumn('${col.id}')">
${col.name}
<div>
<button onclick="openModal('${col.id}')">+</button>
<button onclick="deleteColumn('${col.id}')">🗑</button>
</div>
</h3>

<div class="task-list" id="${col.id}" style="min-height:250px;"></div>
`;

board.appendChild(column);

const list=document.getElementById(col.id);

list.addEventListener("dragover",e=>e.preventDefault());
list.addEventListener("drop",(e)=>{
e.preventDefault();
moveTask(col.id);
});

col.tasks.forEach(task=>{
createTask(task,col.id);
});

});

saveAll();
}

/* TASK */
function createTask(task,columnId){

const list=document.getElementById(columnId);

const div=document.createElement("div");
div.className="task "+task.priority;
div.draggable=true;

div.innerHTML=`
<strong>${task.title}</strong>
<div>${task.date || ""}</div>

<div class="label">${task.priority}</div>

<div class="task-preview">
${task.desc ? task.desc.substring(0,60) + "..." : ""}
</div>



<div class="task-actions">
<button onclick="editTask('${columnId}',${task.id})">✏️</button>
<button onclick="deleteTask('${columnId}',${task.id})">🗑</button>
</div>
`;

div.addEventListener("click",()=>openDrawer(task));

div.addEventListener("dragstart",(e)=>{
draggedTask = task.id;
sourceColumn = columnId;
e.dataTransfer.setData("text/plain", task.id);
});

/* ADD THIS */
div.addEventListener("dragend",()=>{
draggedTask=null;
sourceColumn=null;
});

list.appendChild(div);
}

/* DELETE */
function deleteTask(column,id){

if(!confirm("Delete this task?")) return;

const col=activeBoard.columns.find(c=>c.id===column);
col.tasks=col.tasks.filter(t=>t.id!==id);

render();
}

/* EDIT */
function editTask(column,id){

editing=true;
editColumn=column;
editTaskId=id;

const col=activeBoard.columns.find(c=>c.id===column);
const task=col.tasks.find(t=>t.id===id);

taskTitle.value=task.title;
taskDesc.value=task.desc || "";
taskPriority.value=task.priority;
taskDate.value=task.date || "";

modal.style.display="flex";
}

/* SAVE */
function saveTask(){

const title=taskTitle.value.trim();
if(!title) return;

if(editing){

const col=activeBoard.columns.find(c=>c.id===editColumn);
const task=col.tasks.find(t=>t.id===editTaskId);

task.title=title;
task.desc=taskDesc.value;
task.priority=taskPriority.value;
task.date=taskDate.value;

editing=false;

}else{

const col=activeBoard.columns.find(c=>c.id===currentColumn);

col.tasks.push({
id:Date.now(),
title,
desc:taskDesc.value,
priority:taskPriority.value,
date:taskDate.value
});
}

closeModal();
render();
}

/* MODAL */
function openModal(col){
currentColumn=col;
modal.style.display="flex";
}

function closeModal(){
modal.style.display="none";
editing=false;

taskTitle.value="";
taskDesc.value="";
taskDate.value="";
}

/* FLIP DRAG */
function moveTask(targetColumn){

if(!draggedTask) return;

const source = activeBoard.columns.find(c=>c.id===sourceColumn);
const target = activeBoard.columns.find(c=>c.id===targetColumn);

const taskIndex = source.tasks.findIndex(t=>t.id===draggedTask);
if(taskIndex === -1) return;

const task = source.tasks.splice(taskIndex,1)[0];
target.tasks.push(task);

draggedTask=null;

render();
}

/* DRAWER */
function openDrawer(task){

drawer.classList.add("open");

drawerTitle.innerText=task.title;
drawerDesc.innerText=task.desc || "No description";

drawerMeta.innerHTML=`
Priority: ${task.priority}<br>
Date: ${task.date || "None"}
`;
}

function closeDrawer(){
drawer.classList.remove("open");
}

/* BOARD LIST + DRAG SORT */
function renderBoards(){

boardList.innerHTML="";

boards.forEach(b=>{

const div=document.createElement("div");
div.className="board-item";

if(activeBoard && activeBoard.id===b.id){
div.classList.add("active-board");
}

div.innerHTML=`
<span>${b.name}</span>
<div class="board-actions">
<button onclick="renameBoard(${b.id})">✏️</button>
<button onclick="deleteBoard(${b.id})">🗑</button>
</div>
`;

div.onclick=(e)=>{
if(e.target.tagName==="BUTTON") return;

activeBoard = b;

render();   // render first
saveAll();
};

boardList.appendChild(div);

});
}

/* STORAGE */
function saveAll(){
localStorage.setItem("boards",JSON.stringify(boards));
}

/* RESET */
function resetWorkspace(){

if(!confirm("Reset ALL boards?")) return;

localStorage.clear();
location.reload();
}

/* DARK MODE */
function toggleTheme(){
document.body.classList.toggle("dark");
}

/* CSV */
function exportCSV(){

let rows=["Title,Column,Date"];

activeBoard.columns.forEach(col=>{
col.tasks.forEach(t=>{
rows.push(`${t.title},${col.name},${t.date || ""}`);
});
});

const blob=new Blob([rows.join("\n")],{type:"text/csv"});
const url=URL.createObjectURL(blob);

const a=document.createElement("a");
a.href=url;
a.download="kanban.csv";
a.click();
}

function renameBoard(id){

let board=boards.find(b=>b.id===id);

let newName=prompt("Rename board:",board.name);

if(!newName) return;

board.name=newName;

saveAll();
renderBoards();
render();
}

function deleteBoard(id){

// allow deleting last board

boards = boards.filter(b=>b.id!==id);

activeBoard = boards[0] || null;

saveAll();
renderBoards();

if(activeBoard){
render();
}else{
board.innerHTML = `
<div style="opacity:.6;padding:40px;text-align:center;">
No boards left.<br>
Create a new board.
</div>`;
}
}

function deleteColumn(id){

if(activeBoard.columns.length <= 1){
alert("You must keep at least one column.");
return;
}

if(!confirm("Delete this column and all tasks?")) return;

activeBoard.columns =
activeBoard.columns.filter(c=>c.id!==id);

render();
}

function renameColumn(id){

const col = activeBoard.columns.find(c=>c.id===id);
if(!col) return;

let newName = prompt("Rename column:", col.name);
if(!newName) return;

col.name = newName;

saveAll();
render();
}
