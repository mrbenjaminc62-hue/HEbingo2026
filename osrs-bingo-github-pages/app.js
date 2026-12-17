(function () {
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

  function getTier(ehb) {
    if (ehb >= 600) return { key: "end", label: "End Game", className: "tier-end" };
    if (ehb >= 150) return { key: "mid", label: "Mid Game", className: "tier-mid" };
    return { key: "early", label: "Early Game", className: "tier-early" };
  }

  function womUrl(username) {
    return `https://wiseoldman.net/players/${encodeURIComponent(username)}`;
  }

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
        ? `<span class="unverified-note" title="${player.note}">Unverified</span>`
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

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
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
})();
