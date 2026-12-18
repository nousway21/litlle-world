const $ = (s) => document.querySelector(s);
const modal = $("#gameModal"), area = $("#gameArea"), feedback = $("#gameFeedback");
const titles = {
  memory:["Xotiralar kartasi","Kartalarni oching va bir xil juftliklarni toping. 6 ta juftlik bor."],
  wheel:["Omad g‘ildiragi","G‘ildirakni aylantiring — bugungi kichkina topshirig‘ingizni bilib oling."],
  hearts:["Yurakchalarni tut!","20 soniya ichida paydo bo‘ladigan yurakchalarni bosing."],
  quiz:["Qiziqarli savollar","Har bir savolga o‘zingizga yoqqan javobni tanlang."],
  gift:["Sirli sovg‘a","Uchta qutidan bittasini tanlang. Ichida nima bor ekan?"],
  reaction:["Tezkor barmoqlar","Tayyor bo‘ling! Belgini ko‘rganingizda darhol bosing."],
  difference:["Farqni toping","Qaysi belgi ikkinchi qatorda boshqacha? Uni tanlang."],
  maze:["Yurakcha labirinti","Yurakchani chiqish joyiga olib boring. Tugmalar yoki klaviatura strelkalaridan foydalaning."]
};
let progress = JSON.parse(localStorage.getItem("littleWorldProgress") || "{}");
let currentGame = null, gameTimer = null, soundOn = false, audioCtx = null;
const prompts = ["Bugun o‘zingizga kichkina sovg‘a qiling 🎀","Bir marta chuqur nafas oling va tabassum qiling 😊","Sevimli qo‘shig‘ingizni qo‘yib, kayfiyatni ko‘taring 🎶","Bugun o‘zingizni maqtashni unutmang 🌷","Atrofingizdagi bir chiroyli narsani toping ✨","5 soniya ichida eng yoqimli xotirangizni eslang 💗","Bugun omad siz tomonda bo‘lsin 🍀","O‘zingizga: men zo‘rman, deb ayting! 🌟"];
const quiz = [
 ["Dam olish uchun qaysi biri?","Dengiz 🌊","Tog‘lar ⛰️","Uyqu 😴","Shirinlik 🍰"],
 ["Kayfiyatni nima tez ko‘taradi?","Musiqa 🎧","Mazali taom 🍓","Yaxshi suhbat 💬","Hammasi! 💗"],
 ["Qaysi super kuchni tanlardingiz?","Teleport ✨","Vaqtni to‘xtatish ⏳","Ko‘rinmas bo‘lish 👻","Uchish 🪽"],
 ["Ideal kun qanday?","Sayr 🌸","Film va popcorn 🍿","Sarguzasht 🎢","Yaqinlar bilan 💞"]
];
const emojiPairs = ["🌷","🍓","🧸","🌙","🦋","🍒"];
function save(){localStorage.setItem("littleWorldProgress",JSON.stringify(progress));updateStats()}
function updateStats(){
 const done=Object.values(progress), stars=done.reduce((a,x)=>a+(x.stars||0),0), score=done.reduce((a,x)=>a+(x.score||0),0);
 $("#totalStars").textContent=stars;$("#completedGames").textContent=`${done.length}/8`;$("#totalScore").textContent=score;
 document.querySelectorAll(".game-card").forEach(c=>{const d=progress[c.dataset.game];let old=c.querySelector(".done-mark");if(old)old.remove();if(d){const badge=document.createElement("span");badge.className="done-mark";badge.textContent="✓ Bajarildi";badge.style.cssText="position:absolute;right:12px;top:12px;background:#ffffffc9;color:#bd6f91;border-radius:20px;padding:5px 8px;font-size:9px;font-weight:800";c.append(badge)}});
}
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2200)}
function beep(freq=560){if(!soundOn)return;try{audioCtx=audioCtx||new(window.AudioContext||window.webkitAudioContext)();const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.connect(g);g.connect(audioCtx.destination);o.frequency.value=freq;g.gain.setValueAtTime(.06,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+.12);o.start();o.stop(audioCtx.currentTime+.13)}catch(e){}}
function finish(score=10,message="Ajoyib! O‘yin tugadi."){
 clearInterval(gameTimer);clearTimeout(gameTimer);progress[currentGame]={score,stars:1};save();feedback.textContent=`⭐ +1 yulduz · ${score} ball — ${message}`;beep(760);
}
function openGame(id){
 currentGame=id;clearInterval(gameTimer);clearTimeout(gameTimer);modal.classList.add("open");modal.setAttribute("aria-hidden","false");
 $("#modalTitle").textContent=titles[id][0];$("#modalDescription").textContent=titles[id][1];$("#modalEyebrow").textContent="LET'S PLAY";feedback.textContent="";area.innerHTML="";
 ({memory:memoryGame,wheel:wheelGame,hearts:heartsGame,quiz:quizGame,gift:giftGame,reaction:reactionGame,difference:differenceGame,maze:mazeGame})[id]();
}
function closeGame(){clearInterval(gameTimer);clearTimeout(gameTimer);modal.classList.remove("open");modal.setAttribute("aria-hidden","true");area.innerHTML=""}
document.querySelectorAll(".game-card").forEach(c=>c.addEventListener("click",()=>openGame(c.dataset.game)));
$("#closeModal").addEventListener("click",closeGame);modal.addEventListener("click",e=>{if(e.target===modal)closeGame()});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeGame()});
$("#resetProgress").addEventListener("click",()=>{if(confirm("Barcha o‘yin natijalarini qayta boshlaysizmi?")){progress={};save();toast("Natijalar yangilandi ♡")}});
$("#soundToggle").addEventListener("click",()=>{soundOn=!soundOn;$("#soundToggle").innerHTML=`♫ <span>Ovoz: ${soundOn?"yoqilgan":"o‘chiq"}</span>`;beep()});
function memoryGame(){
 let deck=[...emojiPairs,...emojiPairs].sort(()=>Math.random()-.5),first=null,lock=false,matches=0,moves=0;
 area.innerHTML='<div class="memory-grid"></div><small id="memoryMoves" style="color:#a18c99">Urinishlar: 0</small>';
 const grid=$(".memory-grid");
 deck.forEach((emoji,i)=>{const b=document.createElement("button");b.className="memory-card";b.textContent="♡";b.dataset.emoji=emoji;b.dataset.index=i;b.addEventListener("click",()=>{
  if(lock||b.classList.contains("flipped")||b.classList.contains("matched"))return;
  b.textContent=emoji;b.classList.add("flipped");beep();
  if(!first){first=b;return}moves++;$("#memoryMoves").textContent=`Urinishlar: ${moves}`;lock=true;
  if(first.dataset.emoji===b.dataset.emoji){first.classList.add("matched");b.classList.add("matched");matches++;first=null;lock=false;if(matches===6)finish(Math.max(10,100-moves*5),"Xotirangiz juda yaxshi! 💗")}
  else{const old=first;first=null;setTimeout(()=>{old.textContent="♡";b.textContent="♡";old.classList.remove("flipped");b.classList.remove("flipped");lock=false},650)}
 });grid.append(b)});
}
function wheelGame(){
 area.innerHTML='<div class="wheel" id="wheel">♡</div><button class="game-btn" id="spin">Aylantirish</button><div id="wheelResult" style="font-size:12px;color:#a17c90;text-align:center"></div>';
 $("#spin").onclick=()=>{const b=$("#spin");b.disabled=true;const w=$("#wheel");w.animate([{transform:"rotate(0)"},{transform:"rotate(1440deg)"}],{duration:1800,easing:"cubic-bezier(.12,.7,.2,1)"});setTimeout(()=>{const p=prompts[Math.floor(Math.random()*prompts.length)];$("#wheelResult").textContent=p;finish(20,"Omad sizga kulib boqdi!");b.disabled=false},1800)};
}
function heartsGame(){
 area.innerHTML='<div style="display:flex;justify-content:space-between;width:100%;font-size:12px;color:#987e8e"><b>Ball: <span id="catchScore">0</span></b><b>Vaqt: <span id="catchTime">20</span>s</b></div><div class="catch-zone" id="catchZone"></div><button class="game-btn" id="catchStart">Boshlash</button>';
 let score=0,time=20,spawn=null;
 $("#catchStart").onclick=()=>{score=0;time=20;$("#catchScore").textContent=0;$("#catchStart").disabled=true;const zone=$("#catchZone");
 const make=()=>{const h=document.createElement("button");h.className="catch-heart";h.textContent=Math.random()>.15?"💗":"⭐";h.style.left=Math.random()*88+"%";h.style.animationDuration=(1.7+Math.random()*1.3)+"s";h.onclick=()=>{score+=h.textContent==="⭐"?3:1;$("#catchScore").textContent=score;h.remove();beep(680)};zone.append(h);setTimeout(()=>h.remove(),3100)};
 spawn=setInterval(make,480);gameTimer=setInterval(()=>{time--;$("#catchTime").textContent=time;if(time<=0){clearInterval(spawn);clearInterval(gameTimer);zone.innerHTML="";$("#catchStart").disabled=false;finish(score,`${score} ta yurakcha yig‘dingiz!`) }},1000)};
}
function quizGame(){
 let q=0,score=0;
 function show(){const item=quiz[q];area.innerHTML=`<b style="font-size:14px">${q+1}/${quiz.length}. ${item[0]}</b><div class="quiz-options">${item.slice(1).map((x,i)=>`<button class="quiz-option" data-i="${i}">${x}</button>`).join("")}</div>`;
  area.querySelectorAll("button").forEach(b=>b.onclick=()=>{score+=10;beep();q++;if(q<quiz.length)show();else{area.innerHTML='<div style="font-size:45px">💞</div><b>Javoblaringiz qabul qilindi!</b><small style="color:#9a8492">Tanlovlaringiz juda zo‘r ekan.</small>';finish(score,"Savollarga javob berdingiz!")}})}
 show();
}
function giftGame(){
 const gifts=["🎀","💎","🧁","🌸","🧸","🍓"];
 area.innerHTML='<div class="gift-row">'+[0,1,2].map((_,i)=>`<button class="gift-box" data-i="${i}">🎁</button>`).join("")+'</div><small style="color:#a18c99">Faqat bittasini tanlash mumkin!</small>';
 let chosen=false;area.querySelectorAll("button").forEach(b=>b.onclick=()=>{if(chosen)return;chosen=true;const prize=gifts[Math.floor(Math.random()*gifts.length)];b.textContent=prize;b.style.background="#ffe7f0";area.querySelectorAll("button").forEach(x=>x.disabled=true);finish(25,"Sovg‘angiz: "+prize+" — sizga yarashadi!")});
}
function reactionGame(){
 area.innerHTML='<div id="reactionText" style="font-size:13px;color:#987f8e;text-align:center">Tugmani bosing va yashil signalni kuting…</div><button class="reaction-target" id="reactionTarget">♡</button><button class="game-btn secondary" id="reactionStart">Tayyor!</button>';
 let started=false,startAt=0;
 $("#reactionStart").onclick=()=>{if(started)return;started=true;$("#reactionStart").disabled=true;$("#reactionText").textContent="Hozircha kuting…";$("#reactionTarget").disabled=true;const delay=1200+Math.random()*2500;gameTimer=setTimeout(()=>{$("#reactionTarget").disabled=false;$("#reactionTarget").style.background="#bcebd5";$("#reactionText").textContent="HOZIR BOSING!";startAt=performance.now();beep(850)},delay)};
 $("#reactionTarget").onclick=()=>{if(!started||!startAt)return;const ms=Math.round(performance.now()-startAt);$("#reactionText").textContent=`Reaksiya vaqtingiz: ${ms} ms`;$("#reactionTarget").disabled=true;finish(Math.max(10,100-Math.floor(ms/10)),ms<350?"Voy, juda chaqqonsiz!":"Yaxshi natija!")};
}
function differenceGame(){
 const icons=["🍓","🌙","🧸","🍒","🦋","🌷","🍋","⭐","🍇"],different= Math.floor(Math.random()*icons.length),row2=[...icons];row2[different]="🍉";
 area.innerHTML=`<b style="font-size:12px">Ikkinchi qatordagi boshqacha belgini toping</b><div class="difference-row">${icons.map(x=>`<span class="difference-item" style="display:grid;place-items:center">${x}</span>`).join("")}</div><div class="difference-row">${row2.map((x,i)=>`<button class="difference-item" data-i="${i}">${x}</button>`).join("")}</div>`;
 area.querySelectorAll("button").forEach(b=>b.onclick=()=>{if(+b.dataset.i===different){b.classList.add("selected");finish(30,"Topdingiz! Ko‘zlaringiz o‘tkir ekan 🔍")}else{b.disabled=true;b.style.opacity=".35";feedback.textContent="Bu emas, yana urinib ko‘ring!"}});
}
function mazeGame(){
 const walls=new Set([1,3,6,8,11,13,16,18]),pos={x:0,y:0},goal={x:4,y:4};
 area.innerHTML='<div class="maze-grid" id="mazeGrid"></div><div class="maze-controls"><span></span><button data-dir="up">↑</button><span></span><button data-dir="left">←</button><button data-dir="down">↓</button><button data-dir="right">→</button></div><small style="color:#9b8794">Strelkalar bilan yurishingiz ham mumkin.</small>';
 function draw(){const g=$("#mazeGrid");g.innerHTML="";for(let y=0;y<5;y++)for(let x=0;x<5;x++){const n=y*5+x,d=document.createElement("div");d.className="maze-cell"+(walls.has(n)?" wall":"");d.textContent=x===pos.x&&y===pos.y?"💗":x===4&&y===4?"🏁":walls.has(n)?"":"";g.append(d)}}
 function move(dir){const dx={left:-1,right:1,up:0,down:0}[dir],dy={up:-1,down:1,left:0,right:0}[dir],nx=pos.x+dx,ny=pos.y+dy;if(nx<0||ny<0||nx>4||ny>4||walls.has(ny*5+nx))return;pos.x=nx;pos.y=ny;draw();beep(480);if(nx===4&&ny===4)finish(40,"Marraga yetib keldingiz! 🏁")}
 area.querySelectorAll("[data-dir]").forEach(b=>b.onclick=()=>move(b.dataset.dir));const key=e=>{const map={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right"};if(map[e.key]&&currentGame==="maze"){e.preventDefault();move(map[e.key])}};document.addEventListener("keydown",key);draw();
 const oldClose=closeGame;
}
updateStats();
