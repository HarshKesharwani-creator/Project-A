import { unlockAudio } from "../core-audio.js";
import { P0_CONTENT } from "./p0-content.js";

const SVG_NS = "http://www.w3.org/2000/svg";

const CATEGORY_OPTIONS = ["Food", "Travel", "Shopping", "Bills"];
const MODE_OPTIONS = ["UPI", "Card", "Cash"];
const CATEGORY_COLORS = {
  Food: { bg: "#eef2ff", fg: "#4338ca", code: "FD" },
  Travel: { bg: "#e0f2fe", fg: "#0369a1", code: "TR" },
  Shopping: { bg: "#fce7f3", fg: "#be185d", code: "SH" },
  Bills: { bg: "#d1fae5", fg: "#047857", code: "BL" }
};

function p0El(tag, className, textContent) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (textContent !== undefined) el.textContent = textContent;
  return el;
}

function p0SvgEl(tag, attrs) {
  const el = typeof document.createElementNS === "function"
    ? document.createElementNS(SVG_NS, tag)
    : document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
  }
  return el;
}

function p0BuildLogoSvg() {
  const svg = p0SvgEl("svg", {
    width: "16",
    height: "16",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "2.2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": "true"
  });
  svg.appendChild(p0SvgEl("path", { d: "M3 17l6-6 4 4 8-8" }));
  svg.appendChild(p0SvgEl("path", { d: "M17 7h4v4" }));
  return svg;
}

function p0BuildBellSvg() {
  const svg = p0SvgEl("svg", {
    width: "16",
    height: "16",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": "true"
  });
  svg.appendChild(p0SvgEl("path", { d: "M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" }));
  svg.appendChild(p0SvgEl("path", { d: "M13.73 21a2 2 0 0 1-3.46 0" }));
  return svg;
}

export function p0CreateController({ uiLayer, onRevealSky, onComplete }) {
  let isDestroyed = false;
  let stage = "P0.1";
  let decoyLayer = null;
  let shellEl = null;
  let formEl = null;
  let formCardEl = null;
  let titleInputEl = null;
  let amountInputEl = null;
  let submitBtn = null;
  let crashScreen = null;
  let refreshBtn = null;
  let notifBtn = null;
  let notifPopover = null;
  let revealLayer = null;
  let launchBtn = null;

  let activeTab = "Overview";
  let selectedCategory = CATEGORY_OPTIONS[0];
  let selectedMode = MODE_OPTIONS[0];
  let txFilter = "All";

  let tabBtns = [];
  let tabPanels = {};
  let catPills = [];
  let modeBtns = [];
  let filterChips = [];
  let txListEl = null;
  let txAmountEls = [];
  let chartBars = [];

  let balanceValEl = null;
  let spentCardEl = null;
  let spentValEl = null;
  let spentNoteEl = null;
  let spentMiniFillEl = null;
  let remainingCardEl = null;
  let remainingValEl = null;
  let goalPctEl = null;
  let goalFillEl = null;

  let timers = [];
  let glitchIntervalId = null;
  let cleanupFns = [];

  function p0Schedule(fn, ms) {
    const id = window.setTimeout(() => {
      if (!isDestroyed) fn();
    }, ms);
    timers.push(id);
    return id;
  }

  function p0ClearGlitchInterval() {
    if (glitchIntervalId !== null) {
      window.clearInterval(glitchIntervalId);
      glitchIntervalId = null;
    }
  }

  function p0ClearTimers() {
    p0ClearGlitchInterval();
    for (const id of timers) {
      window.clearTimeout(id);
    }
    timers = [];
  }

  function p0Listen(target, type, handler) {
    if (!target || typeof target.addEventListener !== "function") return;
    target.addEventListener(type, handler);
    cleanupFns.push(() => {
      target.removeEventListener(type, handler);
    });
  }

  function p0MountTarget() {
    return document.body || uiLayer;
  }

  function p0SetCategory(cat) {
    selectedCategory = cat;
    for (const btn of catPills) {
      btn.classList.toggle("p0-1-pill-active", btn.dataset.cat === cat);
    }
  }

  function p0SetMode(mode) {
    selectedMode = mode;
    for (const btn of modeBtns) {
      btn.classList.toggle("p0-1-mode-active", btn.dataset.mode === mode);
    }
  }

  function p0SetTxFilter(filter) {
    txFilter = filter;
    for (const chip of filterChips) {
      chip.classList.toggle("p0-1-pill-active", chip.dataset.filter === filter);
    }
    p0RenderTransactions();
  }

  function p0SwitchTab(tabName) {
    activeTab = tabName;
    for (const btn of tabBtns) {
      const isMatch = btn.dataset.tab === tabName;
      btn.classList.toggle("p0-1-tab-active", isMatch);
      btn.setAttribute("aria-selected", isMatch ? "true" : "false");
    }
    for (const [name, panel] of Object.entries(tabPanels)) {
      panel.classList.toggle("p0-1-panel-active", name === tabName);
    }
  }

  function p0JumpToForm() {
    p0SwitchTab("Overview");
    if (formCardEl && typeof formCardEl.scrollIntoView === "function") {
      formCardEl.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    if (titleInputEl && typeof titleInputEl.focus === "function") {
      titleInputEl.focus();
    }
  }

  function p0RenderTransactions() {
    if (!txListEl) return;
    txListEl.innerHTML = "";
    txAmountEls = [];
    const items = txFilter === "All"
      ? P0_CONTENT.transactions
      : P0_CONTENT.transactions.filter((tx) => tx.category === txFilter);

    for (const tx of items) {
      const palette = CATEGORY_COLORS[tx.category] || CATEGORY_COLORS.Food;
      const row = p0El("div", "p0-1-tx-row");
      const left = p0El("div", "p0-1-tx-left");
      const icon = p0El("span", "p0-1-tx-icon", palette.code);
      icon.style.background = palette.bg;
      icon.style.color = palette.fg;

      const metaWrap = p0El("div", "p0-1-tx-meta-wrap");
      const title = p0El("span", "p0-1-tx-title", tx.title);
      const sub = p0El("div", "p0-1-tx-sub");
      sub.appendChild(p0El("span", "", `${tx.category} \u00b7 ${tx.time}`));
      sub.appendChild(p0El("span", "p0-1-tx-mode", tx.mode));

      metaWrap.appendChild(title);
      metaWrap.appendChild(sub);
      left.appendChild(icon);
      left.appendChild(metaWrap);

      const amt = p0El("span", "p0-1-tx-amt", tx.amount);
      txAmountEls.push(amt);

      row.appendChild(left);
      row.appendChild(amt);
      txListEl.appendChild(row);
    }
  }

  function p0BuildWeeklyChart(large) {
    const wrap = p0El("div", large ? "p0-1-chart-wrap p0-1-chart-lg" : "p0-1-chart-wrap");
    for (const item of P0_CONTENT.weeklyBars) {
      const col = p0El("div", "p0-1-bar-col");
      const tip = p0El("span", "p0-1-bar-tip", item.amount);
      const bar = p0El("div", "p0-1-bar");
      bar.style.height = `${item.height}%`;
      const day = p0El("span", "p0-1-bar-day", item.day);

      col.appendChild(tip);
      col.appendChild(bar);
      col.appendChild(day);
      wrap.appendChild(col);
      chartBars.push(bar);
    }
    return wrap;
  }

  function p0BuildTopbar() {
    const topbar = p0El("header", "p0-1-topbar");
    const inner = p0El("div", "p0-1-topbar-inner");

    const brandGroup = p0El("div", "p0-1-brand-group");
    const logoMark = p0El("span", "p0-1-logo-mark");
    logoMark.appendChild(p0BuildLogoSvg());
    const title = p0El("span", "p0-1-title", P0_CONTENT.appName);
    const badge = p0El("span", "p0-1-badge", P0_CONTENT.badge);
    brandGroup.appendChild(logoMark);
    brandGroup.appendChild(title);
    brandGroup.appendChild(badge);

    const right = p0El("div", "p0-1-topbar-right");
    right.appendChild(p0El("span", "p0-1-month-pill", P0_CONTENT.monthShort));

    notifBtn = p0El("button", "p0-1-bell-btn");
    notifBtn.type = "button";
    notifBtn.setAttribute("aria-label", "Notifications");
    notifBtn.setAttribute("aria-expanded", "false");
    notifBtn.appendChild(p0BuildBellSvg());
    notifBtn.appendChild(p0El("span", "p0-1-bell-dot"));

    notifPopover = p0El("div");
    notifPopover.id = "p0-1-notif-popover";
    notifPopover.setAttribute("role", "status");
    const notifNotes = [
      { text: "Weekly spending report ready", indigo: false },
      { text: `Monthly budget ${P0_CONTENT.stats.spentNote} \u2014 on track`, indigo: false },
      { text: "Step 1: Add an expense to sync ledger", indigo: true }
    ];
    for (const note of notifNotes) {
      const row = p0El("div", "p0-1-notif-item");
      row.appendChild(p0El("span", note.indigo ? "p0-1-notif-dot p0-1-dot-indigo" : "p0-1-notif-dot"));
      row.appendChild(p0El("span", "", note.text));
      notifPopover.appendChild(row);
    }

    right.appendChild(notifBtn);
    right.appendChild(p0El("div", "p0-1-avatar", P0_CONTENT.userInitial));

    inner.appendChild(brandGroup);
    inner.appendChild(right);
    inner.appendChild(notifPopover);
    topbar.appendChild(inner);
    return topbar;
  }

  function p0BuildFormCard() {
    formCardEl = p0El("section", "p0-1-card");
    formCardEl.id = "p0-1-form-card";

    const head = p0El("div", "p0-1-card-head");
    head.appendChild(p0El("h2", "p0-1-card-title", "Quick Add Expense"));
    head.appendChild(p0El("span", "p0-1-fill-badge", `\u25cf ${P0_CONTENT.formBadge}`));
    formCardEl.appendChild(head);

    formEl = p0El("form", "p0-1-form");
    formEl.id = "p0-1-form";
    formEl.noValidate = true;

    const titleField = p0El("div", "p0-1-field");
    const titleLabel = p0El("label", "p0-1-label", "Expense Title");
    titleLabel.setAttribute("for", "p0-1-name");
    titleInputEl = p0El("input", "p0-1-input");
    titleInputEl.id = "p0-1-name";
    titleInputEl.type = "text";
    titleInputEl.placeholder = "e.g. Coffee, Metro, Groceries";
    titleField.appendChild(titleLabel);
    titleField.appendChild(titleInputEl);

    const amtField = p0El("div", "p0-1-field");
    const amtLabel = p0El("label", "p0-1-label", "Amount (\u20b9)");
    amtLabel.setAttribute("for", "p0-1-amount");
    amountInputEl = p0El("input", "p0-1-input");
    amountInputEl.id = "p0-1-amount";
    amountInputEl.type = "number";
    amountInputEl.step = "0.01";
    amountInputEl.min = "0";
    amountInputEl.placeholder = "\u20b9 0.00";
    amtField.appendChild(amtLabel);
    amtField.appendChild(amountInputEl);

    const catField = p0El("div", "p0-1-field");
    catField.appendChild(p0El("span", "p0-1-label", "Category"));
    const catRow = p0El("div", "p0-1-pill-row");
    for (const cat of CATEGORY_OPTIONS) {
      const btn = p0El("button", cat === selectedCategory ? "p0-1-cat-pill p0-1-pill-active" : "p0-1-cat-pill", cat);
      btn.type = "button";
      btn.dataset.cat = cat;
      catPills.push(btn);
      catRow.appendChild(btn);
    }
    catField.appendChild(catRow);

    const modeField = p0El("div", "p0-1-field");
    modeField.appendChild(p0El("span", "p0-1-label", "Payment Mode"));
    const modeGrid = p0El("div", "p0-1-mode-grid");
    for (const mode of MODE_OPTIONS) {
      const btn = p0El("button", mode === selectedMode ? "p0-1-mode-btn p0-1-mode-active" : "p0-1-mode-btn", mode);
      btn.type = "button";
      btn.dataset.mode = mode;
      modeBtns.push(btn);
      modeGrid.appendChild(btn);
    }
    modeField.appendChild(modeGrid);

    const presetsRow = p0El("div", "p0-1-presets-row");
    presetsRow.appendChild(p0El("span", "p0-1-preset-label", "Quick fill:"));
    P0_CONTENT.quickPresets.forEach((preset, idx) => {
      const chip = p0El("button", "p0-1-preset-chip", preset.label);
      chip.type = "button";
      chip.dataset.presetIdx = String(idx);
      presetsRow.appendChild(chip);
    });

    submitBtn = p0El("button", "p0-1-submit", `${P0_CONTENT.submitButtonText} \u2192`);
    submitBtn.id = "p0-1-submit";
    submitBtn.type = "submit";

    formEl.appendChild(titleField);
    formEl.appendChild(amtField);
    formEl.appendChild(catField);
    formEl.appendChild(modeField);
    formEl.appendChild(presetsRow);
    formEl.appendChild(submitBtn);
    p0Listen(formEl, "submit", p0OnFormSubmit);

    formCardEl.appendChild(formEl);
    return formCardEl;
  }

  function p0BuildKpiGrid() {
    const grid = p0El("section", "p0-1-kpi-grid");

    const balCard = p0El("div", "p0-1-kpi-card");
    balCard.appendChild(p0El("span", "p0-1-kpi-label", "Total Balance"));
    balanceValEl = p0El("span", "p0-1-kpi-val", P0_CONTENT.stats.balance);
    balCard.appendChild(balanceValEl);
    balCard.appendChild(p0El("span", "p0-1-kpi-delta", P0_CONTENT.stats.balanceDelta));

    const budgetCard = p0El("div", "p0-1-kpi-card");
    budgetCard.appendChild(p0El("span", "p0-1-kpi-label", "Monthly Budget"));
    budgetCard.appendChild(p0El("span", "p0-1-kpi-val", P0_CONTENT.stats.budget));
    budgetCard.appendChild(p0El("span", "p0-1-card-sub", P0_CONTENT.monthShort));

    spentCardEl = p0El("div", "p0-1-kpi-card");
    spentCardEl.appendChild(p0El("span", "p0-1-kpi-label", "Spent This Month"));
    spentValEl = p0El("span", "p0-1-kpi-val", P0_CONTENT.stats.spent);
    spentNoteEl = p0El("span", "p0-1-card-sub", P0_CONTENT.stats.spentNote);
    const miniTrack = p0El("div", "p0-1-mini-track");
    spentMiniFillEl = p0El("div", "p0-1-mini-fill");
    spentMiniFillEl.style.width = `${P0_CONTENT.stats.spentPercent}%`;
    miniTrack.appendChild(spentMiniFillEl);
    spentCardEl.appendChild(spentValEl);
    spentCardEl.appendChild(spentNoteEl);
    spentCardEl.appendChild(miniTrack);

    remainingCardEl = p0El("div", "p0-1-kpi-card");
    remainingCardEl.appendChild(p0El("span", "p0-1-kpi-label", "Remaining"));
    remainingValEl = p0El("span", "p0-1-kpi-val p0-1-emerald", P0_CONTENT.stats.remaining);
    remainingCardEl.appendChild(remainingValEl);
    remainingCardEl.appendChild(p0El("span", "p0-1-card-sub", "Safe to spend"));

    grid.appendChild(balCard);
    grid.appendChild(budgetCard);
    grid.appendChild(spentCardEl);
    grid.appendChild(remainingCardEl);
    return grid;
  }

  function p0BuildGoalCard(trackRefs) {
    const card = p0El("section", "p0-1-card");
    const head = p0El("div", "p0-1-card-head");
    head.appendChild(p0El("h3", "p0-1-card-title", P0_CONTENT.savingsGoal.title));
    head.appendChild(p0El("span", "p0-1-card-sub", "Savings Goal"));

    const row = p0El("div", "p0-1-goal-row");
    row.appendChild(p0El("span", "p0-1-goal-nums", `${P0_CONTENT.savingsGoal.saved} / ${P0_CONTENT.savingsGoal.target}`));
    const pct = p0El("span", "p0-1-goal-pct", `${P0_CONTENT.savingsGoal.percent}%`);
    row.appendChild(pct);

    const track = p0El("div", "p0-1-goal-track");
    const fill = p0El("div", "p0-1-goal-fill");
    fill.style.width = `${P0_CONTENT.savingsGoal.percent}%`;
    track.appendChild(fill);

    if (trackRefs) {
      goalPctEl = pct;
      goalFillEl = fill;
    }

    card.appendChild(head);
    card.appendChild(row);
    card.appendChild(track);
    return card;
  }

  function p0BuildTransactionsCard() {
    const card = p0El("section", "p0-1-card");
    const head = p0El("div", "p0-1-card-head");
    head.appendChild(p0El("h3", "p0-1-card-title", "Recent Transactions"));
    head.appendChild(p0El("span", "p0-1-card-sub", `${P0_CONTENT.transactions.length} entries`));

    const filterRow = p0El("div", "p0-1-pill-row");
    for (const f of ["All", ...CATEGORY_OPTIONS]) {
      const chip = p0El("button", f === txFilter ? "p0-1-filter-chip p0-1-pill-active" : "p0-1-filter-chip", f);
      chip.type = "button";
      chip.dataset.filter = f;
      filterChips.push(chip);
      filterRow.appendChild(chip);
    }

    txListEl = p0El("div", "p0-1-tx-list");
    p0RenderTransactions();

    card.appendChild(head);
    card.appendChild(filterRow);
    card.appendChild(txListEl);
    return card;
  }

  function p0BuildNudgeCard() {
    const card = p0El("div", "p0-1-nudge-card");
    card.appendChild(p0El("span", "p0-1-nudge-text", "Ready to log a test expense?"));
    const btn = p0El("button", "p0-1-nudge-btn", "Go to Quick Add Expense \u2192");
    btn.type = "button";
    card.appendChild(btn);
    return card;
  }

  function p0BuildCategoryList(budgetMode) {
    const list = p0El("div", "p0-1-cat-list");
    for (const item of P0_CONTENT.categorySplit) {
      const row = p0El("div", "p0-1-cat-item");
      const top = p0El("div", "p0-1-cat-top");
      top.appendChild(p0El("span", "", item.label));
      top.appendChild(p0El("span", "", budgetMode ? `${item.amount} / ${item.limit} (${item.budgetUsed}%)` : `${item.amount} (${item.percent}%)`));
      const track = p0El("div", "p0-1-cat-track");
      const fill = p0El("div", "p0-1-cat-fill");
      fill.style.width = `${budgetMode ? item.budgetUsed : item.percent}%`;
      fill.style.background = item.color;
      track.appendChild(fill);
      row.appendChild(top);
      row.appendChild(track);
      list.appendChild(row);
    }
    return list;
  }

  function p0BuildOverviewPanel() {
    const panel = p0El("div", "p0-1-tab-panel p0-1-panel-active");

    const banner = p0El("div", "p0-1-guide-banner");
    banner.appendChild(p0El("span", "p0-1-guide-tag", P0_CONTENT.guideBanner.tag));
    banner.appendChild(p0El("span", "p0-1-guide-text", P0_CONTENT.guideBanner.text));
    panel.appendChild(banner);

    const grid = p0El("div", "p0-1-overview-grid");
    const colLeft = p0El("div", "p0-1-col-left");
    const colRight = p0El("div", "p0-1-col-right");

    colLeft.appendChild(p0BuildFormCard());
    const chartCard = p0El("section", "p0-1-card");
    const chartHead = p0El("div", "p0-1-card-head");
    chartHead.appendChild(p0El("h3", "p0-1-card-title", "Weekly Spending"));
    chartHead.appendChild(p0El("span", "p0-1-card-sub", "Tap a bar to inspect"));
    chartCard.appendChild(chartHead);
    chartCard.appendChild(p0BuildWeeklyChart(false));
    colLeft.appendChild(chartCard);

    colRight.appendChild(p0BuildKpiGrid());
    colRight.appendChild(p0BuildGoalCard(true));
    colRight.appendChild(p0BuildTransactionsCard());

    grid.appendChild(colLeft);
    grid.appendChild(colRight);
    panel.appendChild(grid);
    return panel;
  }

  function p0BuildAnalyticsPanel() {
    const panel = p0El("div", "p0-1-tab-panel");

    const trendCard = p0El("section", "p0-1-card");
    const trendHead = p0El("div", "p0-1-card-head");
    trendHead.appendChild(p0El("h3", "p0-1-card-title", "7-Day Spending Velocity"));
    trendHead.appendChild(p0El("span", "p0-1-card-sub", P0_CONTENT.monthLabel));
    trendCard.appendChild(trendHead);
    trendCard.appendChild(p0BuildWeeklyChart(true));

    const splitCard = p0El("section", "p0-1-card");
    const splitHead = p0El("div", "p0-1-card-head");
    splitHead.appendChild(p0El("h3", "p0-1-card-title", "Category Breakdown"));
    splitHead.appendChild(p0El("span", "p0-1-card-sub", P0_CONTENT.stats.spent));
    splitCard.appendChild(splitHead);
    splitCard.appendChild(p0BuildCategoryList(false));

    panel.appendChild(trendCard);
    panel.appendChild(splitCard);
    panel.appendChild(p0BuildNudgeCard());
    return panel;
  }

  function p0BuildBudgetsPanel() {
    const panel = p0El("div", "p0-1-tab-panel");

    const limitCard = p0El("section", "p0-1-card");
    const limitHead = p0El("div", "p0-1-card-head");
    limitHead.appendChild(p0El("h3", "p0-1-card-title", "Monthly Category Limits"));
    limitHead.appendChild(p0El("span", "p0-1-card-sub", `Total: ${P0_CONTENT.stats.budget}`));
    limitCard.appendChild(limitHead);
    limitCard.appendChild(p0BuildCategoryList(true));

    panel.appendChild(limitCard);
    panel.appendChild(p0BuildGoalCard(false));
    panel.appendChild(p0BuildNudgeCard());
    return panel;
  }

  function p0HandleDecoyClick(event) {
    if (isDestroyed || !event.target || typeof event.target.closest !== "function") return;

    const refreshHit = event.target.closest("#p0-refresh-btn");
    if (refreshHit) {
      p0OnRefreshClick();
      return;
    }

    const bellHit = event.target.closest(".p0-1-bell-btn");
    if (bellHit && notifPopover && notifBtn) {
      event.stopPropagation();
      const open = notifPopover.classList.toggle("p0-1-notif-open");
      notifBtn.setAttribute("aria-expanded", open ? "true" : "false");
      return;
    }

    if (notifPopover && notifBtn && !notifPopover.contains(event.target)) {
      notifPopover.classList.remove("p0-1-notif-open");
      notifBtn.setAttribute("aria-expanded", "false");
    }

    const tabHit = event.target.closest(".p0-1-tab-btn");
    if (tabHit && tabHit.dataset.tab) {
      p0SwitchTab(tabHit.dataset.tab);
      return;
    }

    const catHit = event.target.closest(".p0-1-cat-pill");
    if (catHit && catHit.dataset.cat) {
      p0SetCategory(catHit.dataset.cat);
      return;
    }

    const modeHit = event.target.closest(".p0-1-mode-btn");
    if (modeHit && modeHit.dataset.mode) {
      p0SetMode(modeHit.dataset.mode);
      return;
    }

    const presetHit = event.target.closest(".p0-1-preset-chip");
    if (presetHit && presetHit.dataset.presetIdx !== undefined) {
      const preset = P0_CONTENT.quickPresets[Number(presetHit.dataset.presetIdx)];
      if (preset) {
        if (titleInputEl) titleInputEl.value = preset.title;
        if (amountInputEl) amountInputEl.value = preset.amount;
        p0SetCategory(preset.category);
        p0SetMode(preset.mode);
      }
      return;
    }

    const filterHit = event.target.closest(".p0-1-filter-chip");
    if (filterHit && filterHit.dataset.filter) {
      p0SetTxFilter(filterHit.dataset.filter);
      return;
    }

    const barHit = event.target.closest(".p0-1-bar-col");
    if (barHit && barHit.parentNode) {
      const wasActive = barHit.classList.contains("p0-1-bar-active");
      for (const sibling of barHit.parentNode.children) {
        sibling.classList.remove("p0-1-bar-active");
      }
      if (!wasActive) barHit.classList.add("p0-1-bar-active");
      return;
    }

    if (event.target.closest(".p0-1-nudge-btn")) {
      p0JumpToForm();
    }
  }

  function p0RemoveDecoyDOM() {
    p0ClearGlitchInterval();
    while (cleanupFns.length > 0) {
      const fn = cleanupFns.pop();
      fn();
    }
    if (decoyLayer && decoyLayer.parentNode) {
      decoyLayer.parentNode.removeChild(decoyLayer);
    }
    decoyLayer = null;
    shellEl = null;
    formEl = null;
    formCardEl = null;
    titleInputEl = null;
    amountInputEl = null;
    submitBtn = null;
    crashScreen = null;
    refreshBtn = null;
    notifBtn = null;
    notifPopover = null;
    tabBtns = [];
    tabPanels = {};
    catPills = [];
    modeBtns = [];
    filterChips = [];
    txListEl = null;
    txAmountEls = [];
    chartBars = [];
    balanceValEl = null;
    spentCardEl = null;
    spentValEl = null;
    spentNoteEl = null;
    spentMiniFillEl = null;
    remainingCardEl = null;
    remainingValEl = null;
    goalPctEl = null;
    goalFillEl = null;
  }

  function p0RemoveRevealDOM() {
    if (launchBtn) {
      launchBtn.removeEventListener("click", p0OnLaunchClick);
    }
    if (revealLayer && revealLayer.parentNode) {
      revealLayer.parentNode.removeChild(revealLayer);
    }
    revealLayer = null;
    launchBtn = null;
  }

  function p0MountDecoy() {
    const existing = document.getElementById("p0-decoy-layer");
    if (existing) existing.remove();

    const navEl = document.getElementById("core-nav");
    if (navEl) navEl.classList.add("p0-nav-hidden");

    document.title = P0_CONTENT.decoyTitle;

    decoyLayer = p0El("section");
    decoyLayer.id = "p0-decoy-layer";
    decoyLayer.setAttribute("aria-label", P0_CONTENT.decoyTitle);

    decoyLayer.appendChild(p0BuildTopbar());

    shellEl = p0El("div");
    shellEl.id = "p0-1-shell";

    const tabsWrap = p0El("div", "p0-1-tabs-wrap");
    const tabs = p0El("div", "p0-1-tabs");
    tabs.setAttribute("role", "tablist");
    for (const tabName of ["Overview", "Analytics", "Budgets"]) {
      const btn = p0El("button", tabName === activeTab ? "p0-1-tab-btn p0-1-tab-active" : "p0-1-tab-btn", tabName);
      btn.type = "button";
      btn.dataset.tab = tabName;
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", tabName === activeTab ? "true" : "false");
      tabBtns.push(btn);
      tabs.appendChild(btn);
    }
    tabsWrap.appendChild(tabs);
    shellEl.appendChild(tabsWrap);

    tabPanels.Overview = p0BuildOverviewPanel();
    tabPanels.Analytics = p0BuildAnalyticsPanel();
    tabPanels.Budgets = p0BuildBudgetsPanel();

    shellEl.appendChild(tabPanels.Overview);
    shellEl.appendChild(tabPanels.Analytics);
    shellEl.appendChild(tabPanels.Budgets);

    decoyLayer.appendChild(shellEl);
    p0MountTarget().appendChild(decoyLayer);

    p0Listen(decoyLayer, "click", p0HandleDecoyClick);
    p0Listen(document, "click", (ev) => {
      if (!notifPopover || !notifBtn) return;
      if (!notifPopover.contains(ev.target) && !notifBtn.contains(ev.target)) {
        notifPopover.classList.remove("p0-1-notif-open");
        notifBtn.setAttribute("aria-expanded", "false");
      }
    });
  }

  function p0MountCrashOverlay() {
    if (!decoyLayer) return;

    crashScreen = p0El("div");
    crashScreen.id = "p0-2-crash-screen";
    crashScreen.setAttribute("role", "alertdialog");
    crashScreen.setAttribute("aria-modal", "true");

    const card = p0El("div", "p0-2-crash-card");
    const icon = p0El("div", "p0-2-error-icon", "!");
    icon.setAttribute("aria-hidden", "true");

    card.appendChild(icon);
    card.appendChild(p0El("h2", "p0-2-error-title", P0_CONTENT.errorTitle));
    card.appendChild(p0El("p", "p0-2-error-subtitle", P0_CONTENT.errorSubtitle));
    card.appendChild(p0El("code", "p0-2-error-code", P0_CONTENT.errorCode));

    refreshBtn = p0El("button", "", P0_CONTENT.refreshButtonText);
    refreshBtn.id = "p0-refresh-btn";
    refreshBtn.type = "button";
    card.appendChild(refreshBtn);

    crashScreen.appendChild(card);
    decoyLayer.appendChild(crashScreen);

    if (typeof window.requestAnimationFrame === "function") {
      window.requestAnimationFrame(() => {
        if (!isDestroyed && crashScreen) {
          crashScreen.classList.add("p0-2-crash-visible");
        }
      });
    } else {
      crashScreen.classList.add("p0-2-crash-visible");
    }
  }

  function p0RunGlitchStep(tick) {
    const spentGlitch = ["\u20b99,99,999", "NaN", "\u20b9-4,82,190", "ERR_0xF4", "\u20b9\u221e"];
    const remGlitch = ["-\u20b98,74,140", "OVERFLOW", "-\u20b9\u221e", "#REF!", "NaN"];
    const balGlitch = ["\u20b90.00", "CORRUPT", "NaN", "\u20b9---"];
    const txGlitch = ["NaN", "-\u20b99,999", "ERR", "#VALUE!"];

    if (spentValEl) spentValEl.textContent = spentGlitch[tick % spentGlitch.length];
    if (spentNoteEl) spentNoteEl.textContent = "SYNC_FAIL";
    if (spentMiniFillEl) {
      spentMiniFillEl.style.width = `${35 + ((tick * 29) % 65)}%`;
      spentMiniFillEl.style.background = "#dc2626";
    }
    if (remainingValEl) remainingValEl.textContent = remGlitch[tick % remGlitch.length];
    if (balanceValEl) balanceValEl.textContent = balGlitch[tick % balGlitch.length];
    if (goalPctEl) goalPctEl.textContent = "ERR%";
    if (goalFillEl) goalFillEl.style.width = `${18 + ((tick * 37) % 80)}%`;

    for (let i = 0; i < chartBars.length; i += 1) {
      chartBars[i].style.height = `${12 + (((tick + i * 3) * 23) % 86)}%`;
    }
    for (let i = 0; i < txAmountEls.length; i += 1) {
      txAmountEls[i].textContent = txGlitch[(tick + i) % txGlitch.length];
    }
  }

  function p0OnFormSubmit(event) {
    event.preventDefault();
    if (isDestroyed || stage !== "P0.1") return;
    stage = "P0.2";

    if (notifPopover) notifPopover.classList.remove("p0-1-notif-open");
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = "";
      submitBtn.appendChild(p0El("span", "p0-2-spinner"));
      submitBtn.appendChild(p0El("span", "", "Syncing entry..."));
    }

    p0Schedule(() => {
      if (shellEl) shellEl.classList.add("p0-glitching");
      if (spentCardEl) spentCardEl.classList.add("p0-2-card-error");
      if (remainingCardEl) remainingCardEl.classList.add("p0-2-card-error");
      if (goalPctEl) goalPctEl.classList.add("p0-2-pct-error");
      if (goalFillEl) goalFillEl.classList.add("p0-2-goal-error");
      for (const bar of chartBars) {
        bar.classList.add("p0-2-bar-error");
      }
      for (const amt of txAmountEls) {
        amt.classList.add("p0-2-amt-error");
      }

      let tick = 0;
      p0RunGlitchStep(tick);
      glitchIntervalId = window.setInterval(() => {
        if (isDestroyed) {
          p0ClearGlitchInterval();
          return;
        }
        tick += 1;
        p0RunGlitchStep(tick);
      }, 85);

      p0Schedule(() => {
        p0ClearGlitchInterval();
        if (shellEl) shellEl.classList.remove("p0-glitching");
        p0MountCrashOverlay();
      }, 1050);
    }, 500);
  }

  function p0StartReveal() {
    if (isDestroyed) return;
    stage = "P0.3";
    document.title = P0_CONTENT.giftTitle;

    if (typeof onRevealSky === "function") {
      onRevealSky();
    }

    const existing = document.getElementById("p0-3-reveal-layer");
    if (existing) existing.remove();

    revealLayer = p0El("section");
    revealLayer.id = "p0-3-reveal-layer";
    revealLayer.setAttribute("aria-live", "polite");

    const column = p0El("div", "p0-3-column");
    const linesWrap = p0El("div", "p0-3-lines");
    const lineEls = [];

    for (let i = 0; i < P0_CONTENT.revealLines.length; i += 1) {
      const p = p0El("p", i === P0_CONTENT.revealLines.length - 1 ? "p0-3-line p0-3-line-final" : "p0-3-line");
      linesWrap.appendChild(p);
      lineEls.push(p);
    }

    const caret = p0El("span", "p0-3-caret");
    caret.setAttribute("aria-hidden", "true");

    launchBtn = p0El("button", "", P0_CONTENT.launchButtonText);
    launchBtn.id = "p0-4-launch-btn";
    launchBtn.type = "button";
    launchBtn.addEventListener("click", p0OnLaunchClick);

    column.appendChild(linesWrap);
    column.appendChild(launchBtn);
    revealLayer.appendChild(column);
    p0MountTarget().appendChild(revealLayer);

    const lineDelayPause = [480, 520, 560, 0];
    let currentLineIdx = 0;
    let charIdx = 0;

    function typeNext() {
      if (isDestroyed || !revealLayer) return;

      if (currentLineIdx >= P0_CONTENT.revealLines.length) {
        stage = "P0.4";
        p0Schedule(() => {
          if (caret.parentNode) caret.parentNode.removeChild(caret);
          if (launchBtn) launchBtn.classList.add("p0-4-btn-visible");
        }, 420);
        return;
      }

      const fullText = P0_CONTENT.revealLines[currentLineIdx];
      const targetEl = lineEls[currentLineIdx];

      if (charIdx <= fullText.length) {
        targetEl.textContent = fullText.slice(0, charIdx);
        targetEl.appendChild(caret);
        const ch = fullText.charAt(charIdx - 1);
        charIdx += 1;
        const speed = ch === "," || ch === "." ? 82 : 34;
        p0Schedule(typeNext, speed);
      } else {
        const pauseMs = lineDelayPause[currentLineIdx] ?? 480;
        currentLineIdx += 1;
        charIdx = 0;
        p0Schedule(typeNext, pauseMs);
      }
    }

    p0Schedule(typeNext, 420);
  }

  function p0OnRefreshClick() {
    if (isDestroyed || stage !== "P0.2") return;
    stage = "P0.3";

    if (refreshBtn) refreshBtn.disabled = true;
    if (decoyLayer) decoyLayer.classList.add("p0-2-fading-out");

    p0Schedule(() => {
      p0RemoveDecoyDOM();
      p0Schedule(() => {
        p0StartReveal();
      }, 1150);
    }, 260);
  }

  function p0OnLaunchClick() {
    if (isDestroyed || stage !== "P0.4") return;
    stage = "P0.DONE";
    unlockAudio();

    if (launchBtn) launchBtn.disabled = true;
    if (revealLayer) revealLayer.classList.add("p0-4-exiting");

    p0Schedule(() => {
      if (typeof onComplete === "function") {
        onComplete();
      }
    }, 450);
  }

  p0MountDecoy();

  return {
    getStage() {
      return stage;
    },
    resize() {},
    update() {},
    render() {},
    destroy() {
      isDestroyed = true;
      p0ClearTimers();
      p0RemoveDecoyDOM();
      p0RemoveRevealDOM();
      const navEl = document.getElementById("core-nav");
      if (navEl) navEl.classList.remove("p0-nav-hidden");
    }
  };
}
