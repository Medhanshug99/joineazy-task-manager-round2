# Joineazy Task Manager

A role-based full-stack web application for student group formation, assignment management, and submission tracking. Built for the Joineazy Full Stack Intern technical assessment.

## Overview

Students form their own groups, add members, and confirm assignment submissions once they've uploaded work externally (via OneDrive). Professors (admins) create assignments, target them at all students or specific groups, and track submission progress across a unified dashboard.

The system enforces two roles with distinct permissions:

- **Student** — creates/joins groups, views assignments, confirms submissions via a two-step verification flow, tracks group progress.
- **Admin (Professor)** — creates and edits assignments, targets specific groups or all students, monitors submission status and completion analytics.

## Tech Stack

- **Frontend:** React (Vite), Tailwind CSS, React Router
- **Backend:** Node.js, Express
- **Database:** PostgreSQL
- **Auth:** JWT (role-based, Student / Admin)
- **Containerization:** Docker, Docker Compose

## Setup & Run Instructions

### Prerequisites

- Docker Desktop installed and running
- Node.js 18+ (only needed if running outside Docker)

### Running with Docker (recommended)

1. Clone the repository:
   ```
   git clone https://github.com/Medhanshug99/joineazy-task-manager.git
   cd joineazy-task-manager
   ```

2. Copy the example environment file and adjust values if needed:
   ```
   cp backend/.env.example backend/.env
   ```

3. Start the full stack:
   ```
   docker-compose up --build
   ```

4. The app will be available at:
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:5000/api
   - Health check: http://localhost:5000/api/health

5. To stop the stack:
   ```
   docker-compose down
   ```

   To reset the database as well:
   ```
   docker-compose down -v
   ```

## Architecture Overview

```
Browser (React SPA)
      |
      | REST calls, JWT in Authorization header
      v
Express API (Node.js)
      |
      | parameterized SQL queries
      v
PostgreSQL
```

- The frontend is a single-page React app that communicates with the backend exclusively through a REST API, authenticating with a JWT stored client-side and attached to every request.
- The backend is organized in layers: routes define endpoints and attach middleware, controllers handle request/response logic, models contain all SQL queries. All queries are parameterized to prevent SQL injection.
- Role-based access is enforced with two middleware functions: `authenticateToken` (verifies the JWT) and `requireRole` (checks the decoded role against the route's requirement).
- Each service (frontend, backend, database) runs in its own Docker container, connected over a private Docker network. Only the frontend and backend ports are exposed to the host.

## Database Schema

Six tables model the core relationships:

- **users** — id, name, email, password_hash, role (`student` | `admin`)
- **groups** — id, name, created_by (references users)
- **group_members** — join table linking groups and students (many-to-many)
- **assignments** — id, title, description, due_date, onedrive_link, target_type (`all` | `specific`), created_by
- **assignment_targets** — join table linking assignments to specific groups, used only when target_type is `specific`
- **submissions** — one row per (assignment, group) pair, tracking status, who confirmed, and when

### Relationships

- A user can create many groups; a group belongs to one creator but has many members via `group_members`.
- An admin creates many assignments; an assignment optionally targets many groups via `assignment_targets`.
- Each (assignment, group) pair has at most one submission record, enforced with a unique constraint.

### ER Diagram

```
users ──< groups (created_by)
users ──< group_members >── groups
users ──< assignments (created_by)
assignments ──< assignment_targets >── groups
assignments ──< submissions >── groups
users ──< submissions (confirmed_by)
```

## API Endpoints

### Auth
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | /api/auth/register | Public | Register a new student or admin |
| POST | /api/auth/login | Public | Log in, returns JWT + user info |

### Groups
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | /api/groups | Student | Create a group (creator auto-added as member) |
| POST | /api/groups/:groupId/members | Student | Add a member by email |
| GET | /api/groups/:groupId | Authenticated | Get group details and members |
| GET | /api/groups/my-groups | Student | List groups the student belongs to |
| GET | /api/groups/all | Admin | List all groups in the system |

### Assignments
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | /api/assignments | Admin | Create an assignment, optionally with target groups |
| PUT | /api/assignments/:id | Admin (owner only) | Edit title, description, due date, or link |
| GET | /api/assignments | Authenticated | List assignments (admin: own; student: visible ones) |
| GET | /api/assignments/:id | Authenticated | Get assignment details |

### Submissions
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | /api/submissions/confirm | Student | Confirm a group's submission for an assignment |
| GET | /api/submissions/assignment/:assignmentId | Admin (owner only) | Per-group progress for one assignment |
| GET | /api/submissions/group/:groupId | Authenticated | All submissions for a given group |
| GET | /api/submissions/dashboard | Admin | Aggregate stats across all of an admin's assignments |

## Key Design Decisions

**JWT over sessions.** The frontend and backend are fully decoupled, and JWTs avoid the need for a shared session store, which keeps the backend stateless and simpler to run in a container.

**bcrypt for password hashing.** Salted, computationally expensive hashing resists brute-force and rainbow-table attacks in a way plain hashing does not.

**Database transactions for multi-step writes.** Creating an assignment along with its target groups is wrapped in a single transaction, so a failure partway through rolls back cleanly instead of leaving an assignment with no targets.

**`ON CONFLICT` for submission confirmation.** Two group members could attempt to confirm a submission at nearly the same time. Rather than checking for an existing row and then inserting (which is vulnerable to a race condition), the confirm endpoint uses a single atomic upsert, letting Postgres resolve the conflict at the database level.

**Two-step submission confirmation on the frontend.** Matching the brief's requirement, clicking "Yes, I have submitted" does not call the API. It only reveals a second confirmation step; the network request fires solely on the explicit "Confirm" click, reducing accidental submissions.

**Ledger-inspired design system.** The interface is styled around the idea of a professor's record book rather than a generic dashboard template — hairline rules, monospace status tags in brackets (e.g. `[confirmed]`, `[pending]`), and a serif/sans/mono type pairing. Both light and dark themes are implemented as CSS variables toggled through a single `data-theme` attribute, with the choice persisted in local storage.

## Known Limitations

- No automated test suite; verification was done through manual and scripted end-to-end testing against a live Postgres instance.
- No password reset or email verification flow — out of scope for this assessment.
- Submission status on the student's assignment list is resolved with a client-side join across two endpoints rather than a single backend query; a dedicated endpoint would reduce round trips.

## Demo Credentials

For quick testing, register new accounts through the UI, or use:

- Student: any email registered with role `student`
- Admin: any email registered with role `admin`

No seed data is included by default; the schema is created fresh via the migration in `backend/migrations/001_init.sql` on first run.