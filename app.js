(function () {
  // Tabs
  const tabButtons = document.querySelectorAll(".osrs-tab");
  const tabPanels = document.querySelectorAll(".tab-panel");

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      tabButtons.forEach((b) => {
        const isActive = b === btn;
        b.classList.toggle("active", isActive);
        b.setAttribute("aria-selected", String(isActive));
      });
      tabPanels.forEach((panel) => {
        const match = panel.id === `tab-${target}`;
        panel.classList.toggle("active", match);
        panel.hidden = !match;
      });
    });
  });

  // Shared helpers
  function getTier(ehb) {
    if (ehb >= 600) return { key: "late", label: "Late Game", className: "tier-end" };
    if (ehb >= 150) return { key: "mid", label: "Mid Game", className: "tier-mid" };
    return { key: "early", label: "Early Game", className: "tier-early" };
  }

  function womUrl(username) {
    return `https://wiseoldman.net/players/${encodeURIComponent(username)}`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // ==================== ROSTER TAB ====================
  const tbody = document.getElementById("players-tbody");
  const emptyState = document.getElementById("empty-state");
  const searchInput = document.getElementById("search-input");
  const sortSelect = document.getElementById("sort-select");
  const tierButtons = document.querySelectorAll(".filter-group .osrs-btn");
  const questionableList = document.getElementById("questionable-list");

  const statTotalPlayers = document.getElementById("stat-total-players");
  const statTotalEhb = document.getElementById("stat-total-ehb");
  const statAvgEhb = document.getElementById("stat-avg-ehb");
  const statQuestionable = document.getElementById("stat-questionable");

  let activeTier = "all";

  function updateStats() {
    const total = PAID_PLAYERS.length;
    const sumEhb = PAID_PLAYERS.reduce((acc, p) => acc + p.ehb, 0);
    const avgEhb = total ? Math.round(sumEhb / total) : 0;

    statTotalPlayers.textContent = total.toLocaleString();
    statTotalEhb.textContent = sumEhb.toLocaleString();
    statAvgEhb.textContent = avgEhb.toLocaleString();
    statQuestionable.textContent = QUESTIONABLE_ENTRIES.length.toLocaleString();
  }

  function renderPlayers() {
    const query = searchInput.value.trim().toLowerCase();
    const sortBy = sortSelect.value;

    let filtered = PAID_PLAYERS.filter((player) => {
      const matchesName = player.username.toLowerCase().includes(query);
      const tier = getTier(player.ehb);
      const matchesTier = activeTier === "all" || tier.key === activeTier;
      return matchesName && matchesTier;
    });

    filtered.sort((a, b) => {
      if (sortBy === "ehb-desc") return b.ehb - a.ehb || a.rank - b.rank;
      if (sortBy === "ehb-asc") return a.ehb - b.ehb || a.rank - b.rank;
      if (sortBy === "name-asc") return a.username.localeCompare(b.username);
      if (sortBy === "name-desc") return b.username.localeCompare(a.username);
      return 0;
    });

    tbody.innerHTML = "";

    if (filtered.length === 0) {
      emptyState.hidden = false;
      return;
    }

    emptyState.hidden = true;

    filtered.forEach((player) => {
      const tier = getTier(player.ehb);
      const tr = document.createElement("tr");

      const noteHtml = player.note
        ? `<span class="unverified-note" title="${escapeHtml(player.note)}">Unverified</span>`
        : "";

      const rankClass = player.rank <= 3 ? "rank-num rank-top" : "rank-num";

      tr.innerHTML = `
        <td class="col-rank"><span class="${rankClass}">#${player.rank}</span></td>
        <td class="col-name">
          <span class="player-name">${escapeHtml(player.username)}</span>${noteHtml}
        </td>
        <td class="col-ehb"><span class="ehb-value">${player.ehb.toLocaleString()}</span></td>
        <td class="col-tier"><span class="badge ${tier.className}">${tier.label}</span></td>
        <td class="col-link">
          <a class="wom-link" href="${womUrl(player.username)}" target="_blank" rel="noopener noreferrer">
            View Stats ↗
          </a>
        </td>
      `;
      tbody.appendChild(tr);
    });
  }

  function renderQuestionable() {
    questionableList.innerHTML = "";
    QUESTIONABLE_ENTRIES.forEach((entry) => {
      const li = document.createElement("li");
      li.className = "questionable-item";
      li.innerHTML = `
        <div>
          <span class="questionable-name">${escapeHtml(entry.username)}</span>
          <a class="wom-link" style="margin-left:10px;padding:2px 8px;font-size:0.75rem;" href="${womUrl(entry.username)}" target="_blank" rel="noopener noreferrer">WOM ↗</a>
        </div>
        <span class="questionable-note">${escapeHtml(entry.note)}</span>
      `;
      questionableList.appendChild(li);
    });
  }

  searchInput.addEventListener("input", renderPlayers);
  sortSelect.addEventListener("change", renderPlayers);

  tierButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      tierButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeTier = btn.dataset.tier;
      renderPlayers();
    });
  });

  updateStats();
  renderPlayers();
  renderQuestionable();

  // ==================== DRAFT TAB ====================
  const draftTurnDisplay = document.getElementById("draft-turn-display");
  const draftRemainingLabel = document.getElementById("draft-remaining-label");
  const btnUndoPick = document.getElementById("btn-undo-pick");
  const btnResetDraft = document.getElementById("btn-reset-draft");

  const poolLists = {
    early: document.getElementById("pool-list-early"),
    mid: document.getElementById("pool-list-mid"),
    late: document.getElementById("pool-list-late"),
  };
  const poolCounts = {
    early: document.getElementById("pool-count-early"),
    mid: document.getElementById("pool-count-mid"),
    late: document.getElementById("pool-count-late"),
  };

  const TEAM_NAMES = { 1: 'Team Alpha', 2: 'Team Beta', 3: 'Team Charlie' };
  const teams = { 1: [], 2: [], 3: [] };
  let pickHistory = []; // Array of { team: 1|2|3, player }

  function getCurrentTeam() {
    return (pickHistory.length % 3) + 1;
  }

  function getDraftedUsernames() {
    return new Set(pickHistory.map((item) => item.player.username));
  }

  function draftPlayer(player) {
    const teamNum = getCurrentTeam();
    teams[teamNum].push(player);
    pickHistory.push({ team: teamNum, player });
    renderDraft();
  }

  function undoLastPick() {
    if (pickHistory.length === 0) return;
    const last = pickHistory.pop();
    teams[last.team].pop();
    renderDraft();
  }

  function resetDraft() {
    teams[1] = [];
    teams[2] = [];
    teams[3] = [];
    pickHistory = [];
    renderDraft();
  }

  function renderDraft() {
    const drafted = getDraftedUsernames();
    const available = PAID_PLAYERS.filter((p) => !drafted.has(p.username));
    const currentTeam = getCurrentTeam();

    // Update turn banner
    if (available.length === 0) {
      draftTurnDisplay.textContent = "Draft Complete!";
      draftRemainingLabel.textContent = "All players drafted";
    } else {
      draftTurnDisplay.textContent = TEAM_NAMES[currentTeam];
      draftRemainingLabel.textContent = `${available.length} player${available.length === 1 ? "" : "s"} left in pools`;
    }
    btnUndoPick.disabled = pickHistory.length === 0;

    // Render pools
    ["early", "mid", "late"].forEach((tierKey) => {
      const listEl = poolLists[tierKey];
      const countEl = poolCounts[tierKey];
      const tierPlayers = available
        .filter((p) => getTier(p.ehb).key === tierKey)
        .sort((a, b) => b.ehb - a.ehb || a.rank - b.rank);

      countEl.textContent = tierPlayers.length;
      listEl.innerHTML = "";

      if (tierPlayers.length === 0) {
        const li = document.createElement("li");
        li.className = "pool-empty";
        li.textContent = "Pool empty";
        listEl.appendChild(li);
        return;
      }

      tierPlayers.forEach((player) => {
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "pool-pick-btn";
        btn.innerHTML = `
          <span class="pool-pick-name">${escapeHtml(player.username)}</span>
          <span class="pool-pick-ehb">${player.ehb.toLocaleString()} EHB</span>
        `;
        btn.title = `Draft ${player.username} to ${TEAM_NAMES[currentTeam]}`;
        btn.addEventListener("click", () => draftPlayer(player));
        li.appendChild(btn);
        listEl.appendChild(li);
      });
    });

    // Render teams
    [1, 2, 3].forEach((teamNum) => {
      const teamPlayers = teams[teamNum];
      const panelEl = document.getElementById(`team-panel-${teamNum}`);
      const metaEl = document.getElementById(`team-meta-${teamNum}`);
      const pillEl = document.getElementById(`turn-pill-${teamNum}`);
      const listEl = document.getElementById(`team-list-${teamNum}`);

      const totalEhb = teamPlayers.reduce((sum, p) => sum + p.ehb, 0);
      metaEl.textContent = `${teamPlayers.length} player${teamPlayers.length === 1 ? "" : "s"} • ${totalEhb.toLocaleString()} EHB`;

      const isTurn = available.length > 0 && currentTeam === teamNum;
      panelEl.classList.toggle("active-turn", isTurn);
      pillEl.hidden = !isTurn;

      listEl.innerHTML = "";
      if (teamPlayers.length === 0) {
        const li = document.createElement("li");
        li.className = "team-empty";
        li.textContent = "No players drafted yet";
        listEl.appendChild(li);
        return;
      }

      teamPlayers.forEach((player, idx) => {
        const tier = getTier(player.ehb);
        const li = document.createElement("li");
        li.className = "team-player-item";
        li.innerHTML = `
          <div class="team-player-left">
            <span class="team-pick-num">${idx + 1}.</span>
            <span class="team-player-name">${escapeHtml(player.username)}</span>
          </div>
          <div class="team-player-right">
            <span class="badge ${tier.className}" style="font-size:0.58rem;padding:2px 6px;">${tier.key.toUpperCase()}</span>
            <span class="pool-pick-ehb">${player.ehb.toLocaleString()}</span>
          </div>
        `;
        listEl.appendChild(li);
      });
    });
  }

  btnUndoPick.addEventListener("click", undoLastPick);
  btnResetDraft.addEventListener("click", resetDraft);

  renderDraft();
})();
