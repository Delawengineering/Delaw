
(function(){
  var STORAGE_KEY = 'newsletter_subscribers';
  var db = window.KediHarborDB;

  function getEntries(){
    if (db && db.snapshot) {
      var snapshot = db.snapshot();
      var subscribers = snapshot.tables && snapshot.tables.newsletterSubscribers ? snapshot.tables.newsletterSubscribers : [];
      if (subscribers.length) {
        return subscribers;
      }
    }

    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch (e) {
      return [];
    }
  }

  function saveEntries(list){
    if (db && db.create) {
      list.forEach(function(entry){
        if (entry && !entry.id) {
          entry.id = Date.now() + Math.floor(Math.random() * 1000);
        }
        db.create('newsletterSubscribers', entry);
      });
      return;
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }

  function migrateLegacyEntries(){
    if (!db || !db.create || !db.snapshot) return;

    try {
      var legacyEntries = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
      if (!legacyEntries.length) return;

      var snapshot = db.snapshot();
      var existing = snapshot.tables && snapshot.tables.newsletterSubscribers ? snapshot.tables.newsletterSubscribers : [];
      if (existing.length) return;

      legacyEntries.forEach(function(entry){
        db.create('newsletterSubscribers', entry);
      });
    } catch (e) {
      console.warn('Newsletter migration skipped.', e);
    }
  }

  var bar = document.getElementById('nlctaBar');
  if(!bar || bar.dataset.nlctaInit) return;
  bar.dataset.nlctaInit = '1';

  migrateLegacyEntries();

  var overlay = document.getElementById('nlctaOverlay');
  var openBtn = document.getElementById('nlctaOpenBtn');
  var closeBtn = document.getElementById('nlctaCloseBtn');
  var doneBtn = document.getElementById('nlctaDoneBtn');
  var formState = document.getElementById('nlctaFormState');
  var successState = document.getElementById('nlctaSuccessState');
  var form = document.getElementById('nlctaForm');
  var nameInput = document.getElementById('nlctaName');
  var methodSelect = document.getElementById('nlctaMethod');
  var contactInput = document.getElementById('nlctaContact');
  var contactLabel = document.getElementById('nlctaContactLabel');
  var contactHint = document.getElementById('nlctaContactHint');
  var interestSelect = document.getElementById('nlctaInterest');
  var methodErr = document.getElementById('nlctaMethodErr');
  var contactErr = document.getElementById('nlctaContactErr');
  var interestErr = document.getElementById('nlctaInterestErr');

  function resetForm(){
    form.reset();
    contactInput.disabled = true;
    contactInput.placeholder = 'Select a contact method first';
    contactHint.textContent = '';
    contactLabel.innerHTML = 'Contact Detail <span class="nlcta-req">*</span>';
    [methodSelect, contactInput, interestSelect].forEach(function(el){ el.classList.remove('nlcta-invalid'); });
    [methodErr, contactErr, interestErr].forEach(function(el){ el.classList.remove('show'); });
    formState.style.display = 'block';
    successState.style.display = 'none';
  }

  function openModal(){
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeModal(){
    overlay.classList.remove('open');
    document.body.style.overflow = '';
    resetForm();
  }

  openBtn.addEventListener('click', openModal);
  closeBtn.addEventListener('click', closeModal);
  doneBtn.addEventListener('click', closeModal);
  overlay.addEventListener('click', function(e){ if(e.target === overlay) closeModal(); });
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && overlay.classList.contains('open')) closeModal(); });

  methodSelect.addEventListener('change', function(){
    var method = methodSelect.value;
    contactInput.disabled = false;
    contactInput.value = '';
    contactInput.classList.remove('nlcta-invalid');
    contactErr.classList.remove('show');
    if(method === 'Email'){
      contactLabel.innerHTML = 'Email Address <span class="nlcta-req">*</span>';
      contactInput.placeholder = 'e.g. ada@example.com';
      contactHint.textContent = 'We\'ll send updates to this inbox.';
      contactInput.setAttribute('inputmode', 'email');
    } else if(method === 'WhatsApp'){
      contactLabel.innerHTML = 'WhatsApp Number <span class="nlcta-req">*</span>';
      contactInput.placeholder = 'e.g. +234 801 234 5678';
      contactHint.textContent = 'Include your country code — we\'ll message you directly on WhatsApp.';
      contactInput.setAttribute('inputmode', 'tel');
    }
  });

  function isValidEmail(v){ return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
  function isValidPhone(v){ return /^[0-9+()\-\s]{7,20}$/.test(v) && (v.match(/[0-9]/g) || []).length >= 7; }

  form.addEventListener('submit', function(e){
    e.preventDefault();
    var valid = true;
    var method = methodSelect.value;
    var contact = contactInput.value.trim();
    var interest = interestSelect.value;

    methodErr.classList.remove('show'); methodSelect.classList.remove('nlcta-invalid');
    contactErr.classList.remove('show'); contactInput.classList.remove('nlcta-invalid');
    interestErr.classList.remove('show'); interestSelect.classList.remove('nlcta-invalid');

    if(!method){
      methodErr.classList.add('show'); methodSelect.classList.add('nlcta-invalid'); valid = false;
    }
    if(!contact || (method === 'Email' && !isValidEmail(contact)) || (method === 'WhatsApp' && !isValidPhone(contact))){
      contactErr.textContent = !contact
        ? 'Please enter a contact detail.'
        : (method === 'Email' ? 'Please enter a valid email address.' : 'Please enter a valid WhatsApp number.');
      contactErr.classList.add('show'); contactInput.classList.add('nlcta-invalid'); valid = false;
    }
    if(!interest){
      interestErr.classList.add('show'); interestSelect.classList.add('nlcta-invalid'); valid = false;
    }
    if(!valid) return;

    var entry = {
      id: Date.now() + Math.floor(Math.random()*1000),
      fullName: nameInput.value.trim(),
      method: method,
      contact: contact,
      interest: interest,
      status: 'Active',
      subscribedAt: new Date().toISOString()
    };

    var entries = getEntries();
    entries.push(entry);
    saveEntries(entries);

    document.getElementById('nlctaSuccessTitle').textContent =
      entry.fullName ? ('Thanks, ' + entry.fullName + ' — you\'re in!') : 'You\'re subscribed!';
    document.getElementById('nlctaSuccessMsg').textContent =
      'We\'ll reach you on ' + entry.method + ' with updates about ' + entry.interest + '.';

    formState.style.display = 'none';
    successState.style.display = 'block';
  });
})();