"use strict";

/*
 * Daily cost bars: electricity cost per day for the last N complete days.
 * Pure helpers are shared with node tests; renderDailyCost runs in the browser.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.dailyCosts = api.dailyCosts;
    root.barHeights = api.barHeights;
    root.renderDailyCost = api.renderDailyCost;
  }
})(typeof self !== "undefined" ? self : this, function () {
  // Same rule as "cost today": Tibber cost (+ additional cost per kWh when included).
  function dailyCosts(nodes, config, days) {
    if (!Array.isArray(nodes)) return [];
    const extraPerKWh =
      config && config.includeAdditionalCostsInPrice !== false
        ? ((config && config.additionalCostPerKWH) || []).reduce((s, a) => s + (Number(a.price) || 0), 0)
        : 0;
    const res = nodes
      .filter((n) => n && typeof n.cost === "number" && typeof n.consumption === "number")
      .map((n) => ({
        from: n.from,
        consumption: n.consumption,
        cost: n.cost + extraPerKWh * n.consumption
      }));
    return days ? res.slice(-days) : res;
  }

  function barHeights(values, maxHeight, minHeight) {
    const max = values.reduce((m, v) => (v > m ? v : m), 0);
    return values.map((v) => (max > 0 ? Math.max(minHeight, Math.round((v / max) * maxHeight)) : minHeight));
  }

  function el(tag, className, text) {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (text != null) e.textContent = text;
    return e;
  }

  function renderDailyCost(container, nodes, config, translate) {
    if (!container) return;
    const days = dailyCosts(nodes, config, config.dailyCostDays);
    container.innerHTML = "";
    if (days.length === 0) return;

    const unit = config.accumulatedCostCurrency || "kr";
    if (config.dailyCostTitle !== null) {
      container.appendChild(el("div", "tibber-daily-title", config.dailyCostTitle || translate("COST PER DAY")));
    }

    const heights = barHeights(days.map((d) => d.cost), config.dailyCostBarHeight, 2);
    const chart = el("div", "tibber-daily-chart");
    days.forEach((d, i) => {
      const col = el("div", "tibber-daily-col");
      col.appendChild(el("div", "tibber-daily-value", String(Math.round(d.cost))));
      const bar = el("div", "tibber-daily-bar");
      bar.style.height = heights[i] + "px";
      bar.style.background = config.dailyCostBarColor;
      col.appendChild(bar);
      const day = typeof moment === "function" ? moment(d.from).format("dd") : new Date(d.from).toDateString().slice(0, 2);
      col.appendChild(el("div", "tibber-daily-day", day));
      chart.appendChild(col);
    });
    container.appendChild(chart);

    if (config.dailyCostShowSum) {
      const sum = days.reduce((s, d) => s + d.cost, 0);
      container.appendChild(
        el("div", "tibber-daily-sum", translate("SUM DAYS").replace("{days}", days.length) + ": " + Math.round(sum) + " " + unit)
      );
    }
  }

  return { dailyCosts, barHeights, renderDailyCost };
});
