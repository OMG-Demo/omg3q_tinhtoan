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

  function valid(s) {
    const isMilestone = (list, n) => n === 0 || list.some(row => row[0] === n);
    const rank = n => n === "" || (["number", "string"].includes(typeof n) && /^\d+$/.test(String(n)) && Number.isSafeInteger(+n));
    return s && isMilestone(D.phoBan, s.phoBan) && isMilestone(D.thap, s.thap)
      && isMilestone(D.lucChien, s.lucChien) && Array.isArray(s.days) && s.days.length === D.days
      && s.days.every(d => d && typeof d.tg === "string" && typeof d.lg === "string" && Object.hasOwn(D.thapDaily.groups, d.tg) && Object.hasOwn(D.loiDai.groups, d.lg)
        && rank(d.tr) && rank(d.lr) && (d.done == null || typeof d.done === "boolean"));
  }

  function calc(s) {
    const pb = cumulative(D.phoBan, s.phoBan);
    const th = cumulative(D.thap, s.thap);
    const lc = cumulative(D.lucChien, s.lucChien, 0, 2);
    const milestone = pb.xu + th.xu + lc.xu;
    const days = s.days.map(d => ({
      t: rankReward(D.thapDaily, d.tg, d.tr), l: rankReward(D.loiDai, d.lg, d.lr)
    }));
    const sumT = days.reduce((n,d) => n + d.t, 0);
    const sumL = days.reduce((n,d) => n + d.l, 0);
    const daily = sumT + sumL, total = milestone + daily;
    return {pb, th, lc, milestone, days, sumT, sumL, daily, total, remain: D.target - total,
      pct: Math.min(100, total * 100 / D.target)};
  }

  const saved = UI.read(STORAGE_KEY);
  const baseline = valid(saved) ? saved : defaultState();
  if (UI.page === "home") {
    const c = calc(baseline);
    $("homeCmtg").innerHTML = `<div class="row"><span>${valid(saved) ? "Đã lưu" : "Mặc định"}</span><b>${percent(c.pct)}</b></div>
      <div class="value"><strong>${fmt(c.total)}</strong> / ${fmt(D.target)} xu</div>
      <div class="track ${c.remain <= 0 ? "done" : ""}"><div style="width:${c.pct}%"></div></div>
      <small>${c.remain > 0 ? "Còn thiếu " + fmt(c.remain) + " xu" : "Đã đạt mục tiêu"}</small>`;
    return;
  }
  const draft = UI.read(STORAGE_KEY + "_draft");
  let state = valid(draft) ? draft : structuredClone(baseline);
  const updateSaveState = UI.workspace({
    key: STORAGE_KEY, get: () => state, baseline, saved: valid(saved), valid,
    restore(data) { state = data; syncInputsFromState(); render(); },
    rows(s = state) {
      const c = calc(s);
      return [["Tổng", fmt(c.total) + " xu"], [c.remain > 0 ? "Thiếu" : "Dư", fmt(Math.abs(c.remain)) + " xu"],
        ["Tiến độ", percent(c.pct)], ["Phó Bản", fmt(c.pb.xu)], ["Tháp Ma Hồn", fmt(c.th.xu)],
        ["Lực Chiến", fmt(c.lc.xu)], ["Xếp hạng 15 ngày", fmt(c.daily)]];
    }
  });

  function percent(pct) { return pct.toLocaleString("vi-VN", { maximumFractionDigits: 1 }) + "%"; }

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
      opt.textContent = labelFn(row) + ' · ' + fmt(c.xu) + ' xu';
      sel.appendChild(opt);
    }
  }

  function groupOptions(table, selected) {
    return Object.entries(table.groups)
      .map(([k, g]) => `<option value="${k}"${k === selected ? " selected" : ""}>${g.label}</option>`)
      .join("");
  }

  function buildDays() {
    $("daysBody").innerHTML = state.days.map((d, i) => {
      const phase = {0: "Ngày 1–4", 4: "Ngày 5–11", 11: "Ngày 12–15"}[i];
      function game(title, table, group, rank, id, max) {
        return `<div class="game"><span>${title} · Top ${max}</span>
          <select aria-label="Nhóm ${title} ngày ${i+1}" data-i="${i}" data-f="${group}">${groupOptions(table,d[group])}</select>
          <input aria-label="Hạng ${title} ngày ${i+1}" type="number" min="1" inputmode="numeric" placeholder="Top" data-i="${i}" data-f="${rank}" value="${d[rank] === "" ? "" : Number(d[rank])}">
          <b class="xu" id="${id}${i}"></b></div>`;
      }
      return (phase ? `<h3 class="phase">${phase}</h3>` : "") + `<div class="day-grid day">
        <b>Ngày ${i+1}</b>
        <button class="collapse" aria-expanded="${i === 0 || i === 4 || i === 11}">Ngày ${i+1}</button>
        ${game("Tháp Ma Hồn", D.thapDaily, "tg", "tr", "xuT", 10)}
        ${game("Lôi Đài", D.loiDai, "lg", "lr", "xuL", 20)}
        <strong id="xuD${i}"></strong>
        <label><input type="checkbox" aria-label="Xong ngày ${i+1}" data-i="${i}" data-f="done" ${d.done ? "checked" : ""}><span>Xong</span></label>
      </div>`;
    }).join("");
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
    const {pb, th, lc, milestone, days, sumT, sumL, daily, total, remain, pct} = calc(state);
    for (const [id, part] of [["PhoBan",pb], ["Thap",th], ["LucChien",lc]]) {
      $("sub" + id).innerHTML = `${part.count} mốc <b>+${fmt(part.xu)} xu</b>`;
    }
    let completed = 0, earned = milestone;
    days.forEach(({t,l}, i) => {
      setXu($("xuT" + i), t);
      setXu($("xuL" + i), l);
      $("xuD" + i).textContent = fmt(t + l);
      if (state.days[i].done) { completed++; earned += t + l; }
    });
    const left = D.days - completed;
    $("pace").textContent = `Đã xong ${completed}/${D.days} ngày. ` + (earned >= D.target ? "Đã đạt mục tiêu." :
      left ? `Cần trung bình ${fmt(Math.ceil((D.target - earned) / left))} xu/ngày trong ${left} ngày còn lại, chỉ tính kết quả đã đánh dấu.` :
      `Còn thiếu ${fmt(remain)} xu.`);
    $("sumThapDaily").textContent = fmt(sumT);
    $("sumLoi").textContent = fmt(sumL);
    $("sumDaily2").textContent = fmt(daily);
    $("sumMilestone").textContent = fmt(milestone);
    $("sumDaily").textContent = fmt(daily);
    $("sumTotal").textContent = fmt(total);
    $("target").textContent = fmt(D.target);

    $("remainBox").className = remain > 0 ? "bad" : "good";
    $("remainLabel").textContent = remain > 0 ? "Còn thiếu" : remain === 0 ? "Vừa đủ" : "Vượt mục tiêu";
    $("remain").textContent = fmt(Math.abs(remain)) + " xu";
    $("progress").firstElementChild.style.width = pct + "%";
    $("progress").classList.toggle("done", remain <= 0);
    $("progressLabel").textContent = percent(pct);
    updateSaveState();
  }

  function setXu(el, v) {
    el.textContent = fmt(v);
    el.classList.toggle("zero", v === 0);
  }

  function bind() {
    $("selPhoBan").addEventListener("change", (e) => { state.phoBan = Number(e.target.value); render(); });
    $("selThap").addEventListener("change", (e) => { state.thap = Number(e.target.value); render(); });
    $("selLucChien").addEventListener("change", (e) => { state.lucChien = Number(e.target.value); render(); });

    const onDayInput = (e) => {
      const el = e.target;
      const i = el.dataset.i, f = el.dataset.f;
      if (i === undefined || !f) return;
      if (f === "done") {
        if (el.checked) state.days[i].done = true;
        else delete state.days[i].done;
      } else if (el.type === "number") state.days[i][f] = el.value === "" ? "" : String(Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, Math.trunc(Number(el.value)))));
      else state.days[i][f] = el.value;
      render();
    };
    $("daysBody").addEventListener("click", e => {
      const button = e.target.closest(".collapse");
      if (button) button.setAttribute("aria-expanded", button.getAttribute("aria-expanded") !== "true");
    });
    $("daysBody").addEventListener("input", onDayInput);
    $("daysBody").addEventListener("change", e => {
      const el = e.target;
      if (el.type === "number") el.value = state.days[el.dataset.i][el.dataset.f];
    });
    $("btnCopyDay1").onclick = () => {
      const [from,to] = $("range").value.split("-").map(Number);
      const source = state.days[from - 1];
      const group = $("copyGroup").checked;
      if (!confirm(`Chép hạng${group ? " và nhóm" : ""} ngày ${from} sang ngày ${from+1}–${to}?`)) return;
      for (const d of state.days.slice(from,to)) {
        d.tr = source.tr;
        d.lr = source.lr;
        if (group) { d.tg = source.tg; d.lg = source.lg; }
      }
      buildDays();
      render();
      UI.toast("Đã sao chép hạng");
    };

    $("btnClearDays").addEventListener("click", () => {
      if (!confirm("Xóa hạng và dấu hoàn thành của cả 15 ngày?")) return;
      state.days.forEach((d) => { d.tr = ""; d.lr = ""; delete d.done; });
      buildDays();
      render();
    });

    $("btnReset").addEventListener("click", () => {
      if (!confirm("Đặt lại tất cả về mặc định? (Bấm Lưu sau đó để ghi đè dữ liệu đã lưu)")) return;
      state = defaultState();
      syncInputsFromState();
      render();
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
