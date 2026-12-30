async function initInfoPanel({
  containerId = "flex-info_container",
  dbUrl = "database/india_art_forms.db",
  sqlWasmBaseUrl = "https://cdn.jsdelivr.net/npm/sql.js@1.12.0/dist/",
} = {}) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const FILTER_ICON =
    '<svg class="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>';
  const IMAGE_ICON =
    '<svg class="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>';
  const VIDEO_ICON =
    '<svg class="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="m22 8-6 4 6 4V8Z"/><rect width="14" height="12" x="2" y="6" rx="2" ry="2"/></svg>';
  const EXTERNAL_ICON =
    '<svg class="icon icon-xs" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>';
  const CLOSE_ICON =
    '<svg class="icon icon-xs" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';

  let db = null;
  let totalCount = 0;
  let stateCount = 0;
  let activeState = null;
  let selectedCategories = new Set();
  let isFilterOpen = false;

  const parseArtFormType = (rawValue) => {
    const raw = (rawValue || "").trim();
    if (!raw) return { category: "Other", subtype: "" };
    if (!raw.includes("-")) return { category: raw, subtype: "" };
    const idx = raw.indexOf("-");
    return {
      category: raw.slice(0, idx).trim(),
      subtype: raw.slice(idx + 1).trim(),
    };
  };

  const queryArtFormsByState = (stateName) => {
    if (!db || !stateName) return [];
    const stmt = db.prepare(
      `SELECT
        "Id",
        "Name",
        "State",
        "Art_form_type",
        "About/Summary",
        "Images",
        "Videos",
        "External wiki link"
      FROM art_forms
      WHERE "State" = ?
      ORDER BY "Id"`
    );
    stmt.bind([stateName]);

    const rows = [];
    while (stmt.step()) {
      const row = stmt.getAsObject();
      const { category, subtype } = parseArtFormType(row.Art_form_type);
      rows.push({
        id: row.Id,
        name: row.Name,
        state: row.State,
        art_form_type: row.Art_form_type,
        category,
        subtype,
        summary: row["About/Summary"],
        image: row.Images,
        video: row.Videos,
        wiki_link: row["External wiki link"],
      });
    }
    stmt.free();
    return rows;
  };

  const escapeHtml = (value) =>
    String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");

  const isValidUrl = (value) => {
    if (!value || typeof value !== "string") return false;
    const trimmed = value.trim();
    if (!trimmed || trimmed.startsWith("REPLACE_")) return false;
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
      return false;
    }
  };

  const isDirectImageUrl = (url) =>
    /\.(png|jpe?g|webp|gif|svg|avif)(\?.*)?$/i.test(url);

  const isDirectVideoUrl = (url) =>
    /\.(mp4|webm|ogg)(\?.*)?$/i.test(url);

  const getYouTubeEmbedUrl = (url) => {
    try {
      const parsed = new URL(url);
      if (parsed.hostname.includes("youtu.be")) {
        const id = parsed.pathname.slice(1);
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
      if (parsed.hostname.includes("youtube.com") && parsed.pathname === "/watch") {
        const id = parsed.searchParams.get("v");
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
    } catch {
      return null;
    }
    return null;
  };

  // Extract category before "-" in Art_form_type
  const getCategory = (item) => {
    const raw = (item.art_form_type || item.category || "").trim();
    if (!raw) return "Other";
    return raw.split("-", 1)[0].trim();
  };

  const normalizeKey = (label) => label.trim().toLowerCase();

  const renderWelcome = () => {
    container.innerHTML = `
      <div class="card-header info-panel-header">
        <h2 class="card-title">India Art Form Map</h2>
        <p class="card-description">
          Hover over a state to see its name, or click to explore
          ${totalCount ? `${totalCount} art forms across ${stateCount} states.` : "its art forms."}
        </p>
      </div>
    `;
  };

  const renderImageCard = (item) => {
    if (!isValidUrl(item.image)) return "";
    const url = escapeHtml(item.image);
    const name = escapeHtml(item.name);

    if (isDirectImageUrl(item.image)) {
      return `
        <article class="card media-card">
          <div class="media-card-header">${IMAGE_ICON}<span>Image</span></div>
          <div class="media-card-body">
            <img class="media-card-preview" src="${url}" alt="${name}" loading="lazy" />
            <a class="btn btn-outline btn-sm" href="${url}" target="_blank" rel="noopener noreferrer">
              Open image ${EXTERNAL_ICON}
            </a>
          </div>
        </article>
      `;
    }

    return `
      <article class="card media-card">
        <div class="media-card-header">${IMAGE_ICON}<span>Images</span></div>
        <div class="media-card-body">
          <p class="media-card-note">Browse image gallery for ${name}.</p>
          <a class="btn btn-outline btn-sm" href="${url}" target="_blank" rel="noopener noreferrer">
            View images ${EXTERNAL_ICON}
          </a>
        </div>
      </article>
    `;
  };

  const renderVideoCard = (item) => {
    if (!isValidUrl(item.video)) return "";
    const url = escapeHtml(item.video);
    const name = escapeHtml(item.name);

    if (isDirectVideoUrl(item.video)) {
      return `
        <article class="card media-card">
          <div class="media-card-header">${VIDEO_ICON}<span>Video</span></div>
          <div class="media-card-body">
            <video class="media-card-preview" src="${url}" controls preload="metadata"></video>
          </div>
        </article>
      `;
    }

    const embedUrl = getYouTubeEmbedUrl(item.video);
    if (embedUrl) {
      return `
        <article class="card media-card">
          <div class="media-card-header">${VIDEO_ICON}<span>Video</span></div>
          <div class="media-card-body">
            <iframe
              class="media-card-preview"
              src="${escapeHtml(embedUrl)}"
              title="${name} video"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowfullscreen
              loading="lazy"
            ></iframe>
          </div>
        </article>
      `;
    }

    return `
      <article class="card media-card">
        <div class="media-card-header">${VIDEO_ICON}<span>Videos</span></div>
        <div class="media-card-body">
          <p class="media-card-note">Watch performances of ${name}.</p>
          <a class="btn btn-outline btn-sm" href="${url}" target="_blank" rel="noopener noreferrer">
            Watch videos ${EXTERNAL_ICON}
          </a>
        </div>
      </article>
    `;
  };

  const renderArtFormGroup = (item) => {
    const category = getCategory(item);
    const subtype = (item.subtype || "").trim();
    const imageCard = renderImageCard(item);
    const videoCard = renderVideoCard(item);
    const hasMedia = Boolean(imageCard || videoCard);
    const hasWiki = isValidUrl(item.wiki_link);

    return `
      <section class="art-form-group" aria-label="${escapeHtml(item.name)}">
        <article class="card art-form-card">
          <div class="card-header">
            <h3 class="card-title">${escapeHtml(item.name)}</h3>
            <div class="art-form-meta">
              <span class="art-form-tag">${escapeHtml(category)}</span>
              ${subtype ? `<span class="art-form-subtype">${escapeHtml(subtype)}</span>` : ""}
            </div>
          </div>
          <div class="card-content">
            <p class="art-form-summary">${escapeHtml(item.summary)}</p>
          </div>
          ${
            hasWiki
              ? `
            <div class="card-footer">
              <a class="btn btn-outline btn-sm" href="${escapeHtml(item.wiki_link)}" target="_blank" rel="noopener noreferrer">
                Wikipedia ${EXTERNAL_ICON}
              </a>
            </div>
          `
              : ""
          }
        </article>
        ${
          hasMedia
            ? `<div class="media-cards-grid">${imageCard}${videoCard}</div>`
            : ""
        }
      </section>
    `;
  };

  const renderStatePanel = () => {
    if (!activeState) {
      renderWelcome();
      return;
    }

    const stateItems = queryArtFormsByState(activeState);

    // Build deduplicated category list preserving clean display labels
    const categoryMap = new Map();
    stateItems.forEach((item) => {
      const label = getCategory(item);
      const key = normalizeKey(label);
      if (!categoryMap.has(key)) {
        categoryMap.set(key, { key, label, count: 0 });
      }
      categoryMap.get(key).count += 1;
    });
    const categories = Array.from(categoryMap.values()).sort((a, b) =>
      a.label.localeCompare(b.label)
    );

    const filteredItems =
      selectedCategories.size === 0
        ? stateItems
        : stateItems.filter((item) => selectedCategories.has(normalizeKey(getCategory(item))));

    const countLabel =
      stateItems.length === 0
        ? "No art forms added yet"
        : selectedCategories.size === 0
          ? `${stateItems.length} art form${stateItems.length === 1 ? "" : "s"}`
          : `${filteredItems.length} of ${stateItems.length} art form${stateItems.length === 1 ? "" : "s"}`;

    const selectedPills = categories
      .filter((cat) => selectedCategories.has(cat.key))
      .map(
        (cat) => `
          <span class="filter-pill">
            <span>${escapeHtml(cat.label)}</span>
            <button
              type="button"
              class="filter-pill-remove"
              data-remove-filter="${escapeHtml(cat.key)}"
              aria-label="Remove ${escapeHtml(cat.label)} filter"
            >
              ${CLOSE_ICON}
            </button>
          </span>
        `
      )
      .join("");

    const filterOptions = categories
      .map(
        (cat) => `
          <label class="filter-option">
            <span class="checkbox-wrapper">
              <input
                type="checkbox"
                class="checkbox"
                data-filter-category="${escapeHtml(cat.key)}"
                ${selectedCategories.has(cat.key) ? "checked" : ""}
              />
              <span>${escapeHtml(cat.label)}</span>
            </span>
            <span class="filter-option-count">${cat.count}</span>
          </label>
        `
      )
      .join("");

    container.innerHTML = `
      <div class="card-header info-panel-header" data-slot="card-header">
        <h2 class="card-title">${escapeHtml(activeState)}</h2>
        <p class="card-description">${escapeHtml(countLabel)}</p>
        <div class="card-action" data-slot="card-action">
          <button type="button" class="btn btn-outline btn-sm" id="map-reset-btn">Back to map</button>
        </div>
      </div>
      ${
        stateItems.length > 0
          ? `
        <div class="filter-bar">
          <div class="filter-trigger-wrap">
            <button
              type="button"
              class="btn btn-outline btn-sm"
              id="filter-toggle-btn"
              aria-expanded="${isFilterOpen}"
              aria-haspopup="true"
            >
              ${FILTER_ICON}
              <span>Filter</span>
              ${selectedCategories.size > 0 ? `<span class="filter-count">${selectedCategories.size}</span>` : ""}
            </button>
            ${
              isFilterOpen
                ? `
              <div class="filter-popover" role="group" aria-label="Filter by art form type">
                <div class="filter-popover-header">
                  <span>Art form type</span>
                  ${
                    selectedCategories.size > 0
                      ? `<button type="button" class="btn btn-ghost btn-xs" id="filter-clear-btn">Clear</button>`
                      : ""
                  }
                </div>
                ${filterOptions}
              </div>
            `
                : ""
            }
          </div>
          ${selectedPills ? `<div class="filter-pills">${selectedPills}</div>` : ""}
        </div>
        <div class="art-forms-list">
          ${
            filteredItems.length > 0
              ? filteredItems.map(renderArtFormGroup).join("")
              : `
            <div class="empty-state">
              <p class="card-title">No matching art forms</p>
              <p class="card-description">Try removing a filter pill to see more art forms in ${escapeHtml(activeState)}.</p>
            </div>
          `
          }
        </div>
      `
          : `
        <div class="empty-state">
          <p class="card-title">No art forms yet</p>
          <p class="card-description">Art forms for ${escapeHtml(activeState)} haven't been added to the database yet.</p>
        </div>
      `
      }
    `;

    // Bind events
    const resetBtn = container.querySelector("#map-reset-btn");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        document.dispatchEvent(new CustomEvent("mapreset"));
      });
    }

    const filterBtn = container.querySelector("#filter-toggle-btn");
    if (filterBtn) {
      filterBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        isFilterOpen = !isFilterOpen;
        renderStatePanel();
      });
    }

    const clearBtn = container.querySelector("#filter-clear-btn");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        selectedCategories.clear();
        renderStatePanel();
      });
    }

    container.querySelectorAll("[data-filter-category]").forEach((checkbox) => {
      checkbox.addEventListener("change", (e) => {
        const key = e.target.getAttribute("data-filter-category");
        if (e.target.checked) {
          selectedCategories.add(key);
        } else {
          selectedCategories.delete(key);
        }
        renderStatePanel();
      });
    });

    container.querySelectorAll("[data-remove-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-remove-filter");
        selectedCategories.delete(key);
        renderStatePanel();
      });
    });
  };

  // Close filter popover when clicking outside
  document.addEventListener("click", (e) => {
    if (!isFilterOpen) return;
    if (!e.target.closest(".filter-trigger-wrap")) {
      isFilterOpen = false;
      renderStatePanel();
    }
  });

  // React to state selection / reset from indiaMap.js
  document.addEventListener("statechange", (e) => {
    const nextState = e.detail?.name || null;
    if (nextState !== activeState) {
      selectedCategories.clear();
      isFilterOpen = false;
    }
    activeState = nextState;
    renderStatePanel();
    container.scrollTop = 0;
  });

  try {
    if (typeof initSqlJs !== "function") {
      throw new Error("sql.js failed to load");
    }
    const [SQL, dbResponse] = await Promise.all([
      initSqlJs({ locateFile: (file) => `${sqlWasmBaseUrl}${file}` }),
      fetch(dbUrl),
    ]);
    if (!dbResponse.ok) {
      throw new Error(`Failed to load SQLite database: ${dbResponse.status}`);
    }
    const buffer = await dbResponse.arrayBuffer();
    db = new SQL.Database(new Uint8Array(buffer));

    const stats = db.exec(
      'SELECT COUNT(*), COUNT(DISTINCT "State") FROM art_forms'
    );
    if (stats.length > 0 && stats[0].values.length > 0) {
      [totalCount, stateCount] = stats[0].values[0];
    }
  } catch (err) {
    console.error(err);
  }

  renderWelcome();
}

document.addEventListener("DOMContentLoaded", () => {
  initInfoPanel().catch((err) => console.error(err));
});
