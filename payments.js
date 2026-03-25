/**
 * payments.js – Payment recording and balance management
 */

async function initPayments() {
  Auth.require();
  await Storage.init();
  UI.setActiveNav();
  UI.renderUserInfo();
  UI.initSidebar();

  const classFilter = document.getElementById('filterClass');
  UI.populateClassSelect(classFilter, true);

  renderPaymentsTable();
  bindPaymentEvents();

  document.getElementById('logoutBtn')?.addEventListener('click', (e) => {
    e.preventDefault();
    Auth.logout();
  });
}

function renderPaymentsTable(filterClass = '', search = '') {
  let payments = Storage.get('payments');
  const students = Storage.get('students');

  // Apply filters
  if (filterClass) {
    const classStudentIds = students.filter(s => s.class === filterClass).map(s => s.id);
    payments = payments.filter(p => classStudentIds.includes(p.studentId));
  }
  if (search) {
    const q = search.toLowerCase();
    payments = payments.filter(p => {
      const s = Storage.getById('students', p.studentId);
      return (s?.fullName.toLowerCase().includes(q) || p.receiptNumber.toLowerCase().includes(q) || p.feeName.toLowerCase().includes(q));
    });
  }

  // Sort by date desc
  payments = [...payments].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const tbody = document.getElementById('paymentsTableBody');
  document.getElementById('paymentCount').textContent = payments.length;

  // Stats row
  const totalPaid = payments.reduce((s, p) => s + Number(p.amountPaid), 0);
  const totalDue = payments.reduce((s, p) => s + Number(p.amountDue), 0);
  document.getElementById('totalPaidStat').textContent = UI.formatCFA(totalPaid);
  document.getElementById('totalDueStat').textContent = UI.formatCFA(totalDue);

  if (payments.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted py-4"><i class="bi bi-inbox me-2"></i>Aucun paiement trouvé</td></tr>`;
    return;
  }

  tbody.innerHTML = payments.map(p => {
    const student = Storage.getById('students', p.studentId);
    const remaining = Math.max(0, Number(p.amountDue) - Number(p.amountPaid));
    const [badgeClass, badgeLabel] = UI.paymentBadge(p.amountPaid, p.amountDue);
    return `
      <tr>
        <td><span class="fw-semibold text-primary">${p.receiptNumber}</span></td>
        <td>
          <div class="fw-semibold">${student?.fullName || '—'}</div>
          <small class="text-muted">${student?.class || ''}</small>
        </td>
        <td>${p.feeName}</td>
        <td>${UI.formatCFA(p.amountPaid)}</td>
        <td>${remaining > 0 ? `<span class="text-danger fw-semibold">${UI.formatCFA(remaining)}</span>` : '<span class="text-success">—</span>'}</td>
        <td><span class="badge ${badgeClass}">${badgeLabel}</span></td>
        <td>${UI.formatDate(p.paymentDate)}</td>
        <td>
          <a href="receipt.html?id=${p.id}" class="btn btn-sm btn-outline-primary me-1" title="Voir le reçu">
            <i class="bi bi-receipt"></i>
          </a>
          <button class="btn btn-sm btn-outline-danger" onclick="deletePayment('${p.id}')" title="Supprimer">
            <i class="bi bi-trash"></i>
          </button>
        </td>
      </tr>`;
  }).join('');
}

function bindPaymentEvents() {
  document.getElementById('searchPayment').addEventListener('input', applyFilters);
  document.getElementById('filterClass').addEventListener('change', applyFilters);
  document.getElementById('clearFilters').addEventListener('click', () => {
    document.getElementById('searchPayment').value = '';
    document.getElementById('filterClass').value = '';
    renderPaymentsTable();
  });

  document.getElementById('addPaymentBtn').addEventListener('click', openAddPayment);
  document.getElementById('savePaymentBtn').addEventListener('click', savePayment);

  // Student selection → auto-load fees
  document.getElementById('payStudentId').addEventListener('change', loadStudentFees);
  // Fee selection → auto-fill amount due
  document.getElementById('payFeeId').addEventListener('change', fillAmountDue);
  // Amount paid → compute balance
  document.getElementById('payAmountPaid').addEventListener('input', computeBalance);
}

function applyFilters() {
  const search = document.getElementById('searchPayment').value.trim();
  const cls = document.getElementById('filterClass').value;
  renderPaymentsTable(cls, search);
}

function openAddPayment(preloadStudentId = null) {
  document.getElementById('paymentForm').reset();
  document.getElementById('computedBalance').textContent = '—';
  document.getElementById('payDate').value = new Date().toISOString().split('T')[0];

  UI.populateStudentSelect(document.getElementById('payStudentId'));
  document.getElementById('payFeeId').innerHTML = '<option value="" disabled selected>D\'abord choisir un élève</option>';

  if (preloadStudentId) {
    document.getElementById('payStudentId').value = preloadStudentId;
    loadStudentFees();
  }

  bootstrap.Modal.getOrCreateInstance(document.getElementById('paymentModal')).show();
}

function loadStudentFees() {
  const studentId = document.getElementById('payStudentId').value;
  if (!studentId) return;

  const student = Storage.getById('students', studentId);
  const fees = Storage.get('fees');

  const studentFees = fees.filter(f => f.appliesTo === 'all' || (f.appliesTo === 'class' && f.classTarget === student?.class));
  const sel = document.getElementById('payFeeId');
  sel.innerHTML = '<option value="" disabled selected>Choisir un frais</option>';
  studentFees.forEach(f => {
    const opt = document.createElement('option');
    opt.value = f.id;
    opt.dataset.amount = f.amount;
    opt.textContent = `${f.name} — ${UI.formatCFA(f.amount)}`;
    sel.appendChild(opt);
  });
  document.getElementById('payAmountDue').value = '';
  document.getElementById('payAmountPaid').value = '';
  document.getElementById('computedBalance').textContent = '—';
}

function fillAmountDue() {
  const sel = document.getElementById('payFeeId');
  const opt = sel.options[sel.selectedIndex];
  const amount = opt?.dataset?.amount || '';
  document.getElementById('payAmountDue').value = amount;
  computeBalance();
}

function computeBalance() {
  const due = parseFloat(document.getElementById('payAmountDue').value) || 0;
  const paid = parseFloat(document.getElementById('payAmountPaid').value) || 0;
  const balance = Math.max(0, due - paid);
  const el = document.getElementById('computedBalance');
  el.textContent = UI.formatCFA(balance);
  el.className = balance > 0 ? 'fw-bold text-danger' : 'fw-bold text-success';
}

function savePayment() {
  const form = document.getElementById('paymentForm');
  if (!form.checkValidity()) { form.reportValidity(); return; }

  const studentId = document.getElementById('payStudentId').value;
  const feeId = document.getElementById('payFeeId').value;
  const fee = Storage.getById('fees', feeId);
  const feeTypes = Storage.get('feeTypes');
  const ft = feeTypes.find(t => t.id === fee?.feeTypeId);

  const payment = {
    id: Storage.generateId('p'),
    receiptNumber: Storage.generateReceiptNumber(),
    studentId,
    feeId,
    feeTypeId: fee?.feeTypeId || '',
    feeName: fee?.name || '',
    amountDue: parseFloat(document.getElementById('payAmountDue').value),
    amountPaid: parseFloat(document.getElementById('payAmountPaid').value),
    paymentDate: document.getElementById('payDate').value,
    paymentMethod: document.getElementById('payMethod').value,
    notes: document.getElementById('payNotes').value.trim(),
    createdAt: new Date().toISOString().split('T')[0]
  };

  Storage.save('payments', payment);
  bootstrap.Modal.getInstance(document.getElementById('paymentModal')).hide();
  UI.toast(`Paiement enregistré — ${payment.receiptNumber}`);
  renderPaymentsTable();
}

function deletePayment(id) {
  UI.confirmDelete('Supprimer ce paiement ? Cette action est irréversible.', () => {
    Storage.deleteById('payments', id);
    UI.toast('Paiement supprimé.', 'danger');
    renderPaymentsTable();
  });
}

document.addEventListener('DOMContentLoaded', initPayments);
