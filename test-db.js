const db = require('./db');
const assert = require('assert');
const fs = require('fs');

async function runTests() {
    console.log("Starting DB Tests...");

    try {
        // 1. Initialize DB
        console.log("1. Loading Database...");
        const database = await db.loadDB(); // db.js module exports loadDB which returns the sql.js db instance
        assert(database, "Database should be initialized");
        console.log("   PASS: Database loaded.");

        // 2. Test Login
        console.log("2. Testing Login...");
        // Insert a test user to ensure specific test capability
        db.runQuery("INSERT OR IGNORE INTO users (username, password) VALUES (?, ?)", ['test_verified_user', 'testpass']);

        // Test valid login
        const validLogin = db.runQuery("SELECT * FROM users WHERE username=? AND password=?", ['test_verified_user', 'testpass']);
        assert(validLogin.length > 0, "Login should succeed for test user");

        // Test invalid login
        const invalidLogin = db.runQuery("SELECT * FROM users WHERE username=? AND password=?", ['test_verified_user', 'wrong']);
        assert(invalidLogin.length === 0, "Login should fail for wrong password");
        console.log("   PASS: Login verification works.");

        // 3. Test Save Receipt
        console.log("3. Testing Save Receipt...");
        const newReceipt = {
            receipt_no: "TEST-VERIFY-001",
            date: "2023-10-27",
            student_name: "Test Student",
            admin_no: "TS100",
            class_div: "10-A",
            tuition_fee: 1000,
            bus_fee: 500,
            cca_fee: 100,
            total: 1600,
            notes: "Test Entry"
        };
        const insertId = await db.saveReceipt(newReceipt);
        assert(insertId, "Should return an insert ID");
        console.log(`   PASS: Receipt saved with ID: ${insertId}`);

        // 4. Test Get Receipt By ID
        console.log("4. Testing Get Receipt By ID...");
        const fetchedReceipt = await db.getReceiptById(insertId);
        assert(fetchedReceipt, "Should retrieve the receipt");
        assert.strictEqual(fetchedReceipt.student_name, "Test Student", "Student name should match");
        assert.strictEqual(fetchedReceipt.total, 1600, "Total should match");
        console.log("   PASS: Retrieved receipt data matches.");

        // 5. Test Update Receipt
        console.log("5. Testing Update Receipt...");
        const updateData = { ...newReceipt, student_name: "Test Student Updated", total: 2000 };
        const updateResult = await db.updateReceipt(insertId, updateData);
        assert(updateResult, "Update should return true");

        const updatedReceipt = await db.getReceiptById(insertId);
        assert.strictEqual(updatedReceipt.student_name, "Test Student Updated", "Updated name should match");
        assert.strictEqual(updatedReceipt.total, 2000, "Updated total should match");
        console.log("   PASS: Receipt updated successfully.");

        // 6. Test Get All Receipts
        console.log("6. Testing Get All Receipts...");
        const allReceipts = await db.getAllReceipts();
        assert(allReceipts.length >= 1, "Should have at least one receipt");
        console.log(`   PASS: Retrieved ${allReceipts.length} receipts.`);

        // Cleanup
        db.runQuery("DELETE FROM users WHERE username=?", ['test_verified_user']);
        db.runQuery("DELETE FROM receipts WHERE id=?", [insertId]);
        console.log("   PASS: Cleanup complete.");

        console.log("\nAll Backend Tests Passed Successfully! ✅");

    } catch (err) {
        console.error("\n❌ TEST FAILED:", err);
        process.exit(1);
    }
}

runTests();
