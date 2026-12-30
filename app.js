const STORAGE_KEY = "order_up_kitchen_v1";
const LANES = ["To Do", "In Progress", "Served"];

const starterOrders = [
  { id: "t1", title: "Print A3 posters for SJT", deadline: offsetDate(1), priority: "Rush", chef: "Riya", lane: "To Do" },
  { id: "t2", title: "Confirm SJT 204 projector", deadline: offsetDate(0), priority: "Normal", chef: "Aarav", lane: "In Progress" },
  { id: "t3", title: "Order chai cups for 60", deadline: offsetDate(-1), priority: "Rush", chef: "Kabir", lane: "To Do" },
  { id: "t4", title: "Draft event teaser caption", deadline: offsetDate(2), priority: "Prep", chef: "Riya", lane: "Served" }
];

function offsetDate(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function loadOrders() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : starterOrders;
  } catch {
    return starterOrders;
  }
}

let orders = loadOrders();
let pendingChatOrders = [];

function saveOrders() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
}

function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function renderSummary() {
  const total = orders.length;
  const served = orders.filter((o) => o.lane === "Served").length;
  const pending = total - served;

  const byChef = {};
  for (const o of orders) {
    byChef[o.chef] = (byChef[o.chef] || 0) + 1;
  }

  const chefSelect = document.getElementById("filter-chef");
  const currentChef = chefSelect.value;
  chefSelect.innerHTML =
    `<option value="ALL">All chefs</option>` +
    Object.keys(byChef)
      .sort()
      .map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
      .join("");
  if (Object.keys(byChef).includes(currentChef)) chefSelect.value = currentChef;

  const pills = Object.entries(byChef)
    .map(([name, count]) => `<span class="pill">${escapeHtml(name)}: ${count}</span>`)
    .join("");

  document.getElementById("summary").innerHTML = `
    <div class="stat"><span>Total Orders</span><strong>${total}</strong></div>
    <div class="stat"><span>Pending</span><strong>${pending}</strong></div>
    <div class="stat"><span>Served</span><strong>${served}</strong></div>
    <div class="stat"><span>Chef Load</span><div class="chef-pills">${pills || "No chefs yet"}</div></div>
  `;
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

function renderBoard() {
  renderSummary();
  const q = document.getElementById("search-input").value.trim().toLowerCase();
  const chefFilter = document.getElementById("filter-chef").value;
  const priorityFilter = document.getElementById("filter-priority").value;
  const today = todayISO();

  for (const lane of LANES) {
    const items = orders.filter((o) => {
      if (o.lane !== lane) return false;
      if (chefFilter !== "ALL" && o.chef !== chefFilter) return false;
      if (priorityFilter !== "ALL" && o.priority !== priorityFilter) return false;
      if (q && !`${o.title} ${o.chef}`.toLowerCase().includes(q)) return false;
      return true;
    });

    document.getElementById(`count-${lane}`).textContent = items.length;
    const list = document.getElementById(`lane-${lane}`);
    list.innerHTML = "";

    for (const o of items) {
      const idx = LANES.indexOf(o.lane);
      const isOverdue = o.lane !== "Served" && o.deadline < today;

      const card = document.createElement("article");
      card.className = `ticket${isOverdue ? " overdue" : ""}`;
      card.dataset.priority = o.priority;
      card.draggable = true;
      card.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/plain", o.id));

      card.innerHTML = `
        <div class="ticket-title">${escapeHtml(o.title)}</div>
        <div class="ticket-meta">
          Chef: <strong>${escapeHtml(o.chef)}</strong> · ${o.priority} · Due ${o.deadline}
          ${isOverdue ? " · <strong>OVERDUE</strong>" : ""}
        </div>
        <div class="ticket-actions">
          ${idx > 0 ? `<button type="button" data-move="${LANES[idx - 1]}">← ${LANES[idx - 1]}</button>` : ""}
          ${idx < LANES.length - 1 ? `<button type="button" data-move="${LANES[idx + 1]}">${LANES[idx + 1]} →</button>` : ""}
          <button type="button" data-edit="1">Edit</button>
          <button type="button" data-del="1">Delete</button>
        </div>
      `;

      card.querySelectorAll("[data-move]").forEach((btn) => {
        btn.addEventListener("click", () => {
          o.lane = btn.dataset.move;
          saveOrders();
          renderBoard();
        });
      });

      card.querySelector("[data-edit]").addEventListener("click", () => startEdit(o));
      card.querySelector("[data-del]").addEventListener("click", () => {
        orders = orders.filter((x) => x.id !== o.id);
        saveOrders();
        renderBoard();
      });

      list.appendChild(card);
    }
  }
}

document.querySelectorAll(".lane").forEach((laneEl) => {
  laneEl.addEventListener("dragover", (e) => {
    e.preventDefault();
    laneEl.classList.add("drag-over");
  });
  laneEl.addEventListener("dragleave", () => laneEl.classList.remove("drag-over"));
  laneEl.addEventListener("drop", (e) => {
    e.preventDefault();
    laneEl.classList.remove("drag-over");
    const id = e.dataTransfer.getData("text/plain");
    const found = orders.find((o) => o.id === id);
    if (found) {
      found.lane = laneEl.dataset.lane;
      saveOrders();
      renderBoard();
    }
  });
});

function startEdit(order) {
  document.getElementById("edit-id").value = order.id;
  document.getElementById("title-input").value = order.title;
  document.getElementById("deadline-input").value = order.deadline;
  document.getElementById("priority-input").value = order.priority;
  document.getElementById("chef-input").value = order.chef;
  document.getElementById("form-heading").textContent = "Update Order";
  document.getElementById("save-btn").textContent = "Save Changes";
  document.getElementById("cancel-edit-btn").hidden = false;
  document.getElementById("form-error").textContent = "";
}

function resetForm() {
  document.getElementById("order-form").reset();
  document.getElementById("edit-id").value = "";
  document.getElementById("form-heading").textContent = "Fire a New Order";
  document.getElementById("save-btn").textContent = "Pin Order";
  document.getElementById("cancel-edit-btn").hidden = true;
  document.getElementById("form-error").textContent = "";
}

document.getElementById("cancel-edit-btn").addEventListener("click", resetForm);

document.getElementById("order-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const editId = document.getElementById("edit-id").value;
  const title = document.getElementById("title-input").value.trim();
  const deadline = document.getElementById("deadline-input").value;
  const priority = document.getElementById("priority-input").value;
  const chef = document.getElementById("chef-input").value.trim();
  const errorEl = document.getElementById("form-error");

  if (!title || !chef || !deadline || Number.isNaN(Date.parse(deadline))) {
    errorEl.textContent = "Fill in a title, valid deadline date, and chef name.";
    return;
  }

  if (editId) {
    const target = orders.find((o) => o.id === editId);
    if (target) Object.assign(target, { title, deadline, priority, chef });
  } else {
    orders.unshift({ id: `t-${Date.now()}`, title, deadline, priority, chef, lane: "To Do" });
  }

  saveOrders();
  resetForm();
  renderBoard();
});

document.getElementById("parse-chat-btn").addEventListener("click", () => {
  const raw = document.getElementById("chat-input").value;
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  pendingChatOrders = lines.map((line, i) => {
    const parts = line.split(":");
    const chef = parts.length > 1 ? parts[0].trim() : "Unassigned";
    const text = (parts.length > 1 ? parts.slice(1).join(":") : line).trim();
    const rush = /asap|urgent|tonight|now/i.test(text);
    return { key: i, chef, title: text, priority: rush ? "Rush" : "Normal", deadline: offsetDate(1) };
  });

  const preview = document.getElementById("chat-preview");
  if (!pendingChatOrders.length) {
    preview.innerHTML = `<p class="error-text">Paste at least one chat line first.</p>`;
    return;
  }

  preview.innerHTML =
    pendingChatOrders
      .map(
        (item) =>
          `<label class="chat-item"><input type="checkbox" checked data-chat="${item.key}" /> ` +
          `<strong>${escapeHtml(item.chef)}</strong>: ${escapeHtml(item.title)} (${item.priority})</label>`
      )
      .join("") +
    `<button type="button" id="approve-chat-btn" class="btn-primary" style="margin-top:8px">Add Checked to To Do</button>`;

  document.getElementById("approve-chat-btn").addEventListener("click", () => {
    preview.querySelectorAll("[data-chat]:checked").forEach((box) => {
      const picked = pendingChatOrders[Number(box.dataset.chat)];
      orders.unshift({
        id: `chat-${Date.now()}-${picked.key}`,
        title: picked.title,
        deadline: picked.deadline,
        priority: picked.priority,
        chef: picked.chef,
        lane: "To Do"
      });
    });
    document.getElementById("chat-input").value = "";
    preview.innerHTML = "";
    saveOrders();
    renderBoard();
  });
});

document.getElementById("qr-btn").addEventListener("click", () => {
  const link = document.getElementById("qr-url-input").value.trim();
  const out = document.getElementById("qr-output");
  if (!link.startsWith("http")) {
    out.innerHTML = `<p class="error-text">Enter a full link starting with https://</p>`;
    return;
  }
  const src = [
  "https://",
  "api.",
  "qrserver.com",
  "/v1/create-qr-code/",
  "?size=150x150&data=",
  encodeURIComponent(link)
].join("");

  out.innerHTML = `<img src="${src}" alt="Event registration QR code" />`;
});

async function loadWeather() {
  const box = document.getElementById("weather-box");
  box.textContent = "Checking campus rain risk...";
  try {
    const url = [
  "https://",
  "api.",
  "open-meteo.com",
  "/v1/forecast",
  "?latitude=12.9692&longitude=79.1559",
  "&daily=precipitation_probability_max&forecast_days=3&timezone=auto"
].join("");


    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const chance = data.daily.precipitation_probability_max[2] ?? 0;
    box.textContent =
      chance >= 40
        ? `Event day rain risk: ${chance}% — keep SJT 204 ready`
        : `Event day rain risk: ${chance}% — outdoor booth looks clear`;
  } catch {
    box.innerHTML = `<span>Weather check unavailable.</span> <button type="button" id="retry-weather">Retry</button>`;
    document.getElementById("retry-weather").addEventListener("click", loadWeather);
  }
}

["search-input", "filter-chef", "filter-priority"].forEach((id) => {
  document.getElementById(id).addEventListener("input", renderBoard);
  document.getElementById(id).addEventListener("change", renderBoard);
});

renderBoard();
loadWeather();
