const $=id=>document.getElementById(id);
const COLORS={英語:"#91a9c5",数学:"#c9a77b",日本史:"#a0b494",国語:"#b59bb7",共テ:"#c1b58b",その他:"#999"};
const KEY="study-planner-v1";
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};
let db=load(), currentDay=today(), filter="all", activeTab="plan", weekOffset=0;
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{days:{},goal:10}}catch{return {days:{},goal:10}}}
function save(){localStorage.setItem(KEY,JSON.stringify(db))}
function dayData(date=currentDay){if(!db.days[date])db.days[date]={tasks:[],memo:""};return db.days[date]}
function tasks(){return dayData().tasks}
function mins(t){const [h,m]=t.split(":").map(Number);return h*60+m}
function duration(t){return Math.max(0,mins(t.end)-mins(t.start))}
function fmt(n){return `${Math.floor(n/60)}h ${String(n%60).padStart(2,"0")}m`}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function dateObj(s){const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d)}
function dateStr(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`}
function weekStart(){const d=dateObj(currentDay);d.setDate(d.getDate()-((d.getDay()+6)%7)+weekOffset*7);return d}
function weekDates(){const start=weekStart();return Array.from({length:7},(_,i)=>{const d=new Date(start);d.setDate(start.getDate()+i);return dateStr(d)})}
function render(){
 const ts=tasks(), planned=ts.reduce((a,t)=>a+duration(t),0), done=ts.filter(t=>t.done), doneMin=done.reduce((a,t)=>a+duration(t),0), pct=ts.length?Math.round(done.length/ts.length*100):0;
 $("day").value=currentDay;$("planned").textContent=fmt(planned);$("completedTime").textContent=fmt(doneMin);$("percent").textContent=pct+"%";$("barFill").style.width=pct+"%";$("count").textContent=`${done.length} / ${ts.length} 完了`;$("remaining").textContent=`残り ${ts.length-done.length} 件`;
 $("goal").value=db.goal||10;$("goalValue").textContent=db.goal||10;$("memo").value=dayData().memo||"";
 const list=ts.filter(t=>filter==="all"||(filter==="done"?t.done:!t.done));
 $("taskList").innerHTML=list.length?list.map(t=>`<article class="task ${t.done?"done":""}"><div class="task-top"><span>${esc(t.start)} — ${esc(t.end)}</span><span>${t.done?"COMPLETE":"PLANNED"}</span></div><div class="task-main"><div class="task-info"><div class="subject" style="color:${COLORS[t.subject]||"#c6b99b"}">${esc(t.subject)}</div><div class="task-name">${esc(t.name)}</div><div class="duration">${Math.floor(duration(t)/60)}時間${duration(t)%60}分</div></div><button class="check" data-check="${t.id}" aria-label="完了切り替え">${t.done?"✓":"○"}</button><button class="delete" data-delete="${t.id}" aria-label="削除">×</button></div></article>`).join(""):`<p class="muted">予定がありません。「予定追加」から登録してください。</p>`;
 $("reportPlanned").textContent=fmt(planned);$("reportDone").textContent=fmt(doneMin);$("reportLeft").textContent=(ts.length-done.length)+"件";
 $("subjectStats").innerHTML=Object.keys(COLORS).map(s=>{const n=done.filter(t=>t.subject===s).reduce((a,t)=>a+duration(t),0);return `<div class="subject-row"><div class="line"><span>${s}</span><strong>${fmt(n)}</strong></div><div class="mini-bar"><div style="width:${doneMin?n/doneMin*100:0}%;background:${COLORS[s]}"></div></div></div>`}).join("");
 document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===activeTab));
 $("planView").classList.toggle("hidden",activeTab!=="plan");$("weekView").classList.toggle("hidden",activeTab!=="week");$("analysisView").classList.toggle("hidden",activeTab!=="analysis");
 document.querySelectorAll(".filter").forEach(b=>b.classList.toggle("active",b.dataset.filter===filter));
 renderWeek();
}
function renderWeek(){
 const dates=weekDates(), first=dateObj(dates[0]), last=dateObj(dates[6]);
 $("weekLabel").textContent=`${first.getFullYear()}/${first.getMonth()+1}/${first.getDate()} — ${last.getMonth()+1}/${last.getDate()}`;
 let p=0,d=0,all=0,finished=0;
 $("weekGrid").innerHTML=dates.map((date,i)=>{const data=dayData(date),ts=data.tasks||[],pm=ts.reduce((a,t)=>a+duration(t),0),dm=ts.filter(t=>t.done).reduce((a,t)=>a+duration(t),0),dn=ts.filter(t=>t.done).length;p+=pm;d+=dm;all+=ts.length;finished+=dn;const dt=dateObj(date);const names=["月","火","水","木","金","土","日"];return `<button class="day-card ${date===currentDay?"selected":""} ${date===today()?"today":""}" data-day="${date}"><div class="day-name">${names[i]}曜日</div><div class="day-date">${dt.getMonth()+1}/${dt.getDate()}</div><div class="day-count">${dn}/${ts.length} タスク完了 · ${fmt(dm)}</div><div class="day-meter"><div style="width:${ts.length?dn/ts.length*100:0}%"></div></div></button>`}).join("");
 $("weekPlanned").textContent=fmt(p);$("weekDone").textContent=fmt(d);$("weekRate").textContent=all?Math.round(finished/all*100)+"%":"0%";
}
$("weekGrid").addEventListener("click",e=>{const b=e.target.closest("[data-day]");if(b){currentDay=b.dataset.day;activeTab="plan";filter="all";render()}});
$("prevWeek").onclick=()=>{weekOffset--;renderWeek()};
$("nextWeek").onclick=()=>{weekOffset++;renderWeek()};
$("copyWeekBtn").onclick=()=>{const dates=weekDates();const next=dates.map(s=>{const d=dateObj(s);d.setDate(d.getDate()+7);return dateStr(d)});const has=next.some(s=>(db.days[s]?.tasks||[]).length);if(has&&!confirm("次週には既に予定があります。一部重複する可能性があります。続けますか？"))return;dates.forEach((s,i)=>{const source=db.days[s]?.tasks||[];const dest=dayData(next[i]);dest.tasks=source.map(t=>({...t,id:Date.now()+Math.random(),done:false}));});save();alert("次週に予定をコピーしました。");weekOffset++;render()});
$("day").value=currentDay;$("day").addEventListener("change",e=>{currentDay=e.target.value||today();weekOffset=0;render()});
$("addBtn").onclick=()=>{$("taskForm").classList.toggle("hidden")};$("cancelBtn").onclick=()=>$("taskForm").classList.add("hidden");
$("taskForm").addEventListener("submit",e=>{e.preventDefault();const start=$("start").value,end=$("end").value,name=$("taskName").value.trim();if(!name||!start||!end||mins(end)<=mins(start)){alert("終了時刻は開始時刻より後に設定してください。");return}const ts=tasks();ts.push({id:Date.now(),start,end,subject:$("subject").value,name,done:false});ts.sort((a,b)=>mins(a.start)-mins(b.start));save();$("taskName").value="";$("taskForm").classList.add("hidden");render()});
$("taskList").addEventListener("click",e=>{const c=e.target.closest("[data-check]"),d=e.target.closest("[data-delete]");if(c){const t=tasks().find(x=>x.id===Number(c.dataset.check));if(t)t.done=!t.done;save();render()}if(d){if(confirm("この予定を削除しますか？")){dayData().tasks=tasks().filter(x=>x.id!==Number(d.dataset.delete));save();render()}}});
document.querySelectorAll(".filter").forEach(b=>b.onclick=()=>{filter=b.dataset.filter;render()});
document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>{activeTab=b.dataset.tab;render()});
$("goal").oninput=e=>{$("goalValue").textContent=e.target.value;db.goal=Number(e.target.value);save()};
$("memo").oninput=e=>{dayData().memo=e.target.value;save()};
if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});
render();