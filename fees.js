/**
 * fees.js – Fee structure management
 */

let editingFeeId = null;

async function initFees() {
  Auth.require();
  await Storage.init();
  UI.setActiveNav();
  UI.renderUserInfo();
  UI.initSidebar();

  renderFeeTypesTable();
  renderFeesTable();
  bindFeeEvents();

  document.getElementById('logoutBtn')?.addEventListener('click', (e) => {
    e.preventDefault();
    Auth.logout();
  });
}

function renderFeeTypesTable() {
  const feeTypes = Storage.get('feeTypes');
  const tbody = document.getElementById('feeTypesBody');
  tbody.innerHTML = feeTypes.map(ft => `
    <tr>
      <td><i class="bi ${ft.icon} me-2 text-primary"></i>${ft.name}</td>
      <td class="text-muted small">${ft.description}</td>
    </tr>
  `).join('');
}

function renderFeesTable(filterClass = '') {
  let fees = Storage.get('fees');
  if (filterClass) fees = fees.filter(f => f.classTarget === filterClass || f.appliesTo === 'all');
  const feeTypes = Storage.get('feeTypes');
  const classes = Storage.get('classes');

  const tbody = document.getElementById('feesTableBody');
  document.getElementById('feeCount').textContent = fees.length;

  if (fees.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted py-4"><i class="bi bi-inbox me-2"></i>Aucun frais défini</td></tr>`;
    return;
  }

  tbody.innerHTML = fees.map(fee => {
    const ft = feeTypes.find(t => t.id === fee.feeTypeId);
    const target = fee.appliesTo === 'all' ? '<span class="badge bg-primary">Tous</span>' :
      `<span class="badge class-badge">${fee.classTarget}</span>`;
    return `
      <tr>
        <td><i class="bi ${ft?.icon || 'bi-tag'} me-2 text-primary"></i>${ft?.name || '—'}</td>
        <td>${fee.name}</td>
        <td class="fw-semibold text-success">${UI.formatCFA(fee.amount)}</td>
        <td>${fee.period}</td>
        <td>${target}</td>
        <td>
          <button class="btn btn-sm btn-outline-primary me-1" onclick="openEditFee('${fee.id}')" title="Modifier">
            <i class="bi bi-pencil"></i>
          </button>
          <button class="btn btn-sm btn-outline-danger" onclick="deleteFee('${fee.id}')" title="Supprimer">
            <i class="bi bi-trash"></i>
          </button>
        </td>
      </tr>`;
  }).join('');

  // Summary by class
  renderClassSummary();
}

function renderClassSummary() {
  const fees = Storage.get('fees');
  const classes = Storage.get('classes');
  const students = Storage.get('students');
  const container = document.getElementById('classSummary');
  if (!container) return;

  const summaryData = classes.map(cls => {
    const classStudents = students.filter(s => s.class === cls);
    if (classStudents.length === 0) return null;
    const classFees = fees.filter(f => f.appliesTo === 'class' && f.classTarget === cls);
    const allFees = fees.filter(f => f.appliesTo === 'all');
    const totalPerStudent = [...classFees, ...allFees].reduce((sum, f) => sum + Number(f.amount), 0);
    const totalExpected = totalPerStudent * classStudents.length;
    return { cls, studentCount: classStudents.length, totalPerStudent, totalExpected };
  }).filter(Boolean);

  container.innerHTML = summaryData.map(d => `
    <div class="col-md-6 col-lg-4">
      <div class="card summary-card h-100">
        <div class="card-body">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <h6 class="mb-0 fw-bold"><span class="badge class-badge me-1">${d.cls}</span></h6>
            <small class="text-muted">${d.studentCount} élève(s)</small>
          </div>
          <div class="small text-muted mb-1">Par élève : <strong class="text-dark">${UI.formatCFA(d.totalPerStudent)}</strong></div>
          <div class="small text-muted">Total classe : <strong class="text-success">${UI.formatCFA(d.totalExpected)}</strong></div>
        </div>
      </div>
    </div>
  `).join('');
}

function bindFeeEvents() {
  document.getElementById('addFeeBtn').addEventListener('click', openAddFee);
  document.getElementById('saveFeeBtn').addEventListener('click', saveFee);

  const classFilterFee = document.getElementById('filterFeeClass');
  UI.populateClassSelect(classFilterFee, true);
  classFilterFee.addEventListener('change', () => renderFeesTable(classFilterFee.value));

  // Toggle class target field
  document.getElementById('feeAppliesTo').addEventListener('change', function () {
    document.getElementById('classTargetGroup').style.display = this.value === 'class' ? '' : 'none';
  });
}

function openAddFee() {
  editingFeeId = null;
  document.getElementById('feeModalLabel').textContent = 'Ajouter un frais';
  document.getElementById('feeForm').reset();
  document.getElementById('classTargetGroup').style.display = 'none';
  populateFeeTypeSelect();
  UI.populateClassSelect(document.getElementById('feeClassTarget'));
  bootstrap.Modal.getOrCreateInstance(document.getElementById('feeModal')).show();
}

function openEditFee(id) {
  const fee = Storage.getById('fees', id);
  if (!fee) return;
  editingFeeId = id;
  document.getElementById('feeModalLabel').textContent = 'Modifier un frais';
  populateFeeTypeSelect();
  UI.populateClassSelect(document.getElementById('feeClassTarget'));

  document.getElementById('feeFeeType').value = fee.feeTypeId;
  document.getElementById('feeName').value = fee.name;
  document.getElementById('feeAmount').value = fee.amount;
  document.getElementById('feePeriod').value = fee.period;
  document.getElementById('feeAppliesTo').value = fee.appliesTo;
  document.getElementById('classTargetGroup').style.display = fee.appliesTo === 'class' ? '' : 'none';
  document.getElementById('feeClassTarget').value = fee.classTarget;

  bootstrap.Modal.getOrCreateInstance(document.getElementById('feeModal')).show();
}

function populateFeeTypeSelect() {
  const feeTypes = Storage.get('feeTypes');
  const sel = document.getElementById('feeFeeType');
  sel.innerHTML = '<option value="" disabled selected>Choisir un type</option>';
  feeTypes.forEach(ft => {
    const opt = document.createElement('option');
    opt.value = ft.id;
    opt.textContent = ft.name;
    sel.appendChild(opt);
  });
}

function saveFee() {
  const form = document.getElementById('feeForm');
  if (!form.checkValidity()) { form.reportValidity(); return; }

  const appliesTo = document.getElementById('feeAppliesTo').value;
  const fee = {
    id: editingFeeId || Storage.generateId('fee'),
    feeTypeId: document.getElementById('feeFeeType').value,
    name: document.getElementById('feeName').value.trim(),
    amount: parseFloat(document.getElementById('feeAmount').value),
    period: document.getElementById('feePeriod').value,
    appliesTo,
    classTarget: appliesTo === 'class' ? document.getElementById('feeClassTarget').value : ''
  };

  Storage.save('fees', fee);
  bootstrap.Modal.getInstance(document.getElementById('feeModal')).hide();
  UI.toast(editingFeeId ? 'Frais mis à jour !' : 'Frais ajouté !');
  renderFeesTable();
}

function deleteFee(id) {
  const fee = Storage.getById('fees', id);
  UI.confirmDelete(`Supprimer le frais "${fee?.name}" ?`, () => {
    Storage.deleteById('fees', id);
    UI.toast('Frais supprimé.', 'danger');
    renderFeesTable();
  });
}

document.addEventListener('DOMContentLoaded', initFees);
