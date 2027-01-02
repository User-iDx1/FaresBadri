import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const ALLOWED_ORIGIN = "https://user-idx1.github.io";
const cors = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
  "Vary": "Origin",
};
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { ...cors, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }
});
function fail(status: number, message: string): never { throw Object.assign(new Error(message), { status }); }
const validTopics = ["Website development","Online store","Web application","Mobile application","AI integration","Game development","Video editing","Content creation","UI/UX design","Brand identity","Digital consulting","Technical support","Partnership","Other"];
const validTimes = ["10:00","12:00","14:00","16:00","18:00","20:00"];
const clean = (v: unknown, max: number, required = false) => {
  if (typeof v !== "string") fail(400, "Invalid text value.");
  const s = v.replace(/[\u0000-\u001f\u007f]/g, "").trim();
  if ((required && !s) || s.length > max) fail(400, "Invalid text length.");
  return s;
};
const parseBody = async (req: Request) => {
  const raw = await req.text();
  if (raw.length > 16000) fail(413, "Request too large.");
  try { const v = JSON.parse(raw); if (!v || Array.isArray(v) || typeof v !== "object") throw 0; return v as Record<string, any>; }
  catch { fail(400, "Invalid JSON body."); }
};
const serviceDb = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
const client = (token?: string) => createClient(SUPABASE_URL, KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  global: token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
});
async function adminClient(req: Request) {
  const auth = req.headers.get("Authorization") || "";
  const token = auth.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) fail(401, "Sign in with GitHub to continue.");
  const sb = client(token);
  const { data: who, error: authError } = await sb.auth.getUser(token);
  if (authError || !who.user) fail(401, "Your session is invalid or expired.");
  const { data: allowed, error: allowError } = await sb.rpc("is_site_admin");
  if (allowError || allowed !== true) fail(403, "This account is not authorized for the admin dashboard.");
  return { sb, email: who.user.email || "admin" };
}
async function activity(sb: any, email: string, action: string, entity: string, entityId: string, summary: string) {
  const { error } = await sb.from("activity").insert({ actor: email, action, entity, entity_id: entityId, summary });
  if (error) throw error;
}
async function requireAcademyPermission(sb: any, permission: string) {
  const { data: role, error: roleError } = await sb.rpc("current_team_role");
  if (roleError) throw roleError;
  if (typeof role !== "string" || !role) fail(403, "An active team role is required.");
  const { data, error } = await sb.from("academy_role_permissions")
    .select("allowed")
    .eq("role", role)
    .eq("permission", permission)
    .maybeSingle();
  if (error) throw error;
  if (data?.allowed !== true) fail(403, "Your team role does not have this Academy permission.");
}
async function publicBooking(req: Request, sb: any) {
  const b = await parseBody(req);
  if (b.website) fail(400, "Invalid request.");
  if (b.consent !== true) fail(400, "Consent is required.");
  const name = clean(b.name,100,true), contact = clean(b.contact,254,true);
  if (contact.length < 7) fail(400,"Invalid contact.");
  const details = clean(b.details,1200,true), budget = clean(b.budget ?? "",100);
  const date = clean(b.booking_date,10,true), time = clean(b.booking_time,5,true);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < new Date().toISOString().slice(0,10)) fail(400,"Choose a valid future date.");
  const d = new Date(date + "T00:00:00Z");
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0,10) !== date || d.getUTCDay() === 5) fail(400,"Choose a valid booking date.");
  if (!validTimes.includes(time)) fail(400,"Choose a valid time.");
  if (!Array.isArray(b.topics) || b.topics.length < 1 || b.topics.length > 14 || b.topics.some((x: unknown) => !validTopics.includes(String(x))) || new Set(b.topics).size !== b.topics.length) fail(400,"Choose valid topics.");
  const meeting = clean(b.meeting_method,30,true);
  if (!["Google Meet","Zoom"].includes(meeting)) fail(400,"Choose Google Meet or Zoom.");
  const language = b.language === "en" ? "en" : "ar";
  const { data, error } = await sb.from("booking_requests").insert({
    name, contact, booking_date: date, booking_time: time, topics_json: JSON.stringify(b.topics),
    meeting_method: meeting, budget, details, consent: true, language
  }).select("id").single();
  if (error) {
    if (error.code === "23505") fail(409,"This contact or time is already in use.");
    throw error;
  }
  const labels = language === "ar" ? ["طلب موعد","التاريخ","الوقت","الاسم","التواصل","الموضوع","طريقة اللقاء","الميزانية","التفاصيل"] : ["Appointment request","Date","Time","Name","Contact","Topics","Meeting","Budget","Details"];
  const message = [labels[0],`${labels[1]}: ${date}`,`${labels[2]}: ${time}`,`${labels[3]}: ${name}`,`${labels[4]}: ${contact}`,`${labels[5]}: ${b.topics.join(language==="ar"?"، ":", ")}`,`${labels[6]}: ${meeting}`,`${labels[7]}: ${budget||"-"}`,`${labels[8]}: ${details}`].join("\n");
  const ownerBody = [`الاسم: ${name}`,`التواصل: ${contact}`,`التاريخ: ${date}`,`الوقت: ${time} (عمّان)`,`الاجتماع: ${meeting}`,`المواضيع: ${b.topics.join("، ")}`,`الميزانية: ${budget || "-"}`,`التفاصيل: ${details}`,`رقم الطلب: ${data.id}`].join("\n");
  await sendOwnerNotification("طلب حجز جديد - Fares Badri", ownerBody);
  return json({ id: data.id, message },201);
}


const OWNER_NOTIFICATION_EMAIL = "fares2k000@gmail.com";
function base64UrlUtf8(value: string) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}
async function sendOwnerNotification(subject: string, body: string) {
  const result: { email: string; sms: string } = { email: "skipped", sms: "skipped" };
  try {
    const token = await googleToken();
    const raw = "To: " + OWNER_NOTIFICATION_EMAIL + "\r\nSubject: " + subject + "\r\nContent-Type: text/plain; charset=UTF-8\r\nMIME-Version: 1.0\r\n\r\n" + body;
    const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ raw: base64UrlUtf8(raw) })
    });
    result.email = response.ok ? "sent" : "failed";
  } catch { result.email = "not_configured"; }
  const sid = Deno.env.get("TWILIO_ACCOUNT_SID"), auth = Deno.env.get("TWILIO_AUTH_TOKEN");
  const from = Deno.env.get("TWILIO_FROM_NUMBER"), to = Deno.env.get("ADMIN_NOTIFICATION_PHONE");
  if (sid && auth && from && to) {
    try {
      const response = await fetch("https://api.twilio.com/2010-04-01/Accounts/" + sid + "/Messages.json", {
        method: "POST",
        headers: { Authorization: "Basic " + btoa(sid + ":" + auth), "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ To: to, From: from, Body: subject + "\n" + body })
      });
      result.sms = response.ok ? "sent" : "failed";
    } catch { result.sms = "failed"; }
  } else result.sms = "not_configured";
  return result;
}

const GOOGLE_REDIRECT_URI = SUPABASE_URL + "/functions/v1/site-api/google-calendar/callback";
async function googleConnection() {
  const {data,error}=await serviceDb.from("google_calendar_connections").select("*").eq("id",true).maybeSingle();
  if(error)throw error;return data;
}
async function googleToken() {
  const cid=Deno.env.get("GOOGLE_CLIENT_ID"),secret=Deno.env.get("GOOGLE_CLIENT_SECRET");
  if(!cid||!secret)fail(503,"Google OAuth secrets are not configured in Edge Function secrets.");
  const connection=await googleConnection();if(!connection?.refresh_token)fail(409,"Google Calendar is not connected. Connect it from the admin dashboard.");
  const response=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:cid,client_secret:secret,refresh_token:connection.refresh_token,grant_type:"refresh_token"})});
  const data=await response.json();if(!response.ok)throw new Error("Google token refresh failed: "+JSON.stringify(data));
  return data.access_token as string;
}
async function syncGoogleBooking(bookingId:string) {
  const {data:booking,error}=await serviceDb.from("bookings").select("*,people(name,contact)").eq("id",bookingId).single();if(error)throw error;
  if(booking.status!=="confirmed")return;
  const token=await googleToken();
  const start=new Date(booking.booking_date+"T"+booking.booking_time+":00+03:00"),end=new Date(start.getTime()+60*60*1000);
  const eventBody:any={summary:"Appointment with Fares Badri",description:"Topics: "+JSON.stringify(booking.topics_json||[])+"\n"+(booking.details||""),start:{dateTime:start.toISOString(),timeZone:"Asia/Amman"},end:{dateTime:end.toISOString(),timeZone:"Asia/Amman"}};
  if(booking.meeting_method==="Google Meet")eventBody.conferenceData={createRequest:{requestId:crypto.randomUUID(),conferenceSolutionKey:{type:"hangoutsMeet"}}};
  else if(booking.meeting_url)eventBody.location=booking.meeting_url;
  const contact=String(booking.people?.contact||"").trim();if(/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(contact))eventBody.attendees=[{email:contact}];
  const response=await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1&sendUpdates=all",{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(eventBody)});
  const event=await response.json();if(!response.ok)throw new Error("Google Calendar event failed: "+JSON.stringify(event));
  const meet=booking.meeting_method==="Google Meet"?(event.hangoutLink||event.conferenceData?.entryPoints?.find((x:any)=>x.entryPointType==="video")?.uri||""):String(booking.meeting_url||"");
  const {error:updateError}=await serviceDb.from("bookings").update({google_event_id:event.id||"",meeting_url:meet,calendar_sync_status:"synced",calendar_sync_error:""}).eq("id",bookingId);if(updateError)throw updateError;
  if(contact.includes("@")){
    const raw="To: "+contact+"\r\nSubject: Appointment confirmed with Fares Badri\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\nYour appointment is confirmed.\nDate: "+booking.booking_date+"\nTime: "+booking.booking_time+" (Amman)\nGoogle Meet: "+meet;
    const bytes=new TextEncoder().encode(raw);let binary="";for(const byte of bytes)binary+=String.fromCharCode(byte);
    const encoded=btoa(binary).replaceAll("+","-").replaceAll("/","_").replaceAll("=","");
    const mail=await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send",{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({raw:encoded})});
    if(!mail.ok){const detail=await mail.text();await serviceDb.from("bookings").update({calendar_sync_status:"synced_email_failed",calendar_sync_error:detail.slice(0,500)}).eq("id",bookingId);}
  }
  return {eventId:event.id,meetingUrl:meet};
}
async function googleCalendarCallback(req:Request,url:URL) {
  const code=url.searchParams.get("code"),state=url.searchParams.get("state"),error=url.searchParams.get("error");
  if(error)return new Response("Google authorization was cancelled.",{status:400});
  if(!code||!state)return new Response("Missing OAuth code or state.",{status:400});
  const {data:record,error:stateError}=await serviceDb.from("google_calendar_oauth_states").select("*").eq("state",state).gt("expires_at",new Date().toISOString()).maybeSingle();
  if(stateError||!record)return new Response("This Google connection request expired. Return to admin and try again.",{status:400});
  const cid=Deno.env.get("GOOGLE_CLIENT_ID"),secret=Deno.env.get("GOOGLE_CLIENT_SECRET");if(!cid||!secret)return new Response("Google OAuth secrets are missing in Supabase.",{status:503});
  const tokenResponse=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({code,client_id:cid,client_secret:secret,redirect_uri:GOOGLE_REDIRECT_URI,grant_type:"authorization_code"})});
  const tokens=await tokenResponse.json();if(!tokenResponse.ok||!tokens.refresh_token)return new Response("Google did not return offline access. Reconnect and approve access.",{status:400});
  const profileResponse=await fetch("https://www.googleapis.com/oauth2/v2/userinfo",{headers:{Authorization:"Bearer "+tokens.access_token}}),profile=await profileResponse.json();
  const {error:saveError}=await serviceDb.from("google_calendar_connections").upsert({id:true,refresh_token:tokens.refresh_token,google_email:profile.email||null,connected_at:new Date().toISOString(),updated_at:new Date().toISOString()});if(saveError)throw saveError;
  await serviceDb.from("google_calendar_oauth_states").delete().eq("state",state);
  return new Response("<!doctype html><meta charset=utf-8><title>Google connected</title><body style='font:16px system-ui;background:#111;color:white;padding:40px'><h2>Google Calendar connected</h2><p>You can close this tab and return to your admin dashboard.</p></body>",{headers:{"Content-Type":"text/html; charset=utf-8"}});
}

async function adminApi(req: Request, sb: any, email: string, parts: string[]) {
  const method = req.method, resource = parts[0], itemId = parts[1];
  if(method==="GET"&&resource==="google-calendar"&&parts[1]==="status"){const connection=await googleConnection();return json({connected:Boolean(connection?.refresh_token),email:connection?.google_email||""});}
  if(method==="POST"&&resource==="google-calendar"&&parts[1]==="connect"){
    const cid=Deno.env.get("GOOGLE_CLIENT_ID"),secret=Deno.env.get("GOOGLE_CLIENT_SECRET");if(!cid||!secret)fail(503,"Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to Supabase Edge Function secrets first.");
    const state=crypto.randomUUID()+crypto.randomUUID();
    const {error}=await serviceDb.from("google_calendar_oauth_states").insert({state,admin_email:email,expires_at:new Date(Date.now()+600000).toISOString()});if(error)throw error;
    const params=new URLSearchParams({client_id:cid,redirect_uri:GOOGLE_REDIRECT_URI,response_type:"code",scope:"openid email https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/gmail.send",access_type:"offline",prompt:"consent",state});
    return json({url:"https://accounts.google.com/o/oauth2/v2/auth?"+params.toString()});
  }
  if (method === "GET" && resource === "summary") {
    const [people, bookings, pending, upcoming, recent] = await Promise.all([
      sb.from("people").select("*",{count:"exact",head:true}),
      sb.from("bookings").select("*",{count:"exact",head:true}),
      sb.from("notifications").select("*",{count:"exact",head:true}).eq("status","pending"),
      sb.from("bookings").select("*",{count:"exact",head:true}).gte("booking_date",new Date().toISOString().slice(0,10)).in("status",["new","confirmed"]),
      sb.from("activity").select("id,actor,action,entity,entity_id,summary,created_at").order("created_at",{ascending:false}).limit(8)
    ]);
    for (const r of [people,bookings,pending,upcoming,recent]) if (r.error) throw r.error;
    return json({people:people.count||0,bookings:bookings.count||0,pending:pending.count||0,upcoming:upcoming.count||0,activity:recent.data||[]});
  }
  if(method==="GET"&&resource==="payments"){
    const {data:teamRole,error:roleError}=await sb.rpc("current_team_role");
    if(roleError||!["owner","founder","admin"].includes(teamRole))fail(403,"Only owners, founders, and admins can view payment records.");
    const {data,error}=await sb.from("payment_transactions").select("id,user_id,course_id,paypal_order_id,status,jod_amount_minor,usd_amount_cents,fx_jod_per_usd,payer_email,created_at,paid_at,courses(title_ar,title_en,slug)").order("created_at",{ascending:false}).limit(500);
    if(error)throw error;
    return json(data||[]);
  }
  if (method === "GET" && resource === "articles") {
    const {data,error}=await sb.from("articles").select("*").order("updated_at",{ascending:false}).limit(500);
    if(error)throw error;
    return json(data||[]);
  }
  if (resource === "articles" && (method==="POST" || method==="PATCH" || method==="DELETE")) {
    if(method==="DELETE"){
      if(!itemId)fail(400,"Article id is required.");
      const {error}=await sb.from("articles").delete().eq("id",itemId);
      if(error)throw error;
      await activity(sb,email,"deleted","article",itemId,"Deleted article");
      return json({ok:true});
    }
    const b=await parseBody(req),v:any={};
    if("slug" in b){const slug=clean(b.slug,100,true).toLowerCase();if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))fail(400,"Use a URL slug with lowercase English letters, numbers and hyphens.");v.slug=slug;}
    for(const k of ["title_ar","title_en"])if(k in b)v[k]=clean(b[k],180,true);
    for(const k of ["excerpt_ar","excerpt_en"])if(k in b)v[k]=clean(b[k],500);
    for(const k of ["body_ar","body_en"])if(k in b)v[k]=clean(b[k],7000);
    if("status" in b){if(!["draft","published"].includes(b.status))fail(400,"Invalid article status.");v.status=b.status;if(b.status==="published")v.published_at=new Date().toISOString();}
    v.updated_at=new Date().toISOString();
    if(method==="POST"){
      if(!v.slug||!v.title_ar||!v.title_en)fail(400,"Slug and both article titles are required.");
      if(!v.status)v.status="draft";
      if(v.status==="published"&&!v.published_at)v.published_at=new Date().toISOString();
      const {data,error}=await sb.from("articles").insert(v).select("id").single();
      if(error){if(error.code==="23505")fail(409,"This article slug already exists.");throw error;}
      await activity(sb,email,"created","article",data.id,"Created article: "+v.title_ar);
      return json({id:data.id},201);
    }
    if(!itemId)fail(400,"Article id is required.");
    const {error}=await sb.from("articles").update(v).eq("id",itemId);
    if(error){if(error.code==="23505")fail(409,"This article slug already exists.");throw error;}
    await activity(sb,email,"updated","article",itemId,"Updated article");
    return json({ok:true});
  }
  if (method === "GET" && resource === "bookings") {
    const {data,error}=await sb.from("bookings").select("*, people(name,contact)").order("booking_date",{ascending:false}).order("booking_time",{ascending:false}).limit(300);
    if(error)throw error;
    return json((data||[]).map((x:any)=>({...x,topics_json:JSON.stringify(x.topics_json||[]),person_name:x.people?.name||"",person_contact:x.people?.contact||"",people:undefined})));
  }
  if (method === "GET" && resource === "people") {
    const [p,b] = await Promise.all([
      sb.from("people").select("*").order("updated_at",{ascending:false}).limit(300),
      sb.from("bookings").select("person_id,created_at").order("created_at",{ascending:false}).limit(3000)
    ]);
    if(p.error)throw p.error;if(b.error)throw b.error;
    const stats=new Map();
    for(const row of (b.data||[])){const x=stats.get(row.person_id)||{booking_count:0,last_booking:row.created_at};x.booking_count++;if(!x.last_booking||row.created_at>x.last_booking)x.last_booking=row.created_at;stats.set(row.person_id,x);}
    return json((p.data||[]).map((x:any)=>({...x,...(stats.get(x.id)||{booking_count:0,last_booking:null})})));
  }
  if (method === "GET" && resource === "notifications") {
    const {data,error}=await sb.from("notifications").select("*, bookings(booking_date,booking_time,status,people(name,contact))").order("created_at",{ascending:false}).limit(300);
    if(error)throw error;
    return json((data||[]).map((x:any)=>({...x,booking_date:x.bookings?.booking_date||"",booking_time:x.bookings?.booking_time||"",booking_status:x.bookings?.status||"",person_name:x.bookings?.people?.name||"",person_contact:x.bookings?.people?.contact||"",bookings:undefined})));
  }
  if (method === "GET" && ["services","projects","activity"].includes(resource)) {
    let q=sb.from(resource).select("*");
    if(resource==="services"||resource==="projects")q=q.order("sort_order").order("created_at");
    else q=q.order("created_at",{ascending:false});
    const {data,error}=await q.limit(resource==="activity"?200:1000);
    if(error)throw error;
    return json(data||[]);
  }
  if (resource === "people" && !itemId && method === "POST") {
    const b=await parseBody(req),name=clean(b.name,100,true),contact=clean(b.contact,254,true),notes=clean(b.notes??"",1000);
    const {data,error}=await sb.from("people").insert({name,contact,contact_key:contact.toLocaleLowerCase(),notes}).select("id").single();
    if(error){if(error.code==="23505")fail(409,"A customer with these contact details already exists.");throw error;}
    await activity(sb,email,"created","person",data.id,`Added contact: ${name}`);
    return json({id:data.id},201);
  }
  if (resource === "people" && itemId && method === "PATCH") {
    const b=await parseBody(req), v:any={};
    if("name" in b)v.name=clean(b.name,100,true);
    if("contact" in b)v.contact=clean(b.contact,254,true);
    if("notes" in b)v.notes=clean(b.notes,2000);
    v.updated_at=new Date().toISOString();
    const {error}=await sb.from("people").update(v).eq("id",itemId);
    if(error)throw error;
    if(v.name){
      const {data:pending,error:pe}=await sb.from("notifications").select("id,language,bookings!inner(booking_date,booking_time,person_id)").eq("status","pending").eq("bookings.person_id",itemId);
      if(pe)throw pe;
      for(const n of (pending||[])){const booking=(n as any).bookings;if(booking){const message=n.language==="en"?`Hi ${v.name}, I received your appointment request for ${booking.booking_date} at ${booking.booking_time}. I will review the details and contact you to confirm. Fares`:`مرحباً ${v.name}، وصلني طلبك لموعد ${booking.booking_date} الساعة ${booking.booking_time}. سأراجع التفاصيل وأتواصل معك لتأكيد الموعد. فارس`;await sb.from("notifications").update({message}).eq("id",n.id);}}
    }
    await activity(sb,email,"updated","person",itemId,"Updated a contact"); return json({ok:true});
  }
  if (resource === "people" && itemId && method === "DELETE") {
    const {error}=await sb.from("people").delete().eq("id",itemId);
    if(error)throw error; await activity(sb,email,"deleted","person",itemId,"Deleted customer"); return json({ok:true});
  }
  if (resource === "bookings" && itemId && method === "PATCH") {
    const b=await parseBody(req), v:any={};
    if("status" in b){if(!["new","confirmed","completed","cancelled"].includes(b.status))fail(400,"Invalid status.");v.status=b.status;}
    if("booking_date" in b){const date=clean(b.booking_date,10,true);if(!/^\d{4}-\d{2}-\d{2}$/.test(date))fail(400,"Invalid date.");v.booking_date=date;}
    if("booking_time" in b){if(!validTimes.includes(b.booking_time))fail(400,"Invalid time.");v.booking_time=b.booking_time;}
    if("details" in b)v.details=clean(b.details,1200,true);
    if("budget" in b)v.budget=clean(b.budget,100);
    if("meeting_url" in b){const link=clean(b.meeting_url,500);if(link&&!/^https:\/\//i.test(link))fail(400,"Meeting link must use HTTPS.");v.meeting_url=link;}
    v.updated_at=new Date().toISOString();
    const {data:before,error:beforeError}=await sb.from("bookings").select("status").eq("id",itemId).single();if(beforeError)throw beforeError;
    const {error}=await sb.from("bookings").update(v).eq("id",itemId);
    if(error){if(error.code==="23505")fail(409,"That time already has a confirmed booking.");throw error;}
    let calendar:any=null;if(v.status==="confirmed"&&before.status!=="confirmed"){try{calendar=await syncGoogleBooking(itemId);}catch(syncError){const message=String((syncError as Error).message||syncError).slice(0,500);await serviceDb.from("bookings").update({calendar_sync_status:"failed",calendar_sync_error:message}).eq("id",itemId);}}
    if (v.status === "confirmed" || v.status === "cancelled") {
      const { data: bookingInfo } = await serviceDb.from("bookings").select("booking_date,booking_time,meeting_method,meeting_url,people(name,contact)").eq("id",itemId).maybeSingle();
      if (bookingInfo) await sendOwnerNotification(v.status === "confirmed" ? "تم تأكيد حجز - Fares Badri" : "تم إلغاء حجز - Fares Badri",
        [`العميل: ${bookingInfo.people?.[0]?.name || "-"}`,`التواصل: ${bookingInfo.people?.[0]?.contact || "-"}`,`التاريخ: ${bookingInfo.booking_date}`,`الوقت: ${bookingInfo.booking_time} (عمّان)`,`الاجتماع: ${bookingInfo.meeting_method || "-"}`,`الرابط: ${bookingInfo.meeting_url || "-"}`,`رقم الطلب: ${itemId}`].join("\n"));
    }
    await activity(sb,email,"updated","booking",itemId,"Updated booking"+(calendar?" and synced Google Calendar":""));return json({ok:true,calendar});
  }
  if (resource === "bookings" && !itemId && method === "POST") {
    const b=await parseBody(req), topics=Array.isArray(b.topics)?b.topics:[];
    if(!b.person_id||!b.booking_date||!validTimes.includes(b.booking_time)||!topics.length||topics.some((x:string)=>!validTopics.includes(x)))fail(400,"Missing or invalid booking fields.");
    const {data:errorData,error}=await sb.from("bookings").insert({person_id:b.person_id,booking_date:b.booking_date,booking_time:b.booking_time,topics_json:topics,meeting_method:b.meeting_method,budget:b.budget||"",details:clean(b.details,1200,true),status:b.status||"new"}).select("id,people(name)").single();
    if(error){if(error.code==="23505")fail(409,"That time is already booked.");throw error;}
    const name=(errorData as any)?.people?.name||"";
    const message=b.language==="en"?`Hi ${name}, I received your appointment request for ${b.booking_date} at ${b.booking_time}. I will review the details and contact you to confirm. Fares`:`مرحباً ${name}، تم تسجيل موعدك بتاريخ ${b.booking_date} الساعة ${b.booking_time}. إذا احتجت أي تعديل، أرسل لي رسالة. فارس`;
    const {error:notificationError}=await sb.from("notifications").insert({booking_id:errorData.id,message,status:"pending",language:b.language==="en"?"en":"ar"});
    if(notificationError)throw notificationError;
    await activity(sb,email,"created","booking",errorData.id,"Added a booking from the admin dashboard");return json({id:errorData.id},201);
  }
  if(resource==="notifications"&&itemId&&method==="PATCH"){
    const b=await parseBody(req);if(b.status!=="sent")fail(400,"Only sent status is supported.");
    const {error}=await sb.from("notifications").update({status:"sent",sent_at:new Date().toISOString()}).eq("id",itemId);
    if(error)throw error;await activity(sb,email,"sent","notification",itemId,"Manually marked a WhatsApp message as sent");return json({ok:true});
  }
  if(["services","projects"].includes(resource)){
    const isService=resource==="services";
    const fields=isService?["icon","name_en","name_ar","summary_en","summary_ar","deliverables_en","deliverables_ar","audience_en","audience_ar","price_en","price_ar","price_note_en","price_note_ar","sort_order","active"]:["title","category","status","description","description_ar","features","features_ar","tools","sort_order","active"];
    if(method==="POST"&&!itemId){
      const b=await parseBody(req),v:any={};
      for(const k of fields)if(k in b)v[k]=k==="active"?Boolean(b[k]):(k==="sort_order"?Number(b[k]):clean(b[k],k.includes("description")||k.includes("deliverables")||k.includes("summary")||k.includes("features")||k.includes("audience")||k.includes("price_note")?1200:500)); 
      if(isService&&(!v.name_en||!v.name_ar))fail(400,"Service names are required.");
      if(!isService&&(!v.title||!v.category||!v.status))fail(400,"Project title, category and status are required.");
      v.id=crypto.randomUUID();v.created_at=new Date().toISOString();v.updated_at=v.created_at;
      if(v.sort_order===undefined)v.sort_order=0;if(v.active===undefined)v.active=true;
      const {data,error}=await sb.from(resource).insert(v).select("id").single();if(error)throw error;
      await activity(sb,email,"created",isService?"service":"project",data.id,"Created catalog item");return json({id:data.id},201);
    }
    if(itemId&&method==="PATCH"){
      const b=await parseBody(req),v:any={};
      for(const k of fields)if(k in b)v[k]=k==="active"?Boolean(b[k]):(k==="sort_order"?Number(b[k]):clean(b[k],1200));
      v.updated_at=new Date().toISOString();
      const {error}=await sb.from(resource).update(v).eq("id",itemId);if(error)throw error;
      await activity(sb,email,"updated",isService?"service":"project",itemId,"Updated catalog item");return json({ok:true});
    }
    if(itemId&&method==="DELETE"){
      const {error}=await sb.from(resource).delete().eq("id",itemId);if(error)throw error;
      await activity(sb,email,"deleted",isService?"service":"project",itemId,"Deleted catalog item");return json({ok:true});
    }
  }
  if(resource==="academy-media-upload"&&method==="POST"){
    const b=await parseBody(req),bucket=clean(b.bucket,40,true);
    if(!["academy-videos","site-media"].includes(bucket))fail(400,"Unsupported media bucket.");
    await requireAcademyPermission(sb,bucket==="academy-videos"?"lessons.edit":"courses.edit");
    const mime=clean(b.content_type,100,true),name=clean(b.file_name,180,true);
    const allowed=bucket==="academy-videos"?["video/mp4","video/webm","video/quicktime","video/x-m4v"]:["image/jpeg","image/png","image/webp","image/avif"];
    if(!allowed.includes(mime))fail(415,"Unsupported media type.");
    const ext=(name.split(".").pop()||"bin").toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,8);
    const path="academy/"+crypto.randomUUID()+"."+ext;
    const {data,error}=await serviceDb.storage.from(bucket).createSignedUploadUrl(path);
    if(error)throw error;
    const publicUrl=bucket==="site-media"?serviceDb.storage.from(bucket).getPublicUrl(path).data.publicUrl:null;
    return json({path:data.path||path,token:data.token,public_url:publicUrl},201);
  }
  if(resource==="ai-improve"&&method==="POST"){
    await requireAcademyPermission(sb,"lessons.edit");
    const b=await parseBody(req),source=clean(b.text,6000,true),language=b.language==="en"?"English":"Arabic";
    const key=Deno.env.get("OPENAI_API_KEY");
    if(!key)fail(503,"AI text improvement is not configured yet. Add OPENAI_API_KEY to the site-api Edge Function secrets.");
    const model=Deno.env.get("OPENAI_MODEL")||"gpt-4.1-mini";
    const response=await fetch("https://api.openai.com/v1/chat/completions",{method:"POST",headers:{"Authorization":"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({model,temperature:0.4,messages:[{role:"system",content:"You are a professional bilingual course editor. Improve clarity, structure, grammar and readability while preserving the author's meaning and factual claims. Return only the improved text in the requested language. Do not add unsupported facts."},{role:"user",content:"Improve this course lesson text in "+language+":\n\n"+source}]})});
    const result=await response.json().catch(()=>({}));
    if(!response.ok)fail(502,"AI provider request failed: "+String(result.error?.message||response.status));
    const improved=result.choices?.[0]?.message?.content;
    if(typeof improved!=="string"||!improved.trim())fail(502,"AI returned an empty result.");
    await activity(sb,email,"improved","academy_text","", "Improved lesson text with AI");
    return json({text:improved.trim(),model});
  }
  if(resource==="reviews"){
    const {data:role,error:roleError}=await sb.rpc("current_team_role");
    if(roleError)throw roleError;
    if(!["owner","founder","admin"].includes(role))fail(403,"Review moderation requires admin access.");
    if(method==="GET"){
      const {data,error}=await sb.from("site_reviews").select("*").order("created_at",{ascending:false}).limit(500);
      if(error)throw error;return json(data||[]);
    }
    if(itemId&&method==="PATCH"){
      const b=await parseBody(req);if(!["pending","approved","rejected"].includes(b.status))fail(400,"Invalid review status.");
      const {error}=await sb.from("site_reviews").update({status:b.status,updated_at:new Date().toISOString()}).eq("id",itemId);
      if(error)throw error;await activity(sb,email,"moderated","site_review",itemId,"Changed review status to "+b.status);return json({ok:true});
    }
    if(itemId&&method==="DELETE"){
      const {error}=await sb.from("site_reviews").delete().eq("id",itemId);
      if(error)throw error;await activity(sb,email,"deleted","site_review",itemId,"Deleted review");return json({ok:true});
    }
  }
  if (resource === "academy" && method === "GET" && !itemId) {
    await requireAcademyPermission(sb,"courses.view");
    const {data,error}=await sb.from("courses").select("*").order("updated_at",{ascending:false}).limit(500);
    if(error)throw error;
    const ids=(data||[]).map((x:any)=>x.id);
    const [sections,lessons]=ids.length?await Promise.all([
      sb.from("course_sections").select("id,course_id").in("course_id",ids).order("sort_order"),
      sb.from("course_lessons").select("id,section_id").limit(5000)
    ]):[{data:[],error:null},{data:[],error:null}];
    if(sections.error)throw sections.error;if(lessons.error)throw lessons.error;
    const sectionRows=sections.data||[], lessonRows=lessons.data||[];
    return json((data||[]).map((course:any)=>{const own=sectionRows.filter((s:any)=>s.course_id===course.id);const ids2=new Set(own.map((s:any)=>s.id));return {...course,section_count:own.length,lesson_count:lessonRows.filter((l:any)=>ids2.has(l.section_id)).length};}));
  }
  if(resource==="academy" && itemId && method==="GET"){
    await requireAcademyPermission(sb,"courses.view");
    const {data:course,error}=await sb.from("courses").select("*").eq("id",itemId).single();if(error)throw error;
    const {data:sections,error:se}=await sb.from("course_sections").select("*").eq("course_id",itemId).order("sort_order");if(se)throw se;
    const sectionIds=(sections||[]).map((x:any)=>x.id);
    const {data:lessons,error:le}=sectionIds.length?await sb.from("course_lessons").select("*").in("section_id",sectionIds).order("sort_order"):{data:[],error:null};if(le)throw le;
    return json({...course,sections:(sections||[]).map((s:any)=>({...s,lessons:(lessons||[]).filter((l:any)=>l.section_id===s.id)}))});
  }
  if(resource==="academy" && !itemId && method==="POST"){
    await requireAcademyPermission(sb,"courses.create");
    const b=await parseBody(req),v:any={};
    for(const k of ["slug","title_ar","title_en"])v[k]=clean(b[k],k==="slug"?120:180,true);
    if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v.slug))fail(400,"Use a lowercase URL slug with letters, numbers and hyphens.");
    for(const k of ["subtitle_ar","subtitle_en"])v[k]=clean(b[k]??"",240);
    for(const k of ["description_ar","description_en"])v[k]=clean(b[k]??"",7000);
    v.category=clean(b.category??"general",80)||"general";
    v.level=["beginner","intermediate","advanced","all"].includes(b.level)?b.level:"all";
    v.access_type=["free","one_time","subscription"].includes(b.access_type)?b.access_type:"free";
    v.required_plan=["pro","elite"].includes(b.required_plan)?b.required_plan:"pro";
    v.price_minor=Number.isInteger(b.price_minor)&&b.price_minor>=0?b.price_minor:0;
    v.currency=/^[A-Z]{3}$/.test(String(b.currency||"JOD"))?String(b.currency||"JOD"):"JOD";
    v.estimated_minutes=Number.isInteger(b.estimated_minutes)&&b.estimated_minutes>=0?b.estimated_minutes:0;
    v.status=["draft","published","archived"].includes(b.status)?b.status:"draft";
    v.cover_image_url=clean(b.cover_image_url??"",1000);
    v.instructor_email=clean(b.instructor_email??"",254)||null;
    if(v.price_minor>0)await requireAcademyPermission(sb,"courses.price");
    if(v.status==="published"){await requireAcademyPermission(sb,"courses.publish");v.published_at=new Date().toISOString();}
    const {data,error}=await sb.from("courses").insert(v).select("id").single();
    if(error){if(error.code==="23505")fail(409,"This course slug is already used.");throw error;}
    await activity(sb,email,"created","course",data.id,"Created course: "+v.title_en);return json({id:data.id},201);
  }
  if(resource==="academy" && itemId && method==="PATCH"){
    await requireAcademyPermission(sb,"courses.edit");
    const b=await parseBody(req),v:any={};
    if("price_minor" in b)await requireAcademyPermission(sb,"courses.price");
    if(b.status==="published")await requireAcademyPermission(sb,"courses.publish");
    for(const k of ["slug","title_ar","title_en"])if(k in b){v[k]=clean(b[k],k==="slug"?120:180,true);if(k==="slug"&&!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v[k]))fail(400,"Invalid course slug.");}
    for(const k of ["subtitle_ar","subtitle_en"])if(k in b)v[k]=clean(b[k],240);
    for(const k of ["description_ar","description_en"])if(k in b)v[k]=clean(b[k],7000);
    if("category" in b)v.category=clean(b.category,80);
    if("level" in b){if(!["beginner","intermediate","advanced","all"].includes(b.level))fail(400,"Invalid course level.");v.level=b.level;}
    if("access_type" in b){if(!["free","one_time","subscription"].includes(b.access_type))fail(400,"Invalid access type.");v.access_type=b.access_type;}
    if("required_plan" in b){if(!["pro","elite"].includes(b.required_plan))fail(400,"Invalid membership tier.");v.required_plan=b.required_plan;}
    if("price_minor" in b){if(!Number.isInteger(b.price_minor)||b.price_minor<0)fail(400,"Invalid price.");v.price_minor=b.price_minor;}
    if("currency" in b){if(!/^[A-Z]{3}$/.test(b.currency))fail(400,"Invalid currency.");v.currency=b.currency;}
    if("estimated_minutes" in b){if(!Number.isInteger(b.estimated_minutes)||b.estimated_minutes<0)fail(400,"Invalid duration.");v.estimated_minutes=b.estimated_minutes;}
    if("status" in b){if(!["draft","published","archived"].includes(b.status))fail(400,"Invalid status.");v.status=b.status;if(b.status==="published")v.published_at=new Date().toISOString();}
    if("cover_image_url" in b)v.cover_image_url=clean(b.cover_image_url,1000);
    if("instructor_email" in b)v.instructor_email=clean(b.instructor_email,254)||null;
    v.updated_at=new Date().toISOString();
    const {error}=await sb.from("courses").update(v).eq("id",itemId);
    if(error){if(error.code==="23505")fail(409,"This course slug is already used.");throw error;}
    await activity(sb,email,"updated","course",itemId,"Updated course");return json({ok:true});
  }
  if(resource==="academy" && itemId && method==="DELETE"){
    await requireAcademyPermission(sb,"content.delete");
    const {error}=await sb.from("courses").delete().eq("id",itemId);if(error)throw error;
    await activity(sb,email,"deleted","course",itemId,"Deleted course");return json({ok:true});
  }
  if(resource==="academy-sections" && method==="POST"){
    await requireAcademyPermission(sb,"courses.edit");
    const b=await parseBody(req);
    const {data,error}=await sb.from("course_sections").insert({course_id:clean(b.course_id,64,true),title_ar:clean(b.title_ar,180,true),title_en:clean(b.title_en,180,true),description_ar:clean(b.description_ar??"",1500),description_en:clean(b.description_en??"",1500),sort_order:Number.isInteger(b.sort_order)?b.sort_order:0}).select("id").single();
    if(error)throw error;await activity(sb,email,"created","course_section",data.id,"Created course section");return json({id:data.id},201);
  }
  if(resource==="academy-sections" && itemId && method==="PATCH"){
    await requireAcademyPermission(sb,"courses.edit");
    const b=await parseBody(req),v:any={updated_at:new Date().toISOString()};
    for(const k of ["title_ar","title_en"])if(k in b)v[k]=clean(b[k],180,true);
    for(const k of ["description_ar","description_en"])if(k in b)v[k]=clean(b[k],1500);
    if("sort_order" in b){if(!Number.isInteger(b.sort_order))fail(400,"Invalid order.");v.sort_order=b.sort_order;}
    const {error}=await sb.from("course_sections").update(v).eq("id",itemId);if(error)throw error;
    await activity(sb,email,"updated","course_section",itemId,"Updated course section");return json({ok:true});
  }
  if(resource==="academy-sections" && itemId && method==="DELETE"){
    await requireAcademyPermission(sb,"content.delete");
    const {error}=await sb.from("course_sections").delete().eq("id",itemId);if(error)throw error;
    await activity(sb,email,"deleted","course_section",itemId,"Deleted course section");return json({ok:true});
  }
  if(resource==="academy-lessons" && method==="POST"){
    await requireAcademyPermission(sb,"lessons.create");
    const b=await parseBody(req),content=b.content&&typeof b.content==="object"&&!Array.isArray(b.content)?b.content:{};
    if(JSON.stringify(content).length>9000)fail(413,"Lesson content is too large.");
    if(b.status==="published")await requireAcademyPermission(sb,"lessons.publish");
    const {data,error}=await sb.from("course_lessons").insert({section_id:clean(b.section_id,64,true),title_ar:clean(b.title_ar,180,true),title_en:clean(b.title_en,180,true),summary_ar:clean(b.summary_ar??"",800),summary_en:clean(b.summary_en??"",800),lesson_type:["video","text","resource","quiz","assignment"].includes(b.lesson_type)?b.lesson_type:"text",content,is_preview:b.is_preview===true,duration_seconds:Number.isInteger(b.duration_seconds)&&b.duration_seconds>=0?b.duration_seconds:0,sort_order:Number.isInteger(b.sort_order)?b.sort_order:0,status:b.status==="published"?"published":"draft"}).select("id").single();
    if(error)throw error;await activity(sb,email,"created","course_lesson",data.id,"Created course lesson");return json({id:data.id},201);
  }
  if(resource==="academy-lessons" && itemId && method==="PATCH"){
    await requireAcademyPermission(sb,"lessons.edit");
    const b=await parseBody(req),v:any={updated_at:new Date().toISOString()};
    if(b.status==="published")await requireAcademyPermission(sb,"lessons.publish");
    for(const k of ["title_ar","title_en"])if(k in b)v[k]=clean(b[k],180,true);
    for(const k of ["summary_ar","summary_en"])if(k in b)v[k]=clean(b[k],800);
    if("lesson_type" in b){if(!["video","text","resource","quiz","assignment"].includes(b.lesson_type))fail(400,"Invalid lesson type.");v.lesson_type=b.lesson_type;}
    if("content" in b){if(!b.content||typeof b.content!=="object"||Array.isArray(b.content)||JSON.stringify(b.content).length>9000)fail(400,"Invalid lesson content.");v.content=b.content;}
    if("is_preview" in b)v.is_preview=b.is_preview===true;
    for(const k of ["duration_seconds","sort_order"])if(k in b){if(!Number.isInteger(b[k])||b[k]<0)fail(400,"Invalid lesson number.");v[k]=b[k];}
    if("status" in b){if(!["draft","published"].includes(b.status))fail(400,"Invalid lesson status.");v.status=b.status;}
    const {error}=await sb.from("course_lessons").update(v).eq("id",itemId);if(error)throw error;
    await activity(sb,email,"updated","course_lesson",itemId,"Updated course lesson");return json({ok:true});
  }
  if(resource==="academy-lessons" && itemId && method==="DELETE"){
    await requireAcademyPermission(sb,"content.delete");
    const {error}=await sb.from("course_lessons").delete().eq("id",itemId);if(error)throw error;
    await activity(sb,email,"deleted","course_lesson",itemId,"Deleted course lesson");return json({ok:true});
  }
  if(resource==="entitlements"&&!itemId&&method==="POST"){
    await requireAcademyPermission(sb,"students.grant");
    const b=await parseBody(req),studentEmail=clean(b.email,254,true).toLowerCase(),courseId=clean(b.course_id,64,true);
    let expiresAt:any=null;
    if(b.expires_at){const d=new Date(b.expires_at);if(Number.isNaN(d.getTime())||d<=new Date())fail(400,"Invalid expiry date.");expiresAt=d.toISOString();}
    const {data,error}=await sb.rpc("admin_grant_course_access",{p_email:studentEmail,p_course_id:courseId,p_expires_at:expiresAt});
    if(error){if(error.code==="P0002")fail(404,error.message);if(error.code==="42501")fail(403,"Your role cannot grant course access.");throw error;}
    await activity(sb,email,"granted","course_entitlement",String(data),"Granted manual course access to "+studentEmail);
    return json({id:data,ok:true},201);
  }
  if(resource==="community-reports"&&itemId&&method==="PATCH"){
    const b=await parseBody(req);
    if(!["reviewing","resolved","dismissed","open"].includes(b.status))fail(400,"Invalid report status.");
    const v:any={status:b.status};
    if(b.status==="resolved"||b.status==="dismissed"){v.resolved_at=new Date().toISOString();v.resolved_by=(await sb.auth.getUser()).data.user?.id||null;}
    else {v.resolved_at=null;v.resolved_by=null;}
    const {error}=await sb.from("community_reports").update(v).eq("id",itemId);
    if(error)throw error;
    await activity(sb,email,"moderated","community_report",itemId,"Updated community report status");
    return json({ok:true});
  }
  if(resource==="community"){
    const {data:role,error:roleError}=await sb.rpc("current_team_role");
    if(roleError)throw roleError;
    if(!["owner","founder","admin"].includes(role))fail(403,"Community moderation requires owner, founder or admin access.");
    if(method==="GET"){
      const [channels,posts,comments,reports]=await Promise.all([
        sb.from("community_channels").select("id,slug,name_ar,name_en").order("sort_order"),
        sb.from("community_posts").select("id,channel_id,user_id,body,created_at").is("deleted_at",null).order("created_at",{ascending:false}).limit(300),
        sb.from("community_comments").select("id,post_id,user_id,body,created_at").is("deleted_at",null).order("created_at",{ascending:false}).limit(500),
        sb.from("community_reports").select("id,reporter_id,post_id,comment_id,reason,status,created_at").order("created_at",{ascending:false}).limit(300)
      ]);
      for(const x of [channels,posts,comments,reports])if(x.error)throw x.error;
      return json({channels:channels.data||[],posts:posts.data||[],comments:comments.data||[],reports:reports.data||[]});
    }
    if(itemId&&method==="DELETE"){
      const {error}=await sb.from("community_posts").delete().eq("id",itemId);
      if(error)throw error;
      await activity(sb,email,"moderated","community_post",itemId,"Removed community post");
      return json({ok:true});
    }
  }
  fail(404,"API route not found.");
}

async function signedInClient(req: Request) {
  const auth=req.headers.get("Authorization")||"",token=auth.match(/^Bearer\s+(.+)$/i)?.[1];
  if(!token)fail(401,"Sign in to continue.");
  const sb=client(token),{data,error}=await sb.auth.getUser(token);
  if(error||!data.user)fail(401,"Your session is invalid or expired.");
  return {sb,user:data.user};
}
async function studentApi(req:Request,sb:any,user:any,parts:string[]) {
  const [resource,itemId]=parts;
  if(resource==="video-url"&&req.method==="POST"){
    const b=await parseBody(req),lessonId=clean(b.lesson_id,64,true);
    const {data:lesson,error:le}=await sb.from("course_lessons").select("id,section_id,content,is_preview,status").eq("id",lessonId).maybeSingle();
    if(le)throw le;if(!lesson||lesson.status!=="published")fail(404,"Lesson not found.");
    const {data:section,error:se}=await sb.from("course_sections").select("course_id").eq("id",lesson.section_id).single();
    if(se)throw se;
    const {data:course,error:ce}=await sb.from("courses").select("id,status").eq("id",section.course_id).single();
    if(ce)throw ce;if(course.status!=="published")fail(404,"Course not found.");
    if(!lesson.is_preview){
      const [enrollment,entitlement]=await Promise.all([
        sb.from("course_enrollments").select("id").eq("user_id",user.id).eq("course_id",course.id).in("status",["active","completed"]).maybeSingle(),
        sb.from("course_entitlements").select("id").eq("user_id",user.id).eq("course_id",course.id).eq("active",true).lte("starts_at",new Date().toISOString()).or("expires_at.is.null,expires_at.gt."+new Date().toISOString()).maybeSingle()
      ]);
      if(enrollment.error)throw enrollment.error;if(entitlement.error)throw entitlement.error;
      if(!enrollment.data&&!entitlement.data)fail(403,"Course access required.");
    }
    const path=lesson.content?.video_path;
    if(typeof path!=="string"||!path.startsWith("academy/")||path.includes(".."))fail(404,"Protected video not found.");
    const {data,error}=await serviceDb.storage.from("academy-videos").createSignedUrl(path,600);
    if(error)throw error;return json({url:data.signedUrl,expires_in:600});
  }
  if(resource==="reviews"&&req.method==="POST"){
    const b=await parseBody(req),name=clean(b.display_name,80,true),role=clean(b.role_label??"",100);
    const ar=clean(b.review_ar??"",1500),en=clean(b.review_en??"",1500),rating=Number(b.rating||5);
    if(!ar&&!en)fail(400,"Write a review first.");if(!Number.isInteger(rating)||rating<1||rating>5)fail(400,"Invalid rating.");
    const {data,error}=await sb.from("site_reviews").insert({user_id:user.id,display_name:name,role_label:role,review_ar:ar,review_en:en,rating,status:"pending"}).select("id").single();
    if(error){if(error.code==="23505")fail(409,"You already submitted a review.");throw error;}
    return json({id:data.id,status:"pending"},201);
  }
  if(resource==="overview"&&req.method==="GET"){
    const [enrollments,entitlements,progress]=await Promise.all([
      sb.from("course_enrollments").select("id,course_id,status,enrolled_at,completed_at").eq("user_id",user.id),
      sb.from("course_entitlements").select("course_id,source,expires_at").eq("user_id",user.id).eq("active",true).lte("starts_at",new Date().toISOString()),
      sb.from("lesson_progress").select("lesson_id,completed,last_position_seconds,updated_at").eq("user_id",user.id)
    ]);
    for(const x of [enrollments,entitlements,progress])if(x.error)throw x.error;
    const ids=[...new Set([...(enrollments.data||[]).map((x:any)=>x.course_id),...(entitlements.data||[]).filter((x:any)=>!x.expires_at||new Date(x.expires_at)>new Date()).map((x:any)=>x.course_id)])];
    if(!ids.length)return json({user:{id:user.id,email:user.email},courses:[],progress:progress.data||[]});
    const {data:courses,error}=await sb.from("courses").select("id,slug,title_ar,title_en,subtitle_ar,subtitle_en,description_ar,description_en,access_type,price_minor,currency,cover_image_url,estimated_minutes").in("id",ids).eq("status","published");
    if(error)throw error;
    const {data:sections,error:se}=await sb.from("course_sections").select("id,course_id,title_ar,title_en,sort_order").in("course_id",ids).order("sort_order");
    if(se)throw se;
    const sectionIds=(sections||[]).map((x:any)=>x.id);
    const {data:lessons,error:le}=sectionIds.length?await sb.from("course_lessons").select("id,section_id,title_ar,title_en,summary_ar,summary_en,lesson_type,content,is_preview,duration_seconds,sort_order").in("section_id",sectionIds).eq("status","published").order("sort_order"):{data:[],error:null};
    if(le)throw le;
    return json({user:{id:user.id,email:user.email},courses:(courses||[]).map((c:any)=>({...c,enrollment:(enrollments.data||[]).find((x:any)=>x.course_id===c.id)||null,entitlement:(entitlements.data||[]).find((x:any)=>x.course_id===c.id)||null,sections:(sections||[]).filter((x:any)=>x.course_id===c.id).map((sec:any)=>({...sec,lessons:(lessons||[]).filter((l:any)=>l.section_id===sec.id)}))})),progress:progress.data||[]});
  }
  if(resource==="enroll"&&req.method==="POST"){
    const b=await parseBody(req),courseId=clean(b.course_id,64,true);
    const {data:course,error}=await sb.from("courses").select("id,access_type,status").eq("id",courseId).maybeSingle();
    if(error)throw error;if(!course||course.status!=="published"||course.access_type!=="free")fail(403,"Only published free courses can be self-enrolled.");
    const {data,error:enrollError}=await sb.from("course_enrollments").insert({user_id:user.id,course_id:courseId,status:"active"}).select("id").single();
    if(enrollError&&enrollError.code!=="23505")throw enrollError;
    return json({ok:true,id:data?.id||null});
  }
  if(resource==="progress"&&req.method==="POST"){
    const b=await parseBody(req),lessonId=clean(b.lesson_id,64,true),position=Math.max(0,Math.min(86400,Math.floor(Number(b.last_position_seconds)||0))),completed=b.completed===true;
    const {data,error}=await sb.from("lesson_progress").upsert({user_id:user.id,lesson_id:lessonId,completed,last_position_seconds:position,completed_at:completed?new Date().toISOString():null,updated_at:new Date().toISOString()},{onConflict:"user_id,lesson_id"}).select("id,completed,last_position_seconds").single();
    if(error)throw error;return json(data);
  }
  fail(404,"Student route not found.");
}
async function communityApi(req:Request,sb:any,user:any,parts:string[]){
  const [resource,itemId]=parts;
  if(resource==="profile"&&req.method==="GET"){
    const {data,error}=await sb.from("community_profiles").select("user_id,display_name,avatar_url,bio,updated_at").eq("user_id",user.id).maybeSingle();
    if(error)throw error;if(data)return json(data);
    const name=String(user.user_metadata?.full_name||user.user_metadata?.name||user.email?.split("@")[0]||"Member").slice(0,60);
    const {data:created,error:ce}=await sb.from("community_profiles").upsert({user_id:user.id,display_name:name,avatar_url:user.user_metadata?.avatar_url||user.user_metadata?.picture||null}).select("user_id,display_name,avatar_url,bio,updated_at").single();
    if(ce)throw ce;return json(created);
  }
  if(resource==="profile"&&req.method==="PATCH"){
    const b=await parseBody(req),v:any={updated_at:new Date().toISOString()};
    if("display_name" in b)v.display_name=clean(b.display_name,60,true);
    if("bio" in b)v.bio=clean(b.bio,500);
    if("avatar_url" in b){const u=clean(b.avatar_url,1000);if(u&&!/^https:\/\//i.test(u))fail(400,"Avatar URL must use HTTPS.");v.avatar_url=u||null;}
    const {data,error}=await sb.from("community_profiles").upsert({user_id:user.id,...v}).select("user_id,display_name,avatar_url,bio,updated_at").single();
    if(error)throw error;return json(data);
  }
  if(resource==="users"&&req.method==="GET"){
    const {data,error}=await sb.from("community_profiles").select("user_id,display_name,avatar_url,bio").order("display_name").limit(200);
    if(error)throw error;return json(data||[]);
  }
  if(resource==="reactions"&&req.method==="POST"){
    const b=await parseBody(req),postId=clean(b.post_id,64,true),reaction=clean(b.reaction,20,true);
    if(!["like","love","insightful","helpful"].includes(reaction))fail(400,"Invalid reaction.");
    const {data:post,error:pe}=await sb.from("community_posts").select("id,user_id").eq("id",postId).is("deleted_at",null).maybeSingle();
    if(pe)throw pe;if(!post)fail(404,"Post not found.");
    const {data:existing,error:ee}=await sb.from("community_post_reactions").select("id").eq("post_id",postId).eq("user_id",user.id).eq("reaction",reaction).maybeSingle();
    if(ee)throw ee;
    if(existing){const {error}=await sb.from("community_post_reactions").delete().eq("id",existing.id);if(error)throw error;return json({active:false});}
    const {error}=await sb.from("community_post_reactions").insert({post_id:postId,user_id:user.id,reaction});if(error)throw error;
    if(post.user_id!==user.id)await serviceDb.from("community_notifications").insert({recipient_id:post.user_id,actor_id:user.id,kind:"reaction",entity_id:postId,body:"Someone reacted to your post."});
    return json({active:true},201);
  }
  if(resource==="messages"&&req.method==="GET"){
    const other=new URL(req.url).searchParams.get("with")||"";
    if(!/^[0-9a-f-]{36}$/i.test(other)||other===user.id)fail(400,"Choose a valid member.");
    const {data,error}=await sb.from("community_direct_messages").select("id,sender_id,recipient_id,body,read_at,created_at").or("and(sender_id.eq."+user.id+",recipient_id.eq."+other+"),and(sender_id.eq."+other+",recipient_id.eq."+user.id+")").is("deleted_at",null).order("created_at").limit(200);
    if(error)throw error;
    await sb.from("community_direct_messages").update({read_at:new Date().toISOString()}).eq("sender_id",other).eq("recipient_id",user.id).is("read_at",null);
    return json(data||[]);
  }
  if(resource==="messages"&&req.method==="POST"){
    const b=await parseBody(req),recipient=clean(b.recipient_id,64,true),body=clean(b.body,3000,true);
    if(recipient===user.id||!/^[0-9a-f-]{36}$/i.test(recipient))fail(400,"Invalid recipient.");
    const {data,error}=await sb.from("community_direct_messages").insert({sender_id:user.id,recipient_id:recipient,body}).select("id,sender_id,recipient_id,body,created_at").single();
    if(error){if(error.code==="42501")fail(403,"This member has blocked messages.");throw error;}
    await serviceDb.from("community_notifications").insert({recipient_id:recipient,actor_id:user.id,kind:"message",entity_id:data.id,body:"You received a new message."});
    return json(data,201);
  }
  if(resource==="notifications"&&req.method==="GET"){
    const {data,error}=await sb.from("community_notifications").select("id,actor_id,kind,entity_id,body,read_at,created_at").eq("recipient_id",user.id).order("created_at",{ascending:false}).limit(100);
    if(error)throw error;return json(data||[]);
  }
  if(resource==="notifications"&&itemId&&req.method==="PATCH"){
    const {error}=await sb.from("community_notifications").update({read_at:new Date().toISOString()}).eq("id",itemId).eq("recipient_id",user.id);
    if(error)throw error;return json({ok:true});
  }
  if(resource==="reports"&&req.method==="POST"){
    const b=await parseBody(req),reason=clean(b.reason,500,true),postId=b.post_id?clean(b.post_id,64,true):null,commentId=b.comment_id?clean(b.comment_id,64,true):null;
    if(Boolean(postId)===Boolean(commentId))fail(400,"Report exactly one post or comment.");
    const {data,error}=await sb.from("community_reports").insert({reporter_id:user.id,post_id:postId,comment_id:commentId,reason}).select("id").single();
    if(error)throw error;return json({ok:true,id:data.id},201);
  }
  if(resource==="blocks"&&req.method==="POST"){
    const b=await parseBody(req),blocked=clean(b.user_id,64,true);
    if(blocked===user.id||!/^[0-9a-f-]{36}$/i.test(blocked))fail(400,"Invalid member.");
    const {error}=await sb.from("community_blocks").upsert({blocker_id:user.id,blocked_id:blocked});
    if(error)throw error;return json({ok:true});
  }
  if(resource==="blocks"&&req.method==="DELETE"){
    const b=await parseBody(req),blocked=clean(b.user_id,64,true);
    const {error}=await sb.from("community_blocks").delete().eq("blocker_id",user.id).eq("blocked_id",blocked);
    if(error)throw error;return json({ok:true});
  }

  if(req.method==="GET"&&!resource){
    const [channels,posts,comments,profiles,reactions]=await Promise.all([
      sb.from("community_channels").select("id,slug,name_ar,name_en,description_ar,description_en,sort_order").eq("active",true).order("sort_order"),
      sb.from("community_posts").select("id,channel_id,user_id,body,created_at").is("deleted_at",null).order("created_at",{ascending:false}).limit(100),
      sb.from("community_comments").select("id,post_id,user_id,body,created_at").is("deleted_at",null).order("created_at").limit(300),
      sb.from("community_profiles").select("user_id,display_name,avatar_url").limit(300),
      sb.from("community_post_reactions").select("id,post_id,user_id,reaction").limit(1000)
    ]);
    for(const x of [channels,posts,comments,profiles,reactions])if(x.error)throw x.error;
    return json({channels:channels.data||[],posts:posts.data||[],comments:comments.data||[],profiles:profiles.data||[],reactions:reactions.data||[],user_id:user.id});
  }
  if(resource==="posts"&&req.method==="POST"){
    const b=await parseBody(req),body=clean(b.body,3000,true),channelId=clean(b.channel_id,64,true);
    const {data,error}=await sb.from("community_posts").insert({channel_id:channelId,user_id:user.id,body}).select("id,channel_id,user_id,body,created_at").single();
    if(error)throw error;return json(data,201);
  }
  if(resource==="comments"&&req.method==="POST"){
    const b=await parseBody(req),body=clean(b.body,1500,true),postId=clean(b.post_id,64,true);
    const {data,error}=await sb.from("community_comments").insert({post_id:postId,user_id:user.id,body}).select("id,post_id,user_id,body,created_at").single();
    if(error)throw error;
    const {data:post}=await sb.from("community_posts").select("user_id").eq("id",postId).maybeSingle();
    if(post&&post.user_id!==user.id)await serviceDb.from("community_notifications").insert({recipient_id:post.user_id,actor_id:user.id,kind:"comment",entity_id:postId,body:"Someone replied to your post."});
    return json(data,201);
  }
  fail(404,"Community route not found.");
}
Deno.serve(async (req: Request) => {
  const origin=req.headers.get("Origin");
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
  if(origin && origin!==ALLOWED_ORIGIN && !origin.startsWith("http://localhost:"))return json({error:"Origin not allowed."},403);
  try {
    const requestUrl=new URL(req.url);
    const segments=requestUrl.pathname.split("/").filter(Boolean);
    const functionIndex=segments.lastIndexOf("site-api");
    const routeSegments=functionIndex>=0?segments.slice(functionIndex+1):(segments[0]==="functions"&&segments[1]==="v1"?segments.slice(3):segments);
    const path=routeSegments.map(decodeURIComponent);
    if(path[0]==="google-calendar"&&path[1]==="callback"&&req.method==="GET")return await googleCalendarCallback(req,requestUrl);
    if(path[0]==="public"&&path[1]==="availability"&&req.method==="GET"){
      const date=requestUrl.searchParams.get("date")||"";
      if(!/^\\d{4}-\\d{2}-\\d{2}$/.test(date))fail(400,"Choose a valid date.");
      const parsed=new Date(date+"T00:00:00Z");
      if(Number.isNaN(parsed.getTime())||parsed.toISOString().slice(0,10)!==date||parsed.getUTCDay()===5)fail(400,"Choose a valid date.");
      const {data,error}=await client().from("bookings").select("booking_time").eq("booking_date",date).in("status",["new","confirmed"]);
      if(error)throw error;
      return json({date,bookedTimes:(data||[]).map((row:any)=>row.booking_time)});
    }
    if(path[0]==="public"&&path[1]==="reviews"&&req.method==="GET"){
      const {data,error}=await client().from("site_reviews").select("id,display_name,role_label,review_ar,review_en,rating,created_at").eq("status","approved").order("created_at",{ascending:false}).limit(50);
      if(error)throw error;return json(data||[]);
    }
    if(path[0]==="public"&&path[1]==="articles"&&req.method==="GET"){
      const {data,error}=await client().from("articles").select("id,slug,title_ar,title_en,excerpt_ar,excerpt_en,body_ar,body_en,published_at").eq("status","published").order("published_at",{ascending:false}).limit(100);
      if(error)throw error;
      return json(data||[]);
    }
    if(path[0]==="public"&&path[1]==="catalog"&&req.method==="GET"){
      const sb=client();
      const [s,p]=await Promise.all([sb.from("services").select("*").eq("active",true).order("sort_order"),sb.from("projects").select("*").eq("active",true).order("sort_order")]);
      if(s.error)throw s.error;if(p.error)throw p.error;return json({services:s.data||[],projects:p.data||[]});
    }
    if(path[0]==="public"&&path[1]==="academy"&&req.method==="GET"){
      const sb=client();
      const {data:courses,error}=await sb.from("courses").select("id,slug,title_ar,title_en,subtitle_ar,subtitle_en,description_ar,description_en,category,level,access_type,price_minor,currency,cover_image_url,estimated_minutes,published_at").eq("status","published").order("published_at",{ascending:false}).limit(200);
      if(error)throw error;
      const ids=(courses||[]).map((x:any)=>x.id);
      if(!ids.length)return json([]);
      const {data:sections,error:se}=await sb.from("course_sections").select("id,course_id,title_ar,title_en,description_ar,description_en,sort_order").in("course_id",ids).order("sort_order");
      if(se)throw se;
      const sectionIds=(sections||[]).map((x:any)=>x.id);
      const {data:lessons,error:le}=sectionIds.length?await sb.from("course_lessons").select("id,section_id,title_ar,title_en,summary_ar,summary_en,lesson_type,duration_seconds,is_preview,sort_order").in("section_id",sectionIds).eq("status","published").order("sort_order"):{data:[],error:null};
      if(le)throw le;
      return json((courses||[]).map((c:any)=>({...c,sections:(sections||[]).filter((s:any)=>s.course_id===c.id).map((s:any)=>({...s,lessons:(lessons||[]).filter((l:any)=>l.section_id===s.id)}))})));
    }
    if(path[0]==="student"){
      const {sb,user}=await signedInClient(req);
      return await studentApi(req,sb,user,path.slice(1));
    }
    if(path[0]==="community"){
      const {sb,user}=await signedInClient(req);
      return await communityApi(req,sb,user,path.slice(1));
    }
    if(path.length===1&&path[0]==="bookings"&&req.method==="POST")return await publicBooking(req,client());
    if(path[0]!=="admin")fail(404,"API route not found.");
    const {sb,email}=await adminClient(req);
    return await adminApi(req,sb,email,path.slice(1));
  } catch(e) {
    const status=Number((e as any)?.status)||500;
    if(status>=500)console.error("site-api error",e);
    return json({error:status>=500?"The request could not be completed.":(e as Error).message},status);
  }
});