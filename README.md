# Track

Track is a responsive productivity dashboard for planning, prioritizing, and tracking work across projects. The app combines a task overview, project workspaces, and a polished dashboard shell in a modern Next.js interface.

> Track uses [Supabase](https://supabase.com/) for authentication (sign up, sign in, password recovery, email verification, and session refresh). Task, project, workspace, and activity data are stored in the browser with `localStorage`; there is no database or cloud sync for that content.

## Features

- **Overview dashboard:** summary cards, priority and completion metrics, due-date tracking, and searchable task views.
- **Task management:** create, edit, move, complete, reopen, and delete tasks with titles, descriptions, priorities, statuses, due dates, and project assignments.
- **Project workspaces:** grouped task views with project-level progress and organization.
- **Workspace navigation:** dedicated routes for Overview, My Tasks, Projects, Calendar, Activity, Workspace, Settings, Notifications, Messages, and Users.
- **Multi-workspace support:** switch between workspaces, create new ones, and gate features by tier (free / pro / business) with an upgrade modal.
- **Responsive layout:** collapsible sidebar for desktop and a mobile-friendly navigation drawer.
- **Theme switching:** light and dark mode support built into the dashboard shell.
- **Supabase authentication:** real sign-in, registration, recovery, verification, and account-status screens backed by Supabase Auth.
- **Browser persistence:** task lists, projects, workspaces, and the activity feed are saved locally in the browser.

The app ships with sample tasks, projects, and workspace content to demonstrate the interface.

## Tools

- [Next.js](https://nextjs.org/) 16 with the App Router.
- [React](https://react.dev/) 19.
- TypeScript (strict mode) across the app.
- [Tailwind CSS](https://tailwindcss.com/) 4.
- [Supabase](https://supabase.com/) (`@supabase/ssr`, `@supabase/supabase-js`) for authentication.
- [React Icons](https://react-icons.github.io/react-icons/).
- `uuid` for task identifiers.
- React Context for task, project, workspace, and theme state.

## Environment variables

Authentication requires a Supabase project. Copy `.env.sample` to `.env.local` and provide:

```bash
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

These values are read by the browser client, the server client, and the session proxy in `lib/supabase/`.

## Authentication routes

- `/` — redirects to `/login`
- `/login` — sign in
- `/register` — create an account
- `/forgot-password` — request password recovery
- `/reset-password` — choose a new password; use `?status=expired` to display an expired-link state
- `/verify-email` — verification instructions and resend UI
- `/verify-email/expired` — expired verification-link state
- `/auth/confirm` — route handler that verifies the Supabase OTP token (`email` and `recovery` types) and redirects to `/overview` or `/reset-password`
- `/auth/callback` — provider callback placeholder
- `/auth/error` — generic authentication error

Form rules are centralized in `components/auth/auth-validation.ts`. Reusable provider-confirmed completion views are in `components/auth/AuthCompletion.tsx`. The dashboard is protected in `app/(dashboard)/layout.tsx`, which reads the Supabase session and redirects unauthenticated users to `/login`.

## Dashboard routes

`overview`, `tasks`, `projects`, `calendar`, `activity`, `workspace`, `settings`, `notifications`, `messages`, and `users`. The primary sidebar navigation (Overview, My Tasks, Projects, Calendar, Activity, Settings) is defined in `config/route.ts`.

## Tech stack

- [Next.js](https://nextjs.org/) 16 with the App Router
- [React](https://react.dev/) 19
- TypeScript (`strict` mode)
- [Tailwind CSS](https://tailwindcss.com/) 4
- [Supabase](https://supabase.com/) for authentication
- [React Icons](https://react-icons.github.io/react-icons/)
- `uuid` for task identifiers
- React Context for task, project, workspace, and theme state management

## Getting started

### Prerequisites

- Node.js 20.9 or later
- npm
- A Supabase project (for authentication)

### Install and run

```bash
git clone https://github.com/geliettech/track.git
cd track
npm install
```

Copy `.env.sample` to `.env.local` and fill in your Supabase URL and publishable key, then:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production build

```bash
npm run build
npm run start
```

The production server runs on [http://localhost:3000](http://localhost:3000) by default.

## Project structure

```text
app/
  (auth)/
    layout.tsx
    forgot-password/page.tsx
    login/page.tsx
    register/page.tsx
    reset-password/page.tsx
    verify-email/expired/page.tsx
    verify-email/page.tsx
  (dashboard)/
    layout.tsx
    activity/page.tsx
    calendar/page.tsx
    messages/page.tsx
    notifications/page.tsx
    overview/page.tsx
    projects/page.tsx
    settings/page.tsx
    tasks/page.tsx
    users/page.tsx
    workspace/page.tsx
  auth/
    callback/page.tsx
    confirm/route.ts
    error/page.tsx
  globals.css
  layout.tsx
  page.tsx
config/
  route.ts
components/
  auth/
    AuthCompletion.tsx
    AuthForm.tsx
    AuthLayout.tsx
    AuthLoading.tsx
    AuthMessage.tsx
    AuthNotice.tsx
    AuthSubmitButton.tsx
    PasswordStrength.tsx
    VerifyEmailPanel.tsx
    auth-validation.ts
  billing/
    UpgradeModal.tsx
  layout/
    DashboardShell.tsx
    Header.tsx
    Sidebar.tsx
    WorkspaceSwitcher.tsx
  projects/
    ProjectDialog.tsx
  TaskBoard/
    TaskBoard.tsx
    TaskCard.tsx
  ConfirmDialog.tsx
  TaskDetailModal.tsx
  TaskDialog.tsx
context/
  DefaultTasks.ts
  ProjectContext.tsx
  Projects.ts
  TaskContext.tsx
  ThemeContext.tsx
  WorkspaceContext.tsx
  types.ts
lib/
  supabase/
    client.ts
    proxy.ts
    server.ts
proxy.ts
```

## Data and privacy

Task, project, workspace, and activity data are stored locally in the browser under keys such as `tasks`, `activity`, `projects`, `track_workspaces`, and `track_active_workspace`. Clearing site data removes the saved items, and the app restores the built-in sample content when no saved data is available. Authentication credentials and sessions are handled by Supabase and are not stored in application `localStorage` keys.

## Deployment

Track can be deployed to any host that supports Next.js applications, including [Vercel](https://vercel.com/). Use the standard Next.js deployment flow:

```bash
npm install
npm run build
npm run start
```

Configure the `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` environment variables in your hosting platform, and run the app from the project root.