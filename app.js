
window.addEventListener("DOMContentLoaded", function () {
  const API = "/api";

  const state = {
    users: [],
    transactions: [],
    currentUser: null,
  };

  // --- DOM refs: landing ---
  const landingEl      = document.getElementById("landing");
  const userNameInput  = document.getElementById("user-name-input");
  const addUserBtn     = document.getElementById("add-user-btn");
  const nameError      = document.getElementById("name-error");
  const userListEl     = document.getElementById("user-list");

  // --- DOM refs: tracker ---
  const trackerEl       = document.getElementById("tracker");
  const backBtn         = document.getElementById("back-btn");
  const currentUserEl   = document.getElementById("current-user");
  const form            = document.getElementById("transaction-form");
  const descriptionInput = document.getElementById("description");
  const amountInput     = document.getElementById("amount");
  const typeInput       = document.getElementById("type");
  const categoryInput   = document.getElementById("category");
  const dateInput       = document.getElementById("date");
  const transactionsList = document.getElementById("transactions-list");
  const totalIncomeEl   = document.getElementById("total-income");
  const totalExpenseEl  = document.getElementById("total-expense");
  const balanceEl       = document.getElementById("balance");
  const filterType      = document.getElementById("filter-type");
  const searchInput     = document.getElementById("search");
  const clearBtn        = document.getElementById("clear-btn");
  const descError       = document.getElementById("description-error");
  const amountError     = document.getElementById("amount-error");

  // --- Utility ---

  function formatCurrency(value) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "BTN",
    }).format(value);
  }

  function formatDate(dateStr) {
    if (!dateStr) return "";
    const [y, m, d] = dateStr.split("-");
    return d + "/" + m + "/" + y;
  }

  function userPath(name) {
    return API + "/users/" + encodeURIComponent(name);
  }

  // --- Screen switching ---

  function showLanding() {
    state.currentUser = null;
    state.transactions = [];
    trackerEl.hidden = true;
    landingEl.hidden = false;
    loadUsers();
  }

  async function showTracker(name) {
    state.currentUser = name;
    currentUserEl.textContent = name + "’s Budget";
    landingEl.hidden = true;
    trackerEl.hidden = false;
    filterType.value = "all";
    searchInput.value = "";
    dateInput.valueAsDate = new Date();
    await loadTransactions();
  }

  // --- API helpers ---

  async function loadUsers() {
    setUserListLoading(true);
    try {
      const res = await fetch(API + "/users");
      state.users = await res.json();
    } catch {
      state.users = [];
    }
    setUserListLoading(false);
    renderUserList();
  }

  async function loadTransactions() {
    try {
      const res = await fetch(userPath(state.currentUser) + "/transactions");
      state.transactions = await res.json();
    } catch {
      state.transactions = [];
    }
    renderTransactions();
  }

  // --- Landing screen ---

  function setUserListLoading(on) {
    while (userListEl.firstChild) userListEl.removeChild(userListEl.firstChild);
    if (on) {
      const p = document.createElement("p");
      p.className = "no-users";
      p.textContent = "Loading…";
      userListEl.appendChild(p);
    }
  }

  function renderUserList() {
    while (userListEl.firstChild) userListEl.removeChild(userListEl.firstChild);

    if (state.users.length === 0) {
      const p = document.createElement("p");
      p.className = "no-users";
      p.textContent = "No users yet — add your name above.";
      userListEl.appendChild(p);
      return;
    }

    state.users.forEach(function (name) {
      const btn = document.createElement("button");
      btn.className = "user-card";
      btn.type = "button";

      const initial = document.createElement("span");
      initial.className = "user-initial";
      initial.textContent = name[0].toUpperCase();

      const label = document.createElement("span");
      label.textContent = name;

      btn.appendChild(initial);
      btn.appendChild(label);
      btn.addEventListener("click", function () { showTracker(name); });
      userListEl.appendChild(btn);
    });
  }

  addUserBtn.addEventListener("click", async function () {
    const name = userNameInput.value.trim();
    nameError.textContent = "";
    if (!name) {
      nameError.textContent = "Please enter a name.";
      return;
    }
    addUserBtn.disabled = true;
    try {
      const res = await fetch(API + "/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (res.status === 409) {
        nameError.textContent =
          "That name already exists — click on it below.";
        return;
      }
      if (!res.ok) throw new Error();
      userNameInput.value = "";
      await loadUsers();
    } catch {
      nameError.textContent = "Could not add user. Is the server running?";
    } finally {
      addUserBtn.disabled = false;
    }
  });

  userNameInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") addUserBtn.click();
  });

  backBtn.addEventListener("click", showLanding);

  // --- Tracker ---

  function validateForm() {
    let valid = true;
    descError.textContent = "";
    amountError.textContent = "";
    const desc = descriptionInput.value.trim();
    const amount = parseFloat(amountInput.value);
    if (!desc) {
      descError.textContent = "Please enter a description.";
      valid = false;
    }
    if (Number.isNaN(amount) || amount <= 0) {
      amountError.textContent = "Enter an amount greater than 0.";
      valid = false;
    }
    return valid;
  }

  function createTransactionElement(tx) {
    const li = document.createElement("li");

    const left = document.createElement("div");
    left.className = "tx-left";

    const meta = document.createElement("div");
    meta.className = "tx-meta";

    const desc = document.createElement("div");
    desc.textContent = tx.description;

    const sub = document.createElement("small");
    sub.style.color = "#6b7280";
    sub.textContent =
      tx.category + (tx.date ? " · " + formatDate(tx.date) : "");

    meta.appendChild(desc);
    meta.appendChild(sub);

    const amountEl = document.createElement("div");
    amountEl.className =
      "tx-amount " + (tx.type === "income" ? "income" : "expense");
    amountEl.textContent =
      (tx.type === "income" ? "+" : "-") +
      formatCurrency(Math.abs(tx.amount));

    left.appendChild(meta);
    li.appendChild(left);
    li.appendChild(amountEl);

    const actions = document.createElement("div");
    actions.className = "tx-actions";

    const delBtn = document.createElement("button");
    delBtn.className = "btn delete-btn";
    delBtn.type = "button";
    delBtn.textContent = "Delete";
    delBtn.dataset.id = tx.id;
    actions.appendChild(delBtn);
    li.appendChild(actions);

    return li;
  }

  function renderTransactions() {
    while (transactionsList.firstChild)
      transactionsList.removeChild(transactionsList.firstChild);

    const filter = filterType.value;
    const q = searchInput.value.trim().toLowerCase();

    const filtered = state.transactions.filter(function (tx) {
      if (filter !== "all" && tx.type !== filter) return false;
      if (
        q &&
        !(
          tx.description.toLowerCase().includes(q) ||
          tx.category.toLowerCase().includes(q)
        )
      )
        return false;
      return true;
    });

    filtered.sort(function (a, b) {
      return (b.date || "").localeCompare(a.date || "");
    });

    filtered.forEach(function (tx) {
      transactionsList.appendChild(createTransactionElement(tx));
    });

    updateSummary();
  }

  function updateSummary() {
    const income = state.transactions
      .filter(function (t) { return t.type === "income"; })
      .reduce(function (s, t) { return s + t.amount; }, 0);
    const expense = state.transactions
      .filter(function (t) { return t.type === "expense"; })
      .reduce(function (s, t) { return s + t.amount; }, 0);
    totalIncomeEl.textContent = formatCurrency(income);
    totalExpenseEl.textContent = formatCurrency(expense);
    balanceEl.textContent = formatCurrency(income - expense);
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;

    const tx = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      description: descriptionInput.value.trim(),
      amount: Math.abs(parseFloat(amountInput.value)),
      type: typeInput.value,
      category: categoryInput.value,
      date: dateInput.value,
    };

    try {
      const res = await fetch(
        userPath(state.currentUser) + "/transactions",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(tx),
        }
      );
      if (!res.ok) throw new Error();
      state.transactions.push(tx);
      renderTransactions();
      form.reset();
      dateInput.valueAsDate = new Date();
    } catch {
      alert("Could not save transaction. Is the server running?");
    }
  }

  async function handleListClick(e) {
    if (!e.target || !e.target.matches(".delete-btn")) return;
    const id = e.target.dataset.id;
    try {
      const res = await fetch(
        userPath(state.currentUser) +
          "/transactions/" +
          encodeURIComponent(id),
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error();
      state.transactions = state.transactions.filter(
        function (t) { return t.id !== id; }
      );
      renderTransactions();
    } catch {
      alert("Could not delete transaction. Is the server running?");
    }
  }

  async function clearAll() {
    if (!confirm("Clear all transactions for " + state.currentUser + "?"))
      return;
    try {
      const res = await fetch(
        userPath(state.currentUser) + "/transactions",
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error();
      state.transactions = [];
      renderTransactions();
    } catch {
      alert("Could not clear transactions. Is the server running?");
    }
  }

  form.addEventListener("submit", handleFormSubmit);
  transactionsList.addEventListener("click", handleListClick);
  filterType.addEventListener("change", renderTransactions);
  searchInput.addEventListener("input", renderTransactions);
  clearBtn.addEventListener("click", clearAll);

  // --- Monthly chart ---

  const chartBtn       = document.getElementById("chart-btn");
  const chartModal     = document.getElementById("chart-modal");
  const closeChartBtn  = document.getElementById("close-chart-btn");
  const chartTitle     = document.getElementById("chart-title");
  let chartInstance    = null;

  function buildChartData() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const labels = [];
    const data = [];

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr =
        year +
        "-" +
        String(month + 1).padStart(2, "0") +
        "-" +
        String(d).padStart(2, "0");

      labels.push(d);

      const total = state.transactions
        .filter(function (tx) {
          return tx.type === "expense" && tx.date === dateStr;
        })
        .reduce(function (sum, tx) { return sum + tx.amount; }, 0);

      data.push(total);
    }

    return { labels, data };
  }

  function openChart() {
    const now = new Date();
    const monthLabel = now.toLocaleString("default", {
      month: "long",
      year: "numeric",
    });
    chartTitle.textContent =
      "Daily Expenses — " + state.currentUser + " (" + monthLabel + ")";

    const { labels, data } = buildChartData();

    chartModal.hidden = false;

    const canvas = document.getElementById("expense-chart");
    const ctx = canvas.getContext("2d");

    if (chartInstance) {
      chartInstance.destroy();
    }

    chartInstance = new Chart(ctx, {
      type: "line",
      data: {
        labels: labels,
        datasets: [
          {
            label: "Expenses",
            data: data,
            borderColor: "#e05353",
            backgroundColor: "rgba(224, 83, 83, 0.08)",
            fill: true,
            tension: 0.35,
            pointRadius: 4,
            pointHoverRadius: 6,
            pointBackgroundColor: "#e05353",
          },
        ],
      },
      options: {
        responsive: true,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function (ctx) {
                return " " + formatCurrency(ctx.parsed.y);
              },
            },
          },
        },
        scales: {
          x: {
            title: { display: true, text: "Day of Month" },
          },
          y: {
            beginAtZero: true,
            title: { display: true, text: "Amount" },
            ticks: {
              callback: function (value) {
                return formatCurrency(value);
              },
            },
          },
        },
      },
    });
  }

  function closeChart() {
    chartModal.hidden = true;
  }

  chartBtn.addEventListener("click", openChart);
  closeChartBtn.addEventListener("click", closeChart);

  chartModal.addEventListener("click", function (e) {
    if (e.target === chartModal) closeChart();
  });

  // Init
  showLanding();
});
