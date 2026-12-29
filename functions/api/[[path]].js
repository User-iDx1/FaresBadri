const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "x-frame-options": "DENY",
      "content-security-policy": "default-src 'none'; frame-ancestors 'none'",
      "referrer-policy": "strict-origin-when-cross-origin"
    }
  });

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const fail = (status, message) => {
  throw new HttpError(status, message);
};

const now = () => new Date().toISOString();
const id = () => crypto.randomUUID();
const validDate = value => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};
const followUpMessage = (name, date, time, language) => language === "en"
  ? `Hi ${name}, I received your appointment request for ${date} at ${time}. I will review the details and contact you to confirm. Fares`
  : `مرحباً ${name}، وصلني طلبك لموعد ${date} الساعة ${time}. سأراجع التفاصيل وأتواصل معك لتأكيد الموعد. فارس`;

function text(value, field, max, required = false) {
  if (typeof value !== "string") fail(400, `${field} must be text.`);
  const result = value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim();
  if ((required && !result) || result.length > max) fail(400, `Invalid ${field}.`);
  return result;
}

async function body(request) {
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 16000) fail(413, "Request is too large.");
  const reader = request.body?.getReader();
  if (!reader) fail(400, "Request body is required.");
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > 16000) {
        await reader.cancel();
        fail(413, "Request is too large.");
      }
      chunks.push(value);
    }
  } catch (error) {
    if (error instanceof HttpError) throw error;
    fail(400, "Invalid JSON request.");
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  let value;
  try { value = JSON.parse(new TextDecoder().decode(bytes)); }
  catch { fail(400, "Invalid JSON request."); }
  if (!value || Array.isArray(value) || typeof value !== "object") fail(400, "Invalid request body.");
  return value;
}

function sameOrigin(request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    fail(403, "Cross-origin requests are not allowed.");
  }
}

async function identity(request, env) {
  const token = request.headers.get("cf-access-jwt-assertion");
  if (!token || token.length > 8192 || !env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD || !env.ADMIN_EMAIL) {
    fail(401, "Sign in with the authorized admin account.");
  }
  let claims;
  try {
    claims = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
  } catch {
    fail(401, "Invalid access token.");
  }
  const teamDomain = env.ACCESS_TEAM_DOMAIN.replace(/^https:\/\//, "").replace(/\/$/, "");
  if (!/^[a-z0-9.-]+$/i.test(teamDomain)) fail(503, "Admin access is not configured correctly.");
  const issuer = `https://${teamDomain}`;
  const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (claims.iss !== issuer || !audience.includes(env.ACCESS_AUD) ||
      typeof claims.exp !== "number" || claims.exp <= Date.now() / 1000) {
    fail(401, "Invalid or expired access token.");
  }
  let verified;
  try {
    const response = await fetch(`${issuer}/cdn-cgi/access/get-identity`, {
      headers: { "cf-access-jwt-assertion": token },
      redirect: "error",
      signal: AbortSignal.timeout(5000)
    });
    if (!response.ok) fail(401, "Admin access could not be verified.");
    verified = await response.json();
  } catch (error) {
    if (error instanceof HttpError) throw error;
    fail(503, "Admin identity verification is temporarily unavailable.");
  }
  if (typeof verified.email !== "string" ||
      verified.email.toLowerCase() !== env.ADMIN_EMAIL.toLowerCase()) {
    fail(403, "This account is not authorized to use the admin dashboard.");
  }
  return verified.email.toLowerCase();
}

async function recordActivity(db, actor, action, entity, entityId, summary) {
  await db.prepare(
    "INSERT INTO activity (id, actor, action, entity, entity_id, summary, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).bind(id(), actor, action, entity, entityId, summary, now()).run();
}

async function getList(db, table) {
  const allowed = {
    services: "SELECT * FROM services ORDER BY sort_order, created_at",
    projects: "SELECT * FROM projects ORDER BY sort_order, created_at"
  };
  return (await db.prepare(allowed[table]).all()).results;
}

function validateCatalog(input, kind) {
  const serviceFields = {
    icon: ["icon", 12], name_en: ["name_en", 100, true], name_ar: ["name_ar", 100, true],
    summary_en: ["summary_en", 500], summary_ar: ["summary_ar", 500],
    deliverables_en: ["deliverables_en", 1000], deliverables_ar: ["deliverables_ar", 1000],
    audience_en: ["audience_en", 500], audience_ar: ["audience_ar", 500],
    price_en: ["price_en", 100], price_ar: ["price_ar", 100],
    price_note_en: ["price_note_en", 500], price_note_ar: ["price_note_ar", 500]
  };
  const projectFields = {
    title: ["title", 120, true], category: ["category", 40, true], status: ["status", 40, true],
    description: ["description", 1000], description_ar: ["description_ar", 1000],
    features: ["features", 1000], features_ar: ["features_ar", 1000], tools: ["tools", 200]
  };
  const fields = kind === "services" ? serviceFields : projectFields;
  const values = {};
  for (const [key, [field, max, required]] of Object.entries(fields)) {
    if (key in input) values[key] = text(input[key], field, max, required);
  }
  if ("active" in input) {
    if (typeof input.active !== "boolean") fail(400, "active must be true or false.");
    values.active = Number(input.active);
  }
  if ("sort_order" in input) {
    if (!Number.isInteger(input.sort_order) || input.sort_order < 0 || input.sort_order > 10000) {
      fail(400, "Invalid sort order.");
    }
    values.sort_order = input.sort_order;
  }
  if (kind === "projects") {
    if ("category" in values && !["Games","E-commerce","Applications"].includes(values.category)) fail(400, "Invalid project category.");
    if ("status" in values && !["Concept","In development","Live","Archived"].includes(values.status)) fail(400, "Invalid project status.");
  }
  return values;
}

async function listBookings(db) {
  return (await db.prepare(
    `SELECT b.*, p.name AS person_name, p.contact AS person_contact
     FROM bookings b JOIN people p ON p.id = b.person_id
     ORDER BY b.booking_date DESC, b.booking_time DESC LIMIT 300`
  ).all()).results;
}

async function adminRequest(request, env, actor, parts) {
  const db = env.DB;
  const method = request.method;
  const resource = parts[0];
  const itemId = parts[1];

  if (method !== "GET") sameOrigin(request);

  if (resource === "summary" && method === "GET") {
    const [people, bookings, pending, upcoming, recent] = await Promise.all([
      db.prepare("SELECT COUNT(*) AS count FROM people").first(),
      db.prepare("SELECT COUNT(*) AS count FROM bookings").first(),
      db.prepare("SELECT COUNT(*) AS count FROM notifications WHERE status = 'pending'").first(),
      db.prepare("SELECT COUNT(*) AS count FROM bookings WHERE booking_date >= date('now') AND status IN ('new','confirmed')").first(),
      db.prepare("SELECT id, actor, action, entity, entity_id, summary, created_at FROM activity ORDER BY created_at DESC LIMIT 8").all()
    ]);
    return json({ people: people.count, bookings: bookings.count, pending: pending.count, upcoming: upcoming.count, activity: recent.results });
  }

  if (resource === "bookings") {
    if (!itemId && method === "GET") return json(await listBookings(db));
    if (!itemId && method === "POST") {
      const input = await body(request);
      const personId = text(input.person_id, "person", 36, true);
      const person = await db.prepare("SELECT id, name FROM people WHERE id = ?").bind(personId).first();
      if (!person) fail(404, "Choose an existing customer first.");
      const bookingDate = text(input.booking_date, "date", 10, true);
      if (!validDate(bookingDate)) fail(400, "Invalid booking date.");
      const bookingTime = text(input.booking_time, "time", 5, true);
      if (!["10:00","12:00","14:00","16:00","18:00","20:00"].includes(bookingTime)) fail(400, "Invalid booking time.");
      const topics = input.topics;
      const allowedTopics = ["Website development","Online store","Web application","Mobile application","AI integration","Game development","Video editing","Content creation","UI/UX design","Brand identity","Digital consulting","Technical support","Partnership","Other"];
      if (!Array.isArray(topics) || topics.length < 1 || topics.length > 14 ||
          topics.some(topic => !allowedTopics.includes(topic)) || new Set(topics).size !== topics.length) fail(400, "Choose one or more valid topics.");
      const meeting = text(input.meeting_method, "meeting method", 30, true);
      if (!["Google Meet","Zoom","Phone call","Written message"].includes(meeting)) fail(400, "Invalid meeting method.");
      const status = input.status || "new";
      if (!["new","confirmed","completed","cancelled"].includes(status)) fail(400, "Invalid booking status.");
      const budget = text(input.budget ?? "", "budget", 100);
      const details = text(input.details, "details", 1200, true);
      if (status === "confirmed") {
        const conflict = await db.prepare(
          "SELECT id FROM bookings WHERE booking_date = ? AND booking_time = ? AND status = 'confirmed' LIMIT 1"
        ).bind(bookingDate, bookingTime).first();
        if (conflict) fail(409, "That time already has a confirmed booking.");
      }
      const bookingId = id(), notificationId = id(), stamp = now();
      const notificationText = `مرحباً ${person.name}، تم تسجيل موعدك بتاريخ ${bookingDate} الساعة ${bookingTime}. إذا احتجت أي تعديل، أرسل لي رسالة. فارس`;
      await db.batch([
        db.prepare(
          `INSERT INTO bookings (id, person_id, booking_date, booking_time, topics_json, meeting_method, budget, details, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(bookingId, personId, bookingDate, bookingTime, JSON.stringify(topics), meeting, budget, details, status, stamp, stamp),
        db.prepare(
          "INSERT INTO notifications (id, booking_id, message, status, created_at) VALUES (?, ?, ?, 'pending', ?)"
        ).bind(notificationId, bookingId, notificationText, stamp),
        db.prepare(
          "INSERT INTO activity (id, actor, action, entity, entity_id, summary, created_at) VALUES (?, ?, 'created', 'booking', ?, 'Added a booking from the admin dashboard', ?)"
        ).bind(id(), actor, bookingId, stamp)
      ]);
      return json({ id: bookingId }, 201);
    }
    if (!itemId) fail(405, "Method not allowed.");
    if (method === "PATCH") {
      const input = await body(request);
      const fields = {};
      if ("status" in input) {
        if (!["new", "confirmed", "completed", "cancelled"].includes(input.status)) fail(400, "Invalid booking status.");
        fields.status = input.status;
      }
      if ("booking_date" in input) {
        fields.booking_date = text(input.booking_date, "date", 10, true);
        if (!validDate(fields.booking_date)) fail(400, "Invalid booking date.");
      }
      if ("booking_time" in input) {
        fields.booking_time = text(input.booking_time, "time", 5, true);
        if (!["10:00","12:00","14:00","16:00","18:00","20:00"].includes(fields.booking_time)) fail(400, "Invalid booking time.");
      }
      if ("meeting_method" in input) {
        fields.meeting_method = text(input.meeting_method, "meeting method", 30, true);
        if (!["Google Meet","Zoom","Phone call","Written message"].includes(fields.meeting_method)) fail(400, "Invalid meeting method.");
      }
      if ("budget" in input) fields.budget = text(input.budget, "budget", 100);
      if ("details" in input) fields.details = text(input.details, "details", 1200, true);
      if ("topics" in input) {
        if (!Array.isArray(input.topics) || input.topics.length < 1 || input.topics.length > 14 ||
            input.topics.some(value => typeof value !== "string" || value.length > 60)) fail(400, "Invalid topics.");
        fields.topics_json = JSON.stringify(input.topics);
      }
      if (!Object.keys(fields).length) fail(400, "No editable booking fields supplied.");
      const current = await db.prepare(
        `SELECT b.booking_date, b.booking_time, b.status, p.name AS person_name
         FROM bookings b JOIN people p ON p.id = b.person_id WHERE b.id = ?`
      ).bind(itemId).first();
      if (!current) fail(404, "Booking not found.");
      const nextDate = fields.booking_date || current.booking_date;
      const nextTime = fields.booking_time || current.booking_time;
      const nextStatus = fields.status || current.status;
      if (nextStatus === "confirmed") {
        const conflict = await db.prepare(
          "SELECT id FROM bookings WHERE id != ? AND booking_date = ? AND booking_time = ? AND status = 'confirmed' LIMIT 1"
        ).bind(itemId, nextDate, nextTime).first();
        if (conflict) fail(409, "That time already has a confirmed booking.");
      }
      fields.updated_at = now();
      const assignments = Object.keys(fields).map(key => `${key} = ?`).join(", ");
      const result = await db.prepare(`UPDATE bookings SET ${assignments} WHERE id = ?`)
        .bind(...Object.values(fields), itemId).run();
      if (!result.meta.changes) fail(404, "Booking not found.");
      const pendingNotification = await db.prepare(
        "SELECT id, language FROM notifications WHERE booking_id = ? AND status = 'pending' LIMIT 1"
      ).bind(itemId).first();
      if (pendingNotification) {
        await db.prepare("UPDATE notifications SET message = ? WHERE id = ?")
          .bind(followUpMessage(current.person_name, nextDate, nextTime, pendingNotification.language), pendingNotification.id).run();
      }
      await recordActivity(db, actor, "updated", "booking", itemId, "Updated booking details or status");
      return json({ ok: true });
    }
    if (method === "DELETE") {
      const result = await db.prepare("DELETE FROM bookings WHERE id = ?").bind(itemId).run();
      if (!result.meta.changes) fail(404, "Booking not found.");
      await recordActivity(db, actor, "deleted", "booking", itemId, "Deleted a booking");
      return json({ ok: true });
    }
  }

  if (resource === "people") {
    if (!itemId && method === "GET") {
      return json((await db.prepare(
        `SELECT p.*, COUNT(b.id) AS booking_count,
           MAX(b.created_at) AS last_booking
         FROM people p LEFT JOIN bookings b ON b.person_id = p.id
         GROUP BY p.id ORDER BY p.updated_at DESC LIMIT 300`
      ).all()).results);
    }
    if (!itemId && method === "POST") {
      const input = await body(request);
      const personId = id(), stamp = now();
      const name = text(input.name, "name", 100, true);
      const contact = text(input.contact, "contact", 254, true);
      const notes = text(input.notes ?? "", "notes", 1000);
      const contactKey = contact.toLocaleLowerCase();
      await db.prepare(
        "INSERT INTO people (id, name, contact, contact_key, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
      ).bind(personId, name, contact, contactKey, notes, stamp, stamp).run();
      await recordActivity(db, actor, "created", "person", personId, `Added contact: ${name}`);
      return json({ id: personId }, 201);
    }
    if (!itemId) fail(405, "Method not allowed.");
    if (method === "PATCH") {
      const input = await body(request);
      const fields = {};
      if ("name" in input) fields.name = text(input.name, "name", 100, true);
      if ("contact" in input) {
        fields.contact = text(input.contact, "contact", 254, true);
        fields.contact_key = fields.contact.toLocaleLowerCase();
      }
      if ("notes" in input) fields.notes = text(input.notes, "notes", 1000);
      if (!Object.keys(fields).length) fail(400, "No editable contact fields supplied.");
      fields.updated_at = now();
      const assignments = Object.keys(fields).map(key => `${key} = ?`).join(", ");
      const result = await db.prepare(`UPDATE people SET ${assignments} WHERE id = ?`)
        .bind(...Object.values(fields), itemId).run();
      if (!result.meta.changes) fail(404, "Contact not found.");
      if (fields.name) {
        const pending = await db.prepare(
          `SELECT n.id, n.language, b.booking_date, b.booking_time
           FROM notifications n JOIN bookings b ON b.id = n.booking_id
           WHERE b.person_id = ? AND n.status = 'pending'`
        ).bind(itemId).all();
        if (pending.results.length) {
          await db.batch(pending.results.map(notification => db.prepare(
            "UPDATE notifications SET message = ? WHERE id = ? AND status = 'pending'"
          ).bind(followUpMessage(fields.name, notification.booking_date, notification.booking_time, notification.language), notification.id)));
        }
      }
      await recordActivity(db, actor, "updated", "person", itemId, "Updated a contact");
      return json({ ok: true });
    }
    if (method === "DELETE") {
      const result = await db.prepare("DELETE FROM people WHERE id = ?").bind(itemId).run();
      if (!result.meta.changes) fail(404, "Contact not found.");
      await recordActivity(db, actor, "deleted", "person", itemId, "Deleted a contact and associated records");
      return json({ ok: true });
    }
  }

  if (resource === "notifications") {
    if (!itemId && method === "GET") {
      return json((await db.prepare(
        `SELECT n.*, b.booking_date, b.booking_time, b.status AS booking_status,
           p.name AS person_name, p.contact AS person_contact
         FROM notifications n JOIN bookings b ON b.id = n.booking_id
         JOIN people p ON p.id = b.person_id
         ORDER BY CASE n.status WHEN 'pending' THEN 0 ELSE 1 END, n.created_at DESC LIMIT 300`
      ).all()).results);
    }
    if (itemId && method === "PATCH") {
      const input = await body(request);
      if (input.status !== "sent") fail(400, "Notification status can only be marked sent after you send it.");
      const stamp = now();
      const result = await db.prepare(
        "UPDATE notifications SET status = 'sent', sent_at = ? WHERE id = ? AND status = 'pending'"
      ).bind(stamp, itemId).run();
      if (!result.meta.changes) fail(404, "Pending notification not found.");
      await recordActivity(db, actor, "sent", "notification", itemId, "Manually marked a WhatsApp message as sent");
      return json({ ok: true, sent_at: stamp });
    }
  }

  if (resource === "activity" && method === "GET") {
    return json((await db.prepare(
      "SELECT id, actor, action, entity, entity_id, summary, created_at FROM activity ORDER BY created_at DESC LIMIT 200"
    ).all()).results);
  }

  if (resource === "services" || resource === "projects") {
    const table = resource;
    if (!itemId && method === "GET") return json(await getList(db, table));
    if (!itemId && method === "POST") {
      const input = await body(request), values = validateCatalog(input, table);
      const recordId = id(), stamp = now();
      values.id = recordId;
      values.created_at = stamp;
      values.updated_at = stamp;
      if (!("sort_order" in values)) values.sort_order = 0;
      if (!("active" in values)) values.active = 1;
      if (table === "services") {
        for (const field of ["icon","name_en","name_ar","summary_en","summary_ar","deliverables_en","deliverables_ar","audience_en","audience_ar","price_en","price_ar","price_note_en","price_note_ar"]) {
          if (!(field in values)) fail(400, `Missing ${field}.`);
        }
      } else {
        for (const field of ["title","category","status","description","description_ar","features","features_ar","tools"]) if (!(field in values)) fail(400, `Missing ${field}.`);
      }
      const keys = Object.keys(values);
      await db.prepare(`INSERT INTO ${table} (${keys.join(", ")}) VALUES (${keys.map(() => "?").join(", ")})`)
        .bind(...Object.values(values)).run();
      await recordActivity(db, actor, "created", table.slice(0, -1), recordId, `Added ${table.slice(0, -1)}`);
      return json({ id: recordId }, 201);
    }
    if (!itemId) fail(405, "Method not allowed.");
    if (method === "PATCH") {
      const values = validateCatalog(await body(request), table);
      if (!Object.keys(values).length) fail(400, "No editable fields supplied.");
      values.updated_at = now();
      const assignments = Object.keys(values).map(key => `${key} = ?`).join(", ");
      const result = await db.prepare(`UPDATE ${table} SET ${assignments} WHERE id = ?`)
        .bind(...Object.values(values), itemId).run();
      if (!result.meta.changes) fail(404, `${table.slice(0, -1)} not found.`);
      await recordActivity(db, actor, "updated", table.slice(0, -1), itemId, `Updated ${table.slice(0, -1)}`);
      return json({ ok: true });
    }
    if (method === "DELETE") {
      const result = await db.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(itemId).run();
      if (!result.meta.changes) fail(404, `${table.slice(0, -1)} not found.`);
      await recordActivity(db, actor, "deleted", table.slice(0, -1), itemId, `Deleted ${table.slice(0, -1)}`);
      return json({ ok: true });
    }
  }

  fail(404, "API route not found.");
}

async function createBooking(request, env) {
  sameOrigin(request);
  const input = await body(request);
  if (input.website) fail(400, "Invalid booking request.");
  if (input.consent !== true) fail(400, "Consent is required before saving this request.");

  const name = text(input.name, "name", 100, true);
  const contact = text(input.contact, "contact", 254, true);
  if (contact.length < 7) fail(400, "Invalid contact details.");
  const details = text(input.details, "details", 1200, true);
  const budget = text(input.budget ?? "", "budget", 100);
  const bookingDate = text(input.booking_date, "booking date", 10, true);
  if (!validDate(bookingDate) ||
      bookingDate < new Date().toISOString().slice(0, 10)) fail(400, "Choose a valid future date.");
  if (new Date(`${bookingDate}T00:00:00Z`).getUTCDay() === 5) fail(400, "Bookings are not available on Fridays.");

  const time = text(input.booking_time, "booking time", 5, true);
  if (!["10:00","12:00","14:00","16:00","18:00","20:00"].includes(time)) fail(400, "Choose a valid time.");
  const topics = input.topics;
  const allowedTopics = ["Website development","Online store","Web application","Mobile application","AI integration","Game development","Video editing","Content creation","UI/UX design","Brand identity","Digital consulting","Technical support","Partnership","Other"];
  if (!Array.isArray(topics) || topics.length < 1 || topics.length > 14 ||
      topics.some(topic => !allowedTopics.includes(topic)) || new Set(topics).size !== topics.length) {
    fail(400, "Choose one or more valid topics.");
  }
  const meeting = text(input.meeting_method, "meeting method", 30, true);
  if (!["Google Meet","Zoom","Phone call","Written message"].includes(meeting)) fail(400, "Choose a valid meeting method.");

  const stamp = now(), personId = id(), bookingId = id(), notificationId = id();
  const contactKey = contact.toLocaleLowerCase();
  const arabic = input.language === "ar";
  const labels = arabic
    ? ["طلب موعد", "التاريخ", "الوقت", "الاسم", "التواصل", "الموضوع", "طريقة اللقاء", "الميزانية", "التفاصيل"]
    : ["Appointment request", "Date", "Time", "Name", "Contact", "Topics", "Meeting", "Budget", "Details"];
  const requestMessage = [
    labels[0], `${labels[1]}: ${bookingDate}`, `${labels[2]}: ${time}`, `${labels[3]}: ${name}`,
    `${labels[4]}: ${contact}`, `${labels[5]}: ${topics.join(arabic ? "، " : ", ")}`,
    `${labels[6]}: ${meeting}`, `${labels[7]}: ${budget || "-"}`, `${labels[8]}: ${details}`
  ].join("\n");
  const notificationText = followUpMessage(name, bookingDate, time, arabic ? "ar" : "en");
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO people (id, name, contact, contact_key, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(contact_key) DO UPDATE SET name = excluded.name, contact = excluded.contact, updated_at = excluded.updated_at`
    ).bind(personId, name, contact, contactKey, stamp, stamp),
    env.DB.prepare(
      `INSERT INTO bookings (id, person_id, booking_date, booking_time, topics_json, meeting_method, budget, details, status, created_at, updated_at)
       VALUES (?, (SELECT id FROM people WHERE contact_key = ?), ?, ?, ?, ?, ?, ?, 'new', ?, ?)`
    ).bind(bookingId, contactKey, bookingDate, time, JSON.stringify(topics), meeting, budget, details, stamp, stamp),
    env.DB.prepare(
      "INSERT INTO notifications (id, booking_id, message, language, status, created_at) VALUES (?, ?, ?, ?, 'pending', ?)"
    ).bind(notificationId, bookingId, notificationText, arabic ? "ar" : "en", stamp),
    env.DB.prepare(
      "INSERT INTO activity (id, actor, action, entity, entity_id, summary, created_at) VALUES (?, 'visitor', 'created', 'booking', ?, 'New booking request received', ?)"
    ).bind(id(), bookingId, stamp)
  ]);
  return json({ id: bookingId, message: requestMessage }, 201);
}

export async function onRequest({ request, env }) {
  try {
    if (!env.DB) fail(503, "The booking system is not configured yet.");
    const url = new URL(request.url);
    const route = url.pathname.replace(/^\/api\/?/, "").split("/").filter(Boolean);

    if (route[0] === "public" && route[1] === "catalog" && request.method === "GET") {
      const [services, projects] = await Promise.all([
        env.DB.prepare("SELECT * FROM services WHERE active = 1 ORDER BY sort_order, created_at").all(),
        env.DB.prepare("SELECT * FROM projects WHERE active = 1 ORDER BY sort_order, created_at").all()
      ]);
      return json({ services: services.results, projects: projects.results });
    }
    if (route.length === 1 && route[0] === "bookings" && request.method === "POST") {
      return await createBooking(request, env);
    }
    if (route[0] !== "admin") fail(404, "API route not found.");
    const actor = await identity(request, env);
    return await adminRequest(request, env, actor, route.slice(1));
  } catch (error) {
    if (error instanceof HttpError) return json({ error: error.message }, error.status);
    if (error instanceof Error && error.message.includes("UNIQUE constraint failed: people.contact_key")) {
      return json({ error: "A contact with these details already exists." }, 409);
    }
    if (error instanceof Error && error.message.includes("UNIQUE constraint failed: bookings.booking_date, bookings.booking_time")) {
      return json({ error: "That time already has a confirmed booking." }, 409);
    }
    console.error("Admin API request failed", error);
    return json({ error: "The request could not be completed." }, 500);
  }
}
