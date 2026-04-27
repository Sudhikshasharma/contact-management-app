from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from fastapi.requests import Request
from fastapi.responses import HTMLResponse
import aiosqlite

from database import init_db, get_db
from schemas import ContactCreate, ContactOut, ContactUpdate
import crud


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield


app = FastAPI(
    title="ContactVault API",
    description="Simple Contact Management — FastAPI + SQLite",
    version="1.0.0",
    lifespan=lifespan,
)

app.mount("/static", StaticFiles(directory="static"), name="static")
templates = Jinja2Templates(directory="templates")


# ── Serve frontend ──────────────────────────────────────────────────────────

@app.get("/", response_class=HTMLResponse)
async def root(request: Request):
    return templates.TemplateResponse("index.html", {"request": request})


# ── REST API ────────────────────────────────────────────────────────────────

@app.get("/api/contacts", response_model=list[ContactOut], tags=["Contacts"])
async def list_contacts(
    q: str = Query(default="", description="Search by name, email, or phone"),
    db: aiosqlite.Connection = Depends(get_db),
):
    """Return all contacts, optionally filtered by search query."""
    return await crud.get_all_contacts(db, search=q.strip())


@app.get("/api/contacts/{contact_id}", response_model=ContactOut, tags=["Contacts"])
async def get_contact(contact_id: int, db: aiosqlite.Connection = Depends(get_db)):
    """Fetch a single contact by ID."""
    contact = await crud.get_contact_by_id(db, contact_id)
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found.")
    return contact


@app.post("/api/contacts", response_model=ContactOut, status_code=201, tags=["Contacts"])
async def create_contact(payload: ContactCreate, db: aiosqlite.Connection = Depends(get_db)):
    """Create a new contact. Email must be unique."""
    existing = await crud.get_contact_by_email(db, payload.email)
    if existing:
        raise HTTPException(status_code=409, detail="A contact with this email already exists.")
    return await crud.create_contact(db, payload)


@app.put("/api/contacts/{contact_id}", response_model=ContactOut, tags=["Contacts"])
async def update_contact(
    contact_id: int,
    payload: ContactUpdate,
    db: aiosqlite.Connection = Depends(get_db),
):
    """Update an existing contact."""
    contact = await crud.get_contact_by_id(db, contact_id)
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found.")
    dup = await crud.get_contact_by_email(db, payload.email, exclude_id=contact_id)
    if dup:
        raise HTTPException(status_code=409, detail="Another contact already uses this email.")
    return await crud.update_contact(db, contact_id, payload)


@app.delete("/api/contacts/{contact_id}", tags=["Contacts"])
async def delete_contact(contact_id: int, db: aiosqlite.Connection = Depends(get_db)):
    """Delete a contact by ID."""
    contact = await crud.get_contact_by_id(db, contact_id)
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found.")
    await crud.delete_contact(db, contact_id)
    return {"message": "Contact deleted successfully."}
