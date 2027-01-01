# Pearl Dental – Clinic Management System

A working demonstration of a dental practice management product for a fictional clinic, Pearl Dental Care in Chennai. Every patient, staff member, phone number, price and transaction is invented.

**Live demo:** https://aakashdeka.github.io/pearl-dental/

## Run it

Needs Node.js 20.9 or newer. No API keys, database or paid services.

```bash
npm install
npm run build
npm start
```

Open http://localhost:3000. Use `npm run dev` while developing and `npm run typecheck` to check types.

## Hosting

The app is fully static. Every push to `main` runs `.github/workflows/pages.yml`, which builds it and publishes it to GitHub Pages. To build the static files yourself:

```bash
PAGES_BASE_PATH=/pearl-dental npm run build
```

The files are written to `out/`. Set the path to match the folder the site is served from, or leave the value empty for the root of a domain. Record pages use addresses such as `/patients/view?id=PDC-1001`, so records created in the browser also open on a static host.

## Demo logins

Click a role on the sign-in screen, or use an email. The password for every account is `demo1234`.

| Role | Email | Access |
| --- | --- | --- |
| Clinic Administrator | admin@pearldental.example | Everything |
| Receptionist | reception@pearldental.example | Patients, appointments, patient requests, treatments, billing, follow-ups, inventory |
| Dentist | dentist@pearldental.example | Patients, appointments, dental chart, treatments, plans, prescriptions, follow-ups |

Access can be changed in Settings, Users and access.

**Patients** have their own website at `/clinic`, with a separate sign-in at `/clinic/login`. Pick a demo patient, or enter a registered mobile number and the code `123456`. No text message is sent.

## What works

- **Dashboard:** seven figures, today's schedule, revenue, outcomes, follow-ups and quick actions
- **Patients:** registration, editing, search, filters, sorting, 360° profile, activity timeline, printable summary
- **Dental chart:** 32 permanent and 20 primary teeth, FDI numbering, seven conditions, surfaces, notes and history for each tooth
- **Appointments:** day, week, month and list views, free slots, conflict detection, rescheduling, status flow
- **Patient website:** clinic page with live free times, appointment requests with or without an account, contact form, and an account with visits, messages, bills and prescriptions
- **Patient requests:** reception inbox to register, book, reply or decline; the result shows in the patient's account
- **Treatments and plans:** editable price list, plans with several treatments, teeth and visits
- **Billing:** invoices with discounts and a GST rate per line, part payments, balances, print and PDF
- **Prescriptions:** allergy warnings for common drug groups, print and PDF
- **Follow-ups:** upcoming, overdue, check-ups due, pending plans, editable message templates
- **Inventory, staff, reports, settings:** stock movements, alerts, profiles, date-range reports, CSV export, role access

## What is simulated

| Area | In this demo | For real use |
| --- | --- | --- |
| Data | Saved in this browser only (localStorage) | Supabase or PostgreSQL; schema in `supabase/schema.sql` |
| Sign-in and permissions | Checked in the browser, shared password. **Not secure** | Server-side authentication and row-level security |
| Patient website | Requests reach the clinic only in the same browser. Sign-in uses a fixed code. **Not secure** | Shared database, one-time codes by SMS, access rules per patient |
| WhatsApp | Opens a chat with the text filled in. Staff press send | WhatsApp Business API |
| Payments | Recorded by hand. No money moves | Payment gateway or UPI integration |
| GST | Sample rates for illustration, not tax advice | Rates confirmed by an accountant |
| Documents | Small images and PDFs kept in the browser. Listed samples have no real file | Private file storage |
| User accounts | No invitation emails | Email invitations |
| Allergy check | Short built-in list, an aid only | A maintained drug database |

Do not enter real patient information into this demo.

Sample patients have invented phone numbers that could belong to someone, so WhatsApp never pre-fills them. Patients you register yourself do get a direct chat link.

## Code layout

```
src/app/(app)/      One folder per module
src/components/     Shared UI, dental chart, dialogs, print layout
src/lib/types.ts    Data model
src/lib/seed.ts     Fictional data
src/lib/store.ts    Data layer: every read and write goes through here
src/lib/domain.ts   Billing, slots, conflicts, tooth and stock rules
supabase/           Production schema (reference, not connected)
```

Built with Next.js, TypeScript, Tailwind CSS, Radix UI (shadcn-style components), Recharts, React Hook Form, Zod, Zustand, Lucide, Sonner, jsPDF and html-to-image.
