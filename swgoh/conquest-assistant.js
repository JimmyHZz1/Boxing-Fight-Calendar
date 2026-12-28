(()=>{'use strict';
const STORAGE_KEY='swgoh-tracker-v052';
let messages=[],busy=false;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function mount(){
const app=document.getElementById('app');
if(!app||!app.querySelector('[data-save-conquest]')||app.querySelector('.conquest-assistant'))return;
const section=document.createElement('section');section.className='conquest-assistant card';section.innerHTML=`
<div class="conquest-assistant-heading"><div><span class="conquest-assistant-kicker">SWGOH HUB · CHATGPT HANDOFF</span><h3>Ask ChatGPT</h3><p>Prepare a Conquest question with your synced roster, then continue in ChatGPT.</p></div><span class="conquest-assistant-mark" aria-hidden="true">✦</span></div>
<div class="conquest-assistant-prompts"><button type="button" data-conquest-prompt="Which teams in my roster are best for the current Conquest feats?">Best teams for my feats</button><button type="button" data-conquest-prompt="Help me complete a difficult Conquest feat with the fewest battles.">Optimise a feat</button><button type="button" data-conquest-prompt="Which characters in my roster should I use, and what is the safest team composition?">Recommend a squad</button></div>
<div class="conquest-assistant-transcript" id="conquest-assistant-transcript" aria-live="polite"><div class="conquest-assistant-message assistant"><b>Conquest Assistant</b><p>Choose a suggestion or enter a question. I'll prepare a prompt with your available tracker context and open ChatGPT. Review it there and press Send.</p></div></div>
<form class="conquest-assistant-compose" id="conquest-assistant-form"><label class="sr-only" for="conquest-assistant-input">Ask a Conquest question</label><textarea id="conquest-assistant-input" rows="2" maxlength="1200" placeholder="e.g. What's my best team for 350 Heal Over Time applications?"></textarea><button class="btn" id="conquest-assistant-send" type="submit">Open ChatGPT ↗</button></form>
<div class="conquest-assistant-footnote" id="conquest-assistant-status">No API key or extra subscription required. Your Ally Code is excluded; roster details are included in the prompt sent to ChatGPT.</div>`;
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
function buildPrompt(question,context){
const instructions='You are helping with Star Wars: Galaxy of Heroes Conquest. Use the supplied roster as the characters available to the player. Never invent owned characters or claim a character is present if absent. If feat wording, enemy lineup, data disks, or modifiers materially affect the answer and are missing, ask for them. Recommend a lead and four allies where possible, explain why, note alternatives and risks, and distinguish certainty from assumptions. Do not claim live game data. The roster may be incomplete or stale; say so when relevant. Keep the answer practical and focused.';
return instructions+'\n\nTracker context (JSON):\n'+JSON.stringify(context,null,2)+'\n\nMy question:\n'+question.trim().slice(0,1200);
}
function ask(question){
if(busy||!question.trim())return;
busy=true;
const context=readContext(),prompt=buildPrompt(question,context),url='https://chatgpt.com/?q='+encodeURIComponent(prompt);
messages.push({role:'user',content:question.trim()});
let opened=false;try{const w=window.open(url,'_blank','noopener,noreferrer');opened=!!w}catch(_){}
const status=document.getElementById('conquest-assistant-status');
if(opened){
messages.push({role:'assistant',content:'Your roster-aware prompt has been opened in ChatGPT. Check the prompt, then press Send there. Replies happen in ChatGPT and are not automatically copied back into this Hub panel.'});
if(status)status.textContent=context.roster.length?'Prepared with '+context.roster.length+' characters from your saved tracker roster. Ally Code excluded.':'Prepared without a synced roster; ChatGPT will use the details in your question.';
}else{
messages.push({role:'assistant',content:'Your browser blocked the new tab. Use the button below to open the prepared ChatGPT prompt.'});
if(status)status.innerHTML='Pop-up blocked. <a class="conquest-assistant-open-link" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">Open your prepared ChatGPT prompt ↗</a> · Ally Code excluded.';
}
const input=document.getElementById('conquest-assistant-input'),send=document.getElementById('conquest-assistant-send');
if(input)input.value='';if(send){send.disabled=false;send.textContent='Open ChatGPT ↗'}busy=false;draw();
}
document.addEventListener('submit',e=>{if(e.target?.id==='conquest-assistant-form'){e.preventDefault();ask(document.getElementById('conquest-assistant-input')?.value||'')}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-conquest-prompt]');if(b){const input=document.getElementById('conquest-assistant-input');if(input)input.value=b.dataset.conquestPrompt;ask(b.dataset.conquestPrompt)}});
const app=document.getElementById('app');if(app){new MutationObserver(mount).observe(app,{childList:true,subtree:true});mount()}
})();