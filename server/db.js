require("dotenv").config({ path: require("path").join(__dirname, ".env"), quiet: true });
const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");

const config = {
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
};
const DB_NAME = process.env.DB_NAME || "pasarcatat";

const pool = mysql.createPool({
  ...config,
  database: DB_NAME,
  connectionLimit: 10,
  dateStrings: false,
  supportBigNumbers: true,
  bigNumberStrings: false,
});

// Buat database + tabel jika belum ada (aman dijalankan berulang)
async function initDb() {
  const conn = await mysql.createConnection({ ...config, multipleStatements: true });
  try {
    try {
      await conn.query(
        `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
      );
    } catch (e) {
      // Shared hosting (cPanel) biasanya melarang CREATE DATABASE; database dibuat lewat panel
      console.warn(`Lewati CREATE DATABASE (${e.code}). Pastikan database "${DB_NAME}" sudah dibuat.`);
    }
    await conn.query(`USE \`${DB_NAME}\``);
    await conn.query(fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8"));
  } finally {
    await conn.end();
  }
}

module.exports = { pool, initDb, DB_NAME };

if (require.main === module) {
  initDb()
    .then(() => {
      console.log(`Database "${DB_NAME}" siap.`);
      process.exit(0);
    })
    .catch((e) => {
      console.error("Gagal inisialisasi database:", e.message);
      process.exit(1);
    });
}
