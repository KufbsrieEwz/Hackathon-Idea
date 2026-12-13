(()=>{
const MAX=3,$=id=>document.getElementById(id);
const key=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const list=[...(window.PUZZLES||[])].sort((a,b)=>a.date.localeCompare(b.date));
const today=key(new Date());
const past=list.filter(p=>p.date<=today);
const p=past[past.length-1];
if(!p){$("lead").textContent="No puzzle yet. Check back soon.";$("actions").hidden=true;return}
const num=list.indexOf(p)+1;

// same shuffle for every player on a given day
let seed=[...p.date].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
const rand=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296;
const pics=[p.ai,...p.real];
for(let i=pics.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[pics[i],pics[j]]=[pics[j],pics[i]]}
const answer=pics.indexOf(p.ai);

const load=()=>{try{return JSON.parse(localStorage.getItem("spotai"))||{}}catch{return{}}};
const data=load();data.games=data.games||{};
const g=data.games[p.date]||(data.games[p.date]={picks:[],done:false,won:false});
const save=()=>{try{localStorage.setItem("spotai",JSON.stringify(data))}catch{}};
let sel=null,view=0;

$("meta").innerHTML="No. "+num+"<br>"+new Date(p.date+"T12:00").toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"});
const reals=pics.length-1;
$("lead").textContent=reals+" of these are real photos. One was made by AI. You get "+MAX+" guesses.";
const cols=pics.length<=4?2:pics.length<=9?3:4;
$("grid").style.gridTemplateColumns="repeat("+cols+",1fr)";

const cells=pics.map((src,i)=>{
  const b=document.createElement("button");b.className="cell";
  b.onclick=()=>{if(g.done||g.picks.includes(i)){open(i);return}sel=i;$("msg").textContent="Picture "+(i+1)+" selected.";draw()};
  const img=new Image();img.src=src;img.alt="Picture "+(i+1);
  b.append(img);$("grid").append(b);return b;
});
const circle='<svg viewBox="0 0 100 100" aria-hidden="true"><path pathLength="400" d="M62 9C32 0 6 22 7 52s27 44 52 40 36-24 33-47S71 8 40 12"/></svg>';

function draw(){
  cells.forEach((b,i)=>{
    b.querySelectorAll("span,svg").forEach(e=>e.remove());
    const wrong=g.picks.includes(i)&&i!==answer, isAI=g.done&&i===answer;
    b.className="cell"+(sel===i?" sel":"")+(wrong?" wrong":"")+(isAI?" ai":"");
    b.insertAdjacentHTML("beforeend",'<span class="n">'+(i+1)+"</span>");
    if(isAI)b.insertAdjacentHTML("beforeend",circle+'<span class="tag">AI</span>');
    else if(wrong)b.insertAdjacentHTML("beforeend",'<span class="tag">REAL</span>');
  });
  const left=MAX-g.picks.length;
  $("lives").innerHTML=Array.from({length:MAX},(_,i)=>'<i class="'+(i>=left?"used":"")+'"></i>').join("")+" "+left+" left";
  $("zoom").disabled=sel===null;$("guess").disabled=sel===null;
  $("actions").hidden=g.done;
  if(g.done)result();
}

function stats(){
  const done=Object.entries(data.games).filter(([,v])=>v.done).sort();
  let streak=0,best=0,prev=null;
  for(const[d,v]of done){
    const next=prev&&(()=>{const x=new Date(prev+"T12:00");x.setDate(x.getDate()+1);return key(x)})();
    streak=v.won?(d===next?streak+1:1):0;best=Math.max(best,streak);prev=d;
  }
  if(prev){const y=new Date();y.setDate(y.getDate()-1);if(prev<key(y))streak=0}
  const wins=done.filter(([,v])=>v.won).length;
  return[[done.length,"played"],[done.length?Math.round(wins/done.length*100)+"%":"0%","won"],[streak,"streak"],[best,"best"]];
}

function result(){
  const r=$("result");if(!r.hidden)return;r.hidden=false;
  const share="Spot the AI No. "+num+" "+(g.won?g.picks.length:"X")+"/"+MAX+"\n"+g.picks.map(i=>i===answer?"🟩":"🟥").join("")+(location.protocol.startsWith("http")?"\n"+location.href.split("#")[0]:"");
  r.innerHTML="<h2></h2><p id='tell'></p><div class='stats'>"+stats().map(([v,l])=>"<div><b>"+v+"</b>"+l+"</div>").join("")+"</div><div id='shareText'></div><div class='actions'><button class='primary' id='copy'>Copy result</button></div><p class='meta' id='count' style='text-align:left'></p>";
  r.querySelector("h2").textContent=g.won?["First try.","Got it in two.","Just made it."][g.picks.length-1]:"Fooled you. It was picture "+(answer+1)+".";
  $("tell").textContent=p.tell||"";
  $("shareText").textContent=share;
  $("copy").onclick=()=>{const b=$("copy");const fail=()=>{getSelection().selectAllChildren($("shareText"));b.textContent="Selected, now copy it"};
    navigator.clipboard?navigator.clipboard.writeText(share).then(()=>b.textContent="Copied",fail):fail()};
}

$("guess").onclick=()=>{
  if(sel===null||g.done)return;
  g.picks.push(sel);
  g.won=sel===answer;g.done=g.won||g.picks.length>=MAX;
  $("msg").textContent=g.done?"":"That one is a real photo. Try again.";
  sel=null;save();draw();
};
function open(i){view=(i+pics.length)%pics.length;$("big").src=pics[view];$("big").alt="Picture "+(view+1);if(!$("dlg").open)$("dlg").showModal()}
$("zoom").onclick=()=>open(sel);
$("prev").onclick=()=>open(view-1);$("next").onclick=()=>open(view+1);
$("close").onclick=()=>$("dlg").close();
$("dlg").addEventListener("keydown",e=>{if(e.key==="ArrowLeft")open(view-1);if(e.key==="ArrowRight")open(view+1)});

setInterval(()=>{
  const now=new Date(),mid=new Date(now);mid.setHours(24,0,0,0);
  if(key(now)!==today&&list.some(x=>x.date===key(now))){location.reload();return}
  const c=$("count");if(!c)return;
  const s=Math.floor((mid-now)/1000),f=n=>String(n).padStart(2,"0");
  c.textContent="Next puzzle in "+f(s/3600|0)+":"+f(s/60%60|0)+":"+f(s%60);
},1000);
draw();
})();
