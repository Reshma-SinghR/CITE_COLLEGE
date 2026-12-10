const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const db = require("./db");

async function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  win.loadFile("app/login.html");
}

app.whenReady().then(async () => {
  await db.loadDB();
  createWindow();
});

// Login (DB-based)
ipcMain.handle("login", async (event, { u, p }) => {
  try {
    const rows = db.runQuery(
      "SELECT * FROM users WHERE username=? AND password=?",
      [u, p]
    );
    return rows.length > 0;
  } catch (err) {
    console.error("LOGIN ERROR:", err);
    return false;
  }
});

// Save or update receipt
ipcMain.handle("save-receipt", async (event, data) => {
  try {
    if (data._editId) {
      // update flow
      await db.updateReceipt(data._editId, data);
      return { success: true, id: data._editId, updated: true };
    } else {
      // insert flow
      const id = await db.saveReceipt(data);
      return { success: true, id, updated: false };
    }
  } catch (err) {
    console.error("DB Save Error:", err);
    return { success: false, error: err.message };
  }
});

// Get by id
ipcMain.handle("get-receipt-by-id", async (event, id) => {
  try {
    const row = await db.getReceiptById(id);
    return row || null;
  } catch (err) {
    console.error("DB getReceiptById Error:", err);
    return null;
  }
});

// Get all receipts
ipcMain.handle("get-receipts", async () => {
  try {
    return await db.getAllReceipts();
  } catch (err) {
    console.error("DB Fetch Error:", err);
    return [];
  }
});

// Logout
ipcMain.handle("logout", async (event) => {
  try {
    return { success: true };
  } catch (err) {
    console.error("LOGOUT ERROR:", err);
    return { success: false };
  }
});
