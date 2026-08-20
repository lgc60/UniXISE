# UniXISE

**UniXISE** is a full-stack web platform designed for university students to practice exercises, simulate exams, review their work, and track their academic progress.

The platform combines a React/Vite frontend, a Node.js/Express backend, and a MySQL database into a single environment for university-level exercise and exam practice.

---

## ✨ Highlights

- 📚 Course-based exercise platform
- 📝 Multiple exercise types
- 💻 Integrated JavaScript/TypeScript programming workspace
- 🧪 Automatic test-case evaluation
- 🎓 Timed exam simulations
- 🔎 Detailed exercise and exam review
- 🏆 Points, rankings, and progress statistics
- 👤 User accounts and session-based authentication
- 🛠️ Full administration panel
- 🔐 Server-side authorization
- ⚙️ Isolated code-execution process with Node.js Permission Model and VM sandboxing
- 🗄️ MySQL-backed persistent data model

---

## 📖 Overview

UniXISE provides a single environment where students can:

- practice exercises organized by university course and topic;
- complete timed exam simulations;
- submit and review their answers;
- solve programming exercises directly in the browser;
- receive automatic scores;
- track their points and statistics;
- compare their progress through course and overall rankings.

The platform also includes a dedicated administration area for managing users, courses, exercises, sessions, tags, answer options, and programming test cases.

The project originally started as a traditional web application and was progressively migrated to React while the backend was developed with Node.js and Express.

---

# 🚀 Main Features

## 👤 User Management

UniXISE includes:

- User registration
- Login and logout
- Session-based authentication
- Account management
- User profiles
- Role-based access control
- Protected administrative functionality

Authentication and authorization are handled server-side.

---

## 📚 Courses and Exercises

Exercises are organized around university courses and can be associated with topics and tags.

The platform supports:

- Course management
- Course sessions
- Exercise management
- Exercise tags
- Multiple exercise types
- Dynamic exercise workspaces
- Mathematical content
- Programming exercises

---

## 📝 Exercise Types

UniXISE currently supports:

- Single-choice questions
- Multiple-choice questions
- Select/completion questions
- Open-answer questions
- Programming exercises

Each exercise type has its own evaluation logic.

---

# 💻 Programming Workspace

One of the main components of UniXISE is its integrated programming environment.

Students can:

1. Write code directly in the browser
2. Execute their solution
3. Run predefined test cases
4. Inspect individual test-case results
5. Submit their solution
6. Receive an automatically calculated score

The platform supports both JavaScript and TypeScript.

Programming exercises can also include complexity-evaluation requirements.

---

## 🧪 Automatic Test-Case Evaluation

Programming exercises are evaluated through predefined test cases.

```text
User code
    ↓
Test cases
    ↓
Sandboxed execution
    ↓
Test-case results
    ↓
Passed / failed tests
    ↓
Exercise score
```

The resulting test-case information is stored together with the user's answer and is used during exercise evaluation and review.

---

## 🔒 Code Execution Isolation

Executing arbitrary user-provided code is isolated from the main Express process.

```text
Express server
      │
      ▼
Child Node.js process
      │
      ├── Node.js Permission Model
      │
      ▼
VM sandbox
      │
      ▼
Student code
      │
      ▼
Test cases
      │
      ▼
Results
```

The sandboxed execution uses:

- a separate Node.js child process;
- Node.js Permission Model;
- `node:vm`;
- execution timeouts;
- memory limits;
- output-size limits.

This keeps the code-execution workload separate from the main Express process.

---

# 🎓 Exam Simulations

Users can generate timed exam simulations based on a selected course and configured topics/tags.

A simulation includes:

- Randomized exercise selection
- Exercise associations
- Time limits
- Server-side expiration timestamps
- Answer submission
- Automatic evaluation
- Programming test-case execution
- Automatic scoring
- Exam review

The server stores the authoritative expiration timestamp, while the React frontend displays the remaining time.

### Simulation workflow

```text
1. User selects a course
          ↓
2. User selects topics/tags
          ↓
3. Server selects exercises
          ↓
4. Simulation is created
          ↓
5. Exercises are associated
          ↓
6. Expiration timestamp is calculated
          ↓
7. User completes the simulation
          ↓
8. Answers are submitted
          ↓
9. Answers are evaluated
          ↓
10. Programming test cases are executed
          ↓
11. Scores are calculated
          ↓
12. Points are assigned
          ↓
13. User can review the simulation
```

---

# 🔎 Exercise and Exam Review

After completing an exercise or simulation, users can review their work.

The review system can display:

- Submitted answers
- Exercise results
- Test-case results
- Scores
- Correct answers where applicable
- Simulation statistics

---

# 🏆 Points and Rankings

UniXISE includes a point-based progression system.

Instead of storing only a final balance, point changes are recorded as historical operations.

A point movement contains information such as:

```text
id
description
points
type
id_materia
id_utente
data_ora_operazione
```

This allows the application to track:

- Current points balance
- Point history
- Course-specific statistics
- Exercise statistics
- Exam statistics
- Course rankings
- Overall rankings

---

# 🛠️ Administration

UniXISE includes a dedicated administration panel.

Administrators can manage:

- Users
- Courses
- Course sessions
- Exercises
- Exercise content
- Tags
- Answer options
- Programming test cases
- Other platform data

Administrative routes are protected by server-side authorization middleware.

Frontend visibility is not used as the security mechanism: authorization is enforced by the backend.

---

# 🧱 Technology Stack

## Frontend

- **React**
- **Vite**
- JavaScript / JSX
- HTML5
- CSS3
- Monaco Editor
- TipTap

## Backend

- **Node.js**
- **Express.js**
- REST API
- `express-session`
- `bcrypt`
- `dotenv`

## Database

- **MySQL**
- `mysql2`
- Parameterized SQL queries

## Code Execution

- Node.js child processes
- Node.js Permission Model
- `node:vm`
- Execution timeouts
- Memory limits
- Output limits

## Development

- npm
- Git
- GitHub
- VS Code

---

# 🏗️ Architecture

UniXISE follows a full-stack architecture.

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
                    ┌───────────────┴───────────────┐
                    │                               │
                    ▼                               ▼
             ┌─────────────┐              ┌─────────────────┐
             │    MySQL    │              │ Code Execution  │
             │   Database  │              │    Sandbox      │
             └─────────────┘              └─────────────────┘
```

---

# ⚛️ Frontend Architecture

The frontend uses multiple React entry points rather than a single `App.jsx` responsible for the entire application.

```text
frontend/
└── src/
    ├── home/
    ├── login_page/
    ├── register_page/
    ├── workspace/
    ├── course_page/
    ├── admin/
    ├── user_manage/
    ├── error_page/
    ├── work_in_progress_page/
    └── global_components/
```

Shared functionality is implemented through reusable global components and contexts.

---

# 🖥️ Backend Architecture

Backend functionality is separated into route modules:

```text
routes/
├── middleware/
├── home/
├── auth/
├── corsi_workspace/
└── admin/
```

The main API areas include:

```text
/api/home
/api/utenti
/api/materie
/api/esercizi
/api/esercitazioni
/api/risposte
/api/testcase
/api/execute
/api/revisione_esercitazione
/api/simulazioni_esami
/api/manager
/api/admin
```

---

# 📁 Project Structure

A simplified project structure is:

```text
UniXISE/
│
├── server.js
├── package.json
├── package-lock.json
├── .gitignore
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
│   │   └── sandbox/
│   │       ├── processExecutor.js
│   │       └── runner.js
│   └── admin/
│
└── frontend/
    ├── package.json
    ├── package-lock.json
    ├── vite.config.js
    │
    ├── public/
    │   └── images/
    │
    └── src/
        ├── home/
        ├── login_page/
        ├── register_page/
        ├── workspace/
        ├── course_page/
        ├── admin/
        ├── user_manage/
        ├── error_page/
        ├── work_in_progress_page/
        ├── global_components/
        ├── css/
        └── js/
```

---

# 🗄️ Database

The application uses MySQL as its persistent data store.

The database contains entities related to:

- Users
- Roles
- Courses
- Course sessions
- Exercises
- Exercise types
- Tags
- Exam simulations
- Exercise/exam relationships
- User answers
- Test cases
- Answer options
- Point movements

The backend communicates with MySQL through parameterized SQL queries.

---

# 🔐 Authentication and Authorization

Authentication is implemented using server-side sessions.

After successful authentication, the server maintains the user's session and makes the authenticated user available to protected backend routes.

Authorization is handled independently from authentication.

Administrative endpoints use server-side authorization middleware to ensure that only users with the appropriate role can access administrative functionality.

The frontend is therefore not trusted to enforce authorization.

---

# ⚙️ Configuration

UniXISE uses environment variables for sensitive and environment-specific configuration.

Example:

```env
SESSION_SECRET=your_session_secret

DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=nlearning
DB_PORT=3306
```

The `.env` file must **not** be committed to Git.

For production deployments, the same variables should be configured through the hosting provider's environment-variable system.

---

# 🚀 Running Locally

## Requirements

Before running UniXISE locally, install:

- Node.js **22.13.0 or newer**
- npm
- MySQL

## 1. Clone the repository

```bash
git clone https://github.com/lgc60/UniXISE.git
cd UniXISE
```

## 2. Install backend dependencies

```bash
npm install
```

## 3. Install frontend dependencies

```bash
cd frontend
npm install
cd ..
```

## 4. Configure environment variables

Create a `.env` file in the project root:

```env
SESSION_SECRET=your_session_secret

DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=nlearning
DB_PORT=3306
```

Configure the MySQL database according to your local environment.

## 5. Start the backend

From the project root:

```bash
npm start
```

The Express server uses the `PORT` environment variable when available and falls back to port `3000` for local development.

## 6. Start the frontend development server

In another terminal:

```bash
cd frontend
npm run dev
```

Vite will start the frontend development server.

---

# 📦 Production Build

To create a production frontend build:

```bash
cd frontend
npm run build
```

The generated frontend assets can then be served by the production environment together with the Node.js backend.

---

# 🔌 API

The backend exposes REST-style endpoints organized by functionality.

Examples:

```text
/api/utenti
/api/materie
/api/esercizi
/api/esercitazioni
/api/risposte
/api/testcase
/api/execute
/api/simulazioni_esami
/api/admin
```

The API handles:

- Authentication
- User information
- Courses
- Exercises
- Answers
- Exercise sessions
- Exam simulations
- Test-case execution
- Evaluation
- Points
- Administrative operations

---

# 🔒 Security

UniXISE includes several server-side security mechanisms:

- Session-based authentication
- HTTP-only session cookies
- Server-side authorization
- Parameterized SQL queries
- User ownership checks
- Protected administrative routes
- Isolated programming-code execution
- Execution timeouts
- Memory limits
- Output-size limits
- Node.js Permission Model for the execution process

Sensitive configuration is supplied through environment variables rather than being stored directly in the source code.

Because the platform executes user-provided programming code, code execution is treated as a separate security-sensitive component of the application.

---

# 📊 Project Status

**UniXISE is functionally complete.**

The current version includes both the user-facing platform and the administration panel.

Implemented functionality includes:

- User authentication
- Account management
- Course management
- Exercise management
- Exercise workspace
- Multiple exercise types
- JavaScript/TypeScript programming exercises
- Test-case execution
- Automatic evaluation
- Exam simulations
- Exercise and exam review
- Points system
- Course rankings
- Overall rankings
- Administration panel
- User management
- Course/session management
- Exercise/test-case management

The project is currently being prepared for deployment.

---

# 🎯 Motivation

UniXISE was developed as a personal full-stack project focused on building a complete university exercise and exam platform from the ground up.

The project provided practical experience with:

- React and Vite
- Node.js and Express
- REST API design
- MySQL and SQL
- Authentication and sessions
- Authorization
- Frontend/backend integration
- Dynamic user interfaces
- Code execution
- Automated evaluation
- Application architecture
- Production-oriented configuration

The project was developed progressively over several months, with both the user-facing platform and administration system implemented as part of the same application.

---

# 🔮 Future Improvements

Possible future improvements include:

- Production deployment
- More detailed user statistics
- More advanced ranking systems
- Additional exercise types
- Automated database migrations
- Automated backend/frontend testing
- Expanded API documentation
- Performance optimization
- Further hardening of code execution
- Improved responsive design

---

# ⚠️ Educational Content

Some educational material contained in the database may originate from university examinations, exercises, or other third-party educational material.

Such content may be subject to rights held by the respective university, instructors, authors, or other rights holders.

The source code and educational content should therefore be considered separately when evaluating redistribution and licensing.

Where necessary, appropriate authorization should be obtained before publicly redistributing third-party educational material.

---

# 📄 License

The source code of this project is currently intended primarily for personal and educational use.

No separate open-source license is currently granted for third-party educational content contained in the project.

Educational content originating from external sources remains subject to the rights of its respective owners.

---

# 👨‍💻 Author

**Giulio Palombo**

UniXISE was developed as a personal full-stack web development project.
