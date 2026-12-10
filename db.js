const fs = require("fs");
const path = require("path");
const initSqlJs = require("sql.js");

let db;
const DB_FILE = path.join(__dirname, "careertech.db");

async function loadDB() {
  const SQL = await initSqlJs({
    locateFile: (file) => `node_modules/sql.js/dist/${file}`,
  });

  if (fs.existsSync(DB_FILE)) {
    const fileBuffer = fs.readFileSync(DB_FILE);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
    createTables();
    saveDB();
  }

  return db;
}

function createTables() {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE,
      password TEXT
    );

    CREATE TABLE IF NOT EXISTS receipts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      receipt_no TEXT,
      date TEXT,
      student_name TEXT,
      admin_no TEXT,
      class_div TEXT,
      tuition_fee REAL,
      bus_fee REAL,
      cca_fee REAL,
      total REAL,
      notes TEXT
    );
  `);

  db.run(`
    INSERT OR IGNORE INTO users (username, password)
    VALUES ('admin', '1');
  `);
}

function saveDB() {
  const data = db.export();
  fs.writeFileSync(DB_FILE, Buffer.from(data));
}

// Insert a new receipt and return inserted id
async function saveReceipt(data) {
  await loadDB();

  const stmt = db.prepare(`
    INSERT INTO receipts 
    (receipt_no, date, student_name, admin_no, class_div, tuition_fee, bus_fee, cca_fee, total, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run([
    data.receipt_no,
    data.date,
    data.student_name,
    data.admin_no,
    data.class_div,
    data.tuition_fee,
    data.bus_fee,
    data.cca_fee,
    data.total,
    data.notes,
  ]);

  stmt.free();

  // get last insert id
  const res = db.exec("SELECT last_insert_rowid() as id");
  const lastId =
    res && res.length && res[0].values[0][0] ? res[0].values[0][0] : null;

  saveDB();
  return lastId;
}

// Update an existing receipt by id
async function updateReceipt(id, data) {
  await loadDB();

  const stmt = db.prepare(`
    UPDATE receipts SET
      receipt_no = ?,
      date = ?,
      student_name = ?,
      admin_no = ?,
      class_div = ?,
      tuition_fee = ?,
      bus_fee = ?,
      cca_fee = ?,
      total = ?,
      notes = ?
    WHERE id = ?
  `);

  stmt.run([
    data.receipt_no,
    data.date,
    data.student_name,
    data.admin_no,
    data.class_div,
    data.tuition_fee,
    data.bus_fee,
    data.cca_fee,
    data.total,
    data.notes,
    id,
  ]);

  stmt.free();
  saveDB();
  return true;
}

// Get a single receipt as an object by id
async function getReceiptById(id) {
  await loadDB();

  const stmt = db.prepare("SELECT * FROM receipts WHERE id = ?");
  stmt.bind([id]);

  const row = stmt.step() ? stmt.getAsObject() : null;
  stmt.free();

  return row;
}

async function getAllReceipts() {
  await loadDB();
  const result = db.exec("SELECT * FROM receipts");
  return result.length ? result[0].values : [];
}

// small helper runQuery if needed
function runQuery(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);

  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

module.exports = {
  loadDB,
  saveReceipt,
  updateReceipt,
  getReceiptById,
  getAllReceipts,
  runQuery,
};
