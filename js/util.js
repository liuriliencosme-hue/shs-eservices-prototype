/* SHS eServices prototype: shared helpers.
   Classic script (no ES modules) so index.html also opens straight from file://. */
window.App = window.App || {};
(function (App) {
  'use strict';
  var u = App.u = {};

  u.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  /* ---------- dates: plain 'YYYY-MM-DD' strings, local time ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  u.pad = pad;
  u.iso = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  u.parse = function (s) { var p = String(s).slice(0, 10).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
  u.today = function () { return u.iso(new Date()); };
  u.addDays = function (s, n) { var d = u.parse(s); d.setDate(d.getDate() + n); return u.iso(d); };
  u.dateOf = function (stamp) { return u.iso(new Date(stamp)); };
  u.nowStamp = function () { return new Date().toISOString(); };
  u.stampAt = function (dateIso, h, m) { var d = u.parse(dateIso); d.setHours(h, m || 0, 0, 0); return d.toISOString(); };

  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  u.MONTH_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  u.fmtDate = function (s) { if (!s) return ''; var d = u.parse(s); return MON[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear(); };
  u.fmtDay = function (s) { if (!s) return ''; return DOW[u.parse(s).getDay()] + ', ' + u.fmtDate(s); };
  u.fmtLong = function (s) { var d = u.parse(s); return u.MONTH_FULL[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear(); };
  u.fmtStamp = function (t) {
    if (!t) return '';
    var d = new Date(t), h = d.getHours(), ap = h < 12 ? 'AM' : 'PM';
    h = h % 12 || 12;
    return MON[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear() + ' ' + h + ':' + pad(d.getMinutes()) + ' ' + ap;
  };
  u.monthLabel = function (ym) { var p = ym.split('-'); return MON[+p[1] - 1] + ' ' + p[0]; };
  u.age = function (birth, on) {
    var b = u.parse(birth), d = u.parse(on || u.today());
    var a = d.getFullYear() - b.getFullYear();
    if (d.getMonth() < b.getMonth() || (d.getMonth() === b.getMonth() && d.getDate() < b.getDate())) a--;
    return a;
  };

  /* Sample school calendar (confirm with the school): Philippine holidays + Christmas break. */
  u.HOLIDAYS = {
    '2026-06-12': 'Independence Day', '2026-08-21': 'Ninoy Aquino Day', '2026-08-31': 'National Heroes Day',
    '2026-11-01': "All Saints' Day", '2026-11-02': "All Souls' Day", '2026-11-30': 'Bonifacio Day',
    '2026-12-08': 'Feast of the Immaculate Conception', '2026-12-24': 'Christmas Eve', '2026-12-25': 'Christmas Day',
    '2026-12-30': 'Rizal Day', '2026-12-31': 'Last day of the year', '2027-01-01': "New Year's Day",
    '2027-02-25': 'EDSA Revolution Anniversary', '2027-03-25': 'Maundy Thursday', '2027-03-26': 'Good Friday',
    '2027-04-09': 'Araw ng Kagitingan'
  };
  u.BREAK = ['2026-12-19', '2027-01-03']; // sample Christmas break (no classes)
  u.isWeekend = function (s) { var g = u.parse(s).getDay(); return g === 0 || g === 6; };
  u.isWorkingDay = function (s) { return !u.isWeekend(s) && !u.HOLIDAYS[s]; };
  u.isSchoolDay = function (s) { return u.isWorkingDay(s) && !(s >= u.BREAK[0] && s <= u.BREAK[1]); };
  /* The date on which n working days after `s` have passed (RA 11032 counts working days). */
  u.addWorkingDays = function (s, n) {
    var d = s, c = 0;
    while (c < n) { d = u.addDays(d, 1); if (u.isWorkingDay(d)) c++; }
    return d;
  };
  /* Working days in (a, b]; negative when b is before a. */
  u.workingDaysBetween = function (a, b) {
    if (a === b) return 0;
    var sign = 1;
    if (b < a) { var t = a; a = b; b = t; sign = -1; }
    var c = 0, d = a;
    while (d < b) { d = u.addDays(d, 1); if (u.isWorkingDay(d)) c++; }
    return c * sign;
  };
  u.workingDaysBack = function (s, n) {
    var d = s;
    while (n > 0) { d = u.addDays(d, -1); if (u.isWorkingDay(d)) n--; }
    return d;
  };

  /* Seeded random numbers, so "Reset sample data" always gives the same people. */
  u.rng = function (seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  };

  /* Tracking codes: no 0/O/1/I so they can be read aloud at the window. */
  var ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  u.randomCode = function (prefix, rand) {
    var s = '';
    for (var i = 0; i < 6; i++) {
      var x;
      if (rand) x = Math.floor(rand() * ALPHA.length);
      else if (window.crypto && window.crypto.getRandomValues) {
        var a = new Uint32Array(1); window.crypto.getRandomValues(a); x = a[0] % ALPHA.length;
      } else x = Math.floor(Math.random() * ALPHA.length);
      s += ALPHA.charAt(x);
    }
    return prefix + '-' + s;
  };

  /* ---------- people ---------- */
  u.fullName = function (p) { // DELA CRUZ, Juan Miguel S.
    if (!p) return '';
    return String(p.last || '').toUpperCase() + ', ' + p.first + (p.ext ? ' ' + p.ext : '') +
      (p.middle ? ' ' + p.middle.charAt(0) + '.' : '');
  };
  u.plainName = function (p) { // Juan Miguel S. Dela Cruz
    if (!p) return '';
    return p.first + ' ' + (p.middle ? p.middle.charAt(0) + '. ' : '') + p.last + (p.ext ? ' ' + p.ext : '');
  };
  u.upperName = function (p) { return u.plainName(p).toUpperCase(); };

  /* ---------- DOM ---------- */
  u.$ = function (sel, root) { return (root || document).querySelector(sel); };
  u.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  u.go = function (path) { if (location.hash === '#' + path) App.render(); else location.hash = '#' + path; };

  u.toast = function (msg, kind) {
    var host = document.getElementById('toast');
    var el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.setAttribute('role', 'status');
    el.textContent = msg;
    host.appendChild(el);
    while (host.children.length > 3) host.removeChild(host.firstChild); // never a stack of old messages
    setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.remove(); }, 300); }, 3600);
  };

  /* modal(title, bodyHtml, buttons): buttons = [{label, kind, onClick(root) -> false keeps it open}] */
  u.modal = function (title, body, buttons) {
    var host = document.getElementById('modal');
    host.innerHTML = '<div class="modal-back"></div><div class="modal-card" role="dialog" aria-modal="true" aria-label="' + u.esc(title) + '">' +
      '<h2>' + u.esc(title) + '</h2><div class="modal-body">' + body + '</div><div class="modal-actions"></div></div>';
    host.classList.add('open');
    var acts = u.$('.modal-actions', host);
    function close() { host.classList.remove('open'); host.innerHTML = ''; }
    (buttons || [{ label: 'Close' }]).forEach(function (b) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn ' + (b.kind || '');
      btn.textContent = b.label;
      btn.onclick = function () {
        var keep = b.onClick ? b.onClick(u.$('.modal-card', host)) === false : false;
        if (!keep) close();
      };
      acts.appendChild(btn);
    });
    u.$('.modal-back', host).onclick = close;
    var first = u.$('input, select, textarea', u.$('.modal-body', host));
    if (first) first.focus();
    return { close: close, root: u.$('.modal-card', host) };
  };
  u.confirm = function (title, text, okLabel, onOk, danger) {
    return u.modal(title, '<p>' + text + '</p>', [
      { label: 'Cancel' },
      { label: okLabel || 'OK', kind: danger ? 'danger' : 'primary', onClick: onOk }
    ]);
  };

  u.download = function (name, text, mime) {
    var blob = new Blob(['﻿' + text], { type: mime || 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  };
  u.csv = function (rows) {
    return rows.map(function (r) {
      return r.map(function (v) {
        v = String(v == null ? '' : v);
        return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
      }).join(',');
    }).join('\r\n');
  };

  /* Status stamps: the colour says what kind of state it is. */
  var STAMP = {
    'Submitted': 'wait', 'For verification': 'work', 'Verified': 'ready', 'Enrolled': 'done', 'Pre-registered': 'done', 'Returned': 'bad',
    'Received': 'wait', 'Processing': 'work', 'Ready for release': 'ready', 'Released': 'done', 'Denied': 'bad',
    'New': 'bad', 'Intake': 'wait', 'Assessment': 'work', 'Intervention': 'work', 'Referred': 'ready', 'Closed': 'closed',
    'Overdue': 'bad', 'via eServices': 'eserv', 'Graduated': 'closed', 'Anonymous': 'closed'
  };
  u.stamp = function (status, text) {
    return '<span class="stamp s-' + (STAMP[status] || 'closed') + '">' + u.esc(text || status) + '</span>';
  };
  u.head = function (title, subHtml, actionsHtml) {
    return '<div class="page-head"><div><h1>' + u.esc(title) + '</h1>' + (subHtml ? '<p class="sub">' + subHtml + '</p>' : '') + '</div>' +
      (actionsHtml ? '<div class="actions">' + actionsHtml + '</div>' : '') + '</div>';
  };
  u.formData = function (form) {
    var o = {};
    u.$$('input, select, textarea', form).forEach(function (f) {
      if (!f.name) return;
      if (f.type === 'checkbox') o[f.name] = f.checked;
      else if (f.type === 'radio') { if (f.checked) o[f.name] = f.value; }
      else if (f.type === 'file') o[f.name] = f.files && f.files[0] ? f.files[0].name : '';
      else o[f.name] = f.value.trim();
    });
    return o;
  };
  u.options = function (list, selected) {
    return list.map(function (o) {
      var v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o;
      return '<option value="' + u.esc(v) + '"' + (String(v) === String(selected) ? ' selected' : '') + '>' + u.esc(l) + '</option>';
    }).join('');
  };
  u.plural = function (n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); };
})(window.App);
