/**
 * ui.js – Shared UI helpers for Classter
 */

const UI = {
  /** Set active nav link based on current page */
  setActiveNav() {
    const page = window.location.pathname.split('/').pop() || 'dashboard.html';
    document.querySelectorAll('.sidebar-nav .nav-link').forEach(link => {
      const href = link.getAttribute('href');
      if (href && page.includes(href.replace('./', ''))) {
        link.classList.add('active');
      }
    });
  },

  /** Display logout user info */
  renderUserInfo() {
    const el = document.getElementById('adminName');
    if (el) el.textContent = 'Administrateur';
  },

  /** Bootstrap toast notification */
  toast(message, type = 'success') {
    const icons = { success: 'bi-check-circle-fill', danger: 'bi-x-circle-fill', warning: 'bi-exclamation-triangle-fill', info: 'bi-info-circle-fill' };
    const toastEl = document.getElementById('globalToast');
    if (!toastEl) return;
    toastEl.className = `toast align-items-center text-white bg-${type} border-0`;
    toastEl.querySelector('.toast-body').innerHTML = `<i class="bi ${icons[type] || ''} me-2"></i>${message}`;
    const bsToast = bootstrap.Toast.getOrCreateInstance(toastEl, { delay: 3500 });
    bsToast.show();
  },

  /** Confirm delete modal */
  confirmDelete(message, onConfirm) {
    const modal = document.getElementById('confirmModal');
    if (!modal) {
      if (confirm(message)) onConfirm();
      return;
    }
    document.getElementById('confirmModalBody').textContent = message;
    const btn = document.getElementById('confirmModalBtn');
    const newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);
    newBtn.addEventListener('click', () => {
      bootstrap.Modal.getInstance(modal).hide();
      onConfirm();
    });
    bootstrap.Modal.getOrCreateInstance(modal).show();
  },

  /** Format number as CFA */
  formatCFA(amount) {
    return Number(amount).toLocaleString('fr-FR') + ' FCFA';
  },

  /** Format date to locale */
  formatDate(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  },

  /** Sidebar toggle for mobile */
  initSidebar() {
    const toggleBtn = document.getElementById('sidebarToggle');
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    if (toggleBtn && sidebar) {
      toggleBtn.addEventListener('click', () => {
        sidebar.classList.toggle('show');
        if (overlay) overlay.classList.toggle('show');
      });
    }
    if (overlay) {
      overlay.addEventListener('click', () => {
        sidebar.classList.remove('show');
        overlay.classList.remove('show');
      });
    }
  },

  /** Populate a <select> with classes */
  populateClassSelect(selectEl, includeAll = false) {
    const classes = Storage.get('classes');
    selectEl.innerHTML = includeAll ? '<option value="">Toutes les classes</option>' : '<option value="" disabled selected>Choisir une classe</option>';
    classes.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c;
      opt.textContent = c;
      selectEl.appendChild(opt);
    });
  },

  /** Populate a <select> with students */
  populateStudentSelect(selectEl, includeBlank = true) {
    const students = Storage.get('students');
    selectEl.innerHTML = includeBlank ? '<option value="" disabled selected>Choisir un élève</option>' : '';
    students.forEach(s => {
      const opt = document.createElement('option');
      opt.value = s.id;
      opt.textContent = `${s.fullName} (${s.class}) — ${s.registrationNumber}`;
      selectEl.appendChild(opt);
    });
  },

  /** Compute badge color for payment status */
  paymentBadge(paid, due) {
    const pct = due > 0 ? (paid / due) * 100 : 0;
    if (pct >= 100) return ['bg-success', 'Payé'];
    if (pct > 0) return ['bg-warning text-dark', 'Partiel'];
    return ['bg-danger', 'Non payé'];
  },

  /** Render a skeleton placeholder row */
  skeletonRow(cols) {
    return `<tr>${Array(cols).fill('<td><div class="skeleton-box"></div></td>').join('')}</tr>`;
  }
};
