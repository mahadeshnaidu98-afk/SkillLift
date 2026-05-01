# ▶ HOW TO RUN — Skill Lift Platform

## Prerequisites
- Python 3.9 or higher installed  
- pip (comes with Python)

---

## Step 1 — Open a Terminal

Open **Command Prompt** or **PowerShell** and navigate to the project folder:

```
cd C:\Users\MAHADESH\OneDrive\Desktop\CSP
```

---

## Step 2 — Install Dependencies

Run this **once** to install all required packages:

```
pip install -r requirements.txt
```

---

## Step 3 — Set Up the Database

Run this **once** to create the database and load sample data:

```
python seed_data.py
```

You should see:
```
[OK] Database seeded successfully!
   20 skills
   15 jobs
   30 courses
   3 users (admin@slp.com / admin123)
```

---

## Step 4 — Start the App

```
python app.py
```

You should see:
```
* Running on http://127.0.0.1:5000
```

---

## Step 5 — Open in Browser

Go to: **http://127.0.0.1:5000**

---

## Demo Login Accounts

| Role  | Email               | Password  |
|-------|---------------------|-----------|
| User  | alice@example.com   | alice123  |
| User  | bob@example.com     | bob123    |
| Admin | admin@slp.com       | admin123  |

---

## To Stop the Server

Press **Ctrl + C** in the terminal.

---

## To Reset the Database (fresh start)

```
del instance\slp.db
python seed_data.py
python app.py
```

---

## Quick Summary (all steps at once)

```
pip install -r requirements.txt
python seed_data.py
python app.py
```

Then open → **http://127.0.0.1:5000**
