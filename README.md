
# Track

**Track** is a responsive productivity dashboard designed to help individuals and teams plan, prioritize, organize, and track work across multiple projects and workspaces.

Built with Next.js, React, TypeScript, and Tailwind CSS, Track provides a modern workspace experience with task management, project organization, activity tracking, and Supabase-powered authentication.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Authentication](#authentication)
- [Dashboard Routes](#dashboard-routes)
- [Project Structure](#project-structure)
- [Data Storage and Privacy](#data-storage-and-privacy)
- [Git Workflow](#git-workflow)
- [Production Build](#production-build)
- [Deployment](#deployment)
- [License](#license)

---

## Features

### Dashboard and Productivity

- **Overview Dashboard:** Summary cards, priority metrics, completion statistics, due-date tracking, and searchable task views.
- **Task Management:** Create, edit, move, complete, reopen, and delete tasks.
- **Project Workspaces:** Organize tasks by project with project-level progress tracking.
- **Activity Tracking:** Monitor workspace activities through an activity feed.

### Workspace Management

- Dedicated navigation for Overview, My Tasks, Projects, Calendar, Activity, and Settings.
- Multi-workspace support with workspace creation, switching, and deletion.
- Workspace deletion with ownership protection (cannot delete your only workspace).
- Subscription tiers (Free, Pro, and Business) with upgrade modal functionality.
- Collapsible desktop sidebar and responsive mobile navigation.
- Account settings: profile editing, password change, workspace deletion, and account deletion.
### Authentication and Security

- Supabase-powered authentication.
- User registration and sign-in.
- Email verification.
- Password recovery and reset.
- Session refresh and protected dashboard routes.
- Authentication completion and error handling.

### User Experience

- Responsive interface for desktop, tablet, and mobile.
- Light and dark theme support.
- **Cloud Data Persistence:** Tasks, projects, workspaces, and activity data are stored in Supabase and synced across devices (replacing browser `localStorage`).

> **Note:** Supabase handles both authentication and database persistence. Task, project,
> workspace, and activity data are stored in Supabase tables scoped to each authenticated user
> (via Row Level Security), replacing browser `localStorage`. Data syncs across devices once the
> database schema has been set up (see `scripts/setup-database.sql`).

---

## Tech Stack

| Technology | Purpose |
|---|---|
| [Next.js 16](https://nextjs.org/) | React framework and App Router |
| [React 19](https://react.dev/) | UI development |
| [TypeScript](https://www.typescriptlang.org/) | Type safety (strict mode) |
| [Tailwind CSS 4](https://tailwindcss.com/) | Styling and responsive design |
| [Supabase Auth](https://supabase.com/) | Authentication and session management |
| [React Icons](https://react-icons.github.io/react-icons/) | Icon library |
| `uuid` | Unique task identifiers |
| React Context | Application state management |
| \`localStorage\` | Browser theme preference only |
| Supabase | Cloud database persistence with Row Level Security |

---

## Getting Started

### Source Code Access

Track is maintained in a read-only GitHub repository. Direct cloning and direct repository contributions are not available.

To work on the project, obtain the source code and the necessary development access through the repository owner or an authorized contributor.

---

## Authentication

Track uses Supabase Auth to manage user authentication and sessions.

### Authentication Routes

| Route | Description |
|---|---|
| `/` | Redirects users to `/login` |
| `/login` | User sign-in |
| `/register` | Account registration |
| `/forgot-password` | Request password recovery |
| `/reset-password` | Set a new password |
| `/verify-email` | Email verification instructions |
| `/verify-email/expired` | Expired verification-link state |
| `/auth/confirm` | Verifies Supabase OTP tokens |
| `/auth/callback` | Authentication provider callback placeholder |
| `/auth/error` | Authentication error page |

### Authentication Architecture

- Form validation is centralized in `components/auth/auth-validation.ts`.
- Reusable authentication completion views are implemented in `components/auth/AuthCompletion.tsx`.
- Supabase client configuration is maintained in `lib/supabase/`.
- Dashboard routes are protected through `app/(dashboard)/layout.tsx`.
- Unauthenticated users are redirected to `/login`.
- The confirmation route handles email verification and password recovery tokens.

---

## Dashboard Routes

The dashboard includes the following workspace routes:

| Route | Description |
|---|---|
| `/overview` | Productivity overview and task metrics |
| `/tasks` | Task management |
| `/projects` | Project organization |
| `/calendar` | Calendar interface |
| `/activity` | Workspace activity feed |
| `/workspace` | Workspace management |
| `/settings` | Application settings |
| `/notifications` | Notifications |
| `/messages` | Messages |
| `/users` | User management |

Primary sidebar navigation is configured in `config/route.ts`.

---

## Project Structure

```text
track/
├── app/
│   ├── (auth)/
│   │   ├── layout.tsx
│   │   ├── forgot-password/
│   │   ├── login/
│   │   ├── register/
│   │   ├── reset-password/
│   │   └── verify-email/
│   ├── (dashboard)/
│   │   ├── layout.tsx
│   │   ├── activity/
│   │   ├── calendar/
│   │   ├── messages/
│   │   ├── notifications/
│   │   ├── overview/
│   │   ├── projects/
│   │   ├── settings/
│   │   ├── tasks/
│   │   ├── users/
│   │   └── workspace/
│   ├── auth/
│   │   ├── callback/
│   │   ├── confirm/
│   │   └── error/
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── auth/
│   ├── billing/
│   ├── layout/
│   ├── projects/
│   ├── TaskBoard/
│   ├── ConfirmDialog.tsx
│   ├── TaskDetailModal.tsx
│   └── TaskDialog.tsx
├── config/
│   └── route.ts
├── context/
│   ├── DefaultTasks.ts
│   ├── ProjectContext.tsx
│   ├── Projects.ts
│   ├── TaskContext.tsx
│   ├── ThemeContext.tsx
│   ├── WorkspaceContext.tsx
│   └── types.ts
├── lib/
│   └── supabase/
│       ├── client.ts
│       ├── db.ts
│       ├── proxy.ts
│       └── server.ts
├── scripts/
│   └── setup-database.sql
├── proxy.ts
├── .env.sample
├── package.json
└── README.md
```

---

## Data Storage and Privacy

Track stores application data in Supabase (cloud database), scoped to each authenticated user
via Row Level Security, instead of browser `localStorage`.

The following information is persisted in Supabase:

| Data | Table |
|---|---|
| Tasks | `tasks` |
| Activity feed | `activity_events` |
| Projects | `projects` |
| Workspaces | `workspaces` |
| Active workspace | `user_settings` |
| User profiles | `profiles` |

### Important Considerations

- Application data is stored in Supabase and is available across devices once signed in.
- Each user can only read and write their own rows (enforced by Row Level Security).
- Database tables must be created before data persistence works: run `scripts/setup-database.sql`
  in the Supabase SQL Editor for your project.
- Clearing browser site data does not remove cloud data; signing out and back in restores it.
- New workspaces start empty — there is no pre-loaded sample dataset.
- Authentication credentials and sessions are managed by Supabase Auth.

---

## Git Workflow

Track follows an issue based development workflow to keep development organized and maintain a stable `main` branch.

### Branch Naming Convention

Use descriptive branch names with the corresponding GitHub issue number.

Do not use additional type prefixes.

| Type | Example |
|---|---|
| New feature | `123-auth` |
| Bug fix | `124-login` |
| Refactoring | `125-api` |
| Documentation | `126-readme` |
| Maintenance / Chores | `127-readme` |

### Switching to an Issue Branch

When working on an existing GitHub issue, follow these steps to switch to its corresponding branch.

1. Check your working tree:

   ```bash
   git status
   ```

2. Switch to the main branch:

   ```bash
   git checkout main
   ```

3. Fetch the latest changes from the remote repository:

   ```bash
   git fetch origin
   ```

4. Check out the branch associated with the GitHub issue:

   ```bash
   git checkout <issue-branch>
   ```

5. Confirm that you are on the correct branch:

   ```bash
   git branch --show-current
   ```

Replace `<issue-branch>` with the actual branch name created for the issue.


### Creating a New Branch

If a branch has not already been created for the issue, create one from create branch botton on issue on github.



### Commit Message Convention

Use clear, descriptive commit messages following conventional commit prefixes.

```text
feat: add user authentication
fix: resolve login validation error
refactor: improve task context
docs: update project README
chore: update dependencies
```

| Prefix | Purpose |
|---|---|
| `feat:` | Introduce a new feature |
| `fix:` | Fix a bug |
| `refactor:` | Improve existing code without changing functionality |
| `docs:` | Documentation changes |
| `style:` | Code formatting and styling changes |
| `test:` | Add or update tests |
| `chore:` | Maintenance tasks and dependencies |

### Pull Requests

- Associate every contribution with an existing GitHub issue.
- Follow the issue branch naming convention.
- Keep changes focused on the assigned issue.
- Submit proposed changes through the repository's approved contribution process.
- Include a clear description of the changes.
- Reference the associated GitHub issue.
- Test your changes before submitting them.
- Direct pushes to the read-only repository are not permitted.

---

## Production Build

To create and run a production build:

```bash
npm run build
npm run start
```

The production server runs on [http://localhost:3000](http://localhost:3000) by default.

---

## Deployment

Track can be deployed to platforms that support Next.js applications, including [Vercel](https://vercel.com/).

### Deployment Steps

1. Obtain the necessary deployment access.
2. Configure the project in Vercel.
3. Configure the required environment variables:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=your-project-url
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   ```

4. Configure the appropriate Supabase authentication redirect URLs for your production domain.
5. Deploy the application.

Vercel will build and deploy the application using the standard Next.js deployment configuration.

---

## License

This project is maintained by [@geliettech](https://github.com/geliettech).