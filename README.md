# ApplyTrack

A placement tracker for NITW students, built with the MERN stack (MongoDB, Express, React, Node.js).

The placement cell posts company drives. Each student signs in with their college email, sees only the drives open to their department, applies, and tracks the progress of every application.

## Features

- Sign in with a college email (`@student.nitw.ac.in`)
- Admin page to post drives (company, role, package, stipend, location, work mode, minimum CGPA, eligible departments, last date, description)
- Students see only the drives their department is eligible for
- Applied / Not applied marking on every drive
- Track each application: Applied, Interview, Offer or Rejected, with notes
- Dashboard with count cards, status bars and upcoming deadlines
- Deadlines page grouped into Upcoming, Due today and Overdue
- Server-side checks: eligibility, deadline, duplicate applications, ownership

## Tech stack

- **Frontend:** React (Vite), React Router, Fetch API
- **Backend:** Node.js, Express.js, Mongoose
- **Database:** MongoDB Atlas

## Project structure

```
applytrack/
  client/src/
    api/          api.js (API address and fetch helper)
    components/   Sidebar, Topbar, ProtectedPage
    pages/
      student/    Dashboard, Drives, MyApplications, Deadlines
      admin/      AdminHome, PostDrive
      shared/     SignIn, About
    utils/        user.js, constants.js
    styles/       base, layout, components, login
  server/
    config/       db.js
    middleware/   checkAdmin.js
    models/       User, Drive, Application
    routes/       userRoutes, driveRoutes, applicationRoutes
    server.js
```

## Setup

### 1. Requirements

- Node.js 20 or higher
- A free MongoDB Atlas cluster

### 2. Clone and install

```bash
git clone https://github.com/SourabhAM13107/applytrack.git
cd applytrack

cd server
npm install

cd ../client
npm install
```

### 3. Create `server/.env`

```
PORT=5001
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-address>/applytrack
```

Use a password with only letters and numbers. Never commit this file.

### 4. Run the app

Open two terminals.

```bash
# Terminal 1
cd server
npm run dev
```

```bash
# Terminal 2
cd client
npm run dev
```

Then open `http://localhost:5173`.

### 5. Make an admin

Sign in once to create your account. In MongoDB Atlas, open the `users` collection, edit your record and change `role` from `student` to `admin`. Sign out and sign in again to see the Post Drive page.

## API overview

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/users/signin` | Find or create a student by email |
| POST | `/api/drives` | Admin posts a drive |
| GET | `/api/drives?userId=` | List drives the student is eligible for |
| POST | `/api/applications` | Apply to a drive |
| GET | `/api/applications?userId=` | List a student's applications |
| PUT | `/api/applications/:id` | Update status and notes |
| GET | `/api/applications/stats?userId=` | Counts by status |

## Known limitations

This is a learning project, not a production system.

- There are no passwords. Sign-in only checks that the email ends with `@student.nitw.ac.in`, so anyone who knows a student's email can sign in as them.
- The server trusts the `userId` sent by the browser, so the admin and ownership checks can be bypassed by a determined user.
- Placement cell mails are not read automatically. The admin enters each drive by hand.

## Future improvements

- Password or one-time-code login, with JWT sessions
- Email verification of college addresses
- Search, filters and sorting on the drives list
- Responsive design and styling
- Deployment