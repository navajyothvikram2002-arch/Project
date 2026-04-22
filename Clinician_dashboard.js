// ── Global variables ───────────────────────────────────────
var selectedPatientId  = null;
var selectedPatientRef = null;

function clinFetch(url, opts) {
  opts = opts || {};
  var tok = localStorage.getItem('h404_token');
  opts.headers = Object.assign({}, opts.headers || {}, { 'Authorization': 'Bearer ' + tok });
  return fetch(url, opts);
}

document.addEventListener("DOMContentLoaded", function () {

    const hamburger = document.getElementById("hamburger");
    const navLinks = document.getElementById("navLinks");

    hamburger.style.transition = "transform 0.5s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.3s ease";
    hamburger.style.transformStyle = "preserve-3d";

    hamburger.addEventListener("click", function () {

        const isActive = navLinks.classList.toggle("active");

        // Exit animation
        hamburger.style.transform = "rotateY(90deg) scale(0.8)";
        hamburger.style.opacity = "0";

        setTimeout(() => {

            hamburger.textContent = isActive ? "✖" : "☰";

            // Enter animation
            hamburger.style.transform = "rotateY(0deg) scale(1.1)";
            hamburger.style.opacity = "1";

            setTimeout(() => {
                hamburger.style.transform = "scale(1)";
            }, 200);

        }, 80);

    });
    buildPatientList();
    renderComments();
    renderCalendar(currentDate);
    loadApptDropdowns();

});
// TOGGLE NAV LINKS (mobile)
function toggleNavLinks() {
    var navLinks = document.getElementById("navLinks");
    navLinks.classList.toggle("active");
}

// SIDEBAR TOGGLE (mobile)
function toggleSidebar() {
    var sidebar = document.getElementById("sidebar");
    var overlay = document.getElementById("sidebarOverlay");
    if (sidebar) {
        sidebar.classList.toggle("open");
        overlay.classList.toggle("open");
    }
}

function closeSidebar() {
    var sidebar = document.getElementById("sidebar");
    var overlay = document.getElementById("sidebarOverlay");
    if (sidebar) {
        sidebar.classList.remove("open");
        overlay.classList.remove("open");
    }
}

// PATIENTS DATA
const patients = [
    { id:1,  name:"John",    age:25, gender:"Male",   treatment:"Fever",    doctor:"Dr. Smith",  appointmentDate:"2026-03-10" },
    { id:2,  name:"Emma",    age:30, gender:"Female", treatment:"Cold",     doctor:"Dr. Lee",    appointmentDate:"2026-03-11" },
    { id:3,  name:"Raj",     age:28, gender:"Male",   treatment:"Injury",   doctor:"Dr. Kumar",  appointmentDate:"2026-03-12" },
    { id:4,  name:"Sophia",  age:40, gender:"Female", treatment:"Diabetes", doctor:"Dr. Brown",  appointmentDate:"2026-03-13" },
    { id:5,  name:"Arun",    age:35, gender:"Male",   treatment:"Flu",      doctor:"Dr. Clark",  appointmentDate:"2026-03-14" },
    { id:6,  name:"Olivia",  age:22, gender:"Female", treatment:"Allergy",  doctor:"Dr. Adams",  appointmentDate:"2026-03-15" },
    { id:7,  name:"David",   age:45, gender:"Male",   treatment:"BP",       doctor:"Dr. Miller", appointmentDate:"2026-03-16" },
    { id:8,  name:"Mia",     age:33, gender:"Female", treatment:"Migraine", doctor:"Dr. Wilson", appointmentDate:"2026-03-17" },
    { id:9,  name:"Karthik", age:27, gender:"Male",   treatment:"Fracture", doctor:"Dr. Taylor", appointmentDate:"2026-03-18" },
    { id:10, name:"Liam",    age:29, gender:"Male",   treatment:"Asthma",   doctor:"Dr. Thomas", appointmentDate:"2026-03-19" }
];

// FEEDBACK DATA (from SQL)
const feedbackData = [
    { patient:"John",    rating:"Good",      text:"Doctor was very attentive and helpful.",            date:"16/3/2026" },
    { patient:"Emma",    rating:"Good",      text:"Great experience, felt well taken care of.",        date:"16/3/2026" },
    { patient:"Raj",     rating:"Average",   text:"Waiting time was long but treatment was fine.",     date:"16/3/2026" },
    { patient:"Sophia",  rating:"Good",      text:"Very professional staff and clean environment.",    date:"16/3/2026" },
    { patient:"Arun",    rating:"Poor",      text:"Had to wait too long and felt rushed.",             date:"16/3/2026" },
    { patient:"Olivia",  rating:"Good",      text:"Excellent service, highly recommend Dr. Adams.",    date:"16/3/2026" },
    { patient:"David",   rating:"Average",   text:"Treatment was okay, could be better communication.",date:"16/3/2026" },
    { patient:"Mia",     rating:"Good",      text:"Dr. Wilson explained everything clearly.",          date:"16/3/2026" },
    { patient:"Karthik", rating:"Very Poor", text:"Long waiting time and poor communication.",         date:"16/3/2026" },
    { patient:"Liam",    rating:"Good",      text:"Smooth experience from start to finish.",           date:"16/3/2026" }
];


// SIDEBAR NAVIGATION
function showPage(pageName, btn) {
    document.querySelectorAll('.page').forEach(function(p) { p.classList.remove('active'); });
    document.querySelectorAll('.sidebar-link').forEach(function(b) { b.classList.remove('active'); });
    document.getElementById('page-' + pageName).classList.add('active');
    btn.classList.add('active');
}

// LOGOUT
function logout() { window.location.href = "index.html"; }

// BUILD PATIENT LIST
function buildPatientList() {
    var list = document.getElementById("patients");
    list.innerHTML = "";
    patients.forEach(function(p) {
        var li = document.createElement("li");
        li.innerHTML = '<span class="patient-name">' + p.name + '</span><button class="pdf-btn">PDF</button>';
        li.querySelector(".patient-name").addEventListener("click", function() { showDetails(p.id); });
        li.querySelector(".pdf-btn").addEventListener("click", function(e) {
            e.stopPropagation();
            downloadPDF(p.name);
        });
        list.appendChild(li);
    });
}

// RATING COLOR
function ratingColor(rating) {
    var colors = { 'Good':'#22c55e', 'Average':'#3b82f6', 'Poor':'#f97316', 'Very Poor':'#ef4444' };
    return colors[rating] || '#252b61';
}

// SHOW PATIENT DETAILS
function showDetails(id) {
    var p = patients.find(function(pt) { return pt.id === id; });
    var box = document.getElementById("patientDetails");

    // Get feedback for this patient
    var pFeedback = feedbackData.filter(function(c) { return c.patient === p.name; });

    var feedbackHTML = '';
    if (pFeedback.length > 0) {
        var cards = pFeedback.map(function(c) {
            var cls = c.rating.replace(" ", "");
            return '<div style="background:#f8f8f8;border-radius:8px;padding:10px 12px;border-left:3px solid ' + ratingColor(c.rating) + ';margin-bottom:6px;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">' +
                '<span class="rating-badge badge-' + cls + '">' + c.rating + '</span>' +
                '<span style="font-size:11px;color:#999;">' + c.date + '</span>' +
                '</div>' +
                '<div style="font-size:13px;color:#555;">' + c.text + '</div>' +
                '</div>';
        }).join("");
        feedbackHTML = '<div class="info-row" style="display:block;border-bottom:none;"><b>Feedback:</b><div style="margin-top:8px;">' + cards + '</div></div>';
    } else {
        feedbackHTML = '<div class="info-row"><b>Feedback:</b><span style="color:#999;">No feedback yet</span></div>';
    }

    box.innerHTML =
        '<h3>Patient File</h3>' +
        '<div class="info-row"><b>Name:</b> ' + p.name + '</div>' +
        '<div class="info-row"><b>Age:</b> ' + p.age + '</div>' +
        '<div class="info-row"><b>Gender:</b> ' + p.gender + '</div>' +
        '<div class="info-row"><b>Treatment:</b> ' + p.treatment + '</div>' +
        '<div class="info-row"><b>Doctor:</b> ' + p.doctor + '</div>' +
        '<div class="info-row"><b>Appointment:</b> ' + p.appointmentDate + '</div>' +
        feedbackHTML;

    // ── Show Add forms ──
    selectedPatientId  = p.id;
    selectedPatientRef = 'PT-' + p.id;

    var apptPanel = document.getElementById('addApptPanel');
    var notePanel = document.getElementById('addNotePanel');
    if (apptPanel) { apptPanel.style.display = 'block'; loadApptDropdowns(); }
    if (notePanel)   notePanel.style.display  = 'block';

    // Clear previous messages
    ['apptMsg','noteMsg'].forEach(function(id){ var el=document.getElementById(id); if(el) el.style.display='none'; });
}

// PDF DOWNLOAD
function downloadPDF(name) {
    var p = patients.find(function(pt) { return pt.name === name; });
    var content = "PATIENT REPORT\n==============\nName       : " + p.name +
        "\nAge        : " + p.age + "\nGender     : " + p.gender +
        "\nTreatment  : " + p.treatment + "\nDoctor     : " + p.doctor +
        "\nAppointment: " + p.appointmentDate;
    var a = document.createElement("a");
    var file = new Blob([content], { type: 'text/plain' });
    a.href = URL.createObjectURL(file);
    a.download = name + "_report.txt";
    a.click();
}

// RENDER FEEDBACK COMMENTS
function renderComments() {
    var list = document.getElementById("commentsList");
    if (feedbackData.length === 0) {
        list.innerHTML = '<p style="color:#999;font-size:14px;">No comments yet.</p>';
        return;
    }
    list.innerHTML = feedbackData.map(function(c) {
        var cls = c.rating.replace(" ", "");
        return '<div class="comment-card ' + cls + '">' +
            '<div class="comment-meta">' +
            '<span class="comment-patient">' + c.patient + '</span>' +
            '<span class="rating-badge badge-' + cls + '">' + c.rating + '</span>' +
            '</div>' +
            '<div class="comment-text">' + c.text + '</div>' +
            '<div class="comment-date">' + c.date + '</div>' +
            '</div>';
    }).join("");
}

// CALENDAR
var currentDate = new Date();

function changeMonth(dir) {
    currentDate.setMonth(currentDate.getMonth() + dir);
    renderCalendar(currentDate);
}

function renderCalendar(date) {
    var calendar = document.getElementById("calendar");
    calendar.innerHTML = "";

    var year      = date.getFullYear();
    var month     = date.getMonth();
    var firstDay  = new Date(year, month, 1).getDay();
    var totalDays = new Date(year, month + 1, 0).getDate();
    var today     = new Date();

    document.getElementById("monthLabel").textContent =
        date.toLocaleString('default', { month: 'long' }) + " " + year;

    ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].forEach(function(d) {
        var hdr = document.createElement("div");
        hdr.className = "day-header";
        hdr.textContent = d;
        calendar.appendChild(hdr);
    });

    for (var i = 0; i < firstDay; i++) {
        var empty = document.createElement("div");
        empty.className = "day empty";
        calendar.appendChild(empty);
    }

    for (var day = 1; day <= totalDays; day++) {
        var d = document.createElement("div");
        d.className = "day";
        d.textContent = day;
        if (day === today.getDate() && month === today.getMonth() && year === today.getFullYear()) {
            d.classList.add("today");
        }
        var dateStr = year + "-" + String(month + 1).padStart(2,'0') + "-" + String(day).padStart(2,'0');
        d.addEventListener("click", (function(ds, dy, dt) {
            return function() { showDateModal(ds, dy, dt); };
        })(dateStr, day, date));
        calendar.appendChild(d);
    }
}

// DATE MODAL
function showDateModal(dateStr, day, date) {
    var monthName = date.toLocaleString('default', { month: 'long' });
    var year = date.getFullYear();
    document.getElementById("modalTitle").textContent = "Appointments — " + day + " " + monthName + " " + year;
    var patientsOnDate = patients.filter(function(p) { return p.appointmentDate === dateStr; });
    var content = document.getElementById("modalContent");
    if (patientsOnDate.length === 0) {
        content.innerHTML = '<p class="modal-empty">No appointments on this date.</p>';
    } else {
        content.innerHTML = patientsOnDate.map(function(p) {
            return '<div class="modal-patient-card">' +
                '<p><b>Patient:</b> ' + p.name + '</p>' +
                '<p><b>Age:</b> ' + p.age + ' &nbsp;|&nbsp; <b>Gender:</b> ' + p.gender + '</p>' +
                '<p><b>Treatment:</b> ' + p.treatment + '</p>' +
                '<p><b>Doctor:</b> ' + p.doctor + '</p>' +
                '</div>';
        }).join("");
    }
    document.getElementById("modalOverlay").classList.add("open");
}

function closeModal() {
    document.getElementById("modalOverlay").classList.remove("open");
}
// reply for Comment
function renderComments() {
    var list = document.getElementById("commentsList");
    list.innerHTML = feedbackData.map(function(c, i) {
        var cls = c.rating.replace(" ", "");
        return '<div class="comment-card ' + cls + '">' +
            '<div class="comment-meta">' +
            '<span class="comment-patient">' + c.patient + '</span>' +
            '<span class="rating-badge badge-' + cls + '">' + c.rating + '</span>' +
            '</div>' +
            '<div class="comment-text">' + c.text + '</div>' +
            '<div class="comment-date">' + c.date + '</div>' +
            '<button class="reply-toggle-btn" onclick="toggleReply(' + i + ')">&#x21A9; Reply</button>' +
            '<div class="reply-box" id="reply-box-' + i + '" style="display:none;">' +
            '<textarea id="reply-ta-' + i + '" placeholder="Reply to ' + c.patient + '..."></textarea>' +
            '<button class="reply-send-btn" onclick="sendReply(' + i + ',\'' + c.patient + '\')">Send Reply</button>' +
            '</div>' +
            '<div id="reply-shown-' + i + '"></div>' +
            '</div>';
    }).join("");
}

function toggleReply(i) {
    var box = document.getElementById("reply-box-" + i);
    box.style.display = box.style.display === "flex" ? "none" : "flex";
}

function sendReply(i, name) {
    var ta = document.getElementById("reply-ta-" + i);
    var msg = ta.value.trim();
    if (!msg) return;
    document.getElementById("reply-shown-" + i).innerHTML =
        '<div class="clinician-reply"><div class="reply-label">Clinician\'s reply to ' + name + '</div>' +
        '<div class="reply-text">' + msg + '</div></div>';
    document.getElementById("reply-box-" + i).style.display = "none";
    ta.value = "";
}
// ── Load Patient Feedback with Reply ──────────────────────
async function loadPatientFeedback() {
  const list = document.getElementById('patientFeedbackList');
  if (!list) return;
  try {
    const res  = await clinFetch('/api/feedback/all');
    const data = await res.json();

    if (!data.length) { list.innerHTML = '<p style="color:#999;font-size:14px;">No feedback yet.</p>'; return; }

    const ratingColor = { Good:'#22c55e', Average:'#3b82f6', Poor:'#f97316', 'Very Poor':'#ef4444' };
    const goodCount = data.filter(f => f.rating === 'Good').length;
    const pct = Math.round((goodCount / data.length) * 100);
    const pctEl = document.getElementById('percentage');
    if (pctEl) pctEl.textContent = pct + '%';

    list.innerHTML = data.map(f => `
      <div class="comment-card" style="border-left:4px solid ${ratingColor[f.rating]||'#252b61'};margin-bottom:14px;">
        <div class="comment-meta">
          <span class="comment-patient">👤 ${f.patient_name}</span>
          <span class="rating-badge" style="background:${ratingColor[f.rating]||'#252b61'};color:#fff;">${f.rating}</span>
          <span style="font-size:11px;color:#999;margin-left:auto;">${new Date(f.created_at).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}</span>
        </div>
        <div class="comment-text">🩺 ${f.doctor_name} · ${f.comments || '<em>No comment</em>'}</div>

        ${f.replies && f.replies.length ? `
          <div style="background:#f0f4ff;border-left:3px solid #252b61;padding:10px 14px;border-radius:8px;margin-top:10px;">
            <div style="font-size:11px;color:#6b7280;font-weight:600;">💬 Reply by ${f.replies[0].clinician_name}</div>
            <div style="font-size:13px;color:#1e2456;margin-top:4px;">${f.replies[0].reply_text}</div>
          </div>
        ` : `
          <div style="margin-top:10px;">
            <textarea id="reply-${f.feedback_id}" placeholder="Type your reply to ${f.patient_name}…"
              style="width:100%;padding:8px 12px;border:1.5px solid #e5e7eb;border-radius:8px;font-size:13px;font-family:inherit;resize:vertical;min-height:60px;outline:none;"></textarea>
            <button onclick="sendReplyToPatient(${f.feedback_id})"
              style="margin-top:6px;padding:7px 18px;background:#252b61;color:#fff;border:none;border-radius:8px;font-size:13px;cursor:pointer;">
              📨 Send Reply
            </button>
          </div>
        `}
      </div>
    `).join('');
  } catch(e) { console.error(e); }
}

async function sendReplyToPatient(feedbackId) {
  const ta  = document.getElementById(`reply-${feedbackId}`);
  const txt = ta ? ta.value.trim() : '';
  if (!txt) { alert('Please write a reply first!'); return; }
  try {
    const res = await clinFetch(`/api/feedback/${feedbackId}/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reply_text: txt })
    });
    if (res.ok) {
      alert('✅ Reply sent to patient!');
      loadPatientFeedback();
    }
  } catch(e) { console.error(e); }
}

// Load on page init
document.addEventListener('DOMContentLoaded', function() {
  loadPatientFeedback();
});

// ── Load doctors + treatments for dropdowns ────────────────
// ── Load doctors + treatments for dropdowns ────────────────
function loadApptDropdowns() {
  fetch('/api/doctors')
    .then(function(r){ return r.json(); })
    .then(function(doctors){
      var dSel = document.getElementById('apptDoctor');
      if (!dSel) return;
      dSel.innerHTML = '<option value="">Select doctor</option>' +
        doctors.map(function(d){ return '<option value="'+d.doctor_id+'">'+d.name+'</option>'; }).join('');
    }).catch(function(e){ console.error('Doctor fetch error:', e); });

  clinFetch('/api/treatments')
    .then(function(r){ return r.json(); })
    .then(function(treatments){
      var tSel = document.getElementById('apptTreatment');
      if (!tSel) return;
      tSel.innerHTML = '<option value="">Select treatment</option>' +
        treatments.map(function(t){ return '<option value="'+t.treatment_id+'">'+t.treatment_name+'</option>'; }).join('');
    }).catch(function(e){ console.error('Treatment fetch error:', e); });
}

// ── Submit Appointment ─────────────────────────────────────
async function submitAppointment() {
  if (!selectedPatientId) return alert('Select a patient first!');
  const doctor_id        = document.getElementById('apptDoctor').value;
  const treatment_id     = document.getElementById('apptTreatment').value;
  const appointment_date = document.getElementById('apptDate').value;
  const status           = document.getElementById('apptStatus').value;
  const notes            = document.getElementById('apptNotes').value;
  const msgBox           = document.getElementById('apptMsg');

  if (!doctor_id || !appointment_date) return alert('Please fill Doctor and Date!');

  try {
    const res  = await clinFetch('/api/appointments/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ patient_id: selectedPatientId, doctor_id, treatment_id, appointment_date, status, notes })
    });
    const data = await res.json();
    msgBox.style.cssText = `display:block;padding:10px;border-radius:8px;font-size:13px;background:${res.ok?'#f0fdf4':'#fef2f2'};color:${res.ok?'#16a34a':'#dc2626'}`;
    msgBox.textContent = res.ok ? '✅ Appointment added! Patient can see it now.' : data.error;
    if (res.ok) {
      document.getElementById('apptDate').value = '';
      document.getElementById('apptNotes').value = '';
    }
  } catch(e) { console.error(e); }
}

// ── Submit Note ────────────────────────────────────────────
async function submitNote() {
  if (!selectedPatientRef) return alert('Select a patient first!');
  const category     = document.getElementById('noteCategory').value;
  const priority     = document.getElementById('notePriority').value;
  const comment_text = document.getElementById('noteText').value.trim();
  const msgBox       = document.getElementById('noteMsg');

  if (!comment_text) return alert('Please write a note!');

  try {
    const res  = await clinFetch('/api/notes/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ patient_ref: selectedPatientRef, category, priority, comment_text })
    });
    const data = await res.json();
    msgBox.style.cssText = `display:block;padding:10px;border-radius:8px;font-size:13px;background:${res.ok?'#f0fdf4':'#fef2f2'};color:${res.ok?'#16a34a':'#dc2626'}`;
    msgBox.textContent = res.ok ? '✅ Note added! Patient can see it now.' : data.error;
    if (res.ok) document.getElementById('noteText').value = '';
  } catch(e) { console.error(e); }
}
