# UniXISE

**UniXISE** is a full-stack web platform designed to support university students in practicing exercises, simulating exams, reviewing their work, and monitoring their academic progress.

The project combines a React frontend with a Node.js/Express backend and a MySQL database.

---

## Overview

UniXISE provides a single environment where students can practice exercises organized by university course and topic, complete timed exam simulations, review previous work, and track their progress through a points and ranking system.

The platform also includes an administration area for managing users, courses, exercises, sessions, tags, and test cases.

The project started as a more traditional web application and was progressively migrated to React while the backend was developed with Node.js and Express.

---

## Main Features

### 👤 User Management

- User registration and authentication
- Session-based authentication
- Account management
- User profile
- Role-based access control
- Logout functionality

### 📚 Courses and Exercises

- University course management
- Exercises organized by course
- Exercise tags
- Multiple exercise types
- Dynamic exercise workspaces
- Mathematical content
- Programming exercises
- Test cases for programming exercises

### 💻 Programming Exercises

UniXISE includes an integrated programming workspace where users can:

- Write code
- Execute code
- Run predefined test cases
- View individual test-case results
- Submit solutions
- Receive a score based on passed tests
- Work with programming-complexity exercises

### 📝 Exercise Types

The platform supports multiple question types, including:

- Single-choice questions
- Multiple-choice questions
- Select/completion questions
- Open-answer questions
- Programming exercises

### 🎓 Exam Simulations

Users can generate and complete timed exam simulations based on selected courses and tags.

Exam simulations include:

- Randomized exercise selection
- Multiple exercises belonging to the same topic
- Time limits
- Automatic expiration
- Answer submission
- Automatic evaluation
- Programming test-case execution
- Automatic scoring
- Exam review

The server stores the authoritative expiration timestamp, while the React frontend displays the remaining time to the user.

### 🔎 Exercise Review

After completing an exercise or exam simulation, users can review their work and inspect the results.

The review system supports:

- Previously submitted answers
- Exercise results
- Test-case results
- Scores
- Correct answers where applicable

### 🏆 Points and Rankings

UniXISE includes a points system that tracks user progress.

Point movements are stored as historical records, allowing the application to maintain both the current balance and the user's point history.

The platform includes:

- Current points balance
- Point movement history
- Course rankings
- Overall rankings
- Exercise and exam statistics

### 🛠️ Administration

The platform includes a dedicated administration area for managing:

- Users
- Courses
- Course sessions
- Exercises
- Exercise content
- Tags
- Test cases
- Other platform data

Administrative routes are protected by server-side authorization middleware.

---

## Technology Stack

### Frontend

- **React**
- **Vite**
- JavaScript / JSX
- HTML5
- CSS3

### Backend

- **Node.js**
- **Express.js**
- REST API
- Session-based authentication

### Database

- **MySQL**
- SQL

### Development Tools

- npm
- Git
- GitHub
- VS Code

---

## Architecture

UniXISE follows a full-stack architecture with a separated frontend and backend.

```text
                        ┌──────────────────────┐
                        │       Browser        │
                        │      React / Vite     │
                        └──────────┬───────────┘
                                   │
                    ┌──────────────┴──────────────┐
                    │                             │
                    ▼                             ▼
             React pages                   REST API requests
                                                  │
                                                  ▼
                                         ┌────────────────┐
                                         │ Node.js /      │
                                         │ Express        │
                                         └───────┬────────┘
                                                 │
                                                 ▼
                                         ┌────────────────┐
                                         │     MySQL      │
                                         └────────────────┘
```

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

The backend is organized into route modules:

```text
routes/
├── middleware/
├── home/
├── auth/
├── corsi_workspace/
└── admin/
```

---

## Project Structure

A simplified version of the project structure is:

```text
UniXISE/
│
├── server.js
│
├── conn/
│   └── db.js
│
├── routes/
│   ├── middleware/
│   ├── home/
│   ├── auth/
│   ├── corsi_workspace/
│   └── admin/
│
├── frontend/
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.js
│   │
│   ├── public/
│   │   └── images/
│   │
│   └── src/
│       ├── home/
│       ├── login_page/
│       ├── register_page/
│       ├── workspace/
│       ├── course_page/
│       ├── admin/
│       ├── user_manage/
│       ├── error_page/
│       ├── work_in_progress_page/
│       ├── global_components/
│       ├── css/
│       └── js/
│
└── package.json
```

---

## Database

The application uses MySQL as its persistent data store.

The database contains entities related to:

- Users
- Roles
- Courses
- Exercises
- Tags
- Exam simulations
- Exercise/exam relationships
- User answers
- Test cases
- Answer options
- Point movements
- Course sessions

The backend communicates with MySQL through parameterized SQL queries.

---

## Authentication and Authorization

Authentication is based on server-side sessions.

After authentication, the server maintains the user's session and makes the authenticated user available to backend routes.

Authorization is handled separately from authentication.

Administrative endpoints use server-side authorization middleware so that only users with the appropriate role can access administrative functionality.

Frontend visibility is not used as the security mechanism: authorization is enforced by the backend.

---

## Exam Simulation Workflow

A typical exam simulation follows this process:

```text
1. User selects a course
           ↓
2. User selects the required topics/tags
           ↓
3. Server selects exercises
           ↓
4. Exam simulation is created
           ↓
5. Exercises are associated with the simulation
           ↓
6. Server calculates the expiration time
           ↓
7. User completes the simulation
           ↓
8. Answers are saved
           ↓
9. User submits the simulation
           ↓
10. Programming test cases are executed
           ↓
11. Answers are evaluated
           ↓
12. Scores are stored
           ↓
13. User can review the simulation
```

The server stores the expiration timestamp, while the React frontend displays the remaining time.

---

## Programming Exercise Evaluation

Programming exercises use predefined test cases.

The general evaluation process is:

```text
User code
   ↓
Test cases
   ↓
Code execution
   ↓
Test-case results
   ↓
Passed / failed tests
   ↓
Exercise score
```

The test-case results are stored together with the user's answer and are later used to calculate the final score.

---

## Points System

UniXISE stores point movements as historical records rather than relying exclusively on a single balance value.

A point movement contains information such as:

```text
id
description
points
type
id_materia
id_utente
```

This allows the application to track:

- Current points balance
- Point history
- Exercise statistics
- Exam statistics
- Course-specific statistics
- Ranking information

---

## Development

### Requirements

Before running UniXISE locally, make sure you have:

- Node.js
- npm
- MySQL
- A configured MySQL database

---

## Installation

Clone the repository:

```bash
git clone https://github.com/YOUR_USERNAME/UniXISE.git
```

Enter the project directory:

```bash
cd UniXISE
```

Install backend dependencies:

```bash
npm install
```

Install frontend dependencies:

```bash
cd frontend
npm install
```

Return to the project root:

```bash
cd ..
```

---

## Configuration

Configure the MySQL connection in:

```text
conn/db.js
```

For a production deployment, sensitive credentials should not be committed to the repository. Environment variables should be used instead.

---

## Running the Application

Start the backend:

```bash
node server.js
```

The Express backend runs on:

```text
http://localhost:3000
```

In another terminal, start the React/Vite frontend:

```bash
cd frontend
npm run dev
```

The frontend is then available through the Vite development server.

---

## Build

To create a production frontend build:

```bash
cd frontend
npm run build
```

The generated frontend assets can then be served by the production environment together with the Node.js backend.

---

## API

The backend exposes REST-style endpoints organized by functionality.

Examples include:

```text
/api/utenti
/api/materie
/api/esercizi
/api/esercitazioni
/api/simulazioni_esami
/api/testcase
```

The API is responsible for:

- Authentication
- User information
- Course data
- Exercise data
- Exam simulations
- Answers
- Test-case execution
- Evaluation
- Administrative operations

---

## Security Considerations

The project includes several server-side security mechanisms, including:

- Session-based authentication
- Server-side authorization
- Parameterized SQL queries
- User ownership checks
- Protected administrative routes

Before deploying the application publicly, additional production hardening should be performed, including:

- Moving secrets to environment variables
- Configuring secure session cookies
- Enabling HTTPS
- Reviewing CORS configuration
- Adding rate limiting where appropriate
- Validating incoming data
- Reviewing the security of arbitrary code execution
- Using a production-grade process manager
- Reviewing database permissions

---

## Current Status

UniXISE is a completed university project with both the user-facing and administrative sections implemented.

The project includes:

- User authentication
- Course management
- Exercise management
- Exercise workspace
- Programming exercises
- Test-case execution
- Exam simulations
- Automatic evaluation
- Exercise review
- User account management
- Points system
- Rankings
- Administration panel

The project is currently being prepared for public deployment.

---

## Motivation

UniXISE was developed as a personal project to explore the development of a complete full-stack web application.

The project provided practical experience with:

- React
- Vite
- Node.js
- Express
- REST APIs
- MySQL
- SQL
- Session management
- Authentication and authorization
- Frontend/backend communication
- Dynamic interfaces
- Code execution
- Automated testing
- Application architecture

The project was particularly useful for understanding how frontend, backend, database, authentication, and application logic interact within a complete system.

---

## Future Improvements

Possible future improvements include:

- Production deployment
- Improved responsive design
- More detailed user statistics
- More advanced ranking systems
- Additional exercise types
- Improved code-execution isolation
- Automated database migrations
- Automated testing
- Improved error handling
- Performance optimization
- More comprehensive API documentation

---

## License

This project is currently intended primarily as a personal and educational project.

Some educational content included in the database may originate from university examination or exercise material and may therefore be subject to third-party rights.

The source code and educational content contained in the repository should be considered separately when determining redistribution and licensing permissions.

---

## Author

**[Giulio Palombo]**

UniXISE was developed as a personal full-stack web development project.
