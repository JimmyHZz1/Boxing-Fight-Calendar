import "jsr:@supabase/functions-js/edge-runtime.d.ts";
const ALLOWED_ORIGINS = new Set(["https://jimmyhzz1.github.io","http://localhost:8000","http://127.0.0.1:8000"]);
const cors = (origin:string) => ({
  "Access-Control-Allow-Origin": ALLOWED_ORIGINS.has(origin) ? origin : "https://jimmyhzz1.github.io",
  "Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"
});
const json=(body:unknown,status:number,origin:string)=>new Response(JSON.stringify(body),{status,headers:{...cors(origin),"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
const clean=(v:unknown,max=120)=>typeof v==="string"?v.replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,max):"";
Deno.serve(async(req:Request)=>{
 const origin=req.headers.get("origin")??"";
 if(req.method==="OPTIONS"){if(origin&&!ALLOWED_ORIGINS.has(origin))return new Response("Origin not allowed",{status:403});return new Response("ok",{headers:cors(origin)})}
 if(req.method!=="POST")return json({error:"Method not allowed."},405,origin);
 if(!origin||!ALLOWED_ORIGINS.has(origin))return json({error:"Origin not allowed."},403,origin);
 const apiKey=Deno.env.get("OPENAI_API_KEY");
 if(!apiKey)return json({error:"The Conquest Assistant is not configured yet. The server needs its OPENAI_API_KEY secret."},503,origin);
 try{
  const body=await req.json(),question=clean(body?.question,1200);
  if(!question)return json({error:"Please enter a question."},400,origin);
  const raw=body?.context??{},c=raw.conquest&&typeof raw.conquest==="object"?raw.conquest:{};
  const roster=Array.isArray(raw.roster)?raw.roster.slice(0,120).map((x:Record<string,unknown>)=>({name:clean(x?.name,80),gear:Number.isFinite(Number(x?.gear))?Number(x.gear):null,relic:Number.isFinite(Number(x?.relic))?Number(x.relic):0,level:Number.isFinite(Number(x?.level))?Number(x.level):null,stars:Number.isFinite(Number(x?.stars))?Number(x.stars):null})).filter((x:{name:string})=>x.name):[];
  const context={conquest:{active:!!c.active,sector:clean(c.sector,40),progress:Number(c.progress)||0,featsDone:Number(c.featsDone)||0,featsTotal:Number(c.featsTotal)||0},profile:{gp:Number(raw?.profile?.gp)||null},roster,rosterSynced:!!raw.rosterSynced};
  const instructions="You are the Conquest Assistant inside a Star Wars: Galaxy of Heroes roster tracker. Help with Conquest feats, squad selection, battle strategy, stamina, survivability and efficient feat completion. Use the supplied roster as the user's available characters. Never invent owned characters or claim a character is present if absent. If a feat description, enemy lineup, data disk setup, or modifier is missing and materially affects the answer, ask for it. Recommend a lead and four allies where possible, explain why, note alternatives and risks, and distinguish certainty from assumptions. Do not claim live game data. The roster may be incomplete or stale; say so when relevant. Never ask for or reveal credentials or Ally Codes. Keep answers concise and focused.";
  const upstream=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{"Authorization":"Bearer "+apiKey,"Content-Type":"application/json"},body:JSON.stringify({model:"gpt-4.1-mini",instructions,input:"Current tracker context (JSON):\n"+JSON.stringify(context)+"\n\nUser question:\n"+question,max_output_tokens:700})});
  const data=await upstream.json().catch(()=>({}));
  if(!upstream.ok){console.error("OpenAI request failed",upstream.status);return json({error:"The AI service rejected the request. Check the server configuration."},502,origin)}
  const answer=typeof data.output_text==="string"?data.output_text:(data.output??[]).flatMap((x:{content?:Array<{type?:string,text?:string}>})=>x.content??[]).filter((x:{type?:string})=>x.type==="output_text").map((x:{text?:string})=>x.text??"").join("\n");
  if(!answer)return json({error:"The assistant returned an empty answer. Please try again."},502,origin);
  return json({answer},200,origin);
 }catch(e){console.error("Conquest Assistant error",e);return json({error:"The assistant could not process that request. Please try again."},500,origin)}
});