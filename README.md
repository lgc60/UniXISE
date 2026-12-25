<div align="center">
  <img src="frontend/src/public/images/logos/logo_plus_transparent.png" alt="UniXISE Logo" width="500" />
  <h1>UniXISE</h1>
  <p><strong>UNIversity exercISE</strong></p>
</div>

**UniXISE** is a full-stack web platform designed for university students to practice exercises, simulate exams, review their work, and track their academic progress.

The platform combines a React/Vite frontend, a Node.js/Express backend, and a MySQL database into a single environment for university-level exercise and exam practice.

---

## ✨ Highlights

- 📚 Course-based exercise platform
- 🏷️ Tag-driven, randomized exercise-set and exam generation
- 📝 Multiple exercise types
- 💻 Integrated JavaScript/TypeScript programming workspace
- 🧪 Automatic test-case evaluation in a separate, restricted process
- 📈 Empirical algorithmic complexity verification
- 🎓 Timed exam simulations
- 🤖 AI Tutor for guided help and review Q&A
- 🔎 Detailed exercise and exam review
- 🏆 Points, rankings, and progress statistics
- 👤 User accounts and session-based authentication
- 🛠️ Full administration panel
- 🔐 Server-side authorization
- 🧩 Modular, component-based architecture (frontend and backend)
- 📱 Fully responsive UI, usable on desktop, tablet, and mobile
- 🗄️ MySQL-backed persistent data model

---

## 📖 Overview

The project started as a traditional web application and was progressively migrated to React, with a Node.js/Express backend.

![Home page](screenshots/home.png)

![Exercise workspace](screenshots/workspace.png)

---

# 🚀 Main Features

## 📝 Exercise Types

- Single-choice questions
- Multiple-choice questions
- Select/completion questions
- Open-answer questions
- Programming exercises (JavaScript/TypeScript)

Each type has its own evaluation logic.

## 🏷️ Tags & Exercise Selection

Exercises aren't picked one by one when starting an exercise set or exam — they're **generated from tags**. Each tag belongs to a course (`materia`) and is linked to any number of exercises (`esercizi_tag`, many-to-many). To start an `ESERCITAZIONE` or `ESAME`, the student picks a course and a list of `{ tag, quantita }` pairs — "N exercises tagged with X, M tagged with Y", and so on.

The backend then, per tag, randomly picks the requested quantity of `PUBBLICO` exercises carrying that tag, merges the results across all requested tags (deduplicating any exercise matched by more than one tag), and persists the final, ordered list as rows in `esercizi_esercitazioni` — this table is what actually defines "this exercise set contains these exercises, in this order", decoupling the *selection logic* (tags) from the *fixed content* of the resulting session. Exam simulations follow the exact same selection mechanism, with a server-side expiration timestamp layered on top (see below).

## 💻 Programming Workspace

Students write code directly in the browser, run it against predefined test cases, inspect individual results, and submit for an automatically calculated score. Exercises can also include algorithmic complexity requirements. Submitted code runs in a separate Node.js process, using the Permission Model, `node:vm`, timeouts and resource limits, so it does not run inside the main Express process.

> **Note:** according to the Node.js documentation, neither `node:vm` nor the Permission Model is a security boundary against malicious code. They reduce risk; a public deployment should add OS-level isolation (container or dedicated unprivileged user).

## 🧮 Complexity Assertions

For exercises with `evaluate_complexity = 1`, test cases can empirically check the time complexity of a solution (for example, catching a "binary search" that is actually O(n)) and can forbid native methods. See [docs/complexity.md](docs/complexity.md).

## 🤖 AI Tutor

An integrated AI assistant, powered by Groq, is available directly from the exercise workspace to support students with contextual, on-demand help.

- **During an exercise session:** the tutor guides the student step by step instead of giving the answer away. It provides progressive hints, and only reveals the full worked solution after a set number of attempts — encouraging genuine problem-solving rather than answer-copying.
- **During review of a submitted exercise set or exam:** the tutor switches to a free Q&A mode, answering questions about the exercises, the student's own answers, and the correct solutions — with no hint restrictions.
- **During a live exam simulation:** the tutor is disabled entirely, to preserve exam integrity.

The assistant opens as a slide-in side panel and supports Markdown and LaTeX rendering for clear, well-formatted explanations. Usage is rate-limited per user and globally to keep the feature sustainable at scale.

## 🎓 Exam Simulations

Users generate timed exam simulations based on a selected course and configured topics/tags. The server selects the exercises, stores the authoritative expiration timestamp, and handles submission, automatic evaluation (including programming test cases), scoring, and review — the frontend only displays the countdown.

## 🔎 Exercise and Exam Review

After completing an exercise or simulation, users can review submitted answers, results, test-case outcomes, scores, correct answers where applicable, and simulation statistics — with the AI Tutor available for follow-up questions.

## 🏆 Points and Rankings

UniXISE includes a point-based progression system. Rather than storing only a final balance, point changes are recorded as historical operations, enabling current balance, point history, course/exercise/exam statistics, and both course-specific and overall rankings.

## 🛠️ Administration

A dedicated administration panel lets admins manage users, courses, sessions, exercises and their content, tags, answer options, and programming test cases. Administrative routes are protected by server-side authorization middleware — frontend visibility is never relied on for security.

---

# 🧩 Modularity & Responsiveness

The frontend has a separate entry point per functional area and shares global components and contexts; the backend is split into route modules by domain over a common database layer. The UI is mobile-first and responsive.

---

# 🧱 Technology Stack

**Frontend:** React, Vite, JavaScript/JSX, HTML5, CSS3, Monaco Editor, TipTap

**Backend:** Node.js, Express.js, REST API, `express-session`, `bcrypt`, `dotenv`

**Database:** MySQL, `mysql2`, parameterized SQL queries

**Code Execution:** separate Node.js child processes, Permission Model, `node:vm`, execution timeouts, memory/output limits

**AI Tutor:** Groq API (LLM inference), server-side rate limiting

**Development:** npm, Git, GitHub, VS Code

---

# 🏗️ Architecture

```text
                         ┌─────────────────────┐
                         │       Browser       │
                         │     React / Vite    │
                         └──────────┬──────────┘
                                    │
                       HTTP / REST API requests
                                    │
                                    ▼
                         ┌─────────────────────┐
                         │   Node.js / Express │
                         └──────────┬──────────┘
                                    │
                 ┌──────────────────┼──────────────────┐
                 │                  │                  │
                 ▼                  ▼                  ▼
          ┌─────────────┐  ┌─────────────────┐  ┌─────────────┐
          │    MySQL    │  │ Code Execution  │  │  Groq API   │
          │   Database  │  │    Sandbox      │  │ (AI Tutor)  │
          └─────────────┘  └─────────────────┘  └─────────────┘
```

---

# 📁 Project Structure

```text
UniXISE/
│
├── server.js
├── package.json
│
├── conn/
│   └── db.js
│
├── routes/
│   ├── middleware/
│   ├── home/
│   ├── auth/
│   ├── corsi_workspace/
│   │   ├── complexity/
│   │   ├── sandbox/
│   │   └── tutor.js
│   └── admin/
│
├── services/
│   ├── groqClient.js
│   └── tutorRateLimiter.js
│
└── frontend/
    ├── vite.config.js
    ├── public/
    └── src/
        ├── home/
        ├── login_page/
        ├── register_page/
        ├── workspace/
        │   └── components/
        │       └── AITutorPanel.jsx
        ├── course_page/
        ├── admin/
        ├── user_manage/
        ├── error_page/
        └── global_components/
```

---

# 🗄️ Database

MySQL entities cover users, roles, courses, course sessions, exercises, exercise types, tags, exam simulations, exercise/exam relationships, user answers, test cases, answer options, and point movements. The backend communicates with MySQL exclusively through parameterized queries.

## Setting up the database

A full schema dump (`unixise.sql`) is provided, including table structure, foreign keys, and reference/seed data.

**Requirements:** MySQL 5.7+ or MariaDB 10.4+, InnoDB, `utf8mb4`.

**1. Create the database**

```sql
CREATE DATABASE unixise CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
```

**2. Import the dump**

```bash
mysql -u root -p unixise < unixise.sql
```

(or import the file through phpMyAdmin/another MySQL client — same effect.)

This creates every table with its foreign keys and auto-increment primary keys. Many relations use `ON DELETE CASCADE` (deleting a course also deletes its exercise sets, exam simulations and course resources), but a course that still has exercises, tags, uploaded images, role assignments or point records cannot be deleted until those are removed.

**3. Reference data you should keep**

The dump ships with sample content (courses, exercises, exam sessions, etc.) meant for local development — feel free to replace it with your own. Two tables, however, are **reference/lookup data referenced by ID in the application code**, not sample content, and must stay consistent with what the backend expects:

- `tipi_domanda` — exercise-type IDs (`CODICE`, `SCELTA_SINGOLA`, `SCELTA_MULTIPLA`, `RISPOSTA_APERTA`, `COMPLETAMENTO`, `SCELTA_SELECT`) are hardcoded by ID across frontend and backend logic.
- `ruoli` — role IDs used by the authorization middleware for administrative access.

**4. Create an administrator**

The sample user has no password. Register a new account from the app, then grant it the `SUPERUSER` role:

```sql
INSERT INTO permessi_ruoli_utenti (id_utente, id_ruolo, id_materia)
SELECT id, 3, NULL FROM utenti WHERE email = 'you@example.com';
```

**5. Persistent session storage**

The schema includes a `sessions` table matching the format expected by [`express-mysql-session`](https://www.npmjs.com/package/express-mysql-session) (`session_id`, `expires`, `data`). `server.js` uses `express-session`'s in-memory store by default, which is explicitly unsuitable for production (sessions are lost on restart and don't work across multiple processes). For any real deployment, install `express-mysql-session` and point it at this table instead:

```js
const MySQLStore = require("express-mysql-session")(session);
const sessionStore = new MySQLStore({}, db); // reuses the existing mysql2 pool

app.use(session({
    // ...existing options...
    store: sessionStore
}));
```

---

# 🔐 Authentication and Authorization

Authentication uses server-side sessions with HTTP-only cookies. Authorization is handled independently: administrative endpoints use dedicated server-side middleware, and ownership checks are enforced on the backend for user-specific data (answers, submissions, AI Tutor requests) — the frontend is never trusted as the security boundary.

---

# ⚙️ Configuration

Environment variables are used for sensitive/environment-specific configuration (session secret, DB credentials, Groq API key, rate-limit thresholds). The `.env` file is never committed to Git; the same variables are configured through the hosting provider in production.

Create a `.env` file in the project root with these settings:

<!-- TODO: replace the placeholder names with the ones read by the code (process.env.*) -->

```ini
SESSION_SECRET=
DB_HOST=
DB_USER=
DB_PASSWORD=
DB_NAME=unixise
GROQ_API_KEY=
# rate-limit thresholds for the AI Tutor
```

---

# 🚀 Running Locally

## Requirements

- Node.js **22.13.0 or newer**
- npm
- MySQL

## Steps

```bash
git clone https://github.com/lgc60/UniXISE.git
cd UniXISE

npm install

cd frontend
npm install
cd ..
```

Import the database schema (see [Database](#️-database) above) before starting the backend.

Create the `.env` file (see [Configuration](#️-configuration)), then:

```bash
npm start
```

In another terminal:

```bash
cd frontend
npm run dev
```

## Production build

```bash
cd frontend
npm run build
```

---

# 🔒 Security

- Session-based authentication with HTTP-only cookies
- Server-side authorization and ownership checks
- Parameterized SQL queries
- Programming code executed in a separate, resource-limited process
- Per-user and global rate limiting on the AI Tutor
- Sensitive configuration supplied via environment variables

---

# 📊 Project Status

**UniXISE is functionally complete.** The current version includes the user-facing platform, the administration panel, and the AI Tutor, and is being prepared for deployment.

---

# 🖼️ Screenshots

## Home

![Home page — mobile](screenshots/home_phone.png)
*The same home page on a mobile viewport, showing the platform's fully responsive layout.*

## Courses

![Course page — dark theme](screenshots/course_dark.png)
*A course page in dark theme, showing available exercise sets/exams and course-specific information.*

![Course page — light theme](screenshots/course_light.png)
*The same course page in light theme — theme switching is available platform-wide.*

![Course classification/ranking](screenshots/course_classification.png)
*Course-specific ranking, showing students' relative standing based on the points system.*

## Exercise Workspace

![Single-choice exercise](screenshots/workspace_singlechoice.png)
*A single-choice exercise type rendered in the workspace.*

![Exam simulation workspace](screenshots/workspace_exam.png)
*The workspace during a timed exam simulation, with the countdown to the server-side expiration.*

![Workspace — attempt/review view](screenshots/workspace_try.png)
*An exercise attempt in progress in the workspace.*

## AI Tutor

![AI Tutor panel](screenshots/tutor_AI.png)
*The AI Tutor side panel, providing guided, step-by-step help on an exercise.*

## Administration

![Admin console](screenshots/admin_console.png)
*The administration console, used to manage users, courses, exercises, and platform content.*

![Course management (admin)](screenshots/course_manage.png)
*Course management from the administration panel — sessions, exercises, and course-level configuration.*

---

# 🎯 Motivation

UniXISE was developed as a personal full-stack project focused on building a complete university exercise and exam platform from the ground up, providing practical experience with React/Vite, Node.js/Express, REST API design, MySQL, authentication/authorization, sandboxed code execution, automated evaluation, LLM integration, and production-oriented application architecture.

---

# 🔮 Future Improvements

- Production deployment
- More detailed user statistics and ranking systems
- Additional exercise types
- Automated database migrations
- Automated backend/frontend testing
- Expanded API documentation
- Further hardening of code execution
- Expanded AI Tutor capabilities

---

# ⚠️ Educational Content

Some educational material contained in the database may originate from university examinations, exercises, or other third-party educational material, and may be subject to rights held by the respective university, instructors, authors, or other rights holders. The source code and educational content should be considered separately when evaluating redistribution and licensing; where necessary, appropriate authorization should be obtained before publicly redistributing third-party educational material.

---

# 📄 License

Copyright © 2026 Giulio Palombo. All rights reserved: no open-source license is currently granted for the source code. Third-party educational content remains subject to the rights of its respective owners.

---

# 👨‍💻 Author

**Giulio Palombo**

UniXISE was developed as a personal full-stack web development project.

---

# Release Notes
[📋 Go to release notes](RELEASE_NOTES.md)
