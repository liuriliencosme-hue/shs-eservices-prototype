/* Public side: home page and "Track a code". */
(function (App) {
  'use strict';
  var u = App.u, C = App.config, S = App.store, K = App.calc, esc = u.esc;
  var V = App.views = App.views || {};

  V.home = function (el) {
    function card(href, tab, title, text, cta) {
      return '<a class="service" href="#' + href + '"><span class="service-tab mono">' + tab + '</span><h2>' + title + '</h2><p>' + text + '</p><span class="service-cta">' + cta + ' &rarr;</span></a>';
    }
    el.innerHTML =
      '<section class="hero"><div class="hero-text"><p class="eyebrow">' + esc(C.school) + ' · ' + esc(C.place) + '</p>' +
      '<h1>School services, online.</h1><p class="lead">Enroll, request school documents, or report a concern without lining up at the office. Everything you send gets a tracking code.</p></div>' +
      '<form class="track-box" id="quickTrack"><label for="qt">Already sent something?</label><div class="row">' +
      '<input id="qt" name="code" class="mono" placeholder="e.g. DOC-7KQ2MX" autocomplete="off" required><button class="btn primary">Track</button></div>' +
      '<p class="hint">Codes start with ENR, DOC or RPT.</p></form></section>' +
      '<section class="service-grid">' +
      card('/enroll', 'ENR', 'Enroll', 'Incoming Grade 11 for ' + C.syLabel(C.nextSy) + ', transferees and returning learners (Balik-Aral). Fill in the form and upload the requirements.', 'Start enrollment') +
      card('/request', 'DOC', 'Request a document', 'Certificate of Enrollment, Good Moral, Completion, a copy of the report card, or Form 137 (SF10). See when it will be ready.', 'Request a document') +
      card('/report', 'RPT', 'Report a concern', 'Bullying, harassment or anything that makes school unsafe. Only the guidance office and the Child Protection Committee can read it. You can stay anonymous.', 'Report a concern') +
      '</section>' +
      '<p class="fineprint">Your information is used only for school transactions and is protected under the Data Privacy Act of 2012 (RA 10173).</p>';
    u.$('#quickTrack', el).onsubmit = function (e) { e.preventDefault(); u.go('/track/' + encodeURIComponent(u.$('#qt', el).value.trim().toUpperCase())); };
  };

  /* Status steps the public is allowed to see. Case details never show here. */
  function steps(kind, x) {
    if (kind === 'enr') {
      var last = x.type === 'incoming' ? 'Pre-registered' : 'Enrolled';
      return { list: ['Submitted', 'Being checked', 'Verified', last], at: { 'Submitted': 0, 'For verification': 1, 'Verified': 2, 'Enrolled': 3, 'Pre-registered': 3 }[x.status] };
    }
    if (kind === 'doc') return { list: ['Received', 'Being processed', 'Ready for release', 'Released'], at: { 'Received': 0, 'Processing': 1, 'Ready for release': 2, 'Released': 3 }[x.status] };
    return { list: ['Received', 'Being reviewed', 'Action taken', 'Closed'], at: { 'New': 0, 'Intake': 1, 'Assessment': 1, 'Intervention': 2, 'Referred': 2, 'Closed': 3 }[x.status] };
  }
  V.stepper = function (list, at) {
    return '<ol class="stepper">' + list.map(function (s, i) {
      return '<li class="' + (i < at ? 'done' : i === at ? 'now' : '') + '"><span class="dot">' + (i < at ? '&#10003;' : i + 1) + '</span><span>' + esc(s) + '</span></li>';
    }).join('') + '</ol>';
  };

  V.track = function (el, p) {
    var code = (p.code ? decodeURIComponent(p.code) : '').toUpperCase();
    el.innerHTML = u.head('Track a code', 'Type the code from your slip.') +
      '<form class="card track-form" id="tf"><label for="tc">Tracking code</label><div class="row"><input id="tc" class="mono big" value="' + esc(code) + '" placeholder="ENR-…, DOC-… or RPT-…" autocomplete="off" required>' +
      '<button class="btn primary">Check status</button></div></form><div id="tres"></div>';
    u.$('#tf', el).onsubmit = function (e) { e.preventDefault(); u.go('/track/' + encodeURIComponent(u.$('#tc', el).value.trim().toUpperCase())); };
    if (!code) return;
    var out = u.$('#tres', el), f = S.findCode(code);
    if (!f) { out.innerHTML = '<div class="card note bad">No record found for <b class="mono">' + esc(code) + '</b>. Check the code on your slip.</div>'; return; }
    var x = f.item, st = steps(f.kind, x), h = '<div class="card">';
    if (f.kind === 'enr') {
      h += '<p class="eyebrow">Enrollment · ' + esc(C.syLabel(x.sy)) + '</p><h2>' + esc(u.fullName(x)) + '</h2><p>Grade ' + x.grade + ' · ' + esc(x.program) + '</p>';
      if (x.status === 'Returned') h += '<div class="note bad"><b>Returned to you.</b> ' + esc(x.note) + '<br>Please send the missing or corrected requirement to the registrar.</div>';
      else h += V.stepper(st.list, st.at);
      if (x.status === 'Enrolled') h += '<div class="note ok">You are enrolled. Your section: <b>' + esc((S.section(x.sectionId) || {}).name || '') + '</b>.</div>';
      if (x.status === 'Pre-registered') h += '<div class="note ok">You are on the list of incoming Grade 11 learners for ' + esc(C.syLabel(x.sy)) + '. Sectioning is announced before classes open.</div>';
    } else if (f.kind === 'doc') {
      h += '<p class="eyebrow">Document request</p><h2>' + esc(C.docs[x.doc].name) + '</h2><p>Requested ' + u.fmtStamp(x.submittedAt) + '</p>';
      if (x.status === 'Denied') h += '<div class="note bad"><b>Request not granted.</b> ' + esc(x.denyReason) + '</div>';
      else {
        h += V.stepper(st.list, st.at);
        if (x.status === 'Ready for release') h += '<div class="note ok"><b>Ready for release.</b> Claim it at the registrar\'s office. Bring a valid ID (or an authorization letter and ID if someone claims it for you).</div>';
        else if (x.status === 'Released') h += '<div class="note ok">Released on ' + u.fmtStamp(x.releasedAt) + '.</div>';
        else h += '<p class="hint">Expected on or before <b>' + u.fmtDay(K.due(x)) + '</b> (' + C.docs[x.doc].days + ' working days, RA 11032).</p>';
      }
    } else {
      h += '<p class="eyebrow">Report of a concern</p><h2>Your report was received</h2><p>Sent ' + u.fmtStamp(x.createdAt) + '</p>' + V.stepper(st.list, st.at) +
        '<p class="hint">For your safety and the safety of others, details of the case are not shown here. The guidance office may contact you if you gave your name.</p>';
    }
    h += '<div class="btn-row"><a class="btn" href="#/print/slip/' + esc(x.code) + '">Print slip</a></div></div>';
    out.innerHTML = h;
  };
})(window.App);
