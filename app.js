/* PageantRize by TechDIVA: core loop (welcome → stage → Final Five → scorecard → crown → card).
   Everything is stored on the device (localStorage). No account, no server. */
(function(){
"use strict";

/* ---------- storage ---------- */
const KEY = "pageantrize_v1";
const DEFAULT = { setup:false, name:"", division:"Mrs", finale:"", level:0, sashes:0, crowns:[], answers:0,
  best:0, streak:0, lastDay:"", todayCount:0, checks:{}, sound:true, history:[], bank:{}, story:[], path:null,
  diary:[], pageants:[] };
let S = load();
S.division = "Mrs"; // Mrs-only launch
function load(){ try{ return Object.assign({}, DEFAULT, JSON.parse(localStorage.getItem(KEY)||"{}")); }catch(e){ return Object.assign({}, DEFAULT); } }
function save(){ S.updatedAt=Date.now(); try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} if(window.PRAuth) window.PRAuth.push(); }
// Bridge for auth.js (cloud sync): read the state, or replace it with a newer copy from her account.
window.PR = {
  getState: () => S,
  replaceState: (next) => { S=Object.assign({}, DEFAULT, next); S.division="Mrs"; try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){}
    applyPath(); const cur=(document.querySelector(".screen.active")||{}).id||""; if(cur) show(cur.replace("s-","")); toast("Progress restored from your account"); }
};

/* ---------- helpers ---------- */
const $ = id => document.getElementById(id);
const today = () => new Date().toISOString().slice(0,10);
// The pageant path is personal: five stages she names herself (her society, school, college, city…).
const PATH_PRESETS = {
  "Classic": ["Rising Queen","Mrs City","Mrs State","Mrs National","Mrs World"],
  "Marvelous Mrs India": ["Audition","Finalist","Grand Finale","Mrs India World","Mrs World"],
  "School to world": ["School Queen","College Queen","City Queen","State Queen","National Queen"],
  "Community": ["Society Queen","Neighborhood Queen","City Queen","State Queen","National Queen"]
};
let SHORT = PATH_PRESETS.Classic.slice(), LEVELS = [];
function applyPath(){
  const p = Array.isArray(S.path) && S.path.length===5 && S.path.every(x=>String(x||"").trim()) ? S.path : PATH_PRESETS.Classic;
  SHORT = p.map(x=>String(x).trim());
  LEVELS = SHORT.slice();   // each stage name is the exact crown title (e.g. "Mrs India World")
}
const DIVISIONS = ["Miss","Mrs","Teen","Elite / Ms"];
const SASHES_NEEDED = 5;
const FILLER_RE = /\b(um+|uh+|ah+|er+|hmm+|like|you know|basically|actually|i mean|kind of|sort of)\b/gi;
function toast(msg){ const t=$("toast"); t.textContent=msg; t.classList.add("show"); clearTimeout(t._h); t._h=setTimeout(()=>t.classList.remove("show"),2200); }
function titleFor(level){ return SHORT[level]; }
let audioCtx=null;
function beep(f=660,ms=160){ if(!S.sound) return; try{ audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)(); const o=audioCtx.createOscillator(), g=audioCtx.createGain(); o.frequency.value=f; g.gain.value=.08; o.connect(g); g.connect(audioCtx.destination); o.start(); setTimeout(()=>o.stop(),ms); }catch(e){} }
function ringBg(pct, fg, bg){ return `conic-gradient(${fg} 0 ${pct}%, ${bg} ${pct}% 100%)`; }

/* ---------- navigation ---------- */
const TABBED = ["home","diary","me"];
function show(id){
  document.querySelectorAll(".screen").forEach(s=>s.classList.toggle("active", s.id==="s-"+id));
  $("tabs").hidden = !TABBED.includes(id);
  document.querySelectorAll("#tabs button").forEach(b=>b.classList.toggle("on", b.dataset.tab===id));
  const dark = ["welcome","game","round","crown"].includes(id);
  document.querySelector('meta[name="theme-color"]').setAttribute("content", dark ? "#3B1259" : (id==="card"?"#EFE6F7":"#FBF8F3"));
  window.scrollTo(0,0);
  if(id==="home"){ renderHome(); renderCheer(); renderWeekPeek(); }
  if(id==="me") renderMe();
  if(id==="diary") renderDiary();
}
document.querySelectorAll("#tabs button").forEach(b=>b.onclick=()=>{
  if(b.dataset.tab==="practice") startRound("practice"); else show(b.dataset.tab);
});

/* ---------- welcome ---------- */
function renderWelcome(){
  // Mrs-only for now. Other divisions (DIVISIONS) can be switched back on later.
  S.division="Mrs";
  $("wName").value=S.name; $("wDate").value=S.finale;
}
$("wAge").onchange=()=>{ $("wBegin").disabled = !$("wAge").checked; };
$("wBegin").onclick=()=>{ if(!$("wAge").checked){ toast("PageantRize is for adults 18+"); return; }
  S.name=$("wName").value.trim(); S.finale=$("wDate").value; S.adult=true; S.adultAt=today(); S.setup=true; save();
  openGame(); };

/* ---------- streak ---------- */
function touchStreak(){
  const t=today();
  if(S.lastDay===t){ S.todayCount++; return; }
  const y=new Date(Date.now()-86400000).toISOString().slice(0,10);
  S.streak = (S.lastDay===y) ? S.streak+1 : 1;
  S.lastDay=t; S.todayCount=1;
}
function liveStreak(){ const y=new Date(Date.now()-86400000).toISOString().slice(0,10); return (S.lastDay===today()||S.lastDay===y) ? S.streak : 0; }

/* ---------- readiness ---------- */
const CHECKS = [
  ["intro","I can deliver my introduction in 10, 30 and 60 seconds"],
  ["walk","I practiced my walk and stance in finale heels this week"],
  ["looks","My looks for every round are planned"],
  ["packed","My pageant bags are packed (incl. emergency kit)"]
];
function readiness(){
  const ladder = Math.min(100, Math.round(((S.level*SASHES_NEEDED + S.sashes) + S.crowns.length*2) / (LEVELS.length*SASHES_NEEDED + 10) * 100));
  const qa = Math.min(100, S.answers*3 + Object.keys(S.bank||{}).length*10);
  const habit = Math.min(100, Math.round(liveStreak()/14*100));
  const intro = S.checks.intro ? 100 : 0;
  const presence = S.checks.walk ? 100 : 0;
  const look = ((S.checks.looks?50:0)+(S.checks.packed?50:0));
  const areas = [["Crown ladder",ladder,"Win more rounds on the Stage."],["Q&A practice",qa,"Answer a few more questions out loud — aim for 30+."],
    ["Daily habit",habit,"Practice a little every day to build your streak."],["Introduction",intro,"Prepare 10, 30 and 60-second versions of your introduction."],
    ["Walk & posture",presence,"Practice your walk and stance in your finale heels."],["Look & logistics",look,"Plan your looks and pack your pageant bags."]];
  const overall = Math.round(areas.reduce((a,x)=>a+x[1],0)/areas.length);
  return {areas, overall};
}
function levelName(p){ return p>=90?"Crown-ready":p>=65?"Almost there":p>=35?"Building momentum":"Getting started"; }
function daysToFinale(){ if(!S.finale) return null; return Math.ceil((new Date(S.finale+"T00:00:00")-new Date(today()+"T00:00:00"))/86400000); }

/* ---------- home ---------- */
function renderHome(){
  const h=new Date().getHours();
  $("hHello").textContent = (h<12?"Good morning":h<17?"Good afternoon":"Good evening")+", "+(S.name||"queen");
  const _ps=(S.persona&&PL.styles.find(z=>z.id===S.persona.style)); $("hMeta").textContent = `${_ps?_ps.name+" · ":""}${S.division} division · ${SHORT[S.level]} level`;
  const st=liveStreak(); $("hStreak").textContent = st ? `${st}-day streak` : "Start a streak";
  const r=readiness();
  $("hRing").style.background = ringBg(r.overall,"#6A3093","#EFE6F7"); $("hRingTxt").textContent=r.overall+"%";
  $("hReadyLvl").textContent = levelName(r.overall);
  const left = SASHES_NEEDED - S.sashes;
  $("hReadyNext").textContent = S.level>=LEVELS.length ? "Every crown won — keep your streak going." : left>0 ? `${left} more sash${left===1?"":"es"} to unlock the ${SHORT[S.level]} Final Five` : `Your ${SHORT[S.level]} Final Five is unlocked!`;
  const finalReady = S.level<LEVELS.length && S.sashes>=SASHES_NEEDED;
  $("hChLabel").textContent = finalReady ? "The crown is waiting" : "Today’s round";
  $("hChTitle").textContent = S.level>=LEVELS.length ? "Free practice: one question, out loud" : finalReady ? `${LEVELS[S.level]} · Final Five` : `${LEVELS[S.level]} · earn a sash`;
  $("hStart").onclick = ()=>startRound(S.level>=LEVELS.length ? "practice" : finalReady ? "final" : "sash");
  const box=$("hLadder"); box.innerHTML="";
  for(let i=LEVELS.length-1;i>=0;i--){
    const d=document.createElement("div");
    const done = i<S.level, cur = i===S.level;
    d.className="ladder "+(done?"done":cur?"current":"locked");
    const left=document.createElement("span"); left.textContent=LEVELS[i];
    const right=document.createElement("span"); right.style.cssText="font-size:13px;display:flex;align-items:center;gap:6px";
    if(done){ right.innerHTML=`<svg width="20" height="15" viewBox="0 0 100 72" aria-hidden="true"><polygon points="6,58 6,26 17,42 28,20 39,42 50,10 61,42 72,20 83,42 94,26 94,58" fill="#D4AF37"/></svg>`; right.append("Crowned"); right.style.color="#8A6A10"; right.style.fontWeight="600"; }
    else if(cur){ right.textContent = S.sashes>=SASHES_NEEDED ? "Final Five open" : `${S.sashes} of ${SASHES_NEEDED} sashes`; right.style.color="#6A3093"; right.style.fontWeight="600"; }
    else right.textContent="Locked";
    d.append(left,right); box.appendChild(d);
  }
}
$("hReadyCard").onclick=()=>show("me");
$("hReadyCard").onkeydown=e=>{ if(e.key==="Enter"||e.key===" ") show("me"); };

/* ---------- round ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let R = null; // current round state
let timer=null, rec=null, waveTimer=null;
function pickQuestion(){
  const qs=window.PR_QUESTIONS; const used=new Set(S.history.slice(-20));
  const pool=qs.filter(q=>!used.has(q[1])); const list=pool.length?pool:qs;
  return list[Math.floor(Math.random()*list.length)];
}
function startRound(mode){
  const [cat,q]=pickQuestion();
  R={mode, cat, q, phase:"ready", t:5, answerSecs:15, transcript:"", interim:"", start:0, secs:0, fillers:0, manual:0, rate:{}};
  $("rLevel").textContent = mode==="practice" ? "FREE PRACTICE" : mode==="final" ? `${SHORT[Math.min(S.level,4)].toUpperCase()} · FINAL FIVE` : `${SHORT[S.level].toUpperCase()} · SASH ROUND`;
  $("rCat").textContent = cat; $("rQ").textContent = q;
  $("rTime").textContent="5"; $("rTimeSub").textContent="to think";
  $("rRing").style.background = ringBg(0,"#D4AF37","rgba(255,255,255,.12)");
  $("rPhase").textContent = SR ? "Your words will appear as you speak" : "Answer out loud — the timer keeps you to 15 seconds";
  $("rCaption").textContent = ""; $("rCaption").style.display = SR ? "" : "none";
  $("rWave").innerHTML = Array.from({length:15},()=>"<i></i>").join("");
  $("rMain").textContent = "Start · 5 s to think"; $("rMain").disabled=false;
  show("round");
}
function setRing(frac){ $("rRing").style.background = ringBg(Math.round(frac*100),"#D4AF37","rgba(255,255,255,.12)"); }
function startListening(){
  if(!SR) return;
  try{
    rec=new SR(); rec.continuous=true; rec.interimResults=true; rec.lang=navigator.language||"en-US";
    rec.onresult=e=>{ let fin="", inter=""; for(let i=e.resultIndex;i<e.results.length;i++){ const r=e.results[i]; if(r.isFinal) fin+=r[0].transcript+" "; else inter+=r[0].transcript; }
      R.transcript+=fin; R.interim=inter; $("rCaption").textContent = (R.transcript+inter).trim() || "…"; };
    rec.onerror=ev=>{ if(ev.error==="not-allowed"||ev.error==="service-not-allowed"){ $("rCaption").textContent="Microphone not allowed — just answer out loud, the timer still works."; } };
    rec.onend=()=>{ if(R && R.phase==="answer"){ try{ rec.start(); }catch(e){} } };
    rec.start();
  }catch(e){ rec=null; }
}
function stopListening(){ if(rec){ const r=rec; rec=null; try{ r.onend=null; r.stop(); }catch(e){} } }
function animateWave(on){
  clearInterval(waveTimer); const bars=[...$("rWave").children];
  if(!on){ bars.forEach(b=>b.style.height="8px"); return; }
  waveTimer=setInterval(()=>bars.forEach((b,i)=>{ b.style.height=(8+Math.random()*26)+"px"; b.style.background = i%5===2 ? "#D4AF37" : "#B98AD9"; }),140);
}
function runPhase(){
  clearInterval(timer);
  if(R.phase==="think"){
    let t=5; $("rTime").textContent=t; $("rTimeSub").textContent="to think"; $("rPhase").textContent="Organize your thoughts — silence is fine";
    setRing(0); $("rMain").textContent="Start answering now";
    timer=setInterval(()=>{ t--; $("rTime").textContent=t; setRing((5-t)/5); if(t<=0){ R.phase="answer"; runPhase(); } },1000);
  } else if(R.phase==="answer"){
    beep(880); R.start=Date.now(); $("rTimeSub").textContent="of 15 seconds"; $("rPhase").textContent= SR ? "Answering… speak naturally" : "Answering out loud…";
    $("rMain").textContent="I’m done — see the judges"; startListening(); animateWave(true);
    timer=setInterval(()=>{ const s=(Date.now()-R.start)/1000; const shown=Math.floor(s);
      $("rTime").textContent = `0:${String(Math.min(shown,59)).padStart(2,"0")}`; setRing(Math.min(1,s/15));
      $("rTime").style.color = s>15 ? "#F4A3A3" : "#fff";
      if(s>=25) finishRound(); },200);
  }
}
$("rMain").onclick=()=>{
  if(!R) return;
  if(R.phase==="ready"){ beep(660); R.phase="think"; runPhase(); }
  else if(R.phase==="think"){ R.phase="answer"; runPhase(); }
  else if(R.phase==="answer"){ finishRound(); }
};
function finishRound(){
  if(!R || R.phase!=="answer") return;
  clearInterval(timer); animateWave(false); beep(520,260);
  R.secs = Math.max(1, Math.round((Date.now()-R.start)/1000));
  R.phase="done";
  const finalText=(R.transcript+" "+(R.interim||"")).trim(); stopListening();
  R.text=finalText; R.words = finalText ? finalText.split(/\s+/).length : 0;
  R.fillers = (finalText.match(FILLER_RE)||[]).length;
  $("rTime").style.color="#fff";
  openScorecard();
}
$("rBack").onclick=()=>{ clearInterval(timer); animateWave(false); stopListening(); R=null; show("home"); };

/* ---------- scorecard ---------- */
function timingScore(s){ return s<6?2 : s<10?4 : s<=15?5 : s<=20?3 : 1; }
function paceScore(w){ return (w>=110&&w<=165)?5 : ((w>=95&&w<110)||(w>165&&w<=185))?4 : 3; }
function fillerScore(n){ return n===0?5 : n===1?4 : n===2?3 : 2; }
// A very short or very long answer can't score high, however good the words are.
function capForTiming(score, secs){ if(secs<6) return Math.min(score,3.0); if(secs<8) return Math.min(score,3.8); if(secs>25) return Math.min(score,3.0); if(secs>20) return Math.min(score,3.6); return score; }
function openScorecard(){
  $("scTime").textContent = R.secs+" s";
  $("scTimeL").textContent = R.secs>=10&&R.secs<=15 ? "in the 10–15 s window" : R.secs<10 ? "a little short" : "over 15 s";
  R.wpm = R.words ? Math.round(R.words/R.secs*60) : 0;
  $("scPace").textContent = R.wpm || "–";
  R.manual=0; R.rate={};
  document.querySelectorAll(".rate").forEach(box=>{
    box.innerHTML=""; for(let i=1;i<=5;i++){ const b=document.createElement("button"); b.textContent=i; b.setAttribute("aria-label",`${box.dataset.k} ${i} of 5`);
      b.onclick=()=>{ R.rate[box.dataset.k]=i; [...box.children].forEach((c,j)=>c.classList.toggle("on", j===i-1)); scoreUpdate(); }; box.appendChild(b); }
  });
  scoreUpdate(); show("score");
}
function fillersNow(){ return Math.max(0, R.fillers + R.manual); }
$("scFPlus").onclick=()=>{ R.manual++; scoreUpdate(); };
$("scFMinus").onclick=()=>{ if(fillersNow()>0) R.manual--; scoreUpdate(); };
function scoreUpdate(){
  $("scFill").textContent = fillersNow();
  const parts=[timingScore(R.secs), fillerScore(fillersNow())];
  if(R.wpm) parts.push(paceScore(R.wpm));
  const rated = R.rate.answered && R.rate.structure;
  if(R.rate.answered) parts.push(R.rate.answered);
  if(R.rate.structure) parts.push(R.rate.structure);
  const overall = capForTiming(Math.round(parts.reduce((a,b)=>a+b,0)/parts.length*10)/10, R.secs);
  R.overall=overall;
  $("scOverall").textContent = rated ? overall.toFixed(1) : "–";
  const inWindow = R.secs>=10 && R.secs<=15;
  let badge="", main="", fix="";
  // the one fix: weakest measurable or self-rated area
  const weak = [];
  if(!inWindow) weak.push([timingScore(R.secs), R.secs<10 ? "Add one reason or a short real example — aim for 10–15 seconds." : "Trim to one point, one reason, one close — finish inside 15 seconds."]);
  if(fillersNow()>0) weak.push([fillerScore(fillersNow()), "When you need a moment, pause and smile instead of saying “umm”."]);
  if(R.wpm && (R.wpm<110||R.wpm>165)) weak.push([paceScore(R.wpm), R.wpm>165 ? "Slow down a little and let your sentences breathe." : "Lift your energy — speak with a little more momentum."]);
  if(R.rate.answered && R.rate.answered<4) weak.push([R.rate.answered, "Answer the exact question first, in your opening sentence."]);
  if(R.rate.structure && R.rate.structure<4) weak.push([R.rate.structure, "Use Point → Reason → Close, and end on one line that brings it home."]);
  weak.sort((a,b)=>a[0]-b[0]);
  fix = weak.length ? weak[0][1] : "Beautiful. Next time, add one personal detail only you could say.";
  if(!rated){ main="Rate yourself to see your result"; badge=""; }
  else if(R.mode==="final"){
    R.win = overall>=4.3 && inWindow;
    badge = R.win ? "Crown-worthy" : "So close";
    main = R.win ? "Claim your crown" : "Try the Final Five again";
  } else if(R.mode==="sash"){
    R.win = overall>=4.0;
    badge = R.win ? "Sash earned" : "Keep going";
    main = R.win ? "Collect your sash" : "Save & try another";
  } else { R.win=false; badge = overall>=4.3 ? "Crown-worthy" : overall>=4 ? "Strong answer" : "Keep practicing"; main="Save & continue"; }
  $("scBadge").textContent = badge;
  $("scBadge").style.cssText = badge ? `padding:10px 14px;border-radius:22px;font-size:14px;font-weight:700;${R.win||badge==="Crown-worthy"?"background:rgba(212,175,55,.18);border:1px solid #D4AF37;color:#F1D886":"background:rgba(255,255,255,.12);color:#EFE6F7"}` : "";
  $("scFix").textContent = fix;
  $("scMain").textContent = main; $("scMain").disabled = !rated;
  $("scMain").className = "btn " + (R.win && R.mode==="final" ? "gold" : "primary");
}
function commitRound(){
  S.answers++; S.best=Math.max(S.best, R.overall||0); touchStreak();
  S.history.push(R.q); if(S.history.length>60) S.history=S.history.slice(-60);
  let crowned=false;
  if(R.mode==="sash" && R.win){ S.sashes=Math.min(SASHES_NEEDED, S.sashes+1); }
  if(R.mode==="final" && R.win){ S.crowns.push({title:titleFor(S.level), level:S.level, q:R.q, date:today()}); crowned=true; S.level=Math.min(LEVELS.length, S.level+1); S.sashes=0; }
  save(); return crowned;
}
$("scMain").onclick=()=>{
  const crowned=commitRound();
  if(crowned){ openCrowning(); return; }
  if(R.mode==="sash" && R.win) toast(`Sash earned · ${S.sashes} of ${SASHES_NEEDED}`);
  else toast("Saved to your progress");
  R=null; show("home");
};
$("scAgain").onclick=()=>{ if(R && R.rate.answered && R.rate.structure) commitRound(); startRound(R ? R.mode : "practice"); };
$("scBack").onclick=()=>{ R=null; show("home"); };

/* ---------- coach mode: think → shape → say → try again ---------- */
const STOP=new Set("the a an and or but of to in on for with is are was were be been it its this that these those what why how do does did you your yours would could should will can if as at by from about into than then so very have has had me my mine we our they their them who which there here one ever just really also more most much many some such only being because when where while".split(" "));
const PROMPTS=["What do you honestly believe?","Why does it matter to you?","When have you lived this — a moment, a person, a story?","What should the judges remember about you?"];
const STARTERS={coPoint:["I believe…","For me, …","Honestly, …"],coReason:["Because…","When I…","For example, …","My mother taught me…"],coClose:["That’s why…","And that’s what I’d bring as Mrs…","So for me, …"]};
const REASON_RE=/\b(because|since|when i|when my|for example|for instance|i remember|i learned|taught me|that's why|which is why|so that|my (mother|mom|father|dad|husband|daughter|son|children|kids|family|grandmother))\b/i;
const CLOSE_RE=/\b(that's why|that is why|so for me|and that's|and that is|this is why|i would|i will|as mrs|the title|the crown|i hope|i promise)\b/i;
let C=null, coRecog=null, coTimer=null;
const wc = t => (String(t||"").trim().match(/\S+/g)||[]).length;
const contentWords = t => new Set((String(t||"").toLowerCase().match(/[a-z']+/g)||[]).filter(w=>w.length>3 && !STOP.has(w)));
const sentences = t => String(t||"").replace(/\s+/g," ").trim().split(/(?<=[.!?])\s+/).filter(Boolean);
function overlap(a,b){ const A=contentWords(a), B=contentWords(b); if(!A.size||!B.size) return 0; let n=0; A.forEach(w=>{ if(B.has(w)) n++; }); return n/Math.min(A.size,B.size); }
function coDraft(){ return [$("coPoint").value,$("coReason").value,$("coClose").value].map(s=>s.trim()).filter(Boolean).join(" "); }

function openCoach(q, cat, firstText){
  C={q,cat,attempts:[],step:1};
  const saved=S.bank[q];
  $("coQ").textContent=q;
  $("coBrain").value = firstText || "";
  $("coPoint").value = saved ? saved.point : ""; $("coReason").value = saved ? saved.reason : ""; $("coClose").value = saved ? saved.close : "";
  $("coPrompts").innerHTML = PROMPTS.map(p=>"• "+p).join("<br>");
  $("coTalk").style.display = SR ? "" : "none";
  Object.keys(STARTERS).forEach(id=>{ const box=document.querySelector(`.chips[data-for="${id}"]`); box.innerHTML="";
    STARTERS[id].forEach(s=>{ const b=document.createElement("button"); b.className="chip"; b.style.cssText="height:36px;font-size:13px;padding:0 12px"; b.textContent=s;
      b.onclick=()=>{ const ta=$(id); const st=s.replace("…","").trim(); ta.value = ta.value.trim() ? ta.value : st+" "; ta.focus(); coUpdateDraft(); }; box.appendChild(b); }); });
  coStep(saved ? 2 : 1); show("coach");
}
function renderMoments(){
  const box=$("coMoments"); box.innerHTML="";
  const story=S.story||[];
  if(!story.length){ box.innerHTML=`<span class="muted" style="font-size:13px">Tip: add your key life moments under Me → My story, and the coach will suggest one here.</span>`; return; }
  const ranked=story.map(m=>({m, s:overlap(C.q+" "+$("coBrain").value, m.title+" "+m.text+" "+m.lesson)})).sort((a,b)=>b.s-a.s).slice(0,3);
  const head=document.createElement("span"); head.className="muted"; head.style.fontSize="13px"; head.textContent= ranked[0].s>0 ? "From your story — this fits:" : "Use a moment from your story:"; box.appendChild(head);
  ranked.forEach(({m,s},i)=>{ const b=document.createElement("button"); b.className="chip"+(i===0&&s>0?" on":""); b.style.cssText="height:auto;min-height:40px;padding:8px 12px;text-align:left;font-size:13px;line-height:1.35"; b.textContent=m.title;
    b.onclick=()=>{ const first=sentences(m.text)[0]||m.text; $("coReason").value = (first + (m.lesson ? " It taught me "+m.lesson.replace(/^(it )?taught me\s*/i,"").replace(/\.$/,"")+"." : "")).trim(); coUpdateDraft(); }; box.appendChild(b); });
}
function coStep(n){
  C.step=n; [1,2,3].forEach(i=>$("coStep"+i).style.display = i===n ? "flex" : "none");
  $("coDots").innerHTML=[1,2,3].map(i=>`<div style="width:22px;height:6px;border-radius:3px;background:${i<=n?"#6A3093":"#E3D8EC"}"></div>`).join("");
  if(n===2){ coUpdateDraft(); renderMoments(); }
  if(n===3){ $("coPlan").innerHTML=""; [["Point",$("coPoint").value],["Reason",$("coReason").value],["Close",$("coClose").value]].forEach(([k,v])=>{ if(v.trim()){ const d=document.createElement("div"); d.innerHTML="<b></b> "; d.querySelector("b").textContent=k+":"; d.append(v.trim()); $("coPlan").appendChild(d); } });
    $("coResult").style.display = C.attempts.length ? "flex" : "none"; $("coRec").textContent = C.attempts.length ? "Try again · say it now" : "Start · say it now"; $("coTime").textContent="0:00"; $("coLive").textContent=""; }
  window.scrollTo(0,0);
}
// step 1 → talk it out
$("coTalk").onclick=()=>{
  if(coRecog){ stopCoachRec(); $("coTalk").textContent="Talk it out"; return; }
  const base=$("coBrain").value.trim();
  startCoachRec(t=>{ $("coBrain").value=(base?base+" ":"")+t; }, ()=>{ $("coTalk").textContent="Talk it out"; });
  $("coTalk").textContent="Stop"; setTimeout(()=>{ if(coRecog && C && C.step===1){ stopCoachRec(); $("coTalk").textContent="Talk it out"; } },60000);
};
function startCoachRec(onText, onEnd){
  if(!SR) return false; let acc="";
  try{ coRecog=new SR(); coRecog.continuous=true; coRecog.interimResults=true; coRecog.lang=navigator.language||"en-US";
    coRecog.onresult=e=>{ let inter=""; for(let i=e.resultIndex;i<e.results.length;i++){ const r=e.results[i]; if(r.isFinal) acc+=r[0].transcript+" "; else inter+=r[0].transcript; } onText((acc+inter).trim()); };
    coRecog.onerror=ev=>{ if(ev.error==="not-allowed"||ev.error==="service-not-allowed") toast("Microphone not allowed — you can type instead"); };
    coRecog.onend=()=>{ if(coRecog){ try{ coRecog.start(); }catch(e){ coRecog=null; onEnd&&onEnd(); } } };
    coRecog.start(); return true; }catch(e){ coRecog=null; return false; }
}
function stopCoachRec(){ if(coRecog){ const r=coRecog; coRecog=null; try{ r.onend=null; r.stop(); }catch(e){} } }
// step 1 → 2: draft Point/Reason/Close from what she said
$("coToShape").onclick=()=>{
  stopCoachRec(); $("coTalk").textContent="Talk it out";
  const ss=sentences($("coBrain").value);
  if(!$("coPoint").value.trim() && ss.length) $("coPoint").value=ss[0];
  if(!$("coReason").value.trim() && ss.length>1){ const r=ss.slice(1).find(s=>REASON_RE.test(s)) || ss[1]; $("coReason").value=r; }
  if(!$("coClose").value.trim() && ss.length>2){ const last=ss[ss.length-1]; if(last!==$("coReason").value) $("coClose").value=last; }
  coStep(2);
};
["coPoint","coReason","coClose"].forEach(id=>$(id).addEventListener("input",()=>coUpdateDraft()));
function coUpdateDraft(){
  const d=coDraft(), n=wc(d), secs=Math.round(n/2.5);
  $("coDraft").textContent = d || "Your answer will appear here as you write.";
  $("coCount").textContent = n ? `${n} words · about ${secs} s` : "";
  let tip="";
  if(!$("coPoint").value.trim()) tip="Start with your Point: your answer in one sentence.";
  else if(!$("coReason").value.trim()) tip="Add a Reason — a real moment from your life is strongest.";
  else if(!$("coClose").value.trim()) tip="Add a Close: one line that brings it home.";
  else if(n<20) tip="A little short — add one specific detail.";
  else if(n>42) tip="Too long for 15 seconds — keep one reason and trim the rest.";
  else if(overlap(C.q,$("coPoint").value)===0) tip="Echo a word from the question in your Point so judges hear you answer it.";
  else tip="Beautiful shape. Now say it — naturally, not word for word.";
  $("coDraftTip").textContent=tip;
}
$("coToSay").onclick=()=>{ if(!$("coPoint").value.trim()){ toast("Write your Point first"); return; } coStep(3); };
$("coRefine").onclick=()=>coStep(2);
// step 3: say it, timed
$("coRec").onclick=()=>{
  if(C.rec){ finishCoachTake(); return; }
  C.rec={start:Date.now(), text:""}; $("coResult").style.display="none"; $("coLive").textContent = SR ? "Listening…" : "Say it out loud — tap Done when you finish.";
  startCoachRec(t=>{ if(C.rec){ C.rec.text=t; $("coLive").textContent=t; } });
  $("coRec").textContent="Done"; beep(880);
  coTimer=setInterval(()=>{ const s=(Date.now()-C.rec.start)/1000; $("coTime").textContent=`0:${String(Math.min(59,Math.floor(s))).padStart(2,"0")}`; $("coTime").style.color = s>15 ? "#F4A3A3" : "#fff"; if(s>=30) finishCoachTake(); },200);
};
function finishCoachTake(){
  if(!C.rec) return; clearInterval(coTimer); stopCoachRec(); beep(520,240);
  const secs=Math.max(1,Math.round((Date.now()-C.rec.start)/1000)), text=C.rec.text.trim(); C.rec=null;
  $("coTime").style.color="#fff";
  const plan={point:$("coPoint").value.trim(), reason:$("coReason").value.trim(), close:$("coClose").value.trim()};
  const said = text || coDraft();               // without speech, judge the plan
  const fillers=(text.match(FILLER_RE)||[]).length, w=wc(text), wpm = w ? Math.round(w/secs*60) : 0;
  const hasReason = REASON_RE.test(said) || (!!plan.reason && overlap(plan.reason, said)>=0.4);
  const ss=sentences(said), last=ss[ss.length-1]||"";
  const hasClose = CLOSE_RE.test(last) || (!!plan.close && overlap(plan.close, last)>=0.4);
  const answered = overlap(C.q, ss.slice(0,2).join(" ")) > 0;
  const coverage = text ? overlap(coDraft(), text) : 1;
  const parts=[timingScore(secs), fillerScore(fillers), hasReason?5:3, hasClose?5:3, answered?5:3];
  if(wpm) parts.push(paceScore(wpm));
  let score=Math.round(parts.reduce((a,b)=>a+b,0)/parts.length*10)/10;
  score=capForTiming(score, secs);
  const prev=C.attempts[C.attempts.length-1];
  C.attempts.push({secs,fillers,score,text});
  const tips=[];
  if(prev){ if(score>prev.score) tips.push("✓ Better than your last try — "+(fillers<prev.fillers?"fewer fillers. ":"")+(Math.abs(secs-12.5)<Math.abs(prev.secs-12.5)?"closer to the 10–15 s window.":"keep that energy.")); }
  if(secs<10) tips.push("Talk a little more: add the specific moment behind your reason — who was there, what happened.");
  if(secs>15) tips.push("Trim it: keep your Point, one Reason and your Close. Drop the extra example.");
  if(fillers) tips.push(`You said ${fillers} filler word${fillers>1?"s":""}. When you need a second, pause and smile instead.`);
  if(!answered) tips.push("Answer the question in your very first sentence — use one of its words so the judges hear it.");
  if(!hasReason) tips.push("Add your “because”: a reason or a short story from your life makes it yours.");
  if(!hasClose) tips.push("End with your closing line — it’s what judges remember.");
  if(text && coverage<0.35) tips.push("You drifted from your plan. Glance at your Point and Close before you start.");
  if(text && wpm>170) tips.push("Slow down a touch — let each sentence breathe.");
  if(score>=4.3 && secs>=10 && secs<=15) tips.unshift("👑 That’s crown-worthy. Save it as your best answer — or try once more to make it even more you.");
  if(tips.length===0) tips.push("Strong! Try once more and add one detail only you could say.");
  $("coTips").innerHTML=""; tips.slice(0,4).forEach(t=>{ const d=document.createElement("div"); d.textContent=t; $("coTips").appendChild(d); });
  $("coRTime").textContent=secs+" s"; $("coRFill").textContent=fillers; $("coRScore").textContent=score.toFixed(1);
  $("coHistory").innerHTML=`<span class="label">Your tries</span>`; C.attempts.forEach((a,i)=>{ const d=document.createElement("div"); d.style.cssText="font-size:14px;display:flex;justify-content:space-between"; d.innerHTML=`<span>Try ${i+1}</span><span>${a.secs} s · ${a.fillers} filler${a.fillers===1?"":"s"} · <b>${a.score.toFixed(1)}</b></span>`; $("coHistory").appendChild(d); });
  $("coResult").style.display="flex"; $("coRec").textContent="Try again · say it now";
  if(!SR) $("coSayHint").textContent="Your phone’s browser can’t transcribe here, so the coach checks your timing and your written plan.";
}
$("coAgain").onclick=()=>{ $("coRec").click(); };
$("coSave").onclick=()=>{
  const best=C.attempts.reduce((a,b)=>b.score>a.score?b:a, C.attempts[0]||{secs:0,fillers:0,score:0});
  S.bank[C.q]={cat:C.cat, point:$("coPoint").value.trim(), reason:$("coReason").value.trim(), close:$("coClose").value.trim(), best:{secs:best.secs,fillers:best.fillers,score:best.score}, date:today()};
  S.answers++; touchStreak(); save(); toast("Saved to My best answers"); C=null; { const r=coRet; coRet="me"; if(r==="prep") openPrep(); else show(r); }
};
$("coBack").onclick=()=>{ stopCoachRec(); clearInterval(coTimer); if(C) C.rec=null; C=null; if(coRet==="prep"){ coRet="me"; openPrep(); } else show("home"); };
$("scCoach").onclick=()=>{
  const q=R.q, cat=R.cat, text=R.text;
  if(R.rate.answered && R.rate.structure){ const crowned=commitRound(); if(crowned){ openCrowning(); return; } }
  R=null; openCoach(q, cat, text);
};

/* ---------- coronation ---------- */
function lastCrown(){ return S.crowns[S.crowns.length-1]; }
function openCrowning(){
  const c=lastCrown(); $("cTitle").textContent=c.title;
  $("cNext").textContent = S.level<LEVELS.length ? `Next: ${LEVELS[S.level]} unlocked` : "Back to the stage";
  show("crown"); beep(784,180); setTimeout(()=>beep(1046,260),220);
}
$("cNext").onclick=()=>{ R=null; show("home"); };
$("cShare").onclick=()=>openCard(lastCrown());

/* ---------- crown card (canvas image) ---------- */
let cardBlob=null, cardUrl=null;
function wrap(ctx, text, maxW){ const words=text.split(" "); const lines=[]; let line=""; for(const w of words){ const t=line?line+" "+w:w; if(ctx.measureText(t).width>maxW && line){ lines.push(line); line=w; } else line=t; } if(line) lines.push(line); return lines; }
async function drawCard(c){
  try{ await Promise.all([document.fonts.load('700 120px "Playfair Display"'), document.fonts.load('italic 500 60px "Playfair Display"'), document.fonts.load('600 40px Inter')]); }catch(e){}
  const W=1080,H=1920, cv=document.createElement("canvas"); cv.width=W; cv.height=H; const x=cv.getContext("2d");
  const g=x.createRadialGradient(W/2,560,80,W/2,700,1300); g.addColorStop(0,"#6A3093"); g.addColorStop(.5,"#3B1259"); g.addColorStop(1,"#1E0733");
  x.fillStyle=g; x.fillRect(0,0,W,H);
  x.textAlign="center"; x.fillStyle="#F1D886"; x.font='700 38px Inter, sans-serif'; x.fillText("O F F I C I A L L Y   C R O W N E D", W/2, 250);
  // crown
  x.save(); x.translate(W/2-260, 380); x.scale(5.2,5.2);
  x.fillStyle="#D4AF37"; x.beginPath(); [[6,58],[6,26],[17,42],[28,20],[39,42],[50,10],[61,42],[72,20],[83,42],[94,26],[94,58]].forEach(([a,b],i)=> i?x.lineTo(a,b):x.moveTo(a,b)); x.closePath(); x.fill();
  x.fillStyle="#B8912A"; x.fillRect(6,61,88,7);
  x.fillStyle="#EFE6F7"; [[6,24,4],[28,18,4],[50,8,4.5],[72,18,4],[94,24,4]].forEach(([a,b,r])=>{ x.beginPath(); x.arc(a,b,r,0,Math.PI*2); x.fill(); });
  x.fillStyle="#7B3FA8"; x.beginPath(); x.arc(50,48,5,0,Math.PI*2); x.fill(); x.restore();
  x.fillStyle="#E3D8EC"; x.font='600 54px Inter, sans-serif'; x.fillText(S.name||"Queen", W/2, 900);
  x.fillStyle="#FFFFFF"; x.font='700 112px "Playfair Display", Georgia, serif';
  wrap(x, c.title, 900).forEach((l,i)=>x.fillText(l, W/2, 1040+i*124));
  x.fillStyle="#CDBEDD"; x.font='500 40px Inter, sans-serif'; x.fillText(new Date(c.date+"T00:00:00").toLocaleDateString(undefined,{day:"numeric",month:"long",year:"numeric"}), W/2, 1290);
  x.fillStyle="#F1D886"; x.font='700 32px Inter, sans-serif'; x.fillText("W O N   W I T H   T H E   Q U E S T I O N", W/2, 1450);
  x.fillStyle="#FFFFFF"; x.font='italic 500 52px "Playfair Display", Georgia, serif';
  wrap(x, "“"+c.q+"”", 860).slice(0,4).forEach((l,i)=>x.fillText(l, W/2, 1540+i*66));
  x.fillStyle="#CDBEDD"; x.font='500 36px Inter, sans-serif'; x.fillText("PageantRize by TechDIVA · a practice crown", W/2, 1830);
  return new Promise(res=>cv.toBlob(b=>res(b),"image/png"));
}
async function openCard(c){
  if(!c) return;
  show("card"); $("ccImg").removeAttribute("src");
  cardBlob = await drawCard(c);
  if(cardUrl) URL.revokeObjectURL(cardUrl);
  cardUrl = URL.createObjectURL(cardBlob); $("ccImg").src=cardUrl; $("ccSave").href=cardUrl;
  const file = new File([cardBlob],"pageantrize-crown.png",{type:"image/png"});
  const canShareFile = navigator.canShare && navigator.canShare({files:[file]});
  $("ccShare").style.display = (canShareFile || navigator.share) ? "" : "none";
  $("ccShare").onclick=async()=>{
    try{
      if(canShareFile) await navigator.share({files:[file], title:"My PageantRize crown", text:`I was crowned ${c.title} on PageantRize!`});
      else await navigator.share({title:"My PageantRize crown", text:`I was crowned ${c.title} on PageantRize!`});
    }catch(e){ /* cancelled */ }
  };
}
$("ccBack").onclick=()=>show("home");

/* ---------- me: readiness + case ---------- */
function renderMe(){
  $("mName").textContent = S.name ? `${S.name}’s readiness` : "My readiness";
  $("mMeta").textContent = `${S.division} division · ${S.answers} answers · best ${S.best?S.best.toFixed(1):"–"}`;
  const r=readiness();
  $("mRing").style.background = ringBg(r.overall,"#D4AF37","rgba(255,255,255,.14)"); $("mRingTxt").textContent=r.overall+"%";
  $("mLvl").textContent = levelName(r.overall);
  const d=daysToFinale(); $("mCountdown").textContent = d===null ? "Add your finale date in setup" : d>0 ? `${d} days to your finale` : d===0 ? "Finale day — you’ve got this" : "Finale complete";
  const box=$("mAreas"); box.innerHTML="";
  r.areas.forEach(([n,p])=>{ const w=document.createElement("div"); w.innerHTML=`<div class="row between" style="font-size:14px;margin-bottom:4px"><span></span><b>${p}%</b></div><div class="bar"><div style="width:${p}%"></div></div>`; w.querySelector("span").textContent=n; box.appendChild(w); });
  const gap=r.areas.slice().sort((a,b)=>a[1]-b[1])[0];
  $("mGapL").textContent = "Biggest gap · "+gap[0]; $("mGap").textContent = gap[2];
  const cb=$("mChecks"); cb.innerHTML="";
  CHECKS.forEach(([k,label])=>{ const l=document.createElement("label"); l.className="toggle"; l.innerHTML=`<span></span><input type="checkbox">`; l.querySelector("span").textContent=label;
    const inp=l.querySelector("input"); inp.checked=!!S.checks[k]; inp.onchange=()=>{ S.checks[k]=inp.checked; save(); renderMe(); }; cb.appendChild(l); });
  const cs=$("mCase"); cs.innerHTML="";
  const items=[...S.crowns.map(c=>({t:c.title, crown:true, c})), ...Array.from({length:S.sashes},(_,i)=>({t:`${SHORT[Math.min(S.level,4)]} sash ${i+1}`}))];
  if(!items.length){ cs.innerHTML=`<div class="card" style="grid-column:1/-1;text-align:center;font-size:14px;color:var(--muted)">Win sash rounds on the Stage to fill your case.</div>`; }
  items.forEach(it=>{ const d=document.createElement(it.crown?"button":"div"); d.className="card"; d.style.cssText="padding:12px 6px;display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;font-size:12px;font-weight:600;color:var(--ink)";
    d.innerHTML = it.crown ? `<svg width="40" height="29" viewBox="0 0 100 72" aria-hidden="true"><polygon points="6,58 6,26 17,42 28,20 39,42 50,10 61,42 72,20 83,42 94,26 94,58" fill="#D4AF37"/></svg><span></span>` : `<div style="width:44px;height:14px;margin:7px 0;background:#6A3093;transform:rotate(-12deg);border-radius:3px"></div><span></span>`;
    d.querySelector("span").textContent=it.t; if(it.crown){ d.setAttribute("aria-label",`Share ${it.t} card`); d.onclick=()=>openCard(it.c); } cs.appendChild(d); });
  renderStory(); renderPath(); renderAccount(); renderPersonaMini();
  const bk=$("mBank"); bk.innerHTML="";
  const entries=Object.entries(S.bank||{}).filter(([q,e])=>[e.point,e.reason,e.close].some(Boolean));
  if(!entries.length){ bk.innerHTML=`<div class="muted" style="font-size:14px">Tap “Coach me” after any answer to build and save your best version here.</div>`; }
  entries.reverse().forEach(([q,e])=>{ const d=document.createElement("details"); d.style.cssText="border-bottom:1px solid #F0E8F5;padding:8px 0";
    d.innerHTML=`<summary style="cursor:pointer;font-size:14px;font-weight:600"></summary><p style="margin:8px 0 6px;font-size:14px;line-height:1.5"></p><div class="row between"><span class="muted" style="font-size:12px"></span><button class="chip" style="height:36px;font-size:13px">Practice again</button></div>`;
    d.querySelector("summary").textContent=q; d.querySelector("p").textContent=[e.point,e.reason,e.close].filter(Boolean).join(" ");
    d.querySelector(".muted").textContent = e.best ? `Best: ${e.best.secs} s · ${e.best.fillers} fillers · ${Number(e.best.score).toFixed(1)}` : "Written in Prep Studio";
    d.querySelector("button").onclick=()=>openCoach(q, e.cat, ""); bk.appendChild(d); });
  $("mSound").checked=S.sound;
}
$("mSound").onchange=()=>{ S.sound=$("mSound").checked; save(); };

/* ---------- my story: key life moments the coach can draw on ---------- */
const STORY_IDEAS=["A childhood memory","A hard chapter I got through","Becoming a wife","Becoming a mother","A career milestone","Something I built","A person who shaped me","A time I helped someone","Starting over","Why I’m competing"];
function renderStory(){
  const box=$("mStory"); box.innerHTML="";
  (S.story||[]).forEach(m=>{ const d=document.createElement("details"); d.style.cssText="border:1px solid var(--line);border-radius:14px;padding:10px 12px";
    d.innerHTML=`<summary style="cursor:pointer;font-weight:600;font-size:14px"></summary><p style="margin:8px 0 4px;font-size:14px;line-height:1.5"></p><p class="muted" style="margin:0 0 8px;font-size:13px"></p><button class="chip" style="height:36px;font-size:13px;color:var(--err)">Delete</button>`;
    d.querySelector("summary").textContent=m.title; d.querySelector("p").textContent=m.text; d.querySelector(".muted").textContent=m.lesson?("Taught me: "+m.lesson):"";
    d.querySelector("button").onclick=()=>{ if(confirm("Delete this moment?")){ S.story=S.story.filter(x=>x.id!==m.id); save(); renderStory(); } };
    box.appendChild(d); });
  if(!(S.story||[]).length) box.innerHTML=`<span class="muted" style="font-size:13px">No moments yet — start with 3 to 5.</span>`;
  const ideas=$("mStoryIdeas"); if(!ideas.children.length) STORY_IDEAS.forEach(t=>{ const b=document.createElement("button"); b.className="chip"; b.style.cssText="height:34px;font-size:12px;padding:0 10px"; b.textContent=t; b.onclick=()=>{ $("msTitle").value=t; $("msText").focus(); }; ideas.appendChild(b); });
}
let msTalking=false;
$("msTalk").style.display = SR ? "" : "none";
$("msTalk").onclick=()=>{
  if(msTalking){ stopCoachRec(); msTalking=false; $("msTalk").textContent="Talk it out"; return; }
  const base=$("msText").value.trim(); msTalking=startCoachRec(t=>{ $("msText").value=(base?base+" ":"")+t; }, ()=>{ msTalking=false; $("msTalk").textContent="Talk it out"; });
  if(msTalking) $("msTalk").textContent="Stop";
};
$("msSave").onclick=()=>{
  const title=$("msTitle").value.trim(), text=$("msText").value.trim(), lesson=$("msLesson").value.trim();
  if(!title || !text){ toast("Add a title and what happened"); return; }
  if(msTalking){ stopCoachRec(); msTalking=false; $("msTalk").textContent="Talk it out"; }
  S.story=S.story||[]; S.story.push({id:Date.now().toString(36), title, text, lesson}); save();
  $("msTitle").value=""; $("msText").value=""; $("msLesson").value=""; $("mStoryAdd").open=false; renderStory(); toast("Moment saved to your story");
};
$("mReset").onclick=()=>{ if(confirm("Reset all progress on this phone? This can’t be undone.")){ const keep={name:S.name,division:S.division,finale:S.finale,setup:true}; S=Object.assign({},DEFAULT,keep); save(); show("home"); toast("Progress reset"); } };

/* ---------- pageant diary: a private journal for real pageants ---------- */
const ENTRY_TYPES=["Rehearsal","Interview","Onstage","Mentor session","Photoshoot","Event day","Reflection"];
const MOODS=["Nervous","Unsure","Okay","Good","Confident","Like a queen"];
let dEdit=null, dTalking=false, dCurId=null;
const fmtDate = d => d ? new Date(d+"T00:00:00").toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"}) : "";
function pageantName(id){ const p=(S.pageants||[]).find(x=>x.id===id); return p ? p.name : ""; }
function renderDiary(){
  // real pageants
  const pb=$("dPageants"); pb.innerHTML="";
  if(!(S.pageants||[]).length) pb.innerHTML=`<div class="muted" style="font-size:14px">Add the real pageants you’re competing in.</div>`;
  (S.pageants||[]).forEach(p=>{
    const n=(S.diary||[]).filter(e=>e.pageant===p.id).length;
    const d=document.createElement("div"); d.className="card"; d.style.cssText="display:flex;flex-direction:column;gap:8px;padding:14px 16px";
    d.innerHTML=`<div class="row between"><b class="serif" style="font-size:18px;color:var(--royal)"></b><span class="muted" style="font-size:12px"></span></div><span class="muted" style="font-size:13px"></span><div class="row" style="gap:8px"><input type="text" placeholder="Result / title won (after the finale)" maxlength="60" style="height:44px;font-size:14px"><button class="chip" style="height:44px;flex-shrink:0">Save</button></div>`;
    d.querySelector("b").textContent=p.name; d.querySelectorAll(".muted")[0].textContent=`${n} entr${n===1?"y":"ies"}`;
    d.querySelectorAll(".muted")[1].textContent=[p.start&&fmtDate(p.start), p.end&&("Finale "+fmtDate(p.end))].filter(Boolean).join(" · ") || "Dates not set";
    const inp=d.querySelector("input"); inp.value=p.result||"";
    d.querySelector("button").onclick=()=>{ p.result=inp.value.trim(); save(); toast(p.result?"Result saved 👑":"Saved"); };
    pb.appendChild(d);
  });
  // filter
  const f=$("dFilter"), cur=f.value||"all";
  f.innerHTML=`<option value="all">All entries</option>`+(S.pageants||[]).map(p=>`<option value="${p.id}"></option>`).join("");
  [...f.options].slice(1).forEach((o,i)=>o.textContent=S.pageants[i].name);
  f.value=[...f.options].some(o=>o.value===cur)?cur:"all";
  // entries
  const list=$("dList"); list.innerHTML="";
  const entries=(S.diary||[]).filter(e=>f.value==="all"||e.pageant===f.value).slice().sort((a,b)=>(b.date||"").localeCompare(a.date||""));
  if(!entries.length) list.innerHTML=`<div class="card muted" style="font-size:14px;text-align:center">No entries yet. Write after each rehearsal, interview or mentor session — future you will thank you.</div>`;
  entries.forEach(e=>{
    const d=document.createElement("button"); d.className="card"; d.style.cssText="text-align:left;display:flex;flex-direction:column;gap:6px;color:var(--ink);width:100%";
    d.innerHTML=`<div class="row between" style="width:100%"><span class="label"></span><span class="muted" style="font-size:12px"></span></div><span style="font-size:14px;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden"></span><span class="muted" style="font-size:12px"></span>`;
    d.querySelector(".label").textContent=[e.type, pageantName(e.pageant)].filter(Boolean).join(" · ")||"Entry";
    d.querySelectorAll(".muted")[0].textContent=fmtDate(e.date);
    d.querySelector("span[style*='line-clamp']").textContent=e.what||e.well||"(no notes)";
    const qn=(e.qs||[]).length; d.querySelectorAll(".muted")[1].textContent=[e.mood&&("Felt: "+e.mood), qn&&(qn+" real question"+(qn>1?"s":"")), e.media&&(e.media+" photo"+(e.media>1?"s/videos":"/video"))].filter(Boolean).join(" · ");
    d.onclick=()=>openEntry(e.id); list.appendChild(d);
  });
}
$("dpSave").onclick=()=>{ const name=$("dpName").value.trim(); if(!name){ toast("Name the pageant"); return; }
  S.pageants=S.pageants||[]; S.pageants.push({id:"p"+Date.now().toString(36), name, start:$("dpStart").value, end:$("dpEnd").value, result:""});
  if(!S.finale && $("dpEnd").value) S.finale=$("dpEnd").value;
  save(); $("dpName").value=""; $("dpStart").value=""; $("dpEnd").value=""; $("dPgAdd").open=false; renderDiary(); toast("Pageant added"); };
$("dFilter").onchange=renderDiary;
$("dNew").onclick=()=>{ $("deGrateful").placeholder=""; $("deWhat").placeholder="Talk or type — the moments you want to remember"; openEntry(null); };
function chipGroup(boxId, options, value){ const box=$(boxId); box.innerHTML=""; options.forEach(o=>{ const b=document.createElement("button"); b.className="chip"+(o===value?" on":""); b.style.cssText="height:38px;font-size:13px;padding:0 12px"; b.textContent=o; b.onclick=()=>{ box.dataset.value = box.dataset.value===o ? "" : o; [...box.children].forEach(c=>c.classList.toggle("on", c.textContent===box.dataset.value)); }; box.appendChild(b); }); box.dataset.value=value||""; }
function openEntry(id){
  const e = id ? S.diary.find(x=>x.id===id) : null; dEdit = e ? e.id : null; dCurId = e ? e.id : "d"+Date.now().toString(36);
  renderEntryMedia();
  $("deTitle").textContent = e ? "Diary entry" : "New diary entry";
  $("deDate").value = e ? e.date : today();
  const sel=$("dePageant"); sel.innerHTML=`<option value="">— None —</option>`+(S.pageants||[]).map(p=>`<option value="${p.id}"></option>`).join(""); [...sel.options].slice(1).forEach((o,i)=>o.textContent=S.pageants[i].name);
  sel.value = e ? (e.pageant||"") : ($("dFilter").value!=="all" ? $("dFilter").value : ((S.pageants||[]).slice(-1)[0]||{}).id||"");
  chipGroup("deType", ENTRY_TYPES, e&&e.type); chipGroup("deMood", MOODS, e&&e.mood);
  $("deWhat").value=e?e.what:""; $("deQs").value=e?(e.qs||[]).join("\n"):""; $("deWell").value=e?e.well:""; $("deImprove").value=e?e.improve:""; $("deFeedback").value=e?e.feedback:""; $("deGrateful").value=e?e.grateful:"";
  $("deDelete").style.display = e ? "" : "none"; $("deTalk").style.display = SR ? "" : "none";
  // practise real questions straight from the entry
  const old=$("deQsPractice"); if(old) old.remove();
  if(e && (e.qs||[]).length){ const box=document.createElement("div"); box.id="deQsPractice"; box.style.cssText="display:flex;flex-direction:column;gap:6px";
    e.qs.forEach(q=>{ const b=document.createElement("button"); b.className="chip"; b.style.cssText="height:auto;min-height:42px;padding:8px 12px;text-align:left;font-size:13px;line-height:1.35"; b.textContent="Practice: "+q; b.onclick=()=>openCoach(q,"From my diary",""); box.appendChild(b); });
    $("deQs").parentNode.appendChild(box); }
  show("entry");
}
$("deTalk").onclick=()=>{
  if(dTalking){ stopCoachRec(); dTalking=false; $("deTalk").textContent="Talk it out"; return; }
  const base=$("deWhat").value.trim(); dTalking=startCoachRec(t=>{ $("deWhat").value=(base?base+" ":"")+t; }, ()=>{ dTalking=false; $("deTalk").textContent="Talk it out"; });
  if(dTalking) $("deTalk").textContent="Stop";
};
$("deSave").onclick=async()=>{
  if(dTalking){ stopCoachRec(); dTalking=false; $("deTalk").textContent="Talk it out"; }
  const entry={ date:$("deDate").value||today(), pageant:$("dePageant").value, type:$("deType").dataset.value||"", mood:$("deMood").dataset.value||"",
    what:$("deWhat").value.trim(), qs:$("deQs").value.split("\n").map(s=>s.trim()).filter(Boolean).slice(0,20), well:$("deWell").value.trim(),
    improve:$("deImprove").value.trim(), feedback:$("deFeedback").value.trim(), grateful:$("deGrateful").value.trim() };
  try{ entry.media=(await MediaDB.byEntry(dCurId)).length; }catch(e){ entry.media=0; }
  if(!entry.what && !entry.qs.length && !entry.well && !entry.improve && !entry.feedback && !entry.grateful && !entry.media){ toast("Write something or add a photo first"); return; }
  S.diary=S.diary||[];
  if(dEdit){ Object.assign(S.diary.find(x=>x.id===dEdit), entry); } else { S.diary.push(Object.assign({id:dCurId}, entry)); touchStreak(); }
  save(); toast(entry.qs.length ? `Saved · ${entry.qs.length} real question${entry.qs.length>1?"s":""} ready to practice` : "Diary entry saved"); dEdit=null; show("diary");
};
$("deDelete").onclick=()=>{ if(dEdit && confirm("Delete this diary entry and its photos and videos?")){ const id=dEdit; S.diary=S.diary.filter(x=>x.id!==id); save(); MediaDB.delEntry(id).catch(()=>{}); dEdit=null; show("diary"); } };
$("deBack").onclick=()=>{ if(dTalking){ stopCoachRec(); dTalking=false; } if(!dEdit && dCurId) MediaDB.delEntry(dCurId).catch(()=>{}); dEdit=null; show("diary"); };

/* ---------- account (Google sign-in, see auth.js) ---------- */
let authState={state:"off", user:null};
function renderAccount(){
  const box=$("mAccount"); if(!box) return;
  const {state,user}=authState;
  box.style.display = state==="off" ? "none" : "";
  if(state==="off") return;
  if(user){
    box.innerHTML=`<div class="row between"><div style="display:flex;flex-direction:column;gap:2px;min-width:0"><b style="font-size:15px"></b><span class="muted" style="font-size:13px;overflow:hidden;text-overflow:ellipsis"></span></div><span style="font-size:12px;font-weight:700;color:${state==="error"?"var(--err)":"var(--ok)"};white-space:nowrap"></span></div><div class="row" style="gap:8px;margin-top:10px"><button class="chip" id="acOut" style="height:40px">Sign out</button><button class="chip" id="acDel" style="height:40px;color:var(--err)">Delete my account</button></div>`;
    box.querySelector("b").textContent=user.displayName||S.name||"Signed in"; box.querySelector(".muted").textContent=user.email||"";
    box.querySelector("span[style*='nowrap']").textContent = state==="syncing" ? "Syncing…" : state==="error" ? "Couldn’t sync" : "Saved to your account";
    $("acOut").onclick=()=>window.PRAuth.signOut();
    $("acDel").onclick=async()=>{ if(confirm("Delete your PageantRize account and its saved data from the cloud? Your progress on this phone stays.")){ try{ await window.PRAuth.deleteAccount(); toast("Account deleted"); }catch(e){ toast("Couldn’t delete — sign in again and retry"); } } };
  } else {
    box.innerHTML=`<b style="font-size:15px">Save your progress</b><p class="muted" style="margin:4px 0 10px;font-size:13px">Sign in to keep your crowns, story, diary and answers safe on every device — and to join your friends’ pageants.</p><button class="btn white" id="acIn" style="border:1px solid var(--line);height:50px;font-size:16px;gap:10px"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M45 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8c-.5 2.8-2.1 5.1-4.4 6.7v5.5h7.1c4.2-3.8 6.5-9.5 6.5-16.2z"/><path fill="#34A853" d="M24 46c5.9 0 10.9-2 14.5-5.3l-7.1-5.5c-2 1.3-4.5 2.1-7.4 2.1-5.7 0-10.5-3.8-12.2-9H4.5v5.7C8.1 41.1 15.5 46 24 46z"/><path fill="#FBBC05" d="M11.8 28.3c-.4-1.3-.7-2.7-.7-4.3s.3-3 .7-4.3V14H4.5C3 17 2 20.4 2 24s1 7 2.5 10l7.3-5.7z"/><path fill="#EA4335" d="M24 10.8c3.2 0 6.1 1.1 8.4 3.3l6.3-6.3C34.9 4.2 29.9 2 24 2 15.5 2 8.1 6.9 4.5 14l7.3 5.7c1.7-5.2 6.5-8.9 12.2-8.9z"/></svg>Continue with Google</button>`;
    $("acIn").onclick=async()=>{ try{ await window.PRAuth.signIn(); }catch(e){ toast("Sign-in didn’t finish — please try again"); } };
  }
}
// Sign-in gate: once Firebase is configured, everyone signs in after the welcome screen.
const AUTH_ON = !!window.PR_FIREBASE;
let offlineOk=false;
function needsLogin(){ return AUTH_ON && S.setup && !offlineOk && !authState.user; }
function renderLogin(){
  const st=authState.state, btn=$("lgGoogle");
  if(st==="signed-out"){ btn.disabled=false; $("lgLabel").textContent="Continue with Google"; $("lgMsg").textContent=""; $("lgOffline").style.display="none"; }
  else if(st==="off" || st==="error"){ btn.disabled = st==="off"; $("lgLabel").textContent="Continue with Google"; $("lgMsg").textContent = st==="off" ? "Can’t reach sign-in right now (are you offline?)." : "Sign-in didn’t finish — please try again."; $("lgOffline").style.display=""; }
  else { btn.disabled=true; $("lgLabel").textContent="Checking your account…"; }
}
$("lgGoogle").onclick=async()=>{
  if(!window.PRAuth) return;
  $("lgGoogle").disabled=true; $("lgLabel").textContent="Opening Google…";
  try{ await window.PRAuth.signIn(); }catch(e){ authState={state:"error",user:null}; renderLogin(); }
};
$("lgOffline").onclick=()=>{ offlineOk=true; show("home"); toast("Offline for now — sign in later from Me"); };
window.addEventListener("pr-auth", e=>{
  const was=authState.user; authState=e.detail; renderAccount();
  const active=((document.querySelector(".screen.active")||{}).id||"").replace("s-","");
  if(authState.user){
    if(!S.name && authState.user.displayName){ S.name=authState.user.displayName.split(" ")[0]; save(); }
    if(active==="login"){ show("home"); if(!was) toast(`Welcome, ${S.name||"queen"} 👑`); }
  } else if(needsLogin() && active!=="welcome"){ show("login"); }
  if(active==="login" || needsLogin()) renderLogin();
});

/* ---------- diary photos & videos: kept privately on the phone (IndexedDB) ---------- */
const MediaDB = {
  db:null,
  open(){ if(this.db) return Promise.resolve(this.db); return new Promise((res,rej)=>{ const r=indexedDB.open("pageantrize-media",1);
    r.onupgradeneeded=()=>{ const st=r.result.createObjectStore("media",{keyPath:"id"}); st.createIndex("entry","entry"); };
    r.onsuccess=()=>{ this.db=r.result; res(this.db); }; r.onerror=()=>rej(r.error); }); },
  async tx(mode, fn){ const db=await this.open(); return new Promise((res,rej)=>{ const t=db.transaction("media",mode); const out=fn(t.objectStore("media")); t.oncomplete=()=>res(out&&out.result!==undefined?out.result:out); t.onerror=()=>rej(t.error); }); },
  put(rec){ return this.tx("readwrite", s=>{ s.put(rec); }); },
  del(id){ return this.tx("readwrite", s=>{ s.delete(id); }); },
  byEntry(entry){ return this.tx("readonly", s=>s.index("entry").getAll(entry)).then(r=>(r||[]).sort((a,b)=>a.created-b.created)); },
  async delEntry(entry){ const list=await this.byEntry(entry); for(const m of list) await this.del(m.id); }
};
let mediaUrls=[];
async function compressPhoto(file){
  const bmp=await createImageBitmap(file); const max=1440, sc=Math.min(1, max/Math.max(bmp.width,bmp.height));
  const c=document.createElement("canvas"); c.width=Math.round(bmp.width*sc); c.height=Math.round(bmp.height*sc); c.getContext("2d").drawImage(bmp,0,0,c.width,c.height);
  return new Promise(res=>c.toBlob(b=>res({blob:b,w:c.width,h:c.height}),"image/jpeg",0.85));
}
function videoDuration(blob){ return new Promise(res=>{ const v=document.createElement("video"); v.preload="metadata"; v.muted=true; const u=URL.createObjectURL(blob);
  v.onloadedmetadata=()=>{ const d=v.duration; URL.revokeObjectURL(u); res(isFinite(d)?d:0); }; v.onerror=()=>{ URL.revokeObjectURL(u); res(0); }; v.src=u; }); }
async function renderEntryMedia(){
  mediaUrls.forEach(u=>URL.revokeObjectURL(u)); mediaUrls=[];
  const box=$("deMedia"); box.innerHTML="";
  let list=[]; try{ list=await MediaDB.byEntry(dCurId); }catch(e){}
  $("deMediaCount").textContent = list.length ? `${list.length} added` : "";
  $("deReel").style.display = list.length ? "" : "none";
  list.forEach(m=>{
    const u=URL.createObjectURL(m.blob); mediaUrls.push(u);
    const cell=document.createElement("div"); cell.style.cssText="position:relative;aspect-ratio:1;border-radius:10px;overflow:hidden;background:#EFE6F7";
    cell.innerHTML = m.type==="video" ? `<video muted playsinline preload="metadata" style="width:100%;height:100%;object-fit:cover"></video><span style="position:absolute;left:6px;bottom:6px;background:rgba(0,0,0,.55);color:#fff;font-size:11px;padding:2px 6px;border-radius:8px">${Math.round(m.dur||0)}s</span>` : `<img alt="" style="width:100%;height:100%;object-fit:cover">`;
    cell.firstElementChild.src = u + (m.type==="video" ? "#t=0.1" : "");
    const x=document.createElement("button"); x.setAttribute("aria-label","Remove"); x.textContent="×"; x.style.cssText="position:absolute;top:4px;right:4px;width:28px;height:28px;border-radius:14px;border:none;background:rgba(36,26,46,.7);color:#fff;font-size:18px;line-height:1";
    x.onclick=async()=>{ await MediaDB.del(m.id); renderEntryMedia(); };
    cell.appendChild(x); box.appendChild(cell);
  });
}
$("deFiles").onchange=async()=>{
  const files=[...$("deFiles").files]; $("deFiles").value="";
  let existing=[]; try{ existing=await MediaDB.byEntry(dCurId); }catch(e){}
  let added=0, skipped=0;
  for(const f of files){
    if(existing.length+added>=12){ skipped++; continue; }
    try{
      if(f.type.startsWith("image/")){ const p=await compressPhoto(f); await MediaDB.put({id:"m"+Date.now().toString(36)+Math.random().toString(36).slice(2,6), entry:dCurId, type:"photo", blob:p.blob, w:p.w, h:p.h, created:Date.now()}); added++; }
      else if(f.type.startsWith("video/")){ if(f.size>150*1024*1024){ skipped++; continue; } const d=await videoDuration(f); await MediaDB.put({id:"m"+Date.now().toString(36)+Math.random().toString(36).slice(2,6), entry:dCurId, type:"video", blob:f, dur:d, created:Date.now()}); added++; }
    }catch(e){ skipped++; }
  }
  if(skipped) toast(`Added ${added}. ${skipped} skipped (max 12 per entry, videos under 150 MB).`); else if(added) toast(`Added ${added}`);
  renderEntryMedia();
};

/* ---------- reel maker: animated vertical video from an entry's photos & clips ---------- */
const REEL_STYLES = {
  "Royal":  {bg:"#3B1259", bg2:"#1E0733", accent:"#D4AF37", text:"#FFFFFF", soft:"#E3D8EC"},
  "Glam":   {bg:"#141018", bg2:"#000000", accent:"#E3C76A", text:"#FFFFFF", soft:"#D8CFC0"},
  "Blush":  {bg:"#EFE6F7", bg2:"#D9C6EA", accent:"#6A3093", text:"#3B1259", soft:"#5A4670"}
};
let reelCtx=null, reelUrl=null;
function openReel(entryId){
  const e=(S.diary||[]).find(x=>x.id===entryId)||{};
  reelCtx={entryId, style:"Royal"};
  const pg=pageantName(e.pageant||$("dePageant").value);
  $("rlTitle").value = pg || S.name || "My pageant journey";
  $("rlSub").value = [e.type||$("deType").dataset.value, fmtDate(e.date||$("deDate").value)].filter(Boolean).join(" · ");
  $("rlInfo").textContent = "Your photos and clips become a vertical reel with a royal title card. Made on your phone — nothing is uploaded.";
  const box=$("rlStyle"); box.innerHTML=""; Object.keys(REEL_STYLES).forEach(k=>{ const b=document.createElement("button"); b.className="chip"+(k===reelCtx.style?" on":""); b.textContent=k; b.onclick=()=>{ reelCtx.style=k; [...box.children].forEach(c=>c.classList.toggle("on",c.textContent===k)); }; box.appendChild(b); });
  ["rlProgressBox","rlDone"].forEach(id=>$(id).style.display="none"); $("rlVideo").style.display="none"; $("rlCanvas").style.display="none"; $("rlMake").disabled=false; $("rlMake").textContent="Create my reel";
  show("reel");
}
$("deReel").onclick=()=>openReel(dCurId);
$("rlBack").onclick=()=>{ const v=$("rlVideo"); v.pause(); if(reelCtx && reelCtx.entryId && S.diary.find(x=>x.id===reelCtx.entryId)) openEntry(reelCtx.entryId); else show("entry"); };
function pickMime(){ const c=["video/mp4;codecs=avc1","video/mp4","video/webm;codecs=vp9","video/webm"]; for(const m of c){ if(window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) return m; } return ""; }
function drawCrown(x, cx, cy, size, color){ const s=size/100; x.save(); x.translate(cx-50*s, cy-36*s); x.scale(s,s); x.fillStyle=color; x.beginPath(); [[6,58],[6,26],[17,42],[28,20],[39,42],[50,10],[61,42],[72,20],[83,42],[94,26],[94,58]].forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b)); x.closePath(); x.fill(); x.fillRect(6,61,88,7); x.restore(); }
function coverDraw(x, src, sw, sh, W, H, zoom){ const sc=Math.max(W/sw, H/sh)*zoom; const dw=sw*sc, dh=sh*sc; x.drawImage(src, (W-dw)/2, (H-dh)/2, dw, dh); }
$("rlMake").onclick=async()=>{
  const mime=pickMime();
  if(!mime || !HTMLCanvasElement.prototype.captureStream){ toast("This browser can’t create videos — try Safari on iPhone or Chrome"); return; }
  let media=[]; try{ media=await MediaDB.byEntry(reelCtx.entryId); }catch(e){}
  if(!media.length){ toast("Add photos or videos first"); return; }
  $("rlMake").disabled=true; $("rlMake").textContent="Creating…"; $("rlProgressBox").style.display="flex"; $("rlDone").style.display="none"; $("rlVideo").style.display="none";
  try{ await Promise.all([document.fonts.load('700 80px "Playfair Display"'), document.fonts.load('italic 500 40px "Playfair Display"'), document.fonts.load('600 30px Inter')]); }catch(e){}
  const st=REEL_STYLES[reelCtx.style], W=720, H=1280, cv=$("rlCanvas"), x=cv.getContext("2d");
  cv.style.display="block";
  // build the timeline
  const segs=[{type:"intro",dur:2.4}];
  for(const m of media){
    if(m.type==="photo"){ const img=await createImageBitmap(m.blob); segs.push({type:"photo", img, dur:2.6}); }
    else { const v=document.createElement("video"); v.muted=true; v.playsInline=true; v.preload="auto"; v.src=URL.createObjectURL(m.blob);
      await new Promise(r=>{ v.oncanplay=r; v.onerror=r; setTimeout(r,4000); }); segs.push({type:"video", vid:v, dur:Math.max(1.5, Math.min(5, m.dur||4))}); }
  }
  segs.push({type:"outro",dur:2.4});
  const total=segs.reduce((a,s)=>a+s.dur,0);
  const title=$("rlTitle").value.trim(), sub=$("rlSub").value.trim();
  const stream=cv.captureStream(30); const chunks=[];
  const rec=new MediaRecorder(stream,{mimeType:mime, videoBitsPerSecond:4_000_000});
  rec.ondataavailable=e=>{ if(e.data && e.data.size) chunks.push(e.data); };
  const done=new Promise(r=>rec.onstop=r);
  const textBlock=(lines, y, font, color)=>{ x.font=font; x.fillStyle=color; x.textAlign="center"; lines.forEach((l,i)=>x.fillText(l, W/2, y+i*parseInt(font.match(/(\d+)px/)[1])*1.2)); };
  let segIdx=-1, segStart=0; const t0=performance.now();
  rec.start(250);
  await new Promise(resolve=>{
    function frame(){
      const t=(performance.now()-t0)/1000;
      if(t>=total){ resolve(); return; }
      let acc=0, i=0; while(i<segs.length && acc+segs[i].dur<=t){ acc+=segs[i].dur; i++; }
      const s=segs[Math.min(i,segs.length-1)], lt=t-acc;
      if(i!==segIdx){ segIdx=i; segStart=acc; if(s.type==="video"){ try{ s.vid.currentTime=0; s.vid.play(); }catch(e){} } }
      const fade=Math.min(1, lt/0.35, (s.dur-lt)/0.35);
      // background
      const g=x.createLinearGradient(0,0,0,H); g.addColorStop(0,st.bg); g.addColorStop(1,st.bg2); x.globalAlpha=1; x.fillStyle=g; x.fillRect(0,0,W,H);
      x.globalAlpha=Math.max(0,fade);
      if(s.type==="intro" || s.type==="outro"){
        const p=Math.min(1, lt/0.8), ease=1-Math.pow(1-p,3);
        drawCrown(x, W/2, 470 - (1-ease)*60, 230*(0.8+0.2*ease), st.accent);
        if(s.type==="intro"){ x.font='700 64px "Playfair Display", Georgia, serif'; const lines=wrap(x, title, 620).slice(0,3); textBlock(lines, 680, '700 64px "Playfair Display", Georgia, serif', st.text); if(sub) textBlock([sub], 700+lines.length*77, '500 32px Inter, sans-serif', st.soft); }
        else { textBlock(["Rise to the crown."], 680, 'italic 500 52px "Playfair Display", Georgia, serif', st.text); textBlock(["PageantRize by TechDIVA"], 770, '600 30px Inter, sans-serif', st.soft); textBlock(["pageantrize.com"], 815, '600 28px Inter, sans-serif', st.accent); }
      } else {
        const zoom=1+0.12*(lt/s.dur);
        if(s.type==="photo") coverDraw(x, s.img, s.img.width, s.img.height, W, H, zoom);
        else if(s.vid.videoWidth) coverDraw(x, s.vid, s.vid.videoWidth, s.vid.videoHeight, W, H, 1.02);
        const sh=x.createLinearGradient(0,H*0.62,0,H); sh.addColorStop(0,"rgba(0,0,0,0)"); sh.addColorStop(1,"rgba(0,0,0,.65)"); x.fillStyle=sh; x.fillRect(0,H*0.62,W,H*0.38);
        drawCrown(x, W/2, H-150, 64, "#D4AF37");
        textBlock([title], H-80, '700 34px "Playfair Display", Georgia, serif', "#FFFFFF");
      }
      x.globalAlpha=1;
      $("rlProgress").style.width=Math.round(t/total*100)+"%"; $("rlStatus").textContent=`Creating your reel… ${Math.round(t/total*100)}%`;
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
  rec.stop(); await done;
  segs.forEach(s=>{ if(s.vid){ s.vid.pause(); URL.revokeObjectURL(s.vid.src); } });
  const type=mime.split(";")[0], ext=type.includes("mp4")?"mp4":"webm";
  const blob=new Blob(chunks,{type});
  if(reelUrl) URL.revokeObjectURL(reelUrl); reelUrl=URL.createObjectURL(blob);
  cv.style.display="none"; $("rlProgressBox").style.display="none";
  const v=$("rlVideo"); v.src=reelUrl; v.style.display="block"; v.play().catch(()=>{});
  $("rlSave").href=reelUrl; $("rlSave").setAttribute("download",`pageantrize-reel.${ext}`);
  const file=new File([blob],`pageantrize-reel.${ext}`,{type});
  const canShare=navigator.canShare && navigator.canShare({files:[file]});
  $("rlShare").style.display = canShare ? "" : "none";
  $("rlShare").onclick=async()=>{ try{ await navigator.share({files:[file], title, text:`${title} 👑 #PageantRize`}); }catch(e){} };
  $("rlDone").style.display="flex"; $("rlMake").disabled=false; $("rlMake").textContent="Create again";
  toast(`Your ${Math.round(total)}-second reel is ready`);
};

/* ---------- my pageant persona ---------- */
const PL = window.PR_PERSONA || {professions:[],roles:[],styles:[]};
let psPhotoUrl=null;
const P_ = () => (S.persona = S.persona || {roles:[]});
const city = s => String(s||"").split(",")[0].trim();
const article = w => (/^[aeiou]/i.test(w)?"an ":"a ")+w;
function personaParts(){
  const p=P_(), prof=PL.professions.find(x=>x.id===p.prof), style=PL.styles.find(x=>x.id===p.style);
  const own=(p.profOwn||"").trim();
  const profPhrase = own ? (/^(a|an|the)\s/i.test(own)?own:article(own)) : prof ? prof.phrase : "";
  const nick = prof ? prof.nick : own ? own.replace(/^(a|an)\s/i,"").replace(/^./,c=>c.toUpperCase()) : "";
  const roleMap={"Immigrant / global citizen":"global citizen","Comeback queen":"comeback queen","Fur mom":"proud fur mom"};
  const roles=(p.roles||[]).map(r=>article((roleMap[r]||r).toLowerCase()));
  const rolesP = roles.length>1 ? roles.slice(0,-1).join(", ")+" and "+roles[roles.length-1] : roles[0]||"";
  const words = (p.words||"").split(/[,·]/).map(w=>w.trim()).filter(Boolean).slice(0,3);
  const w3 = words.length ? words : (style ? style.words : []);
  const from=city(p.from), live=city(p.live);
  const title = [style&&style.name, [nick, from&&("from "+from)].filter(Boolean).join(" ")].filter(Boolean).join(" · ");
  return {p, prof, style, profPhrase, nick, rolesP, w3, from, live, title};
}
function bestMoment(cause){ const st=S.story||[]; if(!st.length) return null; return st.map(m=>({m,s:overlap((cause||"")+" "+((P_().roles||[]).join(" ")), m.title+" "+m.text+" "+m.lesson)})).sort((a,b)=>b.s-a.s)[0].m; }
// Four pillars of a great introduction: who I am · what shaped me · what I do now · my purpose ahead.
const PILLARS = [
  ["who", "Who I am", "Name, where you’re from, the roles that define you"],
  ["journey", "My journey — what shaped me", "One real moment and the lesson it taught you"],
  ["now", "What I’m doing now", "Your work and impact today"],
  ["purpose", "My purpose going forward", "Your cause and what you’ll do with the crown"]
];
function pillarDrafts(){
  const x=personaParts(), name=S.name||"[Your name]", cause=(x.p.cause||"").trim(), m=bestMoment(cause), L=crownLinksFor()[0];
  const lesson = m && m.lesson ? " It taught me "+m.lesson.replace(/^(it )?taught me\s*/i,"").replace(/\.$/,"")+"." : "";
  const who = [`I’m ${name}${x.from?` from ${x.p.from}`:""}${x.live&&x.live!==x.from?`, now living in ${x.p.live}`:""}.`,
    x.rolesP ? `I’m ${x.rolesP}.` : ""].filter(Boolean).join(" ");
  const journey = m ? `${m.text.trim()}${lesson}` : L ? `${L[1]} ${L[2]}` : "";
  const now = x.profPhrase ? `Today I’m ${x.profPhrase}.${x.p.nowDoing?` Right now I’m ${x.p.nowDoing.replace(/\.$/,"")}.`:""}` : (x.p.nowDoing||"");
  const myQuote = (x.p.quote||"").trim(); const quoteLine = myQuote ? (/[.!?”"]$/.test(myQuote) ? myQuote : myQuote+".") : "";
  const purpose = [cause ? `I’m here to champion ${cause}.` : "", L ? L[4] : "", quoteLine || (x.style ? x.style.closer : "")].filter(Boolean).join(" ");
  return {who, journey, now, purpose};
}
function pillarsNow(){
  const d=pillarDrafts(), own=S.pillars||{}, ed=S.pillarsEdited||{}, out={};
  PILLARS.forEach(([k])=>{ out[k] = ed[k] && (own[k]||"").trim() ? own[k].trim() : d[k]; });
  return out;
}
function personaIntros(){
  const x=personaParts(), name=S.name||"[Your name]", P=pillarsNow(), cause=(x.p.cause||"").trim();
  const first = t => sentences(t)[0] || t || "";
  const s10 = `Hi, I’m ${name}${x.from?` from ${x.from}`:""}${x.profPhrase?` — ${x.profPhrase}`:""}${cause?`, here to champion ${cause}`:""}.`;
  const s30 = ["Good evening!", P.who, first(P.journey), first(P.now), first(P.purpose)].filter(Boolean).join(" ");
  const s60 = ["Good evening, judges.", P.who, P.journey, P.now, P.purpose].filter(Boolean).join(" ");
  return [["10-second",s10,10],["30-second",s30,30],["60-second",s60,60]];
}
function chipToggle(box, label, on, multi, onClick){ const b=document.createElement("button"); b.className="chip"+(on?" on":""); b.style.cssText="height:38px;font-size:13px;padding:0 12px"; b.textContent=label; b.onclick=onClick; box.appendChild(b); }
function renderPersonaCard(){
  const x=personaParts();
  $("psStyleName").textContent = x.p.sig ? x.p.sig.toUpperCase() : x.style ? x.style.name.toUpperCase() : "YOUR PAGEANT PERSONA";
  renderCrownLinks(); renderSignature();
  $("psTitle").textContent = S.name ? `${S.name}` : "Your name";
  $("psTag").textContent = x.title ? x.title : "Pick what you do and your pageant style below";
  const facts=[x.p.quote&&("“"+x.p.quote.replace(/^[“"]|[”"]$/g,"")+"”"), x.profPhrase&&x.profPhrase.replace(/^./,c=>c.toUpperCase()), x.rolesP&&x.rolesP.replace(/^./,c=>c.toUpperCase()), x.p.cause&&("Platform: "+x.p.cause), x.style&&("Superpower: "+x.style.superpower)].filter(Boolean);
  $("psFacts").innerHTML=""; facts.forEach(f=>{ const d=document.createElement("span"); d.textContent=f; $("psFacts").appendChild(d); });
  $("psWords").innerHTML=""; x.w3.forEach(w=>{ const s=document.createElement("span"); s.className="pill"; s.style.cssText="padding:4px 10px;border-radius:12px;background:rgba(212,175,55,.18);color:#F1D886;font-size:12px;font-weight:700"; s.textContent=w; $("psWords").appendChild(s); });
  $("psCard").style.background = x.style ? `linear-gradient(160deg, ${x.style.color}, #24093A)` : "var(--royal)";
  $("psCrown").style.display = S.crowns.length ? "" : "none";
  const ph=$("psPhoto"); if(psPhotoUrl){ ph.style.backgroundImage=`url(${psPhotoUrl})`; ph.textContent=""; } else { ph.style.backgroundImage="none"; ph.textContent=(S.name||"Q").charAt(0).toUpperCase(); }
  const box=$("psIntros"); box.innerHTML="";
  personaIntros().forEach(([label,text,secs])=>{
    const n=wc(text), est=Math.round(n/2.5);
    const d=document.createElement("div"); d.style.cssText="border:1px solid var(--line);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:8px";
    d.innerHTML=`<div class="row between"><b style="font-size:14px"></b><span class="muted" style="font-size:12px"></span></div><p style="margin:0;font-size:14px;line-height:1.5"></p><div class="row" style="gap:8px"><button class="chip" style="height:38px;font-size:13px">Copy</button><button class="chip on" style="height:38px;font-size:13px">Practice</button></div>`;
    d.querySelector("b").textContent=label+" introduction"; d.querySelector(".muted").textContent=`${n} words · about ${est} s${est>secs*1.25?" — trim a little":""}`;
    d.querySelector("p").textContent=text;
    const [cp,pr]=d.querySelectorAll("button");
    cp.onclick=async()=>{ try{ await navigator.clipboard.writeText(text); toast("Copied"); }catch(e){ toast("Couldn’t copy"); } };
    pr.onclick=()=>openCoach(`Introduce yourself in about ${secs} seconds.`, "Introduction", text);
    box.appendChild(d);
  });
}
async function loadPersonaPhoto(){ try{ const list=await MediaDB.byEntry("persona"); if(psPhotoUrl) URL.revokeObjectURL(psPhotoUrl); psPhotoUrl = list.length ? URL.createObjectURL(list[list.length-1].blob) : null; }catch(e){ psPhotoUrl=null; } }
async function openPersona(){
  const p=P_();
  if($("psNow")) $("psNow").value=p.nowDoing||"";
  if($("psQuote")) $("psQuote").value=p.quote||"";
  $("psFrom").value=p.from||""; $("psLive").value=p.live||""; $("psProfOwn").value=p.profOwn||""; $("psCause").value=p.cause||""; $("psWordsIn").value=p.words||"";
  const pb=$("psProf"); pb.innerHTML=""; PL.professions.forEach(pr=>chipToggle(pb, pr.label, p.prof===pr.id, false, ()=>{ p.prof = p.prof===pr.id ? "" : pr.id; [...pb.children].forEach(c=>c.classList.toggle("on", PL.professions.find(z=>z.label===c.textContent).id===p.prof)); renderPersonaCard(); }));
  const rb=$("psRoles"); rb.innerHTML=""; PL.roles.forEach(r=>chipToggle(rb, r, (p.roles||[]).includes(r), true, (e)=>{ p.roles=p.roles||[]; const i=p.roles.indexOf(r); if(i>=0) p.roles.splice(i,1); else p.roles.push(r); e.currentTarget.classList.toggle("on"); renderPersonaCard(); }));
  const cb=$("psCauseIdeas"); if(cb){ cb.innerHTML=""; (PL.causes||[]).forEach(([label,cause])=>{ const c=document.createElement("button"); c.type="button"; c.className="chip"+(p.cause===cause?" on":""); c.style.cssText="height:auto;min-height:34px;padding:6px 10px;font-size:12px;text-align:left;line-height:1.3"; c.textContent=label;
    c.onclick=()=>{ p.cause=cause; $("psCause").value=cause; [...cb.children].forEach(b=>b.classList.toggle("on", b===c)); renderPersonaCard(); }; cb.appendChild(c); }); }
  const sb=$("psStyles"); sb.innerHTML="";
  PL.styles.forEach(s=>{ const b=document.createElement("button"); b.className="card"; b.style.cssText=`text-align:left;display:flex;gap:12px;align-items:center;padding:12px;width:100%;color:var(--ink);${p.style===s.id?"border:2px solid "+s.color+";background:#FBF6FF":""}`;
    b.innerHTML=`<span style="width:14px;height:14px;border-radius:50%;flex-shrink:0;background:${s.color}"></span><span style="display:flex;flex-direction:column;gap:2px"><b style="font-size:15px"></b><span class="muted" style="font-size:13px"></span></span>`;
    b.querySelector("b").textContent=s.name; b.querySelector(".muted").textContent=s.tagline;
    b.onclick=()=>{ p.style = p.style===s.id ? "" : s.id; openPersonaStyles(); renderPersonaCard(); };
    sb.appendChild(b); });
  renderFavorites();
  await loadPersonaPhoto(); renderPersonaCard(); show("persona");
}
function openPersonaStyles(){ const p=P_(); [...$("psStyles").children].forEach((b,i)=>{ const s=PL.styles[i]; b.style.border = p.style===s.id ? "2px solid "+s.color : ""; b.style.background = p.style===s.id ? "#FBF6FF" : ""; }); }
["psFrom","psLive","psProfOwn","psCause","psWordsIn"].forEach(id=>$(id).addEventListener("input",()=>{ const p=P_(); p.from=$("psFrom").value.trim(); p.live=$("psLive").value.trim(); p.profOwn=$("psProfOwn").value.trim(); p.cause=$("psCause").value.trim(); p.words=$("psWordsIn").value.trim(); renderPersonaCard(); }));
$("psFile").onchange=async()=>{ const f=$("psFile").files[0]; $("psFile").value=""; if(!f) return;
  try{ const ph=await compressPhoto(f); await MediaDB.delEntry("persona"); await MediaDB.put({id:"persona-photo-"+Date.now(), entry:"persona", type:"photo", blob:ph.blob, w:ph.w, h:ph.h, created:Date.now()}); await loadPersonaPhoto(); renderPersonaCard(); toast("Photo added — it stays on this phone"); }catch(e){ toast("Couldn’t use that photo"); } };
$("psSave").onclick=()=>{ save(); toast("Persona saved 👑"); show("me"); };
$("psBack").onclick=()=>{ save(); show("me"); };
$("mPersona").onclick=openPersona;
async function renderPersonaMini(){
  const x=personaParts(), box=$("mPersona");
  await loadPersonaPhoto();
  box.innerHTML=`<span style="width:56px;height:56px;border-radius:50%;flex-shrink:0;padding:3px;background:conic-gradient(#D4AF37,#F1D886,#D4AF37)"><span style="display:flex;width:100%;height:100%;border-radius:50%;background:#5A2685 center/cover no-repeat;align-items:center;justify-content:center;color:#F1D886;font:700 22px 'Playfair Display',serif"></span></span><span style="display:flex;flex-direction:column;gap:2px;min-width:0"><span class="label"></span><b style="font-size:15px;line-height:1.3"></b><span class="muted" style="font-size:13px"></span></span>`;
  const av=box.querySelector("span span"); if(psPhotoUrl){ av.style.backgroundImage=`url(${psPhotoUrl})`; } else av.textContent=(S.name||"Q").charAt(0).toUpperCase();
  box.querySelector(".label").textContent = x.style ? x.style.name : "My pageant persona";
  box.querySelector("b").textContent = x.title || "Build your persona — Diva, Tech Queen, Healer…";
  box.querySelector(".muted").textContent = x.style ? x.style.tagline : "Get your persona card and personalized introductions";
}
// shareable persona card (1080×1350, Instagram portrait)
$("psShare").onclick=async()=>{
  const x=personaParts(); try{ await Promise.all([document.fonts.load('700 90px "Playfair Display"'), document.fonts.load('600 36px Inter')]); }catch(e){}
  const W=1080,H=1350, c=document.createElement("canvas"); c.width=W; c.height=H; const g=c.getContext("2d");
  const bg=g.createLinearGradient(0,0,W,H); bg.addColorStop(0, x.style?x.style.color:"#3B1259"); bg.addColorStop(1,"#1E0733"); g.fillStyle=bg; g.fillRect(0,0,W,H);
  const cx=W/2, cy=380, r=200;
  g.save(); g.beginPath(); g.arc(cx,cy,r+14,0,Math.PI*2); g.fillStyle="#D4AF37"; g.fill(); g.beginPath(); g.arc(cx,cy,r,0,Math.PI*2); g.clip();
  if(psPhotoUrl){ const img=await createImageBitmap(await (await fetch(psPhotoUrl)).blob()); const sc=Math.max(2*r/img.width,2*r/img.height); g.drawImage(img, cx-img.width*sc/2, cy-img.height*sc/2, img.width*sc, img.height*sc); }
  else { g.fillStyle="#5A2685"; g.fillRect(cx-r,cy-r,2*r,2*r); g.fillStyle="#F1D886"; g.font='700 160px "Playfair Display", Georgia, serif'; g.textAlign="center"; g.textBaseline="middle"; g.fillText((S.name||"Q").charAt(0).toUpperCase(), cx, cy+8); }
  g.restore(); if(S.crowns.length) drawCrown(g, cx, cy-r-40, 170, "#D4AF37");
  g.textAlign="center"; g.textBaseline="alphabetic";
  g.fillStyle="#F1D886"; g.font='700 34px Inter, sans-serif'; g.fillText((x.style?x.style.name:"My pageant persona").toUpperCase().split("").join(" "), cx, 690);
  g.fillStyle="#FFFFFF"; g.font='700 96px "Playfair Display", Georgia, serif'; g.fillText(S.name||"Queen", cx, 810);
  g.fillStyle="#EFE6F7"; g.font='italic 500 44px "Playfair Display", Georgia, serif'; wrap(g, x.title.replace(/^The [^·]+· /,"")||"", 900).slice(0,2).forEach((l,i)=>g.fillText(l, cx, 885+i*56));
  g.fillStyle="#E3D8EC"; g.font='500 34px Inter, sans-serif'; const lines=[x.style&&("Superpower: "+x.style.superpower), x.p.cause&&("Platform: "+x.p.cause)].filter(Boolean);
  let y=1010; lines.forEach(l=>wrap(g,l,920).slice(0,2).forEach(w=>{ g.fillText(w,cx,y); y+=46; }));
  if(x.w3.length){ g.fillStyle="#F1D886"; g.font='700 36px Inter, sans-serif'; g.fillText(x.w3.join("  ·  "), cx, Math.max(y+30,1170)); }
  g.fillStyle="#CDBEDD"; g.font='500 30px Inter, sans-serif'; g.fillText("PageantRize by TechDIVA · pageantrize.com", cx, 1300);
  const blob=await new Promise(r=>c.toBlob(r,"image/png")); const file=new File([blob],"my-pageant-persona.png",{type:"image/png"});
  if(navigator.canShare && navigator.canShare({files:[file]})){ try{ await navigator.share({files:[file], title:"My pageant persona", text:`${x.style?x.style.name:"My persona"} 👑 #PageantRize`}); }catch(e){} }
  else { const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="my-pageant-persona.png"; a.click(); toast("Persona card saved"); }
};

/* ---------- my pageant path ---------- */
function renderPath(){
  const box=$("mPathPresets"); box.innerHTML="";
  Object.entries(PATH_PRESETS).forEach(([name,p])=>{ const b=document.createElement("button"); b.className="chip"+(SHORT.join("|")===p.join("|")?" on":""); b.style.cssText="height:38px;font-size:13px;padding:0 12px"; b.textContent=name;
    b.onclick=()=>{ p.forEach((v,i)=>$("mPath"+i).value=v); }; box.appendChild(b); });
  SHORT.forEach((v,i)=>{ $("mPath"+i).value=v; });
}
$("mPathSave").onclick=()=>{
  const p=[0,1,2,3,4].map(i=>$("mPath"+i).value.trim().slice(0,30));
  if(p.some(x=>!x)){ toast("Give every stage a name"); return; }
  S.path=p; save(); applyPath(); renderMe(); toast(`Your path: ${p[0]} → ${p[4]}`);
};

/* ---------- pageant game setup: who you are + which journey ---------- */
const AV_FACE = `<circle cx="32" cy="36" r="13" fill="#E8B996"/><path d="M18 36c0-12 6-18 14-18s14 6 14 18c-2-6-6-9-14-9s-12 3-14 9z" fill="#3B2314"/><path d="M14 64c2-11 9-15 18-15s16 4 18 15z" fill="#6A3093"/>`;
const AVATARS = {
  contestant: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="#3B1259"/>${AV_FACE}<polygon points="22,20 22,12 27,16 32,8 37,16 42,12 42,20" fill="#D4AF37"/><path d="M20 52l24 10" stroke="#D4AF37" stroke-width="4"/></svg>`,
  mentor: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="#2F6B8F"/>${AV_FACE}<polygon points="50,8 52.5,14 59,14 54,18 56,24 50,20 44,24 46,18 41,14 47.5,14" fill="#D4AF37"/><rect x="24" y="52" width="16" height="10" rx="2" fill="#fff"/><path d="M32 52v10" stroke="#2F6B8F" stroke-width="1.5"/></svg>`,
  supporter: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="#B4436C"/>${AV_FACE}<circle cx="11" cy="44" r="7" fill="#D4AF37"/><circle cx="53" cy="44" r="7" fill="#D4AF37"/><path d="M32 60c-6-4-9-7-9-10a4 4 0 0 1 9-2 4 4 0 0 1 9 2c0 3-3 6-9 10z" fill="#fff"/></svg>`
};
const ROLES = [
  {id:"contestant", label:"Contestant", sub:"I’m competing"},
  {id:"mentor",     label:"Mentor",     sub:"I guide queens"},
  {id:"supporter",  label:"Supporter",  sub:"I cheer them on"}
];
const OWN_KINDS = {
  city:      {label:"My city",             place:"City name",         ph:"e.g. Boston",           make:p=>[`${p} Rising Queen`,`Mrs ${p}`,`Mrs ${p} Metro`,"Mrs State","Mrs National"]},
  school:    {label:"School & college",    place:"School or college", ph:"e.g. Wellesley",        make:p=>[`${p} Debut`,`${p} Class Queen`,`${p} Queen`,"Alumni Queen","Community Queen"]},
  community: {label:"Community / society", place:"Community name",    ph:"e.g. Riverside Society",make:p=>[`${p} Debut`,`${p} Queen`,"Neighborhood Queen","City Queen","State Queen"]},
  friends:   {label:"Friends & family",    place:"Group name",        ph:"e.g. Book Club",        make:p=>[`${p} Debut`,`${p} Spotlight`,`${p} Finalist`,`${p} Runner-up`,`${p} Queen`]}
};
let gm = {};
function gmPathFor(){
  if(gm.mode==="classic") return PATH_PRESETS.Classic.slice();
  if(gm.mode==="real"){
    const name=$("gmName").value.trim(), title=$("gmTitle").value.trim(), big=$("gmBig").value.trim();
    const t = title || name || "The crown";
    return ["Audition","Finalist","Grand Finale", t, big || `${t} Ambassador`].map(x=>x.slice(0,30));
  }
  const k=OWN_KINDS[gm.kind||"city"], p=($("gmPlace").value.trim()||k.ph.replace("e.g. ","")).slice(0,18);
  return k.make(p).map(x=>x.slice(0,30));
}
function gmRender(){
  const rb=$("gmRoles"); rb.innerHTML="";
  ROLES.forEach(r=>{ const b=document.createElement("button"); b.type="button"; b.className="role"+(gm.role===r.id?" on":""); b.setAttribute("aria-pressed", gm.role===r.id);
    b.innerHTML=AVATARS[r.id]+`<span></span><span style="font-weight:400;font-size:11px;opacity:.8"></span>`;
    b.children[1].textContent=r.label; b.children[2].textContent=r.sub;
    b.onclick=()=>{ gm.role=r.id; gmRender(); }; rb.appendChild(b); });
  const helping = gm.role!=="contestant";
  $("gmJourneyLabel").textContent = helping ? "The pageant I’m cheering for" : "My pageant";
  const opts = [
    {id:"real",    t: helping ? "A real pageant" : "I’m competing in a real pageant", s:"Use its real crown titles, place and date"},
    {id:"classic", t:"Start with the classic journey", s:"New to pageants? Rising Queen → Mrs World"},
    {id:"own",     t:"Build my own journey", s:"City, school, community or friends — make it a game"}
  ];
  const ob=$("gmOptions"); ob.innerHTML="";
  opts.forEach(o=>{ const b=document.createElement("button"); b.type="button"; b.className="opt"+(gm.mode===o.id?" on":""); b.innerHTML="<b></b><span></span>";
    b.children[0].textContent=o.t; b.children[1].textContent=o.s; b.onclick=()=>{ gm.mode=o.id; gmRender(); }; ob.appendChild(b); });
  $("gmReal").style.display = gm.mode==="real" ? "flex" : "none";
  $("gmOwn").style.display = gm.mode==="own" ? "flex" : "none";
  if(gm.mode==="own"){
    const kb=$("gmOwnKind"); kb.innerHTML="";
    Object.entries(OWN_KINDS).forEach(([id,k])=>{ const c=document.createElement("button"); c.type="button"; c.className="chip"+((gm.kind||"city")===id?" on":""); c.style.cssText="height:38px;font-size:13px;padding:0 12px"; c.textContent=k.label;
      c.onclick=()=>{ gm.kind=id; gmRender(); }; kb.appendChild(c); });
    const k=OWN_KINDS[gm.kind||"city"]; $("gmPlaceLabel").textContent=k.place; $("gmPlace").placeholder=k.ph;
  }
  gmPreview();
}
function gmPreview(){ $("gmPreview").textContent = gmPathFor().join("  →  "); }
["gmName","gmTitle","gmBig","gmPlace"].forEach(id=>$(id).addEventListener("input", gmPreview));
function openGame(){
  const g=S.game||{};
  gm = {role:g.role||"contestant", mode:g.mode||"classic", kind:g.kind||"city"};
  $("gmName").value=g.name||""; $("gmTitle").value=g.title||""; $("gmBig").value=g.big||""; $("gmLoc").value=g.location||""; $("gmDate").value=g.date||S.finale||""; $("gmPlace").value=g.place||"";
  gmRender(); show("game");
}
$("gmGo").onclick=()=>{
  if(gm.mode==="real" && !$("gmName").value.trim()){ toast("Add the pageant’s name"); $("gmName").focus(); return; }
  const g={role:gm.role, mode:gm.mode, kind:gm.kind, name:$("gmName").value.trim().slice(0,50), title:$("gmTitle").value.trim(), big:$("gmBig").value.trim(),
    location:$("gmLoc").value.trim().slice(0,50), date:$("gmDate").value, place:$("gmPlace").value.trim()};
  S.game=g; S.path=gmPathFor(); applyPath();
  if(gm.mode==="real"){
    if(g.date) S.finale=g.date;
    S.pageants=S.pageants||[];
    const ex=S.pageants.find(p=>p.name.toLowerCase()===g.name.toLowerCase());
    if(ex){ ex.location=g.location; if(g.date) ex.end=g.date; }
    else S.pageants.push({id:"p"+Date.now().toString(36), name:g.name, location:g.location, start:"", end:g.date, result:""});
  }
  save();
  if(needsLogin()){ show("login"); renderLogin(); } else show("home");
};
$("mGame").onclick=openGame;

/* ---------- cheer notes: little sparks of joy, extra for pageant week ---------- */
const CHEERS = [
  "Hey sister, what makes you happy? Bring that smile on stage.",
  "You didn’t come this far to only come this far. Shine, queen.",
  "Your story is your superpower. Tell it like you mean it.",
  "Breathe in confidence, breathe out doubt.",
  "The crown is already in your heart. The stage just gets to see it.",
  "Drink your water, rest your feet, and remember why you started.",
  "A slip on stage? Smile through it. Queens recover beautifully.",
  "You’re not competing against them. You’re showing up as you.",
  "Somebody out there is inspired just because you said yes to this.",
  "Shoulders back, chin up, heart open. You’ve got this.",
  "Your family, your work, your why — that’s what makes you unforgettable.",
  "Pause. Smile. Then answer. Ten seconds is plenty for a queen.",
  "Be kind to your pageant sisters today. Kindness is always crowned.",
  "Pick one thing you love about yourself today and say it out loud.",
  "Nervous means you care. Let it turn into sparkle.",
  "You are more than a sash. You are the woman wearing it.",
  "Walk like you already own the room. Because you do.",
  "Your voice matters. Let them hear it, slow and clear.",
  "Celebrate the small wins: you showed up, you practiced, you grew.",
  "Win or learn — either way, you rise.",
  "Glow tip: sleep is the best highlighter. Rest tonight, queen.",
  "Lift another woman today. Watch how high you both go.",
  "Your smile is your first answer. Lead with it.",
  "A mother, a leader, a dreamer — and a queen. All at once."
];
const WEEK_CHEERS = [
  "It’s pageant week! Pack snacks, safety pins and your biggest smile.",
  "Pageant week reminder: hydrate, stretch, and laugh with your sisters.",
  "Backstage butterflies? Take three slow breaths and own the walk.",
  "Pageant week: lay out tomorrow’s outfit tonight. Future you says thanks.",
  "Every rehearsal counts. Every smile counts. You count.",
  "Finale is close. Trust your practice — you’ve already done the work."
];
const SUPPORT_CHEERS = [
  "Text your queen: “So proud of you — go shine!”",
  "Make a cheer sign with her name in big sparkly letters.",
  "Remind her to eat and drink water. Supporters save the day.",
  "Tell her one thing she does better than anyone you know."
];
const GRATITUDE = [
  "Name one person who believed in you before you believed in yourself.",
  "What’s one thing your body did for you today? Thank it.",
  "Who taught you to be brave? Send them a thank-you today.",
  "What small moment made you smile this week?",
  "Which pageant sister made this journey better? Tell her.",
  "What’s one thing about your life right now you once wished for?",
  "Thank someone at home who makes your pageant dream possible.",
  "What lesson from a hard day are you grateful for now?",
  "Which part of your story are you proudest of?",
  "What’s one thing you love about where you come from?",
  "Who in your family will you think of when you walk on stage?",
  "What made today a little easier? Write it down."
];
const SISTERHOOD = [
  "One queen’s crown doesn’t dim another’s. We all shine together.",
  "Pin her sash, fix her hem, cheer her name. That’s sisterhood.",
  "Behind every queen is a sister who said, “You’ve got this.”",
  "We came as strangers and we leave as sisters.",
  "Her win is not your loss. Clap loudest for your sisters.",
  "Share the safety pins, the snacks and the courage.",
  "Real queens straighten each other’s crowns.",
  "A pageant ends in one night. Sisterhood lasts a lifetime.",
  "Tell a pageant sister what you admire about her today.",
  "When one of us grows, all of us grow.",
  "Backstage kindness is the most beautiful thing on show.",
  "Every sister in that lineup has a story. Ask her to tell you hers."
];
// Short public-domain lines, with who wrote them.
const QUOTES = [
  ["I’m not afraid of storms, for I’m learning how to sail my ship.", "Louisa May Alcott, Little Women"],
  ["Though she be but little, she is fierce.", "William Shakespeare, A Midsummer Night’s Dream"],
  ["Be not afraid of greatness.", "William Shakespeare, Twelfth Night"],
  ["This above all: to thine own self be true.", "William Shakespeare, Hamlet"],
  ["My courage always rises at every attempt to intimidate me.", "Jane Austen, Pride and Prejudice"],
  ["There is no charm equal to tenderness of heart.", "Jane Austen, Emma"],
  ["I am no bird; and no net ensnares me.", "Charlotte Brontë, Jane Eyre"],
  ["I would always rather be happy than dignified.", "Charlotte Brontë, Jane Eyre"],
  ["“Hope” is the thing with feathers.", "Emily Dickinson"],
  ["Optimism is the faith that leads to achievement.", "Helen Keller, Optimism"],
  ["Trust thyself: every heart vibrates to that iron string.", "Ralph Waldo Emerson, Self-Reliance"],
  ["A journey of a thousand miles begins with a single step.", "Lao Tzu, Tao Te Ching"]
];
// For the days a Mrs contestant asks herself “why am I here?”
const WHY_NOTES = [
  "Why am I here? Because after years of putting everyone first, I chose to put my dreams on the list too.",
  "Mrs pageantry gives married women a stage that says: your story didn’t end at marriage — it got deeper.",
  "You’re here to find your voice again. Every rehearsal is you saying, “I still matter.”",
  "Many women come to Mrs pageants feeling invisible — and leave seen, heard and celebrated.",
  "Your children are watching you chase a dream. That lesson is worth more than any crown.",
  "This is where a homemaker, a doctor and a CEO stand side by side as equals. You belong in that lineup.",
  "Pageant training builds skills for life: speaking with confidence, walking into any room, telling your story.",
  "You’re building a sisterhood of women who understand exactly what your journey has been.",
  "Mrs pageants turn a woman’s platform into action — your cause gets a microphone.",
  "You’re here to prove “too late” is a myth. Women find themselves again at 30, 40, 50 and beyond.",
  "Every time you practice your intro, you’re rewriting the story you tell yourself.",
  "You’re not here to be perfect. You’re here to be powerful, and to show other women they can be too.",
  "The confidence you build here follows you home — into your work, your family and your community.",
  "Some women come for the crown and leave with something bigger: themselves.",
  "You are here because someone needs to see a woman like you on that stage."
];
const CHEER_MODES = [
  {id:"why", label:"My why"},
  {id:"cheer", label:"Cheer"}, {id:"gratitude", label:"Gratitude"}, {id:"sister", label:"Sisterhood"}, {id:"quote", label:"Quotes"}
];
function inPageantWeek(){ const d=daysToFinale(); return d!==null && d>=0 && d<=7; }
function cheerPool(){
  const g=S.game||{}, m=S.cheerMode||"cheer";
  if(m==="why") return WHY_NOTES;
  if(m==="gratitude") return GRATITUDE;
  if(m==="sister") return SISTERHOOD;
  if(m==="quote") return QUOTES.map(q=>q[0]);
  let pool = CHEERS.slice();
  if(inPageantWeek()) pool = WEEK_CHEERS.concat(WEEK_CHEERS, pool);
  if(g.role && g.role!=="contestant") pool = SUPPORT_CHEERS.concat(pool);
  return pool;
}
let cheerIdx = null;
function renderCheer(){
  const pool=cheerPool(), g=S.game||{};
  if(cheerIdx===null){ const n=parseInt(today().split("-").join(""),10); cheerIdx = n % pool.length; }
  const nm = (S.name||"").split(" ")[0];
  let txt = pool[cheerIdx % pool.length];
  if(nm && (g.role||"contestant")==="contestant" && txt.startsWith("Hey sister")) txt = txt.replace("Hey sister", "Hey "+nm);
  $("hCheerTxt").textContent = txt;
  const m=S.cheerMode||"cheer";
  $("hCheerL").textContent = m==="why" ? "Why I’m here" : m==="gratitude" ? "Gratitude note" : m==="sister" ? "Sisterhood note" : m==="quote" ? "Words to rise by" : inPageantWeek() ? "Pageant week cheer" : "Today’s cheer";
  const q = m==="quote" ? QUOTES.find(x=>x[0]===txt) : null;
  $("hCheerBy").style.display = q ? "" : "none"; $("hCheerBy").textContent = q ? "— "+q[1] : "";
  $("hCheerDiary").style.display = m==="gratitude" ? "" : "none";
  const mb=$("hCheerModes"); mb.innerHTML="";
  CHEER_MODES.forEach(x=>{ const c=document.createElement("button"); c.type="button"; c.className="chip"+(m===x.id?" on":""); c.style.cssText="height:32px;font-size:12px;padding:0 10px"; c.textContent=x.label;
    c.onclick=()=>{ S.cheerMode=x.id; cheerIdx=null; save(); renderCheer(); }; mb.appendChild(c); });
  const role = ROLES.find(r=>r.id===(g.role||"contestant"));
  const bits = [role.label]; if(g.mode==="real" && g.name) bits.push(g.name); if(g.mode==="real" && g.location) bits.push(g.location);
  $("hGameTag").textContent = bits.join(" · ");
}
$("hCheerNext").onclick=()=>{ const n=cheerPool().length; cheerIdx = (cheerIdx + 1 + Math.floor(Math.random()*(n-1))) % n; renderCheer(); };
$("hCheerShare").onclick=async ()=>{
  const by = $("hCheerBy").style.display==="none" ? "" : " "+$("hCheerBy").textContent;
  const text = `${$("hCheerTxt").textContent}${by} 👑\n— sent with PageantRize · pageantrize.com`;
  if(navigator.share){ try{ await navigator.share({text}); }catch(e){} }
  else { try{ await navigator.clipboard.writeText(text); toast("Copied — paste it to your sister"); }catch(e){ toast("Couldn’t copy"); } }
};

$("hCheerDiary").onclick=()=>{ const prompt=$("hCheerTxt").textContent; openEntry(null);
  $("deGrateful").placeholder=prompt; $("deWhat").placeholder="Gratitude note: "+prompt; setTimeout(()=>$("deGrateful").focus(),300); };

/* ---------- Pageant Week planner: schedule, looks, scan a photo, calendar reminders ---------- */
const LOOK_CHECKS = ["Outfit ready","Shoes","Jewelry","Hair & makeup","Packed"];
let evCur = null, evIsNew = false, wkScanEvents = [], evPhotoUrl = null;
function wkEvents(){ S.week = S.week || []; return S.week; }
function evSort(a,b){ return (a.date||"9999").localeCompare(b.date||"9999") || (a.time||"99").localeCompare(b.time||"99"); }
function fmtDay(d){ if(!d) return "Date to be set"; const t=today(), tm=new Date(Date.now()+86400000).toISOString().slice(0,10);
  if(d===t) return "Today"; if(d===tm) return "Tomorrow";
  return new Date(d+"T12:00:00").toLocaleDateString(undefined,{weekday:"long", month:"short", day:"numeric"}); }
function fmtTime(t){ if(!t) return ""; const [h,m]=t.split(":").map(Number); return new Date(2000,0,1,h,m).toLocaleTimeString(undefined,{hour:"numeric", minute:"2-digit"}); }
function evWhen(e){ return e.time ? fmtTime(e.time)+(e.end?" – "+fmtTime(e.end):"") : "Time to be set"; }
function lookDone(e){ return (e.checks||[]).length; }
function nextEvent(){
  const now=new Date(), t=today(), hm=String(now.getHours()).padStart(2,"0")+":"+String(now.getMinutes()).padStart(2,"0");
  return wkEvents().slice().sort(evSort).find(e=>e.date && (e.date>t || (e.date===t && (!e.time || (e.end||e.time)>=hm))));
}
function renderWeek(){
  renderPackList();
  const list=wkEvents().slice().sort(evSort), box=$("wkList"); box.innerHTML="";
  const nx=nextEvent(), now=$("wkNow");
  if(nx){
    now.innerHTML=`<span class="label" style="color:#E3C76A">Next up</span><b class="serif" style="font-size:22px;line-height:1.25"></b><span style="font-size:14px;opacity:.9"></span><span style="font-size:14px"></span>`;
    now.children[1].textContent=nx.title||"Event"; now.children[2].textContent=`${fmtDay(nx.date)} · ${evWhen(nx)}${nx.place?" · "+nx.place:""}`;
    now.children[3].textContent = nx.outfit ? `Wear: ${nx.outfit} · look ${lookDone(nx)}/${LOOK_CHECKS.length} ready` : `Plan your look for this one — tap it below.`;
    now.style.cursor="pointer"; now.onclick=()=>openEvent(nx.id);
  } else {
    now.innerHTML=`<span class="label" style="color:#E3C76A">Your pageant week</span><b class="serif" style="font-size:20px;line-height:1.3">Snap your schedule and we’ll set up your week.</b><span style="font-size:14px;opacity:.9">Rehearsals, interviews, the finale — with what to wear and a reminder before each one.</span>`;
    now.onclick=null; now.style.cursor="";
  }
  const ready=list.filter(e=>lookDone(e)>=LOOK_CHECKS.length).length;
  $("wkLooks").textContent = list.length ? `${ready}/${list.length} looks ready` : "";
  $("wkIcs").style.display = list.some(e=>e.date) ? "" : "none";
  if(!list.length){ box.innerHTML=`<div class="muted" style="font-size:14px">No events yet.</div>`; return; }
  let lastDay=null;
  list.forEach(e=>{
    if(e.date!==lastDay){ lastDay=e.date; const h=document.createElement("div"); h.className="label"; h.style.marginTop="6px"; h.textContent=fmtDay(e.date); box.appendChild(h); }
    const d=document.createElement("button"); d.type="button"; d.className="card"; d.style.cssText="text-align:left;display:flex;gap:12px;align-items:center;width:100%;font:inherit;color:inherit";
    const past = e.date && e.date<today();
    d.innerHTML=`<div style="min-width:64px;font-weight:700;color:var(--amethyst);font-size:13px"></div><div style="flex:1;display:flex;flex-direction:column;gap:2px"><b style="font-size:15px"></b><span class="muted" style="font-size:12px"></span></div><span style="font-size:12px;font-weight:700"></span>`;
    d.children[0].textContent = e.time ? fmtTime(e.time) : "—";
    d.children[1].children[0].textContent = e.title||"Event";
    d.children[1].children[1].textContent = [e.place, e.outfit?("Wear: "+e.outfit):""].filter(Boolean).join(" · ") || "Tap to plan your look";
    const n=lookDone(e); d.children[2].textContent = `${n}/${LOOK_CHECKS.length}`; d.children[2].style.color = n>=LOOK_CHECKS.length ? "#2F6B4F" : "#8A6A10";
    if(past) d.style.opacity=".55";
    d.onclick=()=>openEvent(e.id); box.appendChild(d);
  });
}
function openWeek(){ show("week"); renderWeek(); }
let weekFrom="home";
$("wkBack").onclick=()=>show(weekFrom);
$("wkAdd").onclick=()=>openEvent(null);

async function renderEvPhoto(){
  if(evPhotoUrl){ URL.revokeObjectURL(evPhotoUrl); evPhotoUrl=null; }
  const box=$("evPhoto"); box.innerHTML="";
  let list=[]; try{ list=await MediaDB.byEntry("ev-"+evCur.id); }catch(e){}
  if(!list.length) return;
  evPhotoUrl=URL.createObjectURL(list[list.length-1].blob);
  box.innerHTML=`<img alt="My look" style="width:96px;height:120px;object-fit:cover;border-radius:12px"><button class="chip" style="height:34px;font-size:12px;padding:0 10px">Remove photo</button>`;
  box.children[0].src=evPhotoUrl;
  box.children[1].onclick=async()=>{ await MediaDB.delEntry("ev-"+evCur.id); renderEvPhoto(); };
}
function openEvent(id){
  const e = id ? wkEvents().find(x=>x.id===id) : null;
  evIsNew = !e; evCur = e ? JSON.parse(JSON.stringify(e)) : {id:"e"+Date.now().toString(36), date:(nextEvent()||{}).date||today(), checks:[]};
  $("evTitle").textContent = e ? "Event" : "New event";
  $("evName").value=evCur.title||""; $("evDate").value=evCur.date||""; $("evTime").value=evCur.time||""; $("evEnd").value=evCur.end||"";
  $("evPlace").value=evCur.place||""; $("evOutfit").value=evCur.outfit||""; $("evNotes").value=evCur.notes||"";
  const cb=$("evChecks"); cb.innerHTML="";
  LOOK_CHECKS.forEach(c=>{ const b=document.createElement("button"); b.type="button"; b.className="chip"+((evCur.checks||[]).includes(c)?" on":""); b.style.cssText="height:36px;font-size:13px;padding:0 12px"; b.textContent=((evCur.checks||[]).includes(c)?"✓ ":"")+c;
    b.onclick=()=>{ const s=new Set(evCur.checks||[]); s.has(c)?s.delete(c):s.add(c); evCur.checks=[...s]; b.classList.toggle("on", s.has(c)); b.textContent=(s.has(c)?"✓ ":"")+c; }; cb.appendChild(b); });
  $("evDelete").style.display = e ? "" : "none";
  show("event"); renderEvPhoto();
}
$("evPhotoFile").onchange=async ev=>{ const f=ev.target.files[0]; ev.target.value=""; if(!f) return;
  try{ const p=await compressPhoto(f); await MediaDB.delEntry("ev-"+evCur.id); await MediaDB.put({id:"evp-"+evCur.id+"-"+Date.now(), entry:"ev-"+evCur.id, type:"photo", blob:p.blob, w:p.w, h:p.h, created:Date.now()}); renderEvPhoto(); toast("Look saved — it stays on this phone"); }
  catch(e){ toast("Couldn’t use that photo"); } };
$("evSave").onclick=()=>{
  const title=$("evName").value.trim(); if(!title){ toast("Give the event a name"); $("evName").focus(); return; }
  Object.assign(evCur, {title, date:$("evDate").value, time:$("evTime").value, end:$("evEnd").value, place:$("evPlace").value.trim(), outfit:$("evOutfit").value.trim(), notes:$("evNotes").value.trim()});
  const arr=wkEvents(), i=arr.findIndex(x=>x.id===evCur.id); if(i>=0) arr[i]=evCur; else arr.push(evCur);
  save(); evIsNew=false; openWeek(); toast("Saved");
};
$("evDelete").onclick=()=>{ if(!confirm("Delete this event?")) return; S.week=wkEvents().filter(x=>x.id!==evCur.id); MediaDB.delEntry("ev-"+evCur.id).catch(()=>{}); save(); openWeek(); };
$("evBack").onclick=()=>{ if(evIsNew) MediaDB.delEntry("ev-"+evCur.id).catch(()=>{}); openWeek(); };

/* --- reading a schedule photo, on the phone (Tesseract, loaded only when needed) --- */
const MONTHS=["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
function iso(y,m,d){ const dt=new Date(y,m,d); if(dt.getMonth()!==m) return ""; return `${y}-${String(m+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`; }
function guessYear(m,d){ const now=new Date(), y=now.getFullYear(); const dt=new Date(y,m,d); return (now-dt > 60*86400000) ? y+1 : y; }
function to24(h,m,ap){ h=+h; m=+(m||0); ap=(ap||"").toLowerCase().replace(/\./g,""); if(ap==="pm" && h<12) h+=12; if(ap==="am" && h===12) h=0; if(h>23||m>59) return ""; return String(h).padStart(2,"0")+":"+String(m).padStart(2,"0"); }
function parseSchedule(text){
  const usFirst = (navigator.language||"en-US")==="en-US";
  const reMonA = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:of\\s+)?(${MONTHS.join("|")})[a-z]*\\.?(?:,?\\s*(\\d{4}))?`,"i");
  const reMonB = new RegExp(`\\b(${MONTHS.join("|")})[a-z]*\\.?\\s*(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s*(\\d{4}))?`,"i");
  const reNum = /\b(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?\b/;
  const reDayN = /\bday\s*(\d{1,2})\b/i;
  const T = "(\\d{1,2})(?:[:.](\\d{2}))?\\s*(a\\.?m\\.?|p\\.?m\\.?)?";
  const reRange = new RegExp(`\\b${T}\\s*(?:-|–|—|to)\\s*${T}`,"i");
  const reTime = new RegExp(`\\b(\\d{1,2})[:.](\\d{2})\\s*(a\\.?m\\.?|p\\.?m\\.?)?|\\b(\\d{1,2})\\s*(a\\.?m\\.?|p\\.?m\\.?)`,"i");
  const PLACE = /\b(hall|ballroom|hotel|room|venue|lobby|studio|auditorium|stage|lounge|terrace|garden|suite|center|centre|theatre|theater)\b/i;
  let curDate="", curDayN=null, usesDayN=false; const out=[];
  const lines=text.split(/\r?\n/).map(l=>l.replace(/[|•·]+/g," ").replace(/\s+/g," ").trim()).filter(l=>l.length>1);
  lines.forEach(line=>{
    let rest=line, m;
    if((m=rest.match(reMonA))){ const mo=MONTHS.indexOf(m[2].slice(0,3).toLowerCase()); curDate=iso(m[3]?+m[3]:guessYear(mo,+m[1]),mo,+m[1]); curDayN=null; rest=rest.replace(m[0]," "); }
    else if((m=rest.match(reMonB))){ const mo=MONTHS.indexOf(m[1].slice(0,3).toLowerCase()); curDate=iso(m[3]?+m[3]:guessYear(mo,+m[2]),mo,+m[2]); curDayN=null; rest=rest.replace(m[0]," "); }
    else if((m=rest.match(reNum)) && !/[:]/.test(m[0]) && (m[3] || !reTime.test(rest.replace(m[0],"")) || true)){
      let a=+m[1], b=+m[2]; if(a<=31 && b<=31 && (a<=12 || b<=12)){ let d,mo; if(a>12){d=a;mo=b;} else if(b>12){d=b;mo=a;} else if(usFirst){mo=a;d=b;} else {d=a;mo=b;}
        let y=m[3]? (+m[3]<100?2000+ +m[3]:+m[3]) : guessYear(mo-1,d); const v=iso(y,mo-1,d); if(v){ curDate=v; curDayN=null; rest=rest.replace(m[0]," "); } } }
    if((m=rest.match(reDayN))){ curDayN=+m[1]; usesDayN=true; curDate=""; rest=rest.replace(m[0]," "); }
    rest=rest.replace(/\b(mon|tues?|wed(nes)?|thu(rs)?|fri|sat(ur)?|sun)(day)?\b,?/ig," ");
    let time="", end="";
    if((m=rest.match(reRange))){ const ap2=m[6]||""; time=to24(m[1],m[2],m[3]||ap2); end=to24(m[4],m[5],m[6]||m[3]); rest=rest.replace(m[0]," "); }
    else if((m=rest.match(reTime))){ time = m[1]!==undefined ? to24(m[1],m[2],m[3]) : to24(m[4],0,m[5]); rest=rest.replace(m[0]," "); }
    let title=rest.replace(/^[\s:\-–—,.]+|[\s:\-–—,.]+$/g,"").replace(/\s+/g," ");
    if(time){
      let place=""; const at=title.match(/\s(?:@|at)\s+(.+)$/i);
      if(at && PLACE.test(at[1])){ place=at[1]; title=title.slice(0,at.index); }
      else { const parts=title.split(/\s[-–—]\s|,\s/); if(parts.length>1 && PLACE.test(parts[parts.length-1])){ place=parts.pop(); title=parts.join(" – "); } }
      out.push({pick:true, date:curDate, dayN:curDayN, time, end, title:title.trim().slice(0,60), place:place.trim().slice(0,60)});
    } else if(out.length && title && title.length<50 && !reDayN.test(line)){
      const last=out[out.length-1];
      if(!last.title) last.title=title.slice(0,60);
      else if(!last.place && PLACE.test(title)) last.place=title.slice(0,60);
    }
  });
  return {events: out.filter(e=>e.title || e.time), usesDayN};
}
function loadTesseract(){
  if(window.Tesseract) return Promise.resolve();
  return new Promise((res,rej)=>{ const s=document.createElement("script"); s.src="https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js"; s.onload=res; s.onerror=()=>rej(new Error("load")); document.head.appendChild(s); });
}
function wkDay1Default(){ const g=S.game||{}; const p=(S.pageants||[]).slice(-1)[0]; return (p&&p.start) || today(); }
function wkResolveDate(e){ if(e.date) return e.date; if(e.dayN){ const d1=$("wkDay1").value; if(d1){ const d=new Date(d1+"T12:00:00"); d.setDate(d.getDate()+e.dayN-1); return d.toISOString().slice(0,10); } } return ""; }
function renderScanList(){
  const box=$("wkScanList"); box.innerHTML="";
  wkScanEvents.forEach((e,i)=>{
    const row=document.createElement("div"); row.className="card"; row.style.cssText="display:flex;flex-direction:column;gap:6px;padding:10px 12px";
    row.innerHTML=`<label class="row" style="gap:8px;align-items:center;font-size:13px;font-weight:600"><input type="checkbox" style="width:20px;height:20px"> <span></span></label>
      <input type="text" maxlength="60" placeholder="Event name" style="height:42px">
      <div class="row" style="gap:6px"><input type="date" style="flex:1.4;height:42px"><input type="time" style="flex:1;height:42px"><input type="time" style="flex:1;height:42px"></div>`;
    const [lab, name, rowT] = row.children; const chk=lab.children[0];
    chk.checked=e.pick; lab.children[1].textContent = e.dayN ? `Day ${e.dayN}` : "Keep this one";
    name.value=e.title; const [dI,tI,eI]=rowT.children; dI.value=wkResolveDate(e); tI.value=e.time; eI.value=e.end||"";
    chk.onchange=()=>e.pick=chk.checked; name.oninput=()=>e.title=name.value; dI.onchange=()=>{ e.date=dI.value; e.dayN=null; }; tI.onchange=()=>e.time=tI.value; eI.onchange=()=>e.end=eI.value;
    box.appendChild(row);
  });
  $("wkScanAdd").style.display = wkScanEvents.length ? "" : "none";
}
$("wkDay1").onchange=renderScanList;
$("wkScanClose").onclick=()=>{ $("wkScan").style.display="none"; wkScanEvents=[]; };
function wkScanStart(previewBlob){
  const panel=$("wkScan"); panel.style.display="flex"; $("wkScanList").innerHTML=""; $("wkScanAdd").style.display="none"; $("wkScanDay1Row").style.display="none";
  const img=$("wkScanImg"); if(img.src && img.src.startsWith("blob:")) URL.revokeObjectURL(img.src);
  if(previewBlob){ img.src=URL.createObjectURL(previewBlob); img.style.display=""; } else { img.removeAttribute("src"); img.style.display="none"; }
  panel.scrollIntoView({behavior:"smooth", block:"start"});
  return $("wkScanStatus");
}
function wkShowResults(text, what){
  const st=$("wkScanStatus"), r=parseSchedule(text||"");
  wkScanEvents=r.events;
  if(r.usesDayN){ $("wkScanDay1Row").style.display="flex"; if(!$("wkDay1").value) $("wkDay1").value=wkDay1Default(); }
  st.textContent = wkScanEvents.length ? `Found ${wkScanEvents.length} event${wkScanEvents.length===1?"":"s"}. Check the names and times, then add them.`
    : `I couldn’t find times in that ${what}. ${what==="photo"?"Try a straighter, closer photo in good light — or ":"Try "}pasting the schedule as text, or add events by hand.`;
  renderScanList();
}
async function ocrImage(src, st){
  st.textContent="Getting the reader ready… (first time takes a moment)";
  await loadTesseract();
  const worker = await Tesseract.createWorker("eng", 1, { logger: m=>{ if(m.status==="recognizing text") st.textContent=`Reading your schedule… ${Math.round(m.progress*100)}%`; } });
  const { data } = await worker.recognize(src); await worker.terminate();
  return data.text||"";
}
function loadPdfJs(){
  if(window.pdfjsLib) return Promise.resolve();
  return new Promise((res,rej)=>{ const s=document.createElement("script"); s.src="https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js";
    s.onload=()=>{ window.pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js"; res(); }; s.onerror=()=>rej(new Error("load")); document.head.appendChild(s); });
}
async function readPdf(file, st){
  st.textContent="Opening your PDF…";
  await loadPdfJs();
  const pdf = await pdfjsLib.getDocument({data: await file.arrayBuffer()}).promise;
  const pages = Math.min(pdf.numPages, 6); let text = "";
  for(let n=1;n<=pages;n++){
    const page=await pdf.getPage(n), tc=await page.getTextContent();
    const rows=new Map();   // group words into lines by their height on the page
    tc.items.forEach(it=>{ if(!it.str.trim()) return; const y=Math.round(it.transform[5]/4); const r=rows.get(y)||[]; r.push([it.transform[4], it.str]); rows.set(y,r); });
    [...rows.entries()].sort((a,b)=>b[0]-a[0]).forEach(([,r])=>{ text += r.sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join(" ") + "\n"; });
  }
  if(text.replace(/\s/g,"").length > 20) return {text};
  // a scanned PDF has no text inside: draw page 1 and read it like a photo
  const page=await pdf.getPage(1), vp=page.getViewport({scale:2}), c=document.createElement("canvas"); c.width=vp.width; c.height=vp.height;
  await page.render({canvasContext:c.getContext("2d"), viewport:vp}).promise;
  const blob=await new Promise(r=>c.toBlob(r,"image/png"));
  return {text: await ocrImage(blob, st), preview: blob};
}
async function wkHandleFile(f){
  const isPdf = f.type==="application/pdf" || /\.pdf$/i.test(f.name), isTxt = f.type==="text/plain" || /\.txt$/i.test(f.name);
  const st=wkScanStart(isPdf||isTxt ? null : f);
  try{
    if(isTxt){ wkShowResults(await f.text(), "file"); return; }
    if(isPdf){ const r=await readPdf(f, st); if(r.preview){ const img=$("wkScanImg"); img.src=URL.createObjectURL(r.preview); img.style.display=""; } wkShowResults(r.text, "PDF"); return; }
    wkShowResults(await ocrImage(f, st), "photo");
  }catch(e){ st.textContent="The reader needs an internet connection the first time. Try again online — or paste the schedule as text."; }
}
$("wkScanFile").onchange=ev=>{ const f=ev.target.files[0]; ev.target.value=""; if(f) wkHandleFile(f); };
$("wkUpFile").onchange=ev=>{ const f=ev.target.files[0]; ev.target.value=""; if(f) wkHandleFile(f); };
$("wkPaste").onclick=async ()=>{ const box=$("wkPasteBox"); box.style.display="flex";
  try{ if(!$("wkPasteTxt").value && navigator.clipboard && navigator.clipboard.readText){ const t=await navigator.clipboard.readText(); if(t && /\d/.test(t)) $("wkPasteTxt").value=t; } }catch(e){}
  $("wkPasteTxt").focus(); };
$("wkPasteCancel").onclick=()=>{ $("wkPasteBox").style.display="none"; };
$("wkPasteGo").onclick=()=>{ const t=$("wkPasteTxt").value.trim(); if(!t){ toast("Paste your schedule first"); return; }
  $("wkPasteBox").style.display="none"; wkScanStart(null); wkShowResults(t, "text"); };
$("wkScanAdd").onclick=()=>{
  const pick=wkScanEvents.filter(e=>e.pick && (e.title||"").trim());
  if(!pick.length){ toast("Tick at least one event with a name"); return; }
  const arr=wkEvents();
  pick.forEach((e,i)=>arr.push({id:"e"+Date.now().toString(36)+i, title:e.title.trim(), date:wkResolveDate(e), time:e.time||"", end:e.end||"", place:e.place||"", outfit:"", notes:"", checks:[]}));
  save(); $("wkScan").style.display="none"; wkScanEvents=[]; renderWeek(); toast(`Added ${pick.length} event${pick.length===1?"":"s"} to your week`);
};

/* --- send the week to the phone's calendar, with a reminder before each event --- */
function icsEsc(s){ return String(s||"").replace(/\\/g,"\\\\").replace(/\n/g,"\\n").replace(/([,;])/g,"\\$1"); }
function icsDT(date,time){ return date.replace(/-/g,"")+"T"+(time||"09:00").replace(":","")+"00"; }
$("wkIcs").onclick=async ()=>{
  const evs=wkEvents().filter(e=>e.date).sort(evSort); if(!evs.length){ toast("Add dates to your events first"); return; }
  const stamp=new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d+/,"");
  const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//TechDIVA//PageantRize//EN","CALSCALE:GREGORIAN"];
  evs.forEach(e=>{
    let endT=e.end; if(!endT){ const [h,m]=(e.time||"09:00").split(":").map(Number); endT=String(Math.min(23,h+1)).padStart(2,"0")+":"+String(m).padStart(2,"0"); }
    const desc=[e.outfit?"Wear: "+e.outfit:"", e.notes||""].filter(Boolean).join("\n")+"\n— PageantRize";
    lines.push("BEGIN:VEVENT","UID:"+e.id+"@pageantrize.com","DTSTAMP:"+stamp,
      e.time ? "DTSTART:"+icsDT(e.date,e.time) : "DTSTART;VALUE=DATE:"+e.date.replace(/-/g,""),
      e.time ? "DTEND:"+icsDT(e.date,endT) : "DTEND;VALUE=DATE:"+e.date.replace(/-/g,""),
      "SUMMARY:"+icsEsc("👑 "+e.title), e.place?"LOCATION:"+icsEsc(e.place):"", "DESCRIPTION:"+icsEsc(desc),
      "BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:"+icsEsc(e.title),"TRIGGER:-PT45M","END:VALARM","END:VEVENT");
  });
  lines.push("END:VCALENDAR");
  const blob=new Blob([lines.filter(Boolean).join("\r\n")],{type:"text/calendar"}), file=new File([blob],"pageant-week.ics",{type:"text/calendar"});
  if(navigator.canShare && navigator.canShare({files:[file]})){ try{ await navigator.share({files:[file], title:"My pageant week"}); return; }catch(e){ if(e.name==="AbortError") return; } }
  const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="pageant-week.ics"; document.body.appendChild(a); a.click(); a.remove();
  toast("Open the file to add your week to your calendar");
};

/* --- entry points: Stage card + Diary button --- */
function renderWeekPeek(){
  const box=$("hWeek"); if(!box) return;
  const nx=nextEvent();
  const soon = nx && Math.ceil((new Date(nx.date+"T12:00:00")-new Date(today()+"T12:00:00"))/86400000) <= 14;
  if(soon){ box.style.display="flex"; $("hWeekL").textContent="Next up · "+fmtDay(nx.date); $("hWeekT").textContent=nx.title; $("hWeekS").textContent=[evWhen(nx), nx.outfit?"Wear: "+nx.outfit:"Look not planned yet"].join(" · "); }
  else { box.style.display="flex"; $("hWeekL").textContent="Pageant Week"; $("hWeekT").textContent="Plan your schedule and looks"; $("hWeekS").textContent="Snap your schedule photo — we’ll set up your week."; }
}
$("hWeek").onclick=()=>{ weekFrom="home"; openWeek(); };
$("dWeek").onclick=()=>{ weekFrom="diary"; openWeek(); };

/* ---------- Prep Studio: intro from my story, Q&A answers, voice recordings, playlist ---------- */
let coRet = "me", prTab = "intro", prSource = null;
function qKey(q){ let h=0; for(const c of String(q)) h=(h*31+c.charCodeAt(0))|0; return "q"+(h>>>0).toString(36); }
function bankText(q){ const e=(S.bank||{})[q]; return e ? [e.point,e.reason,e.close].filter(Boolean).join(" ").trim() : ""; }
function setBankText(q, cat, text){
  S.bank=S.bank||{}; const e=S.bank[q];
  if(!text){ if(e && !e.best) delete S.bank[q]; else if(e){ e.point=""; e.reason=""; e.close=""; } return; }
  S.bank[q] = Object.assign({}, e||{}, {cat:cat||(e&&e.cat)||"Q&A", point:text, reason:"", close:"", date:today()});
}
const Rec = { get(key){ return MediaDB.tx("readonly", s=>s.get("aud-"+key)).catch(()=>null); },
  async has(key){ return !!(await this.get(key)); },
  put(key, blob){ return MediaDB.put({id:"aud-"+key, entry:"audio", key, type:"audio", blob, created:Date.now()}); },
  del(key){ return MediaDB.del("aud-"+key); } };
let recState = null, recKeysCache = new Set();
async function refreshRecKeys(){ try{ const l=await MediaDB.byEntry("audio"); recKeysCache=new Set(l.map(x=>x.key)); }catch(e){ recKeysCache=new Set(); } }
async function recToggle(key, btn, onDone){
  if(recState){ const same=recState.key===key; recState.mr.stop(); if(same) return; }
  if(!navigator.mediaDevices || !window.MediaRecorder){ toast("Recording isn’t supported on this browser"); return; }
  let stream; try{ stream=await navigator.mediaDevices.getUserMedia({audio:true}); }catch(e){ toast("Allow the microphone to record"); return; }
  const type = ["audio/mp4","audio/webm;codecs=opus","audio/webm"].find(t=>MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || "";
  const mr = new MediaRecorder(stream, type?{mimeType:type}:undefined), chunks=[]; const label=btn.textContent;
  recState={key, mr, btn};
  mr.ondataavailable=e=>{ if(e.data && e.data.size) chunks.push(e.data); };
  mr.onstop=async ()=>{ stream.getTracks().forEach(t=>t.stop()); clearTimeout(recState&&recState.t); recState=null; btn.textContent=label; btn.classList.remove("on");
    const blob=new Blob(chunks,{type:mr.mimeType||type||"audio/mp4"});
    if(blob.size>1500){ await Rec.put(key, blob); recKeysCache.add(key); toast("Saved in your voice 🎙"); }
    if(onDone) onDone(); };
  mr.start(); btn.textContent="■ Stop"; btn.classList.add("on");
  recState.t=setTimeout(()=>{ if(recState && recState.mr===mr) mr.stop(); }, 90000);
}
let playEl = null;
async function playRec(key){ const r=await Rec.get(key); if(!r){ toast("Record it first"); return; } stopAllAudio(); playEl=new Audio(URL.createObjectURL(r.blob)); playEl.play().catch(()=>{}); }
function stopAllAudio(){ try{ speechSynthesis.cancel(); }catch(e){} if(playEl){ playEl.pause(); playEl=null; } }

function prRenderTabs(){
  const box=$("prTabs"); box.innerHTML="";
  [["intro","My intro"],["qa","My Q&A"],["listen","Listen 🎧"]].forEach(([id,l])=>{ const b=document.createElement("button"); b.type="button"; b.className="chip"+(prTab===id?" on":""); b.textContent=l;
    b.onclick=()=>{ prTab=id; stopPlaylist(); prRender(); }; box.appendChild(b); });
}
async function prRender(){
  await refreshRecKeys();
  prRenderTabs();
  $("prIntro").style.display = prTab==="intro" ? "flex" : "none";
  $("prQA").style.display = prTab==="qa" ? "flex" : "none";
  $("prListen").style.display = prTab==="listen" ? "flex" : "none";
  if(prTab==="intro") renderPrIntro(); else if(prTab==="qa") renderPrQA(); else renderPlaylist();
}
function openPrep(tab){ if(tab) prTab=tab; show("prep"); prRender(); refreshPlan(); }
$("prBack").onclick=()=>{ stopPlaylist(); if(recState) recState.mr.stop(); show("home"); };

/* intro */
function ensureIntros(force){
  S.intros=S.intros||{};
  const drafts=personaIntros();
  S.introsEdited=S.introsEdited||{}; if(force) S.introsEdited={};
  drafts.forEach(([label,text,secs])=>{ if(force || !S.intros[secs] || !S.introsEdited[secs]) S.intros[secs]=text; });
}
function renderPrIntro(){
  ensureIntros(false);
  const st=(S.story||[]).length, hasP=!!(S.persona&&(S.persona.prof||S.persona.profOwn||S.persona.style));
  $("prIntroInfo").textContent = st ? `Built from your persona and ${st} story moment${st===1?"":"s"}. Edit the words until they sound like you, then record them.`
    : "Add 2–3 key moments from your life and your intro will be built from your real story. Edit freely — it’s yours.";
  if(!hasP) $("prIntroInfo").textContent += " Tip: set up your persona too (what you do, where you’re from, your cause).";
  renderPillars();
  const box=$("prIntroList"); box.innerHTML="";
  [[10,"10-second"],[30,"30-second"],[60,"60-second"]].forEach(([secs,label])=>{
    const key="intro"+secs, d=document.createElement("div"); d.className="card"; d.style.cssText="display:flex;flex-direction:column;gap:8px";
    d.innerHTML=`<div class="row between"><b style="font-size:15px"></b><span class="muted" style="font-size:12px"></span></div>
      <textarea rows="${secs===10?3:secs===30?5:8}" style="width:100%;border-radius:12px;border:1px solid var(--line);padding:12px;font:500 15px/1.5 Inter,sans-serif;resize:vertical"></textarea>
      <div class="row" style="gap:6px;flex-wrap:wrap"><button class="chip on" style="height:38px;font-size:13px">Practice</button><button class="chip" style="height:38px;font-size:13px">🎙 Record</button><button class="chip" style="height:38px;font-size:13px">▶ My voice</button></div>`;
    const ta=d.querySelector("textarea"), meta=d.querySelector(".muted"), [pr,rc,pl]=d.querySelectorAll("button");
    d.querySelector("b").textContent=label+" introduction"; ta.value=S.intros[secs]||"";
    const upd=()=>{ const n=wc(ta.value), est=Math.round(n/2.5); meta.textContent=`${n} words · about ${est} s${est>secs*1.25?" — trim a little":""}`; };
    upd(); ta.oninput=()=>{ upd(); S.intros[secs]=ta.value; S.introsEdited[secs]=1; clearTimeout(ta._t); ta._t=setTimeout(save,600); };
    pr.onclick=()=>{ S.intros[secs]=ta.value; save(); coRet="prep"; openCoach(`Introduce yourself in about ${secs} seconds.`, "Introduction", ta.value); };
    rc.onclick=()=>recToggle(key, rc, ()=>{ pl.style.display=""; });
    pl.style.display = recKeysCache.has(key) ? "" : "none"; pl.onclick=()=>playRec(key);
    d.appendChild(aiPanel({kind:"intro", length:String(secs), question:`Introduce yourself in about ${secs} seconds.`, getAnswer:()=>ta.value, setAnswer:v=>{ ta.value=v; ta.dispatchEvent(new Event("input")); save(); }}));
    box.appendChild(d);
  });
}
function renderPillars(){
  const box=$("prPillars"); if(!box) return; box.innerHTML="";
  const d=pillarDrafts(), P=pillarsNow(); S.pillars=S.pillars||{}; S.pillarsEdited=S.pillarsEdited||{};
  PILLARS.forEach(([k,label,hint],i)=>{
    const w=document.createElement("div"); w.style.cssText="display:flex;flex-direction:column;gap:4px";
    w.innerHTML=`<div class="row between"><b style="font-size:14px;color:var(--royal)"></b><button class="chip" type="button" style="height:28px;font-size:11px;padding:0 8px;display:none">↻ Use my story</button></div><span class="muted" style="font-size:12px"></span><textarea rows="2" style="width:100%;border-radius:12px;border:1px solid var(--line);padding:10px;font:500 14px/1.45 Inter,sans-serif;resize:vertical"></textarea>`;
    w.querySelector("b").textContent=`${i+1}. ${label}`; w.querySelector(".muted").textContent=hint;
    const ta=w.querySelector("textarea"), rs=w.querySelector("button");
    ta.value=P[k]; ta.placeholder = k==="journey" ? "Add a story moment and it will appear here" : hint;
    rs.style.display = S.pillarsEdited[k] ? "" : "none";
    ta.oninput=()=>{ S.pillars[k]=ta.value; S.pillarsEdited[k]=1; rs.style.display=""; clearTimeout(ta._t); ta._t=setTimeout(save,600); };
    ta.onchange=()=>{ save(); refreshIntroDrafts(); };
    rs.onclick=()=>{ delete S.pillarsEdited[k]; delete S.pillars[k]; save(); renderPrIntro(); };
    box.appendChild(w);
  });
}
function refreshIntroDrafts(){
  ensureIntros(false);
  [...$("prIntroList").querySelectorAll("textarea")].forEach((ta,i)=>{ const secs=[10,30,60][i]; if(!(S.introsEdited||{})[secs]){ ta.value=S.intros[secs]; ta.dispatchEvent(new Event("input")); S.introsEdited[secs]=0; } });
}
$("prRebuild").onclick=()=>{ if(!confirm("Replace all three intros with fresh drafts from your persona and story?")) return; ensureIntros(true); save(); renderPrIntro(); toast("Rebuilt from your story"); };
$("prAddMoment").onclick=()=>{ show("me"); const d=$("mStoryAdd"); if(d){ d.open=true; setTimeout(()=>d.scrollIntoView({behavior:"smooth",block:"center"}),200); } };
$("prPersona").onclick=()=>{ if(typeof openPersona==="function") openPersona(); };

/* Q&A */
function prSources(){
  const list=[]; if(S.pack && S.pack.segments) list.push(["pack", (S.game&&S.game.name)||"My pageant’s bank"]);
  list.push(["app","PageantRize questions"], ["own","My questions"], ["ready","Prepared ✓"]);
  return list;
}
function packQs(){ const o=[]; ((S.pack&&S.pack.segments)||[]).forEach((s,i)=>s.qs.forEach(q=>o.push({q, cat:s.name, seg:i}))); return o; }
function appQs(){ return (window.PR_QUESTIONS||[]).map(([cat,q])=>({q,cat})); }
function ownQs(){ return (S.myQs||[]).map(q=>({q, cat:"My questions"})); }
function renderPackCard(){
  const c=$("prPackCard");
  if(S.pack && S.pack.segments){
    const all=packQs(), done=all.filter(x=>bankText(x.q)).length;
    c.innerHTML=`<span class="label" style="color:#E3C76A">My private question bank</span><b class="serif" style="font-size:18px"></b><span style="font-size:13px;opacity:.9"></span><div style="height:8px;border-radius:4px;background:rgba(255,255,255,.18)"><div style="height:8px;border-radius:4px;background:#D4AF37;width:0"></div></div>`;
    const left=all.length-done;
    c.children[1].textContent = left ? `${done} prepared · ${left} to go` : `All ${all.length} answers prepared 👑`;
    c.children[2].textContent=`${all.length} questions in ${S.pack.segments.length} segments · tap a segment to see what the judges want to learn`;
    if(left){ const nb=document.createElement("button"); nb.className="btn gold"; nb.style.cssText="height:44px;font-size:15px"; nb.textContent="Next question to prepare →"; nb.onclick=prJumpNext; c.appendChild(nb); }
    if((S.pack.formulas||[]).length){ const fd=document.createElement("details"); fd.style.cssText="background:rgba(255,255,255,.08);border-radius:12px;padding:10px 12px";
      fd.innerHTML=`<summary style="cursor:pointer;font-weight:700;font-size:14px">Answer formulas from my classes</summary><div style="display:flex;flex-direction:column;gap:8px;margin-top:8px"></div>`;
      S.pack.formulas.forEach(f=>{ const r=document.createElement("div"); r.style.cssText="font-size:13px;line-height:1.45"; r.innerHTML="<b style='color:#F1D886'></b> "; r.firstChild.textContent=f.k+":"; r.append(f.d); fd.lastElementChild.appendChild(r); });
      c.appendChild(fd); }
    const up=document.createElement("label"); up.style.cssText="font-size:12px;opacity:.8;text-decoration:underline;cursor:pointer;align-self:flex-start"; up.textContent="Load an updated pack file";
    const fi=document.createElement("input"); fi.type="file"; fi.accept=".json,application/json"; fi.style.display="none"; fi.onchange=prLoadPack; up.appendChild(fi); c.appendChild(up);
    c.children[3].firstElementChild.style.width=Math.round(done/Math.max(1,all.length)*100)+"%";
  } else {
    c.innerHTML=`<span class="label" style="color:#E3C76A">Your pageant’s own questions</span><span style="font-size:14px;line-height:1.45">Have a private question bank from your pageant or class? Load it here. It’s saved only to your own account, never shared.</span><label class="btn gold" style="height:46px;cursor:pointer;font-size:15px">Load my private prep pack<input type="file" id="prPackFile" accept=".json,application/json" style="display:none"></label>`;
    $("prPackFile").onchange=prLoadPack;
  }
}
async function prLoadPack(ev){
  const f=ev.target.files[0]; ev.target.value=""; if(!f) return;
  try{ const p=JSON.parse(await f.text()); if(!p || !Array.isArray(p.segments) || !p.segments.length) throw 0;
    S.pack={v:p.v||1, name:String(p.name||"My prep pack").slice(0,80),
      segments:p.segments.slice(0,20).map(s=>({name:String(s.name||"").slice(0,90), judges:String(s.judges||"").slice(0,200), tip:String(s.tip||"").slice(0,300), orient:String(s.orient||"").slice(0,700), qs:(s.qs||[]).slice(0,40).map(q=>String(q).slice(0,240)), tips:(s.tips||[]).slice(0,40).map(t=>String(t||"").slice(0,300))})),
      formulas:(p.formulas||[]).slice(0,12).map(f=>({k:String(f.k||"").slice(0,40), d:String(f.d||"").slice(0,300)})),
      packing:(p.packing||[]).slice(0,12).map(b=>({bag:String(b.bag||"").slice(0,60), note:String(b.note||"").slice(0,200), items:(b.items||[]).slice(0,60).map(x=>String(x).slice(0,240))})),
      hero:(p.hero||[]).slice(0,6), pillars:(p.pillars||[]).slice(0,6)};
    prSource="pack"; save(); renderPrQA(); toast("Your private prep pack is loaded 👑");
  }catch(e){ toast("That file isn’t a prep pack"); }
}
function storyHint(q){
  const st=S.story||[]; if(!st.length) return null;
  const r=st.map(m=>({m,s:overlap(q, m.title+" "+m.text+" "+m.lesson)})).sort((a,b)=>b.s-a.s)[0];
  return r.s>0 ? r.m : null;
}
function qRow(item){
  const {q,cat}=item, key=qKey(q), txt=bankText(q), d=document.createElement("details");
  d.className="card"; d.style.cssText="padding:10px 14px";
  d.innerHTML=`<summary style="cursor:pointer;display:flex;gap:8px;align-items:flex-start;list-style:none"><span style="font-size:14px;font-weight:600;flex:1;line-height:1.4"></span><span style="font-size:12px;white-space:nowrap"></span></summary>
    <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px">
      <div class="qtip" style="display:none;font-size:13px;line-height:1.45;color:var(--royal);background:var(--lav);border-radius:10px;padding:8px 10px"></div>
      <textarea rows="4" placeholder="Point → reason or story → close. 10–15 seconds (about 30–40 words)." style="width:100%;border-radius:12px;border:1px solid var(--line);padding:12px;font:500 15px/1.5 Inter,sans-serif;resize:vertical"></textarea>
      <div class="hint"></div>
      <div class="row" style="gap:6px;flex-wrap:wrap"><button class="chip on" style="height:36px;font-size:13px">Save</button><button class="chip" style="height:36px;font-size:13px">Coach me</button><button class="chip" style="height:36px;font-size:13px">🎙 Record</button><button class="chip" style="height:36px;font-size:13px">▶ My voice</button></div>
      <span class="muted" style="font-size:12px"></span>
    </div>`;
  const [qs, badge]=d.querySelector("summary").children, ta=d.querySelector("textarea"), hint=d.querySelector(".hint"), meta=d.querySelector(".muted");
  const [sv,co,rc,pl]=d.querySelectorAll("button");
  qs.textContent=q; ta.value=txt; d.dataset.q=q;
  if(item.tip){ const qt=d.querySelector(".qtip"); qt.style.display=""; qt.textContent="💡 "+item.tip; }
  const badgeUpd=()=>{ const has=!!bankText(q), r=recKeysCache.has(key); badge.textContent=(has?"✓":"")+(r?" 🎙":""); badge.style.color=has?"#2F6B4F":"#8A6A10"; };
  const metaUpd=()=>{ const n=wc(ta.value), est=Math.round(n/2.5); meta.textContent = n ? `${n} words · about ${est} s${est>18?" — aim for 10–15 s":""}` : ""; };
  badgeUpd(); metaUpd(); ta.oninput=metaUpd;
  const m=storyHint(q);
  if(m){ hint.innerHTML=`<button class="chip" style="height:auto;min-height:36px;padding:6px 12px;font-size:12px;text-align:left;line-height:1.35"></button>`; const b=hint.firstElementChild; b.textContent="From your story: "+m.title+" — tap to use";
    b.onclick=()=>{ const first=sentences(m.text)[0]||m.text; ta.value=(ta.value.trim()+" "+first+(m.lesson?" It taught me "+m.lesson.replace(/^(it )?taught me\s*/i,"").replace(/\.$/,"")+".":"")).trim(); metaUpd(); }; }
  hint.after(aiPanel({kind:"answer", question:q, segment:cat, hint:item.tip||"", getAnswer:()=>ta.value, setAnswer:v=>{ ta.value=v; metaUpd(); setBankText(q, cat, v.trim()); save(); badgeUpd(); renderPackCard(); }}));
  sv.onclick=()=>{ setBankText(q, cat, ta.value.trim()); save(); badgeUpd(); renderPackCard(); toast(ta.value.trim()?"Answer saved":"Answer cleared"); };
  co.onclick=()=>{ setBankText(q, cat, ta.value.trim()); save(); coRet="prep"; openCoach(q, cat, ta.value.trim()); };
  rc.onclick=()=>recToggle(key, rc, ()=>{ pl.style.display=""; badgeUpd(); });
  pl.style.display = recKeysCache.has(key) ? "" : "none"; pl.onclick=()=>playRec(key);
  return d;
}
function renderPrQA(){
  renderPackCard();
  const srcs=prSources(); if(!prSource || !srcs.some(s=>s[0]===prSource)) prSource=srcs[0][0];
  const sb=$("prSources"); sb.innerHTML="";
  srcs.forEach(([id,l])=>{ const b=document.createElement("button"); b.type="button"; b.className="chip"+(prSource===id?" on":""); b.style.cssText="height:36px;font-size:13px;padding:0 12px"; b.textContent=l; b.onclick=()=>{ prSource=id; renderPrQA(); }; sb.appendChild(b); });
  const box=$("prQList"); box.innerHTML="";
  if(prSource==="pack"){
    S.pack.segments.forEach((s,i)=>{
      const done=s.qs.filter(q=>bankText(q)).length, seg=document.createElement("details"); seg.className="card"; seg.style.cssText="padding:12px 14px;display:flex;flex-direction:column";
      seg.innerHTML=`<summary style="cursor:pointer;list-style:none;display:flex;flex-direction:column;gap:4px"><div class="row between"><b style="font-size:15px;line-height:1.35"></b><span style="font-size:12px;font-weight:700;color:#8A6A10;white-space:nowrap"></span></div><span class="muted" style="font-size:13px;line-height:1.4"></span></summary>
        <div class="card soft" style="margin-top:10px;display:flex;flex-direction:column;gap:4px"><span class="label">How to shine</span><span style="font-size:14px;line-height:1.45;color:var(--royal)"></span></div><div class="qs" style="display:flex;flex-direction:column;gap:8px;margin-top:10px"></div>`;
      seg.querySelector("b").textContent=`${i+1}. ${s.name}`; seg.querySelector("summary span[style*='8A6A10']").textContent = done>=s.qs.length ? `✓ ${done}/${s.qs.length}` : `${done}/${s.qs.length} · ${s.qs.length-done} to go`;
      seg.querySelector("summary .muted").textContent="Judges want to learn: "+s.judges;
      seg.querySelector(".card.soft span:last-child").textContent=s.orient||s.tip||"";
      if(!s.orient && !s.tip) seg.querySelector(".card.soft").style.display="none";
      seg.dataset.seg=i;
      let filled=false; seg.addEventListener("toggle",()=>{ if(seg.open && !filled){ filled=true; const qb=seg.querySelector(".qs"); s.qs.forEach((q,j)=>qb.appendChild(qRow({q,cat:s.name,tip:(s.tips||[])[j]||""}))); } });
      box.appendChild(seg);
    });
    return;
  }
  let items = prSource==="app" ? appQs() : prSource==="own" ? ownQs() : [...packQs(), ...appQs(), ...ownQs()].filter(Boolean).filter(x=>bankText(x.q));
  if(prSource==="ready"){ const seen=new Set(); items=items.filter(x=>!seen.has(x.q) && seen.add(x.q)); Object.keys(S.bank||{}).forEach(q=>{ if(!seen.has(q) && bankText(q)){ seen.add(q); items.push({q,cat:S.bank[q].cat}); } }); }
  if(!items.length){ box.innerHTML=`<div class="muted" style="font-size:14px">${prSource==="own"?"Add questions from your class or pageant below.":"Nothing here yet — open a question, write your answer and tap Save."}</div>`; return; }
  let cat=null, shown=0, hidden=0;
  items.forEach(it=>{
    if(prSource==="app" && it.cat!==cat){ if(hidden){ box.appendChild(lockedCard(hidden, `“${cat}” questions`)); } cat=it.cat; shown=0; hidden=0; const h=document.createElement("div"); h.className="label"; h.style.marginTop="4px"; h.textContent=cat; box.appendChild(h); }
    if(prSource==="app" && !isPremium() && shown>=FREE_PER_CAT){ hidden++; return; }
    shown++; box.appendChild(qRow(it)); });
  if(hidden) box.appendChild(lockedCard(hidden, `“${cat}” questions`));
}
function prJumpNext(){
  const segs=S.pack.segments; let si=-1, q=null;
  for(let i=0;i<segs.length && si<0;i++){ const f=segs[i].qs.find(x=>!bankText(x)); if(f){ si=i; q=f; } }
  if(si<0) return;
  prSource="pack"; renderPrQA();
  const seg=document.querySelector(`#prQList details[data-seg="${si}"]`); if(!seg) return;
  seg.open=true;
  setTimeout(()=>{ const row=[...seg.querySelectorAll(".qs details")].find(d=>d.dataset.q===q); if(row){ row.open=true; row.scrollIntoView({behavior:"smooth",block:"center"}); setTimeout(()=>row.querySelector("textarea").focus(),400); } },60);
}
$("prOwnAdd").onclick=async ()=>{ const q=$("prOwnQ").value.trim(); if(!q){ toast("Type a question"); return; } $("prOwnQ").value=""; $("prOwnAdd").disabled=true; try{ await addOwnQuestion(q); } finally { $("prOwnAdd").disabled=false; } };

/* playlist */
let PL_ = {items:[], i:0, token:0, playing:false};
function buildPlaylist(){
  const items=[], onlyRec=$("plOnlyRec").checked;
  if($("plIntros").checked){ ensureIntros(false); [10,30,60].forEach(s=>{ const key="intro"+s; if(onlyRec && !recKeysCache.has(key)) return; if(!(S.intros[s]||"").trim()) return; items.push({label:`My ${s}-second introduction`, ask:`Introduce yourself in ${s} seconds.`, key, text:S.intros[s]}); }); }
  if($("plAnswers").checked){ const seen=new Set(); [...packQs(), ...appQs(), ...ownQs()].concat(Object.keys(S.bank||{}).map(q=>({q}))).forEach(x=>{ if(seen.has(x.q)) return; seen.add(x.q); const t=bankText(x.q), key=qKey(x.q); if(!t) return; if(onlyRec && !recKeysCache.has(key)) return; items.push({label:x.q, ask:x.q, key, text:t}); }); }
  if($("plShuffle").checked) for(let i=items.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [items[i],items[j]]=[items[j],items[i]]; }
  return items;
}
function renderPlaylist(){
  if(PL_.playing) return;
  PL_.items=buildPlaylist(); PL_.i=0;
  $("plSub").textContent = PL_.items.length ? `${PL_.items.length} item${PL_.items.length===1?"":"s"} · ${PL_.items.filter(x=>recKeysCache.has(x.key)).length} in your voice` : "Save some answers or intros first — then press play.";
  const box=$("plList"); box.innerHTML="";
  PL_.items.forEach((it,i)=>{ const b=document.createElement("button"); b.type="button"; b.className="card"; b.style.cssText="text-align:left;padding:10px 14px;font:inherit;color:inherit;display:flex;gap:10px;align-items:center;width:100%";
    b.innerHTML=`<span style="font-size:12px;width:20px;color:var(--amethyst);font-weight:700"></span><span style="flex:1;font-size:14px;line-height:1.35"></span><span style="font-size:12px"></span>`;
    b.children[0].textContent=i+1; b.children[1].textContent=it.label; b.children[2].textContent=recKeysCache.has(it.key)?"🎙":"🔊";
    b.onclick=()=>{ stopPlaylist(); PL_.items=PL_.items.length?PL_.items:buildPlaylist(); PL_.i=i; startPlaylist(); }; box.appendChild(b); });
}
["plIntros","plAnswers","plOnlyRec","plShuffle"].forEach(id=>$(id).onchange=()=>{ stopPlaylist(); renderPlaylist(); });
function speak(text, tok){ return new Promise(res=>{ if(!("speechSynthesis" in window)){ res(); return; } try{ speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(text); u.lang="en-US"; u.rate=0.98; const v=speechSynthesis.getVoices().find(v=>/en(-|_)/i.test(v.lang) && /female|samantha|karen|moira|tessa|zira|google us english/i.test(v.name)); if(v) u.voice=v; u.onend=res; u.onerror=res; speechSynthesis.speak(u); }catch(e){ res(); } }); }
function wait(ms, tok){ return new Promise(res=>setTimeout(res, ms)); }
async function playItem(it, tok){
  $("plNow").textContent=it.label; $("plSub").textContent=`${PL_.i+1} of ${PL_.items.length} · question`;
  await speak(it.ask, tok); if(tok!==PL_.token) return;
  if($("plQuiz").checked){ $("plSub").textContent=`${PL_.i+1} of ${PL_.items.length} · your turn — answer out loud`; await wait(10000, tok); if(tok!==PL_.token) return; }
  $("plSub").textContent=`${PL_.i+1} of ${PL_.items.length} · ${recKeysCache.has(it.key)?"your voice":"your answer"}`;
  const r=recKeysCache.has(it.key) ? await Rec.get(it.key) : null;
  if(r){ await new Promise(res=>{ if(playEl) playEl.pause(); playEl=new Audio(URL.createObjectURL(r.blob)); playEl.onended=res; playEl.onerror=res; playEl.play().catch(res); }); }
  else await speak(it.text, tok);
  if(tok!==PL_.token) return; await wait(1500, tok);
}
async function startPlaylist(){
  if(!PL_.items.length) PL_.items=buildPlaylist();
  if(!PL_.items.length){ toast("Save some answers or intros first"); return; }
  const tok=++PL_.token; PL_.playing=true; $("plPlay").textContent="⏸ Pause";
  if("mediaSession" in navigator){ try{ navigator.mediaSession.metadata=new MediaMetadata({title:"Pageant prep playlist", artist:"PageantRize"}); navigator.mediaSession.setActionHandler("nexttrack",()=>$("plNext").click()); navigator.mediaSession.setActionHandler("pause",()=>stopPlaylist()); }catch(e){} }
  while(tok===PL_.token && PL_.i<PL_.items.length){ await playItem(PL_.items[PL_.i], tok); if(tok!==PL_.token) return; PL_.i++; }
  if(tok===PL_.token){ PL_.playing=false; $("plPlay").textContent="▶ Play again"; $("plNow").textContent="Playlist finished — you’re getting stronger 👑"; $("plSub").textContent=""; PL_.i=0; }
}
function stopPlaylist(){ PL_.token++; PL_.playing=false; stopAllAudio(); if($("plPlay")) $("plPlay").textContent="▶ Play"; }
$("plPlay").onclick=()=>{ if(PL_.playing){ const i=PL_.i; stopPlaylist(); PL_.i=i; $("plSub").textContent="Paused"; } else startPlaylist(); };
$("plNext").onclick=()=>{ if(!PL_.items.length) return; const playing=PL_.playing; stopPlaylist(); PL_.i=Math.min(PL_.items.length-1, PL_.i+1); if(playing) startPlaylist(); else { $("plNow").textContent=PL_.items[PL_.i].label; $("plSub").textContent=`${PL_.i+1} of ${PL_.items.length}`; } };

/* packing list from the private pack, shown in Pageant Week */
function renderPackList(){
  const box=$("wkPack"); if(!box) return;
  const bags=(S.pack&&S.pack.packing)||[];
  if(!bags.length){ box.style.display="none"; return; }
  box.style.display="flex"; const list=$("wkPackList"); list.innerHTML=""; S.packChecks=S.packChecks||{};
  let total=0, done=0;
  bags.forEach((b,bi)=>{ const d=document.createElement("details"); d.style.cssText="border:1px solid var(--line);border-radius:14px;padding:10px 12px";
    const n=b.items.filter((_,ii)=>S.packChecks[bi+"-"+ii]).length; total+=b.items.length; done+=n;
    d.innerHTML=`<summary style="cursor:pointer;font-weight:700;font-size:14px;display:flex;justify-content:space-between;gap:8px"><span></span><span style="color:#8A6A10;font-size:12px"></span></summary><p class="muted" style="font-size:12px;margin:6px 0"></p><div style="display:flex;flex-direction:column;gap:6px"></div>`;
    d.querySelector("summary span").textContent=b.bag; d.querySelector("summary span:last-child").textContent=`${n}/${b.items.length}`; d.querySelector("p").textContent=b.note;
    const ib=d.querySelector("div");
    b.items.forEach((it,ii)=>{ const l=document.createElement("label"); l.className="row"; l.style.cssText="gap:10px;align-items:flex-start;font-size:14px;line-height:1.4"; l.innerHTML=`<input type="checkbox" style="width:20px;height:20px;flex-shrink:0;margin-top:1px"><span></span>`;
      l.children[1].textContent=it; const c=l.children[0]; c.checked=!!S.packChecks[bi+"-"+ii];
      c.onchange=()=>{ if(c.checked) S.packChecks[bi+"-"+ii]=1; else delete S.packChecks[bi+"-"+ii]; save(); const nn=b.items.filter((_,k)=>S.packChecks[bi+"-"+k]).length; d.querySelector("summary span:last-child").textContent=`${nn}/${b.items.length}`; };
      ib.appendChild(l); });
    list.appendChild(d); });
  $("wkPackCount").textContent=`${done}/${total} packed`;
}

$("hPrep").onclick=()=>openPrep();
$("mPrep").onclick=()=>openPrep();

/* ---------- detect my persona from my story (on the phone, by clues in my own words) ---------- */
const DETECT = {
  prof: {
    ailead:/\b(fortune 50|fortune 500|ai leader|head of ai|director of ai|vp of ai|lead(ing)? (the )?ai)\b/g,
    ai:/\b(ai|a\.i\.|artificial intelligence|machine learning|data scien\w*|llms?|generative)\b/g,
    doctor:/\b(doctor|physician|surgeon|medical school|my patients|clinic|hospital)\b/g,
    nurse:/\b(nurse|nursing)\b/g,
    founder:/\b(found(ed|er|ing)|co-?founder|entrepreneur\w*|start(ed)? (my own|a) (business|company|brand)|my (own )?(company|brand|business|startup)|startup|ceo)\b/g,
    tech:/\b(software|engineer\w*|developer|coding|programm\w*|tech(nology)?|product manager|it company)\b/g,
    teacher:/\b(teach(er|ing)?|professor|lecturer|tutor\w*|educator|my students)\b/g,
    lawyer:/\b(lawyer|attorney|law firm|legal|court)\b/g,
    finance:/\b(financ\w*|banker|banking|accountant|investment\w*|cpa|chartered)\b/g,
    scientist:/\b(scientist|research(er)?|laborator\w*|phd)\b/g,
    artist:/\b(artist|paint(er|ing)|musician|singer|danc(er|ing)|author|poet|creative)\b/g,
    designer:/\b(designer|fashion|stylist|boutique)\b/g,
    fitness:/\b(fitness|yoga|wellness|gym|personal trainer|marathon|nutrition\w*)\b/g,
    pilot:/\b(pilot|cabin crew|flight attendant|airline|aviation)\b/g,
    social:/\b(ngo|non-?profit|social work\w*|charity|foundation for)\b/g,
    homemaker:/\b(homemaker|stay[- ]at[- ]home|housewife|home maker)\b/g,
    student:/\b(student|career break|back to work|returning to work|going back to college)\b/g
  },
  roles: {
    "Mother":/\b(my (son|daughter|sons|daughters|kids|children|child|baby|boys|girls|twins)|motherhood|became a mo(m|ther)|being a mo(m|ther)|as a mo(m|ther)|pregnan\w*|mom of)\b/g,
    "Wife":/\b(my husband|married|marriage|wedding|wife)\b/g,
    "Daughter":/\b(my (father|dad|papa|parents)|my mother|my mom|daughter of)\b/g,
    "Caregiver":/\b(car(ed|ing) for|caregiver|looked after|took care of)\b/g,
    "Community leader":/\b(community|organi[sz]ed|i led|leading a|president of|chapter|association)\b/g,
    "Immigrant / global citizen":/\b(moved to|immigra\w*|new country|abroad|relocated|left india|left home|visa|another country)\b/g,
    "Comeback queen":/\b(start(ed|ing)? over|from scratch|from zero|rebuil\w*|comeback|bounced back|second chance)\b/g,
    "Lifelong learner":/\b(learn(ed|ing|t)|course|degree|certification|studied|master'?s)\b/g,
    "Volunteer":/\b(volunteer\w*|donat\w*|charity|ngo|give back|giving back)\b/g,
    "Fur mom":/\bmy (dog|dogs|cat|cats|puppy|pet|pets)\b/g
  },
  style: {
    diva:/\b(glam\w*|bold|spotlight|stage|perform\w*|fierce|sparkle|own the room)\b/g,
    grace:/\b(calm|grace\w*|patien\w*|quiet|elegan\w*|composed|gentle)\b/g,
    trail:/\b(first (woman|one|girl|in my family)|pioneer\w*|found(ed|er)|built|launched|broke|barriers|only woman)\b/g,
    nurture:/\b(car(e|ing)|help(ed|ing)? (others|people|women|girls)|mentor\w*|support\w*|nurtur\w*)\b/g,
    warrior:/\b(cancer|illness|surviv\w*|fought|fight|abuse|loss|lost my|grief|divorce|struggl\w*|hardest|depression)\b/g,
    philan:/\b(charity|ngo|donat\w*|volunteer\w*|underprivileged|give back|giving back|foundation)\b/g,
    story:/\b(story|stories|writing|author|blog\w*|podcast)\b/g,
    scholar:/\b(stud(y|ied|ying)|research|degree|phd|books?|scholar\w*|topper|university)\b/g,
    icon:/\b(fashion|style|stylist|wardrobe|designer|outfits?)\b/g,
    ambassador:/\b(moved to|countries|cultur\w*|travel\w*|global|abroad|roots|heritage|two worlds)\b/g,
    comeback:/\b(start(ed|ing)? over|from scratch|from zero|rebuil\w*|second chance|comeback|never too late|again)\b/g
  },
  cause: [
    [/\b(women in tech|girls in tech|coding for girls|stem)\b/g, "women and girls in tech"],
    [/\b(financial(ly)? independen\w*|money|savings|financial literacy)\b/g, "financial independence for women"],
    [/\b(mental health|depression|anxiety|therapy|burnout)\b/g, "mental health awareness"],
    [/\b(girls?'? education|education for girls|school for|literacy)\b/g, "education for girls"],
    [/\b(domestic violence|abuse)\b/g, "supporting survivors of domestic violence"],
    [/\b(cancer)\b/g, "cancer awareness and early detection"],
    [/\b(environment|climate|sustainab\w*|plastic)\b/g, "sustainable living"],
    [/\b(elderly|old age|senior citizens|elder care)\b/g, "dignity for the elderly"],
    [/\b(mothers?|motherhood|new moms)\b/g, "supporting mothers who chase their dreams"],
    [/\b(women|empower\w*)\b/g, "women’s empowerment"]
  ]
};
function storyCorpus(){
  const parts=[]; (S.story||[]).forEach(m=>parts.push(m.title, m.text, m.lesson));
  (S.diary||[]).forEach(e=>parts.push(e.what, e.well));
  return parts.filter(Boolean).join(". ");
}
function countRe(text, re){ return (text.match(re)||[]).length; }
function placeAfter(text, re){ const m=text.match(re); if(!m) return ""; return m[1].replace(/[.,;!]+$/,"").split(/\s+(?:and|where|when|with|to|for|in \d)/)[0].trim().slice(0,40); }
function detectPersona(){
  const raw=storyCorpus(); if(!raw.trim()) return null;
  const t=raw.toLowerCase(), out={};
  const rank=(map)=>Object.entries(map).map(([k,re])=>[k,countRe(t,re)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
  const prof=rank(DETECT.prof).map(([k,n])=>[k, k==="tech"||k==="student" ? n*0.5 : n]).sort((a,b)=>b[1]-a[1]);
  if(prof.length>1 && prof[0][0]==="tech" && prof.some(x=>x[0]==="ai"||x[0]==="ailead")){ const ai=prof.find(x=>x[0]==="ailead")||prof.find(x=>x[0]==="ai"); prof.splice(prof.indexOf(ai),1); prof.unshift(ai); }   // "AI engineer" is more specific than "tech"
  { const al=prof.find(x=>x[0]==="ailead"); if(al && prof[0]!==al){ prof.splice(prof.indexOf(al),1); prof.unshift(al); } }
  if(prof.length){ out.prof=prof[0][0]; if(prof[1] && prof[1][1]>=prof[0][1]) out.prof2=prof[1][0]; }
  out.roles=rank(DETECT.roles).map(x=>x[0]).slice(0,4);
  const st=rank(DETECT.style); if(st.length){ out.style=st[0][0]; if(st[1]) out.style2=st[1][0]; }
  const causes=DETECT.cause.map(([re,label])=>[label,countRe(t,re)]).filter(x=>x[1]>0);
  if(causes.length) out.cause=causes[0][0];   // the list runs from specific to general
  const NAME="([A-Z][\\w'’-]+(?:,? [A-Z][\\w'’-]+){0,2})";
  out.from=placeAfter(raw, new RegExp("\\b(?:grew up in|born (?:and raised )?in|raised in|I(?:'|’)?m from|I am from|hail from|my hometown(?: is)?,?)\\s+"+NAME));
  out.live=placeAfter(raw, new RegExp("\\b(?:moved to|live in|living in|settled in|relocated to|based in|now call)\\s+"+NAME));
  const sty=out.style && PL.styles.find(s=>s.id===out.style); if(sty) out.words=sty.words.join(", ");
  return out;
}
function renderDetect(){
  const box=$("psDetect"), d=detectPersona();
  if(!d){ box.style.display="flex"; box.innerHTML=`<span style="font-size:14px;line-height:1.45">Add 2–3 key moments from your life first — then I can read your persona from your story.</span><button class="btn primary" style="height:44px">+ Add a story moment</button>`;
    box.querySelector("button").onclick=()=>{ show("me"); const m=$("mStoryAdd"); if(m){ m.open=true; setTimeout(()=>m.scrollIntoView({behavior:"smooth",block:"center"}),200); } }; return; }
  const p=P_(), rows=[];
  const prof=d.prof && PL.professions.find(x=>x.id===d.prof), prof2=d.prof2 && PL.professions.find(x=>x.id===d.prof2);
  if(prof) rows.push(["prof", "What you do", prof.label+(prof2?` (or ${prof2.label})`:""), d.prof]);
  if(d.roles.length) rows.push(["roles", "Who you are", d.roles.join(", "), d.roles]);
  const s1=d.style && PL.styles.find(x=>x.id===d.style), s2=d.style2 && PL.styles.find(x=>x.id===d.style2);
  if(s1) rows.push(["style", "Your pageant style", s1.name+(s2?` — with a touch of ${s2.name.replace(/^The /,"")}`:""), d.style]);
  if(d.from) rows.push(["from", "Where you’re from", d.from, d.from]);
  if(d.live) rows.push(["live", "Where you live", d.live, d.live]);
  if(d.cause) rows.push(["cause", "A platform that fits", d.cause, d.cause]);
  if(d.words) rows.push(["words", "Your three words", d.words, d.words]);
  box.style.display="flex";
  if(!rows.length){ box.innerHTML=`<span style="font-size:14px;line-height:1.45">I couldn’t find enough clues yet. Add a moment about your work, your family or a turning point — the more you share, the better I can read you.</span>`; return; }
  box.innerHTML=`<span class="label">✨ What your story says about you</span><div class="rows" style="display:flex;flex-direction:column;gap:8px"></div><div class="row" style="gap:8px"><button class="btn primary" style="flex:1;height:46px">Use these</button><button class="btn outline" style="flex:.6;height:46px;font-size:15px">Close</button></div><span class="muted" style="font-size:12px">Read from your story on this phone. Untick anything that isn’t you.</span>`;
  const rb=box.querySelector(".rows");
  rows.forEach(r=>{ const l=document.createElement("label"); l.className="row"; l.style.cssText="gap:10px;align-items:flex-start;font-size:14px;line-height:1.4";
    l.innerHTML=`<input type="checkbox" checked style="width:20px;height:20px;flex-shrink:0;margin-top:1px"><span><span class="muted" style="font-size:12px;display:block"></span><b></b></span>`;
    l.querySelector(".muted").textContent=r[1]; l.querySelector("b").textContent=r[2]; l.dataset.k=r[0]; rb.appendChild(l); r.el=l; });
  const [use, close]=box.querySelectorAll(".row > button");
  close.onclick=()=>{ box.style.display="none"; };
  use.onclick=()=>{
    rows.forEach(r=>{ if(!r.el.querySelector("input").checked) return;
      if(r[0]==="prof"){ p.prof=r[3]; } else if(r[0]==="roles"){ p.roles=[...new Set([...(p.roles||[]), ...r[3]])]; }
      else if(r[0]==="style"){ p.style=r[3]; } else p[r[0]]=r[3]; });
    save(); box.style.display="none"; openPersona(); toast("Persona updated from your story 👑");
    setTimeout(()=>$("psCard").scrollIntoView({behavior:"smooth",block:"start"}),300);
  };
  box.scrollIntoView({behavior:"smooth", block:"center"});
}
$("psDetectBtn").onclick=renderDetect;
$("prDetect").onclick=()=>{ openPersona().then(()=>setTimeout(renderDetect,250)); };

/* ---------- my story → what it made me → why it serves the crown; favorites that tell my story ---------- */
function crownLinksFor(){
  const p=P_(), L=PL.crownLinks||{prof:{},roles:{}}, out=[];
  if(p.prof && L.prof[p.prof]){ const pr=PL.professions.find(x=>x.id===p.prof); out.push([pr?pr.label:"My work", ...L.prof[p.prof]]); }
  (p.roles||[]).forEach(r=>{ if(L.roles[r]) out.push([r, ...L.roles[r]]); });
  return out;
}
function renderCrownLinks(){
  const box=$("psCrownLinks"); if(!box) return; box.innerHTML="";
  const links=crownLinksFor();
  if(!links.length){ box.innerHTML=`<span class="muted" style="font-size:13px">Pick what you do and who you are above (or tap ✨ Detect) — each one becomes a line that connects your story to the crown.</span>`; return; }
  links.forEach(([label,tough,makes,crown,msg])=>{
    const d=document.createElement("details"); d.style.cssText="border:1px solid var(--line);border-radius:14px;padding:10px 12px";
    d.innerHTML=`<summary style="cursor:pointer;font-weight:700;font-size:14px;color:var(--royal)"></summary>
      <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;font-size:14px;line-height:1.45">
        <div><span class="label" style="font-size:10px">My story</span><div></div></div>
        <div><span class="label" style="font-size:10px">What it made me</span><div></div></div>
        <div><span class="label" style="font-size:10px">Why it adds value to the crown</span><div></div></div>
        <div class="card soft" style="padding:10px 12px"><span class="label" style="font-size:10px">Line for my pageant message</span><b class="serif" style="display:block;font-size:16px;color:var(--royal);margin-top:2px"></b></div>
        <div class="row" style="gap:8px"><button class="chip" style="height:36px;font-size:13px">Copy</button><button class="chip on" style="height:36px;font-size:13px">Practice</button></div>
      </div>`;
    d.querySelector("summary").textContent=label;
    const parts=d.querySelectorAll("div > div > div:not(.row)");
    const cells=d.querySelectorAll(":scope > div > div > div");
    cells[0].textContent=tough; cells[1].textContent=makes; cells[2].textContent=crown;
    d.querySelector("b").textContent=msg;
    const [cp,pr]=d.querySelectorAll("button");
    const full=`${tough} ${makes} ${msg}`;
    cp.onclick=async()=>{ try{ await navigator.clipboard.writeText(full); toast("Copied"); }catch(e){ toast("Couldn’t copy"); } };
    pr.onclick=()=>{ save(); openCoach("Tell us how your journey makes you the right woman for this crown.", "Crown story", full); };
    box.appendChild(d);
  });
}
function regionOf(from){ const f=String(from||"").toLowerCase();
  if(/kolkata|calcutta|bengal|howrah|siliguri|durgapur|asansol/.test(f)) return "Bengal";
  if(/mumbai|pune|nagpur|maharashtra/.test(f)) return "Maratha"; if(/punjab|amritsar|ludhiana|chandigarh/.test(f)) return "Punjab";
  if(/chennai|tamil|madurai|coimbatore/.test(f)) return "Tamil"; if(/kerala|kochi|trivandrum/.test(f)) return "Kerala";
  if(/rajasthan|jaipur|udaipur|jodhpur/.test(f)) return "Rajput"; if(/hyderabad|telangana|andhra/.test(f)) return "Deccan";
  if(/delhi/.test(f)) return "Delhi"; if(/gujarat|ahmedabad|surat|baroda|vadodara/.test(f)) return "Gujarati";
  return city(from); }
function favAnswer(kind){
  const p=P_(), fav=p.fav||{}, name=fav[kind]; if(!name) return "";
  const list=(PL.favorites||{})[kind]||[], hit=list.find(x=>x[0]===name), meaning=hit?hit[1]:"";
  const x=personaParts(), why=(fav[kind+"Why"]||"").trim();
  const opener = why ? why.replace(/\.$/,"")+"." : x.from ? `Growing up in ${x.from}, I learned to be ${(x.w3[0]||"strong").toLowerCase()} and ${(x.w3[1]||"kind").toLowerCase()}.` : x.w3.length ? `People who know me would call me ${x.w3.slice(0,2).join(" and ").toLowerCase()}.` : "";
  const nm = name.replace(/ \(.*\)$/,""), nmLow = /\s/.test(nm) ? nm : nm.toLowerCase();
  const mid = meaning ? (kind==="color" ? ` To me it means ${meaning}.` : ` The ${nmLow} reminds me of myself — ${meaning}.`) : "";
  const close = kind==="color" ? ` That’s why my favorite color is ${name.toLowerCase()}.` : ` That’s why my favorite ${kind} is the ${nmLow}.`;
  return (opener+mid+close).trim();
}
function renderFavorites(){
  const box=$("psFavs"); if(!box) return; box.innerHTML="";
  const p=P_(); p.fav=p.fav||{};
  [["animal","Favorite animal"],["color","Favorite color"],["flower","Favorite flower"]].forEach(([kind,label])=>{
    const wrap=document.createElement("div"); wrap.style.cssText="display:flex;flex-direction:column;gap:8px;border-top:1px solid #F0E8F5;padding-top:10px";
    wrap.innerHTML=`<span class="label"></span><div class="chips"></div><input type="text" maxlength="120"><p style="margin:0;font-size:14px;line-height:1.5;color:var(--royal);display:none"></p><div class="row" style="gap:8px;display:none"><button class="chip on" style="height:36px;font-size:13px">Practice this answer</button></div>`;
    wrap.querySelector(".label").textContent=label;
    const chips=wrap.querySelector(".chips"), why=wrap.querySelector("input"), ans=wrap.querySelector("p"), row=wrap.querySelector(".row");
    why.placeholder=`Why is it you? (optional) e.g. ${kind==="animal"?"I protect the people I love fiercely":kind==="color"?"I wore it the day I felt most confident":"my grandmother planted them in our courtyard"}`;
    why.value=p.fav[kind+"Why"]||"";
    const upd=()=>{ const a=favAnswer(kind); ans.textContent=a; ans.style.display=a?"":"none"; row.style.display=a?"flex":"none"; renderSignature(); };
    (PL.favorites[kind]||[]).forEach(([name])=>{ const c=document.createElement("button"); c.type="button"; c.className="chip"+(p.fav[kind]===name?" on":""); c.style.cssText="height:34px;font-size:12px;padding:0 10px"; c.textContent=name;
      c.onclick=()=>{ p.fav[kind] = p.fav[kind]===name ? "" : name; [...chips.children].forEach(b=>b.classList.toggle("on", b.textContent===p.fav[kind])); upd(); renderPersonaCard(); }; chips.appendChild(c); });
    why.oninput=()=>{ p.fav[kind+"Why"]=why.value; upd(); };
    row.querySelector("button").onclick=()=>{ save(); openCoach(`What is your favorite ${kind}?`, "Favorites", favAnswer(kind)); };
    upd(); box.appendChild(wrap);
  });
}
const REGION_ADJ = {Bengal:"Bengali", Maratha:"Marathi", Punjab:"Punjabi", Tamil:"Tamil", Kerala:"Malayali", Rajput:"Rajasthani", Deccan:"Hyderabadi", Delhi:"Dilli", Gujarati:"Gujarati"};
function signatureIdeas(){
  const p=P_(), fav=p.fav||{}, a=(PL.favorites.animal||[]).find(x=>x[0]===fav.animal), fl=fav.flower, x=personaParts();
  const region=regionOf(x.p.from), adj=REGION_ADJ[region]||"", out=[];
  if(a){ out.push(`The ${a[2]}`); if(adj) out.push(`The ${adj} ${a[2]}`); if(region) out.push(`The ${region} ${a[2]}`); }
  if(fl){ const f=fl.replace(/ \(.*\)$/,""); out.push(`The ${region?region+" ":""}${f} Queen`); }
  if(x.style) out.push(x.style.name);
  return [...new Set(out)].filter(t=>t!==p.sig).slice(0,4);
}
function renderSignature(){
  const inp=$("psSig"), sug=$("psSigIdea"); if(!inp) return;
  const p=P_(), ideas=signatureIdeas();
  if(document.activeElement!==inp) inp.value=p.sig||"";
  sug.style.display="none";
  let box=$("psSigIdeas"); if(!box){ box=document.createElement("div"); box.id="psSigIdeas"; box.className="chips"; box.style.gap="6px"; sug.after(box); }
  box.innerHTML="";
  ideas.forEach(t=>{ const c=document.createElement("button"); c.type="button"; c.className="chip"; c.style.cssText="height:34px;font-size:12px;padding:0 10px"; c.textContent=t;
    c.onclick=()=>{ p.sig=t; inp.value=t; renderSignature(); renderPersonaCard(); }; box.appendChild(c); });
}
$("psSig").oninput=()=>{ P_().sig=$("psSig").value.trim().slice(0,40); renderPersonaCard(); };

if($("psQuote")) $("psQuote").oninput=()=>{ P_().quote=$("psQuote").value.trim().slice(0,220); renderPersonaCard(); };
if($("psNow")) $("psNow").oninput=()=>{ P_().nowDoing=$("psNow").value.trim().slice(0,120); renderPersonaCard(); };
/* ---------- AI coach (Claude, through PageantRize's own server; needs Google sign-in) ---------- */
const AI_URL = window.PR_AI_URL || "https://ai.pageantrize.com";
const AI_TONES = [["inspirational","Inspirational"],["motivating","Motivating"],["empathetic","Empathetic"],["protagonist","Protagonist"],["confident","Confident"],["graceful","Graceful"],["witty","Lightly witty"]];
function aiProfile(){
  const x=personaParts(), p=x.p, g=S.game||{};
  return { name:S.name||"", from:p.from||"", live:p.live||"", work:x.profPhrase||"", now:p.nowDoing||"", roles:(p.roles||[]).join(", "),
    cause:p.cause||"", style:x.style?x.style.name:"", quote:p.quote||"", pageant:g.name||"" };
}
function aiStory(){ return (S.story||[]).slice(-6).map(m=>({title:m.title, text:m.text, lesson:m.lesson})); }
async function aiCall(path, body){
  if(!window.PRAuth || !window.PRAuth.idToken){ throw new Error("Sign in with Google to use the AI coach."); }
  if(!S.aiConsent){
    if(!confirm("The AI coach sends this answer, your persona and your story moments to Claude (AI by Anthropic) through PageantRize’s server to suggest a better version. Nothing is shared with anyone else. Continue?")) throw new Error("");
    S.aiConsent=today(); save();
  }
  const token=await window.PRAuth.idToken(); if(!token) throw new Error("Sign in with Google (Me → Account) to use the AI coach.");
  let r; try{ r=await fetch(AI_URL+path,{method:"POST", headers:{"Content-Type":"application/json","Authorization":"Bearer "+token}, body:JSON.stringify(body)}); }
  catch(e){ throw new Error("The AI coach needs an internet connection."); }
  let data={}; try{ data=await r.json(); }catch(e){}
  if(data.plan){ S.plan=data.plan; }
  if(!r.ok) throw new Error(data.error || "The AI coach is not available right now.");
  return data;
}
// A reusable "✨ Reframe with AI" panel. opts: {kind, question, getAnswer, setAnswer, segment, hint, length}
function aiPanel(opts){
  const box=document.createElement("div"); box.style.cssText="display:flex;flex-direction:column;gap:8px";
  box.innerHTML=`<button class="btn gold" type="button" style="height:42px;font-size:14px">✨ Reframe with AI</button>
    <div class="aiOpts" style="display:none;flex-direction:column;gap:6px"><span class="muted" style="font-size:12px">Tone</span><div class="chips" style="gap:6px"></div></div>
    <div class="aiOut card soft" style="display:none;flex-direction:column;gap:8px;padding:12px"></div>`;
  const [go, optsEl, out]=box.children, chips=optsEl.querySelector(".chips");
  const tone=()=>S.aiTone||"inspirational";
  const drawTones=()=>{ chips.innerHTML=""; AI_TONES.forEach(([id,l])=>{ const c=document.createElement("button"); c.type="button"; c.className="chip"+(tone()===id?" on":""); c.style.cssText="height:32px;font-size:12px;padding:0 10px"; c.textContent=l; c.onclick=()=>{ S.aiTone=id; save(); drawTones(); }; chips.appendChild(c); }); };
  let opened=false;
  const run=async ()=>{
    const answer=(opts.getAnswer()||"").trim();
    if(!answer && opts.kind!=="intro"){ toast("Write or say your answer first — then AI makes it shine"); return; }
    go.disabled=true; go.textContent="✨ Reframing…"; out.style.display="flex"; out.innerHTML=`<span class="muted" style="font-size:13px">Your coach is reading your answer and your story…</span>`;
    try{
      const d=await aiCall("/reframe",{kind:opts.kind, question:opts.question||"", answer, segment:opts.segment||"", hint:opts.hint||"", length:opts.length||"", tone:tone(), profile:aiProfile(), story:aiStory()});
      out.innerHTML=`<span class="label">✨ Reframed · <span class="tn"></span></span><p class="serif" style="margin:0;font-size:16px;line-height:1.5;color:var(--royal)"></p>
        <span style="font-size:12px"><b class="fm"></b> <span class="muted wy"></span></span><ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.45" class="ch"></ul>
        <span class="fu" style="font-size:13px"></span>
        <div class="row" style="gap:6px;flex-wrap:wrap"><button class="chip on" type="button" style="height:36px;font-size:13px">Use this</button><button class="chip" type="button" style="height:36px;font-size:13px">↻ Another version</button><button class="chip" type="button" style="height:36px;font-size:13px">Practice the follow-up</button></div>
        <span class="muted lf" style="font-size:11px"></span>`;
      out.querySelector(".tn").textContent=(AI_TONES.find(t=>t[0]===tone())||[0,""])[1];
      out.querySelector("p").textContent=d.reframed;
      out.querySelector(".fm").textContent=d.formula?d.formula+":":""; out.querySelector(".wy").textContent=d.why||"";
      (d.changes||[]).forEach(c=>{ const li=document.createElement("li"); li.textContent=c; out.querySelector(".ch").appendChild(li); });
      out.querySelector(".fu").textContent = d.followup ? "Judge may ask next: "+d.followup : "";
      out.querySelector(".lf").textContent = typeof d.left==="number" ? `${d.left} AI coachings left today` : "";
      const [use, again, fu]=out.querySelectorAll(".row button");
      use.onclick=()=>{ opts.setAnswer(d.reframed); toast("Updated — now say it out loud 👑"); };
      again.onclick=run;
      fu.style.display=d.followup?"":"none"; fu.onclick=()=>{ coRet="prep"; openCoach(d.followup, "Follow-up", ""); };
    }catch(e){ if(e.message){ out.innerHTML=`<span style="font-size:13px;color:#9B2C2C;line-height:1.45"></span>`; out.firstChild.textContent=e.message;
        const em=(e.message.match(/[\w.+-]+@[\w-]+\.[\w.]+/)||[])[0]; if(em){ const a=document.createElement("a"); a.className="btn primary"; a.style.cssText="height:42px;font-size:14px;text-decoration:none"; a.href=`mailto:${em}?subject=${encodeURIComponent("PageantRize AI coach — more access")}`; a.textContent="Email "+em; out.appendChild(a); } }
      else out.style.display="none"; }
    go.disabled=false; go.textContent="✨ Reframe with AI";
  };
  go.onclick=()=>{ if(!opened){ opened=true; optsEl.style.display="flex"; drawTones(); go.textContent="✨ Reframe now"; return; } run(); };
  return box;
}
// Sort my own question into my pageant's segments (AI when signed in; simple word match otherwise).
const SEG_THEMES = [
  [/climate|environment|sustainab/i, /\b(climate|plastic|pollution|environment\w*|river|water|waste|recycl\w*|green|trees?|planet|sustainab\w*|carbon|heat)\b/i],
  [/artificial intelligence|technology|digital/i, /\b(ai|artificial|robots?|technolog\w*|digital|internet|social media|online|data|apps?|phones?|screen)\b/i],
  [/global|economy|culture|humanity/i, /\b(global|war|peace|economy|countries|nations?|culture\w*|refugees?|humanity|united nations)\b/i],
  [/hypothetical|quick/i, /^(if |imagine|suppose)|\bif you (were|could|had)\b|\bwhich would you\b/i],
  [/difficult|controversial|ethical/i, /\b(controvers\w*|ethic\w*|cheat\w*|lie|lying|wrong|abortion|religion|politic\w*|unfair)\b/i],
  [/society|national|india,/i, /\b(society|government|poverty|literacy|corruption|caste|rural|villages?|policy|crime|safety)\b/i],
  [/womanhood|marriage|motherhood/i, /\b(marriage|married|husband|mother\w*|children|kids|wife|in-laws?|family)\b/i],
  [/crown|representation/i, /\b(crown|title|reign|represent\w*|ambassador|sash|win)\b/i]
];
const CONTACT = "techdiva.ai@gmail.com";
const FREE_PER_CAT = 3;
function isPremium(){ return S.plan==="owner" || S.plan==="premium"; }
async function refreshPlan(){
  try{ if(!window.PRAuth || !window.PRAuth.idToken) return; const t=await window.PRAuth.idToken(); if(!t) return;
    const r=await fetch(AI_URL+"/me",{method:"POST", headers:{"Authorization":"Bearer "+t}}); if(!r.ok) return;
    const d=await r.json(); if(d.plan && d.plan!==S.plan){ S.plan=d.plan; save(); if($("s-prep").classList.contains("active") && prTab==="qa") renderPrQA(); } }catch(e){}
}
function lockedCard(n, what){
  const d=document.createElement("div"); d.className="card"; d.style.cssText="display:flex;flex-direction:column;gap:8px;border:1px dashed var(--amethyst)";
  d.innerHTML=`<b style="font-size:15px;color:var(--royal)"></b><span class="muted" style="font-size:13px;line-height:1.45"></span><a class="btn primary" style="height:42px;font-size:14px;text-decoration:none"></a>`;
  d.children[0].textContent=`🔒 ${n} more ${what}`; d.children[1].textContent="The full question bank and AI coach are part of PageantRize Premium. Ask for access — we’ll set you up.";
  d.children[2].href=`mailto:${CONTACT}?subject=${encodeURIComponent("PageantRize Premium access")}`; d.children[2].textContent="Email "+CONTACT;
  return d;
}
function localSegmentFor(q){
  const segs=(S.pack&&S.pack.segments)||[]; let best=-1, bs=0;
  const Q=[...contentWords(q)].map(w=>w.replace(/s$/,""));
  segs.forEach((s,i)=>{ const name=[...contentWords(s.name+" "+s.judges)].map(w=>w.replace(/s$/,"")), body=[...contentWords(s.qs.join(" "))].map(w=>w.replace(/s$/,""));
    const N=new Set(name), B=new Set(body), COMMON=new Set(["india","indian","world","marvelou","woman","women"]); let sc=0;
    Q.forEach(w=>{ if(N.has(w)) sc+=COMMON.has(w)?1:3; else if(B.has(w)) sc+=1; });
    SEG_THEMES.forEach(([segRe, qRe])=>{ if(segRe.test(s.name) && qRe.test(q)) sc+=5; });
    if(sc>bs){ bs=sc; best=i; } });
  return best;
}
async function addOwnQuestion(q){
  q=q.slice(0,240);
  if(S.pack && S.pack.segments && S.pack.segments.length){
    let seg=-1, tip="";
    try{ const d=await aiCall("/categorize",{question:q, segments:S.pack.segments.map(s=>s.name+" — "+s.judges)}); seg=d.segment; tip=d.tip||""; }
    catch(e){ seg=localSegmentFor(q); }
    if(seg>=0){ const s=S.pack.segments[seg]; if(!s.qs.includes(q)){ s.qs.push(q); s.tips=s.tips||[]; s.tips[s.qs.length-1]=tip; } save(); prSource="pack"; renderPrQA(); toast(`Added to segment ${seg+1}: ${s.name}`); return; }
  }
  S.myQs=S.myQs||[]; if(!S.myQs.includes(q)) S.myQs.push(q); save(); prSource="own"; renderPrQA(); toast("Question added");
}

$("deTalk").after(aiPanel({kind:"diary", question:"My pageant diary entry", getAnswer:()=>$("deWhat").value, setAnswer:v=>{ $("deWhat").value=v; }}));
/* ---------- boot ---------- */
applyPath();
renderWelcome();
if(!S.setup) show("welcome");
else if(AUTH_ON){ show("login"); renderLogin(); }   // waits for the account check, then opens the app
else show("home");
/* ---------- updates: always pick up the newest version ---------- */
const APP_VERSION = 22;
let swReg = null;
if("serviceWorker" in navigator && location.protocol!=="file:"){
  window.addEventListener("load",()=>{
    navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(reg=>{ swReg=reg; reg.update().catch(()=>{}); }).catch(()=>{});
  });
  // When a new version takes over, reload once so the screen shows it.
  navigator.serviceWorker.addEventListener("controllerchange",()=>{
    if(sessionStorage.getItem("pr_reloaded")) return; sessionStorage.setItem("pr_reloaded","1"); location.reload();
  });
  // Check again whenever she comes back to the app.
  document.addEventListener("visibilitychange",()=>{ if(document.visibilityState==="visible" && swReg) swReg.update().catch(()=>{}); });
}
async function checkForUpdates(){
  toast("Checking for updates…");
  try{
    const res=await fetch("app.js?check="+Date.now(),{cache:"no-store"}); const txt=await res.text();
    const m=txt.match(/APP_VERSION = (\d+)/); const latest=m?+m[1]:APP_VERSION;
    if(latest>APP_VERSION){ if(swReg) await swReg.update().catch(()=>{}); sessionStorage.removeItem("pr_reloaded"); toast(`Updating to version ${latest}…`); setTimeout(()=>location.reload(),600); }
    else toast(`You have the latest version (${APP_VERSION})`);
  }catch(e){ toast("Couldn’t check — are you offline?"); }
}
const vEl=document.getElementById("mVersion");
if(vEl){ vEl.querySelector("span").textContent=`Version ${APP_VERSION}`; vEl.querySelector("button").onclick=checkForUpdates; }
})();
