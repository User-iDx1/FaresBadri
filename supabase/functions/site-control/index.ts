import { createClient } from "npm:@supabase/supabase-js@2";
const SUPABASE_URL=Deno.env.get("SUPABASE_URL")!;
const SUPABASE_KEY=Deno.env.get("SUPABASE_ANON_KEY")!;
const ORIGIN="https://user-idx1.github.io";
const cors={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Headers":"authorization,apikey,content-type,x-client-info","Access-Control-Allow-Methods":"GET,POST,PATCH,DELETE,OPTIONS","Vary":"Origin"};
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
function bad(status:number,message:string):never { throw Object.assign(new Error(message),{status}); }
const client=(token?:string)=>createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:token?{headers:{Authorization:"Bearer "+token}}:undefined});
async function body(req:Request):Promise<Record<string,any>>{const raw=await req.text();if(raw.length>12000)return bad(413,"Payload too large.");try{const v=JSON.parse(raw);if(!v||Array.isArray(v)||typeof v!=="object")throw 0;return v as Record<string,any>;}catch{return bad(400,"Invalid JSON.");}}
const text=(v:unknown,max:number,required=false)=>{if(typeof v!=="string")return bad(400,"Invalid text.");const s=(v as string).trim();if((required&&!s)||s.length>max)return bad(400,"Invalid text length.");return s;};
async function admin(req:Request){const token=(req.headers.get("Authorization")||"").match(/^Bearer\s+(.+)$/i)?.[1];if(!token)return bad(401,"Sign in first.");const sb=client(token);const {data,error}=await sb.auth.getUser(token);if(error||!data.user)return bad(401,"Session expired.");const {data:ok,error:e}=await sb.rpc("is_site_admin");if(e||ok!==true)return bad(403,"Not authorized.");const {data:role,error:roleError}=await sb.rpc("current_team_role");if(roleError||typeof role!=="string"||!["owner","founder","admin","editor","viewer"].includes(role))return bad(403,"No active team role.");return {sb,role};}
async function route(req:Request,parts:string[]):Promise<Response>{
 const method=req.method,resource=parts[0],id=parts[1];
 if(resource==="event"&&method==="POST"){
  const b=await body(req),allowed=["page_view","project_view","article_view","service_view","contact_click","booking_start","booking_complete"];
  if(!allowed.includes(b.event_type))bad(400,"Invalid event type.");
  const page=text(b.page_path||"/",300),ref=text(b.referrer||"",500),session=text(b.session_id||"",80,true);
  if(session.length<8)bad(400,"Invalid session.");
  const {error}=await client().from("site_events").insert({event_type:b.event_type,page_path:page,referrer:ref,session_id:session});
  if(error)throw error;return reply({ok:true},201);
 }
 if(resource==="newsletter"&&method==="POST"){
  const b=await body(req),email=text(b.email,254,true).toLowerCase();
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return bad(400,"Enter a valid email address.");
  const {error}=await client().from("newsletter_subscribers").insert({email,source:"website",status:"subscribed"});
  if(error?.code==="23505")return reply({ok:true,message:"Already subscribed."});
  if(error)throw error;return reply({ok:true},201);
 }
 if(resource==="testimonials"&&method==="GET"&&parts.length===1){
  const {data,error}=await client().from("testimonials").select("id,client_name,client_role,content,rating,featured,created_at").eq("status","approved").order("featured",{ascending:false}).order("created_at",{ascending:false}).limit(30);
  if(error)throw error;return reply(data||[]);
 }
 const {sb,role}=await admin(req);
 const elevated=["owner","founder","admin"].includes(role);
 const editorAllowed=role==="editor"&&resource==="testimonials"&&["GET","POST","PATCH","DELETE"].includes(method);
 const viewerAllowed=role==="viewer"&&((resource==="analytics"&&method==="GET")||(resource==="testimonials"&&method==="GET"));
 if(!elevated&&!editorAllowed&&!viewerAllowed)return bad(403,"Your team role does not permit this action.");
 if(resource==="team"){
  if(!["owner","founder"].includes(role))return bad(403,"Only the owner or founder can manage team members.");
  const serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
  if(!serviceKey)return bad(503,"Team management is not configured: service role key is unavailable.");
  const privileged=createClient(SUPABASE_URL,serviceKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  const actorEmail=String((await sb.auth.getUser()).data.user?.email||"").toLowerCase();
  const isOwner=role==="owner";
  const protectedEmail=(email:string)=>email==="fares2k000@gmail.com";
  if(method==="GET"&& !id){
   const {data,error}=await privileged.from("team_members").select("email,role,status,invited_by,invited_at,accepted_at,created_at,updated_at").order("created_at",{ascending:true});
   if(error)throw error;
   const rows=(data||[]).map((x:any)=>({...x,email:String(x.email).toLowerCase()}));
   if(!rows.some((x:any)=>x.email==="fares2k000@gmail.com"))rows.unshift({email:"fares2k000@gmail.com",role:"owner",status:"active",invited_at:null,accepted_at:null});
   return reply(rows);
  }
  if(method==="POST"&&!id){
   const b=await body(req),email=text(b.email,254,true).toLowerCase(),requested=text(b.role,20,true);
   if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return bad(400,"Enter a valid email address.");
   if(protectedEmail(email))return bad(409,"The primary owner cannot be invited again.");
   const allowed=isOwner?["founder","admin","instructor","moderator","editor","viewer"]:["admin","instructor","moderator","editor","viewer"];
   if(!allowed.includes(requested))return bad(403,"You cannot assign this role.");
   const {data:existing,error:lookupError}=await privileged.from("team_members").select("email,role,status").eq("email",email).maybeSingle();
   if(lookupError)throw lookupError;
   if(existing&&existing.status==="active")return bad(409,"This person is already an active team member.");
   const {error:saveError}=await privileged.from("team_members").upsert({email,role:requested,status:"pending",invited_by:actorEmail,invited_at:new Date().toISOString(),accepted_at:null,updated_at:new Date().toISOString()},{onConflict:"email"});
   if(saveError)throw saveError;
   const {data:invite,error:inviteError}=await privileged.auth.admin.inviteUserByEmail(email,{redirectTo:"https://user-idx1.github.io/FaresBadri/admin/"});
   if(inviteError){
    await privileged.from("team_members").update({status:"suspended",updated_at:new Date().toISOString()}).eq("email",email).eq("status","pending");
    return reply({ok:false,email,email_sent:false,error:"Invitation email could not be sent. Check Supabase Auth email settings and try again."},502);
   }
   return reply({ok:true,email,email_sent:true,email_type:"invite",user_id:invite.user?.id||null},201);
  }
  if(id&&(method==="PATCH"||method==="DELETE")){
   let email="";try{email=decodeURIComponent(id).trim().toLowerCase();}catch{return bad(400,"Invalid member email.");}
   if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return bad(400,"Invalid member email.");
   if(protectedEmail(email))return bad(403,"The primary owner cannot be changed or removed.");
   const {data:target,error:targetError}=await privileged.from("team_members").select("email,role,status").eq("email",email).maybeSingle();
   if(targetError)throw targetError;if(!target)return bad(404,"Team member not found.");
   if(target.role==="owner")return bad(403,"Owner accounts cannot be changed or removed.");
   if(!isOwner&&target.role==="founder")return bad(403,"A founder cannot change or remove another founder.");
   if(method==="PATCH"){
    const b=await body(req),nextRole=b.role===undefined?target.role:text(b.role,20,true),nextStatus=b.status===undefined?target.status:text(b.status,20,true);
    const allowed=isOwner?["founder","admin","instructor","moderator","editor","viewer"]:["admin","instructor","moderator","editor","viewer"];
    if(!allowed.includes(nextRole)||!["pending","active","suspended"].includes(nextStatus))return bad(400,"Invalid role or status.");
    if(!isOwner&&target.role==="founder")return bad(403,"A founder cannot change another founder.");
    const {error}=await privileged.from("team_members").update({role:nextRole,status:nextStatus,updated_at:new Date().toISOString()}).eq("email",email);
    if(error)throw error;return reply({ok:true,email,role:nextRole,status:nextStatus});
   }
   if(email===actorEmail)return bad(409,"You cannot remove your own account.");
   const {error}=await privileged.from("team_members").delete().eq("email",email);
   if(error)throw error;return reply({ok:true,email});
  }
  return bad(405,"Unsupported team operation.");
 }
 if(resource==="analytics"&&method==="GET"){
  const since=new Date(Date.now()-30*86400000).toISOString();
  const {data,error}=await sb.from("site_events").select("event_type,page_path,session_id,created_at").gte("created_at",since).order("created_at",{ascending:false}).limit(10000);
  if(error)throw error;
  const rows=data||[],unique=new Set(rows.map(x=>x.session_id)).size,days=new Map(),pages=new Map(),types=new Map();
  for(const e of rows){const day=e.created_at.slice(0,10);days.set(day,(days.get(day)||0)+1);pages.set(e.page_path,(pages.get(e.page_path)||0)+1);types.set(e.event_type,(types.get(e.event_type)||0)+1);}
  return reply({total:rows.length,unique,days:[...days].sort((a,b)=>a[0].localeCompare(b[0])).map(([date,count])=>({date,count})),pages:[...pages].sort((a,b)=>b[1]-a[1]).slice(0,12).map(([page,count])=>({page,count})),types:[...types].sort((a,b)=>b[1]-a[1]).map(([type,count])=>({type,count}))});
 }
 if(resource==="testimonials"){
  if(method==="GET"){const {data,error}=await sb.from("testimonials").select("*").order("created_at",{ascending:false}).limit(300);if(error)throw error;return reply(data||[]);}
  if(method==="POST"||method==="PATCH"){
   const b=await body(req),v:any={};
   if("client_name"in b)v.client_name=text(b.client_name,100,true);
   if("client_role"in b)v.client_role=text(b.client_role,120);
   if("content"in b)v.content=text(b.content,1200,true);
   if("rating"in b){v.rating=Number(b.rating);if(!Number.isInteger(v.rating)||v.rating<1||v.rating>5)return bad(400,"Rating must be 1–5.");}
   if("status"in b){if(!["pending","approved","rejected"].includes(b.status))return bad(400,"Invalid status.");v.status=b.status;}
   if("featured"in b)v.featured=Boolean(b.featured);
   v.updated_at=new Date().toISOString();
   const q=method==="POST"?sb.from("testimonials").insert(v).select("id").single():sb.from("testimonials").update(v).eq("id",id).select("id").single();
   if(method==="PATCH"&&!id)return bad(400,"Missing id.");
   const {data,error}=await q;if(error)throw error;return reply(data||{ok:true},method==="POST"?201:200);
  }
  if(method==="DELETE"){if(!id)bad(400,"Missing id.");const {error}=await sb.from("testimonials").delete().eq("id",id);if(error)throw error;return reply({ok:true});}
 }
 if(resource==="newsletter"){
  if(method==="GET"){const {data,error}=await sb.from("newsletter_subscribers").select("*").order("created_at",{ascending:false}).limit(2000);if(error)throw error;return reply(data||[]);}
  if(method==="PATCH"){const b=await body(req);if(!id||!["subscribed","unsubscribed"].includes(b.status))return bad(400,"Invalid subscriber update.");const {error}=await sb.from("newsletter_subscribers").update({status:b.status,updated_at:new Date().toISOString()}).eq("id",id);if(error)throw error;return reply({ok:true});}
  if(method==="DELETE"){if(!id)bad(400,"Missing id.");const {error}=await sb.from("newsletter_subscribers").delete().eq("id",id);if(error)throw error;return reply({ok:true});}
 }
 if(resource==="settings"){
  if(method==="GET"){const {data,error}=await sb.from("site_settings").select("*").order("setting_key");if(error)throw error;return reply(data||[]);}
  if(method==="PATCH"){const b=await body(req),key=text(b.key,60,true),value=b.value;if(!/^[a-z][a-z0-9_]{1,60}$/.test(key)||value===undefined)return bad(400,"Invalid setting.");const {error}=await sb.from("site_settings").upsert({setting_key:key,setting_value:value,updated_at:new Date().toISOString()},{onConflict:"setting_key"});if(error)throw error;return reply({ok:true});}
 }
 return bad(404,"Route not found.");
}
Deno.serve(async(req:Request)=>{if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});const origin=req.headers.get("Origin");if(origin&&origin!==ORIGIN&&!origin.startsWith("http://localhost:"))return reply({error:"Origin not allowed."},403);try{const path=new URL(req.url).pathname.split("/").filter(Boolean);const marker=path.indexOf("site-control");return await route(req,marker>=0?path.slice(marker+1):path);}catch(e){const status=Number((e as any)?.status)||500;if(status>=500)console.error("site-control",e);return reply({error:status>=500?"The request could not be completed.":(e as Error).message},status);}});
