import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ORIGIN = "https://user-idx1.github.io";
const cors = {
  "Access-Control-Allow-Origin": ORIGIN,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
  "Vary": "Origin",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...cors, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }
});
const fail = (status: number, message: string): never => { throw Object.assign(new Error(message), { status }); };
const service = createClient(SUPABASE_URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
const userClient = (token: string) => createClient(SUPABASE_URL, ANON, {
  auth: { persistSession: false, autoRefreshToken: false },
  global: { headers: { Authorization: "Bearer " + token } },
});
async function signedUser(req: Request) {
  const token = (req.headers.get("Authorization") || "").match(/^Bearer\s+(.+)$/i)?.[1];
  if (typeof token !== "string" || !token) return fail(401, "Sign in to continue.");
  const sb = userClient(token);
  const { data, error } = await sb.auth.getUser(token);
  if (error || !data.user) return fail(401, "Your session is invalid or expired.");
  return { user: data.user!, sb };
}
async function admin(req: Request) {
  const ctx = await signedUser(req);
  const { data: role, error } = await ctx.sb.rpc("current_team_role");
  if (error || !["owner", "founder", "admin"].includes(String(role || ""))) {
    fail(403, "Owner, founder, or admin permission required.");
  }
  return ctx;
}
async function body(req: Request): Promise<Record<string, unknown>> {
  const raw = await req.text();
  if (raw.length > 12000) fail(413, "Request too large.");
  try {
    const value = JSON.parse(raw);
    if (!value || Array.isArray(value) || typeof value !== "object") throw new Error();
    return value as Record<string, unknown>;
  } catch { return fail(400, "Invalid JSON body."); }
}
function cleanFeatures(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > 20) return fail(400, "Features must be a list of up to 20 items.");
  const list = value as unknown[];
  return list.map((x: unknown) => {
    if (typeof x !== "string") return fail(400, "Invalid feature.");
    const v = x.trim();
    if (!v || v.length > 180) return fail(400, "Invalid feature length.");
    return v;
  });
}
async function syncRoomAccess(userId: string, tier: string, staffAccess = false) {
  const rank = tier === "elite" ? 2 : tier === "pro" ? 1 : 0;
  const { data: rooms, error: roomError } = await service.from("portal_rooms")
    .select("id,required_plan").eq("is_active", true);
  if (roomError) throw roomError;
  const allowed = (rooms || []).filter((room: any) =>
    staffAccess || room.required_plan === "free" ||
    (rank >= 1 && room.required_plan === "pro") ||
    (rank >= 2 && room.required_plan === "elite")
  );
  const allowedIds = new Set(allowed.map((room: any) => room.id));
  const { data: existing, error: memberError } = await service.from("portal_room_members")
    .select("room_id,access_source").eq("user_id", userId);
  if (memberError) throw memberError;
  const existingIds = new Set((existing || []).map((row: any) => row.room_id));
  const grants = allowed.filter((room: any) => !existingIds.has(room.id)).map((room: any) => ({
    room_id: room.id, user_id: userId, member_role: "member", access_source: "membership"
  }));
  if (grants.length) {
    const { error } = await service.from("portal_room_members").insert(grants);
    if (error) throw error;
  }
  const stale = (existing || []).filter((row: any) =>
    row.access_source === "membership" && !allowedIds.has(row.room_id)
  ).map((row: any) => row.room_id);
  if (stale.length) {
    const { error } = await service.from("portal_room_members").delete()
      .eq("user_id", userId).eq("access_source", "membership").in("room_id", stale);
    if (error) throw error;
  }
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const origin = req.headers.get("Origin");
  if (origin && origin !== ORIGIN) return json({ error: "Origin not allowed." }, 403);
  try {
    const path = new URL(req.url).pathname.replace(/^.*\/membership-api\/?/, "").replace(/\/$/, "");
    if (req.method === "GET" && path === "admin/plans") {
      await admin(req);
      const { data, error } = await service.from("membership_plans").select("*").order("sort_order");
      if (error) throw error;
      return json(data || []);
    }
    if (req.method === "GET" && path === "plans") {
      const { data, error } = await service.from("membership_plans")
        .select("id,name,tagline,price_minor,currency,billing_interval,trial_days,features,sort_order")
        .eq("is_active", true).order("sort_order");
      if (error) throw error;
      return json(data || []);
    }
    if (req.method === "GET" && path === "me") {
      const { user, sb } = await signedUser(req);
      const now = new Date().toISOString();
      const [{ data: subscriptions, error: subError }, { data: trials, error: trialError }] = await Promise.all([
        service.from("membership_subscriptions").select("id,plan_id,status,starts_at,ends_at,provider").eq("user_id", user.id).in("status", ["trialing","active","pending"]).or("ends_at.is.null,ends_at.gt." + now).order("created_at", { ascending: false }).limit(10),
        service.from("membership_trial_claims").select("plan_id,started_at,ends_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(10)
      ]);
      if (subError) throw subError;
      if (trialError) throw trialError;
      const tier = (subscriptions || []).some((row: any) => row.plan_id === "elite") ? "elite"
        : (subscriptions || []).some((row: any) => row.plan_id === "pro") ? "pro" : "free";
      const { data: teamRole } = await sb.rpc("current_team_role");
      const staffAccess = ["owner","founder","admin","moderator"].includes(String(teamRole || ""));
      await syncRoomAccess(user.id, tier, staffAccess);
      return json({ subscriptions: subscriptions || [], trials: trials || [], tier, now });
    }
    if (req.method === "POST" && path === "trial/start") {
      const { user } = await signedUser(req);
      const input = await body(req);
      const planId = String(input.plan_id || "");
      if (!/^[a-z0-9-]{2,40}$/.test(planId)) return fail(400, "Invalid plan.");
      const { data: currentSubs, error: currentSubsError } = await service.from("membership_subscriptions")
        .select("id").eq("user_id", user.id).in("status", ["trialing","active"])
        .or("ends_at.is.null,ends_at.gt." + new Date().toISOString()).limit(1);
      if (currentSubsError) throw currentSubsError;
      if ((currentSubs || []).length) return fail(409, "An active membership already exists for this account.");
      const { data: plan, error: planError } = await service.from("membership_plans")
        .select("id,trial_days,is_active").eq("id", planId).maybeSingle();
      if (planError) throw planError;
      if (!plan || !plan.is_active || !plan.trial_days) return fail(400, "This plan does not offer a free trial.");
      const { data: existing, error: existingError } = await service.from("membership_trial_claims")
        .select("id").eq("user_id", user.id).eq("plan_id", planId).maybeSingle();
      if (existingError) throw existingError;
      if (existing) fail(409, "This account has already used its trial for this plan.");
      const started = new Date();
      const ends = new Date(started.getTime() + Number(plan.trial_days) * 86400000);
      const { data: subscription, error: subError } = await service.from("membership_subscriptions")
        .insert({ user_id: user.id, plan_id: planId, status: "trialing", starts_at: started.toISOString(), ends_at: ends.toISOString(), provider: "manual" })
        .select("id,plan_id,status,starts_at,ends_at").single();
      if (subError) {
        if (subError.code === "23505") fail(409, "A trial has already been activated for this account.");
        throw subError;
      }
      const { error: claimError } = await service.from("membership_trial_claims")
        .insert({ user_id: user.id, plan_id: planId, subscription_id: subscription.id, started_at: started.toISOString(), ends_at: ends.toISOString() });
      if (claimError) {
        await service.from("membership_subscriptions").update({ status: "cancelled", updated_at: new Date().toISOString() }).eq("id", subscription.id);
        if (claimError.code === "23505") fail(409, "This account has already used its trial for this plan.");
        throw claimError;
      }
      const planRank = planId === "elite" ? 2 : 1;
      const { data: tierCourses, error: courseError } = await service.from("courses")
        .select("id,required_plan").eq("status", "published").eq("access_type", "subscription");
      if (courseError) throw courseError;
      const eligible = (tierCourses || []).filter((course: any) =>
        course.required_plan === "pro" || (planRank >= 2 && course.required_plan === "elite")
      );
      if (eligible.length) {
        const ids = eligible.map((course: any) => course.id);
        const { data: existingEntitlements, error: entitlementReadError } = await service.from("course_entitlements")
          .select("course_id").eq("user_id", user.id).eq("active", true).or("expires_at.is.null,expires_at.gt." + started.toISOString()).in("course_id", ids);
        if (entitlementReadError) throw entitlementReadError;
        const already = new Set((existingEntitlements || []).map((row: any) => row.course_id));
        const grants = eligible.filter((course: any) => !already.has(course.id)).map((course: any) => ({
          user_id: user.id, course_id: course.id, source: "subscription", source_ref: subscription.id,
          active: true, starts_at: started.toISOString(), expires_at: ends.toISOString()
        }));
        if (grants.length) {
          const { error: grantError } = await service.from("course_entitlements").insert(grants);
          if (grantError) throw grantError;
          const enrollments = grants.map((grant: any) => ({
            user_id: user.id, course_id: grant.course_id, status: "active", enrolled_at: started.toISOString()
          }));
          const { error: enrollmentError } = await service.from("course_enrollments")
            .upsert(enrollments, { onConflict: "user_id,course_id" });
          if (enrollmentError) throw enrollmentError;
        }
      }
      await syncRoomAccess(user.id, planId);
      return json({ ok: true, subscription, message: "Your free trial is active." }, 201);
    }
    if (req.method === "POST" && path === "admin/plans") {
      await admin(req);
      const input = await body(req);
      const id = String(input.id || "");
      const name = String(input.name || "").trim();
      const tagline = String(input.tagline || "").trim();
      const price = input.price_minor === null || input.price_minor === "" ? null : Number(input.price_minor);
      const trial = Number(input.trial_days ?? 0);
      const interval = String(input.billing_interval || "month");
      if (!/^[a-z0-9-]{2,40}$/.test(id) || name.length < 2 || name.length > 80) fail(400, "Invalid plan identity.");
      if (price !== null && (!Number.isInteger(price) || price < 0 || price > 100000000)) fail(400, "Invalid price.");
      if (!Number.isInteger(trial) || trial < 0 || trial > 30 || !["none","month","year"].includes(interval)) fail(400, "Invalid plan settings.");
      const features = cleanFeatures(input.features);
      const { data, error } = await service.from("membership_plans").upsert({
        id, name, tagline, price_minor: price, currency: "JOD", billing_interval: interval,
        trial_days: trial, features, is_active: input.is_active !== false,
        sort_order: Number.isInteger(input.sort_order) ? input.sort_order : 50, updated_at: new Date().toISOString()
      }).select().single();
      if (error) throw error;
      return json(data, 201);
    }
    if (req.method === "PATCH" && path.startsWith("admin/plans/")) {
      await admin(req);
      const id = path.slice("admin/plans/".length);
      if (!/^[a-z0-9-]{2,40}$/.test(id)) fail(400, "Invalid plan.");
      const input = await body(req);
      const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (input.name !== undefined) {
        const name = String(input.name).trim();
        if (name.length < 2 || name.length > 80) fail(400, "Invalid name.");
        patch.name = name;
      }
      if (input.tagline !== undefined) patch.tagline = String(input.tagline).slice(0, 180);
      if (input.price_minor !== undefined) {
        const v = input.price_minor === null ? null : Number(input.price_minor);
        if (v !== null && (!Number.isInteger(v) || v < 0 || v > 100000000)) fail(400, "Invalid price.");
        patch.price_minor = v;
      }
      if (input.trial_days !== undefined) {
        const v = Number(input.trial_days);
        if (!Number.isInteger(v) || v < 0 || v > 30) fail(400, "Invalid trial duration.");
        patch.trial_days = v;
      }
      if (input.billing_interval !== undefined) {
        if (!["none","month","year"].includes(String(input.billing_interval))) fail(400, "Invalid billing interval.");
        patch.billing_interval = input.billing_interval;
      }
      if (input.features !== undefined) patch.features = cleanFeatures(input.features);
      if (input.is_active !== undefined) patch.is_active = input.is_active === true;
      const { data, error } = await service.from("membership_plans").update(patch).eq("id", id).select().single();
      if (error) throw error;
      return json(data);
    }
    return json({ error: "Not found." }, 404);
  } catch (error) {
    const status = Number((error as { status?: number })?.status) || 500;
    return json({ error: status === 500 ? "The membership request could not be completed." : (error as Error).message }, status);
  }
});
