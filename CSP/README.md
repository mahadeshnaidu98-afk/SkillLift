# 🚀 Skill Lift Platform (SLP)

**Rise above unemployment.** A web-based application that identifies skill gaps in users and recommends personalized learning paths and job opportunities.

---

## 📋 Features

| Feature | Description |
|---|---|
| **User Authentication** | Register / Login with secure password hashing |
| **User Profile** | Manage education, career interests, and skills |
| **Skill Assessment** | Select skills and rate proficiency levels |
| **Skill Gap Analyzer** | Compare your skills against job requirements |
| **Course Recommendations** | Personalized courses to fill skill gaps |
| **Job Recommendations** | Jobs ranked by skill match percentage |
| **Admin Dashboard** | CRUD for skills, courses, jobs + analytics |

---

## 🏗️ Tech Stack

- **Frontend:** HTML5, CSS3, JavaScript (Single-Page App)
- **Backend:** Python Flask
- **Database:** SQLite (via SQLAlchemy)
- **Auth:** Flask-Login + Werkzeug password hashing

---

## ⚡ Quick Start

### 1. Prerequisites

- Python 3.9+ installed
- pip (Python package manager)

### 2. Install Dependencies

```bash
cd CSP
pip install -r requirements.txt
```

### 3. Seed the Database

```bash
python seed_data.py
```

This creates the SQLite database and populates it with:
- 20 skills across 5 categories
- 15 job listings with required skills
- 30 courses at various difficulty levels
- 3 users (see below)

### 4. Run the Application

```bash
python app.py
```

Open your browser at: **http://localhost:5000**

---

## 👤 Demo Accounts

| Role | Email | Password |
|---|---|---|
| **Admin** | admin@slp.com | admin123 |
| **User** | alice@example.com | alice123 |
| **User** | bob@example.com | bob123 |

---

## 🗄️ Database Schema

| Table | Description |
|---|---|
| `users` | Registered users with hashed passwords |
| `skills` | Master list of skills with categories |
| `user_skills` | Junction: user ↔ skill with proficiency level |
| `jobs` | Job listings with company and location |
| `job_skills` | Junction: job ↔ required skill |
| `courses` | Learning courses linked to skills |

---

## 📁 Project Structure

```
CSP/
├── app.py              # Flask app & all API routes
├── models.py           # SQLAlchemy database models
├── seed_data.py        # Sample data seeder
├── requirements.txt    # Python dependencies
├── README.md           # This file
├── instance/
│   └── slp.db          # SQLite database (auto-created)
├── templates/
│   └── index.html      # SPA shell
└── static/
    ├── css/
    │   └── style.css   # Design system & styles
    └── js/
        ├── app.js      # Core utilities & router
        ├── auth.js     # Login / Register
        ├── dashboard.js
        ├── assessment.js
        ├── profile.js
        ├── recommendations.js
        └── admin.js
```

---

## 🔑 Key Algorithms

**Skill Gap:**
```
Skill Gap = Required Skills − User Skills
```

**Job Match Percentage:**
```
Match % = (Matching Skills / Total Required Skills) × 100
```

---

## 📜 License

This project is for educational purposes.
