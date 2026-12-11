# Student Feedback Portal

**DInterns Full Stack Development Internship – Task 02**

A modern, responsive web application that enables students to submit structured course feedback (name, subject, 1–5 star rating, and comments) and allows faculty or reviewers to monitor rating analytics, filter/search submissions, and inspect full feedback details.

---

## Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (`fetch()` API)
- **Backend:** Node.js, Express.js
- **Database:** MongoDB with Mongoose ODM

---

## Implementation Status

- **Phase 1 – UI Design (Completed):** Semantic HTML5 screens, responsive CSS3 design system (`#FFFFFF` background, `#0F172A` dark navy text, `#2563EB` primary blue), and interactive UI state previews in `frontend/`.
- **Phases 2–5 – Frontend API Wiring, Express REST API & MongoDB Integration (Pending UI Approval):** Backend endpoints, Mongoose schema/aggregation, and live `fetch()` integration.

---

## Project Structure

```text
student-feedback-portal/
├── frontend/
│   ├── index.html                  # Portal Home & navigation overview
│   ├── feedback.html               # Screen 1: Student Feedback Form
│   ├── dashboard.html              # Screen 2: Feedback Dashboard & Screen 3: Details Modal
│   ├── css/
│   │   ├── styles.css              # Shared design tokens, navbar, buttons, toast, footer
│   │   ├── feedback.css            # Feedback form, star rating control, validation styles
│   │   └── dashboard.css           # KPI cards, 5-star summary, filters, states, modal dialog
│   └── js/
│       ├── nav.js                  # Responsive popover/inline navigation controller
│       └── ui-preview.js           # Phase 1 UI interactivity & preview state controller
├── backend/                        # (Phase 3–5, after UI approval)
│   ├── config/
│   │   └── db.js                   # MongoDB connection via Mongoose
│   ├── controllers/
│   │   └── feedbackController.js   # Request validation, queries & rating aggregation
│   ├── models/
│   │   └── Feedback.js             # Mongoose Feedback schema
│   ├── routes/
│   │   └── feedbackRoutes.js       # Express API router
│   └── server.js                   # Express server entry point & static frontend hosting
├── .env.example                    # (Phase 5) Environment variable template
├── .gitignore                      # (Phase 5) Git ignore rules
├── package.json                    # (Phase 5) Dependencies & npm scripts
└── README.md                       # Project documentation & API reference
```

---

## UI Screens

1. **Portal Home (`frontend/index.html`):** Overview of the portal with direct navigation to the form and dashboard.
2. **Student Feedback Form (`frontend/feedback.html`):**
   - Student name input, subject selection dropdown, interactive 1–5 star rating control, and comments textarea with character counter.
   - Accessible post-interaction validation (`:user-invalid` + ARIA live announcements) and success banner + toast notification on submission.
3. **Feedback Dashboard (`frontend/dashboard.html`):**
   - Total feedback count, average rating, and 5-star rating breakdown bars.
   - Search by student name/comments and filter by subject.
   - Dedicated Populated, Loading (skeleton), Empty, and Error UI states.
4. **Feedback Details (`frontend/dashboard.html` modal `<dialog>`):**
   - Displays full student name, subject badge, 5-star rating, submission date/time, and complete untruncated comments.

---

## Previewing the Phase 1 UI

You can open any HTML file in `frontend/` directly via a local static server:

```powershell
npx serve frontend
```

Or open the running preview URL if started during development:
- `http://127.0.0.1:4173/index.html`
- `http://127.0.0.1:4173/feedback.html`
- `http://127.0.0.1:4173/dashboard.html`

---

## Full-Stack Setup Instructions (Phases 2–5)

Once backend development is completed:

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env` and set your MongoDB connection string and port:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://127.0.0.1:27017/student_feedback_portal
   ```
3. **Start the server:**
   ```bash
   # Production
   npm start

   # Development (with auto-reload)
   npm run dev
   ```
4. **Open in browser:**
   Navigate to `http://localhost:5000`.

---

## REST API Documentation (Planned / Phase 3 Specification)

Base URL: `/api/feedback`

### 1. Get All Feedback
- **Endpoint:** `GET /api/feedback`
- **Query Parameters (optional):**
  - `subject` — Filter records by exact subject name (omit or `all` for all subjects)
  - `search` — Case-insensitive search across `studentName`, `subject`, and `comments`
- **Responses:**
  - `200 OK` — Returns array of feedback documents sorted newest first.
  - `500 Internal Server Error` — Database/server error payload.

### 2. Get Feedback Statistics
- **Endpoint:** `GET /api/feedback/stats`
- **Description:** Uses MongoDB aggregation to compute total feedback count, average rating, and per-star (1–5) rating breakdown.
- **Query Parameters (optional):**
  - `subject` — Compute stats scoped to a subject (optional).
- **Responses:**
  - `200 OK`:
    ```json
    {
      "totalFeedback": 12,
      "averageRating": 4.4,
      "ratingSummary": {
        "5": 7,
        "4": 3,
        "3": 2,
        "2": 0,
        "1": 0
      }
    }
    ```

### 3. Get Feedback by ID
- **Endpoint:** `GET /api/feedback/:id`
- **Responses:**
  - `200 OK` — Returns the matching feedback document.
  - `400 Bad Request` — Invalid MongoDB ObjectId format.
  - `404 Not Found` — Feedback record not found.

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
  - `subject`: Required, trimmed non-empty string
  - `rating`: Required integer between `1` and `5`
  - `comments`: Required, trimmed string, 10–1000 characters
- **Responses:**
  - `201 Created` — Returns the saved MongoDB feedback document.
  - `400 Bad Request` — Validation errors with field details.
  - `500 Internal Server Error` — Database/server error payload.

---

## Data Model (`Feedback`)

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `studentName` | `String` | Required, trimmed, minlength 2, maxlength 80 |
| `subject` | `String` | Required, trimmed |
| `rating` | `Number` | Required, integer, min 1, max 5 |
| `comments` | `String` | Required, trimmed, minlength 10, maxlength 1000 |
| `createdAt` | `Date` | Auto-generated timestamp (`default: Date.now`) |

