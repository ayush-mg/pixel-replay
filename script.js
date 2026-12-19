"use strict";
document.addEventListener("DOMContentLoaded",()=>{
const storagekey="pixelreplaystate";
const palette=["#111216","#f7f4ec","#2563eb","#f43f5e","#eab308","#10b981","#f97316","#8b5cf6","#06b6d4","#ec4899","#84cc16","#64748b"];
const traillayer=document.getElementById("traillayer");
const pixelgrid=document.getElementById("pixelgrid");
const gridframe=document.getElementById("gridframe");
const swatchesel=document.getElementById("swatches");
const colorpicker=document.getElementById("colorpicker");
const hexreadout=document.getElementById("hexreadout");
const toolbtns=document.querySelectorAll(".toolbtn");
const speedbtns=document.querySelectorAll(".speedbtn");
const btnundo=document.getElementById("btnundo");
const btnredo=document.getElementById("btnredo");
const btnclear=document.getElementById("btnclear");
const btnexport=document.getElementById("btnexport");
const btnreplay=document.getElementById("btnreplay");
const btnstage=document.getElementById("btnstage");
const undostat=document.getElementById("undostat");
const redostat=document.getElementById("redostat");
const logstat=document.getElementById("logstat");
const statusline=document.getElementById("statusline");
const replaybar=document.getElementById("replaybar");
const replaylabel=document.getElementById("replaylabel");
const replayfill=document.getElementById("replayfill");
let board=new Array(256).fill("");
let undostack=[];
let redostack=[];
let replaylog=[];
let activetool="brush";
let activecolor="#2563eb";
let isdrawing=false;
let strokemap=new Map();
let isreplaying=false;
let replayspeed=1;
let replayindex=0;
let replaytimer=null;
let lasttrail=0;
const cells=[];
for(let i=0;i<256;i++){
const cell=document.createElement("div");
cell.className="cell";
cell.dataset.index=String(i);
cell.setAttribute("role","gridcell");
pixelgrid.appendChild(cell);
cells.push(cell);
}
palette.forEach((hex)=>{
const btn=document.createElement("button");
btn.type="button";
btn.className="swatch"+(hex===activecolor?" active":"");
btn.style.backgroundColor=hex;
btn.dataset.color=hex;
btn.setAttribute("aria-label","Color "+hex);
swatchesel.appendChild(btn);
});
function savestate(){
try{
localStorage.setItem(storagekey,JSON.stringify({board,undostack,redostack,replaylog}));
}catch{
setstatus("Local storage limit reached.");
}
}
function loadstate(){
try{
const raw=localStorage.getItem(storagekey);
if(!raw)return;
const data=JSON.parse(raw);
if(Array.isArray(data.board)&&data.board.length===256)board=data.board;
if(Array.isArray(data.undostack))undostack=data.undostack;
if(Array.isArray(data.redostack))redostack=data.redostack;
if(Array.isArray(data.replaylog))replaylog=data.replaylog;
}catch{
board=new Array(256).fill("");
}
}
function renderboard(){
for(let i=0;i<256;i++){
cells[i].style.backgroundColor=board[i]||"";
}
}
function setstatus(msg){
statusline.textContent=msg;
}
function updatestats(){
undostat.textContent="Undo: "+undostack.length;
redostat.textContent="Redo: "+redostack.length;
logstat.textContent="Log: "+replaylog.length;
btnundo.disabled=isreplaying||undostack.length===0;
btnredo.disabled=isreplaying||redostack.length===0;
btnreplay.disabled=isreplaying||replaylog.length===0;
btnexport.disabled=isreplaying;
toolbtns.forEach((b)=>{
b.disabled=isreplaying;
});
}
function settool(tool){
activetool=tool;
toolbtns.forEach((b)=>{
b.classList.toggle("active",b.dataset.tool===tool);
});
setstatus("Tool: "+tool);
}
function setcolor(hex){
activecolor=hex.toLowerCase();
colorpicker.value=activecolor;
hexreadout.textContent=activecolor;
swatchesel.querySelectorAll(".swatch").forEach((s)=>{
s.classList.toggle("active",s.dataset.color===activecolor);
});
if(activetool==="eraser")settool("brush");
}
function spawnshards(x,y,color){
const col=color||"#9aa3b2";
for(let i=0;i<4;i++){
const s=document.createElement("span");
s.className="shard";
s.style.left=x+"px";
s.style.top=y+"px";
s.style.backgroundColor=col;
s.style.setProperty("--tx",(Math.random()*34-17).toFixed(0)+"px");
s.style.setProperty("--ty",(Math.random()*34-17).toFixed(0)+"px");
traillayer.appendChild(s);
setTimeout(()=>s.remove(),460);
}
}
function spawntrail(x,y){
const now=performance.now();
if(now-lasttrail<28)return;
lasttrail=now;
const dot=document.createElement("span");
dot.className="traildot";
dot.style.left=x+"px";
dot.style.top=y+"px";
dot.style.backgroundColor=activetool==="eraser"?"#9aa3b2":activecolor;
traillayer.appendChild(dot);
setTimeout(()=>dot.remove(),560);
}
function paintcell(idx,color){
if(idx<0||idx>=256)return;
if(!strokemap.has(idx)){
if(board[idx]===color)return;
strokemap.set(idx,{idx,prev:board[idx],next:color});
}else{
strokemap.get(idx).next=color;
}
board[idx]=color;
cells[idx].style.backgroundColor=color||"";
}
function recordaction(action){
undostack.push(action);
redostack=[];
for(let i=0;i<action.changes.length;i++){
const ch=action.changes[i];
replaylog.push({idx:ch.idx,color:ch.next});
}
savestate();
updatestats();
}
function finishstroke(){
if(!isdrawing)return;
isdrawing=false;
const changes=[];
strokemap.forEach((ch)=>{
if(ch.prev!==ch.next)changes.push(ch);
});
strokemap.clear();
if(changes.length>0){
recordaction({type:"stroke",changes});
setstatus("Painted "+changes.length+" pixel"+(changes.length>1?"s":"")+".");
}
}
function floodfill(startidx,targetcolor,replacementcolor){
if(targetcolor===replacementcolor)return;
const queue=[startidx];
const visited=new Set([startidx]);
const changes=[];
while(queue.length>0){
const idx=queue.shift();
if(board[idx]!==targetcolor)continue;
changes.push({idx,prev:board[idx],next:replacementcolor});
board[idx]=replacementcolor;
cells[idx].style.backgroundColor=replacementcolor||"";
const row=Math.floor(idx/16);
const col=idx%16;
const neighbors=[];
if(col>0)neighbors.push(idx-1);
if(col<15)neighbors.push(idx+1);
if(row>0)neighbors.push(idx-16);
if(row<15)neighbors.push(idx+16);
for(let i=0;i<neighbors.length;i++){
const n=neighbors[i];
if(!visited.has(n)&&board[n]===targetcolor){
visited.add(n);
queue.push(n);
}
}
}
if(changes.length>0){
recordaction({type:"fill",changes});
setstatus("Filled "+changes.length+" pixels.");
}
}
function undo(){
if(isreplaying||undostack.length===0)return;
const action=undostack.pop();
for(let i=action.changes.length-1;i>=0;i--){
const ch=action.changes[i];
board[ch.idx]=ch.prev;
cells[ch.idx].style.backgroundColor=ch.prev||"";
}
redostack.push(action);
savestate();
updatestats();
setstatus("Undid "+action.changes.length+" pixel edit.");
}
function redo(){
if(isreplaying||redostack.length===0)return;
const action=redostack.pop();
for(let i=0;i<action.changes.length;i++){
const ch=action.changes[i];
board[ch.idx]=ch.next;
cells[ch.idx].style.backgroundColor=ch.next||"";
}
undostack.push(action);
savestate();
updatestats();
setstatus("Redid "+action.changes.length+" pixel edit.");
}
function stopreplay(){
if(!isreplaying)return;
clearTimeout(replaytimer);
replaytimer=null;
isreplaying=false;
pixelgrid.classList.remove("locked");
replaybar.hidden=true;
renderboard();
updatestats();
}
function stepreplay(){
if(!isreplaying)return;
if(replayindex>=replaylog.length){
stopreplay();
setstatus("Replay finished.");
return;
}
const item=replaylog[replayindex];
if(item.clear){
for(let i=0;i<256;i++){
cells[i].style.backgroundColor="";
}
}else{
cells[item.idx].style.backgroundColor=item.color||"";
}
replayindex++;
const pct=Math.round((replayindex/replaylog.length)*100);
replaylabel.textContent="REPLAYING "+replayindex+" / "+replaylog.length+" ("+replayspeed+"x)";
replayfill.style.width=pct+"%";
replaytimer=setTimeout(stepreplay,Math.max(12,Math.round(64/replayspeed)));
}
function startreplay(){
if(isreplaying||replaylog.length===0)return;
isreplaying=true;
replayindex=0;
pixelgrid.classList.add("locked");
replaybar.hidden=false;
replayfill.style.width="0%";
for(let i=0;i<256;i++){
cells[i].style.backgroundColor="";
}
updatestats();
setstatus("Replaying at "+replayspeed+"x...");
stepreplay();
}
function clearboard(){
if(isreplaying){
stopreplay();
}
const changes=[];
for(let i=0;i<256;i++){
if(board[i]!==""){
changes.push({idx:i,prev:board[i],next:""});
board[i]="";
cells[i].style.backgroundColor="";
}
}
if(changes.length>0){
undostack.push({type:"clear",changes});
redostack=[];
replaylog.push({clear:true});
savestate();
}
updatestats();
setstatus("Board cleared.");
}
function exportpng(){
const canvas=document.createElement("canvas");
canvas.width=512;
canvas.height=512;
const ctx=canvas.getContext("2d");
ctx.fillStyle="#f7f4ec";
ctx.fillRect(0,0,512,512);
for(let i=0;i<256;i++){
if(!board[i])continue;
const x=(i%16)*32;
const y=Math.floor(i/16)*32;
ctx.fillStyle=board[i];
ctx.fillRect(x,y,32,32);
}
const link=document.createElement("a");
link.download="pixelreplay.png";
link.href=canvas.toDataURL("image/png");
link.click();
setstatus("Exported pixelreplay.png (512x512).");
}
pixelgrid.addEventListener("pointerdown",(e)=>{
if(isreplaying)return;
const cell=e.target.closest(".cell");
if(!cell)return;
e.preventDefault();
const idx=Number(cell.dataset.index);
const ink=activetool==="eraser"?"":activecolor;
if(activetool==="bucket"){
floodfill(idx,board[idx],ink);
spawnshards(e.clientX,e.clientY,ink);
return;
}
isdrawing=true;
strokemap.clear();
paintcell(idx,ink);
spawnshards(e.clientX,e.clientY,ink);
});
pixelgrid.addEventListener("pointermove",(e)=>{
spawntrail(e.clientX,e.clientY);
if(!isdrawing||isreplaying)return;
const el=document.elementFromPoint(e.clientX,e.clientY);
if(!el)return;
const cell=el.closest(".cell");
if(!cell||!pixelgrid.contains(cell))return;
const idx=Number(cell.dataset.index);
const ink=activetool==="eraser"?"":activecolor;
paintcell(idx,ink);
});
window.addEventListener("pointerup",finishstroke);
window.addEventListener("pointercancel",finishstroke);
swatchesel.addEventListener("click",(e)=>{
const btn=e.target.closest(".swatch");
if(!btn)return;
setcolor(btn.dataset.color);
});
colorpicker.addEventListener("input",(e)=>{
setcolor(e.target.value);
});
toolbtns.forEach((btn)=>{
btn.addEventListener("click",()=>settool(btn.dataset.tool));
});
speedbtns.forEach((btn)=>{
btn.addEventListener("click",()=>{
replayspeed=Number(btn.dataset.speed);
speedbtns.forEach((b)=>{
const active=b===btn;
b.classList.toggle("active",active);
b.setAttribute("aria-checked",String(active));
});
if(isreplaying){
setstatus("Replay speed switched to "+replayspeed+"x.");
}
});
});
btnundo.addEventListener("click",undo);
btnredo.addEventListener("click",redo);
btnclear.addEventListener("click",clearboard);
btnexport.addEventListener("click",exportpng);
btnreplay.addEventListener("click",startreplay);
btnstage.addEventListener("click",()=>{
const on=gridframe.classList.toggle("isometric");
btnstage.setAttribute("aria-pressed",String(on));
});
window.addEventListener("keydown",(e)=>{
if((e.ctrlKey||e.metaKey)&&!e.altKey){
const key=e.key.toLowerCase();
if(key==="z"&&!e.shiftKey){
e.preventDefault();
undo();
return;
}
if(key==="y"||(key==="z"&&e.shiftKey)){
e.preventDefault();
redo();
return;
}
}
if(e.target.tagName==="INPUT")return;
const k=e.key.toLowerCase();
if(k==="b")settool("brush");
else if(k==="g")settool("bucket");
else if(k==="e")settool("eraser");
});
loadstate();
renderboard();
updatestats();
});
