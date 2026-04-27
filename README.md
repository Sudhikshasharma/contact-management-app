# ContactVault — Contact Management Application

A full-stack contact management application built with **FastAPI** (Python backend) and **vanilla HTML/CSS/JavaScript** (frontend), using **SQLite** for persistent storage.

---

## Tech Stack

| Layer      | Technology                        | Why                                                        |
|------------|-----------------------------------|------------------------------------------------------------|
| Backend    | FastAPI + Uvicorn                 | Modern async Python, automatic API docs, data validation   |
| Database   | SQLite + aiosqlite                | Zero-config persistent storage, async-compatible           |
| Validation | Pydantic v2                       | Declarative field validation with clear error messages     |
| Frontend   | Vanilla HTML + CSS + JavaScript   | No build step, lightweight, fully functional               |
| Templating | Jinja2                            | FastAPI-native, serves the single-page frontend            |

---

## Project Structure

```
contact_app/
│
├── main.py            # FastAPI app, all route definitions
├── crud.py            # Database query functions (Create/Read/Update/Delete)
├── schemas.py         # Pydantic models for request validation & response shape
├── database.py        # SQLite connection, table initialization
├── requirements.txt   # Python dependencies
│
├── templates/
│   └── index.html     # Frontend HTML (served by FastAPI)
│
└── static/
    ├── css/
    │   └── style.css  # All styling
    └── js/
        └── app.js     # All frontend logic (API calls, DOM, events)
```

---

## How to Run

### 1. Clone / place the folder

```bash
cd contact_app
```

### 2. Create and activate a virtual environment (recommended)

```bash
python -m venv venv

# Windows
venv\Scripts\activate

# Mac / Linux
source venv/bin/activate
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Start the server

```bash
uvicorn main:app --reload
```

### 5. Open in browser

```
http://localhost:8000
```

The SQLite database file (`contacts.db`) is created automatically on first run.

---

## API Reference

The API is also accessible at `http://localhost:8000/docs` (auto-generated Swagger UI).

| Method | Endpoint                    | Description              |
|--------|-----------------------------|--------------------------|
| GET    | `/api/contacts`             | List all contacts        |
| GET    | `/api/contacts?q=<search>`  | Search contacts          |
| GET    | `/api/contacts/{id}`        | Get single contact       |
| POST   | `/api/contacts`             | Create new contact       |
| PUT    | `/api/contacts/{id}`        | Update contact           |
| DELETE | `/api/contacts/{id}`        | Delete contact           |

---

## Features

- **Create** contacts with First Name, Last Name, Email, Phone, Address
- **Read** all contacts in a responsive card grid with live search
- **Update** any contact via an edit modal (pre-filled with existing data)
- **Delete** contacts with a confirmation dialog (no accidental deletes)
- **Validation**: email format, phone format (7–15 digits), required fields, duplicate email prevention
- **Search**: debounced real-time search across name, email, phone
- **Persistent storage**: SQLite database survives restarts
- **Auto API docs**: visit `/docs` for interactive Swagger documentation
