# Fares Badri Academy — Operations

## Academy structure
- Public catalogue: `/academy/`
- Signed-in student workspace: `/learn/`
- Staff workspace: `/admin/`
- Courses contain sections (modules) and ordered lessons.
- Lesson types include video, text, resource, quiz and assignment.
- Quizzes are stored in each lesson's JSON content and the student player selects a random set of up to five questions on each first open.

## Protected video uploads
Use the Academy admin lesson editor and choose a video file. The upload goes to the private Supabase Storage bucket `academy-videos`. The lesson stores only its private object path. A student must have an active enrolment/entitlement (or the lesson must be marked as a free preview) before the API issues a five-minute signed playback URL.

This is access-controlled private storage, not DRM. A signed URL can be copied while valid, and no browser player can completely prevent screen recording. For stronger DRM and adaptive streaming, a dedicated video platform such as Mux with DRM would be a separate integration.

External HTTPS video links can also be entered in the lesson editor. External providers retain their own privacy and access controls.

## Images
Course covers and lesson poster images can be uploaded from the editor to the existing public `site-media` bucket. Alternatively, paste an HTTPS image URL.

## AI writing assistant
The AI improvement button calls the server-side `admin/ai-improve` route. It does not expose an API key in browser code. To enable it, add these secrets to Supabase Edge Function secrets for the project:
- `OPENAI_API_KEY` — required
- `OPENAI_MODEL` — optional; defaults to `gpt-4.1-mini`

Without `OPENAI_API_KEY`, the UI reports that the service is not configured; it does not pretend to improve text.

## Reviews
Students submit reviews from the Reviews tab in `/learn/`. Reviews are stored as pending and appear on the public landing page only after an Owner, Founder or Admin approves them in the admin Reviews page.

## Quiz content format
Paste a JSON array into the lesson's Quiz questions field. Example:

```json
[
  {
    "question_ar": "ما وظيفة قاعدة البيانات؟",
    "question_en": "What is the role of a database?",
    "options": [
      {"text_ar": "تخزين وتنظيم البيانات", "text_en": "Store and organize data", "correct": true},
      {"text_ar": "تصميم الشعارات", "text_en": "Design logos", "correct": false},
      {"text_ar": "تحرير الفيديو", "text_en": "Edit videos", "correct": false}
    ]
  }
]
```

Keep the `correct` field boolean. The student interface randomizes question and answer order.
