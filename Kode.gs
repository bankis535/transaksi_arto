const SPREADSHEET_ID = "ISI_ID_SPREADSHEET_ANDA_DI_SINI";

const SHEET_HARIAN = "Transaksi_Harian";
const SHEET_BULANAN = "Rekap_Bulanan";

const HEADERS_HARIAN = [
  "ID_Transaksi",
  "Timestamp",
  "Bulan",
  "Kategori",
  "Aplikasi_Asal",
  "Aplikasi_Tujuan",
  "Penjelasan",
  "Keterangan",
  "Nominal"
];

const HEADERS_BULANAN = [
  "Bulan",
  "Pemasukan",
  "Pengeluaran",
  "Selisih_Operasional",
  "Investasi_Terpisah",
  "Mutasi_Terpisah",
  "Jumlah_Transaksi",
  "Terakhir_Update"
];

const PENJELASAN_MAP = {
  "Pemasukan": "Dana baru yang menambah kas/saldo bersih (gaji, omzet, hasil jual).",
  "Pengeluaran": "Dana keluar untuk konsumsi, tagihan, atau biaya operasional.",
  "Investasi": "Alokasi dana ke aset/instrumen investasi (diakumulasi terpisah).",
  "Mutasi": "Perpindahan saldo antar rekening/e-wallet pribadi (tidak dihitung pengeluaran/pemasukan)."
};

function getDb() {
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

function ensureSheets() {
  const ss = getDb();

  let shHarian = ss.getSheetByName(SHEET_HARIAN);
  if (!shHarian) {
    shHarian = ss.insertSheet(SHEET_HARIAN);
    shHarian.appendRow(HEADERS_HARIAN);
    shHarian.setFrozenRows(1);
  }

  let shBulanan = ss.getSheetByName(SHEET_BULANAN);
  if (!shBulanan) {
    shBulanan = ss.insertSheet(SHEET_BULANAN);
    shBulanan.appendRow(HEADERS_BULANAN);
    shBulanan.setFrozenRows(1);
  }

  return { shHarian, shBulanan };
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || "getAll";
    if (action === "getAll") {
      return jsonOut({
        status: "success",
        transactions: readAllTransactions(),
        monthlySummary: readMonthlySummary()
      });
    }
    return jsonOut({ status: "error", message: "Action GET tidak dikenal." });
  } catch (err) {
    return jsonOut({ status: "error", message: err.toString() });
  }
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const action = body.action || "";

    if (action === "addTransaction") {
      const tx = insertTransaction(body);
      rebuildMonthlySheet();
      return jsonOut({
        status: "success",
        transaction: tx,
        transactions: readAllTransactions(),
        monthlySummary: readMonthlySummary()
      });
    }

    if (action === "deleteTransaction") {
      const deleted = removeTransactionById(body.id);
      rebuildMonthlySheet();
      return jsonOut({
        status: "success",
        deleted: deleted,
        transactions: readAllTransactions(),
        monthlySummary: readMonthlySummary()
      });
    }

    if (action === "syncBulk") {
      const list = Array.isArray(body.transactions) ? body.transactions : [];
      const existingIds = new Set(readAllTransactions().map(item => String(item.id)));
      list.forEach(item => {
        if (!existingIds.has(String(item.id))) {
          insertTransaction(item);
        }
      });
      rebuildMonthlySheet();
      return jsonOut({
        status: "success",
        transactions: readAllTransactions(),
        monthlySummary: readMonthlySummary()
      });
    }

    return jsonOut({ status: "error", message: "Action POST tidak dikenal: " + action });
  } catch (err) {
    return jsonOut({ status: "error", message: err.toString() });
  }
}

function insertTransaction(data) {
  const { shHarian } = ensureSheets();
  const id = String(data.id || ("TX-" + Date.now()));
  const timestamp = String(data.timestamp || new Date().toISOString().slice(0, 16));
  const bulan = timestamp.slice(0, 7);
  const type = String(data.type || "Pengeluaran").trim();
  const fromApp = String(data.fromApp || "").trim();
  const toApp = String(data.toApp || "").trim();
  const explanation = PENJELASAN_MAP[type] || "-";
  const note = String(data.note || "").trim();
  const amount = Number(data.amount || 0);

  shHarian.appendRow([
    id,
    timestamp,
    bulan,
    type,
    fromApp,
    toApp,
    explanation,
    note,
    amount
  ]);

  return { id, timestamp, bulan, type, fromApp, toApp, explanation, note, amount };
}

function removeTransactionById(id) {
  const { shHarian } = ensureSheets();
  const values = shHarian.getDataRange().getValues();
  for (let i = values.length - 1; i >= 1; i--) {
    if (String(values[i][0]) === String(id)) {
      shHarian.deleteRow(i + 1);
      return true;
    }
  }
  return false;
}

function readAllTransactions() {
  const { shHarian } = ensureSheets();
  const values = shHarian.getDataRange().getValues();
  if (values.length <= 1) return [];

  const list = [];
  for (let i = 1; i < values.length; i++) {
    const r = values[i];
    if (!r[0]) continue;
    list.push({
      id: String(r[0]),
      timestamp: String(r[1]),
      bulan: String(r[2]),
      type: String(r[3]),
      fromApp: String(r[4] || ""),
      toApp: String(r[5] || ""),
      explanation: String(r[6] || ""),
      note: String(r[7] || ""),
      amount: Number(r[8] || 0)
    });
  }

  list.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  return list;
}

function rebuildMonthlySheet() {
  const { shBulanan } = ensureSheets();
  const txs = readAllTransactions();
  const map = {};

  txs.forEach(tx => {
    const m = (tx.timestamp || "").slice(0, 7) || "Tanpa-Bulan";
    if (!map[m]) {
      map[m] = {
        bulan: m,
        Pemasukan: 0,
        Pengeluaran: 0,
        Investasi: 0,
        Mutasi: 0,
        count: 0
      };
    }
    if (map[m][tx.type] !== undefined) {
      map[m][tx.type] += Number(tx.amount || 0);
    }
    map[m].count += 1;
  });

  shBulanan.clearContents();
  shBulanan.appendRow(HEADERS_BULANAN);

  const months = Object.keys(map).sort().reverse();
  const nowStr = Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyy-MM-dd HH:mm:ss");

  months.forEach(m => {
    const row = map[m];
    const selisih = row.Pemasukan - row.Pengeluaran;
    shBulanan.appendRow([
      row.bulan,
      row.Pemasukan,
      row.Pengeluaran,
      selisih,
      row.Investasi,
      row.Mutasi,
      row.count,
      nowStr
    ]);
  });
}

function readMonthlySummary() {
  const { shBulanan } = ensureSheets();
  const values = shBulanan.getDataRange().getValues();
  if (values.length <= 1) return [];

  const list = [];
  for (let i = 1; i < values.length; i++) {
    const r = values[i];
    if (!r[0]) continue;
    list.push({
      bulan: String(r[0]),
      pemasukan: Number(r[1] || 0),
      pengeluaran: Number(r[2] || 0),
      selisih: Number(r[3] || 0),
      investasi: Number(r[4] || 0),
      mutasi: Number(r[5] || 0),
      count: Number(r[6] || 0),
      updatedAt: String(r[7] || "")
    });
  }
  return list;
}
