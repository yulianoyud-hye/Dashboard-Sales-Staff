const txt = v => String(v ?? '').trim();
const key = v => txt(v).toLowerCase();
const num = v => Number(v) || 0;
const title = v => key(v).replace(/\b\w/g, c => c.toUpperCase());
export const storeName = v => /margonda|^depok$/i.test(txt(v)) ? 'Margonda (Depok)' : title(v).replace(/\b(gkb|bxc|hr|dec)\b/gi, x => x.toUpperCase()) || '(tanpa toko)';
const ym = v => v instanceof Date ? new Date(v.getTime() + 432e5).toISOString().slice(0, 10) : '';

export function parse(XLSX, buf) {
  const wb = XLSX.read(buf, { cellDates: true });
  const grid = re => {
    const n = wb.SheetNames.find(s => re.test(s));
    if (!n) throw new Error('Sheet tidak ditemukan: ' + re.source);
    return XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: null });
  };
  const s = grid(/data\s*(so|sales)/i), h = s[0].map(key);
  const col = (...n) => h.findIndex(x => n.includes(x));
  const c = { date: col('date'), staff: col('name spt'), store: col('store'), qty: col('qty so', 'qty trx'),
    amt: col('total net sales', 'amount trx'), brand: col('brand'), paket: col('type product'), po: col('cust po number') };
  for (const k of ['date', 'staff', 'store', 'qty', 'amt', 'brand'])
    if (c[k] < 0) throw new Error('Kolom tidak ditemukan: ' + k);
  const rows = [];
  s.slice(1).forEach((r, i) => {
    const date = ym(r[c.date]), amt = num(r[c.amt]), qty = num(r[c.qty]);
    if (!date || date < '2027-01-01' || (!amt && !qty)) return;
    rows.push({ date, amt, qty, staff: title(r[c.staff]), store: storeName(r[c.store]),
      brand: txt(r[c.brand]) || '(kosong)', type: title(r[c.brand + 1]) || '(kosong)',
      paket: txt(r[c.paket]) || '(kosong)', po: c.po >= 0 && txt(r[c.po]) ? txt(r[c.po]) : 'baris' + i });
  });
  const targets = { staff: {}, store: {} };
  let mode, months = [];
  const pics = {};
  for (const r of grid(/target/i)) {
    const a = key(r[0]);
    if (a === 'pic' || a === 'store') {
      mode = a === 'pic' ? 'staff' : 'store';
      months = r.map((v, i) => [i, ym(v).slice(0, 7)]).filter(x => x[1]);
    } else if (!a || a === 'total') mode = null;
    else if (mode) {
      const name = mode === 'store' ? storeName(r[0]) : title(r[0]);
      targets[mode][name] = Object.fromEntries(months.map(([i, m]) => [m, num(r[i])]));
      if (mode === 'store') pics[name] = title(r[1]);
    }
  }
  // Target toko yang kosong: target PIC dibagi jumlah tokonya
  for (const [n, t] of Object.entries(targets.store)) {
    const count = Object.values(pics).filter(p => p === pics[n]).length;
    for (const m in t) if (!t[m]) t[m] = Math.round((targets.staff[pics[n]]?.[m] || 0) / count);
  }
  return { rows, targets, pics };
}

// Mengembalikan 'Admin', nama staff, atau null bila login salah
export function login(user, pw, users, adminPw) {
  const name = key(user) === 'arif' ? 'arief' : key(user);
  if (name === 'admin') return adminPw && pw === adminPw ? 'Admin' : null;
  const found = Object.keys(users).find(n => key(n) === name);
  return found && users[found] && pw === users[found] ? title(found) : null;
}
// Staff hanya menerima baris miliknya, target dirinya, dan target toko yang ia pegang
export function scope({ rows, targets, pics }, who) {
  if (who === 'Admin') return { rows, targets, who };
  const own = (o, f) => Object.fromEntries(Object.entries(o).filter(([n]) => f(n)));
  return { who, rows: rows.filter(r => r.staff === who),
    targets: { staff: own(targets.staff, n => n === who), store: own(targets.store, n => pics[n] === who) } };
}
