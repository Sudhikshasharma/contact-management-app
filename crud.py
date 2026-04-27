import aiosqlite
from schemas import ContactCreate, ContactUpdate


async def get_all_contacts(db: aiosqlite.Connection, search: str = ""):
    if search:
        q = f"%{search}%"
        cursor = await db.execute(
            """SELECT * FROM contacts
               WHERE first_name LIKE ? OR last_name LIKE ?
                  OR email LIKE ? OR phone LIKE ?
               ORDER BY first_name COLLATE NOCASE, last_name COLLATE NOCASE""",
            (q, q, q, q),
        )
    else:
        cursor = await db.execute(
            "SELECT * FROM contacts ORDER BY first_name COLLATE NOCASE, last_name COLLATE NOCASE"
        )
    rows = await cursor.fetchall()
    return [dict(r) for r in rows]


async def get_contact_by_id(db: aiosqlite.Connection, contact_id: int):
    cursor = await db.execute("SELECT * FROM contacts WHERE id = ?", (contact_id,))
    row = await cursor.fetchone()
    return dict(row) if row else None


async def get_contact_by_email(db: aiosqlite.Connection, email: str, exclude_id: int = None):
    if exclude_id:
        cursor = await db.execute(
            "SELECT id FROM contacts WHERE email = ? AND id != ?", (email, exclude_id)
        )
    else:
        cursor = await db.execute("SELECT id FROM contacts WHERE email = ?", (email,))
    return await cursor.fetchone()


async def create_contact(db: aiosqlite.Connection, data: ContactCreate):
    cursor = await db.execute(
        """INSERT INTO contacts (first_name, last_name, address, email, phone)
           VALUES (?, ?, ?, ?, ?)""",
        (data.first_name, data.last_name, data.address, data.email.lower(), data.phone),
    )
    await db.commit()
    return await get_contact_by_id(db, cursor.lastrowid)


async def update_contact(db: aiosqlite.Connection, contact_id: int, data: ContactUpdate):
    await db.execute(
        """UPDATE contacts
           SET first_name=?, last_name=?, address=?, email=?, phone=?
           WHERE id=?""",
        (data.first_name, data.last_name, data.address, data.email.lower(), data.phone, contact_id),
    )
    await db.commit()
    return await get_contact_by_id(db, contact_id)


async def delete_contact(db: aiosqlite.Connection, contact_id: int):
    await db.execute("DELETE FROM contacts WHERE id = ?", (contact_id,))
    await db.commit()
