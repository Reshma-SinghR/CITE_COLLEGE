const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
  login: (username, password) =>
    ipcRenderer.invoke("login", { u: username, p: password }),

  saveReceipt: (data) => ipcRenderer.invoke("save-receipt", data),

  getReceipts: () => ipcRenderer.invoke("get-receipts"),

  getReceiptById: (id) => ipcRenderer.invoke("get-receipt-by-id", id),

  logout: () => ipcRenderer.invoke("logout"),
});
