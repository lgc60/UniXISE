# UniXISE

**UniXISE** is a full-stack web platform designed for university students to practice exercises, simulate exams, review their work, and track their academic progress.

The platform combines a React/Vite frontend, a Node.js/Express backend, and a MySQL database into a single environment for university-level exercise and exam practice.

---

## ✨ Highlights

- 📚 Course-based exercise platform
- 📝 Multiple exercise types
- 💻 Integrated JavaScript/TypeScript programming workspace
- 🧪 Automatic test-case evaluation in a sandboxed environment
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

## 💻 Programming Workspace

Students write code directly in the browser, run it against predefined test cases, inspect individual results, and submit for an automatically calculated score. Exercises can also include algorithmic complexity requirements. Submitted code runs in an isolated sandbox (separate Node.js process, Permission Model, `node:vm`, timeouts and resource limits) so untrusted code execution never touches the main Express process.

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

_Screenshots coming soon._

<!--
Add screenshots below, for example:

## Exercise Workspace
![Exercise workspace](docs/screenshots/workspace.png)

## AI Tutor
![AI Tutor panel](docs/screenshots/ai-tutor.png)

## Exam Simulation
![Exam simulation](docs/screenshots/exam.png)

## Review
![Exercise review](docs/screenshots/review.png)

## Admin Panel
![Admin panel](docs/screenshots/admin.png)
-->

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
