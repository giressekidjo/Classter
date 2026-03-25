/**
 * storage.js – LocalStorage abstraction layer for Classter
 * Seeds data from data/db.json on first load.
 */

const DB_KEY = 'classter_db';

const Storage = {
  _data: null,

  async init() {
    const stored = localStorage.getItem(DB_KEY);
    if (stored) {
      this._data = JSON.parse(stored);
    } else {
      // Try fetching seed data from JSON file first
      try {
        const res = await fetch('data/db.json');
        if (!res.ok) throw new Error('fetch failed');
        this._data = await res.json();
        this._save();
      } catch (e) {
        // Fallback: inline seed data (works when opened as file:// in Chrome)
        this._data = Storage._getInlineSeedData();
        this._save();
      }
    }
    return this._data;
  },

  _getInlineSeedData() {
    return {
      school: { name: "École Privée Classter", address: "123 Avenue de l'Éducation, Lomé, Togo", phone: "+228 90 00 00 00", email: "contact@classter.edu", logo: "Classter" },
      classes: ["CP","CE1","CE2","CM1","CM2","6ème","5ème","4ème","3ème"],
      feeTypes: [
        { id:"ft1", name:"Frais de Scolarité", description:"Frais annuels de scolarité", icon:"bi-mortarboard" },
        { id:"ft2", name:"Transport", description:"Frais de transport scolaire", icon:"bi-bus-front" },
        { id:"ft3", name:"Cantine", description:"Frais de restauration", icon:"bi-cup-hot" },
        { id:"ft4", name:"Inscription", description:"Frais d'inscription annuels", icon:"bi-file-earmark-person" },
        { id:"ft5", name:"Matériels", description:"Fournitures et manuels scolaires", icon:"bi-book" }
      ],
      fees: [
        { id:"fee1", feeTypeId:"ft1", name:"Scolarité 2025-2026", amount:150000, period:"Annuel", appliesTo:"class", classTarget:"CM1" },
        { id:"fee2", feeTypeId:"ft1", name:"Scolarité 2025-2026", amount:150000, period:"Annuel", appliesTo:"class", classTarget:"CM2" },
        { id:"fee3", feeTypeId:"ft1", name:"Scolarité 2025-2026", amount:140000, period:"Annuel", appliesTo:"class", classTarget:"CE2" },
        { id:"fee4", feeTypeId:"ft2", name:"Transport 2025-2026", amount:60000, period:"Annuel", appliesTo:"class", classTarget:"CM1" },
        { id:"fee5", feeTypeId:"ft2", name:"Transport 2025-2026", amount:60000, period:"Annuel", appliesTo:"class", classTarget:"CM2" },
        { id:"fee6", feeTypeId:"ft3", name:"Cantine 2025-2026", amount:80000, period:"Annuel", appliesTo:"class", classTarget:"CM1" },
        { id:"fee7", feeTypeId:"ft4", name:"Inscription 2025-2026", amount:25000, period:"Annuel", appliesTo:"all", classTarget:"" },
        { id:"fee8", feeTypeId:"ft5", name:"Matériels 2025-2026", amount:20000, period:"Annuel", appliesTo:"class", classTarget:"CE2" }
      ],
      students: [
        { id:"s1", registrationNumber:"CLS-2025-001", fullName:"Kofi Mensah", gender:"Masculin", dob:"2014-03-15", class:"CM1", parentName:"Kwame Mensah", parentPhone:"+228 90 11 22 33", address:"Quartier Adidogomé, Lomé", createdAt:"2025-09-01" },
        { id:"s2", registrationNumber:"CLS-2025-002", fullName:"Ama Adjovi", gender:"Féminin", dob:"2013-07-22", class:"CM2", parentName:"Sena Adjovi", parentPhone:"+228 91 44 55 66", address:"Quartier Bè, Lomé", createdAt:"2025-09-01" },
        { id:"s3", registrationNumber:"CLS-2025-003", fullName:"Yao Koffi", gender:"Masculin", dob:"2014-11-05", class:"CM1", parentName:"Abla Koffi", parentPhone:"+228 92 77 88 99", address:"Quartier Tokoin, Lomé", createdAt:"2025-09-02" },
        { id:"s4", registrationNumber:"CLS-2025-004", fullName:"Félicité Agboli", gender:"Féminin", dob:"2015-02-18", class:"CE2", parentName:"Pascal Agboli", parentPhone:"+228 93 00 11 22", address:"Quartier Nyékonakpoè, Lomé", createdAt:"2025-09-02" },
        { id:"s5", registrationNumber:"CLS-2025-005", fullName:"Edem Dossou", gender:"Masculin", dob:"2013-09-30", class:"CM2", parentName:"Akosua Dossou", parentPhone:"+228 94 33 44 55", address:"Quartier Hédzranawoé, Lomé", createdAt:"2025-09-03" }
      ],
      payments: [
        { id:"p1", receiptNumber:"REC-2025-001", studentId:"s1", feeId:"fee1", feeTypeId:"ft1", feeName:"Scolarité 2025-2026", amountDue:150000, amountPaid:100000, paymentDate:"2025-09-05", paymentMethod:"Espèces", notes:"Paiement partiel – solde à régler en octobre", createdAt:"2025-09-05" },
        { id:"p2", receiptNumber:"REC-2025-002", studentId:"s2", feeId:"fee2", feeTypeId:"ft1", feeName:"Scolarité 2025-2026", amountDue:150000, amountPaid:150000, paymentDate:"2025-09-04", paymentMethod:"Mobile Money", notes:"", createdAt:"2025-09-04" },
        { id:"p3", receiptNumber:"REC-2025-003", studentId:"s3", feeId:"fee4", feeTypeId:"ft2", feeName:"Transport 2025-2026", amountDue:60000, amountPaid:60000, paymentDate:"2025-09-06", paymentMethod:"Virement bancaire", notes:"", createdAt:"2025-09-06" },
        { id:"p4", receiptNumber:"REC-2025-004", studentId:"s4", feeId:"fee3", feeTypeId:"ft1", feeName:"Scolarité 2025-2026", amountDue:140000, amountPaid:70000, paymentDate:"2025-09-08", paymentMethod:"Espèces", notes:"Paiement en deux fois", createdAt:"2025-09-08" },
        { id:"p5", receiptNumber:"REC-2025-005", studentId:"s5", feeId:"fee5", feeTypeId:"ft2", feeName:"Transport 2025-2026", amountDue:60000, amountPaid:60000, paymentDate:"2025-09-10", paymentMethod:"Mobile Money", notes:"", createdAt:"2025-09-10" },
        { id:"p6", receiptNumber:"REC-2025-006", studentId:"s1", feeId:"fee7", feeTypeId:"ft4", feeName:"Inscription 2025-2026", amountDue:25000, amountPaid:25000, paymentDate:"2025-09-05", paymentMethod:"Espèces", notes:"", createdAt:"2025-09-05" },
        { id:"p7", receiptNumber:"REC-2025-007", studentId:"s2", feeId:"fee7", feeTypeId:"ft4", feeName:"Inscription 2025-2026", amountDue:25000, amountPaid:25000, paymentDate:"2025-09-04", paymentMethod:"Mobile Money", notes:"", createdAt:"2025-09-04" },
        { id:"p8", receiptNumber:"REC-2025-008", studentId:"s1", feeId:"fee1", feeTypeId:"ft1", feeName:"Scolarité 2025-2026", amountDue:150000, amountPaid:50000, paymentDate:"2025-10-03", paymentMethod:"Espèces", notes:"Solde restant après premier versement", createdAt:"2025-10-03" }
      ]
    };
  },



  _save() {
    localStorage.setItem(DB_KEY, JSON.stringify(this._data));
  },

  get(entity) {
    const val = this._data[entity];
    return val !== undefined ? val : [];
  },

  getById(entity, id) {
    return (this._data[entity] || []).find(item => item.id === id) || null;
  },

  save(entity, obj) {
    if (!this._data[entity]) this._data[entity] = [];
    const idx = this._data[entity].findIndex(item => item.id === obj.id);
    if (idx >= 0) {
      this._data[entity][idx] = obj;
    } else {
      this._data[entity].push(obj);
    }
    this._save();
  },

  deleteById(entity, id) {
    if (!this._data[entity]) return;
    this._data[entity] = this._data[entity].filter(item => item.id !== id);
    this._save();
  },

  generateId(prefix = 'id') {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  },

  generateReceiptNumber() {
    const payments = this.get('payments');
    const year = new Date().getFullYear();
    const next = (payments.length + 1).toString().padStart(3, '0');
    return `REC-${year}-${next}`;
  },

  reset() {
    localStorage.removeItem(DB_KEY);
    location.reload();
  }
};
