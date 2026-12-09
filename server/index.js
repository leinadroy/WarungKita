require("dotenv").config({ path: require("path").join(__dirname, ".env"), quiet: true });
const path = require("path");
const fs = require("fs");
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { pool, initDb } = require("./db");

const app = express();
const PORT = Number(process.env.PORT) || 4000;
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret";
const DEFAULT_SHOP = process.env.SHOP_NAME || "Warung Ibu";

app.use(cors());
app.use(express.json());

const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const toInt = (v) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? n : 0;
};

// ---------- Auth ----------
function sign(user) {
  return jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: "30d" });
}

function publicUser(u) {
  return { id: u.id, email: u.email, full_name: u.full_name, shop_name: u.shop_name || DEFAULT_SHOP };
}

function auth(req, res, next) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : null;
  if (!token) return res.status(401).json({ error: "auth_required" });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "auth_required" });
  }
}

app.post(
  "/api/auth/register",
  wrap(async (req, res) => {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const fullName = String(req.body.full_name || "").trim() || null;
    if (!email || !password) throw new HttpError(400, "Email dan password wajib diisi.");
    if (password.length < 6) throw new HttpError(400, "Password minimal 6 karakter.");
    const [exists] = await pool.query("SELECT id FROM users WHERE email = ?", [email]);
    if (exists.length) throw new HttpError(409, "Email sudah terdaftar.");
    const hash = await bcrypt.hash(password, 10);
    const [r] = await pool.query(
      "INSERT INTO users (email, password_hash, full_name, shop_name) VALUES (?, ?, ?, ?)",
      [email, hash, fullName, DEFAULT_SHOP]
    );
    const user = { id: r.insertId, email, full_name: fullName, shop_name: DEFAULT_SHOP };
    res.json({ token: sign(user), user: publicUser(user) });
  })
);

app.post(
  "/api/auth/login",
  wrap(async (req, res) => {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const [rows] = await pool.query("SELECT * FROM users WHERE email = ?", [email]);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash)))
      throw new HttpError(401, "Email atau password salah.");
    // Kolom is_active ditambahkan oleh versi PHP (fitur admin)
    if (user.is_active === 0) throw new HttpError(403, "Akun ini dinonaktifkan. Hubungi admin.");
    res.json({ token: sign(user), user: publicUser(user) });
  })
);

app.get(
  "/api/auth/me",
  auth,
  wrap(async (req, res) => {
    const [rows] = await pool.query("SELECT * FROM users WHERE id = ?", [req.user.id]);
    if (!rows[0]) return res.status(401).json({ error: "auth_required" });
    res.json(publicUser(rows[0]));
  })
);

app.put(
  "/api/auth/me",
  auth,
  wrap(async (req, res) => {
    const shopName = String(req.body.shop_name || "").trim() || DEFAULT_SHOP;
    await pool.query("UPDATE users SET shop_name = ? WHERE id = ?", [shopName, req.user.id]);
    const [rows] = await pool.query("SELECT * FROM users WHERE id = ?", [req.user.id]);
    res.json(publicUser(rows[0]));
  })
);

// ---------- Products ----------
const productOut = (p) => ({
  id: p.id,
  name: p.name,
  price: Number(p.price),
  cost: Number(p.cost),
  stock: Number(p.stock),
  unit: p.unit,
  created_date: p.created_at,
});

function productIn(body) {
  const name = String(body.name || "").trim();
  const price = toInt(body.price);
  const cost = toInt(body.cost);
  const stock = toInt(body.stock);
  const unit = String(body.unit || "").trim() || "pcs";
  if (!name) throw new HttpError(400, "Nama barang wajib diisi.");
  if (price <= 0) throw new HttpError(400, "Harga jual harus lebih dari 0.");
  if (cost < 0 || stock < 0) throw new HttpError(400, "Modal dan stok tidak boleh negatif.");
  return { name, price, cost, stock, unit };
}

app.get(
  "/api/products",
  auth,
  wrap(async (req, res) => {
    const [rows] = await pool.query(
      "SELECT * FROM products WHERE user_id = ? ORDER BY created_at DESC, id DESC",
      [req.user.id]
    );
    res.json(rows.map(productOut));
  })
);

app.post(
  "/api/products",
  auth,
  wrap(async (req, res) => {
    const p = productIn(req.body);
    const [r] = await pool.query(
      "INSERT INTO products (user_id, name, price, cost, stock, unit) VALUES (?, ?, ?, ?, ?, ?)",
      [req.user.id, p.name, p.price, p.cost, p.stock, p.unit]
    );
    const [rows] = await pool.query("SELECT * FROM products WHERE id = ?", [r.insertId]);
    res.json(productOut(rows[0]));
  })
);

app.put(
  "/api/products/:id",
  auth,
  wrap(async (req, res) => {
    const p = productIn(req.body);
    const [r] = await pool.query(
      "UPDATE products SET name = ?, price = ?, cost = ?, stock = ?, unit = ? WHERE id = ? AND user_id = ?",
      [p.name, p.price, p.cost, p.stock, p.unit, req.params.id, req.user.id]
    );
    if (!r.affectedRows) throw new HttpError(404, "Barang tidak ditemukan.");
    const [rows] = await pool.query("SELECT * FROM products WHERE id = ?", [req.params.id]);
    res.json(productOut(rows[0]));
  })
);

app.delete(
  "/api/products/:id",
  auth,
  wrap(async (req, res) => {
    const [r] = await pool.query("DELETE FROM products WHERE id = ? AND user_id = ?", [
      req.params.id,
      req.user.id,
    ]);
    if (!r.affectedRows) throw new HttpError(404, "Barang tidak ditemukan.");
    res.json({ ok: true });
  })
);

// ---------- Sales ----------
async function loadSales(userId, where = "", params = [], limit = 200) {
  const [sales] = await pool.query(
    `SELECT * FROM sales WHERE user_id = ? ${where} ORDER BY created_at DESC, id DESC LIMIT ?`,
    [userId, ...params, limit]
  );
  if (!sales.length) return [];
  const [items] = await pool.query(
    "SELECT * FROM sale_items WHERE sale_id IN (?) ORDER BY id",
    [sales.map((s) => s.id)]
  );
  const bySale = new Map();
  for (const it of items) {
    if (!bySale.has(it.sale_id)) bySale.set(it.sale_id, []);
    bySale.get(it.sale_id).push({
      product_id: it.product_id,
      name: it.name,
      price: Number(it.price),
      cost: Number(it.cost),
      qty: Number(it.qty),
      subtotal: Number(it.subtotal),
      profit: Number(it.profit),
    });
  }
  return sales.map((s) => ({
    id: s.id,
    items: bySale.get(s.id) || [],
    total: Number(s.total),
    cost_total: Number(s.cost_total),
    profit: Number(s.profit),
    paid: Number(s.paid),
    change: Number(s.change_amount),
    created_date: s.created_at,
  }));
}

app.get(
  "/api/sales",
  auth,
  wrap(async (req, res) => {
    const limit = Math.min(Math.max(toInt(req.query.limit) || 200, 1), 1000);
    const offset = Math.max(toInt(req.query.offset), 0);
    const [sales] = await pool.query(
      "SELECT id FROM sales WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?",
      [req.user.id, limit, offset]
    );
    if (!sales.length) return res.json([]);
    res.json(await loadSales(req.user.id, "AND id IN (?)", [sales.map((s) => s.id)], limit));
  })
);

// Simpan penjualan dalam satu transaksi DB: harga & stok diambil dari server,
// stok dikunci (FOR UPDATE) supaya tidak bentrok antar perangkat.
app.post(
  "/api/sales",
  auth,
  wrap(async (req, res) => {
    const reqItems = Array.isArray(req.body.items) ? req.body.items : [];
    const qtyById = new Map();
    for (const it of reqItems) {
      const id = toInt(it.product_id);
      const qty = toInt(it.qty);
      if (id > 0 && qty > 0) qtyById.set(id, (qtyById.get(id) || 0) + qty);
    }
    if (!qtyById.size) throw new HttpError(400, "Pesanan masih kosong.");
    const paid = Math.max(toInt(req.body.paid), 0);

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [products] = await conn.query(
        "SELECT * FROM products WHERE user_id = ? AND id IN (?) FOR UPDATE",
        [req.user.id, [...qtyById.keys()]]
      );
      if (products.length !== qtyById.size)
        throw new HttpError(400, "Ada barang yang sudah tidak tersedia. Muat ulang halaman.");

      const lines = products.map((p) => {
        const qty = qtyById.get(p.id);
        if (qty > Number(p.stock))
          throw new HttpError(400, `Stok ${p.name} tidak cukup (sisa ${p.stock} ${p.unit}).`);
        const price = Number(p.price);
        const cost = Number(p.cost);
        return {
          product_id: p.id,
          name: p.name,
          price,
          cost,
          qty,
          subtotal: price * qty,
          profit: (price - cost) * qty,
        };
      });
      const total = lines.reduce((s, l) => s + l.subtotal, 0);
      const costTotal = lines.reduce((s, l) => s + l.cost * l.qty, 0);
      if (paid > 0 && paid < total) throw new HttpError(400, "Uang dibayar kurang dari total.");
      const change = paid > 0 ? paid - total : 0;

      const [r] = await conn.query(
        "INSERT INTO sales (user_id, total, cost_total, profit, paid, change_amount) VALUES (?, ?, ?, ?, ?, ?)",
        [req.user.id, total, costTotal, total - costTotal, paid, change]
      );
      await conn.query(
        "INSERT INTO sale_items (sale_id, product_id, name, price, cost, qty, subtotal, profit) VALUES ?",
        [lines.map((l) => [r.insertId, l.product_id, l.name, l.price, l.cost, l.qty, l.subtotal, l.profit])]
      );
      for (const l of lines) {
        await conn.query("UPDATE products SET stock = stock - ? WHERE id = ?", [l.qty, l.product_id]);
      }
      await conn.commit();
      const [sale] = await loadSales(req.user.id, "AND id = ?", [r.insertId], 1);
      res.json(sale);
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  })
);

// ---------- Dashboard (agregasi di server, tidak terbatas 100 transaksi) ----------
app.get(
  "/api/dashboard",
  auth,
  wrap(async (req, res) => {
    const uid = req.user.id;
    const [[today]] = await pool.query(
      `SELECT COALESCE(SUM(s.total),0) total, COALESCE(SUM(s.profit),0) profit, COUNT(*) count,
              COALESCE((SELECT SUM(i.qty) FROM sale_items i JOIN sales s2 ON s2.id = i.sale_id
                        WHERE s2.user_id = ? AND s2.created_at >= CURDATE()),0) items
         FROM sales s WHERE s.user_id = ? AND s.created_at >= CURDATE()`,
      [uid, uid]
    );
    const [daily] = await pool.query(
      `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') d, SUM(profit) profit, SUM(total) total
         FROM sales WHERE user_id = ? AND created_at >= CURDATE() - INTERVAL 6 DAY
        GROUP BY d`,
      [uid]
    );
    const [[counts]] = await pool.query(
      `SELECT (SELECT COUNT(*) FROM products WHERE user_id = ?) products,
              (SELECT COUNT(*) FROM sales WHERE user_id = ?) sales`,
      [uid, uid]
    );
    const [lowStock] = await pool.query(
      "SELECT * FROM products WHERE user_id = ? AND stock <= 5 ORDER BY stock ASC, name ASC",
      [uid]
    );
    res.json({
      today: {
        total: Number(today.total),
        profit: Number(today.profit),
        count: Number(today.count),
        items: Number(today.items),
      },
      daily: daily.map((r) => ({ date: r.d, profit: Number(r.profit), total: Number(r.total) })),
      product_count: Number(counts.products),
      sale_count: Number(counts.sales),
      low_stock: lowStock.map(productOut),
    });
  })
);

// ---------- Frontend build (mode produksi) ----------
const dist = path.join(__dirname, "..", "client", "dist");
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(dist, "index.html")));
}

app.use((err, req, res, next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: "Terjadi kesalahan di server." });
});

initDb()
  .then(() => app.listen(PORT, () => console.log(`PasarCatat API jalan di http://localhost:${PORT}`)))
  .catch((e) => {
    console.error("Gagal konek ke database:", e.message);
    process.exit(1);
  });
