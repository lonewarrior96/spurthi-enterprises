/**
 * Spurthi Enterprises: quote form backend (Google Apps Script web app).
 *
 * Receives the form POST from the website, saves a row in the "Enquiries"
 * sheet first, then emails the owner. Setup steps are in SETUP.md.
 */

// Leave empty when this script was created from inside the Google Sheet
// (Extensions > Apps Script). Otherwise paste the sheet ID here.
var SHEET_ID = '';
var SHEET_NAME = 'Enquiries';
var OWNER_EMAIL = 'spurthienterprises3v@gmail.com';
var MIN_FILL_MS = 3000;       // faster than this is treated as a robot
var MAX_FIELD = 2000;         // longest value kept for any field

var COLUMNS = ['Received', 'Source', 'Product', 'Length cm', 'Width cm', 'Height cm', 'Drawing to follow',
  'Ply', 'Quantity', 'Printing', 'Name', 'Phone', 'Email', 'Company', 'Notes', 'Page'];

function doPost(e) {
  var p = (e && e.parameter) || {};

  // Visitor counts: one number per day, event and page. No cookies, no IP, nothing about the person.
  if (p.event) { countEvent_(p.event, p.path, p.source, p.device); return reply_('ok'); }

  // Robot checks. Reply as if it worked so a robot learns nothing.
  if (clean_(p.website) !== '') { return reply_('ok'); }
  var elapsed = Number(p.elapsed);
  if (!isFinite(elapsed) || elapsed < MIN_FILL_MS) { return reply_('ok'); }

  var d = {
    source: clean_(p.source) || 'Website form',
    product: clean_(p.product), length: clean_(p.length), width: clean_(p.width), height: clean_(p.height),
    drawing: clean_(p.drawing), ply: clean_(p.ply), quantity: clean_(p.quantity), printing: clean_(p.printing),
    name: clean_(p.name), phone: clean_(p.phone), email: clean_(p.email), company: clean_(p.company),
    notes: clean_(p.notes), page: clean_(p.page)
  };

  // Validation: required fields. Company, email and notes are optional.
  var hasSize = d.drawing === 'Yes' || (d.length && d.width && d.height);
  var phoneOk = /^[0-9+\s()\-]{7,}$/.test(d.phone);
  var emailOk = d.email === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email);
  if (!d.name || !phoneOk || !emailOk || !d.product || !d.ply || !d.quantity || !d.printing || !hasSize) {
    return reply_('invalid');
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    // 1. Save the enquiry first, so it is never lost if the email fails.
    var sheet = sheet_();
    sheet.appendRow([new Date(), d.source, d.product, d.length, d.width, d.height, d.drawing,
      d.ply, d.quantity, d.printing, d.name, d.phone, d.email, d.company, d.notes, d.page].map(safeCell_));
  } finally {
    lock.releaseLock();
  }

  // 2. Email the owner. A failure here does not undo the saved row.
  try {
    var options = {
      to: OWNER_EMAIL,
      subject: 'New quote enquiry: ' + d.product + ' from ' + d.name,
      body: plainBody_(d),
      htmlBody: htmlBody_(d),
      name: 'Spurthi website'
    };
    if (d.email) { options.replyTo = d.email; }
    // Optional private copy: set the script property COPY_TO (Project Settings > Script properties).
    // Kept out of this file so the address is not published with the website code.
    var copyTo = PropertiesService.getScriptProperties().getProperty('COPY_TO');
    if (copyTo) { options.bcc = copyTo; }
    MailApp.sendEmail(options);
  } catch (err) {
    console.error('Email failed: ' + err);
  }
  return reply_('ok');
}

var COUNT_SHEET = 'Counts';
var COUNT_EVENTS = { page_open: 1, whatsapp_click: 1, call_click: 1, email_click: 1 };

function countEvent_(event, path, source, device) {
  event = clean_(event);
  if (!COUNT_EVENTS[event]) { return; }
  path = clean_(path).slice(0, 60);
  if (!/^\/[a-z0-9\-\/]*$/.test(path)) { path = '/other'; }
  source = clean_(source).toLowerCase(); if (!/^[a-z0-9.\-]{1,20}$/.test(source)) { source = 'unknown'; }
  device = clean_(device).toLowerCase(); if (!/^(phone|tablet|computer)$/.test(device)) { device = 'unknown'; }
  var day = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss.getSheetByName(COUNT_SHEET);
    if (!sh) { sh = ss.insertSheet(COUNT_SHEET); sh.appendRow(['Day', 'Event', 'Page', 'Source', 'Device', 'Count']); sh.setFrozenRows(1); }
    // Today's rows are always at the bottom, so only the last 300 rows are searched.
    var last = sh.getLastRow(), from = Math.max(2, last - 299);
    if (last >= 2) {
      var rows = sh.getRange(from, 1, last - from + 1, 6).getDisplayValues();
      for (var i = rows.length - 1; i >= 0; i--) {
        if (rows[i][0] === day && rows[i][1] === event && rows[i][2] === path && rows[i][3] === source && rows[i][4] === device) {
          var cell = sh.getRange(from + i, 6);
          cell.setValue(Number(cell.getValue()) + 1);
          return;
        }
      }
    }
    sh.appendRow([day, event, path, source, device, 1]);
    sh.getRange(sh.getLastRow(), 1).setNumberFormat('@');
  } finally {
    lock.releaseLock();
  }
}

function doGet() { return reply_('Spurthi enquiry form is running'); }

function sheet_() {
  var ss = SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) { sh = ss.insertSheet(SHEET_NAME); }
  if (sh.getLastRow() === 0) {
    sh.appendRow(COLUMNS);
    sh.setFrozenRows(1);
  }
  return sh;
}

function reply_(text) {
  return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.TEXT);
}

// Trim and cap length. Control characters are removed.
function clean_(v) {
  return String(v === undefined || v === null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, MAX_FIELD);
}

// Stop a cell from being read as a formula in the sheet.
function safeCell_(v) {
  v = String(v);
  return /^[=+\-@]/.test(v) && !/^\+?[0-9\s()\-]+$/.test(v) ? "'" + v : v;
}

function esc_(v) {
  return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function rows_(d) {
  var size = d.drawing === 'Yes' ? 'Drawing to follow' : d.length + ' x ' + d.width + ' x ' + d.height + ' cm (L x W x H)';
  return [['Product', d.product], ['Box size', size], ['Ply', d.ply], ['Quantity', d.quantity], ['Printing', d.printing],
    ['Name', d.name], ['Phone', d.phone], ['Email', d.email || '-'], ['Company', d.company || '-'],
    ['Notes', d.notes || '-'], ['Page', d.page || '-'], ['Source', d.source]];
}

function plainBody_(d) {
  return rows_(d).map(function (r) { return r[0] + ': ' + r[1]; }).join('\n');
}

function htmlBody_(d) {
  return '<table cellpadding="6" style="font-family:Arial,sans-serif;font-size:14px">' +
    rows_(d).map(function (r) { return '<tr><td><b>' + esc_(r[0]) + '</b></td><td>' + esc_(r[1]) + '</td></tr>'; }).join('') +
    '</table>';
}
