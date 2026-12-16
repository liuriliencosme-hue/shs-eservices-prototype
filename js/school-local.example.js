/* Demo with a real school's details on your own computer:
   copy this file to js/school-local.js and fill it in.
   - js/school-local.js is in .gitignore, so it never gets committed.
   - index.html only loads it when the page runs locally (opened by double-click, or from localhost),
     so the public site never even asks for it.
   - Leave out any line you don't need; the made-up value from js/data.js stays.
   - Click "Reset sample data" afterwards, so the sample records pick up the new details. */
(function (C) {
  C.school = 'Your Senior High School';
  C.address = 'House no. and street, Brgy. Your Barangay, Your City, Your Province ZIP';
  C.town = 'Your City';                       // barangay picker, "Outside …", learner addresses
  C.place = 'City of Your City, Your Province'; // header, home page, certificates
  C.division = 'Schools Division of Your City';
  C.region = 'Region …';
  C.homeBrgy = 'Your Barangay';               // the school's barangay; must also be in brgys
  C.brgys = ['Your Barangay', 'Another Barangay'];
  C.otherSchools = ['A nearby high school (sample)']; // keep "(sample)" at the end of each
})(App.config);
