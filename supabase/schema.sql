-- Pearl Dental: relational schema for a production deployment (PostgreSQL / Supabase).
-- The demo does not connect to this. It mirrors src/lib/types.ts so src/lib/store.ts can be
-- replaced with Supabase queries without touching the screens.

create type user_role as enum ('Administrator', 'Receptionist', 'Dentist');
create type appointment_status as enum ('Scheduled', 'Confirmed', 'Checked-in', 'In progress', 'Completed', 'Cancelled', 'No-show');
create type tooth_condition as enum ('Healthy', 'Caries', 'Missing', 'Filled', 'Crown', 'Root canal treated', 'Extraction recommended');
create type plan_status as enum ('Proposed', 'Awaiting patient approval', 'Approved', 'In progress', 'Completed', 'Cancelled');
create type payment_method as enum ('Cash', 'UPI', 'Card', 'Bank Transfer');
create extension if not exists btree_gist;

create table staff (
  id uuid primary key default gen_random_uuid(),
  name text not null, kind text not null, designation text not null, specialisation text not null,
  phone text not null, email text not null unique, qualifications text not null, registration_no text,
  experience int not null default 0 check (experience >= 0),
  working_days int[] not null default '{1,2,3,4,5,6}', starts time not null, ends time not null check (ends > starts),
  status text not null default 'Active' check (status in ('Active', 'On leave', 'Inactive')),
  joined_on date not null default current_date, bio text, photo_path text, color text not null default '#0c8f86'
);
create table app_users (
  id uuid primary key references auth.users on delete cascade,
  staff_id uuid references staff, name text not null, role user_role not null, active boolean not null default true
);
create table role_permissions (role user_role, module text, primary key (role, module));

create sequence patient_no start 1001;
create table patients (
  id text primary key default 'PDC-' || nextval('patient_no'),
  name text not null, dob date not null check (dob <= current_date), gender text not null check (gender in ('Male', 'Female', 'Other')),
  phone text not null check (phone ~ '^[6-9][0-9]{9}$'), alt_phone text, email text,
  address text not null, city text not null, pincode text not null check (pincode ~ '^[1-9][0-9]{5}$'),
  allergies text[] not null default '{}', conditions text[] not null default '{}', alerts text[] not null default '{}',
  medications text, previous_dental text, medical_history text,
  emergency_name text not null, emergency_phone text not null, photo_path text,
  registered_on date not null default current_date, status text not null default 'New' check (status in ('New', 'Active', 'Inactive'))
);
create index on patients (phone);
create index on patients (lower(name));

create table treatments (
  id uuid primary key default gen_random_uuid(), name text not null, category text not null, description text not null,
  price numeric(10,2) not null check (price >= 0), duration int not null check (duration > 0), specialisation text not null,
  gst_rate numeric(4,2) not null default 0 check (gst_rate between 0 and 28), active boolean not null default true
);

create table treatment_plans (
  id uuid primary key default gen_random_uuid(), patient_id text not null references patients, dentist_id uuid not null references staff,
  title text not null, observations text not null, priority text not null check (priority in ('Low', 'Medium', 'High', 'Urgent')),
  status plan_status not null default 'Proposed', created_on date not null default current_date, planned_date date not null
);
create table plan_items (
  id uuid primary key default gen_random_uuid(), plan_id uuid not null references treatment_plans on delete cascade,
  treatment_id uuid not null references treatments, teeth int[] not null default '{}', description text,
  cost numeric(10,2) not null check (cost >= 0), done boolean not null default false
);

create table appointments (
  id uuid primary key default gen_random_uuid(), patient_id text not null references patients, dentist_id uuid not null references staff,
  treatment_id uuid not null references treatments, plan_id uuid references treatment_plans on delete set null,
  starts_at timestamptz not null, ends_at timestamptz not null check (ends_at > starts_at),
  status appointment_status not null default 'Scheduled', notes text, cancel_reason text, created_at timestamptz not null default now(),
  -- The database itself refuses double bookings, even if two receptionists save at once.
  constraint dentist_no_overlap exclude using gist (dentist_id with =, tstzrange(starts_at, ends_at) with &&) where (status not in ('Cancelled', 'No-show')),
  constraint patient_no_overlap exclude using gist (patient_id with =, tstzrange(starts_at, ends_at) with &&) where (status not in ('Cancelled', 'No-show'))
);
create index on appointments (starts_at);
create table plan_visits (
  id uuid primary key default gen_random_uuid(), plan_id uuid not null references treatment_plans on delete cascade,
  appointment_id uuid references appointments on delete set null, title text not null, visit_date date not null, notes text,
  status text not null default 'Planned' check (status in ('Planned', 'Completed'))
);

-- Append-only: the current chart is the newest row for each tooth.
create table tooth_entries (
  id bigint generated always as identity primary key, patient_id text not null references patients,
  tooth int not null check (tooth between 11 and 85), condition tooth_condition not null, surfaces text[] not null default '{}',
  notes text, recorded_by uuid references staff, recorded_at timestamptz not null default now()
);
create index on tooth_entries (patient_id, tooth, recorded_at desc);
create table treatment_records (
  id uuid primary key default gen_random_uuid(), patient_id text not null references patients, dentist_id uuid not null references staff,
  treatment_id uuid not null references treatments, appointment_id uuid references appointments, plan_id uuid references treatment_plans,
  treated_on date not null, teeth int[] not null default '{}', notes text not null, status text not null, cost numeric(10,2) not null default 0
);

create table invoices (
  id text primary key, patient_id text not null references patients, dentist_id uuid references staff,
  invoice_date date not null default current_date, due_date date not null check (due_date >= invoice_date), notes text
);
create table invoice_items (
  id uuid primary key default gen_random_uuid(), invoice_id text not null references invoices on delete cascade,
  treatment_id uuid references treatments, description text not null, qty int not null check (qty > 0),
  unit_price numeric(10,2) not null check (unit_price >= 0), discount numeric(10,2) not null default 0, gst_rate numeric(4,2) not null default 0,
  check (discount between 0 and qty * unit_price)
);
create table payments (
  id uuid primary key default gen_random_uuid(), invoice_id text not null references invoices, paid_on date not null default current_date,
  amount numeric(10,2) not null check (amount > 0), method payment_method not null, reference text
);

create table prescriptions (
  id text primary key, patient_id text not null references patients, dentist_id uuid not null references staff,
  issued_on date not null default current_date, diagnosis text not null, advice text
);
create table prescription_items (
  id uuid primary key default gen_random_uuid(), prescription_id text not null references prescriptions on delete cascade,
  name text not null, dosage text not null, frequency text not null, duration text not null, instructions text
);

create table follow_ups (
  id uuid primary key default gen_random_uuid(), patient_id text not null references patients, dentist_id uuid references staff,
  type text not null, reason text not null, due_date date not null, status text not null default 'Pending'
);
create table follow_up_notes (
  id uuid primary key default gen_random_uuid(), follow_up_id uuid not null references follow_ups on delete cascade,
  body text not null, author uuid references app_users, created_at timestamptz not null default now()
);
-- Sent from the patient website. Patients may only read and add their own rows; only staff may set status or appointment_id.
create table patient_requests (
  id text primary key, kind text not null check (kind in ('Appointment', 'Message')), patient_id text references patients,
  name text not null, phone text not null, email text, treatment_id uuid references treatments, dentist_id uuid references staff,
  preferred_date date, preferred_time time, subject text not null, body text not null default '',
  status text not null default 'New' check (status in ('New', 'Replied', 'Confirmed', 'Declined', 'Withdrawn', 'Closed')),
  appointment_id uuid references appointments, created_at timestamptz not null default now()
);
create table patient_request_replies (
  id uuid primary key default gen_random_uuid(), request_id text not null references patient_requests on delete cascade,
  from_clinic boolean not null, author uuid references app_users, body text not null, created_at timestamptz not null default now()
);
create table reminder_templates (id uuid primary key default gen_random_uuid(), name text not null, body text not null);

create table inventory_items (
  id uuid primary key default gen_random_uuid(), name text not null, category text not null, qty int not null default 0 check (qty >= 0),
  unit text not null, min_level int not null default 0, supplier text not null, price numeric(10,2) not null default 0, expiry date
);
create table stock_moves (
  id uuid primary key default gen_random_uuid(), item_id uuid not null references inventory_items on delete cascade,
  type text not null check (type in ('Received', 'Consumed', 'Adjusted')), qty int not null check (qty >= 0), note text,
  moved_by uuid references app_users, moved_at timestamptz not null default now()
);
create table patient_documents (
  id uuid primary key default gen_random_uuid(), patient_id text not null references patients, name text not null, category text not null,
  storage_path text not null, mime text not null, size_bytes bigint not null, uploaded_at timestamptz not null default now()
);
create table clinic_settings (id boolean primary key default true check (id), settings jsonb not null);

-- Row-level security: deny by default, then allow by module. Shown for patients; repeat for each table before going live.
create function can_access(m text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_users u join role_permissions p on p.role = u.role where u.id = auth.uid() and u.active and p.module = m)
$$;
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop execute format('alter table public.%I enable row level security', t); end loop;
end $$;
create policy patients_access on patients for all to authenticated using (can_access('patients')) with check (can_access('patients'));
