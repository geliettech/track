# Track

<p align="center">
  <strong>A modern productivity and project management workspace.</strong>
</p>

<p align="center">
  Organize tasks, manage projects, collaborate across workspaces, and stay productive with Track.
</p>

---

## About Track

**Track** is a modern, responsive productivity and project management application designed to help individuals and teams organize, prioritize, and manage their work efficiently.

Built with Next.js, React, TypeScript, Tailwind CSS, and Supabase, Track provides a centralized workspace for task management, project organization, team collaboration, activity tracking, and account management.

### Live Application

https://track-t2.vercel.app/

---

## Features

### Dashboard and Productivity

- Productivity overview and dashboard metrics.
- Task creation, editing, completion, and deletion.
- Task priorities and status management.
- Due dates and progress tracking.
- Searchable task views.

### Project Management

- Create and organize projects.
- Project descriptions and deadlines.
- Project-level task organization.
- Project progress tracking.

### Workspace Management

- Multiple workspace support.
- Workspace creation, switching, and management.
- Workspace membership and role management.
- Free, Pro, and Business subscription tiers.

### Collaboration

- Workspace conversations.
- Direct messaging interface.
- Activity feed and history.
- Member management.

### Authentication and Security

- Supabase authentication.
- User registration and login.
- Email verification.
- Password recovery and reset.
- Protected dashboard routes.
- User-scoped database access with Row Level Security.

### User Experience

- Responsive desktop and mobile interface.
- Light and dark themes.
- Centralized account settings.
- Modern dashboard navigation.

---

## Technology Stack

| Technology     | Purpose                      |
| -------------- | ---------------------------- |
| Next.js 16     | React framework              |
| React 19       | User interface               |
| TypeScript     | Type safety                  |
| Tailwind CSS 4 | Styling                      |
| Supabase       | Authentication and database  |
| PostgreSQL     | Data persistence             |
| React Context  | Application state management |
| React Icons    | Interface icons              |

---

## Application Routes

### Authentication

| Route              | Description                 |
| ------------------ | --------------------------- |
| `/login`           | User login                  |
| `/register`        | Account registration        |
| `/forgot-password` | Password recovery           |
| `/reset-password`  | Password reset              |
| `/verify-email`    | Email verification          |
| `/auth/confirm`    | Authentication confirmation |
| `/auth/error`      | Authentication error        |

### Dashboard

| Route            | Description           |
| ---------------- | --------------------- |
| `/overview`      | Productivity overview |
| `/tasks`         | Task management       |
| `/projects`      | Project management    |
| `/calendar`      | Calendar              |
| `/activity`      | Activity history      |
| `/workspace`     | Workspace management  |
| `/messages`      | Conversations         |
| `/notifications` | Notifications         |
| `/users`         | User management       |
| `/settings`      | Account settings      |

---

## Database Architecture

Track uses Supabase for authentication and persistent application data.

The database includes:

- `profiles`
- `tasks`
- `projects`
- `activity_events`
- `workspaces`
- `workspace_members`
- `conversations`
- `messages`
- `user_settings`

Database initialization is maintained in:

`scripts/setup-database.sql`

Row Level Security policies are used to restrict access to user-owned records.

---

## Development Environment

Track is a proprietary application. Its source code is not publicly available for unrestricted development or redistribution.

Development access is granted exclusively by the project owner.

Authorized developers must obtain permission and the necessary repository access before accessing or working with the source code.

---

## Repository Access Policy

**Track is proprietary software owned and maintained by @geliettech.**

This repository is intended exclusively for the project owner and individuals explicitly authorized by the owner.

The following activities are prohibited without prior written authorization:

- Cloning or downloading the source code.
- Copying or redistributing project files.
- Modifying or creating derivative versions.
- Publishing the source code or substantial portions of it.
- Using the source code in another commercial or personal project.
- Sharing repository access or credentials with unauthorized individuals.

### Authorized Access

Access to the repository is granted at the sole discretion of the project owner.

Being able to view the repository does not automatically grant permission to use, reproduce, distribute, or commercially exploit its source code.

All authorized contributors must comply with the owner's access requirements and applicable intellectual property terms.

Unauthorized access or use may result in access revocation and appropriate legal action.

---

## Intellectual Property and Copyright

Copyright © 2026 Track. All rights reserved.

Track, including its source code, application architecture, design, interface, features, and associated materials, is proprietary intellectual property of its owner, except for third-party components governed by their respective licenses.

No license or permission to reproduce, modify, distribute, or commercially exploit this software is granted through access to this repository.

**No part of this project may be copied, reproduced, distributed, or reused without prior written permission from the copyright owner.**

---

## Project Ownership

**Maintained by:** [@geliettech](https://github.com/geliettech)

**Application:** https://track-t2.vercel.app/

**Repository:** https://github.com/geliettech/track

For authorized access, licensing enquiries, or collaboration requests, contact the project owner through GitHub.

---

<p align="center">
  <strong>Track — Plan. Organize. Accomplish.</strong>
</p>

<p align="center">
  Proprietary Software · All Rights Reserved
</p>
