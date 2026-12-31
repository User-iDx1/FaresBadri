import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const PAYPAL_CLIENT_ID = Deno.env.get("PAYPAL_CLIENT_ID") || "";
const PAYPAL_CLIENT_SECRET = Deno.env.get("PAYPAL_CLIENT_SECRET") || "";
const PAYPAL_ENV = (Deno.env.get("PAYPAL_ENV") || "sandbox").toLowerCase();
const API = PAYPAL_ENV === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";
const FX_JOD_PER_USD = 0.709;
const ORIGIN = "https://user-idx1.github.io";
const cors = { "Access-Control-Allow-Origin": ORIGIN, "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
const reply = (data: unknown, status=200) => new Response(JSON.stringify(data), {status,headers:{...cors,"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
const fail = (status:number,message:string):never => { throw Object.assign(new Error(message),{status}); };
const service = createClient(SUPABASE_URL,SERVICE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const userClient = (token:string) => createClient(SUPABASE_URL,ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{Authorization:"Bearer "+token}}});

async function paypalToken() {
  if(!PAYPAL_CLIENT_ID || !PAYPAL_CLIENT_SECRET) fail(503,"PayPal is not configured yet. Add PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET in Supabase Edge Function secrets.");
  const basic = btoa(PAYPAL_CLIENT_ID+":"+PAYPAL_CLIENT_SECRET);
  const r=await fetch(API+"/v1/oauth2/token",{method:"POST",headers:{Authorization:"Basic "+basic,"Content-Type":"application/x-www-form-urlencoded"},body:"grant_type=client_credentials"});
  const data=await r.json();
  if(!r.ok) throw new Error("PayPal authentication failed: "+(data.error_description||data.error||r.status));
  return data.access_token as string;
}
async function createOrder(user:any,body:any) {
  const courseId=String(body.course_id||"");
  if(!/^[0-9a-f-]{36}$/i.test(courseId)) fail(400,"Invalid course.");
  const {data:course,error}=await service.from("courses").select("id,slug,title_ar,title_en,access_type,price_minor,currency,status").eq("id",courseId).maybeSingle();
  if(error) throw error;
  if(!course||course.status!=="published") fail(404,"Course not found.");
  if(course.access_type!=="one_time") fail(400,"This checkout currently supports one-time purchases. Subscription setup requires a PayPal plan.");
  if(course.currency!=="JOD" || !Number.isInteger(course.price_minor) || course.price_minor<=0) fail(400,"Course must have a valid JOD price.");
  const jodAmount=course.price_minor/100;
  const usdAmount=Number((jodAmount/FX_JOD_PER_USD).toFixed(2));
  if(!Number.isFinite(usdAmount)||usdAmount<=0) fail(400,"Invalid payment amount.");
  const {data:tx,error:txError}=await service.from("payment_transactions").insert({
    user_id:user.id,course_id:course.id,status:"pending",jod_amount_minor:course.price_minor,
    usd_amount_cents:Math.round(usdAmount*100),fx_jod_per_usd:FX_JOD_PER_USD
  }).select("id").single();
  if(txError) throw txError;
  try {
    const token=await paypalToken();
    const returnUrl=ORIGIN+"/FaresBadri/learn/?payment=return";
    const cancelUrl=ORIGIN+"/FaresBadri/learn/?payment=cancel";
    const r=await fetch(API+"/v2/checkout/orders",{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json","PayPal-Request-Id":tx.id},body:JSON.stringify({
      intent:"CAPTURE",
      purchase_units:[{reference_id:course.id,custom_id:tx.id,description:(course.title_en||course.title_ar||"Online course").slice(0,127),amount:{currency_code:"USD",value:usdAmount.toFixed(2)}}],
      application_context:{brand_name:"Fares Badri Academy",landing_page:"LOGIN",user_action:"PAY_NOW",return_url:returnUrl,cancel_url:cancelUrl}
    })});
    const data=await r.json();
    if(!r.ok) throw new Error("PayPal order creation failed: "+JSON.stringify(data.details||data.message||data));
    const approve=data.links?.find((x:any)=>x.rel==="approve")?.href;
    if(!approve) throw new Error("PayPal approval link was not returned.");
    const {error:updateError}=await service.from("payment_transactions").update({paypal_order_id:data.id,status:"created",updated_at:new Date().toISOString()}).eq("id",tx.id);
    if(updateError) throw updateError;
    return {order_id:data.id,approval_url:approve,jod_amount:jodAmount,usd_amount:usdAmount,fx_jod_per_usd:FX_JOD_PER_USD,currency:"USD"};
  } catch(e) {
    await service.from("payment_transactions").update({status:"failed",updated_at:new Date().toISOString()}).eq("id",tx.id);
    throw e;
  }
}
async function captureOrder(user:any,body:any) {
  const orderId=String(body.order_id||"");
  if(!/^[A-Z0-9-]{8,80}$/i.test(orderId)) fail(400,"Invalid PayPal order.");
  const {data:tx,error}=await service.from("payment_transactions").select("*").eq("paypal_order_id",orderId).eq("user_id",user.id).maybeSingle();
  if(error) throw error;
  if(!tx) fail(404,"Payment order not found.");
  if(tx.status==="paid"){
    const {data:existing,error:existingError}=await service.from("course_entitlements").select("id").eq("user_id",user.id).eq("course_id",tx.course_id).eq("active",true).limit(1).maybeSingle();
    if(existingError)throw existingError;
    if(!existing){const {error:entError}=await service.from("course_entitlements").insert({user_id:user.id,course_id:tx.course_id,source:"paypal",source_ref:orderId,active:true,starts_at:tx.paid_at||new Date().toISOString()});if(entError)throw entError;}
    const {error:enrollError}=await service.from("course_enrollments").upsert({user_id:user.id,course_id:tx.course_id,status:"active",enrolled_at:tx.paid_at||new Date().toISOString()},{onConflict:"user_id,course_id"});
    if(enrollError)throw enrollError;
    return {ok:true,already_paid:true,course_id:tx.course_id};
  }
  if(!["created","approved"].includes(tx.status)) fail(409,"This payment cannot be captured.");
  const token=await paypalToken();
  const detailResponse=await fetch(API+"/v2/checkout/orders/"+encodeURIComponent(orderId),{headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"}});
  const detail=await detailResponse.json();
  if(!detailResponse.ok) throw new Error("PayPal order lookup failed: "+JSON.stringify(detail.details||detail.message||detail));
  let data=detail;
  if(detail.status!=="COMPLETED"){
    if(detail.status!=="APPROVED")fail(409,"PayPal order has not been approved yet.");
    const r=await fetch(API+"/v2/checkout/orders/"+encodeURIComponent(orderId)+"/capture",{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json","PayPal-Request-Id":"capture-"+tx.id}});
    data=await r.json();
    if(!r.ok) throw new Error("PayPal capture failed: "+JSON.stringify(data.details||data.message||data));
  }
  const unit=data.purchase_units?.[0],capture=unit?.payments?.captures?.[0];
  const expected=(tx.usd_amount_cents/100).toFixed(2);
  if(data.status!=="COMPLETED" || unit?.custom_id!==tx.id || capture?.status!=="COMPLETED" || capture?.amount?.currency_code!=="USD" || capture?.amount?.value!==expected) {
    await service.from("payment_transactions").update({status:"failed",raw_capture:data,updated_at:new Date().toISOString()}).eq("id",tx.id);
    fail(409,"PayPal did not confirm the expected completed amount. Course access was not granted.");
  }
  const paidAt=new Date().toISOString();
  const {error:updateError}=await service.from("payment_transactions").update({status:"paid",paypal_capture_id:capture.id,payer_email:data.payer?.email_address||null,raw_capture:data,paid_at:paidAt,updated_at:paidAt}).eq("id",tx.id).neq("status","paid");
  if(updateError) throw updateError;
  const {data:existing,error:existingError}=await service.from("course_entitlements").select("id").eq("user_id",user.id).eq("course_id",tx.course_id).eq("active",true).limit(1).maybeSingle();
  if(existingError) throw existingError;
  if(!existing) {
    const {error:entError}=await service.from("course_entitlements").insert({user_id:user.id,course_id:tx.course_id,source:"paypal",source_ref:orderId,active:true,starts_at:paidAt});
    if(entError) throw entError;
  }
  const {error:enrollError}=await service.from("course_enrollments").upsert({user_id:user.id,course_id:tx.course_id,status:"active",enrolled_at:paidAt},{onConflict:"user_id,course_id"});
  if(enrollError) throw enrollError;
  return {ok:true,course_id:tx.course_id,paid:true};
}

Deno.serve(async(req:Request)=>{
  if(req.method==="OPTIONS") return new Response(null,{status:204,headers:cors});
  const origin=req.headers.get("Origin");
  if(origin && origin!==ORIGIN && !origin.startsWith("http://localhost:")) return reply({error:"Origin not allowed."},403);
  try {
    if(req.method!=="POST") fail(405,"Method not allowed.");
    const auth=req.headers.get("Authorization")||"",token=auth.match(/^Bearer\s+(.+)$/i)?.[1];
    if(!token) fail(401,"Sign in to continue.");
    const sb=userClient(token),{data,error}=await sb.auth.getUser(token);
    if(error||!data.user) fail(401,"Your session is invalid or expired.");
    const raw=await req.text();if(raw.length>8000)fail(413,"Request too large.");
    let body:any;try{body=JSON.parse(raw);}catch{fail(400,"Invalid JSON.");}
    const path=new URL(req.url).pathname.split("/").filter(Boolean).pop();
    if(path==="create") return reply(await createOrder(data.user,body));
    if(path==="capture") return reply(await captureOrder(data.user,body));
    fail(404,"Route not found.");
  } catch(e) {
    const status=Number((e as any)?.status)||500;
    if(status>=500) console.error("paypal-checkout error",e);
    return reply({error:status>=500?"Payment service could not complete the request.":(e as Error).message},status);
  }
});
