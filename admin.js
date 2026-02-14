/*
 Admin dashboard (client-side)
 - Uses localStorage key: 'hh_listings_v1'
 - Simple password check using ADMIN_PASSWORD constant (client-side only). Change this value to match the one in script.js
 - Supports: view, add, edit, delete, clear, export listings
*/

// Match this with the password in script.js (update both for consistency)
const ADMIN_PASSWORD = 'change-this-password';

function $(sel) { return document.querySelector(sel); }
function $all(sel) { return Array.from(document.querySelectorAll(sel)); }

const storageKey = 'hh_listings_v1';
let editingId = null;

function getListings() {
  const raw = localStorage.getItem(storageKey);
  if (!raw) return [];
  try { return JSON.parse(raw); } catch (e) { console.error('Invalid listings JSON', e); return []; }
}

function saveListings(listings) { localStorage.setItem(storageKey, JSON.stringify(listings)); }

function renderTable() {
  const tbody = $('#listingsBody');
  tbody.innerHTML = '';
  const listings = getListings();
  if (!listings.length) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:#777; padding:24px;">No JS listings found.</td></tr>';
    return;
  }
  listings.forEach(l => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${l.id}</td>
      <td>${escapeHtml(l.title || '')}</td>
      <td>${escapeHtml(l.type || '')}</td>
      <td>${l.price ? 'KES ' + Number(l.price).toLocaleString() : ''}</td>
      <td>${escapeHtml(l.location || '')}</td>
      <td style="white-space:nowrap; width:220px;">
        <button class="btn" data-id="${l.id}" data-action="edit">Edit</button>
        <button class="btn" data-id="${l.id}" data-action="delete" style="background:#fff;color:#c0392b;border:1px solid rgba(192,57,43,0.08);">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function escapeHtml(s) { return String(s || '').replace(/[&<>\"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[ch])); }

function showEditor(mode = 'add', id = null) {
  const editor = $('#editor');
  const title = $('#editorTitle');
  $('#editorForm').reset && $('#editorForm').reset();
  editingId = null;
  if (mode === 'add') {
    title.textContent = 'Add listing';
    $('#eTitle').value = '';
    $('#eType').value = 'bedsitter';
    $('#ePrice').value = '';
    $('#eLocation').value = '';
    $('#eMedia').value = '';
  } else {
    title.textContent = 'Edit listing';
    const listings = getListings();
    const item = listings.find(x => x.id === id);
    if (!item) return alert('Listing not found');
    editingId = id;
    $('#eTitle').value = item.title || '';
    $('#eType').value = item.type || '';
    $('#ePrice').value = item.price || '';
    $('#eLocation').value = item.location || '';
    $('#eMedia').value = (item.media || []).map(m => m.src).join(', ');
  }
  editor.classList.remove('hidden');
  editor.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function hideEditor() { $('#editor').classList.add('hidden'); editingId = null; }

function deleteListing(id) {
  if (!confirm('Delete listing permanently?')) return;
  const listings = getListings();
  const idx = listings.findIndex(x => x.id === id);
  if (idx === -1) return alert('Listing not found');
  listings.splice(idx, 1);
  saveListings(listings);
  renderTable();
  alert('Listing deleted');
}

function clearAll() {
  if (!confirm('Clear ALL JS listings? This cannot be undone.')) return;
  localStorage.removeItem(storageKey);
  renderTable();
  alert('All JS listings cleared');
}

function exportJSON() {
  const data = getListings();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'listings-export.json';
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}

// Authentication flow for admin dashboard
function unlockAdmin(password) {
  if (password === ADMIN_PASSWORD) {
    sessionStorage.setItem('hh_admin_unlocked', '1');
    return true;
  }
  return false;
}

function isAdmin() { return sessionStorage.getItem('hh_admin_unlocked') === '1'; }

// Initialization
document.addEventListener('DOMContentLoaded', () => {
  const loginSection = $('#loginSection');
  const dashboard = $('#dashboard');
  const loginForm = $('#loginForm');

  function showDashboard() {
    loginSection.classList.add('hidden');
    dashboard.classList.remove('hidden');
    renderTable();
  }

  if (isAdmin()) showDashboard();

  loginForm.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const pw = $('#adminPassword').value;
    if (!unlockAdmin(pw)) return alert('Incorrect password.');
    $('#adminPassword').value = '';
    showDashboard();
  });

  $('#btnLogout').addEventListener('click', () => {
    sessionStorage.removeItem('hh_admin_unlocked');
    dashboard.classList.add('hidden');
    loginSection.classList.remove('hidden');
  });

  $('#btnExport').addEventListener('click', exportJSON);
  $('#btnClear').addEventListener('click', clearAll);
  $('#btnAdd').addEventListener('click', () => showEditor('add'));
  $('#editorCancel').addEventListener('click', hideEditor);

  $('#editorForm').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const title = $('#eTitle').value.trim();
    const type = $('#eType').value;
    const price = Number($('#ePrice').value) || 0;
    const location = $('#eLocation').value.trim();
    const mediaRaw = $('#eMedia').value.trim();
    const media = mediaRaw ? mediaRaw.split(',').map(s => s.trim()).filter(Boolean).map(src => ({ type: src.match(/\.(mp4|webm|ogg)$/i) ? 'video' : 'image', src })) : [];

    const listings = getListings();
    if (editingId) {
      const idx = listings.findIndex(x => x.id === editingId);
      if (idx === -1) return alert('Listing not found');
      listings[idx] = { ...listings[idx], title, type, price, location, media };
    } else {
      const id = Math.random().toString(36).slice(2,9);
      listings.unshift({ id, title, type, price, location, media });
    }
    saveListings(listings);
    hideEditor();
    renderTable();
  });

  // action delegation for edit/delete buttons in the table
  $('#listingsTable').addEventListener('click', (ev) => {
    const btn = ev.target.closest('button');
    if (!btn) return;
    const id = btn.getAttribute('data-id');
    const action = btn.getAttribute('data-action');
    if (action === 'delete') deleteListing(id);
    if (action === 'edit') showEditor('edit', id);
  });
});