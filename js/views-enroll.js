/* eServices 1: online enrollment (pre-registration) and the registrar's verification queue. */
(function (App) {
  'use strict';
  var u = App.u, C = App.config, S = App.store, Cur = App.curriculum, esc = u.esc;
  var V = App.views = App.views || {};

  var TYPES = {
    incoming: 'Incoming Grade 11 (' + C.syLabel(C.nextSy) + ')',
    transferee: 'Transferee (' + C.syLabel(C.sy) + ')',
    returning: 'Returning learner / Balik-Aral (' + C.syLabel(C.sy) + ')'
  };
  V.ENR_TYPES = TYPES;

  /* ---------- public form ---------- */
  V.enrollForm = function (el) {
    el.innerHTML = u.head('Enroll online', 'Pre-register here. The registrar checks your requirements, then confirms your enrollment. Fields marked * are required.') +
      '<form class="card form" id="ef" novalidate>' +
      '<fieldset><legend>1 · Type of enrollment</legend><div class="choices">' +
      Object.keys(TYPES).map(function (k, i) { return '<label class="choice"><input type="radio" name="type" value="' + k + '"' + (i === 0 ? ' checked' : '') + '> ' + esc(TYPES[k]) + '</label>'; }).join('') +
      '</div></fieldset>' +
      '<fieldset><legend>2 · Grade level and program</legend><div class="grid2">' +
      '<div class="field"><label for="f-grade">Grade level *</label><select id="f-grade" name="grade"></select></div>' +
      '<div class="field"><label for="f-prog" id="l-prog">Track *</label><select id="f-prog" name="program"></select></div></div>' +
      '<p class="hint" id="progHint"></p></fieldset>' +
      '<fieldset><legend>3 · Learner</legend><div class="grid4">' +
      '<div class="field span2"><label for="f-lrn">LRN (12 digits)</label><input id="f-lrn" name="lrn" class="mono" inputmode="numeric" maxlength="12" placeholder="It is on the report card"></div>' +
      '<div class="field span2"><label for="f-sex">Sex *</label><select id="f-sex" name="sex" required><option value="">Choose…</option><option value="F">Female</option><option value="M">Male</option></select></div>' +
      '<div class="field"><label for="f-last">Last name *</label><input id="f-last" name="last" required></div>' +
      '<div class="field"><label for="f-first">First name *</label><input id="f-first" name="first" required></div>' +
      '<div class="field"><label for="f-mid">Middle name</label><input id="f-mid" name="middle"></div>' +
      '<div class="field"><label for="f-ext">Extension</label><input id="f-ext" name="ext" placeholder="Jr., III"></div>' +
      '<div class="field span2"><label for="f-birth">Birthdate *</label><input id="f-birth" name="birth" type="date" required max="' + u.today() + '"></div>' +
      '<div class="field span2"><label for="f-brgy">Barangay (' + esc(C.town) + ') *</label><select id="f-brgy" name="brgy" required><option value="">Choose…</option>' + u.options(C.brgys) + '<option>Outside ' + esc(C.town) + '</option></select></div>' +
      '<div class="field span4"><label for="f-street">House no. / street / purok *</label><input id="f-street" name="street" required></div>' +
      '</div></fieldset>' +
      '<fieldset><legend>4 · Parent or guardian</legend><div class="grid3">' +
      '<div class="field"><label for="f-gname">Full name *</label><input id="f-gname" name="gName" required></div>' +
      '<div class="field"><label for="f-grel">Relationship *</label><select id="f-grel" name="gRel" required><option value="">Choose…</option>' + u.options(['Mother', 'Father', 'Grandmother', 'Grandfather', 'Aunt', 'Uncle', 'Sibling', 'Legal guardian']) + '</select></div>' +
      '<div class="field"><label for="f-gphone">Mobile number *</label><input id="f-gphone" name="gPhone" class="mono" inputmode="tel" placeholder="09XX-XXX-XXXX" required></div>' +
      '</div></fieldset>' +
      '<fieldset><legend>5 · Last school attended</legend><div class="grid3">' +
      '<div class="field span2"><label for="f-ls">School name *</label><input id="f-ls" name="lastSchool" required></div>' +
      '<div class="field"><label for="f-lsy">School year</label><input id="f-lsy" name="lastSchoolSy" placeholder="2025-2026"></div></div></fieldset>' +
      '<fieldset><legend>6 · Requirements <span class="muted">(sample list: confirm with the registrar)</span></legend><div class="grid2">' +
      '<div class="field"><label for="f-psa">PSA birth certificate</label><input id="f-psa" type="file" name="file_psa" accept="image/*,.pdf"><p class="hint">Only needed once for all of K to 12.</p></div>' +
      '<div class="field"><label for="f-sf9" id="l-sf9">Report card (SF9)</label><input id="f-sf9" type="file" name="file_sf9" accept="image/*,.pdf"><p class="hint">A clear phone photo is fine.</p></div>' +
      '</div><p class="hint">This prototype keeps only the file name, never the file itself.</p></fieldset>' +
      '<label class="consent"><input type="checkbox" name="consent" required> I agree that ' + esc(C.school) + ' may use this information for enrollment, as allowed by the Data Privacy Act of 2012. *</label>' +
      '<div class="form-error" id="ferr" role="alert"></div>' +
      '<div class="btn-row"><button class="btn primary big">Send pre-registration</button></div></form>';

    var form = u.$('#ef', el), gradeSel = u.$('#f-grade', el), progSel = u.$('#f-prog', el);
    function sync() {
      var type = u.formData(form).type;
      var grades = type === 'incoming' ? [11] : [11, 12], g = +gradeSel.value || 11;
      if (grades.indexOf(g) < 0) g = 11;
      gradeSel.innerHTML = u.options(grades.map(function (x) { return [x, 'Grade ' + x]; }), g);
      var prog = progSel.value;
      progSel.innerHTML = u.options(C.programs[g], prog);
      u.$('#l-prog', el).textContent = g === 11 ? 'Track *' : 'Strand *';
      u.$('#progHint', el).textContent = g === 11 ? 'Grade 11 follows the Strengthened SHS Curriculum: choose a track (Academic or TechPro). Programs offered are a sample.' :
        'Grade 12 continues the strand started in Grade 11. Strands offered are a sample.';
      u.$('#l-sf9', el).textContent = type === 'incoming' ? 'Grade 10 report card (SF9)' : 'Latest report card (SF9)';
    }
    form.addEventListener('change', function (e) { if (e.target.name === 'type' || e.target.name === 'grade') sync(); });
    sync();

    form.onsubmit = function (e) {
      e.preventDefault();
      var d = u.formData(form), err = [];
      ['last', 'first', 'sex', 'birth', 'brgy', 'street', 'gName', 'gRel', 'gPhone', 'lastSchool'].forEach(function (k) { if (!d[k]) err.push(k); });
      u.$$('.invalid', form).forEach(function (f) { f.classList.remove('invalid'); });
      err.forEach(function (k) { var f = form.elements[k]; if (f) f.classList.add('invalid'); });
      var msg = [];
      if (err.length) msg.push('Please fill in the required fields marked in red.');
      if (d.lrn && !/^\d{12}$/.test(d.lrn)) { msg.push('The LRN must be exactly 12 digits.'); form.elements.lrn.classList.add('invalid'); }
      if (d.gPhone && !/^09\d{2}-?\d{3}-?\d{4}$/.test(d.gPhone)) { msg.push('Mobile number should look like 0917-123-4567.'); form.elements.gPhone.classList.add('invalid'); }
      if (!d.consent) msg.push('Please tick the consent box.');
      if (d.lrn && S.db.enrollments.some(function (x) { return x.lrn === d.lrn && x.status !== 'Returned'; })) msg.push('A pre-registration with this LRN was already sent. Track it with your code instead.');
      if (msg.length) { u.$('#ferr', el).innerHTML = msg.map(esc).join('<br>'); var first = u.$('.invalid', form); if (first) first.focus(); return; }
      var x = {
        id: S.newId('E'), code: S.newCode('ENR'), type: d.type, sy: d.type === 'incoming' ? C.nextSy : C.sy, grade: +d.grade, program: d.program,
        lrn: d.lrn, last: d.last, first: d.first, middle: d.middle, ext: d.ext, sex: d.sex, birth: d.birth, street: d.street, brgy: d.brgy,
        guardian: { name: d.gName, rel: d.gRel, phone: d.gPhone }, lastSchool: d.lastSchool, lastSchoolSy: d.lastSchoolSy,
        reqs: [{ key: 'psa', name: 'PSA birth certificate', file: d.file_psa, ok: false },
          { key: 'sf9', name: d.type === 'incoming' ? 'Grade 10 report card (SF9)' : 'Latest report card (SF9)', file: d.file_sf9, ok: false }],
        consent: true, status: 'Submitted', note: '', submittedAt: u.nowStamp(), history: []
      };
      x.history.push({ at: x.submittedAt, by: 'Parent/guardian (online)', action: 'Submitted pre-registration' });
      S.db.enrollments.unshift(x);
      S.audit('Enrollment', 'Submitted pre-registration', x.code);
      S.save();
      V.sentSlip(el, x.code, 'Pre-registration sent', 'The registrar will check your requirements. Track your status with this code. If something is missing, the status page tells you what to fix.');
    };
  };

  /* Confirmation shown after any public form */
  V.sentSlip = function (el, code, title, text) {
    el.innerHTML = '<div class="sent"><div class="slip"><p class="slip-label">' + esc(title) + '</p><p class="slip-code" id="sentCode">' + esc(code) + '</p>' +
      '<p>' + esc(text) + '</p><p class="hint">Write the code down or print the slip. You need it to check the status.</p>' +
      '<div class="btn-row"><a class="btn primary" href="#/track/' + esc(code) + '">Check status</a><a class="btn" href="#/print/slip/' + esc(code) + '">Print slip</a><a class="btn ghost" href="#/">Back to eServices</a></div></div></div>';
    App.refreshNav();
  };

  /* ---------- registrar: queue ---------- */
  var FILTERS = [['open', 'Needs action'], ['Submitted', 'Submitted'], ['For verification', 'For verification'], ['Verified', 'Verified'], ['Returned', 'Returned'], ['done', 'Enrolled'], ['all', 'All']];
  V._enrFilter = 'open';
  function matches(e, f) {
    if (f === 'all') return true;
    if (f === 'open') return ['Submitted', 'For verification', 'Verified'].indexOf(e.status) >= 0;
    if (f === 'done') return e.status === 'Enrolled' || e.status === 'Pre-registered';
    return e.status === f;
  }
  V.enrollments = function (el) {
    var list = S.db.enrollments, f = V._enrFilter;
    el.innerHTML = u.head('Enrollment', 'Pre-registrations sent online. Check the requirements, then enroll: the learner goes straight into the master list.', '<a class="btn" href="#/lis">Export for LIS</a>') +
      '<div class="tabs" role="tablist">' + FILTERS.map(function (x) {
        var n = list.filter(function (e) { return matches(e, x[0]); }).length;
        return '<button type="button" class="tab' + (x[0] === f ? ' on' : '') + '" data-f="' + x[0] + '">' + esc(x[1]) + ' <span class="count">' + n + '</span></button>';
      }).join('') + '</div>' +
      '<div class="card flush"><table class="table click"><thead><tr><th>Code</th><th>Sent</th><th>Learner</th><th>Type</th><th>Grade · program</th><th>Uploads</th><th>Status</th></tr></thead><tbody>' +
      (list.filter(function (e) { return matches(e, f); }).map(function (e) {
        var up = e.reqs.filter(function (q) { return q.file; }).length;
        return '<tr data-href="/enrollments/' + esc(e.id) + '"><td class="mono">' + esc(e.code) + '</td><td>' + u.fmtStamp(e.submittedAt) + '</td><td><b>' + esc(u.fullName(e)) + '</b></td>' +
          '<td>' + esc(TYPES[e.type].replace(/ \(.*\)/, '')) + '</td><td>Grade ' + e.grade + ' · ' + esc(e.program) + '</td>' +
          '<td>' + (up === e.reqs.length ? up + ' of ' + e.reqs.length : '<span class="tag warn">' + up + ' of ' + e.reqs.length + '</span>') + '</td><td>' + u.stamp(e.status) + '</td></tr>';
      }).join('') || '<tr><td colspan="7" class="empty">Nothing here.</td></tr>') + '</tbody></table></div>';
    u.$$('.tab', el).forEach(function (b) { b.onclick = function () { V._enrFilter = b.getAttribute('data-f'); V.enrollments(el); }; });
    V.bindRows(el);
  };

  /* ---------- registrar: one pre-registration ---------- */
  V.enrollmentDetail = function (el, p) {
    var e = S.db.enrollments.filter(function (x) { return x.id === p.id; })[0];
    if (!e) { el.innerHTML = '<div class="card">Not found.</div>'; return; }
    var dup = e.lrn ? S.learner(e.lrn) : null;
    function act(action, note) {
      e.history.push({ at: u.nowStamp(), by: S.actor(), action: action, note: note || '' });
      S.audit('Enrollment', action, e.code);
      S.save();
      App.refreshNav();
      V.enrollmentDetail(el, p);
    }
    var info = [['Type', TYPES[e.type]], ['Grade · program', 'Grade ' + e.grade + ' · ' + e.program], ['LRN', e.lrn || '— not given —'], ['Sex', e.sex === 'M' ? 'Male' : 'Female'],
      ['Birthdate', u.fmtDate(e.birth) + ' (age ' + u.age(e.birth) + ')'], ['Address', e.street + ', Brgy. ' + e.brgy],
      ['Parent / guardian', e.guardian.name + ' (' + e.guardian.rel + ') · ' + e.guardian.phone], ['Last school', e.lastSchool + (e.lastSchoolSy ? ' · ' + e.lastSchoolSy : '')]];
    var h = u.head(u.fullName(e), '<span class="mono">' + esc(e.code) + '</span> · sent ' + u.fmtStamp(e.submittedAt) + ' · ' + u.stamp(e.status), '<a class="btn" href="#/enrollments">&larr; All pre-registrations</a>') +
      '<div class="cols"><div class="col-main"><div class="card"><h3>Learner details</h3><dl class="kv">' +
      info.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd' + (r[0] === 'LRN' ? ' class="mono"' : '') + '>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>';
    if (dup && e.status !== 'Enrolled' && e.status !== 'Pre-registered') {
      h += '<div class="note warn">This LRN is already in the records: <a href="#/learner/' + esc(dup.lrn) + '">' + esc(u.fullName(dup)) + '</a> (' + esc(dup.status) + (dup.status === 'Graduated' ? ' ' + dup.gradYear : '') + '). ' +
        (e.type === 'returning' ? 'Expected for a returning learner: enrolling updates the same record.' : 'Check that this is not a duplicate.') + '</div>';
    }
    h += '</div><div class="card"><h3>Requirements</h3><table class="table"><thead><tr><th>Requirement</th><th>Uploaded file</th><th>Checked</th></tr></thead><tbody>' +
      e.reqs.map(function (q, i) {
        return '<tr><td>' + esc(q.name) + '</td><td>' + (q.file ? '<span class="file">' + esc(q.file) + '</span>' : '<span class="tag warn">Not uploaded</span>') + '</td>' +
          '<td><label class="check"><input type="checkbox" data-req="' + i + '"' + (q.ok ? ' checked' : '') + (e.status !== 'For verification' ? ' disabled' : '') + '> ' + (q.ok ? 'OK' : 'Not yet') + '</label></td></tr>';
      }).join('') + '</tbody></table><p class="hint">Tick a requirement when the upload is readable or the original was seen at the office.</p></div>' +
      '<div class="card"><h3>History</h3>' + V.timeline(e.history.map(function (x) { return { at: x.at, title: x.action, by: x.by, note: x.note }; })) + '</div></div>';

    // actions
    h += '<div class="col-side"><div class="card actions-card"><h3>Next step</h3>';
    if (e.status === 'Submitted') h += '<p>Open the uploads and check them against the requirements.</p><button class="btn primary block" id="aStart">Start verification</button>';
    if (e.status === 'For verification') {
      h += '<p>Tick each requirement, add the LRN if it is missing, then mark it verified.</p>' +
        (!e.lrn ? '<div class="field"><label for="aLrn">LRN (from the SF9)</label><input id="aLrn" class="mono" maxlength="12" inputmode="numeric"></div>' : '') +
        '<button class="btn primary block" id="aVerify">Mark verified</button><button class="btn block" id="aReturn">Return to applicant…</button>';
    }
    if (e.status === 'Verified') {
      if (e.type === 'incoming') {
        h += '<p>Add the learner to the incoming Grade 11 list for ' + esc(C.syLabel(e.sy)) + '. Sectioning happens before classes open.</p><button class="btn primary block" id="aPre">Add to ' + esc(C.syLabel(e.sy)) + ' list</button>';
      } else {
        var secs = C.sections.filter(function (s) { return s.grade === e.grade && s.program === e.program; });
        h += '<p>Choose a section. The learner is added to its master list, attendance sheet and grading sheet.</p><div class="field"><label for="aSec">Section</label><select id="aSec">' +
          u.options(secs.map(function (s) { return [s.id, s.name + ' (' + S.sectionLearners(s.id).length + ' learners)']; })) + '</select></div>' +
          '<button class="btn primary block" id="aEnroll">Enroll learner</button>';
      }
    }
    if (e.status === 'Returned') h += '<div class="note bad"><b>Returned:</b> ' + esc(e.note) + '</div><button class="btn block" id="aReopen">Applicant re-sent it: reopen</button>';
    if (e.status === 'Enrolled' || e.status === 'Pre-registered') {
      var L = S.learner(e.lrn);
      h += '<div class="note ok"><b>' + esc(e.status) + '.</b> ' + (e.status === 'Enrolled' ? 'Section ' + esc((S.section(e.sectionId) || {}).name || '') + '.' : 'On the ' + esc(C.syLabel(e.sy)) + ' incoming list.') + '</div>' +
        (L ? '<a class="btn block" href="#/learner/' + esc(L.lrn) + '">Open learner record</a>' : '') + '<a class="btn block" href="#/lis">Export for LIS</a>';
    }
    h += '<p class="hint">The family sees each status change when they track <span class="mono">' + esc(e.code) + '</span>.</p></div></div></div>';
    el.innerHTML = h;

    u.$$('[data-req]', el).forEach(function (cb) {
      cb.onchange = function () { e.reqs[+cb.getAttribute('data-req')].ok = cb.checked; S.save(); V.enrollmentDetail(el, p); };
    });
    var b;
    if ((b = u.$('#aStart', el))) b.onclick = function () { e.status = 'For verification'; act('Started verification'); };
    if ((b = u.$('#aVerify', el))) b.onclick = function () {
      var lrnIn = u.$('#aLrn', el);
      if (lrnIn) {
        if (!/^\d{12}$/.test(lrnIn.value.trim())) { u.toast('Enter the 12-digit LRN from the report card first.', 'bad'); lrnIn.focus(); return; }
        e.lrn = lrnIn.value.trim();
      }
      if (e.reqs.some(function (q) { return !q.ok; })) { u.toast('Tick every requirement first (or return it to the applicant).', 'bad'); return; }
      e.status = 'Verified'; act('Marked verified (all requirements checked)');
    };
    if ((b = u.$('#aReturn', el))) b.onclick = function () {
      u.modal('Return to applicant', '<div class="field"><label for="rNote">What should the family fix? They will see this note.</label><textarea id="rNote" rows="3"></textarea></div>', [
        { label: 'Cancel' },
        { label: 'Return', kind: 'danger', onClick: function (m) {
          var n = u.$('#rNote', m).value.trim();
          if (!n) { u.toast('Write a note for the family.', 'bad'); return false; }
          e.status = 'Returned'; e.note = n; act('Returned to applicant', n);
        } }]);
    };
    if ((b = u.$('#aReopen', el))) b.onclick = function () { e.status = 'Submitted'; e.note = ''; e.reqs.forEach(function (q) { q.ok = false; }); act('Re-sent by applicant (reopened)'); };
    if ((b = u.$('#aEnroll', el))) b.onclick = function () { V.enrollLearner(e, u.$('#aSec', el).value); act('Enrolled in ' + S.section(e.sectionId).name + ' (added to master list)'); u.toast('Enrolled. ' + u.plainName(e) + ' is now in the master list of ' + S.section(e.sectionId).name + '.', 'ok'); };
    if ((b = u.$('#aPre', el))) b.onclick = function () { V.enrollLearner(e, null); act('Added to the ' + C.syLabel(e.sy) + ' incoming Grade 11 list'); u.toast(u.plainName(e) + ' added to the ' + C.syLabel(e.sy) + ' incoming list.', 'ok'); };
  };

  /* Enter once: the pre-registration becomes the learner record. */
  V.enrollLearner = function (e, sectionId) {
    var existing = S.learner(e.lrn), today = u.today();
    var data = {
      lrn: e.lrn, last: e.last, first: e.first, middle: e.middle, ext: e.ext, sex: e.sex, birth: e.birth, street: e.street, brgy: e.brgy,
      guardian: e.guardian, sy: e.sy, grade: e.grade, program: e.program, curriculum: e.grade === 11 ? 'sshs' : 'old', sectionId: sectionId,
      status: sectionId ? 'Enrolled' : 'Pre-registered', via: 'eservices', enrollCode: e.code, enrolledOn: today, lastSchool: e.lastSchool
    };
    if (existing) Object.keys(data).forEach(function (k) { existing[k] = data[k]; });
    else S.db.learners.push(data);
    e.sectionId = sectionId;
    e.status = sectionId ? 'Enrolled' : 'Pre-registered';
    if (sectionId) {
      var blocks = S.db.grades[e.lrn] || (S.db.grades[e.lrn] = []);
      var sem = data.curriculum === 'sshs' ? 'Y' : '2';
      if (!blocks.some(function (b) { return b.sy === C.sy && b.sem === sem; })) blocks.push(Cur.emptyBlock(C.sy, e.grade, sem, e.program, data.curriculum));
    }
  };

  /* ---------- registrar: export for LIS ---------- */
  V._lisAll = false;
  V.lis = function (el) {
    var rows = S.db.learners.filter(function (l) {
      return (l.status === 'Enrolled' || l.status === 'Pre-registered') && (V._lisAll || l.via === 'eservices');
    }).sort(function (a, b) { return (a.sy + a.grade + a.last).localeCompare(b.sy + b.grade + b.last); });
    var cols = ['LRN', 'Last name', 'First name', 'Middle name', 'Extension', 'Sex', 'Birthdate', 'School year', 'Grade level', 'Track / strand', 'Section', 'Date enrolled', 'Source'];
    function row(l) {
      return [l.lrn, l.last.toUpperCase(), l.first.toUpperCase(), (l.middle || '').toUpperCase(), l.ext, l.sex === 'M' ? 'Male' : 'Female', l.birth, l.sy,
        l.grade, l.program, (S.section(l.sectionId) || {}).name || 'For sectioning', l.enrolledOn, l.via === 'eservices' ? 'eServices ' + (l.enrollCode || '') : 'Records'];
    }
    el.innerHTML = u.head('Export for LIS', 'Everything the registrar needs to encode in the DepEd Learner Information System, in one file. The prototype does not connect to LIS itself.',
      '<button class="btn primary" id="lisDl">Download CSV</button>') +
      '<div class="card"><label class="check"><input type="checkbox" id="lisAll"' + (V._lisAll ? ' checked' : '') + '> Include learners already in the records (not just those enrolled through eServices)</label></div>' +
      '<div class="card flush scroll-x"><table class="table"><thead><tr>' + cols.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (rows.map(function (l) { return '<tr>' + row(l).map(function (v, i) { return '<td' + (i === 0 ? ' class="mono"' : '') + '>' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') ||
        '<tr><td colspan="13" class="empty">No learners yet.</td></tr>') + '</tbody></table></div><p class="hint">' + u.plural(rows.length, 'learner') + '.</p>';
    u.$('#lisAll', el).onchange = function () { V._lisAll = this.checked; V.lis(el); };
    u.$('#lisDl', el).onclick = function () {
      u.download('lis-encoding-' + C.sy + '.csv', u.csv([cols].concat(rows.map(row))));
      S.audit('Enrollment', 'Downloaded LIS export (' + rows.length + ' learners)', '');
      S.save();
    };
  };
})(window.App);
