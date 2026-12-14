# Student Feedback Portal

**DInterns Full Stack Development Internship – Task 02**

A modern, responsive full-stack web application built with **HTML5**, **CSS3**, **Vanilla JavaScript**, **Node.js**, **Express.js**, **MongoDB**, and **Mongoose**. Students can submit structured course feedback (name, subject, 1–5 star rating, comments), while faculty and reviewers can monitor live rating analytics, filter and search submissions, and inspect full feedback details.

---

## Tech Stack

- **Frontend:** Semantic HTML5, CSS3 (Grid, Flexbox, Custom Properties), Vanilla JavaScript (`fetch()` API)
- **Backend:** Node.js, Express.js
- **Database:** MongoDB with Mongoose ODM

---

## Project Structure

```text
student-feedback-portal/
├── frontend/
│   ├── index.html                  # Portal Home & workflow overview
│   ├── feedback.html               # Screen 1: Student Feedback Form
│   ├── dashboard.html              # Screen 2: Feedback Dashboard & Screen 3: Details Modal
│   ├── css/
│   │   ├── styles.css              # Shared design tokens, navbar, buttons, toast, footer
│   │   ├── feedback.css            # Form layout, star rating control, validation styles
│   │   └── dashboard.css           # KPI cards, 5-star summary, filters, states, modal dialog
│   └── js/
│       ├── nav.js                  # Responsive popover/inline navigation controller
│       ├── validation.js           # Accessible :user-invalid + ARIA live error sync
│       ├── feedback.js             # Feedback form submission via POST /api/feedback
│       └── dashboard.js            # Live dashboard stats, search/filter & details modal
├── backend/
│   ├── config/
│   │   └── db.js                   # MongoDB connection via Mongoose
│   ├── controllers/
│   │   └── feedbackController.js   # Input validation, queries & MongoDB aggregation
│   ├── models/
│   │   └── Feedback.js             # Mongoose Feedback schema
│   ├── routes/
│   │   └── feedbackRoutes.js       # Express API router (/api/feedback)
│   └── server.js                   # Express server & static frontend hosting
├── .env.example                    # Environment variable template
├── .gitignore                      # Git ignore rules
├── package.json                    # Dependencies & npm scripts
└── README.md                       # Setup instructions & API documentation
```

---

## Features & Screens

1. **Portal Home (`frontend/index.html`):** Clean overview with quick navigation to the Feedback Form and Dashboard.
2. **Student Feedback Form (`frontend/feedback.html`):**
   - Student name input, subject dropdown, interactive 1–5 star radio rating, and comments textarea with live character count.
   - Client-side post-interaction validation (`:user-invalid` + ARIA live announcements) and server-side validation.
   - Inline success banner and accessible toast notification after saving to MongoDB.
3. **Feedback Dashboard (`frontend/dashboard.html`):**
   - Live **Total Feedback** count, **Average Rating**, and **5-Star Rating Summary** computed via MongoDB aggregation.
   - Real-time **Filter by Subject** and **Search Feedback** (student name, subject, or comments).
   - Dedicated **Loading**, **Empty**, and **Error** states with retry/reset controls.
4. **Feedback Details (`frontend/dashboard.html` modal `<dialog>`):**
   - Fetches and displays complete student name, subject, rating, full comments, and submission date/time.

---

## Setup Instructions

### Prerequisites
- **Node.js** (v18+ recommended)
- **MongoDB** (local MongoDB Community Server or MongoDB Atlas URI)

### Installation & Running

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Create a `.env` file in the project root (based on `.env.example`):
   ```env
   PORT=5000
   MONGODB_URI=mongodb://127.0.0.1:27017/student_feedback_portal
   ```

3. **Start the application:**
   ```bash
   # Production
   npm start

   # Development (with file watching)
   npm run dev
   ```

4. **Open in your browser:**
   Visit [http://localhost:5000](http://localhost:5000)

---

## API Documentation

Base URL: `/api/feedback`

### 1. Get All Feedback
- **Endpoint:** `GET /api/feedback`
- **Query Parameters (optional):**
  - `subject` — Filter records by exact subject name (omit or `all` for all subjects)
  - `search` — Case-insensitive search across `studentName`, `subject`, and `comments`
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "count": 1,
    "data": [
      {
        "_id": "67598f2a4b9c1a0012345678",
        "studentName": "Aarav Sharma",
        "subject": "Web Development",
        "rating": 5,
        "comments": "Clear explanations and very helpful hands-on labs.",
        "createdAt": "2026-12-14T06:45:00.000Z"
      }
    ]
  }
  ```

### 2. Get Feedback Statistics
- **Endpoint:** `GET /api/feedback/stats`
- **Description:** Uses MongoDB aggregation (`$match` + `$group`) to compute total feedback count, average rating, distinct subjects count, and 1–5 star rating distribution.
- **Query Parameters (optional):**
  - `subject` — Scope stats to a specific subject
  - `search` — Scope stats to records matching search text
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "data": {
      "totalFeedback": 12,
      "averageRating": 4.4,
      "subjectsCount": 5,
      "availableSubjects": [
        "Cloud Computing",
        "Database Management Systems",
        "Web Development"
      ],
      "ratingSummary": {
        "5": 7,
        "4": 3,
        "3": 2,
        "2": 0,
        "1": 0
      }
    }
  }
  ```

### 3. Get Feedback by ID
- **Endpoint:** `GET /api/feedback/:id`
- **Responses:**
  - `200 OK` — `{ "success": true, "data": { ... } }`
  - `400 Bad Request` — Invalid MongoDB ObjectId format
  - `404 Not Found` — Feedback record not found

### 4. Submit New Feedback
- **Endpoint:** `POST /api/feedback`
- **Request Body (`application/json`):**
  ```json
  {
    "studentName": "Aarav Sharma",
    "subject": "Web Development",
    "rating": 5,
    "comments": "Clear explanations and very helpful hands-on labs."
  }
  ```
- **Server Validation Rules:**
  - `studentName`: Required, trimmed string, 2–80 characters
  - `subject`: Required, trimmed string, 2–100 characters
  - `rating`: Required integer between `1` and `5`
  - `comments`: Required, trimmed string, 5–1000 characters
- **Responses:**
  - `201 Created` — `{ "success": true, "message": "Feedback submitted successfully.", "data": { ... } }`
  - `400 Bad Request` — `{ "success": false, "message": "...", "errors": [ { "field": "...", "message": "..." } ] }`
  - `500 Internal Server Error` — `{ "success": false, "message": "..." }`

---

## MongoDB `Feedback` Schema

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `studentName` | `String` | Required, trimmed, minlength 2, maxlength 80 |
| `subject` | `String` | Required, trimmed, minlength 2, maxlength 100 |
| `rating` | `Number` | Required, integer, min 1, max 5 |
| `comments` | `String` | Required, trimmed, minlength 5, maxlength 1000 |
| `createdAt` | `Date` | Default `Date.now` |
