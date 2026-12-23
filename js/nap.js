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

  const numeric = n => (typeof n === "number" || typeof n === "string") && Number.isFinite(Number(n)) && +n >= 0;
  function valid(s) {
    const list = (key, fields, extra) => Array.isArray(s[key]) && s[key].every(r => r &&
      (key === "refund" || typeof r.name === "string") && fields.every(f => numeric(r[f])) && extra(r));
    return !!s && typeof s.doubleLe === "boolean"
      && list("packages", ["price","nb","item","max","q1","q2"], () => true)
      && list("le", ["amount","cost","sale"], r => typeof r.pick === "boolean" && numeric(r.cnt ?? 1))
      && list("shop", ["amount","req","cost","max","qty"], r => typeof (r.note ?? "") === "string")
      && list("refund", ["req","choice"], r => Array.isArray(r.options) &&
        r.options.every(o => Array.isArray(o) && typeof o[0] === "string" && numeric(o[1])));
  }

  function loadState(saved) {
    if (!saved) return defaultState();
    const s = { ...defaultState(), ...saved };
    if (saved.version !== NAP_DATA.version) {
      if (!s.packages?.length) s.packages = clone(NAP_DATA.packages);
      const old = Array.isArray(s.shop) ? s.shop : [];
      s.shop = clone(NAP_DATA.shop).map(r => {
        const o = old.find(x => x?.name === r.name && num(x.amount) === num(r.amount));
        if (o) r.qty = o.qty;
        return r;
      });
      s.version = NAP_DATA.version;
    }
    return valid(s) ? s : defaultState();
  }

  const saved = UI.read(STORAGE_KEY);
  const baseline = loadState(saved);
  if (UI.page === "home") {
    const c = calc(baseline);
    $("homeNap").innerHTML = `<div class="row"><span>${saved ? "Đã lưu" : "Mặc định"}</span><b>${c.dbl ? "Lễ đôi" : "Lễ đơn"}</b></div>
      <div class="value"><strong>${fmt(c.money)} đ</strong></div>
      <div class="track"><div style="width:${100*c.refundReached/(baseline.refund.length || 1)}%"></div></div>
      <small>${fmt(c.nbTotal)} NB · ${c.refundReached}/${baseline.refund.length} mốc hoàn trả</small>`;
    return;
  }
  const draft = UI.read(STORAGE_KEY + "_draft");
  let state = valid(draft) ? draft : clone(baseline);
  let editing = false;
  const updateSaveState = UI.workspace({
    key: STORAGE_KEY, get: () => state, baseline, saved: !!saved, valid,
    restore(data) { state = data; editing = false; buildAll(); },
    rows(s = state) {
      const c = calc(s);
      return [["Tổng", fmt(c.money) + " đ"], ["NB", fmt(c.nbTotal)], ["Vật phẩm lễ", fmt(c.item)],
        [c.dbl ? "Lễ đôi" : "Lễ đơn", fmt(c.nb1) + " NB Lễ 1"], ["Cần đổi quà", fmt(c.leNeed)],
        ["Điểm tiệm còn lại", fmt(c.shopRemain)], ["Hoàn trả", c.refundReached + "/" + s.refund.length + " mốc"]];
    }
  });

  function setPath(obj, path, v) {
    const keys = path.split(".");
    let o = obj;
    for (let i = 0; i < keys.length - 1; i++) o = o[keys[i]];
    o[keys[keys.length - 1]] = v;
  }

  // ---------- Tính toán ----------

  function calc(state) {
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

    // Lễ đôi cho phép chọn số lần nhận riêng cho từng quà.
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
      return `<input type="${type}" ${opts.text ? "" : 'min="0"'} class="${cls}" data-path="${path}"${kind} value="${esc(value)}" ${extra}>`;
    }
    return opts.text ? esc(value) : fmt(value);
  }

  function delBtn(list, i) {
    return editing ? `<td><button class="mini danger" data-action="del" data-list="${list}" data-i="${i}" title="Xóa">Xóa</button></td>` : "";
  }

  function stepper(path, v, max, min = 0) {
    return `<div class="stepper">
      <button data-step="-1" aria-label="Giảm">−</button>
      <input type="number" inputmode="numeric" min="${min}" max="${num(max) || ""}" data-path="${path}" data-kind="num" value="${esc(v)}">
      <button data-step="1" aria-label="Tăng">+</button>
    </div>`;
  }

  function buildPackages() {
    const dbl = state.doubleLe;
    let h = `<thead><tr><th class="left">Gói nạp</th>${editing ? "<th>Giá (đ)</th>" : ""}
      <th>NB</th><th>Vật phẩm lễ</th><th>Tối đa/lễ</th>
      <th class="hl">SL Lễ 1</th>${dbl ? '<th class="hl">SL Lễ 2</th>' : ""}
      <th>Thành tiền</th><th>NB nhận</th><th>Vật phẩm nhận</th>${editing ? "<th></th>" : ""}</tr></thead><tbody>`;
    if (!state.packages.length) {
      h += `<tr><td colspan="11" class="empty">Chưa có gói nạp. Chọn Tùy chọn → Sửa bảng dữ liệu → Thêm gói nạp.</td></tr>`;
    }
    state.packages.forEach((p,i) => {
      const key = `packages.${i}.`;
      h += `<tr>
        <td class="left">${field(key+"name",p.name,{text:true})}${editing ? "" : `<small>${fmt(p.price)} đ</small>`}</td>
        ${editing ? `<td>${field(key+"price",p.price)}</td>` : ""}
        <td>${field(key+"nb",p.nb)}</td>
        <td>${field(key+"item",p.item)}</td>
        <td>${field(key+"max",p.max)}</td>
        <td class="hl">${stepper(key+"q1",p.q1,p.max)}</td>
        ${dbl ? `<td class="hl">${stepper(key+"q2",p.q2,p.max)}</td>` : ""}
        <td id="pkMoney${i}"></td><td id="pkNb${i}"></td><td id="pkItem${i}"></td>
        ${delBtn("packages",i)}</tr>`;
    });
    h += `</tbody><tfoot><tr><td class="left" colspan="${5 + Number(dbl) + Number(editing)}">Tổng</td>
      <td id="pkMoneyT" data-label="Thành tiền"></td><td id="pkNbT" data-label="NB nhận"></td><td id="pkItemT" data-label="Vật phẩm nhận"></td>${editing ? "<td></td>" : ""}</tr></tfoot>`;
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
        <td><input type="number" class="w-num" min="0" placeholder="—" data-path="le.${i}.sale" data-kind="num" value="${esc(r.sale)}"></td>
        <td class="xu" id="lePrice${i}"></td>
        <td class="hl"><input type="checkbox" data-path="le.${i}.pick" ${r.pick ? "checked" : ""}></td>
        <td id="leCnt${i}">${state.doubleLe
          ? stepper(`le.${i}.cnt`, r.cnt ?? 1, 2, 1)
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
        : r.note ? `<div class="note">${esc(r.note)}</div>` : "";
      h += `<tr>
        <td class="left">${field(`shop.${i}.name`, r.name, { text: true })}${note}</td>
        <td>${field(`shop.${i}.amount`, r.amount)}</td>
        <td>${field(`shop.${i}.req`, r.req)}</td>
        <td>${field(`shop.${i}.cost`, r.cost)}</td>
        <td>${field(`shop.${i}.max`, r.max)}</td>
        <td class="hl">${stepper(`shop.${i}.qty`, r.qty, r.max)}</td>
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
            <button class="mini danger" data-action="del" data-list="refund" data-i="${i}">Xóa mốc</button>
          </div>
          <textarea aria-label="Danh sách quà" rows="5" data-opts="${i}">${esc(text)}</textarea>
        </div>`;
      } else {
        const chips = t.options.map((o, j) => `
          <label class="chip"><input type="radio" name="rf${i}" value="${j}" data-path="refund.${i}.choice" data-kind="num" ${num(t.choice) === j ? "checked" : ""}>
          <span>${esc(o[0])} <b>×${fmt(o[1])}</b></span></label>`).join("");
        h += `<div class="tier" id="rf${i}">
          <div class="tier-head"><span>Nạp tích lũy đạt <b>${fmt(t.req)}</b> NB</span><span class="tier-st" id="rfSt${i}"></span></div>
          <div class="track" id="rfTrack${i}"><div></div></div><div class="chips">${chips}</div>
        </div>`;
      }
    });
    if (!state.refund.length) h = `<p class="empty">Chưa có mốc hoàn trả.</p>`;
    $("refundList").innerHTML = h;
  }

  function buildAll() {
    document.body.classList.toggle("editing", editing);
    $("btnEdit").textContent = editing ? "✓ Xong sửa bảng" : "Sửa bảng dữ liệu";
    document.querySelectorAll("[data-mode]").forEach(b => b.setAttribute("aria-pressed", Boolean(+b.dataset.mode) === state.doubleLe));
    buildPackages();
    buildLe();
    buildShop();
    buildRefund();
    document.querySelectorAll("#refundList input[type=number]").forEach(el => el.setAttribute("aria-label","Mốc NB"));
    document.querySelectorAll("table:not(#tblAgg)").forEach(table => {
      const headers = table.tHead.rows[0].cells;
      for (const row of table.tBodies[0].rows) {
        const name = row.cells[0].querySelector("input")?.value || row.cells[0].firstChild?.textContent;
        for (const cell of row.cells) {
          const label = headers[cell.cellIndex].textContent;
          cell.dataset.label = label;
          cell.querySelectorAll("input,button").forEach(el => {
            const prefix = el.getAttribute("aria-label") || el.placeholder || "";
            el.setAttribute("aria-label", [prefix, label, name].filter(Boolean).join(" "));
          });
        }
      }
    });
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
    const c = calc(state);

    // Gói nạp
    c.pk.forEach((x, i) => {
      $("pkMoney" + i).closest("tr").classList.toggle("chosen", !!(x.nb || x.money || x.item));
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
      else if (x.locked) { st = `Thiếu ${fmt(num(r.req) - c.nbTotal)} NB tích lũy`; cls = x.qty > 0 ? "bad" : "muted"; }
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
      const track = $("rfTrack" + i);
      if (track) {
        track.firstElementChild.style.width = Math.min(100, c.refundNb * 100 / (num(state.refund[i].req) || Infinity)) + "%";
        track.classList.toggle("done", x.reached);
      }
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
        ? `<tr class="pending-head"><td colspan="3" class="left">Quà hoàn trả đã chọn nhưng chưa đạt mốc (chưa tính vào tổng)</td></tr>` + pending
        : "") +
      "</tbody>";

    const stat = (label, value, extra = "") => `<div><span>${label}</span><strong>${value}</strong>${extra ? `<small>${extra}</small>` : ""}</div>`;
    $("summaryStats").innerHTML =
      stat("Tổng tiền nạp", fmt(c.money) + " đ") +
      stat("Tổng NB", fmt(c.nbTotal), c.dbl ? `Lễ 1 · ${fmt(c.nb1)} / Lễ 2 · ${fmt(c.nb2)}` : "") +
      stat(LE_LABEL, fmt(c.item)) +
      stat(c.shopRemain < 0 ? "Điểm tiệm thiếu" : "Điểm tiệm dư", fmt(Math.abs(c.shopRemain))) +
      stat("Hoàn trả Lễ 1", `${c.refundReached}/${state.refund.length} mốc`);
    $("summaryStats").children[3].querySelector("strong").classList.toggle("bad", c.shopRemain < 0);
    $("need").textContent = `${c.le.filter(x => x.count).length} quà đã chọn · ${c.leRemain < 0 ? "Thiếu" : "Dư"} ${fmt(Math.abs(c.leRemain))} vật phẩm lễ →`;
    $("need").className = c.leRemain < 0 ? "bad" : "good";
    $("aggregateNote").textContent = (c.leRemain < 0 || c.shopRemain < 0 || c.shopOver || c.shopLocked)
      ? "Tạm tính theo lựa chọn, gồm cả quà chưa đủ điều kiện đổi tại Quà lễ hoặc Tiệm."
      : "Gộp các vật phẩm trùng tên từ quà lễ, tiệm và các mốc hoàn trả đã đạt.";
    document.querySelectorAll(".stepper").forEach(group => {
      const el = group.querySelector("input");
      group.firstElementChild.disabled = +el.value <= +el.min;
      group.lastElementChild.disabled = !!el.max && +el.value >= +el.max;
    });
    const warns = [];
    if (c.pkOver) warns.push(`${c.pkOver} gói nạp vượt quá số lần tối đa / lễ (chỉ tính tối đa).`);
    if (c.shopOver) warns.push(`${c.shopOver} vật phẩm tiệm thần bí vượt số lần đổi tối đa.`);
    if (c.shopLocked) warns.push(`${c.shopLocked} vật phẩm tiệm thần bí chưa đủ mốc NB tích lũy để đổi.`);
    $("warns").innerHTML = warns.map((w) => `<div>⚠ ${w}</div>`).join("");

    updateSaveState();
  }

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
    else if (el.dataset.kind === "num") v = el.value === "" ? "" : Math.max(0, Math.trunc(num(el.value)));
    else v = el.value;
    setPath(state, path, v);
    if (path.endsWith(".max")) {
      el.closest("tr").querySelectorAll(".stepper input").forEach(q => q.max = v || "");
    }
    update();
  }

  document.addEventListener("input", onField);
  document.addEventListener("change", e => {
    const el = e.target;
    if (el.dataset.kind === "num" && el.type === "number" && el.value !== "") {
      el.value = Math.max(+el.min, Math.trunc(num(el.value)));
      if (el.dataset.path.endsWith(".cnt")) el.value = Math.min(+el.value, 2);
      onField(e);
    }
  });

  document.addEventListener("click", e => {
    const mode = e.target.closest("[data-mode]");
    if (mode) {
      state.doubleLe = mode.dataset.mode === "1";
      buildAll();
      return;
    }
    const step = e.target.closest("[data-step]");
    if (step) {
      const el = step.parentElement.querySelector("input");
      el.value = Math.max(+el.min, Math.min(+el.max || Infinity, +el.value + Number(step.dataset.step)));
      el.dispatchEvent(new Event("input", { bubbles: true }));
      return;
    }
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

  $("btnReset").addEventListener("click", () => {
    if (!confirm("Đặt lại toàn bộ bảng dữ liệu và lựa chọn về mặc định? (Bấm Lưu sau đó để ghi đè dữ liệu đã lưu)")) return;
    state = defaultState();
    buildAll();
  });

  buildAll();
})();
