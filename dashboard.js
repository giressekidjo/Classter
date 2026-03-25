/**
 * dashboard.js – Dashboard stats and recent payments
 */

async function initDashboard() {
  Auth.require();
  await Storage.init();
  UI.setActiveNav();
  UI.renderUserInfo();
  UI.initSidebar();

  const students = Storage.get('students');
  const payments = Storage.get('payments');
  const fees = Storage.get('fees');

  // --- Stat Cards ---
  const totalStudents = students.length;
  const totalCollected = payments.reduce((sum, p) => sum + Number(p.amountPaid), 0);

  // Calculate total expected across all fees
  let totalExpected = 0;
  students.forEach(student => {
    fees.forEach(fee => {
      if (fee.appliesTo === 'all' || (fee.appliesTo === 'class' && fee.classTarget === student.class)) {
        totalExpected += Number(fee.amount);
      }
    });
  });
  const totalPending = Math.max(0, totalExpected - totalCollected);

  // Unique classes
  const activeClasses = [...new Set(students.map(s => s.class))].length;

  document.getElementById('statStudents').textContent = totalStudents;
  document.getElementById('statCollected').textContent = UI.formatCFA(totalCollected);
  document.getElementById('statPending').textContent = UI.formatCFA(totalPending);
  document.getElementById('statClasses').textContent = activeClasses;

  // --- Recent Payments Table ---
  const recent = [...payments].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 8);
  const tbody = document.getElementById('recentPayments');
  if (recent.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted py-4">Aucun paiement enregistré</td></tr>`;
    return;
  }
  tbody.innerHTML = recent.map(p => {
    const student = Storage.getById('students', p.studentId);
    const [badgeClass, badgeLabel] = UI.paymentBadge(p.amountPaid, p.amountDue);
    return `
      <tr>
        <td><span class="fw-semibold">${p.receiptNumber}</span></td>
        <td>${student ? student.fullName : '—'}</td>
        <td>${student ? student.class : '—'}</td>
        <td>${p.feeName}</td>
        <td>${UI.formatCFA(p.amountPaid)}</td>
        <td><span class="badge ${badgeClass}">${badgeLabel}</span></td>
        <td>${UI.formatDate(p.paymentDate)}</td>
        <td>
          <a href="receipt.html?id=${p.id}" class="btn btn-sm btn-outline-primary" title="Voir le reçu">
            <i class="bi bi-receipt"></i>
          </a>
        </td>
      </tr>`;
  }).join('');

  // --- Logout handler ---
  document.getElementById('logoutBtn')?.addEventListener('click', (e) => {
    e.preventDefault();
    Auth.logout();
  });
}

document.addEventListener('DOMContentLoaded', initDashboard);
