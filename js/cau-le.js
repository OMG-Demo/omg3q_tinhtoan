"use strict";

// Chấp nhận văn bản thuần và danh sách Markdown do ứng dụng chat sao chép.
function parseWishes(raw) {
  let text = raw.replace(/\r\n?/g, "\n").trim();
  const heading = text.match(/^#[ \t]+([^\n]+)/);
  if (heading) text = text.slice(heading[0].length).trim();
  text = text.replace(/\\\./g, ".").replace(/\\[ \t]*(?=\n|$)/g, "");
  // Tin nhắn đôi khi bị gộp thành một dòng. Chỉ tách theo thứ tự tăng dần
  // để giữ lại những con số trong nội dung (ví dụ ngày 24.12).
  const numbered = /^0*1[.)、:][ \t]*/.test(text);
  let expected = 1;
  if (numbered) {
    text = text.replace(/(^|\s)(\d{1,3})[.)、:](?=[ \t]|\p{L})[ \t]*/gu, (marker, space, n) => {
      if (+n !== expected) return marker;
      expected++;
      return "\n";
    });
  }
  const lines = text.split("\n")
    .map(line => line.trim().replace(/\\$/, "").replace(/^\d{1,3}[.)、:](?!\d)\s*/u, "").trim())
    .filter(Boolean);
  return { name: heading?.[1].trim() || "", lines, valid: lines.length === 50 || lines.length === 100 };
}

if (typeof document !== "undefined") {
  const $ = id => document.getElementById(id);
  const key = "omg3q_caule_progress_v1";
  let published, current, copied = new Set();
  let pendingCopy;

  function update() {
    const total = current.lines.length;
    $("copiedCount").textContent = `Đã copy ${copied.size}/${total}`;
    $("copyProgress").style.width = 100 * copied.size / total + "%";
    $("clearProgress").disabled = copied.size === 0;
    const hide = $("hideCopied").checked;
    $("complete").hidden = !(hide && copied.size === total);
    for (const [i, row] of Array.from($("wishList").children).entries()) {
      const done = copied.has(i);
      row.hidden = hide && done;
      row.classList.toggle("copied", done);
      const button = row.firstElementChild;
      button.textContent = done ? "✓ Copy" : "Copy";
      button.setAttribute("aria-label", (done ? "Copy lại câu " : "Copy câu ") + (i+1));
    }
  }

  function remember() {
    // Bản xem thử không ghi đè tiến độ danh sách chung.
    if (current !== published) return;
    try {
      localStorage.setItem(key, JSON.stringify({ name:current.name, lines:current.lines, copied:[...copied] }));
    } catch { /* Cho phép copy cả khi trình duyệt tắt lưu cục bộ. */ }
  }

  function show(list) {
    current = list;
    const preview = list !== published;
    const previous = UI.read(key);
    const same = !preview && previous?.name === list.name &&
      JSON.stringify(previous.lines) === JSON.stringify(list.lines) && Array.isArray(previous.copied);
    copied = new Set(same ? previous.copied.filter(i => Number.isInteger(i) && i >= 0 && i < list.lines.length) : []);
    $("eventName").textContent = list.name || "Danh sách câu lễ";
    $("eventInfo").textContent = preview ? "Bản xem thử trên máy này" : "Chạm Copy, rồi dán vào game.";
    $("backToList").hidden = !preview;
    $("loadError").hidden = true;
    $("wishes").hidden = false;
    $("hideCopied").checked = false;
    $("wishList").replaceChildren(...list.lines.map((line,i) => {
      const row = document.createElement("li");
      const button = document.createElement("button");
      const content = document.createElement("span");
      content.textContent = line;
      button.addEventListener("click", async () => {
        if (!await copyText(line) || list !== current) return;
        copied.add(i);
        remember();
        update();
        UI.toast("Đã copy câu " + (i + 1));
      });
      row.append(button, content);
      return row;
    }));
    update();
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // WebView nhúng trong game hoặc ứng dụng chat có thể chặn Clipboard API.
      $("manualText").value = text;
      $("manual").showModal();
      $("manualText").focus();
      $("manualText").select();
      return new Promise(resolve => { pendingCopy = resolve; });
    }
  }
  $("doneManual").onclick = () => $("manual").close("copied");
  $("cancelManual").onclick = () => $("manual").close("cancel");
  $("manual").onclose = () => {
    pendingCopy?.($("manual").returnValue === "copied");
    $("manual").returnValue = "";
    pendingCopy = null;
  };

  async function load() {
    $("loadError").hidden = true;
    $("eventName").textContent = "Đang tải câu lễ…";
    const url = location.protocol === "file:"
      ? "https://omg-demo.github.io/omg3q_tinhtoan/cau-le.txt" : "cau-le.txt";
    try {
      const response = await fetch(url, { cache:"no-cache" });
      if (!response.ok) throw Error();
      const parsed = parseWishes(await response.text());
      if (!parsed.valid) throw Error();
      published = parsed;
      if (!current) show(published);
    } catch {
      if (current) return;
      $("eventName").textContent = "Câu lễ";
      $("loadError").hidden = false;
    }
  }

  $("retry").onclick = load;
  $("backToList").onclick = () => {
    if (published) show(published);
    else {
      current = null;
      $("wishes").hidden = true;
      $("backToList").hidden = true;
      load();
    }
  };
  $("hideCopied").onchange = update;
  $("clearProgress").onclick = () => {
    if (!confirm("Xóa dấu đã copy trên máy này để bắt đầu lại?")) return;
    copied.clear();
    remember();
    update();
  };
  function draft() {
    const data = parseWishes($("rawWishes").value);
    data.name = $("newName").value.trim() || data.name;
    return data;
  }
  function validate() {
    const {lines, valid} = draft();
    $("parseStatus").textContent = valid ? `Đã tách ${lines.length} câu` : `${lines.length} câu · Cần 50 hoặc 100`;
    $("parseStatus").className = valid ? "good" : "muted";
    $("previewList").disabled = $("copyFile").disabled = !valid;
    $("fileStatus").textContent = "";
  }
  $("openEditor").onclick = () => {
    validate();
    $("editor").showModal();
  };
  $("closeEditor").onclick = () => $("editor").close();
  $("rawWishes").oninput = $("newName").oninput = validate;
  $("previewList").onclick = () => {
    const data = draft();
    if (!data.valid) return;
    $("editor").close();
    show(data);
    window.scrollTo(0,0);
  };
  $("copyFile").onclick = async () => {
    const data = draft();
    if (!data.valid) return;
    const text = (data.name ? "# " + data.name + "\n" : "") + data.lines.join("\n");
    if (await copyText(text)) $("fileStatus").textContent = "Đã copy nội dung. Mở GitHub để đăng.";
  };
  load();
}
