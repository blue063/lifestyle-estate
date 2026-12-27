# Lifestyle Estate

Next.js App Router and Supabase in Singapore. The public website has English, Thai, Simplified Chinese and Russian content. The administration interface is in Thai.

## Operations

- Open [Admin](https://lifestyle-estate.vercel.app/admin/), request a one-time email link and follow it. For a provisioned but unconfirmed account the form resends an email confirmation. Open the latest confirmation link on first use. Public signups remain disabled. An administrator needs a verified account and a matching ID and email in the private administrator table.
- **วิลล่าและราคา** edits the two existing villas. Set nightly THB prices, one-time fees, minimum nights, capacity, room counts, photo URLs and manual closures. Closure ranges include the start night and exclude the end date.
- **คำขอเข้าพัก** records requests and contact details. Confirming reserves the nights in one transaction. Leaving confirmed status releases them. Notify guests manually. No payment or calendar sync is performed.
- **ตั้งค่าเว็บไซต์** controls branding, layout, language, contact details, check-in times, guest requests and analytics. **เนื้อหา 4 ภาษา** overrides the built-in copy. Blank overrides fall back to the original text.
- **แชท Gemini** accepts a server-side key from [Google AI Studio](https://aistudio.google.com/apikey). Test the key, enable the assistant, and save. The test uses one generation. The default model is gemini-3.1-flash-lite with an application limit of 100 guest prompts per Thailand day. This limit is independent of Google's billing. Quick topics use live data directly. For free-form questions Gemini classifies the latest guest message with up to three preceding guest questions, date and villa context, public descriptions, FAQ titles and routing guidance. Only a validated list of topics, dates, villa, guest count and FAQ index can control a reply. The server renders answers from public fields, authored FAQ answers and occupied nights. It never uses generated URLs, returns model prose, books in chat or sends booking records to Gemini. Every new conversation is archived in the private chat tables. Messages during human handoff stay out of Gemini context, including after AI resumes. Only put guest-safe information in routing guidance and FAQs.
- **วิลล่าและราคา → ที่ตั้งและการเดินทาง** accepts a Google Maps share link, public address, approximate driving minutes from Phuket Airport, and travel notes for each villa. Until populated, the location is labelled as an area. Traffic and precise trip timing can be checked in Google Maps. **ตั้งค่าเว็บไซต์** controls staff hours, guest messaging and check-in/out. The dashboard lists missing fields under **แชท Gemini**. The website and function share the default four-language content in `supabase/functions/_shared/website.js`.
- **ข้อความฝากถึงทีม** contains only explicitly submitted, consented staff inquiries. The form stores an email, message and optional villa separately from AI. Reply manually using the email link, then mark the message as answered. Email inquiries remain separate from chat history. Admins can disable this form in general settings. Restrict access and set a retention process for correspondence.
- The calendar checks Asia/Bangkok dates, per-villa closures, confirmed nights, minimum stay, occupancy and one-time fees. An undated search shows up to three open ranges in the next 30 nights. The end is always the departure day. Availability reflects entries in this system. Keep external reservations in sync by closing those nights in admin.
- **SEO และการแชร์** controls metadata, social image, canonical site root, Search Console verification and indexing. Indexing starts disabled. Enabling it exposes the home and two villa pages in the sitemap. Alternative layouts and admin pages remain noindex. Changing the canonical URL does not change domain or authentication settings.
- **ภาพรวม** counts views, searches, chat opens/replies, and requests by day in Asia/Bangkok. Confirmed values use request date and current status. These represent estimated booking value. Repeated visits count again. The history tab shows recent changes.

## Live support

Open [แชทสด](https://lifestyle-estate.vercel.app/admin/?chat=1) to search and page through conversations. History starts at this release. The previous version retained counters only. A guest tab holds a random 256-bit capability in session storage. The API stores only its digest. Public clients never receive database grants. Text and links are loaded by authenticated API calls. Realtime broadcasts carry only refresh hints on a private staff channel and opaque visitor channels. Periodic refresh covers disconnects.

- Operators see unread counts throughout the dashboard. Select **รับช่วงตอบ** to pause AI for this room, **คืนให้ AI** to resume on the next question or **จบแชท** to close. Sending is restricted to the operator who claimed the room. Switching mode invalidates in-flight AI responses. Closing preserves history. No automatic deletion is configured.
- **จัดการสิทธิ์พนักงานแชท** is administrator-only. Add a verified mailbox and have the operator sign in at /admin/. Provisioning creates an unconfirmed Auth user if necessary and does not send an invitation. Supabase default SMTP restricts recipients. Configure custom SMTP for external mailboxes. Removal revokes chat access and releases assigned rooms, preserving messages and the Auth identity.
- **เปิดแจ้งเตือนอุปกรณ์นี้** opts a browser into Web Push. The private VAPID key is generated on first use in Vault. Subscriptions are bound to live staff sessions. A payload-free wakeup shows a generic notification through /admin/alerts.js. The dashboard toast and unread count work without push permission.
- The app stores conversation text, guest language, villa topic, authored replies, timestamps and read state. Review access and retention periodically. Neither browser notifications nor broadcast payloads contain message text.

## Local development

Use Node.js 22 or 24 and npm. The app defaults to the production public endpoint, so use a separate Supabase project for development that changes data. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local to change it. The login destination is the production URL in app/admin/dashboard.jsx and supabase/config.toml. Configure both before using a different domain.

~~~sh
npm ci
npm run dev
npm run build
npm start
~~~

The production server listens on http://127.0.0.1:3417. Run the read-only checks with Cargo, curl and Deno 2 on PATH (or set DENO_BIN to the Deno executable). The concierge tests inject a local transport and sample inventory, without a Gemini credential. Set ESTATE_URL to test a deployed site. The API default is the Singapore project.

~~~sh
cargo test --locked --manifest-path tests/Cargo.toml --test concierge
cargo test --locked --manifest-path tests/Cargo.toml --test production
deno check --no-lock --node-modules-dir=none supabase/functions/estate/index.ts
~~~

## Deployment

Vercel builds the Next.js app from main. Leave the output directory at the Next.js default. The browser receives only a Supabase publishable key. Gemini keys live in Vault. The Edge Function uses the Supabase-provided database URL and verifies the user's token and active session before privileged actions. All application tables are in a private schema with RLS and no browser grants.

Supabase changes deploy separately. After reviewing the target and differences, run these with the Supabase v3 CLI from the repository root. For a new project, update the domain and publishable configuration and provision the administrator separately. Never commit personal email addresses or credentials.

~~~sh
supabase login
supabase db push --remote=lgooionfhaomhvdmhhro --dry-run
supabase db push --remote=lgooionfhaomhvdmhhro --skip-vault
supabase config diff --remote=lgooionfhaomhvdmhhro
supabase config push --remote=lgooionfhaomhvdmhhro
supabase functions deploy estate --remote=lgooionfhaomhvdmhhro --use-api --no-verify-jwt
supabase db advisors --remote=lgooionfhaomhvdmhhro
~~~

The function accepts public GET and guest POST actions, so JWT checks for privileged actions run inside the handler. Do not remove those checks. To authorize an existing Auth account on another installation, run this in the project SQL editor with the intended address substituted. An unconfirmed account must still prove email ownership.

~~~sql
insert into estate.admins (email, user_id)
select lower(email), id from auth.users
where lower(email) = 'owner@example.invalid';
~~~

Supabase's built-in mail service is limited to authorized team addresses. Configure [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) before inviting staff outside the project team.
