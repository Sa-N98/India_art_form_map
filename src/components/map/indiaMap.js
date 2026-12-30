async function initIndiaMap({
  containerId = "map",
  infoContainerId = "flex-info_container",
  svgUrl = "src/components/map/india.svg",
  zoomDuration = 550,
} = {}) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const response = await fetch(svgUrl);
  if (!response.ok) {
    throw new Error(`Failed to load map SVG: ${response.status}`);
  }

  container.innerHTML = await response.text();
  const svg = container.querySelector("svg");
  if (!svg) return;

  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svg.classList.add("india-map-svg");

  const vbValues = (svg.getAttribute("viewBox") || "0 0 612 696")
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  const baseViewBox = {
    x: vbValues[0],
    y: vbValues[1],
    w: vbValues[2],
    h: vbValues[3],
  };
  const baseRatio = baseViewBox.w / baseViewBox.h;
  let currentViewBox = { ...baseViewBox };
  let animationFrameId = null;

  const tooltip = document.createElement("div");
  tooltip.id = "map-tooltip";
  tooltip.hidden = true;
  document.body.appendChild(tooltip);

  // Label rendered on top of the selected state silhouette
  const stateLabel = document.createElementNS("http://www.w3.org/2000/svg", "text");
  stateLabel.classList.add("state-label");
  stateLabel.setAttribute("aria-hidden", "true");
  svg.appendChild(stateLabel);

  let selectedPath = null;

  const easeInOutCubic = (t) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const applyViewBox = (vb) => {
    currentViewBox = vb;
    svg.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  };

  const animateViewBox = (target, duration = zoomDuration) => {
    if (animationFrameId !== null) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }

    const start = { ...currentViewBox };
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = easeInOutCubic(progress);

      applyViewBox({
        x: start.x + (target.x - start.x) * eased,
        y: start.y + (target.y - start.y) * eased,
        w: start.w + (target.w - start.w) * eased,
        h: start.h + (target.h - start.h) * eased,
      });

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(step);
      } else {
        animationFrameId = null;
      }
    };

    animationFrameId = requestAnimationFrame(step);
  };

  const computeTargetViewBox = (path) => {
    const bbox = path.getBBox();
    const cx = bbox.x + bbox.width / 2;
    const cy = bbox.y + bbox.height / 2;

    const paddingFactor = 2.1;
    const minHeight = 135;

    let targetW = bbox.width * paddingFactor;
    let targetH = bbox.height * paddingFactor;

    if (targetH < minHeight) {
      targetH = minHeight;
      targetW = targetH * baseRatio;
    }

    if (targetW / targetH > baseRatio) {
      targetH = targetW / baseRatio;
    } else {
      targetW = targetH * baseRatio;
    }

    targetW = Math.min(targetW, baseViewBox.w);
    targetH = Math.min(targetH, baseViewBox.h);

    return {
      cx,
      cy,
      bbox,
      viewBox: {
        x: cx - targetW / 2,
        y: cy - targetH / 2,
        w: targetW,
        h: targetH,
      },
    };
  };

  const resetZoom = () => {
    if (!selectedPath) return;

    selectedPath.classList.remove("is-selected");
    selectedPath = null;
    svg.classList.remove("has-selection");
    stateLabel.classList.remove("is-visible");
    tooltip.hidden = true;

    animateViewBox(baseViewBox);

    document.dispatchEvent(
      new CustomEvent("statechange", {
        detail: { id: null, name: null },
      })
    );
  };

  const selectState = (path) => {
    const stateName = path.getAttribute("aria-label") || path.id;
    const stateId = path.id;

    // Clicking the already selected state zooms back out
    if (selectedPath === path) {
      resetZoom();
      return;
    }

    if (selectedPath) selectedPath.classList.remove("is-selected");
    selectedPath = path;
    path.classList.add("is-selected");
    svg.classList.add("has-selection");
    tooltip.hidden = true;

    // Bring selected state above blurred neighbors, and keep label on top
    svg.insertBefore(path, stateLabel);

    const { cx, cy, viewBox } = computeTargetViewBox(path);
    const fontSize = Math.max(5.5, Math.min(viewBox.w * 0.048, 18));

    stateLabel.classList.remove("is-visible");
    stateLabel.textContent = stateName;
    stateLabel.setAttribute("x", cx.toFixed(1));
    stateLabel.setAttribute("y", cy.toFixed(1));
    stateLabel.style.fontSize = `${fontSize.toFixed(2)}px`;

    animateViewBox(viewBox);

    requestAnimationFrame(() => {
      if (selectedPath === path) {
        stateLabel.classList.add("is-visible");
      }
    });

    document.dispatchEvent(
      new CustomEvent("statechange", {
        detail: { id: stateId, name: stateName },
      })
    );
  };

  svg.querySelectorAll("path").forEach((path) => {
    const stateName = path.getAttribute("aria-label") || path.id;

    path.setAttribute("tabindex", "0");
    path.setAttribute("role", "button");

    const moveTooltip = (e) => {
      const offset = 12;
      tooltip.style.left = `${e.clientX + offset}px`;
      tooltip.style.top = `${e.clientY + offset}px`;
    };

    path.addEventListener("mouseenter", (e) => {
      if (selectedPath === path) return;
      tooltip.textContent = stateName;
      tooltip.hidden = false;
      moveTooltip(e);
    });
    path.addEventListener("mousemove", (e) => {
      if (selectedPath === path) return;
      moveTooltip(e);
    });
    path.addEventListener("mouseleave", () => {
      tooltip.hidden = true;
    });
    path.addEventListener("click", () => selectState(path));
    path.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        selectState(path);
      }
    });
  });

  // Clicking empty background resets the zoom
  svg.addEventListener("click", (e) => {
    if (e.target === svg && selectedPath) {
      resetZoom();
    }
  });

  // Pressing Escape resets the zoom
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && selectedPath) {
      resetZoom();
    }
  });

  // External reset trigger (e.g., Back to map button in infoPanel.js)
  document.addEventListener("mapreset", () => {
    resetZoom();
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initIndiaMap().catch((err) => console.error(err));
});
