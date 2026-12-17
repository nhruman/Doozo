
const { DatabaseSync } = require("node:sqlite");
const path = require("path");
const fs = require("fs");

// ========================================
// Database Folder
// ========================================

const dataDir = path.join(__dirname, "..", "data");

fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, "products.db");

// ========================================
// SQLite Connection
// ========================================

const db = new DatabaseSync(dbPath);

db.exec("PRAGMA foreign_keys = ON;");

// ========================================
// Helper: Add Column If Not Exists
// ========================================

function ensureColumn(tableName, columnName, definition) {
    const columns = db.prepare(
        `PRAGMA table_info(${tableName})`
    ).all();

    const exists = columns.some(
        column => column.name === columnName
    );

    if (!exists) {
        db.exec(`
            ALTER TABLE ${tableName}
            ADD COLUMN ${columnName} ${definition}
        `);

        console.log(`${columnName} column added to ${tableName}`);
    }
}

// ========================================
// 1. Products Table
// ========================================

db.exec(`
    CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT,
        title TEXT NOT NULL,
        description TEXT,
        price INTEGER NOT NULL DEFAULT 0,
        category TEXT NOT NULL,
        condition TEXT,
        location TEXT,
        postal_code TEXT,
        prefecture TEXT,
        city TEXT,
        image_url TEXT,
        status TEXT NOT NULL DEFAULT 'active',
        sold_to TEXT,
        sold_at TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
`);

// ========================================
// 2. Migration for Existing Products
// ========================================

ensureColumn("products", "user_id", "TEXT");
ensureColumn("products", "postal_code", "TEXT");
ensureColumn("products", "prefecture", "TEXT");
ensureColumn("products", "city", "TEXT");
ensureColumn("products", "status", "TEXT NOT NULL DEFAULT 'active'");
ensureColumn("products", "sold_to", "TEXT");
ensureColumn("products", "sold_at", "TEXT");

// ========================================
// 3. Product Images Table
// ========================================

db.exec(`
    CREATE TABLE IF NOT EXISTS product_images (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL,
        image_url TEXT NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (product_id)
            REFERENCES products(id)
            ON DELETE CASCADE
    );
`);

// ========================================
// 4. Product Bids Table
// ========================================

db.exec(`
    CREATE TABLE IF NOT EXISTS product_bids (
        id INTEGER PRIMARY KEY AUTOINCREMENT,

        product_id INTEGER NOT NULL,
        buyer_id TEXT NOT NULL,

        amount INTEGER NOT NULL,
        message TEXT,

        status TEXT NOT NULL DEFAULT 'pending',

        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (product_id)
            REFERENCES products(id)
            ON DELETE CASCADE,

        UNIQUE (product_id, buyer_id)
    );
`);

// ========================================
// 5. Notifications Table
// ========================================

db.exec(`
    CREATE TABLE IF NOT EXISTS notifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,

        user_id TEXT NOT NULL,

        product_id INTEGER,
        bid_id INTEGER,

        type TEXT NOT NULL,
        message TEXT NOT NULL,

        is_read INTEGER NOT NULL DEFAULT 0,

        created_at TEXT DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (product_id)
            REFERENCES products(id)
            ON DELETE SET NULL,

        FOREIGN KEY (bid_id)
            REFERENCES product_bids(id)
            ON DELETE SET NULL
    );
`);

// ========================================
// 6. Database Indexes
// ========================================

db.exec(`
    CREATE INDEX IF NOT EXISTS idx_products_status
    ON products(status);

    CREATE INDEX IF NOT EXISTS idx_products_user
    ON products(user_id);

    CREATE INDEX IF NOT EXISTS idx_bids_product
    ON product_bids(product_id);

    CREATE INDEX IF NOT EXISTS idx_bids_buyer
    ON product_bids(buyer_id);

    CREATE INDEX IF NOT EXISTS idx_bids_status
    ON product_bids(status);

    CREATE INDEX IF NOT EXISTS idx_notifications_user
    ON notifications(user_id);
`);

// ========================================
// 7. Ready
// ========================================

console.log("================================");
console.log("SQLite Database Connected!");
console.log("Products Table Ready!");
console.log("Product Images Table Ready!");
console.log("Product Bids Table Ready!");
console.log("Notifications Table Ready!");
console.log("Database Migration Completed!");
console.log("================================");

// ========================================
// Export Database
// ========================================

module.exports = db;
