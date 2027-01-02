# Dorma

A static, animated website with its own editing studio. Editors sign in at `#admin` and change everything without
touching code: pages, sections, looks, pictures, 3D, services, social posts, videos and client documents. English and Arabic.

Built with Vite and plain TypeScript/JavaScript, [GSAP](https://gsap.com) for the motion, SortableJS for drag-and-drop
in the studio, and [Supabase](https://supabase.com) (free plan) for sign-in, saved settings and uploads.
There is no server of our own: the build is a folder of static files.

## Where to read more

| File | What it is for |
| --- | --- |
| [docs/HANDOFF.md](docs/HANDOFF.md) | Start here to continue the work: current state, history and standing rules |
| [docs/future-plans.md](docs/future-plans.md) | What comes next, and what was decided against |
| [docs/dorma-system-full.md](docs/dorma-system-full.md) | The whole system explained |
| [docs/admin-manual.md](docs/admin-manual.md) | How to use every screen of the studio |
| [CLAUDE.md](CLAUDE.md) | Short guide to the code; which file does what is in [docs/map](docs/map) |
| [docs/supabase-deploy.md](docs/supabase-deploy.md) | How database changes go live |

## Run it

```bash
npm install
npm run dev      # open the printed URL; the studio is at /#admin
npm test         # the test suite
npm run build    # type check, then the static site in dist/
```

`VITE_OFFLINE=1 npm run dev` runs without Supabase: no sign-in, and the studio saves to your browser only.
To use another Supabase project, copy `.env.example` to `.env.local`.

## How it works

The whole site is **one settings document** (JSON), rendered in the browser.

| Where | What |
| --- | --- |
| `site_config` row `live` | What visitors see. Anyone can read it. |
| `site_config` row `draft` | What the studio is editing, saved automatically. Editors only. |
| `site_versions` | Published versions. **Site care → Backups and versions** puts one back in the draft. |
| `sites` | Other sites made with the same studio, each with its own draft and live copy. |
| `editors` | The accounts allowed into the studio. |
| Storage bucket `media` | Uploaded pictures and videos (public to view, only editors upload). |

**Publish** copies the draft to live in one step, so visitors never see half-finished edits. GitHub Actions then builds
ready-made pages for search engines and quick loading.

Row level security in `supabase/migrations/` enforces who may read and change what. The key in `src/config.ts` is the
public "publishable" key, which is safe in the browser. Never put the `service_role` key or the database password in the
app or the repository.

Files can also be added to the Library through GitHub, one folder per category: see
[public/library/README.md](public/library/README.md). The studio's Markdown import templates are in
[public/templates/](public/templates/).

## Set up (once)

1. **Database.** Add the GitHub secrets in [docs/supabase-deploy.md](docs/supabase-deploy.md). Migrations then go live
   from GitHub by themselves.
2. **Your first editor account.** In Supabase: **Authentication → Users → Add user → Create new user**, enter
   your email and a password, tick **Auto Confirm User**. Then in the SQL Editor:
   ```sql
   insert into public.editors (user_id, role)
   select id, 'owner' from auth.users where email = 'you@example.com';
   ```
   Add everyone else from the studio's Team tab.
3. **Close public sign-ups** (recommended): **Authentication → Sign In / Providers → Allow new users to sign up** off.
4. **Hosting.** Settings → Pages → Source: **GitHub Actions**. Every push to `main` tests, builds and publishes.
5. Open the site, go to `#admin`, sign in, edit, then **Publish**.

The Supabase Free plan pauses a project after about a week without activity; `keep-alive.yml` calls it once a day so
that doesn't happen.
