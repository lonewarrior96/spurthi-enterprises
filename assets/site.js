/* Spurthi Enterprises: shared behaviour (menu, contact bar, quote form). */

/* CONFIG: the one place to set up the enquiry backend.
   Paste the Google Apps Script web app URL between the quotes (see apps-script/SETUP.md).
   While APPS_SCRIPT_URL is empty, the quote form skips saving and goes straight to WhatsApp. */
var SPURTHI_CONFIG = {
  APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbzxQDXZ9_S6DjbVbA4jZ-A55Fat_Y8IowblUF3wW8CbzP8E1tUgElo4z3XNeWmJutXv/exec',
  WHATSAPP_NUMBER: '919845141431',
  EMAIL: 'spurthienterprises3v@gmail.com',
  PHONE_DISPLAY: '+91 98451 41431',
  MIN_FILL_MS: 3000
};

(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var loadedAt = Date.now();

  /* Visitor counts: daily totals per page and per contact click, sent to the same Apps Script.
     No cookies, no IDs, nothing about the visitor. Only counted on the real domain. */
  var countOn = SPURTHI_CONFIG.APPS_SCRIPT_URL && location.hostname === 'spurthienterprises.in' && !navigator.webdriver;
  /* Where the visit came from, as a coarse label only: a ?src= tag (qr, nfc...) or the referring site's name. */
  var source = (function () {
    var q = new URLSearchParams(location.search), tag = (q.get('src') || '').toLowerCase();
    if (tag) {
      q.delete('src');
      var rest = q.toString();
      history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
      return /^[a-z0-9-]{1,20}$/.test(tag) ? tag : 'other-tag';
    }
    var r = '';
    try { r = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch (e) {}
    if (!r) return 'direct';
    if (r === location.hostname) return 'internal';
    var known = { google: 'google', bing: 'bing', whatsapp: 'whatsapp', linkedin: 'linkedin', facebook: 'facebook', instagram: 'instagram', justdial: 'justdial', indiamart: 'indiamart', 'duckduckgo': 'duckduckgo', 't.co': 'x', 'lnkd.in': 'linkedin' };
    for (var k in known) { if (r.indexOf(k) !== -1) return known[k]; }
    return 'other-site';
  })();
  var device = /iPad|Tablet/i.test(navigator.userAgent) ? 'tablet' : (/Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'phone' : 'computer');
  var count = function (event) {
    if (!countOn) return;
    var b = new URLSearchParams({ event: event, path: location.pathname.toLowerCase(), source: source, device: device });
    if (!(navigator.sendBeacon && navigator.sendBeacon(SPURTHI_CONFIG.APPS_SCRIPT_URL, b))) {
      fetch(SPURTHI_CONFIG.APPS_SCRIPT_URL, { method: 'POST', body: b, mode: 'no-cors', keepalive: true }).catch(function () {});
    }
  };
  count('page_open');
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var h = a.getAttribute('href');
    if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(h)) count('whatsapp_click');
    else if (/^tel:/.test(h)) count('call_click');
    else if (/^mailto:/.test(h)) count('email_click');
  }, true);

  /* Mobile menu */
  var mb = $('menubtn'), nl = $('navlinks');
  if (mb && nl) {
    var hdr = mb.closest('header');
    var setMenu = function (open, back) {
      nl.classList.toggle('open', open);
      mb.setAttribute('aria-expanded', String(open));
      mb.textContent = open ? 'Close' : 'Menu';
      if (!open && back) mb.focus();
    };
    mb.addEventListener('click', function () { setMenu(!nl.classList.contains('open')); });
    nl.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nl.classList.contains('open')) setMenu(false, true);
    });
    /* An open menu is a disclosure, not a dialog: tapping outside or tabbing out of the header closes it. */
    document.addEventListener('pointerdown', function (e) {
      if (nl.classList.contains('open') && !hdr.contains(e.target)) setMenu(false);
    });
    hdr.addEventListener('focusout', function (e) {
      if (nl.classList.contains('open') && e.relatedTarget && !hdr.contains(e.relatedTarget)) setMenu(false);
    });
    matchMedia('(min-width: 901px)').addEventListener('change', function () { setMenu(false); });
  }

  function toast(msg) {
    var t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(function () { t.classList.remove('show'); }, 4000);
  }

  /* Quote form */
  var form = $('quoteForm');
  var sb = $('stickybar');
  if (!form) return;

  if (sb && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { sb.classList.toggle('away', es[0].isIntersecting); }).observe(form);
  }

  var PRODUCTS = {
    'corrugated-boxes': 'Corrugated boxes', 'custom-cartons': 'Custom cartons',
    'printed-cartons': 'Custom cartons', 'packaging-materials': 'Packaging materials',
    'other': 'Other / not sure'
  };
  var els = form.elements;
  var drawing = $('drawing');
  var dims = ['len', 'wid', 'hgt'].map(function (n) { return els[n]; });
  var sentBox = $('sent');
  var status = $('formStatus');

  /* Preselect from the address: ?product=&ply=&print=&l=&w=&h= */
  (function () {
    var q = new URLSearchParams(location.search), ctx = [];
    var p = q.get('product');
    if (p) {
      var m = PRODUCTS[p] || (/^[357]-ply/.test(p) ? 'Corrugated boxes' : '');
      if (m) { els.interest.value = m; ctx.push(m); }
      var pm = /^([357])-ply/.exec(p);
      if (pm && !q.get('ply')) q.set('ply', pm[1]);
    }
    var ply = q.get('ply');
    if (ply && ['3', '5', '7'].indexOf(ply) > -1) { els.ply.value = ply; ctx.push(ply + ' ply'); }
    var pr = (q.get('print') || '').toLowerCase();
    if (pr === 'printed' || pr === 'plain') {
      els.print.value = pr === 'printed' ? 'Printed' : 'Plain';
      ctx.push(pr);
    }
    ['l:len', 'w:wid', 'h:hgt'].forEach(function (pair) {
      var k = pair.split(':'), v = parseFloat(q.get(k[0]));
      if (v > 0 && v < 100000) els[k[1]].value = v;
    });
    if (ctx.length) {
      var c = $('enquiryContext');
      c.textContent = 'Selected: ' + ctx.join(', ');
      c.hidden = false;
    }
  })();

  /* Size fields are not needed when a drawing will be sent */
  function syncDrawing() {
    dims.forEach(function (d) { d.required = !drawing.checked; d.disabled = drawing.checked; });
    if (drawing.checked) { dims.forEach(function (d) { d.removeAttribute('aria-invalid'); }); $('size-err').hidden = true; }
  }
  drawing.addEventListener('change', syncDrawing);
  syncDrawing();

  /* Validation messages */
  var errFor = function (el) { return $(el.dataset.err || el.id + '-err'); };
  var focused = false;
  form.addEventListener('invalid', function (e) {
    e.preventDefault();
    var el = e.target, er = errFor(el);
    el.setAttribute('aria-invalid', 'true');
    if (er) { er.textContent = el.dataset.msg || el.validationMessage; er.hidden = false; }
    if (!focused) {
      focused = true; el.focus({ preventScroll: true });
      el.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
      setTimeout(function () { focused = false; });
    }
  }, true);
  function clearErr(e) {
    var el = e.target, er = errFor(el);
    if (!er || !el.validity) return;
    var grp = el.dataset.err ? form.querySelectorAll('[data-err="' + el.dataset.err + '"]') : [el];
    if (el.validity.valid) {
      el.removeAttribute('aria-invalid');
      if ([].every.call(grp, function (x) { return x.validity.valid; })) {
        [].forEach.call(grp, function (x) { x.removeAttribute('aria-invalid'); });
        er.hidden = true;
      }
    }
  }
  form.addEventListener('input', clearErr);
  form.addEventListener('change', clearErr);

  function val(n) { return (els[n].value || '').trim(); }
  function sizeText() {
    return drawing.checked ? 'I will send a drawing' : val('len') + ' × ' + val('wid') + ' × ' + val('hgt') + ' cm (L × W × H)';
  }
  function enquiryText() {
    var l = ['Hello Spurthi Enterprises, I would like a quote.',
      'Product: ' + val('interest'),
      'Box size: ' + sizeText(),
      'Ply: ' + val('ply'),
      'Quantity: ' + val('quantity'),
      'Printing: ' + els.print.value,
      'Name: ' + val('name')];
    if (val('company')) l.push('Company: ' + val('company'));
    l.push('Phone: ' + val('phone'));
    if (val('email')) l.push('Email: ' + val('email'));
    if (val('details')) l.push('Notes: ' + val('details'));
    return l.join('\n');
  }

  function showSent(kind, text) {
    var title = { sent: 'Enquiry sent', ready: 'Your enquiry is ready', error: 'The form could not be sent' }[kind];
    var lead = {
      sent: 'Your enquiry has been sent to Spurthi Enterprises. For a faster reply, continue on WhatsApp with the same details filled in.',
      ready: 'Send it on WhatsApp so it reaches Spurthi Enterprises. The details are already filled in.',
      error: 'Please send the same details on WhatsApp or by email instead.'
    }[kind];
    $('sentTitle').textContent = title;
    if (drawing.checked) lead += ' Please WhatsApp your drawing to ' + SPURTHI_CONFIG.PHONE_DISPLAY + ' so we can quote.';
    $('sentText').textContent = lead;
    $('sentMsg').textContent = text;
    $('waBtn').href = 'https://wa.me/' + SPURTHI_CONFIG.WHATSAPP_NUMBER + '?text=' + encodeURIComponent(text);
    $('mailBtn').href = 'mailto:' + SPURTHI_CONFIG.EMAIL + '?subject=' + encodeURIComponent('Packaging enquiry') + '&body=' + encodeURIComponent(text);
    form.hidden = true;
    sentBox.hidden = false;
    sentBox.dataset.state = kind;
    sentBox.focus();
    sentBox.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }

  $('waBtn').addEventListener('click', function (e) {
    e.preventDefault();
    window.open(this.href, '_blank', 'noopener');
  });
  $('editBtn').addEventListener('click', function () {
    sentBox.hidden = true;
    form.hidden = false;
    var b = $('sendBtn'); b.disabled = false;
    els.interest.focus();
  });

  function post(text) {
    var body = new URLSearchParams();
    body.set('product', val('interest'));
    body.set('length', drawing.checked ? '' : val('len'));
    body.set('width', drawing.checked ? '' : val('wid'));
    body.set('height', drawing.checked ? '' : val('hgt'));
    body.set('drawing', drawing.checked ? 'Yes' : '');
    body.set('ply', val('ply'));
    body.set('quantity', val('quantity'));
    body.set('printing', els.print.value);
    body.set('name', val('name'));
    body.set('phone', val('phone'));
    body.set('email', val('email'));
    body.set('company', val('company'));
    body.set('notes', val('details'));
    body.set('page', location.origin + location.pathname);
    body.set('source', 'Website form');
    body.set('website', val('website'));
    body.set('elapsed', String(Date.now() - loadedAt));
    var ctl = 'AbortController' in window ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, 15000) : null;
    return fetch(SPURTHI_CONFIG.APPS_SCRIPT_URL, {
      method: 'POST', body: body, signal: ctl ? ctl.signal : undefined
    }).then(function (r) { return r.text(); }).then(function (t) {
      if (timer) clearTimeout(timer);
      /* the script answers 'ok' only after the enquiry row is saved */
      if (t.trim() !== 'ok') throw new Error('not saved');
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    status.hidden = true;
    var channel = e.submitter ? e.submitter.dataset.channel : 'send';
    if (!form.checkValidity()) { form.reportValidity(); return; }
    if (val('website')) { return; } /* honeypot: a person never fills this */
    var text = enquiryText();

    if (channel === 'email') {
      location.href = 'mailto:' + SPURTHI_CONFIG.EMAIL + '?subject=' + encodeURIComponent('Packaging enquiry') + '&body=' + encodeURIComponent(text);
      toast('Email draft opened. Nothing is sent until you send it.');
      return;
    }
    if (Date.now() - loadedAt < SPURTHI_CONFIG.MIN_FILL_MS) { /* time trap */
      status.textContent = 'Please check your details and press send again.';
      status.hidden = false;
      loadedAt = Date.now() - SPURTHI_CONFIG.MIN_FILL_MS;
      return;
    }
    if (!SPURTHI_CONFIG.APPS_SCRIPT_URL) { showSent('ready', text); return; }

    var btn = $('sendBtn');
    btn.disabled = true;
    btn.firstChild.nodeValue = 'Sending ';
    post(text).then(function () { showSent('sent', text); }, function () { showSent('error', text); })
      .then(function () { btn.disabled = false; btn.firstChild.nodeValue = 'Send enquiry '; });
  });
})();
