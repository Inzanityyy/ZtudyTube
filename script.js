const firebaseConfig = {
  apiKey: "AIzaSyA3CWrARwi14E7NKQWFAi7o2u4DKmC2sGU",
  authDomain: "ztudytube.firebaseapp.com",
  projectId: "ztudytube",
  storageBucket: "ztudytube.firebasestorage.app",
  messagingSenderId: "1041311595192",
  appId: "1:1041311595192:web:2ea61ce638c2ff8a86d24d"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

const YT_THUMB = ["https:", "", ["img", "youtube", "com"].join("."), "vi", ""].join("/");
const YT_EMBED = ["https:", "", ["www", "youtube", "com"].join("."), "embed", ""].join("/");
const DEFAULT_IMG = ["https:", "", ["images", "unsplash", "com"].join("."), "photo-1517694712202-14dd9538aa97?w=600"].join("/");

let lessons = [], activeSubject = "ALL", currentLessonId = null, isEditing = false, watchFilter = "ALL";

db.collection("lessons").orderBy("id", "desc").onSnapshot(snapshot => {
  lessons = snapshot.docs.map(doc => doc.data());
  document.getElementById("syncStatus").innerText = "🟢 Live Cloud Synced";
  renderNavigation();
  filterAndRender();
  if (currentLessonId && !document.getElementById("watchPage").classList.contains("hidden")) {
    const stillExists = lessons.find(l => l.id === currentLessonId);
    if (stillExists) openLesson(currentLessonId);
  }
}, err => {
  document.getElementById("syncStatus").innerText = "🔴 Sync Error";
  console.error(err);
});

function getSubjectBadge(sub) {
  const w = sub.trim().split(" ");
  const initials = w.length > 1 ? (w.at(0).charAt(0) + w.at(1).charAt(0)).toUpperCase() : sub.slice(0, 2).toUpperCase();
  const colors = ["#3ea6ff", "#ff6b6b", "#51cf66", "#fcc419", "#cc5de8", "#ff922b"];
  let h = 0; for (let i = 0; i < sub.length; i++) h += sub.charCodeAt(i);
  return { initials, color: colors.at(h % colors.length) };
}

function extractYouTubeId(url) {
  if (!url) return null;
  const m = url.match(/^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/);
  return (m && m.at(2) && m.at(2).length === 11) ? m.at(2) : null;
}

function renderNavigation() {
  const subs = ["ALL", ...new Set(lessons.map(l => l.subject))];
  document.getElementById("categoryPills").innerHTML = subs.map(s => `<button class="pill ${activeSubject === s ? 'active' : ''}" onclick="selectPillFilter('${s}')">${s === "ALL" ? "All" : s}</button>`).join("");
  document.getElementById("subjectList").innerHTML = subs.filter(s => s !== "ALL").map(s => {
    const b = getSubjectBadge(s);
    return `<div class="side-item ${activeSubject === s ? 'active' : ''}" onclick="selectPillFilter('${s}')"><span class="sub-dot" style="background:${b.color}">${b.initials}</span><span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${s}</span></div>`;
  }).join("");
}

function filterAndRender() {
  const q = document.getElementById("searchInput").value.toLowerCase();
  const filtered = lessons.filter(l => {
    const ok = l.title.toLowerCase().includes(q) || l.subject.toLowerCase().includes(q) || (l.notes || "").toLowerCase().includes(q);
    if (activeSubject === "ALL") return ok;
    if (activeSubject === "BOOKMARKED") return ok && l.bookmarked;
    return ok && l.subject === activeSubject;
  });
  document.getElementById("homePage").innerHTML = filtered.length ? filtered.map(l => {
    const b = getSubjectBadge(l.subject);
    return `<div class="card" onclick="openLesson('${l.id}')"><div class="thumb-wrapper"><img src="${l.thumbnail}" onerror="this.src='${DEFAULT_IMG}'"><span class="type-badge">${l.type === 'link' ? 'SLIDES / PDF' : 'VIDEO'}</span></div><div class="card-info"><div class="avatar" style="background:${b.color}">${b.initials}</div><div class="card-text"><h3>${l.title}</h3><div class="sub-text">${l.subject}</div><div class="sub-text">${l.date}</div></div></div></div>`;
  }).join("") : `<p class="sub-text">No lessons yet. Click <b>+ Create</b> to add your first cloud-synced lesson!</p>`;
}

function selectPillFilter(s) { activeSubject = s; goHome(); renderNavigation(); filterAndRender(); if (window.innerWidth <= 900) document.getElementById("sidebar").classList.add("collapsed"); }
function selectSidebarFilter(t, el) { document.querySelectorAll(".side-item").forEach(e => e.classList.remove("active")); el.classList.add("active"); selectPillFilter(t); }
function goHome() { currentLessonId = null; document.getElementById("watchPage").classList.add("hidden"); document.getElementById("homeView").classList.remove("hidden"); if (window.innerWidth > 900) document.getElementById("sidebar").classList.remove("collapsed"); document.getElementById("mediaBox").innerHTML = ""; }
function toggleSidebar() { document.getElementById("sidebar").classList.toggle("collapsed"); }
function closeModal() { document.getElementById("lessonModal").classList.add("hidden"); }

function renderUpNext(cur) {
  document.getElementById("watchPills").innerHTML = `<button class="pill ${watchFilter === 'ALL' ? 'active' : ''}" onclick="setWatchFilter('ALL')">All</button><button class="pill ${watchFilter === 'SAME' ? 'active' : ''}" onclick="setWatchFilter('SAME')">From ${cur.subject}</button><button class="pill ${watchFilter === 'SAVED' ? 'active' : ''}" onclick="setWatchFilter('SAVED')">Saved</button>`;
  const list = lessons.filter(i => i.id !== cur.id && (watchFilter === "ALL" || (watchFilter === "SAME" && i.subject === cur.subject) || (watchFilter === "SAVED" && i.bookmarked)));
  document.getElementById("upNextList").innerHTML = list.map(i => `<div class="mini-card" onclick="openLesson('${i.id}')"><img src="${i.thumbnail}" onerror="this.src='${DEFAULT_IMG}'"><div class="mini-info"><h4>${i.title}</h4><div class="sub-text">${i.subject}</div><div class="sub-text">${i.date}</div></div></div>`).join("") || `<div class="sub-text">No other lessons here.</div>`;
}

function setWatchFilter(f) { watchFilter = f; renderUpNext(lessons.find(i => i.id === currentLessonId)); }

function openLesson(id) {
  currentLessonId = id;
  const l = lessons.find(i => i.id === id), b = getSubjectBadge(l.subject);
  const count = lessons.filter(i => i.subject === l.subject).length;
  document.getElementById("homeView").classList.add("hidden");
  document.getElementById("watchPage").classList.remove("hidden");
  document.getElementById("sidebar").classList.add("collapsed");
  document.getElementById("lessonTitle").innerText = l.title;
  document.getElementById("lessonSubject").innerText = l.subject;
  document.getElementById("subjectCount").innerText = count + (count === 1 ? " lesson" : " lessons");
  document.getElementById("lessonMetaHeader").innerText = l.date + " • #" + l.subject.replace(/\s+/g, '');
  document.getElementById("lessonNotes").innerText = l.notes || "No notes added yet.";
  const av = document.getElementById("watchAvatar"); av.innerText = b.initials; av.style.background = b.color;
  document.getElementById("bookmarkBtn").innerText = l.bookmarked ? "🔖 Saved" : "🔖 Save";

  const ytId = extractYouTubeId(l.videoUrl);
  const embedUrl = ytId ? YT_EMBED + ytId : (l.videoUrl || "").replace("/view", "/preview").replace("/edit", "/embed");
  document.getElementById("mediaBox").innerHTML = embedUrl ? `<iframe src="${embedUrl}" allowfullscreen></iframe>` : `<img src="${l.thumbnail}">`;
  renderUpNext(l);
}

function toggleBookmark() { const l = lessons.find(i => i.id === currentLessonId); db.collection("lessons").doc(currentLessonId).update({ bookmarked: !l.bookmarked }); }
function deleteCurrentLesson() { if (!confirm("Delete this lesson from all devices?")) return; db.collection("lessons").doc(currentLessonId).delete(); goHome(); }
function openCreateModal() { isEditing = false; document.getElementById("modalTitle").innerText = "Add Cloud Lesson"; ["formTitle","formSubject","formVideo","formThumb","formNotes"].forEach(id => document.getElementById(id).value = ""); document.getElementById("formType").value = "youtube"; document.getElementById("lessonModal").classList.remove("hidden"); }
function openEditModal() { isEditing = true; const l = lessons.find(i => i.id === currentLessonId); document.getElementById("modalTitle").innerText = "Edit Cloud Lesson"; document.getElementById("formTitle").value = l.title; document.getElementById("formSubject").value = l.subject; document.getElementById("formType").value = l.type || "youtube"; document.getElementById("formVideo").value = l.videoUrl || ""; document.getElementById("formThumb").value = l.thumbnail || ""; document.getElementById("formNotes").value = l.notes || ""; document.getElementById("lessonModal").classList.remove("hidden"); }

function saveLesson() {
  const title = document.getElementById("formTitle").value.trim(), subject = document.getElementById("formSubject").value.trim();
  const type = document.getElementById("formType").value, video = document.getElementById("formVideo").value.trim(), notes = document.getElementById("formNotes").value.trim();
  let thumb = document.getElementById("formThumb").value.trim();
  if (!title || !subject) return alert("Enter Title and Subject!");
  const id = extractYouTubeId(video);
  if (!thumb && id) thumb = YT_THUMB + id + "/hqdefault.jpg";
  else if (!thumb) thumb = DEFAULT_IMG;
  const docId = isEditing ? currentLessonId : String(Date.now());
  const existing = isEditing ? lessons.find(i => i.id === currentLessonId) : {};
  db.collection("lessons").doc(docId).set({ id: docId, title, subject, type, date: existing.date || new Date().toLocaleDateString(), thumbnail: thumb, videoUrl: video, notes, bookmarked: existing.bookmarked || false });
  closeModal();
}

document.getElementById("formVideo").addEventListener("input", function() { const id = extractYouTubeId(this.value.trim()); const t = document.getElementById("formThumb"); if (id && !t.value) t.value = YT_THUMB + id + "/hqdefault.jpg"; });
if (window.innerWidth <= 900) document.getElementById("sidebar").classList.add("collapsed");
