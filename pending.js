/**
 * pending.js – Pending payments list
 */

async function initPending() {
  Auth.require();
  await Storage.init();
  UI.setActiveNav();
  UI.renderUserInfo();
  UI.initSidebar();

  const classFilter = document.getElementById('filterClass');
  UI.populateClassSelect(classFilter, true);
  classFilter.addEventListener('change', () => renderPendingTable(classFilter.value));

  renderPendingTable();

  document.getElementById('logoutBtn')?.addEventListener('click', (e) => {
    e.preventDefault();
    Auth.logout();
  });
}

function renderPendingTable(filterClass = '') {
  let students = Storage.get('students');
  if (filterClass) students = students.filter(s => s.class === filterClass);

  const fees = Storage.get('fees');
  const payments = Storage.get('payments');

  // For each student, compute total due and total paid
  const rows = students.map(student => {
    const studentFees = fees.filter(f =>
      f.appliesTo === 'all' || (f.appliesTo === 'class' && f.classTarget === student.class)
    );
    const totalDue = studentFees.reduce((sum, f) => sum + Number(f.amount), 0);

    const studentPayments = payments.filter(p => p.studentId === student.id);
    const totalPaid = studentPayments.reduce((sum, p) => sum + Number(p.amountPaid), 0);
    const balance = Math.max(0, totalDue - totalPaid);

    return { student, totalDue, totalPaid, balance };
  }).filter(r => r.balance > 0);

  // Summary stats
  const totalBalance = rows.reduce((s, r) => s + r.balance, 0);
  document.getElementById('pendingCount').textContent = rows.length;
  document.getElementById('totalPendingAmount').textContent = UI.formatCFA(totalBalance);

  const tbody = document.getElementById('pendingTableBody');
  if (rows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted py-5">
      <i class="bi bi-check-circle display-4 text-success d-block mb-2"></i>
      Aucun solde impayé${filterClass ? ' pour cette classe' : ''} !
    </td></tr>`;
    return;
  }

  // Sort by balance desc
  rows.sort((a, b) => b.balance - a.balance);

  tbody.innerHTML = rows.map(r => {
    const pct = r.totalDue > 0 ? Math.round((r.totalPaid / r.totalDue) * 100) : 0;
    const progressClass = pct >= 75 ? 'bg-warning' : pct >= 50 ? 'bg-info' : 'bg-danger';
    return `
      <tr>
        <td>
          <div class="fw-semibold">${r.student.fullName}</div>
          <small class="text-muted">${r.student.registrationNumber}</small>
        </td>
        <td><span class="badge class-badge">${r.student.class}</span></td>
        <td>${UI.formatCFA(r.totalDue)}</td>
        <td class="text-success fw-semibold">${UI.formatCFA(r.totalPaid)}</td>
        <td class="text-danger fw-bold">${UI.formatCFA(r.balance)}</td>
        <td style="min-width:140px">
          <div class="d-flex align-items-center gap-2">
            <div class="progress flex-grow-1" style="height:8px">
              <div class="progress-bar ${progressClass}" style="width:${pct}%"></div>
            </div>
            <small class="text-muted">${pct}%</small>
          </div>
        </td>
        <td>
          <a href="payments.html?student=${r.student.id}" class="btn btn-sm btn-primary">
            <i class="bi bi-plus-circle me-1"></i>Payer
          </a>
        </td>
      </tr>`;
  }).join('');
}

document.addEventListener('DOMContentLoaded', initPending);
