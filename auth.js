/**
 * auth.js – Simulated authentication for Classter
 */

const AUTH_KEY = 'classter_authed';
const CREDENTIALS = { email: 'admin@classter.edu', password: 'admin123' };

const Auth = {
  isLoggedIn() {
    return sessionStorage.getItem(AUTH_KEY) === 'true';
  },

  login(email, password) {
    if (email === CREDENTIALS.email && password === CREDENTIALS.password) {
      sessionStorage.setItem(AUTH_KEY, 'true');
      return true;
    }
    return false;
  },

  logout() {
    sessionStorage.removeItem(AUTH_KEY);
    window.location.href = 'index.html';
  },

  /**
   * Call this at the top of every protected page.
   * If not authenticated, redirects to login.
   */
  require() {
    if (!this.isLoggedIn()) {
      window.location.href = 'index.html';
    }
  }
};
