(function () {
  "use strict";

  const D = CMTG_DATA;
  const STORAGE_KEY = "omg3q_cmtg_v1";
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => n.toLocaleString("vi-VN");

  // ---------- Tính toán ----------

  // Tổng xu cộng dồn tất cả mốc có key <= selected. Trả về {xu, count}
  function cumulative(list, selected, keyIdx = 0, xuIdx = 1) {
    let xu = 0, count = 0;
    for (const row of list) {
      if (row[keyIdx] <= selected) { xu += row[xuIdx]; count++; }
    }
    return { xu, count };
  }

  // Xu theo hạng: tìm bậc chứa rank
  function rankReward(table, group, rank) {
    const g = table.groups[group];
    const r = parseInt(rank, 10);
    if (!g || !r || r < 1) return 0;
    for (let i = 0; i < table.tiers.length; i++) {
      const [from, to] = table.tiers[i];
      if (r >= from && r <= to) return g.rewards[i];
    }
    return 0;
  }

  // ---------- Trạng thái ----------

  // Nhóm mặc định theo ngày: [Tháp Ma Hồn, Lôi Đài]
  function defaultDayGroups(day) {
    if (day <= 4) return ["so", "nhe"];      // Ngày 1–4: Sơ + Hạng Nhẹ
    if (day <= 11) return ["trung", "long"]; // Ngày 5–11: Trung + Hạng Lông
    return ["cao", "nang"];                  // Ngày 12–15: Cao + Hạng Nặng
  }

  function defaultState() {
    const days = [];
    for (let i = 0; i < D.days; i++) {
      const g = defaultDayGroups(i + 1);
      days.push({ tg: g[0], tr: "", lg: g[1], lr: "" });
    }
    return {
      phoBan: D.defaults.phoBan,
      thap: D.defaults.thap,
      lucChien: D.defaults.lucChien,
      days,
    };
  }

  function loadState() {
    const base = defaultState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const s = JSON.parse(raw);
      const st = {
        phoBan: Number(s.phoBan ?? base.phoBan),
        thap: Number(s.thap ?? base.thap),
        lucChien: Number(s.lucChien ?? base.lucChien),
        days: base.days.map((d, i) => Object.assign({}, d, (s.days && s.days[i]) || {})),
      };
      return st;
    } catch (e) {
      return base;
    }
  }

  let state = loadState();
  let savedJson = localStorage.getItem(STORAGE_KEY);
  // Mốc so sánh để biết có thay đổi chưa lưu (chưa lưu lần nào thì so với mặc định)
  let baselineJson = savedJson || JSON.stringify(defaultState());

  // ---------- Dựng giao diện ----------

  function buildMilestoneSelect(sel, list, labelFn, keyIdx, xuIdx) {
    sel.innerHTML = "";
    const none = document.createElement("option");
    none.value = "0";
    none.textContent = "Chưa đạt mốc nào";
    sel.appendChild(none);
    for (const row of list) {
      const opt = document.createElement("option");
      opt.value = String(row[keyIdx]);
      const c = cumulative(list, row[keyIdx], keyIdx, xuIdx);
      opt.textContent = `${labelFn(row)}  —  cộng dồn ${fmt(c.xu)} xu`;
      sel.appendChild(opt);
    }
  }

  function groupOptions(table, selected) {
    return Object.entries(table.groups)
      .map(([k, g]) => `<option value="${k}"${k === selected ? " selected" : ""}>${g.label}</option>`)
      .join("");
  }

  function buildDays() {
    const body = $("daysBody");
    body.innerHTML = "";
    state.days.forEach((d, i) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td class="day">Ngày ${i + 1}</td>
        <td class="sep"><select data-i="${i}" data-f="tg">${groupOptions(D.thapDaily, d.tg)}</select></td>
        <td><input type="number" min="1" max="10" placeholder="-" data-i="${i}" data-f="tr" value="${d.tr}"></td>
        <td class="xu" id="xuT${i}">0</td>
        <td class="sep"><select data-i="${i}" data-f="lg">${groupOptions(D.loiDai, d.lg)}</select></td>
        <td><input type="number" min="1" max="20" placeholder="-" data-i="${i}" data-f="lr" value="${d.lr}"></td>
        <td class="xu" id="xuL${i}">0</td>
        <td class="sep total" id="xuD${i}">0</td>`;
      body.appendChild(tr);
    });
  }

  function buildRefTables() {
    const mk = (title, head, rows) =>
      `<div><b>${title}</b><table><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr>${rows
        .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`)
        .join("")}</table></div>`;
    const tierLabel = (t) => t.map(([a, b]) => (a === b ? `Top ${a}` : `Top ${a}–${b}`));
    $("refTables").innerHTML =
      mk("Quà Phó Bản", ["Chương", "Xu"], D.phoBan.map((r) => [r[0], fmt(r[1])])) +
      mk("Quà Lực Chiến", ["Mốc", "Xu"], D.lucChien.map((r) => [r[1], fmt(r[2])])) +
      mk("Quà Tháp Ma Hồn", ["Tầng", "Xu"], D.thap.map((r) => [r[0], fmt(r[1])])) +
      mk("Quà ngày Tháp Ma Hồn", ["Nhóm", ...tierLabel(D.thapDaily.tiers)],
        Object.values(D.thapDaily.groups).map((g) => [g.label, ...g.rewards.map(fmt)])) +
      mk("Lôi Đài tranh bá", ["Nhóm", ...tierLabel(D.loiDai.tiers)],
        Object.values(D.loiDai.groups).map((g) => [g.label, ...g.rewards.map(fmt)]));
  }

  function syncInputsFromState() {
    $("selPhoBan").value = String(state.phoBan);
    $("selThap").value = String(state.thap);
    $("selLucChien").value = String(state.lucChien);
    buildDays();
  }

  // ---------- Cập nhật kết quả ----------

  function render() {
    const pb = cumulative(D.phoBan, state.phoBan);
    const th = cumulative(D.thap, state.thap);
    const lc = cumulative(D.lucChien, state.lucChien, 0, 2);
    const milestone = pb.xu + th.xu + lc.xu;

    $("subPhoBan").innerHTML = `Nhận ${pb.count} mốc · <b>${fmt(pb.xu)}</b> xu`;
    $("subThap").innerHTML = `Nhận ${th.count} mốc · <b>${fmt(th.xu)}</b> xu`;
    $("subLucChien").innerHTML = `Nhận ${lc.count} mốc · <b>${fmt(lc.xu)}</b> xu`;

    let sumT = 0, sumL = 0;
    state.days.forEach((d, i) => {
      const t = rankReward(D.thapDaily, d.tg, d.tr);
      const l = rankReward(D.loiDai, d.lg, d.lr);
      sumT += t; sumL += l;
      setXu($("xuT" + i), t);
      setXu($("xuL" + i), l);
      $("xuD" + i).textContent = fmt(t + l);
    });
    const daily = sumT + sumL;
    const total = milestone + daily;
    const remain = D.target - total;

    $("sumThapDaily").textContent = fmt(sumT);
    $("sumLoi").textContent = fmt(sumL);
    $("sumDaily2").textContent = fmt(daily);
    $("sumMilestone").textContent = fmt(milestone);
    $("sumDaily").textContent = fmt(daily);
    $("sumTotal").textContent = fmt(total);
    $("target").textContent = fmt(D.target);

    const box = $("remainBox");
    if (remain > 0) {
      box.className = "stat bad";
      $("remainLabel").textContent = "Còn thiếu";
      $("remain").textContent = fmt(remain);
    } else {
      box.className = "stat ok";
      $("remainLabel").textContent = remain === 0 ? "Vừa đủ!" : "Đủ rồi, dư";
      $("remain").textContent = fmt(-remain);
    }

    const pct = Math.min(100, (total / D.target) * 100);
    $("progress").firstElementChild.style.width = pct + "%";
    $("progress").classList.toggle("done", remain <= 0);
    $("progressLabel").textContent = `${fmt(total)} / ${fmt(D.target)} (${pct.toFixed(1)}%)`;

    updateSaveState();
  }

  function setXu(el, v) {
    el.textContent = fmt(v);
    el.classList.toggle("zero", v === 0);
  }

  // ---------- Lưu ----------

  function isDirty() {
    return JSON.stringify(state) !== baselineJson;
  }

  function updateSaveState() {
    const dirty = isDirty();
    const el = $("saveState");
    $("btnSave").classList.toggle("dirty", dirty);
    el.classList.toggle("dirty", dirty);
    if (dirty) el.textContent = "● Có thay đổi chưa lưu";
    else if (savedJson) el.textContent = "✓ Đã lưu trên máy này";
    else el.textContent = "Chưa lưu lần nào";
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

  function bind() {
    $("selPhoBan").addEventListener("change", (e) => { state.phoBan = Number(e.target.value); render(); });
    $("selThap").addEventListener("change", (e) => { state.thap = Number(e.target.value); render(); });
    $("selLucChien").addEventListener("change", (e) => { state.lucChien = Number(e.target.value); render(); });

    const onDayInput = (e) => {
      const el = e.target;
      const i = el.dataset.i, f = el.dataset.f;
      if (i === undefined || !f) return;
      state.days[i][f] = el.value;
      render();
    };
    $("daysBody").addEventListener("input", onDayInput);
    $("daysBody").addEventListener("change", onDayInput);

    $("btnCopyDay1").addEventListener("click", () => {
      const d1 = state.days[0];
      state.days = state.days.map(() => Object.assign({}, d1));
      buildDays();
      render();
    });

    $("btnClearDays").addEventListener("click", () => {
      if (!confirm("Xóa hạng đã nhập của cả 15 ngày?")) return;
      state.days.forEach((d) => { d.tr = ""; d.lr = ""; });
      buildDays();
      render();
    });

    $("btnSave").addEventListener("click", save);

    $("btnReset").addEventListener("click", () => {
      if (!confirm("Đặt lại tất cả về mặc định? (Bấm Lưu sau đó để ghi đè dữ liệu đã lưu)")) return;
      state = defaultState();
      syncInputsFromState();
      render();
    });

    // Ctrl+S để lưu
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); save(); }
    });

    window.addEventListener("beforeunload", (e) => {
      if (isDirty()) { e.preventDefault(); e.returnValue = ""; }
    });
  }

  // ---------- Khởi động ----------

  buildMilestoneSelect($("selPhoBan"), D.phoBan, (r) => `Chương ${r[0]}`, 0, 1);
  buildMilestoneSelect($("selThap"), D.thap, (r) => `Tầng ${r[0]}`, 0, 1);
  buildMilestoneSelect($("selLucChien"), D.lucChien, (r) => r[1], 0, 2);
  buildRefTables();
  syncInputsFromState();
  bind();
  render();
})();
