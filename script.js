// ================= ARRAY (Store Students) =================
let students = [];
let editingId = null;
let seq = 1;
let currentPhotoData = null;

const AVATAR_COLORS = ['#1f7a4d','#0c3524','#c98d0a','#2f9e66','#8a6d00','#175c3a'];

// ================= FUNCTIONS: UTIL =================
function initials(name){
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] || '';
  const last = parts.length > 1 ? parts[parts.length-1][0] : '';
  return (first+last).toUpperCase();
}
function colorFor(name){
  let hash = 0;
  for(let i=0;i<name.length;i++){ hash = name.charCodeAt(i) + ((hash<<5)-hash); }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}
function genStudentNo(){
  const n = String(seq).padStart(5,'0');
  seq++;
  return `2026-${n}`;
}
function showToast(msg, type){
  const stack = document.getElementById('toast-stack');
  const t = document.createElement('div');
  t.className = 'toast' + (type === 'err' ? ' err' : '');
  t.textContent = msg;
  stack.appendChild(t);
  setTimeout(()=>{
    t.classList.add('fade-out');
    setTimeout(()=> t.remove(), 300);
  }, 2600);
}
function animateCount(el, to){
  const from = parseInt(el.textContent) || 0;
  if(from === to){ el.textContent = to; return; }
  const dur = 450, start = performance.now();
  function step(now){
    const p = Math.min(1, (now-start)/dur);
    el.textContent = Math.round(from + (to-from)*p);
    if(p<1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// ================= PHOTO UPLOAD (CHALLENGE ADD-ON) =================
function setPhotoPreview(dataUrl){
  const img = document.getElementById('photoPreviewImg');
  const placeholder = document.getElementById('photoPreviewPlaceholder');
  if(dataUrl){
    img.src = dataUrl;
    img.style.display = 'block';
    placeholder.style.display = 'none';
    document.getElementById('removePhotoBtn').style.display = 'inline-block';
  } else {
    img.src = '';
    img.style.display = 'none';
    placeholder.style.display = 'block';
    document.getElementById('removePhotoBtn').style.display = 'none';
  }
}
function resetPhotoPreview(){
  currentPhotoData = null;
  document.getElementById('photoInput').value = '';
  setPhotoPreview(null);
}

// ================= FORM VALIDATION =================
function clearErrors(){
  ['field-name','field-age','field-course'].forEach(id=>{
    document.getElementById(id).classList.remove('error');
  });
}
function validate(name, age, course){
  clearErrors();
  let ok = true;
  if(name === ''){ document.getElementById('field-name').classList.add('error'); ok = false; }
  if(age === '' || isNaN(age) || age < 14 || age > 60){ document.getElementById('field-age').classList.add('error'); ok = false; }
  if(course === ''){ document.getElementById('field-course').classList.add('error'); ok = false; }
  return ok;
}

// ================= FUNCTION: ADD / UPDATE =================
function addStudent(e){
  e.preventDefault();
  const name = document.getElementById('name').value.trim();
  const age = document.getElementById('age').value.trim();
  const year = document.getElementById('year').value;
  const course = document.getElementById('course').value;

  if(!validate(name, age, course)){
    showToast('Please fix the highlighted fields.', 'err');
    return;
  }

  if(editingId){
    // ================= EDIT STUDENT =================
    const s = students.find(s => s.id === editingId);
    Object.assign(s, { name, age, year, course, photo: currentPhotoData });
    showToast(`Updated record for ${name}.`);
    exitEditMode();
  } else {
    // ================= OBJECT =================
    const student = {
      id: Date.now() + Math.random(),
      studentNo: genStudentNo(),
      name, age, year, course,
      photo: currentPhotoData,
      dateAdded: Date.now()
    };
    // ================= ARRAY PUSH =================
    students.push(student);
    showToast(`${name} enrolled successfully! 🎓`);
    window._lastAddedId = student.id;
  }

  document.getElementById('studentForm').reset();
  document.getElementById('year').value = '1st Year';
  resetPhotoPreview();
  clearErrors();
  displayStudents();
}

function enterEditMode(id){
  const s = students.find(s => s.id === id);
  if(!s) return;
  editingId = id;
  document.getElementById('name').value = s.name;
  document.getElementById('age').value = s.age;
  document.getElementById('year').value = s.year;
  document.getElementById('course').value = s.course;
  currentPhotoData = s.photo || null;
  setPhotoPreview(currentPhotoData);
  document.getElementById('formTitle').innerHTML = '<span class="dot"></span>Edit Student';
  document.getElementById('formDesc').textContent = `Updating record for ${s.name}.`;
  document.getElementById('submitBtnLabel').textContent = '✓ Save Changes';
  document.getElementById('cancelEditBtn').style.display = 'block';
  document.getElementById('field-name').scrollIntoView({behavior:'smooth', block:'center'});
  displayStudents();
}
function exitEditMode(){
  editingId = null;
  document.getElementById('formTitle').innerHTML = '<span class="dot"></span>Enroll a Student';
  document.getElementById('formDesc').textContent = "Fill in the details below to add a new Lasallian to the registry.";
  document.getElementById('submitBtnLabel').textContent = '＋ Add Student';
  document.getElementById('cancelEditBtn').style.display = 'none';
  document.getElementById('studentForm').reset();
  document.getElementById('year').value = '1st Year';
  resetPhotoPreview();
  clearErrors();
}

// ================= DELETE STUDENT =================
function deleteStudent(id){
  const s = students.find(s => s.id === id);
  if(!s) return;
  if(!confirm(`Remove ${s.name} from the registry?`)) return;
  const card = document.querySelector(`[data-id="${id}"]`);
  if(card){
    card.classList.add('removing');
    setTimeout(()=>{
      students = students.filter(x => x.id !== id);
      if(editingId === id) exitEditMode();
      showToast(`${s.name} was removed.`);
      displayStudents();
    }, 320);
  } else {
    students = students.filter(x => x.id !== id);
    displayStudents();
  }
}

// ================= SEARCH & FILTER STUDENTS =================
function getFiltered(){
  const q = document.getElementById('searchInput').value.trim().toLowerCase();
  const courseFilterVal = document.getElementById('courseFilter').value;
  let list = students.filter(s =>
    s.name.toLowerCase().includes(q) &&
    (courseFilterVal === '' || s.course === courseFilterVal)
  );
  const sortBy = document.getElementById('sortSelect').value;
  if(sortBy === 'name') list = [...list].sort((a,b)=> a.name.localeCompare(b.name));
  else if(sortBy === 'age') list = [...list].sort((a,b)=> a.age - b.age);
  else if(sortBy === 'course') list = [...list].sort((a,b)=> a.course.localeCompare(b.course));
  else list = [...list].sort((a,b)=> b.dateAdded - a.dateAdded);
  return list;
}

// ================= FUNCTION TO DISPLAY DATA =================
function displayStudents(){
  const output = document.getElementById('output');
  const list = getFiltered();

  // ================= SHOW TOTAL STUDENTS =================
  animateCount(document.getElementById('statTotal'), students.length);
  const uniqueCourses = new Set(students.map(s=>s.course)).size;
  animateCount(document.getElementById('statCourses'), uniqueCourses);
  const avgAgeEl = document.getElementById('statAvgAge');
  if(students.length){
    const avg = Math.round(students.reduce((sum,s)=>sum+Number(s.age),0)/students.length);
    avgAgeEl.textContent = avg;
  } else {
    avgAgeEl.textContent = '—';
  }

  if(list.length === 0){
    output.innerHTML = students.length === 0 ? `
      <div class="empty-state">
        <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="#1f7a4d" stroke-width="1.5"><path d="M12 3 2 8l10 5 10-5-10-5Z"/><path d="M6 10v6c0 1.5 3 3 6 3s6-1.5 6-3v-6"/></svg>
        <h3>No Lasallians yet</h3>
        <p>Enroll your first student using the form on the left.</p>
      </div>` : `
      <div class="empty-state">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#c98d0a" stroke-width="1.5"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.35-4.35"/></svg>
        <h3>No matches found</h3>
        <p>Try a different search term.</p>
      </div>`;
    return;
  }

  let html = '';
  // ================= LOOP =================
  for(let i=0; i<list.length; i++){
    const s = list[i];
    const isNew = s.id === window._lastAddedId;
    const isEditing = s.id === editingId;
    html += `
      <div class="id-card ${isNew ? 'flip-in' : ''} ${isEditing ? 'editing-target' : ''}" data-id="${s.id}">
        <div class="id-head">
          <span class="id-studentno">STUDENT NO. ${s.studentNo}</span><br>
          <span class="id-course-badge">${s.course}</span>
        </div>
        <div class="id-body">
          <div class="avatar" style="background:${colorFor(s.name)}">${s.photo ? `<img src="${s.photo}" alt="${s.name}">` : initials(s.name)}</div>
          <div class="id-name-block">
            <p class="id-name">${s.name}</p>
            <p class="id-meta">${s.year}</p>
          </div>
        </div>
        <div class="id-details">
          <span>Age: <b>${s.age}</b></span>
          <span>Status: <b>Active</b></span>
        </div>
        <div class="id-barcode"></div>
        <div class="id-actions">
          <button class="icon-btn edit" onclick="enterEditMode(${JSON.stringify(s.id)})">✎ Edit</button>
          <button class="icon-btn del" onclick="deleteStudent(${JSON.stringify(s.id)})">🗑 Delete</button>
        </div>
      </div>`;
  }
  // ================= DOM OUTPUT =================
  output.innerHTML = html;
  window._lastAddedId = null;
}

// ================= EXPORT TO CSV (CHALLENGE ADD-ON) =================
function exportToCSV(){
  if(students.length === 0){
    showToast('There are no students to export yet.', 'err');
    return;
  }
  const header = ['Student No.','Name','Age','Year Level','Course'];
  const rows = students.map(s => [s.studentNo, s.name, s.age, s.year, s.course]);
  const csv = [header, ...rows]
    .map(row => row.map(cell => `"${String(cell).replace(/"/g,'""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'lasallian-student-registry.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('Roster exported as CSV.');
}

// ================= CLEAR ALL (CHALLENGE ADD-ON) =================
function clearAllStudents(){
  if(students.length === 0){
    showToast('The registry is already empty.', 'err');
    return;
  }
  if(!confirm('Remove ALL students from the registry? This cannot be undone.')) return;
  students = [];
  exitEditMode();
  showToast('Registry cleared.');
  displayStudents();
}

// ================= RIPPLE EFFECT =================
document.getElementById('submitBtn').addEventListener('click', function(e){
  const rect = this.getBoundingClientRect();
  const ripple = document.createElement('span');
  ripple.className = 'ripple';
  ripple.style.left = (e.clientX - rect.left) + 'px';
  ripple.style.top = (e.clientY - rect.top) + 'px';
  this.appendChild(ripple);
  setTimeout(()=> ripple.remove(), 600);
});

// ================= EVENT LISTENERS =================
document.getElementById('studentForm').addEventListener('submit', addStudent);
document.getElementById('cancelEditBtn').addEventListener('click', exitEditMode);
document.getElementById('searchInput').addEventListener('input', displayStudents);
document.getElementById('sortSelect').addEventListener('change', displayStudents);
document.getElementById('courseFilter').addEventListener('change', displayStudents);
document.getElementById('printBtn').addEventListener('click', ()=> window.print());
document.getElementById('exportBtn').addEventListener('click', exportToCSV);
document.getElementById('clearAllBtn').addEventListener('click', clearAllStudents);
document.getElementById('year').value = '1st Year';

// ================= PHOTO UPLOAD EVENTS =================
document.getElementById('photoInput').addEventListener('change', function(e){
  const file = e.target.files[0];
  if(!file) return;
  if(!file.type.startsWith('image/')){
    showToast('Please choose an image file.', 'err');
    return;
  }
  const reader = new FileReader();
  reader.onload = function(ev){
    currentPhotoData = ev.target.result;
    setPhotoPreview(currentPhotoData);
  };
  reader.readAsDataURL(file);
});
document.getElementById('removePhotoBtn').addEventListener('click', resetPhotoPreview);

// ================= SEED DATA (demo) =================
['Andrea Villanueva|20|3rd Year|BS Information Technology','Marcus Reyes|19|2nd Year|BS Computer Science','Kyla Fernandez|21|4th Year|BS Business Administration'].forEach(row=>{
  const [name, age, year, course] = row.split('|');
  students.push({ id: Date.now()+Math.random(), studentNo: genStudentNo(), name, age, year, course, dateAdded: Date.now() - Math.random()*100000 });
});

displayStudents();