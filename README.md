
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
- [Deployment](#deployment)

---

## Features

### Dashboard and Productivity
- **Overview Dashboard:** Summary cards, priority metrics, completion statistics, due-date tracking, and searchable task views.
- **Task Management:** Create, edit, move, complete, reopen, and delete tasks.
- **Project Workspaces:** Organize tasks by project with project-level progress tracking.
- **Activity Tracking:** Monitor workspace activities through an activity feed.

### Workspace Management
- Dedicated navigation for Overview, My Tasks, Projects, Calendar, Activity, Workspace, Settings, Notifications, Messages, and Users.
- Multi-workspace support with workspace creation and switching.
- Subscription tiers (Free, Pro, and Business) with upgrade modal functionality.
- Collapsible desktop sidebar and responsive mobile navigation.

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
- Persistent browser-based storage for tasks, projects, workspaces, and activity data.
- Preloaded sample content for demonstration purposes.

> **Note:** Supabase currently handles authentication. Task, project, workspace, and activity data are stored in the browser using `localStorage`. These features do not yet have database persistence or cloud synchronization.

---

## Tech Stack

| Technology | Purpose |
|---|---|
| [Next.js 16](https://nextjs.org/) | React framework and App Router |
| [React 19](https://react.dev/) | UI development |
| [TypeScript](https://www.typescriptlang.org/) | Type safety (strict mode) |
| [Tailwind CSS 4](https://tailwindcss.com/) | Styling and responsive design |
| [Supabase](https://supabase.com/) | Authentication and session management |
| [React Icons](https://react-icons.github.io/react-icons/) | Icon library |
| `uuid` | Unique task identifiers |
| React Context | Application state management |
| `localStorage` | Browser-based data persistence |

---

## Getting Started

### Prerequisites

Ensure you have the following installed:

- Node.js 20.9 or later
- npm
- Git
- A Supabase project

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/geliettech/track.git
   ```

2. Navigate to the project directory:

   ```bash
   cd track
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Configure your environment variables (see [Environment Variables](#environment-variables)).

5. Start the development server:

   ```bash
   npm run dev
   ```

6. Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Environment Variables

Track uses Supabase for authentication.

Create a `.env.local` file in the project root by copying `.env.sample`:

```bash
cp .env.sample .env.local
```

Add your Supabase project credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

These environment variables are used by the browser client, server client, and session proxy located in `lib/supabase/`.

**Important:** Never expose your Supabase secret or service-role key in client-side code or commit private credentials to GitHub.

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
│       ├── proxy.ts
│       └── server.ts
├── proxy.ts
├── .env.sample
├── package.json
└── README.md
```

---

## Data Storage and Privacy

Track currently uses browser storage for application data.

The following information is persisted locally:

| Data | Storage |
|---|---|
| Tasks | `tasks` |
| Activity feed | `activity` |
| Projects | `projects` |
| Workspaces | `track_workspaces` |
| Active workspace | `track_active_workspace` |

### Important Considerations

- Application data is stored in the user's browser using `localStorage`.
- Clearing browser site data removes locally persisted application data.
- Built-in sample content is restored when saved data is unavailable.
- Authentication credentials and sessions are managed by Supabase.
- Task and project data are not currently synchronized across devices.

---

## Git Workflow

Track follows a feature-branch workflow to keep development organized and maintain a stable main branch.

### Branch Naming Convention

Use descriptive branch names with the appropriate prefix and GitHub issue number.

| Type | Prefix | Example |
|---|---|---|
| New feature | `feature/` | `feature/issue-123-auth` |
| Bug fix | `fix/` | `fix/issue-124-login` |
| Refactoring | `refactor/` | `refactor/issue-125-api` |
| Documentation | `docs/` | `docs/issue-126-readme` |
| Maintenance / Chores | `chore/` | `chore/issue-127-readme` |

### Creating a Branch from an Issue

1. Make sure your working tree is clean:

   ```bash
   git status
   ```

2. Switch to the main branch:

   ```bash
   git switch main
   ```

3. Pull the latest changes:

   ```bash
   git pull origin main
   ```

4. Create a branch using the appropriate naming convention:

   ```bash
   git switch -c feature/issue-123-auth
   ```

5. Push your branch to GitHub:

   ```bash
   git push -u origin feature/issue-123-auth
   ```

### Commit Message Convention

Use clear, descriptive commit messages.

```text
feat: add user authentication
fix: resolve login validation error
refactor: improve task context
docs: update project README
chore: update dependencies
```

### Pull Requests

- Create pull requests against `main`.
- Reference the associated GitHub issue.
- Keep pull requests focused on a single issue or related task.
- Provide a clear description of the changes.
- Test your changes before requesting a review.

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

1. Push your changes to GitHub.
2. Import the repository into Vercel.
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