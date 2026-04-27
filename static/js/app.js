'use strict';

const API = '/api/contacts';

// ── DOM refs ────────────────────────────────────────────────────────────────
const grid          = document.getElementById('grid');
const emptyState    = document.getElementById('emptyState');
const emptyTitle    = document.getElementById('emptyTitle');
const emptyMsg      = document.getElementById('emptyMsg');
const loadingState  = document.getElementById('loadingState');
const headerCount   = document.getElementById('headerCount');
const searchInput   = document.getElementById('searchInput');
const clearSearch   = document.getElementById('clearSearch');

// Form modal
const formOverlay   = document.getElementById('formOverlay');
const modalTitle    = document.getElementById('modalTitle');
const contactForm   = document.getElementById('contactForm');
const editId        = document.getElementById('editId');
const formErrors    = document.getElementById('formErrors');
const submitBtn     = document.getElementById('submitBtn');
const submitLabel   = document.getElementById('submitLabel');
const submitSpinner = document.getElementById('submitSpinner');

// Delete modal
const deleteOverlay  = document.getElementById('deleteOverlay');
const deleteName     = document.getElementById('deleteName');
const confirmDelete  = document.getElementById('confirmDelete');
const deleteLabel    = document.getElementById('deleteLabel');
const deleteSpinner  = document.getElementById('deleteSpinner');

// Fields
const fields = {
  first_name: document.getElementById('fFirst'),
  last_name:  document.getElementById('fLast'),
  email:      document.getElementById('fEmail'),
  phone:      document.getElementById('fPhone'),
  address:    document.getElementById('fAddress'),
};
const fieldErrors = {
  first_name: document.getElementById('errFirst'),
  last_name:  document.getElementById('errLast'),
  email:      document.getElementById('errEmail'),
  phone:      document.getElementById('errPhone'),
  address:    document.getElementById('errAddress'),
};

let deleteTargetId = null;
let searchTimer    = null;


// ── Utility ─────────────────────────────────────────────────────────────────

function showToast(msg, type = 'info') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = `show ${type}`;
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => { toast.className = ''; }, 3000);
}

function icon(path, size = 14) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="2" stroke-linecap="round">${path}</svg>`;
}

function initials(first, last) {
  return `${first[0] || ''}${last[0] || ''}`.toUpperCase();
}

function formatDate(str) {
  if (!str) return '';
  const d = new Date(str.replace(' ', 'T') + 'Z');
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function setLoading(on) {
  loadingState.style.display = on ? 'flex' : 'none';
  grid.style.display         = on ? 'none' : 'grid';
  emptyState.style.display   = 'none';
}

function clearFieldErrors() {
  Object.keys(fields).forEach(k => {
    fields[k].classList.remove('err');
    fieldErrors[k].textContent = '';
  });
  formErrors.style.display = 'none';
  formErrors.innerHTML = '';
}

function showFieldErrors(errors) {
  // errors is an array of {loc, msg} from FastAPI or plain strings
  clearFieldErrors();
  const messages = [];
  errors.forEach(e => {
    const msg = typeof e === 'string' ? e : e.msg;
    const loc = typeof e === 'object' && e.loc ? e.loc[e.loc.length - 1] : null;
    if (loc && fields[loc]) {
      fields[loc].classList.add('err');
      fieldErrors[loc].textContent = msg.replace('Value error, ', '');
    } else {
      messages.push(msg);
    }
  });
  if (messages.length) {
    formErrors.innerHTML = messages.join('<br>');
    formErrors.style.display = 'block';
  }
}


// ── Render ──────────────────────────────────────────────────────────────────

function renderCard(c) {
  const div = document.createElement('div');
  div.className = 'card';
  div.dataset.id = c.id;
  div.innerHTML = `
    <div class="card-top">
      <div class="avatar">${initials(c.first_name, c.last_name)}</div>
      <div>
        <div class="card-name">${esc(c.first_name)} ${esc(c.last_name)}</div>
        <div class="card-date">Added ${formatDate(c.created_at)}</div>
      </div>
    </div>
    <div class="card-info">
      <div class="info-row">
        ${icon('<rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22,4 12,13 2,4"/>')}
        <a href="mailto:${esc(c.email)}">${esc(c.email)}</a>
      </div>
      <div class="info-row">
        ${icon('<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.15 11.5 19.79 19.79 0 0 1 1.08 2.18 2 2 0 0 1 3.05 0h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.09 7.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 21 14.92z"/>')}
        <span>${esc(c.phone)}</span>
      </div>
      <div class="info-row">
        ${icon('<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>')}
        <span>${esc(c.address)}</span>
      </div>
    </div>
    <div class="card-actions">
      <button class="btn btn-ghost edit-btn" data-id="${c.id}">
        ${icon('<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>')}
        Edit
      </button>
      <button class="btn btn-danger delete-btn" data-id="${c.id}" data-name="${esc(c.first_name)} ${esc(c.last_name)}">
        ${icon('<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>')}
        Delete
      </button>
    </div>
  `;
  return div;
}

function esc(str) {
  return String(str)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;');
}

function renderGrid(contacts) {
  grid.innerHTML = '';
  if (!contacts.length) {
    grid.style.display = 'none';
    emptyState.style.display = 'block';
    const q = searchInput.value.trim();
    if (q) {
      emptyTitle.textContent = 'No results found';
      emptyMsg.textContent = `Nothing matched "${q}". Try a different search.`;
    } else {
      emptyTitle.textContent = 'No contacts yet';
      emptyMsg.textContent = 'Hit "New Contact" to add your first one.';
    }
    headerCount.textContent = '0 contacts';
    return;
  }
  emptyState.style.display = 'none';
  grid.style.display = 'grid';
  contacts.forEach((c, i) => {
    const card = renderCard(c);
    card.style.animationDelay = `${i * 30}ms`;
    grid.appendChild(card);
  });
  const n = contacts.length;
  headerCount.textContent = `${n} contact${n !== 1 ? 's' : ''}`;
}


// ── API calls ────────────────────────────────────────────────────────────────

async function loadContacts(q = '') {
  setLoading(true);
  try {
    const res = await fetch(`${API}?q=${encodeURIComponent(q)}`);
    const data = await res.json();
    renderGrid(data);
  } catch {
    showToast('Could not load contacts.', 'error');
  } finally {
    loadingState.style.display = 'none';
  }
}

async function saveContact(e) {
  e.preventDefault();
  clearFieldErrors();

  const payload = {
    first_name: fields.first_name.value.trim(),
    last_name:  fields.last_name.value.trim(),
    email:      fields.email.value.trim(),
    phone:      fields.phone.value.trim(),
    address:    fields.address.value.trim(),
  };

  const id = editId.value;
  const url    = id ? `${API}/${id}` : API;
  const method = id ? 'PUT' : 'POST';

  submitBtn.disabled = true;
  submitLabel.style.display = 'none';
  submitSpinner.style.display = 'inline-block';

  try {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();

    if (!res.ok) {
      const errors = data.detail;
      if (Array.isArray(errors)) {
        showFieldErrors(errors);
      } else {
        formErrors.innerHTML = errors || 'Something went wrong.';
        formErrors.style.display = 'block';
      }
      return;
    }

    closeModal('formOverlay');
    showToast(id ? 'Contact updated!' : 'Contact added!', 'success');
    loadContacts(searchInput.value.trim());
  } catch {
    showToast('Request failed. Is the server running?', 'error');
  } finally {
    submitBtn.disabled = false;
    submitLabel.style.display = 'inline';
    submitSpinner.style.display = 'none';
  }
}

async function deleteContact() {
  if (!deleteTargetId) return;

  confirmDelete.disabled = true;
  deleteLabel.style.display = 'none';
  deleteSpinner.style.display = 'inline-block';

  try {
    const res = await fetch(`${API}/${deleteTargetId}`, { method: 'DELETE' });
    if (res.ok) {
      closeModal('deleteOverlay');
      showToast('Contact deleted.', 'success');
      loadContacts(searchInput.value.trim());
    } else {
      showToast('Failed to delete contact.', 'error');
    }
  } catch {
    showToast('Request failed.', 'error');
  } finally {
    confirmDelete.disabled = false;
    deleteLabel.style.display = 'inline';
    deleteSpinner.style.display = 'none';
  }
}

async function openEditModal(id) {
  try {
    const res = await fetch(`${API}/${id}`);
    const c = await res.json();
    clearFieldErrors();
    editId.value = c.id;
    fields.first_name.value = c.first_name;
    fields.last_name.value  = c.last_name;
    fields.email.value      = c.email;
    fields.phone.value      = c.phone;
    fields.address.value    = c.address;
    modalTitle.textContent  = 'Edit Contact';
    submitLabel.textContent = 'Save Changes';
    openModal('formOverlay');
  } catch {
    showToast('Could not load contact.', 'error');
  }
}


// ── Modal helpers ─────────────────────────────────────────────────────────

function openModal(id) {
  document.getElementById(id).classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeModal(id) {
  document.getElementById(id).classList.remove('open');
  document.body.style.overflow = '';
}

function openAddModal() {
  contactForm.reset();
  clearFieldErrors();
  editId.value = '';
  modalTitle.textContent  = 'Add Contact';
  submitLabel.textContent = 'Save Contact';
  openModal('formOverlay');
  fields.first_name.focus();
}


// ── Event wiring ──────────────────────────────────────────────────────────

document.getElementById('addBtn').addEventListener('click', openAddModal);
document.getElementById('closeForm').addEventListener('click', () => closeModal('formOverlay'));
document.getElementById('cancelForm').addEventListener('click', () => closeModal('formOverlay'));
contactForm.addEventListener('submit', saveContact);

document.getElementById('closeDelete').addEventListener('click', () => closeModal('deleteOverlay'));
document.getElementById('cancelDelete').addEventListener('click', () => closeModal('deleteOverlay'));
confirmDelete.addEventListener('click', deleteContact);

// Close overlay on backdrop click
[formOverlay, deleteOverlay].forEach(overlay => {
  overlay.addEventListener('click', e => {
    if (e.target === overlay) closeModal(overlay.id);
  });
});

// Escape key
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeModal('formOverlay');
    closeModal('deleteOverlay');
  }
});

// Event delegation for edit/delete buttons on cards
grid.addEventListener('click', e => {
  const editBtn   = e.target.closest('.edit-btn');
  const deleteBtn = e.target.closest('.delete-btn');
  if (editBtn)   openEditModal(editBtn.dataset.id);
  if (deleteBtn) {
    deleteTargetId = deleteBtn.dataset.id;
    deleteName.textContent = deleteBtn.dataset.name;
    openModal('deleteOverlay');
  }
});

// Search with debounce
searchInput.addEventListener('input', () => {
  const q = searchInput.value.trim();
  clearSearch.style.display = q ? 'flex' : 'none';
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => loadContacts(q), 300);
});

clearSearch.addEventListener('click', () => {
  searchInput.value = '';
  clearSearch.style.display = 'none';
  loadContacts();
  searchInput.focus();
});


// ── Boot ──────────────────────────────────────────────────────────────────
loadContacts();
