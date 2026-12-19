-- Serv AI: Multi-Tenant Back-of-House OS Schema (PostgreSQL / Supabase)
-- Mirrors PRD v1.0 with strict org_id and outlet_id Row-Level Security (RLS).

-- Core Multi-Tenant & RBAC
create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table outlets (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  address text,
  lat double precision not null,
  lng double precision not null,
  geofence_radius_m integer not null default 50,
  pos_provider text not null default 'petpooja',
  pos_external_id text
);

create table users (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  default_outlet_id uuid references outlets(id),
  full_name text not null,
  phone text not null,
  role text not null check (role in ('founder', 'manager', 'head_barista', 'floor_barista')),
  hourly_rate numeric(10, 2) not null default 0,
  monthly_salary numeric(12, 2) not null default 0
);

-- Catalog, Recipes & Inventory
create table vendors (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  whatsapp_phone text not null,
  gstin text,
  lead_time_hours integer not null default 24
);

create table ingredients (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  category text not null,
  base_unit text not null,
  default_pack_size numeric(10, 2) not null,
  default_pack_unit text not null,
  current_unit_cost numeric(12, 4) not null,
  par_level numeric(10, 2) not null default 0,
  preferred_vendor_id uuid references vendors(id)
);

create table recipes (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  pos_item_id text not null,
  name text not null,
  selling_price numeric(10, 2) not null,
  target_margin_pct numeric(5, 2) not null default 68
);

create table recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references recipes(id) on delete cascade,
  ingredient_id uuid not null references ingredients(id) on delete restrict,
  quantity_in_base_unit numeric(10, 3) not null
);

create table inventory_balances (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references outlets(id) on delete cascade,
  ingredient_id uuid not null references ingredients(id) on delete cascade,
  storage_zone text not null,
  on_hand_qty numeric(10, 2) not null default 0,
  last_counted_at timestamptz not null default now(),
  unique (outlet_id, ingredient_id, storage_zone)
);

create table inventory_counts (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references outlets(id) on delete cascade,
  user_id uuid not null references users(id),
  storage_zone text not null,
  raw_transcript text,
  parsed_items_json jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table waste_logs (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references outlets(id) on delete cascade,
  ingredient_id uuid not null references ingredients(id),
  user_id uuid not null references users(id),
  qty numeric(10, 2) not null,
  reason text not null,
  cost_impact numeric(10, 2) not null,
  created_at timestamptz not null default now()
);

-- Procurement, Invoices & Transfers
create table purchase_orders (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references outlets(id) on delete cascade,
  vendor_id uuid not null references vendors(id),
  status text not null check (status in ('draft', 'approved', 'sent', 'received', 'rejected')),
  items_json jsonb not null default '[]'::jsonb,
  total_amount numeric(12, 2) not null default 0,
  whatsapp_msg_id text,
  approved_by uuid references users(id),
  created_at timestamptz not null default now()
);

create table invoices (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references outlets(id) on delete cascade,
  vendor_id uuid not null references vendors(id),
  po_id uuid references purchase_orders(id),
  image_url text,
  invoice_no text not null,
  billed_total numeric(12, 2) not null,
  extracted_items_json jsonb not null default '[]'::jsonb,
  variance_flags_json jsonb not null default '[]'::jsonb,
  status text not null check (status in ('pending_audit', 'flagged_hold', 'catalog_updated', 'verified')),
  created_at timestamptz not null default now()
);

create table inter_outlet_transfers (
  id uuid primary key default gen_random_uuid(),
  from_outlet_id uuid not null references outlets(id),
  to_outlet_id uuid not null references outlets(id),
  items_json jsonb not null default '[]'::jsonb,
  pickup_deadline timestamptz,
  status text not null check (status in ('proposed', 'approved', 'in_transit', 'completed', 'rejected')),
  approved_by uuid references users(id),
  created_at timestamptz not null default now()
);

-- Labor, Attendance & Salary Khata
create table shifts (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references outlets(id) on delete cascade,
  user_id uuid not null references users(id),
  shift_date date not null,
  start_time time not null,
  end_time time not null,
  station text not null,
  status text not null check (status in ('scheduled', 'active', 'completed', 'swapped'))
);

create table attendance_logs (
  id uuid primary key default gen_random_uuid(),
  shift_id uuid references shifts(id),
  user_id uuid not null references users(id),
  outlet_id uuid not null references outlets(id),
  punch_in_at timestamptz,
  punch_out_at timestamptz,
  punch_in_selfie_url text,
  gps_lat double precision,
  gps_lng double precision,
  overtime_mins integer not null default 0,
  overtime_status text not null default 'none'
);

create table shift_swaps (
  id uuid primary key default gen_random_uuid(),
  shift_id uuid not null references shifts(id),
  requester_id uuid not null references users(id),
  target_user_id uuid references users(id),
  status text not null check (status in ('pending', 'approved', 'rejected')),
  manager_approved_by uuid references users(id)
);

create table salary_advances (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references outlets(id),
  user_id uuid not null references users(id),
  amount numeric(10, 2) not null,
  reason text not null,
  status text not null check (status in ('pending', 'approved', 'rejected', 'disbursed')),
  approved_by uuid references users(id),
  created_at timestamptz not null default now()
);

-- Multiplayer AI Chat & POS Events
create table ops_messages (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  sender_id uuid references users(id),
  is_ai boolean not null default false,
  content text not null,
  action_card_type text,
  action_card_payload_json jsonb,
  action_status text check (action_status in ('pending', 'approved', 'rejected', 'edited')),
  created_at timestamptz not null default now()
);

create table pos_sales_events (
  id uuid primary key default gen_random_uuid(),
  outlet_id uuid not null references outlets(id) on delete cascade,
  pos_item_id text not null,
  qty_sold integer not null,
  channel text not null check (channel in ('dine_in', 'takeaway', 'swiggy', 'zomato')),
  sold_at timestamptz not null default now()
);

-- Example RLS isolation policies (enforce org_id & outlet_id scoping)
alter table outlets enable row level security;
alter table inventory_balances enable row level security;
alter table purchase_orders enable row level security;
alter table invoices enable row level security;
alter table salary_advances enable row level security;
alter table ops_messages enable row level security;
