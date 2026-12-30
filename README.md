# BriefReady — Project Requirement Clarification Platform

BriefReady converts vague, unstructured client project requests into clear, structured, and reviewable project briefs using a transparent **rule-based NLP engine** — no paid AI APIs required.

## Features

- **Confirmed Requirements** — Extracts explicitly mentioned features, pages, deadlines, budgets, and audience with verbatim evidence from the original request.
- **Unclear Requirements & Vague Terms** — Context-aware detection of ambiguous phrases (e.g., *modern*, *quickly*, *secure*, *scalable*, *affordable*) with explanations and clarification suggestions. Skips flagging words when concrete specs are already provided (e.g., `secure` with `HTTPS`/`OAuth 2.0`/`RBAC`, or `quickly` with an explicit deadline).
- **Missing Requirements** — Identifies genuinely absent details (number of pages/modules, exact deadline, budget, target audience, content/image ownership, acceptance criteria, and domain-specific needs).
- **Editable Project Brief** — Generates a structured brief leaving unspecified fields as `"To be confirmed"` rather than inventing requirements.
- **Deliverables Checklist** — Builds actionable tasks strictly from confirmed requirements with interactive progress tracking.
- **Prioritized Clarification Questions** — Deduplicated questions grouped by **High**, **Medium**, and **Low** priority.
- **Save, Update & Print** — Persist edited briefs, checklist progress, and questions in MongoDB (`POST /api/briefs`, `PUT /api/briefs/:id`), reload saved briefs via `results.html?id=<id>`, copy sections to clipboard, or export cleanly via **Print brief**.

## Tech Stack

- **Frontend:** HTML5, CSS3, Bootstrap 5, Bootstrap Icons, Vanilla JavaScript (`frontend/`)
- **Backend:** Node.js, Express.js, `express-validator`, `cors`, `dotenv` (`backend/`)
- **Database:** MongoDB with Mongoose
- **Analysis Engine:** Rule-based NLP (zero external AI API keys required)

## Project Structure

```text
Unstop hackathon/
├── README.md
├── frontend/
│   ├── index.html          # Landing page
│   ├── dashboard.html      # Project request submission page
│   ├── results.html        # Analysis review, editable brief, checklist & print view
│   ├── assets/
│   │   └── images/
│   │       └── favicon.svg
│   ├── css/
│   │   └── style.css
│   └── js/
│       ├── api.js          # REST API client (defaults to http://localhost:3000/api)
│       ├── main.js
│       ├── dashboard.js
│       └── results.js
└── backend/
    ├── server.js           # Express server + static serving for frontend/
    ├── package.json
    ├── .env
    ├── .env.example
    ├── config/
    │   └── db.js
    ├── models/
    │   └── Brief.js
    ├── controllers/
    │   └── analysisController.js
    ├── routes/
    │   └── analysisRoutes.js
    ├── services/
    │   ├── requirementAnalyzer.js
    │   ├── classificationService.js
    │   ├── briefGenerator.js
    │   ├── checklistGenerator.js
    │   └── questionGenerator.js
    ├── middleware/
    │   └── errorHandler.js
    └── utils/
        └── validators.js
```

## Getting Started

### Prerequisites

- **Node.js** `>= 18`
- **MongoDB** running locally on port `27017` (or a MongoDB Atlas URI)

### 1. Install Backend Dependencies

```bash
cd backend
npm install
```

### 2. Configure Environment Variables

Verify or update `backend/.env` (see `backend/.env.example`):

```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/briefready
CORS_ORIGIN=*
REQUEST_SIZE_LIMIT=100kb
```

### 3. Start MongoDB

Ensure MongoDB is running at `mongodb://127.0.0.1:27017`.

### 4. Run the Full Application

```bash
cd backend
npm start
```

Or with auto-reload during development:

```bash
cd backend
npm run dev
```

`backend/server.js` loads `backend/.env` automatically, serves all API endpoints under `/api`, and serves `frontend/` statically at:

- **Home:** `http://localhost:3000`
- **Analyse Request:** `http://localhost:3000/dashboard.html`
- **Results:** `http://localhost:3000/results.html`
- **Health Check:** `http://localhost:3000/api/health`

*(You can also open `frontend/index.html` separately via Live Server — `frontend/js/api.js` connects to `http://localhost:3000/api` with CORS enabled.)*

## REST API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Server and MongoDB connection status |
| `POST` | `/api/analyze` | Analyze an unstructured `requestText` |
| `POST` | `/api/briefs` | Save a generated brief (accepts full analysis or just `requestText`) |
| `GET` | `/api/briefs` | List saved briefs (supports `?page=1&limit=20`) |
| `GET` | `/api/briefs/:id` | Get a saved brief by MongoDB ID |
| `PUT` | `/api/briefs/:id` | Update a saved brief |
| `DELETE` | `/api/briefs/:id` | Delete a saved brief |

### Example `POST /api/analyze`

**Request:**

```json
{
  "requestText": "Build a modern website quickly with product details and a contact page."
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "confirmed": [],
    "unclear": [],
    "missing": [],
    "vagueTerms": [],
    "projectBrief": {},
    "deliverables": [],
    "questions": []
  }
}
```

## Sample Requests to Test

1. **Vague request:**
   > Build a modern, attractive, user-friendly website quickly with product details, shopping cart, and checkout, etc. Keep it affordable.
2. **Well-specified e-commerce:**
   > Develop an e-commerce website with five pages, user login, product search, payment integration using Stripe, and order tracking for small businesses. Budget is $8,000 and deliver it by February 15.
3. **Management system:**
   > Create a student management system with student registration, attendance tracking, grade management, fee management, and an admin panel.
4. **Context-aware test:**
   > Build a secure web application using HTTPS, OAuth 2.0, and RBAC to launch quickly within 3 weeks with a budget of $5,000 for college students.

## Troubleshooting

- **Cannot connect to backend:** Confirm the server is running on port `3000` and check `http://localhost:3000/api/health`.
- **MongoDB connection error:** Start your local MongoDB service on `127.0.0.1:27017` or update `MONGODB_URI` in `backend/.env`.
- **Stale styles or scripts after edits:** Hard-refresh the browser (`Ctrl + F5`).
- **Print layout looks outdated:** Hard-refresh `results.html` before clicking **Print brief**.
