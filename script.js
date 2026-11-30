const YT_THUMB = ["https:", "", ["img", "youtube", "com"].join("."), "vi", ""].join("/");
const YT_EMBED = ["https:", "", ["www", "youtube", "com"].join("."), "embed", ""].join("/");
const YT_WATCH = ["https:", "", ["www", "youtube", "com"].join("."), "watch?v="].join("/");
const DEFAULT_IMG = ["https:", "", ["images", "unsplash", "com"].join("."), "photo-1517694712202-14dd9538aa97?w=600"].join("/");

let db, lessons = [], activeSubject = "ALL", currentLessonId = null, isEditing = false, watchFilter = "ALL";

const req = indexedDB.open("ZtudyTubeDB", 1);
req.onupgradeneeded = e => e.target.result.createObjectStore("lessons", { keyPath: "id" });
req.onsuccess = e => { db = e.target.result; loadAllLessons(); };

function loadAllLessons() {
  db.transaction("lessons", "readonly").objectStore("lessons").getAll().onsuccess = e => {
    lessons = e.target.result.sort((a, b) => b.id - a.id);
    if (lessons.length === 0) {
      const starter = [
        { id: 1, title: "01. Intro to Programming", subject: "Computer Programming 1", date: "Today", type: "youtube", thumbnail: YT_THUMB + "zOjov-2OZ0E/hqdefault.jpg", videoUrl: YT_WATCH + "zOjov-2OZ0E", notes: "Variables store data in memory.", bookmarked: false },
        { id: 2, title: "02. Binary Numbers Explained", subject: "Intro to Computing", date: "Today", type: "youtube", thumbnail: YT_THUMB + "LpuPe81bc2w/hqdefault.jpg", videoUrl: YT_WATCH + "LpuPe81bc2w", notes: "Computers use 1s and 0s.", bookmarked: true }
      ];
      starter.forEach(item => saveRecord(item));
      lessons = starter;
    }
    renderNavigation(); filterAndRender();
  };
}

function saveRecord(item) { db.transaction("lessons", "readwrite").objectStore("lessons").put(item); }
function deleteRecord(id) { db.transaction("lessons", "readwrite").objectStore("lessons").delete(id); }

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

function getBadgeLabel(l) {
  if (l.type === "file" && l.fileName) return l.fileName.split(".").pop().toUpperCase();
  if (l.type === "link") return "SLIDES / LINK";
  return "VIDEO";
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
  document.getElementById("homePage").innerHTML = filtered.map(l => {
    const b = getSubjectBadge(l.subject);
    return `<div class="card" onclick="openLesson(${l.id})"><div class="thumb-wrapper"><img src="${l.thumbnail}" onerror="this.src='${DEFAULT_IMG}'"><span class="type-badge">${getBadgeLabel(l)}</span></div><div class="card-info"><div class="avatar" style="background:${b.color}">${b.initials}</div><div class="card-text"><h3>${l.title}</h3><div class="sub-text">${l.subject}</div><div class="sub-text">${l.date}</div></div></div></div>`;
  }).join("");
}

function selectPillFilter(s) { activeSubject = s; goHome(); renderNavigation(); filterAndRender(); if (window.innerWidth <= 900) document.getElementById("sidebar").classList.add("collapsed"); }
function selectSidebarFilter(t, el) { document.querySelectorAll(".side-item").forEach(e => e.classList.remove("active")); el.classList.add("active"); selectPillFilter(t); }
function goHome() { document.getElementById("watchPage").classList.add("hidden"); document.getElementById("homeView").classList.remove("hidden"); if (window.innerWidth > 900) document.getElementById("sidebar").classList.remove("collapsed"); document.getElementById("mediaBox").innerHTML = ""; }
function toggleSidebar() { document.getElementById("sidebar").classList.toggle("collapsed"); }
function closeModal() { document.getElementById("lessonModal").classList.add("hidden"); }

function toggleSourceInputs() {
  const t = document.getElementById("formType").value;
  document.getElementById("formVideo").classList.toggle("hidden", t === "file");
  document.getElementById("filePickerWrap").classList.toggle("hidden", t !== "file");
}

function renderUpNext(cur) {
  document.getElementById("watchPills").innerHTML = `<button class="pill ${watchFilter === 'ALL' ? 'active' : ''}" onclick="setWatchFilter('ALL')">All</button><button class="pill ${watchFilter === 'SAME' ? 'active' : ''}" onclick="setWatchFilter('SAME')">From ${cur.subject}</button><button class="pill ${watchFilter === 'SAVED' ? 'active' : ''}" onclick="setWatchFilter('SAVED')">Saved</button>`;
  const list = lessons.filter(i => i.id !== cur.id && (watchFilter === "ALL" || (watchFilter === "SAME" && i.subject === cur.subject) || (watchFilter === "SAVED" && i.bookmarked)));
  document.getElementById("upNextList").innerHTML = list.map(i => `<div class="mini-card" onclick="openLesson(${i.id})"><img src="${i.thumbnail}" onerror="this.src='${DEFAULT_IMG}'"><div class="mini-info"><h4>${i.title}</h4><div class="sub-text">${i.subject}</div><div class="sub-text">${getBadgeLabel(i)}</div></div></div>`).join("") || `<div class="sub-text">No other lessons here.</div>`;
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

  const mediaBox = document.getElementById("mediaBox"), dlBtn = document.getElementById("downloadFileBtn");
  dlBtn.classList.add("hidden");

  if (l.type === "file" && l.fileBlob) {
    const blobUrl = URL.createObjectURL(l.fileBlob);
    dlBtn.href = blobUrl; dlBtn.download = l.fileName; dlBtn.classList.remove("hidden");
    if (l.fileType.startsWith("video/")) mediaBox.innerHTML = `<video src="${blobUrl}" controls></video>`;
    else if (l.fileType === "application/pdf") mediaBox.innerHTML = `<iframe src="${blobUrl}"></iframe>`;
    else mediaBox.innerHTML = `<div class="ppt-card"><h2>📊 ${l.fileName}</h2><p class="sub-text">PowerPoint / Document ready for review</p><a class="save-btn" style="text-decoration:none; display:inline-block; margin-top:10px;" href="${blobUrl}" download="${l.fileName}">Open / Download File</a></div>`;
  } else {
    const ytId = extractYouTubeId(l.videoUrl);
    const embedUrl = ytId ? YT_EMBED + ytId : (l.videoUrl || "").replace("/view", "/preview").replace("/edit", "/embed");
    mediaBox.innerHTML = embedUrl ? `<iframe src="${embedUrl}" allowfullscreen></iframe>` : `<img src="${l.thumbnail}">`;
  }
  renderUpNext(l);
}

function toggleBookmark() { const l = lessons.find(i => i.id === currentLessonId); l.bookmarked = !l.bookmarked; saveRecord(l); document.getElementById("bookmarkBtn").innerText = l.bookmarked ? "🔖 Saved" : "🔖 Save"; filterAndRender(); }
function deleteCurrentLesson() { if (!confirm("Delete this lesson?")) return; deleteRecord(currentLessonId); lessons = lessons.filter(i => i.id !== currentLessonId); renderNavigation(); filterAndRender(); goHome(); }

function openCreateModal() {
  isEditing = false; document.getElementById("modalTitle").innerText = "Add School Lesson";
  ["formTitle","formSubject","formVideo","formThumb","formNotes","formFile"].forEach(id => document.getElementById(id).value = "");
  document.getElementById("formType").value = "youtube"; document.getElementById("existingFileLabel").innerText = "";
  toggleSourceInputs(); document.getElementById("lessonModal").classList.remove("hidden");
}

function openEditModal() {
  isEditing = true; const l = lessons.find(i => i.id === currentLessonId);
  document.getElementById("modalTitle").innerText = "Edit Lesson";
document.getElementById("formTitle").value = l.title; document.getElementById("formSubject").value = l.subject;
document.getElementById("formType").value = l.type || "youtube"; document.getElementById("formVideo").value = l.videoUrl || "";
document.getElementById("formThumb").value = l.thumbnail || ""; document.getElementById("formNotes").value = l.notes || "";
document.getElementById("existingFileLabel").innerText = l.fileName ? "Current file: " + l.fileName : "";
toggleSourceInputs(); document.getElementById("lessonModal").classList.remove("hidden");
}
function saveLesson() {
const title = document.getElementById("formTitle").value.trim(), subject = document.getElementById("formSubject").value.trim();
const type = document.getElementById("formType").value, video = document.getElementById("formVideo").value.trim(), notes = document.getElementById("formNotes").value.trim();
const fileInput = document.getElementById("formFile");
let thumb = document.getElementById("formThumb").value.trim();
if (!title || !subject) return alert("Enter Title and Subject!");
const id = extractYouTubeId(video);
if (!thumb && id) thumb = YT_THUMB + id + "/hqdefault.jpg";
else if (!thumb) thumb = DEFAULT_IMG;
const existing = isEditing ? lessons.find(i => i.id === currentLessonId) : {};
const file = fileInput.files.item(0);
const record = {
id: isEditing ? currentLessonId : Date.now(),
title, subject, type, date: existing.date || new Date().toLocaleDateString(),
thumbnail: thumb, videoUrl: video, notes, bookmarked: existing.bookmarked || false,
fileBlob: file || existing.fileBlob || null,
fileName: file ? file.name : (existing.fileName || ""),
fileType: file ? file.type : (existing.fileType || "")
};
saveRecord(record);
if (isEditing) { Object.assign(existing, record); closeModal(); renderNavigation(); filterAndRender(); openLesson(currentLessonId); }
else { lessons.unshift(record); closeModal(); renderNavigation(); filterAndRender(); }
}
// EXPORT & IMPORT FOR SHARING WITH CLASSMATES / MOBILE
async function exportLessons() {
const cleanList = lessons.map(({ fileBlob, ...rest }) => rest);
const blob = new Blob([JSON.stringify(cleanList, null, 2)], { type: "application/json" });
const a = document.createElement("a");
a.href = URL.createObjectURL(blob);
a.download = "ztudytube-lessons.json";
a.click();
}
function importLessons(event) {
const file = event.target.files.item(0);
if (!file) return;
const reader = new FileReader();
reader.onload = e => {
try {
const imported = JSON.parse(e.target.result);
imported.forEach(item => {
if (!lessons.some(existing => existing.id === item.id)) {
saveRecord(item);
lessons.unshift(item);
}
});
renderNavigation(); filterAndRender();
alert("Lessons imported successfully!");
} catch { alert("Invalid backup file."); }
};
reader.readAsText(file);
}
document.getElementById("formVideo").addEventListener("input", function() { const id = extractYouTubeId(this.value.trim()); const t = document.getElementById("formThumb"); if (id && !t.value) t.value = YT_THUMB + id + "/hqdefault.jpg"; });
if (window.innerWidth <= 900) document.getElementById("sidebar").classList.add("collapsed");
