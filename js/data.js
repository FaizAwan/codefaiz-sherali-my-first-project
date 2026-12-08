/*
 * CodeFaiz school data layer (browser-only demo).
 * Mirrors the Django models in plain words so the calculation rules can be tested.
 * Everything is kept in localStorage under the key "sms_db".
 */
(function (global) {
  "use strict";

  var STORAGE_KEY = "sms_db";
  var PLAN_PRICE_PKR = 6000;
  var TRIAL_DAYS = 30;

  function emptyDb() {
    return {
      plans: [{ id: 1, name: "Standard", price_pkr: PLAN_PRICE_PKR, period_days: 30 }],
      tenants: [],
      users: [],
      subscriptions: [],
      payments: [],
      contacts: [],
      sessionUserId: null,
      gradeScale: [
        { min: 90, grade: "A+" }, { min: 80, grade: "A" }, { min: 70, grade: "B" },
        { min: 60, grade: "C" }, { min: 50, grade: "D" }, { min: 0, grade: "F" }
      ],
      attendanceCountsLate: true
    };
  }

  function load() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : emptyDb();
    } catch (e) {
      return emptyDb();
    }
  }

  function save(db) {
    global.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  }

  function nextId(list) {
    return list.reduce(function (max, item) { return Math.max(max, item.id); }, 0) + 1;
  }

  /* ---------- Calculation rules (as specified in the brief) ---------- */

  /** Challan total = sum of fee items - discounts + fines. Balance = total - paid. */
  function challanTotals(items, discounts, fines, paid) {
    var sum = items.reduce(function (s, i) { return s + Number(i.amount || 0); }, 0);
    var total = sum - Number(discounts || 0) + Number(fines || 0);
    var balance = total - Number(paid || 0);
    return { total: total, balance: balance };
  }

  /** Status derived from balance and due date. */
  function challanStatus(balance, paid, dueDate, today) {
    if (balance <= 0) return "paid";
    var due = new Date(dueDate);
    var now = today || new Date();
    if (now > due) return "overdue";
    if (Number(paid) > 0) return "partly paid";
    return "unpaid";
  }

  /** Attendance % = (present + late if counted) / marked days * 100, 1 decimal. */
  function attendancePercent(records, countsLate) {
    var marked = 0;
    var attended = 0;
    records.forEach(function (r) {
      if (!r.status) return;
      marked += 1;
      if (r.status === "present" || (countsLate && r.status === "late")) attended += 1;
    });
    if (marked === 0) return 0;
    return Math.round((attended / marked) * 1000) / 10;
  }

  /** Subject percentage = obtained / total * 100. */
  function subjectPercent(obtained, total) {
    if (!total) return 0;
    return Math.round((obtained / total) * 1000) / 10;
  }

  /** Overall % = total obtained / total maximum * 100. Fails if any subject fails. */
  function resultSummary(subjects, gradeScale) {
    var obtained = 0;
    var maximum = 0;
    var anyFail = false;
    var rows = subjects.map(function (s) {
      obtained += Number(s.obtained);
      maximum += Number(s.total);
      var pass = Number(s.obtained) >= Number(s.passMarks);
      if (!pass) anyFail = true;
      return { name: s.name, obtained: s.obtained, total: s.total, percent: subjectPercent(s.obtained, s.total), pass: pass };
    });
    var overall = subjectPercent(obtained, maximum);
    var grade = "F";
    for (var i = 0; i < gradeScale.length; i++) {
      if (overall >= gradeScale[i].min) { grade = gradeScale[i].grade; break; }
    }
    return { rows: rows, obtained: obtained, maximum: maximum, percent: overall, grade: grade, result: anyFail ? "Fail" : "Pass" };
  }

  /* ---------- Tenant and auth helpers ---------- */

  function findUserByEmail(db, email) {
    var e = String(email || "").trim().toLowerCase();
    return db.users.find(function (u) { return u.email === e; }) || null;
  }

  function currentUser(db) {
    return db.users.find(function (u) { return u.id === db.sessionUserId; }) || null;
  }

  /** A tenant can use school screens only if its latest subscription is active. */
  function tenantAccess(db, tenantId) {
    var subs = db.subscriptions.filter(function (s) { return s.tenantId === tenantId; });
    if (!subs.length) return { ok: false, state: "unpaid" };
    var latest = subs[subs.length - 1];
    var now = new Date();
    if (latest.state === "active" && new Date(latest.endsAt) >= now) {
      var daysLeft = Math.ceil((new Date(latest.endsAt) - now) / 86400000);
      return { ok: true, state: "active", daysLeft: daysLeft, sub: latest };
    }
    if (latest.state === "pending") return { ok: false, state: "pending", sub: latest };
    return { ok: false, state: "expired", sub: latest };
  }

  global.SchoolDB = {
    PLAN_PRICE_PKR: PLAN_PRICE_PKR,
    TRIAL_DAYS: TRIAL_DAYS,
    load: load,
    save: save,
    nextId: nextId,
    emptyDb: emptyDb,
    challanTotals: challanTotals,
    challanStatus: challanStatus,
    attendancePercent: attendancePercent,
    subjectPercent: subjectPercent,
    resultSummary: resultSummary,
    findUserByEmail: findUserByEmail,
    currentUser: currentUser,
    tenantAccess: tenantAccess
  };
})(window);