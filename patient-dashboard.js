// ── Auth guard ─────────────────────────────────────────────
const token = localStorage.getItem('h404_token');
const role  = localStorage.getItem('h404_role');
const name  = localStorage.getItem('h404_name');

if (!token || role !== 'patient') { window.location.href = '/login'; }

const API = '/api';

function authFetch(url, opts = {}) {
  opts.headers = { ...(opts.headers || {}), 'Authorization': `Bearer ${token}` };
  return fetch(url, opts);
}

function logout() { localStorage.clear(); window.location.href = '/login'; }

document.addEventListener('DOMContentLoaded', async () => {
  const hamburger = document.getElementById('hamburger');
  const navLinks  = document.getElementById('navLinks');
  if (hamburger) hamburger.addEventListener('click', () => navLinks.classList.toggle('active'));

  document.getElementById('navName').textContent    = `👤 ${name}`;
  document.getElementById('welcomeMsg').textContent = `Welcome, ${name}!`;

  await Promise.all([loadAppointments(), loadVitals(), loadNotes(), loadDoctors()]);

  const form = document.getElementById('feedbackForm');
  if (form) form.addEventListener('submit', submitFeedback);
});

async function loadAppointments() {
  try {
    const res  = await authFetch(`${API}/my/appointments`);
    const data = await res.json();
    const list = document.getElementById('appointmentsList');
    document.getElementById('statAppts').textContent     = data.length;
    document.getElementById('statCompleted').textContent = data.filter(a => a.status === 'Completed').length;
    if (!data.length) { list.innerHTML = '<p class="placeholder-text">No appointments found.</p>'; return; }
    list.innerHTML = data.map(a => `
      <div class="appt-item">
        <div class="appt-info">
          <span class="appt-date">📅 ${new Date(a.appointment_date).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}</span>
          <span class="appt-doctor">🩺 ${a.doctor_name}</span>
          ${a.treatment_name ? `<span class="appt-treatment">💊 ${a.treatment_name}</span>` : ''}
        </div>
        <span class="status-badge ${a.status.toLowerCase()}">${a.status}</span>
      </div>`).join('');
  } catch(e) { console.error(e); }
}

async function loadVitals() {
  try {
    const res  = await authFetch(`${API}/my/vitals`);
    const data = await res.json();
    if (data.length) document.getElementById('statHR').textContent = `${data[0].heart_rate} bpm`;
    const labels = data.map(v => new Date(v.recorded_at).toLocaleDateString('en-GB',{day:'numeric',month:'short'})).reverse();
    const hrs    = data.map(v => v.heart_rate).reverse();
    const ctx    = document.getElementById('vitalsChart').getContext('2d');
    new Chart(ctx, {
      type: 'line',
      data: { labels, datasets: [{ label:'Heart Rate (bpm)', data:hrs, borderColor:'#f97316', backgroundColor:'rgba(249,115,22,0.1)', borderWidth:2, tension:0.4, pointBackgroundColor:'#f97316', fill:true }] },
      options: { responsive:true, plugins:{ legend:{ display:false } }, scales:{ y:{ beginAtZero:false }, x:{ grid:{ display:false } } } }
    });
  } catch(e) { console.error(e); }
}

async function loadNotes() {
  try {
    const res   = await authFetch(`${API}/my/comments`);
    const data  = await res.json();
    const notes = data.comments || [];
    document.getElementById('statNotes').textContent = notes.length;
    document.getElementById('noteBadge').textContent = notes.length;
    const feed = document.getElementById('notesFeed');
    if (!notes.length) { feed.innerHTML = '<p class="placeholder-text">No clinician notes yet.</p>'; return; }
    feed.innerHTML = notes.map(n => `
      <div class="note-card priority-${n.priority}">
        <div class="note-header">
          <span class="note-author">🩺 ${n.author}</span>
          <span class="note-cat">${n.category}</span>
          ${n.priority !== 'Normal' ? `<span class="note-priority ${n.priority}">${n.priority}</span>` : ''}
          <span class="note-time">${new Date(n.created_at).toLocaleString('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}</span>
        </div>
        <div class="note-body">${n.comment_text}</div>
      </div>`).join('');
  } catch(e) { console.error(e); }
}

async function loadDoctors() {
  try {
    const res  = await fetch(`${API}/doctors`);
    const data = await res.json();
    const sel  = document.getElementById('fbDoctor');
    sel.innerHTML = '<option value="">Select doctor</option>' + data.map(d => `<option value="${d.doctor_id}">${d.name}</option>`).join('');
  } catch(e) { console.error(e); }
}

async function submitFeedback(e) {
  e.preventDefault();
  const doctor_id = document.getElementById('fbDoctor').value;
  const rating    = document.getElementById('fbRating').value;
  const comments  = document.getElementById('fbComment').value;
  const msgBox    = document.getElementById('fbMsg');
  if (!doctor_id || !rating) return;
  try {
    const res  = await authFetch(`${API}/my/feedback`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ doctor_id, rating, comments }) });
    const data = await res.json();
    msgBox.style.cssText = `display:block;margin-top:10px;padding:10px;border-radius:8px;font-size:13px;background:${res.ok?'#f0fdf4':'#fef2f2'};color:${res.ok?'#16a34a':'#dc2626'}`;
    msgBox.textContent   = res.ok ? '✅ Feedback submitted!' : data.error;
    if (res.ok) { e.target.reset(); setTimeout(loadFeedbackHistory, 500); }
  } catch(e) { console.error(e); }
}

// ── Feedback History ───────────────────────────────────────
async function loadFeedbackHistory() {
  try {
    const res  = await authFetch(`${API}/my/feedback`);
    const data = await res.json();
    const feed = document.getElementById('feedbackHistory');
    if (!data.length) { feed.innerHTML = '<p class="placeholder-text">No feedback submitted yet.</p>'; return; }

    const ratingColor = { Good:'#22c55e', Average:'#3b82f6', Poor:'#f97316', 'Very Poor':'#ef4444' };

    feed.innerHTML = data.map(f => `
      <div class="note-card" style="border-left:4px solid ${ratingColor[f.rating]||'#252b61'}">
        <div class="note-header">
          <span class="note-author">🩺 ${f.doctor_name}</span>
          <span class="note-cat" style="background:${ratingColor[f.rating]||'#252b61'};color:#fff;">${f.rating}</span>
          <span class="note-time">${new Date(f.created_at).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}</span>
        </div>
        <div class="note-body" style="margin-bottom:10px;">${f.comments || '<em style="color:#9ca3af">No comment</em>'}</div>
        ${f.replies && f.replies.length ? `
          <div style="background:#f0f4ff;border-left:3px solid #252b61;padding:10px 14px;border-radius:8px;margin-top:8px;">
            <div style="font-size:11px;color:#6b7280;font-weight:600;margin-bottom:4px;">💬 Clinician Reply — ${f.replies[0].clinician_name}</div>
            <div style="font-size:13px;color:#1e2456;">${f.replies[0].reply_text}</div>
          </div>
        ` : '<p style="font-size:12px;color:#9ca3af;margin-top:6px;">⏳ Awaiting clinician reply…</p>'}
      </div>
    `).join('');
  } catch(e) { console.error(e); }
}

// Load feedback history on init
document.addEventListener('DOMContentLoaded', () => {
  setTimeout(loadFeedbackHistory, 500);
});
