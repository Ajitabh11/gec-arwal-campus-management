# CampusEvents – Complete College Event Management project
Standalone full-stack implementation of the CampusEvents dashboard: **Next.js (React), Tailwind CSS, Node.js, Express and MongoDB (Mongoose)**.

The design uses a white/light-grey content area, navy blue fixed sidebar and dark green highlights. The dashboard contains a registration chart, event category breakdown, recent registrations, calendar, upcoming events and announcements. Each navigation item has its own Next.js route. Classes, Lessons, Assignments and Attendance are excluded.

## 1. Prerequisites

- Node.js 20 or later and npm
- A running MongoDB database (local MongoDB Community Server or your own MongoDB Atlas database)
- VS Code (optional)

This is a separate project, not a patch for your existing deployed MERN repository. Do not replace that project until its API and data migration have been reviewed. Do not reuse an existing production database for testing.

## 2. Setup (Windows PowerShell, from project root)

Open the extracted `campusevents-fullstack` folder in VS Code, open the terminal, and run:

```powershell
npm ci
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env.local
code backend\.env
```

Edit **backend/.env**:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/campusevents
APP_ORIGIN=http://localhost:3000
ADMIN_NAME=College Administrator
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=REPLACE_WITH_YOUR_OWN_STRONG_PASSWORD
DEMO_TEACHER_EMAIL=teacher@example.com
DEMO_TEACHER_PASSWORD=REPLACE_WITH_A_DIFFERENT_STRONG_PASSWORD
DEMO_STUDENT_EMAIL=student@example.com
DEMO_STUDENT_PASSWORD=REPLACE_WITH_ANOTHER_STRONG_PASSWORD
```

Replace the passwords with different, unique passwords (minimum 12 characters), and use a database URI that you own. For Atlas, use your own connection string and a separate database named campusevents or another test database. Do not share database credentials or commit .env files. Ensure the database is reachable from your machine.

`frontend/.env.local`:

```env
BACKEND_URL=http://localhost:5000
```

## 3. Create accounts

Create the first administrator:

```powershell
npm run seed:admin
```

Optional: add sample events, announcements, students, one teacher and one student login. Set the demo passwords first.

```powershell
npm run seed:demo
```

The seed uses the email/password values you set in backend/.env. Existing accounts are not overwritten. Sample seed records are illustrative, not real college records.

## 4. Run the project

Open two VS Code terminals from the project root.

Terminal 1 (backend):
```powershell
npm run dev:backend
```

Terminal 2 (frontend):
```powershell
npm run dev:frontend
```

Visit **http://localhost:3000**. Sign in using the ADMIN_EMAIL and ADMIN_PASSWORD that you set, or the optional demo teacher/student credentials. You can also create a Student account from the login screen.

Backend health endpoint: http://localhost:5000/api/health

## 5. Role-based functionality

| Page / feature | Admin | Teacher | Student |
|---|---|---|---|
| Dashboard and calendar | All authorized data | Assigned data | Own data / visible events |
| Teachers, students, parents | Manage | View relevant student records | Own student record |
| Subjects, exams, results | Manage | View assigned subjects and results | Own published results |
| Events | Create/edit/delete | View assigned events | Browse and register |
| Registrations | Manage | Approve/reject assigned-event registrations | Register, view own, withdraw pending |
| Announcements | Create/edit/delete | View published | View published |
| Messages | In-app messages | Message administration | Message administration |
| Account | Profile/password/preferences | Profile/password/preferences | Profile/password/preferences |

Add a teacher from the Admin → Teachers page and supply a login password (optional for record creation, required to allow login). The teacher's assigned events are determined using the event Coordinator field. Admin can create student accounts the same way. Public signup creates only student accounts. Users do not choose their roles on sign-in.

## 6. API and database

The frontend calls relative /api routes. Next.js rewrites them to the Express backend configured in BACKEND_URL, so the session cookie is same-origin with the frontend. Authentication uses random session tokens, stored hashed in MongoDB, with an HttpOnly, SameSite cookie. Passwords are salted and hashed using Node.js scrypt. Session expiration and logout are implemented. Role and record-level access checks run in Express, not only the frontend. Request fields are validated and sensitive fields are not included in dashboard data.

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/health | Database connection health |
| POST | /api/auth/login | Login |
| POST | /api/auth/register | Student signup |
| GET | /api/auth/me | Current user |
| POST | /api/auth/logout | End session |
| GET | /api/dashboard | Authorized resources for Dashboard |
| GET | /api/:resource | List authorized records |
| GET | /api/:resource/:id | View authorized record |
| POST | /api/:resource | Create authorized record |
| PATCH | /api/:resource/:id | Update authorized fields |
| DELETE | /api/:resource/:id | Delete authorized record |
| PATCH | /api/account | Edit current profile |
| PATCH | /api/account/password | Change password, revoke sessions |
| PATCH | /api/account/settings | Save notification preferences |

Resources: teachers, students, parents, subjects, exams, results, events, registrations, messages, announcements. Each has a Mongoose model with validation and stable identifiers. Duplicate event registrations are prevented by a database unique index. Deletions that would orphan linked records are blocked.

## 7. Project structure

```
campusevents-fullstack/
├── package.json
├── package-lock.json
├── .gitignore
├── README.md
├── frontend/
│   ├── app/
│   │   ├── [[...section]]/page.jsx
│   │   ├── layout.jsx
│   │   └── globals.css
│   ├── components/
│   │   ├── CampusPortal.jsx
│   │   ├── widgets.jsx
│   │   ├── api.js
│   │   └── config.js
│   ├── .env.example
│   ├── package.json
│   ├── next.config.mjs
│   ├── postcss.config.js
│   └── tailwind.config.js
└── backend/
    ├── src/
    │   ├── app.js
    │   ├── server.js
    │   ├── seed.js
    │   ├── models/index.js
    │   ├── routes/auth.js
    │   ├── routes/account.js
    │   ├── routes/records.js
    │   └── lib/
    ├── test/
    │   ├── core.test.js
    │   └── api.test.js
    ├── .env.example
    └── package.json
```

## 8. Build and test

```powershell
npm test
npm run build
```

To run the database integration test with a MongoDB server that you control:

```powershell
$env:TEST_MONGODB_URI = "mongodb://127.0.0.1:27017"
npm test
Remove-Item Env:TEST_MONGODB_URI
```

The integration test creates and drops its own randomly named disposable test database. Never point tests at a production database account. The production Next.js build and non-database tests passed when packaged. A real MongoDB process could not start in the build workspace, so the live-database test was skipped. Run it locally after connecting your own MongoDB.

## 9. GitHub and Render

Use a new repository or a dedicated branch until you decide how to migrate your existing project. Keep the project root (including both workspaces and package-lock.json) in the repository.

- Backend: deploy as a Node web service from the repository root. Build command: `npm ci`. Start command: `npm run start:backend`. Set MONGODB_URI, NODE_ENV=production, APP_ORIGIN to the exact HTTPS frontend origin. Use the host-provided PORT. Set TRUST_PROXY_HOPS only after verifying the trusted reverse-proxy configuration.
- Frontend: deploy as a Node web service (not a static HTML site) from the repository root. Build command: `npm ci && npm run build`. Start command: `npm run start:frontend`. Set BACKEND_URL to the backend HTTPS URL **before the frontend build**.
- Seed the admin from a trusted machine or authorized deployment shell with the same database and seed variables. Remove seed passwords from deployment environment after account creation when no longer needed.
- Production sessions require HTTPS. Restrict your MongoDB user and network access to the required services. Never expose .env credentials.
- Test login, assigned-event authorization and registration flow before using real college data.

## Implementation limits

This is a full-stack starter for the requested dashboard, not a drop-in migration of the original repository. It does not include student email verification, password recovery or real email/SMS notifications; settings store preferences only. Public signup should be restricted to verified/approved college students before use with real college records. Capacity is checked when approving registrations, but the check is not transactional under high concurrency; add a transactional capacity workflow before large-scale registration. Resource lists return up to 2,000 records; add server pagination for larger deployments. Review role policy, data privacy and deployment security with the college before going live.
