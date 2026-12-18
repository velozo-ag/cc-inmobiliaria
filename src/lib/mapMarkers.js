export const MAP_STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
export const DEFAULT_CITY_CENTER = [-58.8385, -27.4765];

function markerPrice(prop) {
  return (prop.priceLabel || "Consultar").split(" · ").join("\n");
}

export function applyMarkerStyle(wrap, isSelected, isMuted = false) {
  const badge = wrap.querySelector('[data-role="badge"]');
  const accent = wrap.querySelector('[data-role="accent"]');
  const tip = wrap.querySelector('[data-role="tip"]');
  if (!badge || !accent || !tip) return;

  wrap.setAttribute("aria-pressed", String(isSelected));
  wrap.style.zIndex = isSelected ? "30" : "10";
  wrap.style.opacity = isMuted ? "0.6" : "1";

  badge.className = isSelected
    ? "inline-flex items-stretch bg-[#121312] text-white text-[11px] font-semibold tracking-tight tabular-nums border border-[#121312] shadow-[0_6px_16px_rgba(18,19,18,0.28)] whitespace-nowrap transition-transform duration-200 -translate-y-0.5"
    : "inline-flex items-stretch bg-[#F4F1EA] text-[#121312] text-[10px] font-semibold tracking-tight tabular-nums border border-[#121312]/75 shadow-[0_4px_10px_rgba(18,19,18,0.14)] whitespace-nowrap hover:bg-[#121312] hover:text-white hover:-translate-y-0.5 transition-all duration-200";

  accent.className = isSelected ? "w-1.5 bg-[#A80038] shrink-0" : "w-1 bg-[#A80038] shrink-0";
  tip.style.borderTop = isSelected ? "6px solid #121312" : "5px solid #121312";
}

export function buildMarkerNode(prop, isSelected, isMuted, onSelect, onHoverStart, onHoverEnd) {
  const wrap = document.createElement("button");
  wrap.type = "button";
  wrap.setAttribute("aria-label", `Ver ${prop.title}, ${prop.priceLabel || "Consultar"}`);
  wrap.style.cursor = "pointer";
  wrap.style.display = "flex";
  wrap.style.flexDirection = "column";
  wrap.style.alignItems = "center";
  wrap.style.background = "transparent";
  wrap.style.border = "0";
  wrap.style.padding = "0";

  const badge = document.createElement("span");
  badge.dataset.role = "badge";

  const accent = document.createElement("span");
  accent.dataset.role = "accent";

  const label = document.createElement("span");
  label.className = "px-2 py-1 whitespace-pre text-center leading-tight";
  label.textContent = markerPrice(prop);
  wrap.title = prop.title;

  badge.appendChild(accent);
  badge.appendChild(label);

  const tip = document.createElement("span");
  tip.dataset.role = "tip";
  tip.style.width = "0";
  tip.style.height = "0";
  tip.style.borderLeft = "5px solid transparent";
  tip.style.borderRight = "5px solid transparent";

  wrap.appendChild(badge);
  wrap.appendChild(tip);
  wrap.addEventListener("click", onSelect);
  if (onHoverStart) wrap.addEventListener("mouseenter", onHoverStart);
  if (onHoverEnd) wrap.addEventListener("mouseleave", onHoverEnd);

  applyMarkerStyle(wrap, isSelected, isMuted);
  return wrap;
}

export function createOfficeMarkerElement() {
  const officeEl = document.createElement("div");
  officeEl.className =
    "px-2 py-0.5 bg-[#121312] text-white text-[10px] font-medium tracking-tight border border-white/50 whitespace-nowrap pointer-events-none";
  officeEl.textContent = "Oficina · Don Bosco 1180";
  return officeEl;
}
