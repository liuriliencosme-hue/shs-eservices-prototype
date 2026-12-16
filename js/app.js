/* Router, role switcher, navigation. Loaded last. */
(function (App) {
  'use strict';
  var u = App.u, C = App.config, S = App.store, V = App.views, K = App.calc, esc = u.esc;

  App.ROLES = {
    public: { label: 'Learner / Parent (public)', home: '/' },
    adviser: { label: 'Class Adviser', home: '/dash' },
    registrar: { label: 'Registrar', home: '/dash' },
    guidance: { label: 'Guidance / CPC', home: '/dash' },
    admin: { label: 'Admin (ICT Coordinator)', home: '/dash' }
  };
  var ALL = ['public', 'adviser', 'registrar', 'guidance', 'admin'], STAFF = ['adviser', 'registrar', 'guidance', 'admin'];
  var WHY_CASE = 'Case files are confidential. Only the guidance office and the Child Protection Committee can open them (DepEd Order No. 40, s. 2012; Data Privacy Act of 2012).';

  var routes = [];
  function route(pattern, roles, view, why) {
    var keys = [];
    var rx = new RegExp('^' + pattern.replace(/:(\w+)/g, function (_, k) { keys.push(k); return '([^/]+)'; }) + '$');
    routes.push({ rx: rx, keys: keys, roles: roles, view: view, why: why });
  }
  route('/', ALL, 'home');
  route('/enroll', ALL, 'enrollForm');
  route('/request', ALL, 'requestForm');
  route('/report', ALL, 'reportForm');
  route('/track', ALL, 'track');
  route('/track/:code', ALL, 'track');
  route('/print/slip/:code', ALL, 'printSlip');
  route('/dash', STAFF, 'dash');
  route('/masterlist', STAFF, 'masterlist');
  route('/learner/:lrn', STAFF, 'learner');
  route('/attendance', ['adviser'], 'attendance');
  route('/grades', ['adviser'], 'grades');
  route('/print/sf9/:lrn', ['adviser', 'registrar'], 'printSf9');
  route('/print/sf10/:lrn', ['registrar'], 'printSf10');
  route('/enrollments', ['registrar'], 'enrollments');
  route('/enrollments/:id', ['registrar'], 'enrollmentDetail');
  route('/lis', ['registrar'], 'lis');
  route('/requests', ['registrar'], 'requests');
  route('/requests/:id', ['registrar'], 'requestDetail');
  route('/releaselog', ['registrar'], 'releaseLog');
  route('/print/doc/:id', ['registrar'], 'printDoc');
  route('/cases', ['guidance'], 'cases', WHY_CASE);
  route('/cases/:id', ['guidance'], 'caseDetail', WHY_CASE);
  route('/casereport', ['guidance'], 'caseReport');
  route('/print/casereport', ['guidance'], 'printCaseReport');
  route('/audit', ['admin'], 'audit');
  route('/settings', ['admin'], 'settings');

  V.printSf9 = function (el, p) { App.print.sf9(el, p.lrn); };
  V.printSf10 = function (el, p) { App.print.sf10(el, p.lrn); };

  /* ---------- navigation ---------- */
  function badges() {
    var db = S.db;
    return {
      '/enrollments': db.enrollments.filter(function (e) { return e.status === 'Submitted'; }).length,
      '/requests': db.requests.filter(K.isOverdue).length,
      '/cases': db.cases.filter(function (c) { return c.status === 'New'; }).length
    };
  }
  var NAV = {
    public: [['eServices', [['/', 'Home'], ['/enroll', 'Enroll'], ['/request', 'Request a document'], ['/report', 'Report a concern'], ['/track', 'Track a code']]]],
    adviser: [['', [['/dash', 'Dashboard']]], ['School records', [['/masterlist', 'Master list'], ['/attendance', 'Attendance'], ['/grades', 'Grades']], true],
      ['eServices', [['/report', 'Report a concern']]]],
    registrar: [['', [['/dash', 'Dashboard']]], ['eServices', [['/enrollments', 'Enrollment'], ['/requests', 'Document requests'], ['/releaselog', 'Release log'], ['/lis', 'Export for LIS']]],
      ['School records', [['/masterlist', 'Master list']], true]],
    guidance: [['', [['/dash', 'Dashboard']]], ['eServices', [['/cases', 'Cases'], ['/casereport', 'Case summary']]], ['School records', [['/masterlist', 'Master list']], true]],
    admin: [['', [['/dash', 'Dashboard']]], ['School records', [['/masterlist', 'Master list']], true], ['System', [['/audit', 'Audit log'], ['/settings', 'Settings']]]]
  };
  App.refreshNav = function () {
    var path = currentPath(), b = badges(), nav = u.$('#nav');
    nav.innerHTML = NAV[S.session.role].map(function (g) {
      return '<div class="nav-group">' + (g[0] ? '<p class="nav-label">' + esc(g[0]) + (g[2] ? ' <span class="nav-sub">stand-in</span>' : '') + '</p>' : '') +
        g[1].map(function (l) {
          var on = path === l[0] || (l[0] !== '/' && path.indexOf(l[0] + '/') === 0);
          var n = b[l[0]];
          return '<a href="#' + l[0] + '"' + (on ? ' class="on" aria-current="page"' : '') + '>' + esc(l[1]) + (n ? '<span class="nbadge">' + n + '</span>' : '') + '</a>';
        }).join('') + '</div>';
    }).join('');
  };

  function topbar() {
    var r = S.session.role;
    u.$('#roleSel').innerHTML = u.options(Object.keys(App.ROLES).map(function (k) { return [k, App.ROLES[k].label]; }), r);
    var sec = u.$('#secWrap');
    sec.hidden = r !== 'adviser';
    u.$('#secSel').innerHTML = u.options(C.sections.map(function (s) { return [s.id, s.name]; }), S.session.sectionId);
    document.body.className = 'role-' + r;
  }

  function currentPath() { return decodeURI(location.hash.replace(/^#/, '')) || App.ROLES[S.session.role].home; }

  App.render = function () {
    var path = currentPath(), main = u.$('#main');
    var m = null, rt = null;
    for (var i = 0; i < routes.length && !m; i++) { m = routes[i].rx.exec(path); if (m) rt = routes[i]; }
    topbar();
    App.refreshNav();
    if (!rt) { main.innerHTML = V.restrictedHtml('Page not found', 'Nothing lives at <span class="mono">' + esc(path) + '</span>.'); return; }
    if (rt.roles.indexOf(S.session.role) < 0) {
      main.innerHTML = V.restrictedHtml('Restricted for ' + App.ROLES[S.session.role].label,
        esc(rt.why || ('This page is for: ' + rt.roles.map(function (k) { return App.ROLES[k].label; }).join(', ') + '.')));
      document.title = 'Restricted · ' + C.school + ' eServices';
      return;
    }
    var params = {};
    rt.keys.forEach(function (k, j) { params[k] = m[j + 1]; });
    main.innerHTML = '';
    try { V[rt.view](main, params); }
    catch (err) {
      main.innerHTML = '<div class="card note bad"><b>Something broke on this page.</b> ' + esc(err.message) + '</div>';
      if (window.console) console.error(err);
    }
    var h1 = u.$('h1', main);
    document.title = (h1 ? h1.textContent + ' · ' : '') + C.school + ' eServices (prototype)';
    window.scrollTo(0, 0);
  };

  App.askReset = function () {
    u.confirm('Reset sample data?', 'Every change made in this browser (new pre-registrations, requests, reports, attendance, grades) is replaced by the starting sample data.', 'Reset', function () {
      S.reset();
      S.audit('System', 'Reset sample data', '');
      S.save();
      u.toast('Sample data reset.', 'ok');
      App.render();
    }, true);
  };

  /* ---------- start ---------- */
  function start() {
    u.$('#brandName').textContent = C.school;
    u.$('#brandPlace').textContent = 'eServices · ' + C.place;
    S.load();
    u.$('#roleSel').onchange = function () {
      S.setSession({ role: this.value });
      // stay on the same page: switching role on a case file shows who is locked out
      App.render();
      u.toast('Now viewing as: ' + App.ROLES[this.value].label);
    };
    u.$('#secSel').onchange = function () { S.setSession({ sectionId: this.value }); App.render(); };
    u.$('#footReset').onclick = function () { App.askReset(); };
    window.addEventListener('hashchange', App.render);
    App.render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})(window.App);
