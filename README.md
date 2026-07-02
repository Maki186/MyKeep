# MyKeep

Osobní digitální nástěnka inspirovaná Google Keep. Vue 3 aplikace pro správu poznámek s přihlášením, synchronizací přes Supabase a responzivním rozhraním pro desktop i mobil.

![Domovská stránka – mobil](screenshots/home_page_mobile.png)

## Funkce

- **Poznámky** – nadpis, text nebo odškrtávací seznam (Enter pro novou položku, odsazení druhé úrovně)
- **Organizace** – barvy pozadí, připnutí, štítky, archiv, koš (automatické smazání po 30 dnech)
- **Vyhledávání** – fulltext v nadpisech, textu i položkách seznamu
- **Pohledy** – masonry mřížka nebo seznam, sbalitelný postranní panel
- **Téma** – světlý / tmavý režim podle systému nebo ruční přepnutí
- **Autentizace** – registrace a přihlášení e-mailem a heslem (Supabase Auth)

## Technologie

| Vrstva | Stack |
|--------|--------|
| Frontend | Vue 3, TypeScript, Pinia, Vue Router |
| Build | Vite |
| Backend | Supabase (PostgreSQL + Auth) |
| PWA | Service worker, web manifest |

## Požadavky

- Node.js 18+
- npm
- Účet na [Supabase](https://supabase.com)

## Rychlý start

```bash
git clone https://github.com/Maki186/MyKeep.git
cd MyKeep
npm install
cp .env.example .env
# doplň hodnoty do .env
npm run dev
```

Aplikace poběží na [http://localhost:5173](http://localhost:5173).

## Konfigurace prostředí

Zkopíruj `.env.example` do `.env` a vyplň proměnné z Supabase Dashboard → **Settings → API**:

| Proměnná | Popis |
|----------|--------|
| `VITE_SUPABASE_URL` | URL projektu |
| `VITE_SUPABASE_ANON_KEY` | Veřejný anon klíč (ne service_role) |

> **Poznámka:** Soubor `.env` nikdy necommituj. Do repozitáře patří jen `.env.example`.

## Nastavení Supabase

### 1. Vytvoř projekt

V [Supabase Dashboard](https://supabase.com/dashboard) vytvoř nový projekt.

### 2. Tabulka `notes`

V **SQL Editor** spusť:

```sql
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text default '',
  body_type text not null default 'text',
  text_body text default '',
  checklist jsonb default '[]'::jsonb,
  color text not null default '#fff475',
  labels text[] not null default '{}',
  is_pinned boolean not null default false,
  is_archived boolean not null default false,
  is_deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index notes_user_id_idx on public.notes (user_id);
create index notes_updated_at_idx on public.notes (updated_at desc);

alter table public.notes enable row level security;

create policy "Users can manage own notes"
on public.notes
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);
```

### 3. Autentizace

V **Authentication → Providers** nech zapnutý **Email**. Uživatelé se ukládají do vestavěné tabulky `auth.users` – vlastní tabulku pro účty vytvářet nemusíš.

### 4. Bezpečnost

- Používej jen **anon** klíč ve frontendu.
- **Service role** klíč nikdy nedávej do `.env` ani do kódu aplikace.
- RLS musí být zapnuté – bez něj by kdokoli s anon klíčem mohl číst cizí data.

## Skripty

| Příkaz | Popis |
|--------|--------|
| `npm run dev` | Vývojový server |
| `npm run build` | Produkční build do `dist/` |
| `npm run preview` | Náhled produkčního buildu |
| `npm run lint` | ESLint |

## Struktura projektu

```
src/
├── components/     # NoteCard, NoteModal, CheckboxList, AppIcon
├── stores/         # Pinia – auth, notes
├── views/          # NotesBoard, AuthPage
├── supabase.ts     # Supabase klient
├── styles.css      # Design systém a globální styly
└── main.ts         # Vstupní bod aplikace
public/
├── manifest.webmanifest
└── service-worker.js
```

## Screenshoty

| Desktop – nová poznámka | Mobil – nástěnka |
|-------------------------|------------------|
| ![Přidání poznámky](screenshots/add_note_desktop.png) | ![Mobilní náhled](screenshots/home_page_mobile.png) |

## Nasazení

1. Nastav environment proměnné u hostingu (Vercel, Netlify, Cloudflare Pages…).
2. Spusť `npm run build`.
3. Nasazuj obsah složky `dist/`.
4. Service worker se registruje jen v produkci (`import.meta.env.PROD`).

