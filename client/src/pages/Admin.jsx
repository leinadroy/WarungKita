import { useEffect, useState } from "react";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { Plus, Search, ShieldCheck, KeyRound, Trash2, UserCheck, UserX, ChevronDown, ChevronUp } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth.jsx";
import { rupiah, cn } from "../lib/format";
import Dialog, { Input, Label } from "../components/Dialog.jsx";

const EMPTY_NEW = { email: "", password: "", full_name: "", shop_name: "", role: "user" };

function Stat({ label, value, tone = "stone" }) {
  const tones = {
    stone: "bg-white border-stone-100 text-stone-800",
    amber: "bg-amber-50 border-amber-100 text-amber-700",
    emerald: "bg-emerald-50 border-emerald-100 text-emerald-700",
  };
  return (
    <div className={cn("rounded-2xl border p-3 shadow-sm", tones[tone])}>
      <p className="text-xs opacity-70">{label}</p>
      <p className="text-lg font-bold mt-0.5 truncate">{value}</p>
    </div>
  );
}

function Badge({ children, tone }) {
  const tones = {
    admin: "bg-amber-100 text-amber-700",
    user: "bg-stone-100 text-stone-600",
    off: "bg-red-100 text-red-600",
    me: "bg-emerald-100 text-emerald-700",
  };
  return <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-semibold", tones[tone])}>{children}</span>;
}

export default function Admin() {
  const { user: me } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const [newOpen, setNewOpen] = useState(false);
  const [newForm, setNewForm] = useState(EMPTY_NEW);
  const [pwTarget, setPwTarget] = useState(null);
  const [pwValue, setPwValue] = useState("");
  const [delTarget, setDelTarget] = useState(null);
  const [delConfirm, setDelConfirm] = useState("");
  const [dialogError, setDialogError] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    try {
      setData(await api.admin.users());
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function update(u, changes) {
    setBusyId(u.id);
    setError("");
    try {
      await api.admin.updateUser(u.id, changes);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  }

  async function runDialog(fn, close) {
    setSaving(true);
    setDialogError("");
    try {
      await fn();
      close();
      await load();
    } catch (e) {
      setDialogError(e.message);
    } finally {
      setSaving(false);
    }
  }

  const users = (data?.users || []).filter((u) =>
    [u.email, u.full_name, u.shop_name].some((v) => (v || "").toLowerCase().includes(query.toLowerCase()))
  );
  const s = data?.summary;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-800">Kelola Akun</h1>
          <p className="text-xs text-stone-500">Khusus admin</p>
        </div>
        <button
          onClick={() => {
            setNewForm(EMPTY_NEW);
            setDialogError("");
            setNewOpen(true);
          }}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 text-white font-semibold text-sm shadow-sm active:scale-95 transition"
        >
          <Plus className="w-4 h-4" /> Tambah
        </button>
      </div>

      {s && (
        <div className="grid grid-cols-2 gap-2.5">
          <Stat label="Total akun" value={`${s.user_count} akun`} />
          <Stat label="Aktif / Admin" value={`${s.active_count} / ${s.admin_count}`} />
          <Stat label="Semua transaksi" value={`${s.sale_count} kali`} tone="amber" />
          <Stat label="Omzet semua toko" value={rupiah(s.revenue)} tone="emerald" />
        </div>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari email, nama, toko..." className="pl-9 rounded-xl h-10 bg-white" />
      </div>

      {error && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-3 py-2">{error}</p>}

      {loading ? (
        <p className="text-stone-500 text-center py-10">Memuat...</p>
      ) : users.length === 0 ? (
        <p className="text-stone-400 text-center py-10">Akun tidak ditemukan.</p>
      ) : (
        <ul className="space-y-2.5">
          {users.map((u) => {
            const open = openId === u.id;
            const isMe = u.id === me?.id;
            const busy = busyId === u.id;
            return (
              <li key={u.id} className={cn("rounded-2xl bg-white border shadow-sm overflow-hidden", u.is_active ? "border-stone-100" : "border-red-100 opacity-75")}>
                <button onClick={() => setOpenId(open ? null : u.id)} className="w-full flex items-center gap-3 p-3.5 text-left">
                  <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0", u.role === "admin" ? "bg-amber-100 text-amber-700" : "bg-stone-100 text-stone-500")}>
                    {(u.full_name || u.email).slice(0, 1).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="font-semibold text-stone-800 text-sm truncate">{u.full_name || u.email}</p>
                      {u.role === "admin" && <Badge tone="admin">ADMIN</Badge>}
                      {!u.is_active && <Badge tone="off">NONAKTIF</Badge>}
                      {isMe && <Badge tone="me">ANDA</Badge>}
                    </div>
                    <p className="text-xs text-stone-500 truncate">{u.email}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-stone-800">{rupiah(u.revenue)}</p>
                    <p className="text-[11px] text-stone-400">{u.sale_count} transaksi</p>
                  </div>
                  {open ? <ChevronUp className="w-4 h-4 text-stone-400" /> : <ChevronDown className="w-4 h-4 text-stone-400" />}
                </button>

                {open && (
                  <div className="px-3.5 pb-3.5 pt-2 border-t border-stone-50 space-y-3">
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-stone-600">
                      <span className="text-stone-400">Toko</span>
                      <span className="text-right truncate">{u.shop_name || "-"}</span>
                      <span className="text-stone-400">Barang</span>
                      <span className="text-right">{u.product_count}</span>
                      <span className="text-stone-400">Laba total</span>
                      <span className="text-right text-emerald-600 font-medium">{rupiah(u.profit)}</span>
                      <span className="text-stone-400">Transaksi terakhir</span>
                      <span className="text-right">
                        {u.last_sale_date ? format(new Date(u.last_sale_date), "d MMM yyyy, HH:mm", { locale: localeId }) : "-"}
                      </span>
                      <span className="text-stone-400">Terdaftar</span>
                      <span className="text-right">{format(new Date(u.created_date), "d MMM yyyy", { locale: localeId })}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        disabled={busy || isMe}
                        onClick={() => update(u, { role: u.role === "admin" ? "user" : "admin" })}
                        className="flex items-center justify-center gap-1.5 py-2 rounded-xl border border-stone-200 text-stone-600 text-xs font-semibold active:scale-95 transition disabled:opacity-40"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        {u.role === "admin" ? "Cabut admin" : "Jadikan admin"}
                      </button>
                      <button
                        disabled={busy || isMe}
                        onClick={() => {
                          if (!u.is_active || confirm(`Nonaktifkan ${u.email}? Akun ini tidak akan bisa login.`)) update(u, { is_active: !u.is_active });
                        }}
                        className={cn(
                          "flex items-center justify-center gap-1.5 py-2 rounded-xl border text-xs font-semibold active:scale-95 transition disabled:opacity-40",
                          u.is_active ? "border-red-200 text-red-500" : "border-emerald-200 text-emerald-600"
                        )}
                      >
                        {u.is_active ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                        {u.is_active ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                      <button
                        disabled={busy}
                        onClick={() => {
                          setPwTarget(u);
                          setPwValue("");
                          setDialogError("");
                        }}
                        className="flex items-center justify-center gap-1.5 py-2 rounded-xl border border-stone-200 text-stone-600 text-xs font-semibold active:scale-95 transition disabled:opacity-40"
                      >
                        <KeyRound className="w-4 h-4" /> Reset password
                      </button>
                      <button
                        disabled={busy || isMe}
                        onClick={() => {
                          setDelTarget(u);
                          setDelConfirm("");
                          setDialogError("");
                        }}
                        className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-red-50 text-red-600 text-xs font-semibold active:scale-95 transition disabled:opacity-40"
                      >
                        <Trash2 className="w-4 h-4" /> Hapus akun
                      </button>
                    </div>
                    {isMe && <p className="text-[11px] text-stone-400">Akun Anda sendiri tidak bisa dicabut adminnya, dinonaktifkan, atau dihapus.</p>}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {/* Tambah akun */}
      <Dialog open={newOpen} onClose={() => setNewOpen(false)} title="Tambah Akun">
        <div className="space-y-4">
          {dialogError && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{dialogError}</p>}
          <div className="space-y-1.5">
            <Label htmlFor="nemail">Email</Label>
            <Input id="nemail" type="email" value={newForm.email} onChange={(e) => setNewForm({ ...newForm, email: e.target.value })} placeholder="kasir@contoh.com" autoFocus />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="npass">Password</Label>
            <Input id="npass" type="text" value={newForm.password} onChange={(e) => setNewForm({ ...newForm, password: e.target.value })} placeholder="Minimal 8 karakter" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="nname">Nama</Label>
              <Input id="nname" value={newForm.full_name} onChange={(e) => setNewForm({ ...newForm, full_name: e.target.value })} placeholder="Opsional" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="nshop">Nama Toko</Label>
              <Input id="nshop" value={newForm.shop_name} onChange={(e) => setNewForm({ ...newForm, shop_name: e.target.value })} placeholder="Warung Ibu" />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-stone-700">
            <input type="checkbox" checked={newForm.role === "admin"} onChange={(e) => setNewForm({ ...newForm, role: e.target.checked ? "admin" : "user" })} className="w-4 h-4 accent-amber-500" />
            Jadikan admin
          </label>
          <div className="flex gap-2 pt-2">
            <button onClick={() => setNewOpen(false)} className="flex-1 py-2.5 rounded-xl border border-stone-200 text-stone-600 font-semibold text-sm">
              Batal
            </button>
            <button
              disabled={saving}
              onClick={() => runDialog(() => api.admin.createUser(newForm), () => setNewOpen(false))}
              className="flex-1 py-2.5 rounded-xl bg-amber-500 text-white font-semibold text-sm disabled:opacity-50"
            >
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </div>
      </Dialog>

      {/* Reset password */}
      <Dialog open={!!pwTarget} onClose={() => setPwTarget(null)} title="Reset Password">
        <div className="space-y-4">
          <p className="text-sm text-stone-500">
            Atur password baru untuk <span className="font-semibold text-stone-700">{pwTarget?.email}</span>, lalu berikan ke pemilik akun.
            Akun ini akan otomatis keluar dari semua perangkat.
          </p>
          {dialogError && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{dialogError}</p>}
          <div className="space-y-1.5">
            <Label htmlFor="npw">Password baru</Label>
            <Input id="npw" type="text" value={pwValue} onChange={(e) => setPwValue(e.target.value)} placeholder="Minimal 8 karakter" autoFocus />
          </div>
          <div className="flex gap-2 pt-2">
            <button onClick={() => setPwTarget(null)} className="flex-1 py-2.5 rounded-xl border border-stone-200 text-stone-600 font-semibold text-sm">
              Batal
            </button>
            <button
              disabled={saving}
              onClick={() => runDialog(() => api.admin.resetPassword(pwTarget.id, pwValue), () => setPwTarget(null))}
              className="flex-1 py-2.5 rounded-xl bg-stone-900 text-white font-semibold text-sm disabled:opacity-50"
            >
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </div>
      </Dialog>

      {/* Hapus akun */}
      <Dialog open={!!delTarget} onClose={() => setDelTarget(null)} title="Hapus Akun">
        <div className="space-y-4">
          <p className="text-sm text-stone-600">
            Akun <span className="font-semibold">{delTarget?.email}</span> beserta{" "}
            <span className="font-semibold text-red-600">
              {delTarget?.product_count} barang dan {delTarget?.sale_count} transaksi
            </span>{" "}
            akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.
          </p>
          <p className="text-xs text-stone-500">Jika hanya ingin memblokir login, gunakan Nonaktifkan.</p>
          {dialogError && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{dialogError}</p>}
          <div className="space-y-1.5">
            <Label htmlFor="delc">Ketik email akun untuk konfirmasi</Label>
            <Input id="delc" value={delConfirm} onChange={(e) => setDelConfirm(e.target.value)} placeholder={delTarget?.email} />
          </div>
          <div className="flex gap-2 pt-2">
            <button onClick={() => setDelTarget(null)} className="flex-1 py-2.5 rounded-xl border border-stone-200 text-stone-600 font-semibold text-sm">
              Batal
            </button>
            <button
              disabled={saving || delConfirm.trim().toLowerCase() !== delTarget?.email}
              onClick={() => runDialog(() => api.admin.deleteUser(delTarget.id), () => setDelTarget(null))}
              className="flex-1 py-2.5 rounded-xl bg-red-500 text-white font-semibold text-sm disabled:opacity-40"
            >
              {saving ? "Menghapus..." : "Hapus"}
            </button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
