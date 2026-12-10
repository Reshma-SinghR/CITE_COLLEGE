// ---------------------------
// ✅ SAFE UI HELPERS (Fixes Electron Focus Freeze)
// ---------------------------

function showToast(message, type = "success") {
  const container = document.getElementById("toast-container");
  if (!container) return; // Should be in HTML

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${message}</span>`;

  // Close on click
  toast.onclick = () => { toast.remove(); };

  container.appendChild(toast);

  // Auto remove after 3s
  setTimeout(() => {
    toast.style.animation = "fadeOut 0.3s forwards";
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

function showConfirm(message, onConfirm) {
  // Create Modal Overlay
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";

  const box = document.createElement("div");
  box.className = "confirm-box";

  box.innerHTML = `
    <div class="confirm-title">Confirm Action</div>
    <div class="confirm-text">${message}</div>
    <div class="confirm-actions">
      <button class="btn-confirm btn-cancel" id="m-cancel">Cancel</button>
      <button class="btn-confirm btn-ok" id="m-ok">Yes, Proceed</button>
    </div>
  `;

  overlay.appendChild(box);
  document.body.appendChild(overlay);

  // Focus the OK button safely
  setTimeout(() => document.getElementById("m-ok").focus(), 50);

  // Handlers
  document.getElementById("m-cancel").onclick = () => {
    overlay.remove();
    // Return focus to body to reset state
    window.focus();
  };

  document.getElementById("m-ok").onclick = () => {
    overlay.remove();
    window.focus();
    onConfirm();
  };
}

// ---------------------------
// LOGIN (via Electron IPC)
// ---------------------------
async function handleLogin(e) {
  e.preventDefault();
  const u = document.getElementById("username").value.trim();
  const p = document.getElementById("password").value.trim();

  // Trigger sloth animation
  const sloth = document.getElementById("sloth");
  if (sloth) {
    sloth.classList.add("cover");
  }

  const success = await window.api.login(u, p);

  if (success) {
    window.location.href = "form.html";
  } else {
    // Remove animation on failure
    if (sloth) {
      sloth.classList.remove("cover");
    }

    // ✅ Use Toast instead of Alert (Fixes freeze)
    showToast("Invalid credentials. Please try again.", "error");

    // Clear and Refocus
    setTimeout(() => {
      document.getElementById("username").value = "";
      document.getElementById("password").value = "";
      document.getElementById("username").focus();
    }, 100);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const loginForm = document.getElementById("loginForm");

  if (loginForm) {
    loginForm.addEventListener("submit", handleLogin);
  }
});

// ---------------------------
// LOGOUT
// ---------------------------
document.addEventListener("DOMContentLoaded", () => {
  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      const res = await window.api.logout();
      if (res && res.success) {
        localStorage.clear();
        window.location.href = "login.html";
      }
    });
  }
});

// ---------------------------
// FORM PAGE — load edit data, save + preview
// ---------------------------
document.addEventListener("DOMContentLoaded", () => {
  if (!document.getElementById("receiptForm")) return; // not on form page

  const btnPreview = document.getElementById("btnPreview");
  const btnClear = document.getElementById("btnClear");
  const btnSaveDB = document.getElementById("btnSaveDB"); // if present

  // If edit mode: load record from DB
  const editId = localStorage.getItem("edit_id");
  if (editId) {
    (async () => {
      const record = await window.api.getReceiptById(Number(editId));
      if (record) {
        // map DB columns to form fields
        document.getElementById("receipt_no").value = record.receipt_no || "";
        document.getElementById("date").value = record.date || "";
        document.getElementById("student_name").value =
          record.student_name || "";
        document.getElementById("admin_no").value = record.admin_no || "";
        document.getElementById("class_div").value = record.class_div || "";
        document.getElementById("tuition_fee").value = record.tuition_fee || 0;
        document.getElementById("bus_fee").value = record.bus_fee || 0;
        document.getElementById("cca_fee").value = record.cca_fee || 0;
        document.getElementById("notes").value = record.notes || "";
      }
    })();
  }

  btnPreview.addEventListener("click", async () => {
    const data = {
      receipt_no:
        document.getElementById("receipt_no").value ||
        "R-" + Date.now().toString().slice(-6),
      date: document.getElementById("date").value,
      student_name: document.getElementById("student_name").value,
      admin_no: document.getElementById("admin_no").value,
      class_div: document.getElementById("class_div").value,
      tuition_fee: parseFloat(
        document.getElementById("tuition_fee").value || 0
      ),
      bus_fee: parseFloat(document.getElementById("bus_fee").value || 0),
      cca_fee: parseFloat(document.getElementById("cca_fee").value || 0),
      notes: document.getElementById("notes").value,
    };

    data.total = (data.tuition_fee + data.bus_fee + data.cca_fee).toFixed(2);

    // If editing, attach edit id
    const currentEditId = localStorage.getItem("edit_id");
    if (currentEditId) data._editId = Number(currentEditId);

    // Save or update in DB; receive id
    const res = await window.api.saveReceipt(data);
    if (!res || !res.success) {
      showToast("❌ Failed to save receipt.", "error");
      return;
    }

    // take returned id (insert or update)
    const savedId = res.id;
    // store for preview & possible editing again
    localStorage.setItem(
      "receipt_preview",
      JSON.stringify({ ...data, id: savedId })
    );
    // also ensure edit_id stored so editing goes back to update
    localStorage.setItem("edit_id", savedId.toString());

    // go to preview
    window.location.href = "preview.html";
  });

  btnClear.addEventListener("click", () => {
    // ✅ REPLACE CONFIRM WITH MODAL
    showConfirm("Are you sure you want to clear the form?", () => {
      document.getElementById("receiptForm").reset();
      localStorage.removeItem("edit_id");
      showToast("Form cleared.");
    });
  });

  if (btnSaveDB) {
    btnSaveDB.addEventListener("click", async () => {
      // same as preview save but without redirect
      const data = {
        receipt_no: document.getElementById("receipt_no").value,
        date: document.getElementById("date").value,
        student_name: document.getElementById("student_name").value,
        admin_no: document.getElementById("admin_no").value,
        class_div: document.getElementById("class_div").value,
        tuition_fee: parseFloat(
          document.getElementById("tuition_fee").value || 0
        ),
        bus_fee: parseFloat(document.getElementById("bus_fee").value || 0),
        cca_fee: parseFloat(document.getElementById("cca_fee").value || 0),
        notes: document.getElementById("notes").value,
      };
      data.total = (data.tuition_fee + data.bus_fee + data.cca_fee).toFixed(2);
      const currentEditId = localStorage.getItem("edit_id");
      if (currentEditId) data._editId = Number(currentEditId);

      const res = await window.api.saveReceipt(data);
      if (res && res.success) {
        showToast("✅ Saved successfully!", "success"); // ✅ Custom Toast
        // update local edit id
        localStorage.setItem("edit_id", res.id.toString());
      } else {
        showToast("❌ Save failed. Check logs.", "error");
      }
    });
  }
});

// ---------------------------
// PREVIEW PAGE
// ---------------------------
document.addEventListener("DOMContentLoaded", () => {
  if (!document.getElementById("p_receipt_no")) return;

  const data = JSON.parse(localStorage.getItem("receipt_preview") || "{}");

  if (!data || !data.receipt_no) {
    showToast("No data available. Redirecting..."); // ✅
    setTimeout(() => { window.location.href = "form.html"; }, 1000);
    return;
  }

  document.getElementById("p_receipt_no").textContent = data.receipt_no;
  document.getElementById("p_date").textContent = data.date;
  document.getElementById("p_name").textContent = data.student_name;
  document.getElementById("p_admin_no").textContent = data.admin_no;
  document.getElementById("p_class_div").textContent = data.class_div;
  document.getElementById("p_tuition").textContent = data.tuition_fee;
  document.getElementById("p_bus").textContent = data.bus_fee;
  document.getElementById("p_cca").textContent = data.cca_fee;
  document.getElementById("p_total").textContent = data.total;
  document.getElementById("p_words").textContent = toWords(data.total);

  // Edit button: set edit_id and go back to form
  const btnEdit = document.getElementById("btnEdit");
  if (btnEdit) {
    btnEdit.addEventListener("click", () => {
      // ensure edit id exists (saved during preview save)
      if (data.id) {
        localStorage.setItem("edit_id", data.id.toString());
      }
      window.location.href = "form.html";
    });
  }

  const btnPrintPage = document.getElementById("btnPrintPage");
  if (btnPrintPage) {
    btnPrintPage.addEventListener("click", () => {
      window.location.href = "print.html";
    });
  }
});

// ---------------------------
// PRINT PAGE
// ---------------------------
document.addEventListener("DOMContentLoaded", () => {
  if (!document.getElementById("pr_receipt_no")) return;

  const data = JSON.parse(localStorage.getItem("receipt_preview") || "{}");

  if (!data.receipt_no) {
    alert("No data found for printing"); // This is fine on print page usually, but could replace
    window.location.href = "form.html";
    return;
  }

  document.getElementById("pr_receipt_no").textContent = data.receipt_no;
  document.getElementById("pr_date").textContent = data.date;
  document.getElementById("pr_name").textContent = data.student_name;
  document.getElementById("pr_admin_no").textContent = data.admin_no;
  document.getElementById("pr_class_div").textContent = data.class_div;
  document.getElementById("pr_tuition").textContent = data.tuition_fee;
  document.getElementById("pr_bus").textContent = data.bus_fee;
  document.getElementById("pr_cca").textContent = data.cca_fee;
  document.getElementById("pr_total").textContent = data.total;
  document.getElementById("pr_words").textContent = toWords(data.total);
});

// ---------------------------
// number -> words
// ---------------------------
function toWords(amountStr) {
  const n = parseFloat(amountStr);
  if (isNaN(n)) return "";

  const a = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const b = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];

  function inWords(num) {
    if (num < 20) return a[num];
    if (num < 100)
      return b[Math.floor(num / 10)] + (num % 10 ? " " + a[num % 10] : "");
    if (num < 1000)
      return a[Math.floor(num / 100)] + " Hundred " + inWords(num % 100);
    if (num < 100000)
      return (
        inWords(Math.floor(num / 1000)) + " Thousand " + inWords(num % 1000)
      );
    if (num < 10000000)
      return (
        inWords(Math.floor(num / 100000)) + " Lakh " + inWords(num % 100000)
      );
    return (
      inWords(Math.floor(num / 10000000)) + " Crore " + inWords(num % 10000000)
    );
  }
  return inWords(Math.floor(n)) + " Rupees Only";
}
