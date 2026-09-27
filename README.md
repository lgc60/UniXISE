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
- 🧪 Automatic test-case evaluation in a sandboxed environment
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

UniXISE provides a single environment where students can:

- practice exercises organized by university course and topic;
- complete timed exam simulations;
- submit and review their answers, with optional AI Tutor support;
- solve programming exercises directly in the browser;
- receive automatic scores;
- track their points and statistics;
- compare their progress through course and overall rankings.

The platform also includes a dedicated administration area for managing users, courses, exercises, sessions, tags, answer options, and programming test cases.

The project originally started as a traditional web application and was progressively migrated to React while the backend was developed with Node.js and Express.

---

# 🚀 Main Features

## 👤 User Management

- Registration, login, logout
- Session-based authentication
- Account management and user profiles
- Role-based access control
- Protected administrative functionality

## 📚 Courses and Exercises

Exercises are organized around university courses and can be associated with topics and tags. The platform supports course/session management, exercise tagging, multiple exercise types, dynamic exercise workspaces, and both mathematical and programming content.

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

Students write code directly in the browser, run it against predefined test cases, inspect individual results, and submit for an automatically calculated score. Exercises can also include algorithmic complexity requirements. Submitted code runs in an isolated sandbox (separate Node.js process, Permission Model, `node:vm`, timeouts and resource limits) so untrusted code execution never touches the main Express process.

## 🧮 Complexity Assertions

For exercises with `evaluate_complexity = 1`, a helper library (`_helpers.js`) is injected into the sandboxed VM before the test cases run. It lets test cases **empirically verify** that a student's solution actually has the declared time complexity, instead of only checking correctness — catching, for example, a "binary search" that's secretly O(n).

The core idea: the student's function is called on inputs of growing size (default scale ×10), while a `Proxy` counts how many times the algorithm touches the data structure (array indices, tree fields, graph/matrix cells). The observed growth ratio between consecutive sizes is then compared — with a ±55% tolerance — against the ratio expected for the declared complexity class.

**Supported complexity classes** (`classKey`): `O(1)`, `O(log n)` (`LOGN`), `O(n)` (`N`), `O(n log n)` (`NLOGN`), `O(n^2)` (`N2`), `O(V+E)` (`V_E`).

**Available assertions**, one per data structure:

| Function | Use for | `generator(n)` returns |
|---|---|---|
| `assertArrayComplexity(fn, classKey, generator, sizes?)` | array-based algorithms | an array of length ≈ n |
| `assertTreeComplexity(fn, classKey, generator, sizes?)` | binary trees (`{val, sx, dx}`) | the root of a tree with ≈ n nodes |
| `assertGraphComplexity(fn, classKey, generator, sizes?)` | adjacency-list graphs | `G`, an array of n adjacency arrays |
| `assertMatrixComplexity(fn, classKey, generator, sizes)` | 2D matrices | an n×n (or n×m) array of arrays |

All four throw an `Error` with a detailed pass/fail breakdown per size if the growth doesn't match — that error becomes the failed test case's message, shown to the student in the workspace.

**Example test case** (checking that a search is truly `O(log n)`):

```js
assertArrayComplexity(
    (arr) => binarySearch(arr, arr[Math.floor(arr.length / 2)]),
    "O(log n)",
    (n) => Array.from({ length: n }, (_, i) => i) // sorted array generator
);
```

`sizes` defaults to `[100, 1000, 10000, 100000]` for arrays/graphs and `[50, 500, 5000, 50000]` for trees (matrices require it explicitly) — override it only if the default range is impractical for the exercise (e.g. a very slow O(n²) reference generator).

**Forbidding native methods:** call `avoidNative__()` in a test case to reject solutions that rely on built-ins like `sort`, `map`, `filter`, `indexOf`, `includes`, etc. (full default list in `_helpers.js`), useful for "implement it from scratch" exercises (sorting, searching). Pass a custom array to override the default forbidden-methods list. Detection is AST-based (via `acorn`) on the student's submitted code, done by the executor before the VM runs — omit this call entirely for exercises that legitimately require native structures (e.g. `Map`/`Set` for a hash-table exercise).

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

UniXISE is built as a set of independent, composable modules rather than a monolithic application:

- **Frontend:** separate entry points per functional area (home, auth, workspace, course page, admin, user management, etc.), each built from small, reusable components and shared global components/contexts (modals, notifications, user profile, loaders). The AI Tutor itself is a good example: a fully self-contained panel component that plugs into both the live workspace and the review workspace without duplicating logic.
- **Backend:** functionality is split into focused route modules by domain (auth, courses, exercises, code execution, review, exams, admin), each with a single responsibility and communicating through a shared DB connection layer.

This modularity keeps features independently maintainable and testable, and made it straightforward to add entirely new capabilities (like the AI Tutor) without touching unrelated parts of the codebase.

The UI is designed mobile-first and is fully responsive across desktop, tablet, and mobile viewports — every core flow (exercises, exams, review, AI Tutor panel) is fully usable regardless of screen size.

---

# 🧱 Technology Stack

**Frontend:** React, Vite, JavaScript/JSX, HTML5, CSS3, Monaco Editor, TipTap

**Backend:** Node.js, Express.js, REST API, `express-session`, `bcrypt`, `dotenv`

**Database:** MySQL, `mysql2`, parameterized SQL queries

**Code Execution:** isolated Node.js child processes, Permission Model, `node:vm`, execution timeouts, memory/output limits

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

This creates every table with its foreign keys (`ON DELETE CASCADE` on most relations, e.g. deleting a course cascades to its exercises and exam sessions) and auto-increment primary keys already configured.

**3. Reference data you should keep**

The dump ships with sample content (courses, exercises, exam sessions, etc.) meant for local development — feel free to replace it with your own. Two tables, however, are **reference/lookup data referenced by ID in the application code**, not sample content, and must stay consistent with what the backend expects:

- `tipi_domanda` — exercise-type IDs (`CODICE`, `SCELTA_SINGOLA`, `SCELTA_MULTIPLA`, `RISPOSTA_APERTA`, `COMPLETAMENTO`, `SCELTA_SELECT`) are hardcoded by ID across frontend and backend logic.
- `ruoli` — role IDs used by the authorization middleware for administrative access.

**4. Persistent session storage**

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

Import the database schema (see [Database Setup](#-database) above) before starting the backend.

Create a `.env` file in the project root with your database, session, and Groq credentials, then:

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
- Isolated, resource-limited programming-code execution
- Per-user and global rate limiting on the AI Tutor
- Sensitive configuration supplied via environment variables

---

# 📊 Project Status

**UniXISE is functionally complete.** The current version includes the user-facing platform, the administration panel, and the AI Tutor, and is being prepared for deployment.

---

# 🖼️ Screenshots

## Home

![Home page](screenshots/home.png)
*The landing/home page after login, with an overview of courses and quick access to the main platform sections.*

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

![Exercise workspace](screenshots/workspace.png)
*The main exercise workspace, with the exercise text and its answer panel side by side.*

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

The source code of this project is currently intended primarily for personal and educational use. No separate open-source license is currently granted for third-party educational content contained in the project, which remains subject to the rights of its respective owners.

---

# 👨‍💻 Author

**Giulio Palombo**

UniXISE was developed as a personal full-stack web development project.

---

# Release Notes
[📋 Go to release notes](RELEASE_NOTES.md)
