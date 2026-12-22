import * as SQLite from "expo-sqlite";

const db = SQLite.openDatabaseSync("trackly_v2.db"); 

export function initVaultTables() {
  db.execSync(`
    CREATE TABLE IF NOT EXISTS vaults (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      balance REAL NOT NULL DEFAULT 0,
      target_amount REAL DEFAULT 0,
      icon TEXT DEFAULT 'shield-checkmark-outline',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS vault_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vault_id INTEGER NOT NULL,
      account_id INTEGER,
      account_name TEXT,
      type TEXT NOT NULL, -- 'vault_in' | 'vault_deposit' | 'vault_out'
      amount REAL NOT NULL,
      note TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );
  `);

  // Seed default Main Vault if table is empty
  const existing = db.getFirstSync("SELECT COUNT(*) as count FROM vaults");
  if (!existing || existing.count === 0) {
    db.runSync(
      "INSERT INTO vaults (name, balance, target_amount, icon) VALUES (?, ?, ?, ?)",
      ["Emergency Vault", 0, 50000, "shield-checkmark-outline"]
    );
  }
}

export function getAllVaults() {
  initVaultTables();
  return db.getAllSync("SELECT * FROM vaults ORDER BY id ASC");
}

export function getTotalVaultBalance() {
  initVaultTables();
  const row = db.getFirstSync("SELECT COALESCE(SUM(balance), 0) as total FROM vaults");
  return row?.total || 0;
}

export function getIncludeVaultInNetBalance() {
  initVaultTables();
  const row = db.getFirstSync(
    "SELECT value FROM app_settings WHERE key = 'include_vault_in_net'"
  );
  return row?.value === "1";
}

export function setIncludeVaultInNetBalance(include) {
  initVaultTables();
  db.runSync(
    "INSERT OR REPLACE INTO app_settings (key, value) VALUES ('include_vault_in_net', ?)",
    [include ? "1" : "0"]
  );
}

export function createVault(name, targetAmount = 0, icon = "shield-checkmark-outline") {
  initVaultTables();
  db.runSync(
    "INSERT INTO vaults (name, balance, target_amount, icon) VALUES (?, 0, ?, ?)",
    [name.trim(), Number(targetAmount) || 0, icon]
  );
}

export function getVaultTransactions(limit = 50) {
  initVaultTables();
  return db.getAllSync(
    `SELECT vt.*, v.name as vault_name
     FROM vault_transactions vt
     LEFT JOIN vaults v ON vt.vault_id = v.id
     ORDER BY vt.id DESC
     LIMIT ?`,
    [limit]
  );
}

/**
 * Stash money into a vault:
 * - sourceAccount = null -> Direct Cash Stash (does not deduct from any wallet or net balance)
 * - sourceAccount = { id, name, balance } -> Transfers from wallet to vault
 */
export function depositToVault({ vaultId, amount, sourceAccount = null, note = "" }) {
  initVaultTables();
  const numericAmount = parseFloat(amount);
  if (!vaultId || !Number.isFinite(numericAmount) || numericAmount <= 0) {
    throw new Error("Invalid deposit amount.");
  }

  db.withTransactionSync(() => {
    if (sourceAccount) {
      const currentAcc = db.getFirstSync(
        "SELECT id, name, balance FROM accounts WHERE id = ?",
        [sourceAccount.id]
      );
      if (!currentAcc || Number(currentAcc.balance) < numericAmount) {
        throw new Error("Insufficient balance in selected wallet.");
      }

      db.runSync("UPDATE accounts SET balance = balance - ? WHERE id = ?", [
        numericAmount,
        sourceAccount.id,
      ]);
      db.runSync("UPDATE vaults SET balance = balance + ? WHERE id = ?", [
        numericAmount,
        vaultId,
      ]);
      db.runSync(
        `INSERT INTO vault_transactions (vault_id, account_id, account_name, type, amount, note)
         VALUES (?, ?, ?, 'vault_in', ?, ?)`,
        [
          vaultId,
          sourceAccount.id,
          sourceAccount.name,
          numericAmount,
          note.trim() || `Transferred from ${sourceAccount.name}`,
        ]
      );
    } else {
      // Direct Cash Stash (outside main net balance)
      db.runSync("UPDATE vaults SET balance = balance + ? WHERE id = ?", [
        numericAmount,
        vaultId,
      ]);
      db.runSync(
        `INSERT INTO vault_transactions (vault_id, account_id, account_name, type, amount, note)
         VALUES (?, NULL, 'Direct Cash', 'vault_deposit', ?, ?)`,
        [vaultId, numericAmount, note.trim() || "Direct cash stash"]
      );
    }
  });
}

/**
 * Withdraw / Transfer from a vault back into a spending wallet
 */
export function transferFromVaultToAccount({ vaultId, targetAccount, amount, note = "" }) {
  initVaultTables();
  const numericAmount = parseFloat(amount);
  if (!vaultId || !targetAccount || !Number.isFinite(numericAmount) || numericAmount <= 0) {
    throw new Error("Invalid transfer details.");
  }

  db.withTransactionSync(() => {
    const currentVault = db.getFirstSync(
      "SELECT id, name, balance FROM vaults WHERE id = ?",
      [vaultId]
    );
    if (!currentVault || Number(currentVault.balance) < numericAmount) {
      throw new Error("Insufficient balance in vault.");
    }

    db.runSync("UPDATE vaults SET balance = balance - ? WHERE id = ?", [
      numericAmount,
      vaultId,
    ]);
    db.runSync("UPDATE accounts SET balance = balance + ? WHERE id = ?", [
      numericAmount,
      targetAccount.id,
    ]);
    db.runSync(
      `INSERT INTO vault_transactions (vault_id, account_id, account_name, type, amount, note)
       VALUES (?, ?, ?, 'vault_out', ?, ?)`,
      [
        vaultId,
        targetAccount.id,
        targetAccount.name,
        numericAmount,
        note.trim() || `Transferred to ${targetAccount.name}`,
      ]
    );
  });
}


export function updateVault(id, name, targetAmount = 0) {
  initVaultTables();
  db.runSync(
    "UPDATE vaults SET name = ?, target_amount = ? WHERE id = ?",
    [name.trim(), Number(targetAmount) || 0, id]
  );
}

export function deleteVault(id) {
  initVaultTables();
  const vault = db.getFirstSync("SELECT balance FROM vaults WHERE id = ?", [id]);
  if (vault && Number(vault.balance) > 0) {
    throw new Error("Transfer all funds out of this vault before deleting it.");
  }
  db.withTransactionSync(() => {
    db.runSync("DELETE FROM vault_transactions WHERE vault_id = ?", [id]);
    db.runSync("DELETE FROM vaults WHERE id = ?", [id]);
  });
}
