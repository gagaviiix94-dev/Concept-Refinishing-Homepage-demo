/* Concept Refinishing: Request an Estimate form.
 *
 * DEMONSTRATION MODE (FORM_ENDPOINT = null): the form validates and previews photos
 * in the browser only. Nothing is sent, uploaded or stored.
 *
 * PRODUCTION MODE: set FORM_ENDPOINT to the client's approved HTTPS form endpoint, and
 * only after the Privacy Policy is published. The endpoint must validate every field
 * and every file server-side, check real image content, enforce the 5-file limit, rate-limit,
 * filter spam, and return a 2xx status only when the request has been stored or delivered.
 * Never put API keys or other secrets in this file.
 */
(function () {
  'use strict';

  var FORM_ENDPOINT = null;

  var MAX_FILES = 5;
  var MAX_FILE_BYTES = 10 * 1024 * 1024;
  var MAX_TOTAL_BYTES = 50 * 1024 * 1024;
  var TYPES = { 'image/jpeg': true, 'image/png': true, 'image/webp': true };
  var EXT = /\.(jpe?g|png|webp)$/i;
  var EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[A-Za-z]{2,}$/;

  var MSG = {
    required: 'Please complete this field.',
    email: 'Please enter a valid email address.',
    type: 'Please upload a JPG, PNG or WEBP image.',
    size: 'Your photo exceeds the maximum file size.',
    count: 'You can upload up to 5 photos.',
    privacy: 'Please confirm that you have read the Privacy Policy.',
    sending: 'Sending your request...',
    error: 'Something went wrong. Please try again or call us at (305) 778-9436.',
    demo: 'This form is part of a website preview. Your information has not been submitted.'
  };

  var form = document.getElementById('estimate-form');
  if (!form) return;

  var REQUIRED = ['first_name', 'last_name', 'email', 'service', 'project_description', 'privacy_acknowledgment'];
  var submitBtn = form.querySelector('.f-submit');
  var submitText = submitBtn.textContent;
  var statusEl = document.getElementById('form-status');
  var progress = document.getElementById('f-progress');
  var progressBar = document.getElementById('f-progress-bar');
  var fileInput = document.getElementById('photos');
  var dropZone = document.getElementById('drop-zone');
  var thumbs = document.getElementById('thumbs');
  var live = document.getElementById('photos-live');
  var files = [];
  var busy = false;
  var uid = 0;

  var ICON_INFO = '<svg class="ico" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7.5"></circle><path d="M9 8v5M9 5.2v.1"></path></svg>';
  var ICON_ERROR = '<svg class="ico" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7.5"></circle><path d="M9 5v5M9 12.7v.1"></path></svg>';

  /* ---------- field validation ---------- */
  function wrapOf(name) { return form.querySelector('[data-field="' + name + '"]'); }

  function setError(name, msg) {
    var wrap = wrapOf(name);
    var err = document.getElementById(name + '-error');
    var ctl = name === 'photos' ? fileInput : form.elements[name];
    if (!wrap || !err) return;
    if (msg) {
      err.querySelector('span').textContent = msg;
      err.hidden = false;
      wrap.classList.add('is-invalid');
      ctl.setAttribute('aria-invalid', 'true');
    } else {
      err.hidden = true;
      err.querySelector('span').textContent = '';
      wrap.classList.remove('is-invalid');
      ctl.removeAttribute('aria-invalid');
    }
  }

  function check(name) {
    var el = form.elements[name];
    if (name === 'privacy_acknowledgment') return el.checked ? '' : MSG.privacy;
    var v = (el.value || '').trim();
    if (!v) return MSG.required;
    if (name === 'email' && !EMAIL.test(v)) return MSG.email;
    return '';
  }

  function markFilled(el) {
    var wrap = el.closest('.field');
    if (wrap && el.type !== 'checkbox' && el.type !== 'file') {
      wrap.classList.toggle('is-filled', !!(el.value && el.value.trim()));
    }
  }

  form.addEventListener('input', function (e) {
    var el = e.target, n = el.name;
    markFilled(el);
    if (REQUIRED.indexOf(n) > -1 && wrapOf(n).classList.contains('is-invalid')) setError(n, check(n));
  });
  form.addEventListener('change', function (e) {
    var el = e.target, n = el.name;
    markFilled(el);
    if (REQUIRED.indexOf(n) > -1 && wrapOf(n).classList.contains('is-invalid')) setError(n, check(n));
  });
  /* Validate on leaving a field only once the visitor has typed in it, so tabbing past is not punished. */
  form.addEventListener('focusout', function (e) {
    var el = e.target, n = el.name;
    if (REQUIRED.indexOf(n) === -1 || el.type === 'checkbox') return;
    if (el.value && el.value.trim()) setError(n, check(n));
  });

  /* ---------- photos ---------- */
  function fmtSize(b) {
    return b >= 1024 * 1024 ? (b / (1024 * 1024)).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
  }
  function totalBytes() { return files.reduce(function (s, f) { return s + f.file.size; }, 0); }
  function isImage(f) { return f.type ? !!TYPES[f.type] : EXT.test(f.name); }

  function addFiles(list) {
    var errs = {};
    var added = [];
    Array.prototype.forEach.call(list, function (f) {
      if (!isImage(f)) { errs.type = true; return; }
      if (f.size > MAX_FILE_BYTES) { errs.size = true; return; }
      if (files.length >= MAX_FILES) { errs.count = true; return; }
      if (totalBytes() + f.size > MAX_TOTAL_BYTES) { errs.size = true; return; }
      var item = { id: 'p' + (++uid), file: f, url: URL.createObjectURL(f) };
      files.push(item);
      added.push(f.name);
    });
    var msgs = [];
    if (errs.type) msgs.push(MSG.type);
    if (errs.size) msgs.push(MSG.size);
    if (errs.count) msgs.push(MSG.count);
    setError('photos', msgs.join('\n'));
    render();
    if (added.length) live.textContent = added.length === 1 ? 'Photo added: ' + added[0] : added.length + ' photos added.';
  }

  function removeFile(id) {
    var i = -1;
    files.forEach(function (f, k) { if (f.id === id) i = k; });
    if (i < 0) return;
    var name = files[i].file.name;
    URL.revokeObjectURL(files[i].url);
    files.splice(i, 1);
    setError('photos', '');
    render();
    live.textContent = 'Photo removed: ' + name;
    var btns = thumbs.querySelectorAll('.thumb-x');
    if (btns.length) btns[Math.min(i, btns.length - 1)].focus(); else fileInput.focus();
  }

  function render() {
    thumbs.textContent = '';
    files.forEach(function (f) {
      var li = document.createElement('li');
      li.className = 'thumb';
      var img = document.createElement('img');
      img.src = f.url;
      img.alt = '';
      var meta = document.createElement('div');
      meta.className = 'thumb-meta';
      var name = document.createElement('span');
      name.className = 'thumb-name';
      name.title = f.file.name;
      name.textContent = f.file.name;
      var size = document.createElement('span');
      size.className = 'thumb-size';
      size.textContent = fmtSize(f.file.size);
      name.appendChild(size);
      var x = document.createElement('button');
      x.type = 'button';
      x.className = 'thumb-x';
      x.setAttribute('aria-label', 'Remove ' + f.file.name);
      x.innerHTML = '<svg class="ico" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"></path></svg>';
      x.addEventListener('click', function () { removeFile(f.id); });
      meta.appendChild(name);
      meta.appendChild(x);
      li.appendChild(img);
      li.appendChild(meta);
      thumbs.appendChild(li);
    });
    thumbs.hidden = files.length === 0;
  }

  fileInput.addEventListener('change', function () {
    if (fileInput.files && fileInput.files.length) addFiles(fileInput.files);
    fileInput.value = '';
  });

  var dragDepth = 0;
  dropZone.addEventListener('dragenter', function (e) { e.preventDefault(); dragDepth++; dropZone.classList.add('is-drag'); });
  dropZone.addEventListener('dragover', function (e) { e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'; });
  dropZone.addEventListener('dragleave', function () { dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) dropZone.classList.remove('is-drag'); });
  dropZone.addEventListener('drop', function (e) {
    e.preventDefault();
    dragDepth = 0;
    dropZone.classList.remove('is-drag');
    if (e.dataTransfer && e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
  });
  /* A photo dropped next to the drop area should not open in the tab and wipe the form. */
  window.addEventListener('dragover', function (e) { e.preventDefault(); });
  window.addEventListener('drop', function (e) { e.preventDefault(); });

  /* ---------- status ---------- */
  function setStatus(kind, msg) {
    statusEl.className = 'f-status' + (kind === 'error' ? ' is-error' : '');
    statusEl.innerHTML = '';
    if (!msg) return;
    statusEl.insertAdjacentHTML('beforeend', kind === 'error' ? ICON_ERROR : ICON_INFO);
    var span = document.createElement('span');
    span.textContent = msg;
    statusEl.appendChild(span);
  }

  function setBusy(on) {
    busy = on;
    submitBtn.disabled = on;
    submitBtn.setAttribute('aria-busy', on ? 'true' : 'false');
    submitBtn.textContent = on ? MSG.sending : submitText;
    progress.hidden = !on;
    progressBar.style.width = '0%';
  }

  /* ---------- submit ---------- */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    setStatus('', '');
    var first = null;
    REQUIRED.forEach(function (n) {
      var m = check(n);
      setError(n, m);
      if (m && !first) first = n;
    });
    if (first) { form.elements[first].focus(); return; }

    if (!FORM_ENDPOINT) {
      /* Demonstration mode: nothing leaves the browser, and the entries stay in place. */
      setStatus('info', MSG.demo);
      return;
    }
    send();
  });

  function send() {
    var url;
    try { url = new URL(FORM_ENDPOINT, window.location.href); } catch (err) { url = null; }
    if (!url || url.protocol !== 'https:') { setStatus('error', MSG.error); return; }

    setBusy(true);
    var data = new FormData(form);
    data.delete('photos');
    files.forEach(function (f) { data.append('photos', f.file, f.file.name); });

    var xhr = new XMLHttpRequest();
    xhr.open('POST', url.href);
    xhr.setRequestHeader('Accept', 'application/json');
    xhr.timeout = 120000;
    xhr.upload.addEventListener('progress', function (ev) {
      if (ev.lengthComputable) progressBar.style.width = Math.round((ev.loaded / ev.total) * 100) + '%';
    });
    xhr.addEventListener('load', function () {
      if (xhr.status >= 200 && xhr.status < 300) succeed(); else fail();
    });
    xhr.addEventListener('error', fail);
    xhr.addEventListener('timeout', fail);
    xhr.addEventListener('abort', fail);
    xhr.send(data);
  }

  function fail() {
    setBusy(false);
    setStatus('error', MSG.error);
  }

  function succeed() {
    setBusy(false);
    files.forEach(function (f) { URL.revokeObjectURL(f.url); });
    files = [];
    render();
    form.reset();
    form.querySelectorAll('.is-filled').forEach(function (w) { w.classList.remove('is-filled'); });
    document.getElementById('form-area').hidden = true;
    var ok = document.getElementById('form-success');
    ok.hidden = false;
    document.getElementById('success-h').focus();
  }
})();
