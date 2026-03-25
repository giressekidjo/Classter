/**
 * students.js – Student CRUD management
 */

let editingStudentId = null;

async function initStudents() {
  Auth.require();
  await Storage.init();
  UI.setActiveNav();
  UI.renderUserInfo();
  UI.initSidebar();

  const classFilter = document.getElementById('filterClass');
  UI.populateClassSelect(classFilter, true);

  renderStudentTable();
  bindStudentEvents();

  document.getElementById('logoutBtn')?.addEventListener('click', (e) => {
    e.preventDefault();
    Auth.logout();
  });
}

function renderStudentTable(filterClass = '', search = '') {
  let students = Storage.get('students');
  if (filterClass) students = students.filter(s => s.class === filterClass);
  if (search) {
    const q = search.toLowerCase();
    students = students.filter(s =>
      s.fullName.toLowerCase().includes(q) ||
      s.registrationNumber.toLowerCase().includes(q) ||
      s.parentName.toLowerCase().includes(q)
    );
  }

  const tbody = document.getElementById('studentsTableBody');
  document.getElementById('studentCount').textContent = students.length;

  if (students.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted py-4"><i class="bi bi-inbox me-2"></i>Aucun élève trouvé</td></tr>`;
    return;
  }

  tbody.innerHTML = students.map(s => `
    <tr>
      <td><span class="badge bg-secondary-subtle text-secondary">${s.registrationNumber}</span></td>
      <td>
        <div class="fw-semibold">${s.fullName}</div>
        <small class="text-muted">${s.gender} · né(e) le ${UI.formatDate(s.dob)}</small>
      </td>
      <td><span class="badge class-badge">${s.class}</span></td>
      <td>
        <div>${s.parentName}</div>
        <small class="text-muted">${s.parentPhone}</small>
      </td>
      <td class="text-muted small">${s.address}</td>
      <td>
        <button class="btn btn-sm btn-outline-primary me-1" onclick="openEditStudent('${s.id}')" title="Modifier">
          <i class="bi bi-pencil"></i>
        </button>
        <button class="btn btn-sm btn-outline-danger" onclick="deleteStudent('${s.id}')" title="Supprimer">
          <i class="bi bi-trash"></i>
        </button>
      </td>
    </tr>
  `).join('');
}

function bindStudentEvents() {
  document.getElementById('searchStudent').addEventListener('input', applyFilters);
  document.getElementById('filterClass').addEventListener('change', applyFilters);
  document.getElementById('clearFilters').addEventListener('click', () => {
    document.getElementById('searchStudent').value = '';
    document.getElementById('filterClass').value = '';
    renderStudentTable();
  });

  document.getElementById('addStudentBtn').addEventListener('click', openAddStudent);
  document.getElementById('saveStudentBtn').addEventListener('click', saveStudent);

  // Auto-generate registration number
  document.getElementById('studentModal').addEventListener('show.bs.modal', () => {
    if (!editingStudentId) {
      const students = Storage.get('students');
      const next = (students.length + 1).toString().padStart(3, '0');
      document.getElementById('regNumber').value = `CLS-${new Date().getFullYear()}-${next}`;
    }
  });
}

function applyFilters() {
  const search = document.getElementById('searchStudent').value.trim();
  const cls = document.getElementById('filterClass').value;
  renderStudentTable(cls, search);
}

function openAddStudent() {
  editingStudentId = null;
  document.getElementById('studentModalLabel').textContent = 'Ajouter un élève';
  document.getElementById('studentForm').reset();
  UI.populateClassSelect(document.getElementById('studentClass'));
  bootstrap.Modal.getOrCreateInstance(document.getElementById('studentModal')).show();
}

function openEditStudent(id) {
  const s = Storage.getById('students', id);
  if (!s) return;
  editingStudentId = id;
  document.getElementById('studentModalLabel').textContent = 'Modifier un élève';
  UI.populateClassSelect(document.getElementById('studentClass'));

  document.getElementById('regNumber').value = s.registrationNumber;
  document.getElementById('fullName').value = s.fullName;
  document.getElementById('gender').value = s.gender;
  document.getElementById('dob').value = s.dob;
  document.getElementById('studentClass').value = s.class;
  document.getElementById('parentName').value = s.parentName;
  document.getElementById('parentPhone').value = s.parentPhone;
  document.getElementById('address').value = s.address;

  bootstrap.Modal.getOrCreateInstance(document.getElementById('studentModal')).show();
}

function saveStudent() {
  const form = document.getElementById('studentForm');
  if (!form.checkValidity()) { form.reportValidity(); return; }

  const student = {
    id: editingStudentId || Storage.generateId('s'),
    registrationNumber: document.getElementById('regNumber').value.trim(),
    fullName: document.getElementById('fullName').value.trim(),
    gender: document.getElementById('gender').value,
    dob: document.getElementById('dob').value,
    class: document.getElementById('studentClass').value,
    parentName: document.getElementById('parentName').value.trim(),
    parentPhone: document.getElementById('parentPhone').value.trim(),
    address: document.getElementById('address').value.trim(),
    createdAt: editingStudentId
      ? Storage.getById('students', editingStudentId)?.createdAt
      : new Date().toISOString().split('T')[0]
  };

  Storage.save('students', student);
  bootstrap.Modal.getInstance(document.getElementById('studentModal')).hide();
  UI.toast(editingStudentId ? 'Élève mis à jour !' : 'Élève ajouté avec succès !');
  renderStudentTable();
}

function deleteStudent(id) {
  const s = Storage.getById('students', id);
  UI.confirmDelete(`Supprimer l'élève "${s?.fullName}" ? Cette action est irréversible.`, () => {
    Storage.deleteById('students', id);
    UI.toast('Élève supprimé.', 'danger');
    renderStudentTable();
  });
}

document.addEventListener('DOMContentLoaded', initStudents);
