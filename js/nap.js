(function () {
  "use strict";

  const STORAGE_KEY = "omg3q_nap_v1";
  const $ = (id) => document.getElementById(id);
  const num = (v) => { const n = Number(v); return isFinite(n) ? n : 0; };
  const fmt = (n) => Math.round(num(n)).toLocaleString("vi-VN");
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const LE_LABEL = "Vật phẩm lễ";

  // Dòng trống khi bấm "+ Thêm"
  const NEW_ROW = {
    packages: () => ({ name: "Gói mới", price: 0, nb: 0, item: 0, max: 10, q1: 0, q2: 0 }),
    le: () => ({ name: "Quà mới", amount: 1, cost: 0, sale: "", pick: false, cnt: 1 }),
    shop: () => ({ name: "Vật phẩm mới", amount: 1, req: 0, cost: 0, max: 1, qty: 0, note: "" }),
    refund: () => ({ req: 0, choice: 0, options: [["Quà", 1]] }),
  };

  // ---------- Trạng thái ----------

  function defaultState() {
    const d = clone(NAP_DATA);
    d.doubleLe = false;
    return d;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const saved = JSON.parse(raw);
      const s = Object.assign(defaultState(), saved);
      s.version = saved.version;
      // Bản lưu cũ chưa có gói nạp -> lấy bảng gói mặc định
      if (!s.packages || !s.packages.length) s.packages = clone(NAP_DATA.packages);
      // Bảng mặc định đã đổi -> cập nhật Tiệm thần bí, giữ SL đã chọn của món trùng
      if (s.version !== NAP_DATA.version) {
        const old = s.shop || [];
        s.shop = clone(NAP_DATA.shop).map((r) => {
          const o = old.find((x) => x.name === r.name && num(x.amount) === num(r.amount));
          if (o) r.qty = o.qty;
          return r;
        });
        delete s.leItemName;
        s.version = NAP_DATA.version;
      }
      return s;
    } catch (e) {
      return defaultState();
    }
  }

  let state = loadState();
  let savedJson = localStorage.getItem(STORAGE_KEY);
  let baselineJson = savedJson || JSON.stringify(defaultState());
  let editing = false;

  function setPath(obj, path, v) {
    const keys = path.split(".");
    let o = obj;
    for (let i = 0; i < keys.length - 1; i++) o = o[keys[i]];
    o[keys[keys.length - 1]] = v;
  }

  // ---------- Tính toán ----------

  function calc() {
    const dbl = !!state.doubleLe;
    let money = 0, nb1 = 0, nb2 = 0, item = 0;
    const pk = state.packages.map((p) => {
      const max = num(p.max) || Infinity;
      const q1 = Math.min(Math.max(0, num(p.q1)), max);
      const q2 = dbl ? Math.min(Math.max(0, num(p.q2)), max) : 0;
      const q = q1 + q2;
      money += q * num(p.price);
      nb1 += q1 * num(p.nb);
      nb2 += q2 * num(p.nb);
      item += q * num(p.item);
      return {
        money: q * num(p.price), nb: q * num(p.nb), item: q * num(p.item),
        over: num(p.q1) > max || (dbl && num(p.q2) > max),
      };
    });
    const nbTotal = nb1 + nb2;

    // Mỗi lễ đổi 1 lần: tick -> SL = số lễ
    let leNeed = 0;
    const le = state.le.map((r) => {
      const hasSale = r.sale !== "" && r.sale != null;
      const price = hasSale ? num(r.sale) : num(r.cost);
      // Lễ đơn: luôn 1. Lễ đôi: chỉnh được 1–2 (mặc định 1)
      const count = !r.pick ? 0 : dbl ? Math.min(2, Math.max(1, num(r.cnt) || 1)) : 1;
      leNeed += price * count;
      return { price, hasSale, count, total: price * count, got: count * (num(r.amount) || 1) };
    });

    let shopSpent = 0, shopLocked = 0, shopOver = 0;
    const shop = state.shop.map((r) => {
      const max = num(r.max) || Infinity;
      const qty = Math.max(0, num(r.qty));
      const over = qty > max;
      const locked = nbTotal < num(r.req);
      const pts = qty * num(r.cost);
      shopSpent += pts;
      if (locked && qty > 0) shopLocked++;
      if (over) shopOver++;
      return { qty, over, locked, pts };
    });

    const refundNb = nb1; // chỉ Lễ 1
    let refundReached = 0;
    const refund = state.refund.map((t) => {
      const reached = num(t.req) > 0 && refundNb >= num(t.req);
      if (reached) refundReached++;
      return { reached, missing: Math.max(0, num(t.req) - refundNb) };
    });

    // Gộp tổng quà
    const agg = new Map();
    const add = (name, q, src) => {
      if (!name || !q) return;
      const a = agg.get(name) || { q: 0, src: new Set() };
      a.q += q; a.src.add(src);
      agg.set(name, a);
    };
    state.le.forEach((r, i) => add(r.name, le[i].got, "Lễ"));
    state.shop.forEach((r, i) => add(r.name, shop[i].qty * (num(r.amount) || 1), "Tiệm"));
    state.refund.forEach((t, i) => {
      if (!refund[i].reached) return;
      const o = t.options[num(t.choice)];
      if (o) add(o[0], num(o[1]), "Hoàn trả");
    });

    return {
      dbl, money, nb1, nb2, nbTotal, item, pk,
      le, leNeed, leRemain: item - leNeed,
      shop, shopSpent, shopRemain: nbTotal - shopSpent, shopLocked, shopOver,
      refund, refundReached, refundNb,
      agg, pkOver: pk.filter((x) => x.over).length,
    };
  }

  // ---------- Dựng HTML ----------

  // Ô hiển thị: ở chế độ sửa là input, ngược lại là text
  function field(path, value, opts = {}) {
    if (editing || opts.always) {
      const type = opts.text ? "text" : "number";
      const kind = opts.text ? "" : ' data-kind="num"';
      const cls = opts.text ? "w-name" : "w-num";
      const extra = opts.attrs || "";
      return `<input type="${type}" class="${cls}" data-path="${path}"${kind} value="${esc(value)}" ${extra}>`;
    }
    return opts.text ? esc(value) : fmt(value);
  }

  function delBtn(list, i) {
    return editing ? `<td><button class="mini danger" data-action="del" data-list="${list}" data-i="${i}" title="Xóa">✕</button></td>` : "";
  }

  function buildPackages() {
    const dbl = state.doubleLe;
    const delTh = editing ? "<th></th>" : "";
    let h = `<thead><tr>
      <th class="left">Gói</th><th>Giá (VNĐ)</th><th>NB</th><th>${LE_LABEL}</th><th>Tối đa/lễ</th>
      <th class="hl">SL Lễ 1</th>${dbl ? '<th class="hl">SL Lễ 2</th>' : ""}
      <th>Thành tiền</th><th>NB nhận</th><th>${LE_LABEL} nhận</th>${delTh}</tr></thead><tbody>`;
    if (!state.packages.length) {
      h += `<tr><td colspan="${10 + (dbl ? 1 : 0) + (editing ? 1 : 0)}" class="empty">Chưa có gói nạp nào — bấm <b>✏️ Sửa bảng dữ liệu</b> → <b>+ Thêm gói nạp</b> để nhập giá, NB và ${LE_LABEL} của từng gói.</td></tr>`;
    }
    state.packages.forEach((p, i) => {
      const mx = num(p.max) || 10;
      h += `<tr>
        <td class="left">${field(`packages.${i}.name`, p.name, { text: true })}</td>
        <td>${field(`packages.${i}.price`, p.price)}</td>
        <td>${field(`packages.${i}.nb`, p.nb)}</td>
        <td>${field(`packages.${i}.item`, p.item)}</td>
        <td>${field(`packages.${i}.max`, p.max)}</td>
        <td class="hl"><input type="number" class="w-qty" min="0" max="${mx}" data-path="packages.${i}.q1" data-kind="num" value="${esc(p.q1)}"></td>
        ${dbl ? `<td class="hl"><input type="number" class="w-qty" min="0" max="${mx}" data-path="packages.${i}.q2" data-kind="num" value="${esc(p.q2)}"></td>` : ""}
        <td id="pkMoney${i}"></td><td id="pkNb${i}"></td><td id="pkItem${i}"></td>
        ${delBtn("packages", i)}</tr>`;
    });
    h += `</tbody><tfoot><tr><td class="left" colspan="${dbl ? 7 : 6}">Tổng</td>
      <td id="pkMoneyT"></td><td id="pkNbT"></td><td id="pkItemT"></td>${delTh ? "<td></td>" : ""}</tr></tfoot>`;
    $("tblPackages").innerHTML = h;
  }

  function buildLe() {
    const delTh = editing ? "<th></th>" : "";
    let h = `<thead><tr><th class="left">Quà</th><th>SL</th><th>Giá gốc</th><th>Giá đã giảm</th><th>Giá áp dụng</th><th class="hl">Đổi</th><th>SL nhận</th><th>Tổng ${LE_LABEL}</th>${delTh}</tr></thead><tbody>`;
    state.le.forEach((r, i) => {
      h += `<tr>
        <td class="left">${field(`le.${i}.name`, r.name, { text: true })}</td>
        <td>${field(`le.${i}.amount`, r.amount)}</td>
        <td>${field(`le.${i}.cost`, r.cost)}</td>
        <td><input type="number" class="w-num" min="0" placeholder="không giảm" data-path="le.${i}.sale" data-kind="num" value="${esc(r.sale)}"></td>
        <td class="xu" id="lePrice${i}"></td>
        <td class="hl"><input type="checkbox" data-path="le.${i}.pick" ${r.pick ? "checked" : ""}></td>
        <td id="leCnt${i}">${state.doubleLe
          ? `<input type="number" class="w-qty" min="1" max="2" data-path="le.${i}.cnt" data-kind="num" value="${esc(r.cnt ?? 1)}">`
          : ""}</td><td id="leTot${i}"></td>
        ${delBtn("le", i)}</tr>`;
    });
    h += `</tbody><tfoot>
      <tr><td class="left" colspan="7">Cần (các quà đã chọn)</td><td id="leNeed"></td>${delTh ? "<td></td>" : ""}</tr>
      <tr><td class="left" colspan="7">Có (từ gói nạp)</td><td id="leHave"></td>${delTh ? "<td></td>" : ""}</tr>
      <tr><td class="left" colspan="7" id="leRemainLabel"></td><td id="leRemain"></td>${delTh ? "<td></td>" : ""}</tr>
    </tfoot>`;
    $("tblLe").innerHTML = h;
  }

  function buildShop() {
    const delTh = editing ? "<th></th>" : "";
    let h = `<thead><tr><th class="left">Vật phẩm</th><th>SL/lần</th><th>Mốc NB tích lũy</th><th>Điểm/lần</th><th>Tối đa</th>
      <th class="hl">SL đổi</th><th>Tổng điểm</th><th>Trạng thái</th>${delTh}</tr></thead><tbody>`;
    state.shop.forEach((r, i) => {
      const note = editing
        ? `<div>${field(`shop.${i}.note`, r.note, { text: true, attrs: 'placeholder="Ghi chú"' })}</div>`
        : r.note ? `<div class="note">⚠ ${esc(r.note)}</div>` : "";
      h += `<tr>
        <td class="left">${field(`shop.${i}.name`, r.name, { text: true })}${note}</td>
        <td>${field(`shop.${i}.amount`, r.amount)}</td>
        <td>${field(`shop.${i}.req`, r.req)}</td>
        <td>${field(`shop.${i}.cost`, r.cost)}</td>
        <td>${field(`shop.${i}.max`, r.max)}</td>
        <td class="hl"><input type="number" class="w-qty" min="0" max="${num(r.max) || ""}" data-path="shop.${i}.qty" data-kind="num" value="${esc(r.qty)}"></td>
        <td id="shPts${i}"></td><td id="shSt${i}"></td>
        ${delBtn("shop", i)}</tr>`;
    });
    const span = editing ? 3 : 2;
    h += `</tbody><tfoot>
      <tr><td class="left" colspan="6">Điểm có (= tổng NB nạp)</td><td id="shHave"></td><td colspan="${span - 1}"></td></tr>
      <tr><td class="left" colspan="6">Điểm dùng</td><td id="shSpent"></td><td colspan="${span - 1}"></td></tr>
      <tr><td class="left" colspan="6" id="shRemainLabel"></td><td id="shRemain"></td><td colspan="${span - 1}"></td></tr>
    </tfoot>`;
    $("tblShop").innerHTML = h;
  }

  function buildRefund() {
    let h = "";
    state.refund.forEach((t, i) => {
      if (editing) {
        const text = t.options.map((o) => `${o[0]} x ${o[1]}`).join("\n");
        h += `<div class="tier" id="rf${i}">
          <div class="tier-head">
            <span>Nạp tích lũy đạt ${field(`refund.${i}.req`, t.req)} NB</span>
            <button class="mini danger" data-action="del" data-list="refund" data-i="${i}">✕ Xóa mốc</button>
          </div>
          <textarea rows="5" data-opts="${i}">${esc(text)}</textarea>
        </div>`;
      } else {
        const chips = t.options.map((o, j) => `
          <label class="chip"><input type="radio" name="rf${i}" value="${j}" data-path="refund.${i}.choice" data-kind="num" ${num(t.choice) === j ? "checked" : ""}>
          <span>${esc(o[0])} <b>×${fmt(o[1])}</b></span></label>`).join("");
        h += `<div class="tier" id="rf${i}">
          <div class="tier-head"><span>Nạp tích lũy đạt <b>${fmt(t.req)}</b> NB</span><span class="tier-st" id="rfSt${i}"></span></div>
          <div class="chips">${chips}</div>
        </div>`;
      }
    });
    if (!state.refund.length) h = `<p class="empty">Chưa có mốc hoàn trả.</p>`;
    $("refundList").innerHTML = h;
  }

  function buildAll() {
    document.body.classList.toggle("editing", editing);
    $("btnEdit").textContent = editing ? "✓ Xong sửa bảng" : "✏️ Sửa bảng dữ liệu";
    $("selDouble").value = state.doubleLe ? "1" : "0";
    buildPackages();
    buildLe();
    buildShop();
    buildRefund();
    update();
  }

  // ---------- Cập nhật số liệu ----------

  function setText(id, v, cls) {
    const el = $(id);
    if (!el) return;
    el.textContent = v;
    if (cls !== undefined) el.className = cls;
  }

  function update() {
    const c = calc();

    // Gói nạp
    c.pk.forEach((x, i) => {
      setText("pkMoney" + i, fmt(x.money) + "đ");
      setText("pkNb" + i, fmt(x.nb));
      setText("pkItem" + i, fmt(x.item));
    });
    setText("pkMoneyT", fmt(c.money) + "đ");
    setText("pkNbT", fmt(c.nbTotal));
    setText("pkItemT", fmt(c.item));

    // Lễ
    c.le.forEach((x, i) => {
      setText("lePrice" + i, fmt(x.price) + (x.hasSale ? " (giảm)" : ""), "xu");
      if (!state.doubleLe) setText("leCnt" + i, fmt(x.count), x.count ? "xu" : "muted");
      setText("leTot" + i, fmt(x.total));
    });
    setText("leNeed", fmt(c.leNeed));
    setText("leHave", fmt(c.item));
    setText("leRemainLabel", c.leRemain >= 0 ? "Còn dư" : "Còn thiếu");
    setText("leRemain", fmt(Math.abs(c.leRemain)), c.leRemain >= 0 ? "good" : "bad");

    // Tiệm
    c.shop.forEach((x, i) => {
      const r = state.shop[i];
      setText("shPts" + i, fmt(x.pts));
      let st, cls;
      if (x.over) { st = `Vượt tối đa ${fmt(r.max)}`; cls = "bad"; }
      else if (x.locked) { st = `🔒 Thiếu ${fmt(num(r.req) - c.nbTotal)} NB tích lũy`; cls = x.qty > 0 ? "bad" : "muted"; }
      else { st = "✓ Đã mở"; cls = "good"; }
      setText("shSt" + i, st, cls);
    });
    setText("shHave", fmt(c.nbTotal));
    setText("shSpent", fmt(c.shopSpent));
    setText("shRemainLabel", c.shopRemain >= 0 ? "Điểm còn dư" : "Điểm còn thiếu");
    setText("shRemain", fmt(Math.abs(c.shopRemain)), c.shopRemain >= 0 ? "good" : "bad");

    // Hoàn trả
    c.refund.forEach((x, i) => {
      const box = $("rf" + i);
      if (box) box.classList.toggle("reached", x.reached);
      setText("rfSt" + i, x.reached ? "✓ Đạt" : `Thiếu ${fmt(x.missing)} NB`, x.reached ? "tier-st good" : "tier-st bad");
    });

    // Tổng quà
    const rows = [...c.agg.entries()].filter(([, a]) => a.q > 0);
    // Quà hoàn trả đã chọn nhưng mốc chưa đạt -> hiện mờ, không cộng vào tổng
    const pending = state.refund.map((t, i) => {
      const o = t.options[num(t.choice)];
      if (!o || c.refund[i].reached) return "";
      return `<tr class="pending"><td class="left">${esc(o[0])}</td><td>${fmt(o[1])}</td>
        <td class="left">Hoàn trả mốc ${fmt(t.req)} — <span class="bad">chưa đạt, thiếu ${fmt(c.refund[i].missing)} NB nạp Lễ 1</span></td></tr>`;
    }).join("");
    $("tblAgg").innerHTML =
      `<thead><tr><th class="left">Vật phẩm</th><th>Số lượng</th><th class="left">Nguồn</th></tr></thead><tbody>` +
      (rows.length
        ? rows.map(([n, a]) => `<tr><td class="left">${esc(n)}</td><td class="xu">${fmt(a.q)}</td><td class="left muted">${[...a.src].join(", ")}</td></tr>`).join("")
        : `<tr><td colspan="3" class="empty">Chưa có quà nào.</td></tr>`) +
      (pending
        ? `<tr class="pending-head"><td colspan="3" class="left">⏳ Quà hoàn trả đã chọn nhưng chưa đạt mốc (chưa tính vào tổng)</td></tr>` + pending
        : "") +
      "</tbody>";

    // Tổng kết
    const stat = (k, v, cls = "") => `<div class="stat ${cls}"><div class="k">${k}</div><div class="v">${v}</div></div>`;
    $("summaryStats").innerHTML =
      stat("Tổng tiền nạp", fmt(c.money) + "đ", "gold") +
      stat(c.dbl ? "NB Lễ 1" : "NB nạp", fmt(c.nb1)) +
      (c.dbl ? stat("NB Lễ 2", fmt(c.nb2)) + stat("Tổng NB (2 lễ)", fmt(c.nbTotal)) : "") +
      stat(`${LE_LABEL}: ${c.leRemain >= 0 ? "dư" : "thiếu"}`, fmt(Math.abs(c.leRemain)), c.leRemain >= 0 ? "ok" : "bad") +
      stat(`Điểm tiệm: ${c.shopRemain >= 0 ? "dư" : "thiếu"}`, fmt(Math.abs(c.shopRemain)), c.shopRemain >= 0 ? "ok" : "bad") +
      stat("Hoàn trả nạp (Lễ 1)", `${c.refundReached}/${state.refund.length} mốc`);

    const warns = [];
    if (c.pkOver) warns.push(`${c.pkOver} gói nạp vượt quá số lần tối đa / lễ (chỉ tính tối đa).`);
    if (c.shopOver) warns.push(`${c.shopOver} vật phẩm tiệm thần bí vượt số lần đổi tối đa.`);
    if (c.shopLocked) warns.push(`${c.shopLocked} vật phẩm tiệm thần bí chưa đủ mốc NB tích lũy để đổi.`);
    $("warns").innerHTML = warns.map((w) => `<div>⚠ ${w}</div>`).join("");

    updateSaveState();
  }

  // ---------- Lưu ----------

  function isDirty() { return JSON.stringify(state) !== baselineJson; }

  function updateSaveState() {
    const dirty = isDirty();
    const el = $("saveState");
    $("btnSave").classList.toggle("dirty", dirty);
    el.classList.toggle("dirty", dirty);
    el.textContent = dirty ? "● Có thay đổi chưa lưu" : savedJson ? "✓ Đã lưu trên máy này" : "Chưa lưu lần nào";
  }

  function save() {
    savedJson = JSON.stringify(state);
    baselineJson = savedJson;
    try {
      localStorage.setItem(STORAGE_KEY, savedJson);
      toast("Đã lưu!");
    } catch (e) {
      toast("Không lưu được (trình duyệt chặn bộ nhớ)");
    }
    updateSaveState();
  }

  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove("show"), 1600);
  }

  // ---------- Sự kiện ----------

  function parseOptions(text) {
    return text.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
      const m = line.match(/^(.*?)\s*[x×*]\s*([\d.,]+)\s*$/i);
      return m ? [m[1].trim(), num(m[2].replace(/[.,]/g, ""))] : [line, 1];
    });
  }

  function onField(e) {
    const el = e.target;
    if (el.dataset.opts !== undefined) {
      const t = state.refund[num(el.dataset.opts)];
      t.options = parseOptions(el.value);
      if (num(t.choice) >= t.options.length) t.choice = 0;
      update();
      return;
    }
    const path = el.dataset.path;
    if (!path) return;
    if (el.type === "radio" && !el.checked) return;
    let v;
    if (el.type === "checkbox") v = el.checked;
    else if (el.dataset.kind === "bool") v = el.value === "1";
    else if (el.dataset.kind === "num") v = el.value === "" ? "" : num(el.value);
    else v = el.value;
    setPath(state, path, v);
    // Đổi tên vật phẩm lễ: chỉ dựng lại khi rời ô (change) để không mất con trỏ
    if (el.dataset.rebuild && (e.type === "change" || el.tagName === "SELECT")) buildAll();
    else update();
  }

  document.addEventListener("input", onField);
  document.addEventListener("change", (e) => {
    // input đã xử lý giá trị; change chỉ cần cho các ô cần dựng lại
    if (e.target.dataset.rebuild) onField(e);
  });

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const act = btn.dataset.action;
    if (act === "toggle-edit") {
      editing = !editing;
      buildAll();
    } else if (act === "add") {
      state[btn.dataset.list].push(NEW_ROW[btn.dataset.list]());
      buildAll();
    } else if (act === "del") {
      if (!confirm("Xóa dòng này?")) return;
      state[btn.dataset.list].splice(num(btn.dataset.i), 1);
      buildAll();
    }
  });

  $("btnSave").addEventListener("click", save);
  $("btnReset").addEventListener("click", () => {
    if (!confirm("Đặt lại toàn bộ bảng dữ liệu và lựa chọn về mặc định? (Bấm Lưu sau đó để ghi đè dữ liệu đã lưu)")) return;
    state = defaultState();
    buildAll();
  });

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); save(); }
  });
  window.addEventListener("beforeunload", (e) => {
    if (isDirty()) { e.preventDefault(); e.returnValue = ""; }
  });

  buildAll();
})();
