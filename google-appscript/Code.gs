/**
 * AI-Ergo Mobile — Backup Storage (Google Sheets & Google Drive)
 *
 * Cara Deploy:
 * 1. Buat Google Spreadsheet baru -> Extensions -> Apps Script -> tempel kode ini ke Code.gs.
 * 2. (Opsional) Isi `AI_ERGO_BACKUP_SECRET` di Project Settings -> Script Properties.
 * 3. Deploy -> New deployment -> Web app (Execute as: Me, Who has access: Anyone).
 * 4. Tempel URL /exec di menu Pengaturan -> Backup Storage (Apps Script) di aplikasi mobile AI-Ergo.
 */

var FOLDER_NAME = 'AI-Ergo Backup Storage';
var SHEET_ASSESSMENT = 'Backup_Asesmen';
var SHEET_EMPLOYEE = 'Backup_Karyawan';
var SHEET_AI = 'Backup_Rekomendasi_AI';
var SHEET_FILES = 'Backup_File_Drive';

function jsonReply_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function checkSecret_(secret) {
  var expected = PropertiesService.getScriptProperties().getProperty('AI_ERGO_BACKUP_SECRET') || '';
  if (!expected) return true;
  return String(secret || '') === String(expected);
}

function getSpreadsheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (ss) return ss;
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('AI_ERGO_SPREADSHEET_ID');
  if (id) {
    try {
      return SpreadsheetApp.openById(id);
    } catch (e) {}
  }
  var created = SpreadsheetApp.create('AI-Ergo Mobile Backup Storage');
  props.setProperty('AI_ERGO_SPREADSHEET_ID', created.getId());
  return created;
}

function ensureSheet_(name, headers) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function getOrCreateDriveFolder_() {
  var folders = DriveApp.getFoldersByName(FOLDER_NAME);
  if (folders.hasNext()) return folders.next();
  return DriveApp.createFolder(FOLDER_NAME);
}

function nowWib_() {
  return Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd HH:mm:ss');
}

function doGet(e) {
  var secret = (e && e.parameter && e.parameter.secret) || '';
  if (!checkSecret_(secret)) return jsonReply_({ ok: false, error: 'Kunci rahasia backup tidak cocok.' });
  var ss = getSpreadsheet_();
  return jsonReply_({
    ok: true,
    service: 'AI-Ergo Backup Storage',
    spreadsheetName: ss.getName(),
    timestamp: nowWib_(),
  });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!checkSecret_(payload.secret)) {
      return jsonReply_({ ok: false, error: 'Kunci rahasia backup tidak cocok.' });
    }

    var action = String(payload.action || 'ping');

    if (action === 'ping') {
      var ss = getSpreadsheet_();
      return jsonReply_({
        ok: true,
        spreadsheetName: ss.getName(),
        timestamp: nowWib_(),
      });
    }

    if (action === 'backup_assessment') {
      var item = payload.data || {};
      var sheet = ensureSheet_(SHEET_ASSESSMENT, [
        'id', 'waktu_backup_wib', 'tanggal_asesmen', 'nama_karyawan',
        'total_skor', 'tingkat_risiko', 'area_keluhan', 'catatan', 'detail_json'
      ]);
      sheet.appendRow([
        String(item.id || Utilities.getUuid()),
        nowWib_(),
        String(item.assessmentDate || ''),
        String(item.employeeName || ''),
        Number(item.totalScore || 0),
        String(item.riskLevel || ''),
        String(item.dominantAreas || ''),
        String(item.notes || ''),
        JSON.stringify(item.scores || {}),
      ]);
      return jsonReply_({ ok: true, timestamp: nowWib_() });
    }

    if (action === 'backup_employee') {
      var emp = payload.data || {};
      var empSheet = ensureSheet_(SHEET_EMPLOYEE, [
        'id', 'waktu_backup_wib', 'nik', 'nama', 'perusahaan', 'departemen', 'jabatan', 'jenis_kelamin'
      ]);
      empSheet.appendRow([
        String(emp.id || Utilities.getUuid()),
        nowWib_(),
        String(emp.nik || ''),
        String(emp.name || ''),
        String(emp.companyName || ''),
        String(emp.departmentName || ''),
        String(emp.positionName || ''),
        String(emp.gender || ''),
      ]);
      return jsonReply_({ ok: true, timestamp: nowWib_() });
    }

    if (action === 'backup_ai') {
      var ai = payload.data || {};
      var aiSheet = ensureSheet_(SHEET_AI, [
        'id', 'waktu_backup_wib', 'assessment_id', 'nama_karyawan', 'provider', 'model', 'rekomendasi'
      ]);
      aiSheet.appendRow([
        String(ai.id || Utilities.getUuid()),
        nowWib_(),
        String(ai.assessmentId || ''),
        String(ai.employeeName || ''),
        String(ai.provider || ''),
        String(ai.model || ''),
        String(ai.recommendationText || ''),
      ]);
      return jsonReply_({ ok: true, timestamp: nowWib_() });
    }

    if (action === 'upload_file') {
      var fileName = String(payload.fileName || ('ai-ergo-' + Date.now() + '.pdf'));
      var mimeType = String(payload.mimeType || 'application/pdf');
      var base64Data = String(payload.base64Data || '');
      if (!base64Data) return jsonReply_({ ok: false, error: 'Data file kosong.' });
      var bytes = Utilities.base64Decode(base64Data);
      var blob = Utilities.newBlob(bytes, mimeType, fileName);
      var folder = getOrCreateDriveFolder_();
      var driveFile = folder.createFile(blob);

      var fileSheet = ensureSheet_(SHEET_FILES, [
        'waktu_upload_wib', 'nama_file', 'mime_type', 'drive_file_id', 'drive_url'
      ]);
      fileSheet.appendRow([
        nowWib_(),
        fileName,
        mimeType,
        driveFile.getId(),
        driveFile.getUrl(),
      ]);
      return jsonReply_({
        ok: true,
        fileId: driveFile.getId(),
        fileUrl: driveFile.getUrl(),
        timestamp: nowWib_(),
      });
    }

    return jsonReply_({ ok: false, error: 'Aksi tidak dikenal: ' + action });
  } catch (err) {
    return jsonReply_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    lock.releaseLock();
  }
}
