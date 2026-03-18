let voices = [];

speechSynthesis.onvoiceschanged = () => {
  voices = speechSynthesis.getVoices();
};

let recognition;
let listeningForCommand = false;

const OWNER = "Shayan";

/* ================= NEW FEATURES ================= */

// 🔥 Memory system
let memory = JSON.parse(localStorage.getItem("jarvisMemory")) || {};

function saveMemory(){
  localStorage.setItem("jarvisMemory", JSON.stringify(memory));
}

// 🔥 AI Noise Filter
function isValidCommand(text){
  if(text.length < 3) return false;

  const noiseWords = ["uh", "um", "hmm", "ah", "oh"];
  if(noiseWords.includes(text)) return false;

  if(text.split(" ").length === 1 && text.length < 4) return false;

  return true;
}

// 🔥 Track Jarvis speech to avoid self-trigger
let lastSpokenText = "";

// 🔥 Similarity check (optional advanced filter)
function isSimilar(a, b){
  return a.includes(b.substring(0, 8));
}

/* ================= ORIGINAL CODE ================= */

/* START JARVIS */

function startJarvis(){

document.getElementById("status").innerText="Listening...";

const SpeechRecognition =
window.SpeechRecognition || window.webkitSpeechRecognition;

recognition=new SpeechRecognition();

recognition.continuous=true;
recognition.interimResults=false;
recognition.lang=navigator.language || "en-US"; // ✅ mobile improvement

recognition.start();

/* VOICE RESULT */

recognition.onresult=function(event){

let result=event.results[event.results.length-1];

if(!result.isFinal) return;

let text=result[0].transcript.toLowerCase().trim();

text=text.replace(/[.,!?]/g,"");

console.log("Heard:",text);

/* 🔥 NEW: NOISE FILTER */
if(!isValidCommand(text)){
console.log("Filtered noise:",text);
return;
}

/* 🔥 NEW: SELF FILTER */
if(lastSpokenText && isSimilar(text,lastSpokenText)){
console.log("Ignored self speech");
return;
}


/* STOP COMMAND */

if(
text.includes("mute")||
text.includes("shut up")||
text.includes("be quiet")||
text.includes("enough")
){
speechSynthesis.cancel();
return;
}


/* CANCEL CURRENT SPEECH */

if(speechSynthesis.speaking){
speechSynthesis.cancel();
}


/* COMMAND MODE */

if(listeningForCommand){
processCommand(text);
}
else{
detectWakeWord(text);
}

};


/* AUTO RESTART */

recognition.onend=()=>{
console.log("Restarting listening...");
setTimeout(()=>{
try{
recognition.start();
}catch(e){}
},50); // 🔥 faster restart
};

}



/* WAKE WORD */

function detectWakeWord(text){

const wakeRegex=/^(hey jarvis|wake up jarvis|start jarvis|hello jarvis|ok jarvis|jarvis)/i;

if(wakeRegex.test(text)){

let command=text.replace(wakeRegex,"").trim();

activateJarvis(command);

}

}



/* ACTIVATE */

function activateJarvis(command){

console.log("Jarvis activated");

if(command===""){

speak("Hello "+OWNER+". How can I help you?");

addMessage("Jarvis","Hello "+OWNER+". How can I help you?");

listeningForCommand=true;

return;

}

processCommand(command);

}



/* COMMAND PROCESSING */

function processCommand(command){

console.log("Command:",command);

addMessage("You",command);


/* 🔥 NEW: PERSONALITY */

if(command.includes("how are you")){
let replies=[
"Operating at full capacity.",
"All systems are running perfectly.",
"I am functioning as expected."
];
let msg=replies[Math.floor(Math.random()*replies.length)];
speak(msg);
addMessage("Jarvis",msg);
return;
}


/* 🔥 NEW: MEMORY SAVE */

if(command.startsWith("remember")){
let data=command.replace("remember","").trim();

let parts=data.split(" is ");

if(parts.length===2){
let key = parts[0].replace("my","").trim();
let value=parts[1].trim();

memory[key]=value;
saveMemory();

speak("Okay, I will remember that "+key+" is "+value);
addMessage("Jarvis","Saved: "+key+" = "+value);
}

return;
}


/* 🔥 NEW: MEMORY RECALL */

if(command.startsWith("what is my")){
let key = command.replace("what is my","").replace("my","").trim();
if(memory[key]){
let msg="Your "+key+" is "+memory[key];
speak(msg);
addMessage("Jarvis",msg);
}else{
speak("I don't know that yet.");
}

return;
}


/* TIME */

if(command.includes("time")){

let time=new Date().toLocaleTimeString();

let msg="The time is "+time;

speak(msg);
addMessage("Jarvis",msg);

return;
}


/* DATE */

if(command.includes("date")){

let date=new Date().toDateString();

let msg="Today is "+date;

speak(msg);
addMessage("Jarvis",msg);

return;
}


/* GOOGLE SEARCH */

if(command.startsWith("search")){

let q=command.replace("search","").trim();

window.open(
"https://www.google.com/search?q="+encodeURIComponent(q)
);

let msg="Searching Google for "+q;

speak(msg);
addMessage("Jarvis",msg);

return;
}


/* CREATOR */

if(command.includes("who created you")){

let msg="I was created by "+OWNER;

speak(msg);
addMessage("Jarvis",msg);

return;
}


/* AI */

askAI(command);

}



/* AI REQUEST */
async function askAI(command){

console.log("Sending to AI:",command);

try{

const response = await fetch("/api/ai", {
  method: "POST",
  headers: {
    "Content-Type": "application/json"
  },
  body: JSON.stringify({ command })
});

const data = await response.json();

let answer =
data?.choices?.[0]?.message?.content ||
"I could not get a response.";

console.log("AI:",answer);

speak(answer);

addMessage("Jarvis",answer);

}
catch(error){

console.log(error);

speak("AI connection failed");

addMessage("Jarvis","AI connection failed");

}

}
/* TEXT CHAT */

function sendText(){

let input=document.getElementById("chatInput");

let text=input.value.trim();

if(text==="") return;

input.value="";

processCommand(text.toLowerCase());

}



/* CHAT UI */

function addMessage(sender,text){

let chat=document.getElementById("chatbox");

let msg=document.createElement("div");

msg.classList.add("message");

if(sender==="You"){
msg.classList.add("user");
}
else{
msg.classList.add("jarvis");
}

msg.innerHTML="<b>"+sender+":</b> "+text;

chat.appendChild(msg);

chat.scrollTop=chat.scrollHeight;

}



/* SPEAK */
function speak(text){

if (!text) return;

console.log("Speaking:", text);

// Cancel any ongoing speech
speechSynthesis.cancel();

let speech = new SpeechSynthesisUtterance(text);
speech.lang = "en-US";
speech.rate = 1;
speech.pitch = 1;
speech.volume = 1;

// 🔥 SAFE VOICE LOADING
let voices = speechSynthesis.getVoices();

if (!voices.length) {
  // Wait until voices are loaded
  speechSynthesis.onvoiceschanged = () => {
    let voices = speechSynthesis.getVoices();
    speech.voice = voices.find(v => v.lang === "en-US") || voices[0];
    speechSynthesis.speak(speech);
  };
} else {
  speech.voice = voices.find(v => v.lang === "en-US") || voices[0];
  speechSynthesis.speak(speech);
}

// Track speaking
isSpeaking = true;
lastSpokenText = text.toLowerCase();

// Reset after speaking
speech.onend = () => {
  isSpeaking = false;

  setTimeout(() => {
    lastSpokenText = "";
  }, 1500);
};

}