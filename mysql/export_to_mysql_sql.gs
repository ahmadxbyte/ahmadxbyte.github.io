/**
 * E-Management Money — Read-Only Google Sheets to MySQL SQL Exporter
 * Cara pakai:
 * 1. Paste file ini sebagai file script baru (misal: ExportMysql.gs) di project Google Apps Script Anda.
 * 2. Jalankan fungsi: exportAllSheetsToMySqlSql()
 * 3. File `managemoney_mysql_migration.sql` otomatis tersimpan di Google Drive root Anda.
 * 4. Download file tersebut lalu jalankan/import di phpMyAdmin InfinityFree (setelah `schema.sql`).
 *
 * KEAMANAN: Script ini 100% READ-ONLY terhadap Google Sheets.
 * File SQL memakai START TRANSACTION + ON DUPLICATE KEY UPDATE agar idempotent & anti-korup.
 */

function sqlEscapeValue_(val, colName) {
  if (val === null || val === undefined || val === '') {
    const numCols = [
      'initial_balance', 'amount', 'limit_amount', 'target_amount', 'current_amount',
      'paid_amount', 'qty', 'buy_price', 'duration_days', 'referral_discount_pct',
      'referral_used_count', 'discount_pct'
    ];
    if (numCols.indexOf(colName) !== -1) return '0';
    return "''";
  }
  if (typeof val === 'number' && !isNaN(val)) {
    return String(val);
  }
  if (val instanceof Date) {
    return "'" + val.toISOString() + "'";
  }
  const s = String(val)
    .replace(/\\/g, '\\\\')
    .replace(/\u0000/g, '')
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n')
    .replace(/'/g, "\\'");
  return "'" + s + "'";
}

function exportAllSheetsToMySqlSql() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tableNames = Object.keys(SCHEMAS);
  const lines = [];
  const counts = {};

  lines.push('-- E-Management Money — Data Migration SQL (Google Sheets -> MySQL)');
  lines.push('-- Generated at: ' + new Date().toISOString());
  lines.push('SET NAMES utf8mb4;');
  lines.push('START TRANSACTION;');
  lines.push('');

  tableNames.forEach((table) => {
    const cols = SCHEMAS[table];
    const sheet = ss.getSheetByName(table);
    if (!sheet || sheet.getLastRow() <= 1) {
      counts[table] = 0;
      lines.push('-- Table `' + table + '`: 0 rows');
      return;
    }

    const values = sheet.getDataRange().getValues();
    const headers = values[0].map((h) => String(h || '').trim());
    const pkCol = (table === 'licenses' || table === 'subscription_invites' || table === 'shared_goal_invites') ? 'code' : 'id';
    let rowCount = 0;

    lines.push('-- Table `' + table + '`');
    for (let r = 1; r < values.length; r++) {
      const row = values[r];
      const rowMap = {};
      headers.forEach((h, idx) => {
        if (h) rowMap[h] = row[idx];
      });
      if (!rowMap[pkCol]) continue;

      const colSql = cols.map((c) => '`' + c + '`').join(', ');
      const valSql = cols.map((c) => sqlEscapeValue_(rowMap[c], c)).join(', ');
      const updateSql = cols
        .filter((c) => c !== pkCol)
        .map((c) => '`' + c + '` = VALUES(`' + c + '`)')
        .join(', ');

      lines.push(
        'INSERT INTO `' + table + '` (' + colSql + ') VALUES (' + valSql + ') ' +
        'ON DUPLICATE KEY UPDATE ' + updateSql + ';'
      );
      rowCount++;
    }
    counts[table] = rowCount;
    lines.push('-- End `' + table + '`: ' + rowCount + ' rows');
    lines.push('');
  });

  lines.push('COMMIT;');
  lines.push('');
  lines.push('-- Verifikasi jumlah baris (bandingkan dengan log Apps Script):');
  tableNames.forEach((table) => {
    lines.push("SELECT '" + table + "' AS tbl, COUNT(*) AS actual_rows, " + (counts[table] || 0) + " AS expected_rows FROM `" + table + "`;");
  });

  const fileName = 'managemoney_mysql_migration.sql';
  const existing = DriveApp.getFilesByName(fileName);
  while (existing.hasNext()) {
    existing.next().setTrashed(true);
  }
  const file = DriveApp.createFile(fileName, lines.join('\n'), MimeType.PLAIN_TEXT);
  Logger.log('Selesai! File SQL tersimpan di Google Drive: ' + file.getUrl());
  Logger.log('Ringkasan baris: ' + JSON.stringify(counts));
  return { url: file.getUrl(), counts: counts };
}
