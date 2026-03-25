/**
 * receipt.js – Receipt generation, view, and print
 */

async function initReceipt() {
  Auth.require();
  await Storage.init();
  UI.initSidebar();

  const params = new URLSearchParams(window.location.search);
  const paymentId = params.get('id');

  if (!paymentId) {
    document.getElementById('receiptContent').innerHTML = `
      <div class="text-center py-5 text-muted">
        <i class="bi bi-receipt display-1 mb-3 d-block"></i>
        <p>Aucun paiement sélectionné. <a href="payments.html">Retour aux paiements</a></p>
      </div>`;
    return;
  }

  const payment = Storage.getById('payments', paymentId);
  if (!payment) {
    document.getElementById('receiptContent').innerHTML = `<div class="alert alert-danger">Paiement introuvable.</div>`;
    return;
  }

  const student = Storage.getById('students', payment.studentId);
  const school = Storage.get('school') || {};
  const feeTypes = Storage.get('feeTypes');
  const ft = feeTypes.find(t => t.id === payment.feeTypeId);
  const remaining = Math.max(0, Number(payment.amountDue) - Number(payment.amountPaid));
  const isPaid = remaining <= 0;

  document.title = `Reçu ${payment.receiptNumber} — Classter`;

  document.getElementById('receiptContent').innerHTML = `
    <div class="receipt-wrapper" id="printable">
      <!-- Header -->
      <div class="receipt-header d-flex justify-content-between align-items-start mb-4 pb-3 border-bottom">
        <div>
          <div class="receipt-logo">${school.name || 'École Classter'}</div>
          <div class="text-muted small">${school.address || ''}</div>
          <div class="text-muted small">${school.phone || ''} &bull; ${school.email || ''}</div>
        </div>
        <div class="text-end">
          <div class="badge ${isPaid ? 'bg-success' : 'bg-warning text-dark'} fs-6 mb-1">
            ${isPaid ? 'PAYÉ' : 'PAIEMENT PARTIEL'}
          </div>
          <div class="fw-bold fs-5 text-primary">${payment.receiptNumber}</div>
          <div class="text-muted small">Émis le ${UI.formatDate(payment.createdAt)}</div>
        </div>
      </div>

      <!-- Student Info -->
      <div class="row mb-4">
        <div class="col-md-6">
          <h6 class="text-uppercase text-muted small fw-bold mb-2">Élève</h6>
          <div class="fw-semibold fs-5">${student?.fullName || '—'}</div>
          <div class="text-muted small">${student?.class || ''} &bull; Né(e) le ${UI.formatDate(student?.dob)}</div>
          <div class="text-muted small">N° Inscription : ${student?.registrationNumber || '—'}</div>
        </div>
        <div class="col-md-6">
          <h6 class="text-uppercase text-muted small fw-bold mb-2">Parent / Tuteur</h6>
          <div class="fw-semibold">${student?.parentName || '—'}</div>
          <div class="text-muted small">${student?.parentPhone || ''}</div>
          <div class="text-muted small">${student?.address || ''}</div>
        </div>
      </div>

      <!-- Payment Details -->
      <h6 class="text-uppercase text-muted small fw-bold mb-2">Détails du paiement</h6>
      <table class="table table-bordered receipt-table mb-0">
        <thead class="table-light">
          <tr>
            <th>Description</th>
            <th class="text-end">Montant dû</th>
            <th class="text-end">Montant payé</th>
            <th class="text-end">Solde restant</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <div class="fw-semibold">${payment.feeName}</div>
              <small class="text-muted">${ft?.name || ''}</small>
            </td>
            <td class="text-end">${UI.formatCFA(payment.amountDue)}</td>
            <td class="text-end fw-semibold text-success">${UI.formatCFA(payment.amountPaid)}</td>
            <td class="text-end ${remaining > 0 ? 'text-danger fw-bold' : 'text-success'}">${remaining > 0 ? UI.formatCFA(remaining) : '—'}</td>
          </tr>
        </tbody>
        <tfoot class="table-light">
          <tr>
            <td colspan="2" class="fw-bold text-end">TOTAL PAYÉ</td>
            <td colspan="2" class="fw-bold text-end text-success fs-5">${UI.formatCFA(payment.amountPaid)}</td>
          </tr>
        </tfoot>
      </table>

      <!-- Meta Info -->
      <div class="row mt-3 text-muted small">
        <div class="col">
          <i class="bi bi-calendar me-1"></i>Date : <strong>${UI.formatDate(payment.paymentDate)}</strong>
        </div>
        <div class="col">
          <i class="bi bi-credit-card me-1"></i>Mode : <strong>${payment.paymentMethod}</strong>
        </div>
      </div>
      ${payment.notes ? `<div class="mt-2 text-muted small"><i class="bi bi-chat-left-text me-1"></i>Note : ${payment.notes}</div>` : ''}

      <!-- Signatures -->
      <div class="row mt-5 pt-4 border-top">
        <div class="col text-center">
          <div class="border-top border-dark pt-2 mt-5 mx-auto" style="width:180px"></div>
          <div class="small text-muted">Cachet et signature de l'école</div>
        </div>
        <div class="col text-center">
          <div class="border-top border-dark pt-2 mt-5 mx-auto" style="width:180px"></div>
          <div class="small text-muted">Signature du parent / tuteur</div>
        </div>
      </div>

      <!-- Footer -->
      <div class="text-center mt-4 pt-3 border-top text-muted small">
        <i class="bi bi-shield-check me-1"></i>
        Ce reçu a été généré automatiquement par le système Classter. Conservez-le précieusement.
      </div>
    </div>`;

  // Print / Download
  document.getElementById('printBtn')?.addEventListener('click', () => window.print());
  document.getElementById('logoutBtn')?.addEventListener('click', (e) => {
    e.preventDefault();
    Auth.logout();
  });
}

document.addEventListener('DOMContentLoaded', initReceipt);
