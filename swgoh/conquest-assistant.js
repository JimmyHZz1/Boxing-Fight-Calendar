(()=>{'use strict';
const ENDPOINT='https://dyulhgfpbnyotxjstwcq.supabase.co/functions/v1/conquest-assistant';
const PUBLIC_KEY='sb_publishable_8oB9tn7Y86fsAIzLvi1aYg_jHjhlq_8';
const STORAGE_KEY='swgoh-tracker-v052';
let messages=[],busy=false;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function mount(){
const app=document.getElementById('app');
if(!app||!app.querySelector('[data-save-conquest]')||app.querySelector('.conquest-assistant'))return;
const section=document.createElement('section');section.className='conquest-assistant card';section.innerHTML=`
<div class="conquest-assistant-heading"><div><span class="conquest-assistant-kicker">SWGOH HUB · AI SUPPORT</span><h3>Ask ChatGPT</h3><p>Get feat strategies and squad suggestions using your synced roster.</p></div><span class="conquest-assistant-mark" aria-hidden="true">✦</span></div>
<div class="conquest-assistant-prompts"><button type="button" data-conquest-prompt="Which teams in my roster are best for the current Conquest feats?">Best teams for my feats</button><button type="button" data-conquest-prompt="Help me complete a difficult Conquest feat with the fewest battles.">Optimise a feat</button><button type="button" data-conquest-prompt="Which characters in my roster should I use, and what is the safest team composition?">Recommend a squad</button></div>
<div class="conquest-assistant-transcript" id="conquest-assistant-transcript" aria-live="polite"><div class="conquest-assistant-message assistant"><b>Conquest Assistant</b><p>Tell me which feat or battle you're working on. I'll use your synced roster where available. If your roster hasn't been synced, I can still help from the details you provide.</p></div></div>
<form class="conquest-assistant-compose" id="conquest-assistant-form"><label class="sr-only" for="conquest-assistant-input">Ask a Conquest question</label><textarea id="conquest-assistant-input" rows="2" maxlength="1200" placeholder="e.g. What's my best team for 350 Heal Over Time applications?"></textarea><button class="btn" id="conquest-assistant-send" type="submit">Ask →</button></form>
<div class="conquest-assistant-footnote" id="conquest-assistant-status">Your Ally Code is never sent. Roster details are used only when you ask a question.</div>`;
app.appendChild(section);if(messages.length)draw();
}
function draw(){
const el=document.getElementById('conquest-assistant-transcript');if(!el)return;
el.innerHTML=messages.map(m=>'<div class="conquest-assistant-message '+(m.role==='user'?'user':'assistant')+'"><b>'+(m.role==='user'?'You':'Conquest Assistant')+'</b><p>'+esc(m.content).replace(/\n/g,'<br>')+'</p></div>').join('');
el.scrollTop=el.scrollHeight;
}
function readContext(){
let s={};try{s=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}')}catch(_){}
const roster=(Array.isArray(s.roster)?s.roster:[]).filter(x=>x&&!x.ship&&x.name).sort((a,b)=>(Number(b.relicTier)||0)-(Number(a.relicTier)||0)).slice(0,120).map(x=>({name:x.name,gear:x.currentTier??x.gearLevel??null,relic:x.relicTier??0,level:x.level??null,stars:x.rarity??x.stars??null}));
return {conquest:{active:!!s.conquest?.active,sector:s.conquest?.sector||'',progress:s.conquest?.progress||0,featsDone:s.conquest?.featsDone||0,featsTotal:s.conquest?.featsTotal||0},profile:{gp:s.profile?.gp??s.profile?.galacticPower??null},roster,rosterSynced:!!s.lastSync,lastSync:s.lastSync||null};
}
async function ask(question){
if(busy||!question.trim())return;
messages.push({role:'user',content:question.trim()});busy=true;draw();
const input=document.getElementById('conquest-assistant-input'),send=document.getElementById('conquest-assistant-send'),status=document.getElementById('conquest-assistant-status');
if(input)input.value='';if(send){send.disabled=true;send.textContent='Thinking…'}if(status)status.textContent='Preparing your question and roster context…';
try{
const context=readContext();
const r=await fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json','apikey':PUBLIC_KEY,'Authorization':'Bearer '+PUBLIC_KEY},body:JSON.stringify({question:question.trim().slice(0,1200),context})});
const data=await r.json().catch(()=>({}));
if(!r.ok)throw new Error(data.error||'Assistant service unavailable.');
messages.push({role:'assistant',content:data.answer||'I could not produce an answer. Please try again.'});
if(status)status.textContent=context.roster.length?'Using '+context.roster.length+' characters from your last roster sync.':'No synced roster found; answer will use the details in your question.';
}catch(e){messages.push({role:'assistant',content:'I couldn’t reach the Conquest Assistant: '+(e.message||'Unknown error')+'. The backend may still need its OpenAI API key configured.'});if(status)status.textContent='Assistant connection issue.'}
finally{busy=false;draw();if(send){send.disabled=false;send.textContent='Ask →'}}
}
document.addEventListener('submit',e=>{if(e.target?.id==='conquest-assistant-form'){e.preventDefault();ask(document.getElementById('conquest-assistant-input')?.value||'')}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-conquest-prompt]');if(b){const input=document.getElementById('conquest-assistant-input');if(input)input.value=b.dataset.conquestPrompt;ask(b.dataset.conquestPrompt)}});
const app=document.getElementById('app');if(app){new MutationObserver(mount).observe(app,{childList:true,subtree:true});mount()}
})();