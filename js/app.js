"use strict";
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const DB = {
  get(k, d) { try { const v = localStorage.getItem("sh_" + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem("sh_" + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
};
const mem = {};
const GARMENTS = [{ id: "shirt", name: "Shirt", icon: "👔" }, { id: "trousers", name: "Trousers", icon: "👖" }, { id: "suit", name: "2-piece Suit", icon: "🤵" }, { id: "kurta", name: "Kurta", icon: "🥻" }, { id: "blouse", name: "Blouse", icon: "👚" }, { id: "dress", name: "Dress", icon: "👗" }, { id: "sherwani", name: "Sherwani", icon: "🧥" }];
const gname = (id) => (GARMENTS.find((g) => g.id === id) || { name: id }).name;
const STAGES = ["requested", "accepted", "cutting", "stitching", "finishing", "ready", "delivered"];
const MEAS = [["chest", "Chest"], ["waist", "Waist"], ["hip", "Hip"], ["shoulder", "Shoulder"], ["sleeve", "Sleeve"], ["length", "Length"]];
const FABRIC_FEE = 400;
const today = () => new Date().toLocaleDateString();

function seed() {
  if (DB.get("seeded", false)) return;
  const T = (id, name, email, shop, city, prices) => ({ id, name, email, pass: "demo123", role: "tailor", shop, city, prices });
  DB.set("users", [
    { id: "c1", name: "Demo Customer", email: "customer@demo.com", pass: "demo123", role: "customer", meas: { chest: 96, waist: 82, hip: 98, shoulder: 44, sleeve: 62, length: 72 } },
    T("t1", "Rao", "tailor@demo.com", "Rao & Sons Tailors", "Hyderabad", { shirt: 600, trousers: 700, suit: 6500, kurta: 900, sherwani: 9000 }),
    T("t2", "Meena", "meena@demo.com", "Meena Boutique", "Vijayawada", { blouse: 500, dress: 1800, kurta: 800 }),
    T("t3", "Anwar", "anwar@demo.com", "Anwar Gents Tailoring", "Guntur", { shirt: 550, trousers: 650, suit: 6000 }),
    { id: "a1", name: "Admin", email: "admin@demo.com", pass: "demo123", role: "admin" },
  ]);
  DB.set("orders", [{ id: "o1", customerId: "c1", customerName: "Demo Customer", tailorId: "t1", garment: "shirt", fabric: "customer", price: 600, due: "2026-12-30", notes: "Slim fit, two chest pockets.", meas: { chest: 96, waist: 82, hip: 98, shoulder: 44, sleeve: 62, length: 72 }, status: "requested", review: null, timeline: [{ status: "requested", note: "Order placed", by: "Demo Customer", date: today() }] }]);
  DB.set("seeded", true);
}
const users = () => DB.get("users", []);
const orders = () => DB.get("orders", []);
const orderById = (id) => orders().find((o) => o.id === id);
const userById = (id) => users().find((u) => u.id === id);
const tailors = () => users().filter((u) => u.role === "tailor");
const me = () => { const id = DB.get("session", null); return users().find((u) => u.id === id) || null; };
const rating = (tid) => { const r = orders().filter((o) => o.tailorId === tid && o.review).map((o) => o.review.rating); return r.length ? { avg: (r.reduce((a, b) => a + b, 0) / r.length).toFixed(1), n: r.length } : null; };
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2200); }
function go(path) { location.hash = "#" + path; }
const saveOrder = (id, fn) => DB.set("orders", orders().map((o) => (o.id === id ? fn(o) : o)));
const addStep = (o, status, note, by) => ({ ...o, status, timeline: [...o.timeline, { status, note, by, date: today() }] });
const money = (n) => "₹" + Number(n).toLocaleString("en-IN");

function renderNav() {
  const u = me(); const cur = location.hash || "#/home";
  const L = (h, t) => `<a href="${h}" class="${cur === h ? "on" : ""}">${t}</a>`;
  let h = L("#/home", "Home") + L("#/tailors", "Find Tailors");
  if (u && u.role === "customer") h += L("#/measure", "My Measurements");
  if (u && u.role === "admin") h += L("#/admin", "Admin");
  if (u) h += L("#/dashboard", u.role === "customer" ? "My Orders" : "Dashboard") + `<button data-action="logout">Sign out (${esc(u.name.split(" ")[0])})</button>`;
  else h += L("#/login", "Sign in") + `<a class="btn sm" href="#/signup">Sign up</a>`;
  $("#nav").innerHTML = h; $("#nav").classList.remove("open");
}
const tailorCard = (t) => { const r = rating(t.id); return `<div class="card"><div class="avatar">✂️</div><b>${esc(t.shop)}</b><div class="mut">📍 ${esc(t.city)}</div><p>${r ? `⭐ ${r.avg} (${r.n})` : '<span class="mut">No reviews yet</span>'}</p><p>${Object.keys(t.prices).map((g) => `<span class="tag">${esc(gname(g))}</span>`).join(" ")}</p><a class="btn sm" href="#/tailor/${t.id}">View &amp; order</a></div>`; };
function tailorList(g, term) { const t = term.toLowerCase(); const l = tailors().filter((x) => (!g || x.prices[g]) && (!t || (x.shop + x.city).toLowerCase().includes(t))); return l.length ? l.map(tailorCard).join("") : '<p class="mut">No tailors match.</p>'; }
const orderTable = (l, who) => l.length ? `<div style="overflow-x:auto"><table><tr><th>Garment</th><th>${who === "tailor" ? "Customer" : "Tailor"}</th><th>Due</th><th>Price</th><th>Status</th><th></th></tr>${l.map((o) => `<tr><td>${esc(gname(o.garment))}</td><td>${esc(who === "tailor" ? o.customerName : userById(o.tailorId)?.shop || "Removed")}</td><td>${esc(o.due)}</td><td>${money(o.price)}</td><td><span class="tag ${o.status}">${o.status}</span></td><td><a class="btn alt sm" href="#/orderview/${o.id}">Open</a></td></tr>`).join("")}</table></div>` : '<p class="mut">No orders yet.</p>';
const chart = (rows) => { const max = Math.max(1, ...rows.map((r) => r[1])); return `<div class="chart">${rows.map(([n, v]) => `<p>${esc(n)} <span class="mut">(${v})</span></p><i style="width:${(v / max) * 100}%"></i>`).join("")}</div>`; };
const measInputs = (m) => `<div class="two">${MEAS.map(([k, l]) => `<div><label>${l} (cm)</label><input name="m_${k}" type="number" min="10" max="250" step="0.5" value="${esc((m || {})[k] ?? "")}" required></div>`).join("")}</div>`;
const readMeas = (d) => Object.fromEntries(MEAS.map(([k]) => [k, Number(d["m_" + k])]));

const views = {
  home() {
    const O = orders();
    return `<section class="hero"><h1>Clothes that fit you perfectly.</h1><p>Find skilled local tailors, share your measurements once, place custom orders and follow every stage from cutting to delivery.</p>
    <div class="row" style="margin-top:18px"><a class="btn alt" href="#/tailors">Find a tailor</a><a class="btn" style="background:#4c1d95" href="#/signup">Join as customer or tailor</a></div></section>
    <div class="stats"><div class="card stat"><b>${tailors().length}</b>Tailors</div><div class="card stat"><b>${O.length}</b>Orders placed</div><div class="card stat"><b>${O.filter((o) => o.status === "delivered").length}</b>Delivered</div></div>
    <h2>What do you want stitched?</h2><div class="grid">${GARMENTS.map((g) => `<a class="card" href="#/tailors?g=${g.id}"><div class="avatar">${g.icon}</div><b>${g.name}</b><div class="mut">${tailors().filter((t) => t.prices[g.id]).length} tailors →</div></a>`).join("")}</div>`;
  },
  about() { return `<div class="card"><h2>About StitchHub</h2><p>A demo custom-tailoring marketplace with role-based access for customers, tailors and admins.</p><p class="mut">Demo logins (password <b>demo123</b>): customer@demo.com · tailor@demo.com · admin@demo.com</p></div>`; },
  tailors(q) {
    const g = q.get("g") || "", term = q.get("q") || "";
    return `<h2>Find a tailor</h2><div class="bar"><input id="srch" placeholder="Search by shop or city" value="${esc(term)}"><select id="gSel"><option value="">All garments</option>${GARMENTS.map((x) => `<option value="${x.id}" ${x.id === g ? "selected" : ""}>${x.name}</option>`).join("")}</select></div><div class="grid" id="tList">${tailorList(g, term)}</div>`;
  },
  tailor(q, id) {
    const t = userById(id); if (!t || t.role !== "tailor") return views.notfound(); const r = rating(t.id);
    const revs = orders().filter((o) => o.tailorId === id && o.review);
    return `<div class="card"><div class="avatar">✂️</div><h2>${esc(t.shop)}</h2><p class="mut">📍 ${esc(t.city)} · ${r ? `⭐ ${r.avg} (${r.n} reviews)` : "No reviews yet"}</p>
    <table><tr><th>Garment</th><th>Stitching price</th></tr>${Object.entries(t.prices).map(([g, p]) => `<tr><td>${esc(gname(g))}</td><td>${money(p)}</td></tr>`).join("")}</table>
    <p class="mut">Choose "tailor provides fabric" and ${money(FABRIC_FEE)} is added.</p><div class="row"><a class="btn" href="#/order/${t.id}">Place an order</a><a class="btn alt" href="#/tailors">← Back</a></div></div>
    <h3>Reviews</h3>${revs.length ? revs.map((o) => `<div class="card" style="margin-bottom:10px">${"⭐".repeat(o.review.rating)} <b>${esc(o.customerName)}</b><p>${esc(o.review.text)}</p></div>`).join("") : '<p class="mut">No reviews yet.</p>'}`;
  },
  order(q, id) {
    const t = userById(id); if (!t || t.role !== "tailor") return views.notfound(); const u = me(); const g0 = Object.keys(t.prices)[0];
    const min = new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10);
    return `<form class="card" id="orderForm"><h2>Order from ${esc(t.shop)}</h2><label>Garment</label><select name="garment" id="gSelO">${Object.keys(t.prices).map((g) => `<option value="${g}">${esc(gname(g))} – ${money(t.prices[g])}</option>`).join("")}</select>
    <label>Fabric</label><select name="fabric" id="fabSel"><option value="customer">I will provide the fabric</option><option value="tailor">Tailor provides fabric (+${money(FABRIC_FEE)})</option></select>
    <label>Needed by</label><input type="date" name="due" min="${min}" value="${min}" required><h3>Measurements</h3>${measInputs(u.meas)}<label>Notes (style, fit, details)</label><textarea name="notes" rows="3"></textarea>
    <p><b>Estimated price: <span id="est">${money(t.prices[g0])}</span></b></p><p class="err" id="err"></p><div class="row"><button class="btn">Place order</button><a class="btn alt" href="#/tailor/${t.id}">Cancel</a></div></form>`;
  },
  measure() {
    const u = me();
    return `<form class="card" id="measureForm"><h2>My measurements</h2><p class="mut">Saved once, auto-filled in every order.</p>${measInputs(u.meas)}<p style="margin-top:14px"><button class="btn">Save measurements</button></p></form>`;
  },
  orderview(q, id) {
    const o = orderById(id); const u = me(); if (!o) return views.notfound();
    if (!(u.role === "admin" || u.id === o.customerId || u.id === o.tailorId)) return denied(u);
    const t = userById(o.tailorId); const idx = STAGES.indexOf(o.status); const next = STAGES[idx + 1];
    let acts = "";
    if (u.id === o.tailorId) {
      if (o.status === "requested") acts = `<button class="btn ok" data-action="accept" data-id="${o.id}">Accept order</button> <button class="btn bad" data-action="reject" data-id="${o.id}">Reject</button>`;
      else if (idx > 0 && next) acts = `<button class="btn" data-action="advance" data-id="${o.id}">Move to: ${next}</button>`;
    }
    if (u.id === o.customerId && ["requested", "accepted"].includes(o.status)) acts += `<button class="btn bad" data-action="cancel" data-id="${o.id}">Cancel order</button>`;
    if (u.role === "admin") acts += `<button class="btn bad" data-action="delorder" data-id="${o.id}">Delete order</button>`;
    const review = u.id === o.customerId && o.status === "delivered" && !o.review ? `<form id="reviewForm" data-id="${o.id}"><h3>Rate this tailor</h3><select name="rating"><option value="5">5 – Excellent</option><option value="4">4 – Good</option><option value="3">3 – Okay</option><option value="2">2 – Poor</option><option value="1">1 – Bad</option></select><label>Review</label><input name="text" required><p style="margin-top:12px"><button class="btn">Submit review</button></p></form>` : o.review ? `<p>${"⭐".repeat(o.review.rating)} ${esc(o.review.text)}</p>` : "";
    return `<div class="card"><div class="row"><span class="tag">${esc(gname(o.garment))}</span><span class="tag ${o.status}">${o.status}</span></div><h2>Order ${esc(o.id)}</h2>
    <p class="mut">${esc(t?.shop || "Removed tailor")} · customer ${esc(o.customerName)} · due ${esc(o.due)} · ${money(o.price)} · fabric: ${o.fabric === "tailor" ? "by tailor" : "by customer"}</p>
    ${idx >= 0 ? `<div class="steps">${STAGES.map((s, k) => `<i class="${k <= idx ? "on" : ""}" title="${s}"></i>`).join("")}</div>` : ""}
    <p>${esc(o.notes || "No extra notes.")}</p><table><tr>${MEAS.map(([, l]) => `<th>${l}</th>`).join("")}</tr><tr>${MEAS.map(([k]) => `<td>${esc(o.meas[k])}</td>`).join("")}</tr></table>
    <div class="row" style="margin-top:16px">${acts}<a class="btn alt" href="#/dashboard">← Back</a></div></div>
    <div class="card" style="margin-top:18px"><h3>Timeline</h3><div class="tl">${o.timeline.map((x) => `<div><span class="tag ${x.status}">${x.status}</span> <b>${esc(x.note)}</b><div class="mut">${esc(x.by)} · ${esc(x.date)}</div></div>`).join("")}</div>${review}</div>`;
  },
  dashboard() {
    const u = me(); const O = orders();
    if (u.role === "customer") {
      const mine = O.filter((o) => o.customerId === u.id);
      return `<h2>Welcome, ${esc(u.name)}</h2><div class="stats"><div class="card stat"><b>${mine.length}</b>Orders</div><div class="card stat"><b>${mine.filter((o) => !["delivered", "cancelled", "rejected"].includes(o.status)).length}</b>In progress</div><div class="card stat"><b>${mine.filter((o) => o.status === "delivered").length}</b>Delivered</div></div>
      <div class="card"><h3>My orders</h3>${orderTable(mine, "customer")}</div><p><a class="btn" href="#/tailors">Find a tailor</a></p>`;
    }
    if (u.role === "tailor") {
      const mine = O.filter((o) => o.tailorId === u.id);
      return `<h2>${esc(u.shop)}</h2><div class="stats"><div class="card stat"><b>${mine.filter((o) => o.status === "requested").length}</b>New requests</div><div class="card stat"><b>${mine.filter((o) => ["accepted", "cutting", "stitching", "finishing", "ready"].includes(o.status)).length}</b>In production</div><div class="card stat"><b>${mine.filter((o) => o.status === "delivered").length}</b>Delivered</div><div class="card stat"><b>${money(mine.filter((o) => o.status === "delivered").reduce((n, o) => n + o.price, 0))}</b>Earnings</div></div>
      <div class="card"><h3>Orders</h3>${orderTable(mine, "tailor")}</div>`;
    }
    return `<h2>Marketplace overview</h2><div class="stats"><div class="card stat"><b>${users().length}</b>Users</div><div class="card stat"><b>${O.length}</b>Orders</div><div class="card stat"><b>${money(O.filter((o) => o.status === "delivered").reduce((n, o) => n + o.price, 0))}</b>Delivered value</div></div>
    <div class="card"><h3>Orders by garment</h3>${chart(GARMENTS.map((g) => [g.name, O.filter((o) => o.garment === g.id).length]))}</div><p><a class="btn" href="#/admin">Open admin console</a></p>`;
  },
  admin() {
    const u0 = me();
    return `<h2>Admin console</h2><div class="card"><h3>Users</h3><div style="overflow-x:auto"><table><tr><th>Name</th><th>Email</th><th>Role</th><th></th></tr>${users().map((x) => `<tr><td>${esc(x.name)}</td><td>${esc(x.email)}</td><td><span class="tag">${x.role}</span></td><td>${x.id !== u0.id ? `<button class="btn bad sm" data-action="deluser" data-id="${x.id}">Remove</button>` : ""}</td></tr>`).join("")}</table></div></div>
    <div class="card" style="margin-top:18px"><h3>All orders</h3>${orderTable(orders(), "customer")}</div>`;
  },
  login() {
    return `<form class="card" id="loginForm"><h2>Sign in</h2><label>Email</label><input name="email" type="email" required><label>Password</label><input name="pass" type="password" required><p class="err" id="err"></p>
    <div class="row" style="margin-top:14px"><button class="btn">Sign in</button><a href="#/signup">Create account</a></div><p class="mut">Try: customer@demo.com / demo123</p></form>`;
  },
  signup() {
    return `<form class="card" id="signupForm"><h2>Create account</h2><label>Full name</label><input name="name" required><label>Email</label><input name="email" type="email" required><label>Password (min 6)</label><input name="pass" type="password" minlength="6" required>
    <label>I am a</label><select name="role" id="roleSel"><option value="customer">Customer</option><option value="tailor">Tailor / boutique</option></select>
    <div id="tailorFields" hidden><label>Shop name</label><input name="shop"><label>City</label><input name="city"><h3>Your prices (leave blank if not offered)</h3><div class="two">${GARMENTS.map((g) => `<div><label>${g.name} (₹)</label><input name="price_${g.id}" type="number" min="1"></div>`).join("")}</div></div>
    <p class="err" id="err"></p><div class="row" style="margin-top:14px"><button class="btn">Sign up</button><a href="#/login">Have an account?</a></div></form>`;
  },
  notfound() { return `<div class="card"><h2>Page not found</h2><a class="btn" href="#/home">Go home</a></div>`; },
};
const denied = (u) => `<div class="card"><h2>Access denied</h2><p>Your role (${esc(u.role)}) cannot open this page.</p><a class="btn" href="#/dashboard">Back to dashboard</a></div>`;
const GUARD = { dashboard: ["customer", "tailor", "admin"], order: ["customer"], measure: ["customer"], orderview: ["customer", "tailor", "admin"], admin: ["admin"] };
function route() {
  const raw = (location.hash || "#/home").slice(1); const [pathPart, qs] = raw.split("?");
  const parts = pathPart.split("/").filter(Boolean); const name = parts[0] || "home"; const arg = parts[1]; const q = new URLSearchParams(qs || "");
  const u = me(); let html;
  if (!Object.prototype.hasOwnProperty.call(views, name)) html = views.notfound();
  else if (GUARD[name] && !u) { mem.after = location.hash; toast("Please sign in first"); return go("/login"); }
  else if (GUARD[name] && !GUARD[name].includes(u.role)) html = denied(u);
  else if ((name === "login" || name === "signup") && u) return go("/dashboard");
  else html = views[name](q, arg);
  $("#app").innerHTML = html; renderNav(); window.scrollTo(0, 0);
}
function login(u) { DB.set("session", u.id); const t = mem.after; mem.after = null; toast("Welcome, " + u.name); renderNav(); t ? (location.hash = t) : go("/dashboard"); }
function estimate() { const id = location.hash.split("/")[2]; const t = userById(id); const g = $("#gSelO"), f = $("#fabSel"), e = $("#est"); if (t && g && f && e) e.textContent = money((t.prices[g.value] || 0) + (f.value === "tailor" ? FABRIC_FEE : 0)); }

document.addEventListener("submit", (e) => {
  const f = e.target; e.preventDefault(); const d = Object.fromEntries(new FormData(f)); const err = $("#err"); const u = me();
  if (f.id === "loginForm") { const x = users().find((v) => v.email.toLowerCase() === d.email.trim().toLowerCase() && v.pass === d.pass); return x ? login(x) : (err.textContent = "Wrong email or password."); }
  if (f.id === "signupForm") {
    if (users().some((v) => v.email.toLowerCase() === d.email.trim().toLowerCase())) return (err.textContent = "Email already registered.");
    const nu = { id: "u" + Date.now(), name: d.name.trim(), email: d.email.trim(), pass: d.pass, role: d.role === "tailor" ? "tailor" : "customer" };
    if (nu.role === "tailor") {
      const prices = {}; GARMENTS.forEach((g) => { const p = Number(d["price_" + g.id]); if (p > 0) prices[g.id] = p; });
      if (!d.shop.trim() || !d.city.trim() || !Object.keys(prices).length) return (err.textContent = "Tailors need a shop name, city and at least one price.");
      Object.assign(nu, { shop: d.shop.trim(), city: d.city.trim(), prices });
    } else nu.meas = {};
    DB.set("users", [...users(), nu]); return login(nu);
  }
  if (f.id === "measureForm") { DB.set("users", users().map((x) => (x.id === u.id ? { ...x, meas: readMeas(d) } : x))); return toast("Measurements saved"); }
  if (f.id === "orderForm") {
    const tid = location.hash.split("/")[2]; const t = userById(tid); if (!t || !t.prices[d.garment]) return (err.textContent = "That garment is not offered.");
    const meas = readMeas(d); const id = "o" + Date.now(); const price = t.prices[d.garment] + (d.fabric === "tailor" ? FABRIC_FEE : 0);
    DB.set("orders", [...orders(), { id, customerId: u.id, customerName: u.name, tailorId: tid, garment: d.garment, fabric: d.fabric, price, due: d.due, notes: d.notes.trim(), meas, status: "requested", review: null, timeline: [{ status: "requested", note: "Order placed", by: u.name, date: today() }] }]);
    DB.set("users", users().map((x) => (x.id === u.id ? { ...x, meas } : x))); toast("Order placed"); return go("/orderview/" + id);
  }
  if (f.id === "reviewForm") { saveOrder(f.dataset.id, (o) => ({ ...o, review: { rating: Number(d.rating), text: d.text.trim() } })); toast("Thanks for your review"); return route(); }
});
document.addEventListener("click", (e) => {
  if (e.target.id === "menuBtn") return $("#nav").classList.toggle("open");
  const b = e.target.closest("[data-action]"); if (b) act(b);
});
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.id === "roleSel") $("#tailorFields").hidden = t.value !== "tailor";
  if (t.id === "gSelO" || t.id === "fabSel") estimate();
  if (t.id === "gSel") { const l = $("#tList"); if (l) l.innerHTML = tailorList(t.value, $("#srch").value); }
});
document.addEventListener("input", (e) => { if (e.target.id === "srch") { const l = $("#tList"); if (l) l.innerHTML = tailorList($("#gSel").value, e.target.value); } });
function act(b) {
  const a = b.dataset.action, id = b.dataset.id, u = me(); const o = id ? orderById(id) : null;
  if (a === "logout") { DB.set("session", null); toast("Signed out"); go("/home"); renderNav(); return; }
  if (a === "deluser") { if (u.role !== "admin") return; DB.set("users", users().filter((x) => x.id !== id)); toast("User removed"); return route(); }
  if (!o) return;
  const isT = u && u.id === o.tailorId, isC = u && u.id === o.customerId;
  if (a === "accept" && isT && o.status === "requested") saveOrder(id, (x) => addStep(x, "accepted", "Order accepted by tailor", u.name));
  else if (a === "reject" && isT && o.status === "requested") saveOrder(id, (x) => addStep(x, "rejected", "Order rejected by tailor", u.name));
  else if (a === "advance" && isT) { const nx = STAGES[STAGES.indexOf(o.status) + 1]; if (nx && o.status !== "requested") saveOrder(id, (x) => addStep(x, nx, "Moved to " + nx, u.name)); }
  else if (a === "cancel" && isC && ["requested", "accepted"].includes(o.status)) saveOrder(id, (x) => addStep(x, "cancelled", "Cancelled by customer", u.name));
  else if (a === "delorder" && u.role === "admin") { DB.set("orders", orders().filter((x) => x.id !== id)); toast("Order deleted"); return go("/dashboard"); }
  route();
}
window.addEventListener("hashchange", route);
seed(); route();
