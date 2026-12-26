"use strict";

const UI = (() => {
  const $ = id => document.getElementById(id);
  const page = document.body.className;
  // Đọc lại bản lưu khi trình duyệt khôi phục trang chủ từ bộ nhớ đệm.
  if (page === "home") window.addEventListener("pageshow", e => {
    if (e.persisted) location.reload();
  });
  const icons = {
    home: "M3 10 12 3l9 7v11h-6v-7H9v7H3z",
    gem: "M2 9l5-6h10l5 6-10 12zM2 9h20M12 21 8 9l4-6 4 6z",
    coins: "M3 6a7 3 0 1 0 14 0 7 3 0 1 0-14 0M3 6v9c0 2 3 3 6 3M3 11q2 3 7 2M17 6v3M12 16a5 5 0 1 0 10 0 5 5 0 1 0-10 0",
    arrow: "M4 12h16m-6-6 6 6-6 6",
    sun: "M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1",
    moon: "M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z",
    device: "M4 3h16v14H4zM8 21h8m-4-4v4",
    save: "M4 3h12l5 5v13H3V3zM8 3v6h8V3M7 21v-8h10v8",
    more: "M5 12h.5m6.25 0h.5m6.25 0h.5",
    mail: "M2 5h20v14H2zM2 6l10 7 10-7",
    gift: "M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8C-2 8 9-5 12 8c14 0 3-13 0 0Z",
    trophy: "M7 3h10v7a5 5 0 0 1-10 0zM7 5H3q0 7 5 7M17 5h4q0 7-5 7m-4 3v6m-5 0h10",
    book: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
    map: "M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15",
    tower: "M12 2Q9 7 4 8h16Q15 7 12 2ZM8 8v4l-5 2h18l-5-2V8M7 14v6h10v-6M4 21h16",
    swords: "M3 3l4 1 12 13-2 2L4 7zM15 21l6-6m-3 3 3 3M14 8l4-4 3-1-1 4-4 4m-7 4-6 6m0-6 6 6",
    copy: "M9 9h12v12H9zM5 15H3V3h12v2",
    shop: "M3 10l2-7h14l2 7q-2 4-6 1-3 3-6 0-4 3-6-1M5 13v8h14v-8m-9 8v-6h4v6",
    return: "M4 4v6h6m-6 0a8 8 0 1 1 1 8",
    box: "M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10M8 4l9 5",
    close: "M5 5l14 14M5 19 19 5"
  };
  const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[name]}"/></svg>`;
  const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  function write(key, value) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch { return false; }
  }
  function toast(message) {
    $("toast").textContent = message;
    $("toast").classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => $("toast").classList.remove("show"), 2600);
  }
  const links = [["home", "Trang chủ", "home"], ["cmtg", "Skin Tử CMTG", "gem"], ["nap", "Tính nạp", "coins"], ["cau-le", "Câu chúc", "mail"]];
  $("header").innerHTML = `<div class="bar">
    <a href="index.html" class="brand"><img src="assets/crest.svg" alt="">OMG3Q <b>Tools</b></a>
    <nav aria-label="Điều hướng chính">${links.map(([id, label, name]) =>
      `<a href="${id === "home" ? "index" : id}.html" ${id === page ? 'aria-current="page"' : ""}>${icon(name)}${label}</a>`
    ).join("")}</nav>
    <button id="theme"></button></div>`;
  function setTheme(light) {
    document.documentElement.classList.toggle("light", light);
    $("theme").innerHTML = icon(light ? "moon" : "sun");
    $("theme").title = light ? "Chế độ tối" : "Chế độ sáng";
  }
  setTheme(read("omg3q_light"));
  $("theme").onclick = () => {
    const light = !document.documentElement.classList.contains("light");
    setTheme(light);
    write("omg3q_light", light);
  };
  document.querySelectorAll("[data-icon]").forEach(el => el.outerHTML = icon(el.dataset.icon));
  document.querySelectorAll("[data-tab], [data-go]").forEach(button => {
    button.onclick = () => {
      const id = button.dataset.tab || button.dataset.go;
      document.querySelectorAll("[data-tab]").forEach(tab => {
        const active = tab.dataset.tab === id;
        tab.setAttribute("aria-pressed", active);
        $(tab.dataset.tab).hidden = !active;
      });
      if (button.dataset.go) document.querySelector(`[data-tab="${id}"]`).focus();
      if (document.querySelector(".tabs").getBoundingClientRect().top < 90) window.scrollTo(0,0);
    };
  });

  function download(url, ext) {
    const link = document.createElement("a");
    link.download = `omg3q-${page}.${ext}`;
    link.href = url;
    link.click();
  }

  async function exportImage(rows) {
    await document.fonts.ready;
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 252 + rows.length * 86;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#121328";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    function line(text, y, size, color, right = false) {
      ctx.font = `700 ${size}px "Be Vietnam Pro", sans-serif`;
      ctx.fillStyle = color;
      ctx.textAlign = right ? "right" : "left";
      ctx.fillText(text, right ? 1016 : 64, y, y < 200 ? 900 : 460);
    }
    line("OMG3Q  /  TOOLS", 75, 32, "#bcabff");
    line(document.querySelector("h1").textContent, 160, 54, "#fff");
    rows.forEach(([label, value], i) => {
      const y = 244 + i * 86;
      ctx.fillStyle = "#302c50";
      ctx.fillRect(64, y - 56, 952, 2);
      line(label, y, 31, "#c0c1d8");
      line(value, y, 35, "#ffcf6a", true);
    });
    download(canvas.toDataURL(), "png");
  }

  // Bản lưu chính, nháp và các phương án dùng khóa riêng.
  function workspace({ key, get, restore, valid, rows, baseline, saved }) {
    const draftKey = key + "_draft";
    const plansKey = key + "_plans";
    let dirty = false, backedUp = false;
    $("actions").innerHTML = `<span id="saveState" role="status"></span>
      <button class="primary" id="btnSave">${icon("save")}Lưu</button>
      <button id="more" aria-label="Tùy chọn" title="Tùy chọn">${icon("more")}</button>
      <dialog id="options" aria-labelledby="optionsTitle">
        <div class="row"><h2 id="optionsTitle">Tùy chọn</h2><button id="close" aria-label="Đóng">${icon("close")}</button></div>
        <div class="choices">
          ${page === "nap" ? '<button id="btnEdit" data-action="toggle-edit">Sửa bảng dữ liệu</button>' : ""}
          <button id="png">Tải ảnh kết quả</button>
          <button id="export">Xuất JSON</button><button id="import">Nhập JSON</button>
          <input hidden id="file" type="file" accept=".json,application/json">
          <button id="revert">Bỏ nháp</button><button class="danger" id="btnReset">Đặt lại mặc định</button>
        </div>
        <h3>So sánh phương án</h3>
        <form class="row" id="addPlan">
          <input id="planName" placeholder="Tên phương án" aria-label="Tên phương án" maxlength="40" required>
          <button>Thêm</button>
        </form>
        <div id="plans"></div>
      </dialog>`;
    const modal = $("options");
    modal.addEventListener("close", () => document.body.append($("toast")));
    $("more").onclick = () => { listPlans(); modal.append($("toast")); modal.showModal(); };
    $("close").onclick = () => modal.close();
    modal.querySelector(".choices").onclick = e => { if (e.target.closest("button")) modal.close(); };
    $("png").onclick = () => exportImage(rows());
    $("export").onclick = () => download("data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(get(), null, 2)), "json");
    $("import").onclick = () => $("file").click();
    $("file").onchange = async () => {
      const file = $("file").files[0];
      if (!file) return;
      $("file").value = "";
      try {
        if (file.size > 2000000) throw Error();
        const data = JSON.parse(await file.text());
        if (!valid(data)) throw Error();
        if (confirm("Thay dữ liệu đang xem bằng tệp này? Bản đã lưu vẫn giữ nguyên cho tới khi bạn bấm Lưu.")) restore(data);
      } catch { toast("Tệp không phù hợp với công cụ này."); }
    };
    const plans = () => {
      const list = read(plansKey);
      return Array.isArray(list) ? list.filter(p => p && valid(p.data)) : [];
    };
    function listPlans() {
      $("plans").replaceChildren();
      const list = plans();
      [null, ...list].forEach((plan, i) => {
        const box = document.createElement("div");
        const name = document.createElement("b");
        name.textContent = plan ? plan.name : "Đang xem";
        const detail = document.createElement("p");
        detail.textContent = rows(plan?.data).slice(0, 3).map(([k,v]) => k + " " + v).join(" · ");
        box.append(name, detail);
        if (plan) {
          const open = document.createElement("button");
          open.textContent = "Áp dụng";
          open.onclick = () => {
            if (dirty && !confirm("Thay bản nháp bằng phương án này?")) return;
            modal.close();
            restore(plan.data);
          };
          const remove = document.createElement("button");
          remove.className = "danger";
          remove.textContent = "Xóa";
          remove.onclick = () => {
            if (confirm("Xóa phương án này?")) {
              list.splice(i - 1, 1);
              if (write(plansKey, list)) listPlans();
              else toast("Không thể xóa phương án.");
            }
          };
          box.append(open, remove);
        }
        $("plans").append(box);
      });
    }
    $("addPlan").onsubmit = e => {
      e.preventDefault();
      const name = $("planName").value.trim();
      if (!name) return;
      if (!write(plansKey, [{name, data:get()}, ...plans()])) return toast("Không thể lưu phương án.");
      $("planName").value = "";
      listPlans();
    };
    function refresh() {
      dirty = JSON.stringify(get()) !== JSON.stringify(baseline);
      backedUp = write(draftKey, dirty ? get() : null);
      $("btnSave").classList.toggle("dirty", dirty);
      $("revert").disabled = !dirty;
      $("saveState").textContent = dirty ? (backedUp ? "Đã lưu nháp" : "Chưa lưu") : (saved ? "Đã lưu" : "Mặc định");
    }
    $("revert").onclick = () => { if (confirm("Bỏ bản nháp hiện tại?")) restore(structuredClone(baseline)); };
    $("btnSave").onclick = () => {
      if (!write(key, get())) return toast("Không thể lưu. Hãy kiểm tra bộ nhớ trình duyệt.");
      baseline = structuredClone(get());
      saved = true;
      refresh();
      toast("Đã lưu trên máy này");
    };
    document.addEventListener("keydown", e => {
      if (!modal.open && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        $("btnSave").click();
      }
    });
    window.addEventListener("beforeunload", e => {
      if (dirty && !backedUp) { e.preventDefault(); e.returnValue = ""; }
    });
    return refresh;
  }
  return { read, toast, workspace, page };
})();
