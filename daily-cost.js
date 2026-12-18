"use strict";

/*
 * Daily bars: electricity cost and consumption per day for the last N complete days,
 * plus a month-to-date summary. Pure helpers are shared with node tests; renderDailyCost
 * runs in the browser.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.dailyCosts = api.dailyCosts;
    root.barHeights = api.barHeights;
    root.monthToDate = api.monthToDate;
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

  // Complete days in the same (local) month as `now`, plus today's running total.
  function monthToDate(days, now, today) {
    const res = { cost: 0, consumption: 0 };
    (days || []).forEach((d) => {
      const from = new Date(d.from);
      if (from.getFullYear() === now.getFullYear() && from.getMonth() === now.getMonth()) {
        res.cost += d.cost;
        res.consumption += d.consumption;
      }
    });
    if (today && typeof today.cost === "number" && typeof today.consumption === "number") {
      res.cost += today.cost;
      res.consumption += today.consumption;
    }
    return res;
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

  function bar(value, height, color, kind) {
    const wrap = el("div", "tibber-daily-barwrap tibber-daily-" + kind);
    wrap.appendChild(el("div", "tibber-daily-value", String(Math.round(value))));
    const b = el("div", "tibber-daily-bar");
    b.style.height = height + "px";
    b.style.background = color;
    wrap.appendChild(b);
    return wrap;
  }

  function swatch(color, label) {
    const s = el("span", "tibber-daily-legend");
    const box = el("span", "tibber-daily-swatch");
    box.style.background = color;
    s.appendChild(box);
    s.appendChild(document.createTextNode(label));
    return s;
  }

  // Short weekday ("Fr") and month name ("Desember") in the mirror's language, without moment.
  function weekdayLabel(date, lang) {
    try {
      const w = new Date(date).toLocaleDateString(lang, { weekday: "short" }).replace(".", "");
      return w.charAt(0).toUpperCase() + w.slice(1, 2);
    } catch (e) {
      return new Date(date).toDateString().slice(0, 2);
    }
  }

  function monthLabel(date, lang) {
    try {
      const m = date.toLocaleDateString(lang, { month: "long" });
      return m.charAt(0).toUpperCase() + m.slice(1);
    } catch (e) {
      return String(date.getMonth() + 1);
    }
  }

  function formatNumber(n) {
    return Math.round(n).toLocaleString("nb-NO");
  }

  function renderDailyCost(container, nodes, config, translate, today, lang) {
    if (!container) return;
    const all = dailyCosts(nodes, config);
    const days = all.slice(-(config.dailyCostDays || 7));
    container.innerHTML = "";
    if (days.length === 0) return;

    const unit = config.accumulatedCostCurrency || "kr";
    const kwhUnit = config.accumulatedPowerUnit || "kWh";
    const showKwh = config.showDailyConsumption !== false;

    if (config.dailyCostTitle !== null) {
      const title = el("div", "tibber-daily-title", config.dailyCostTitle || translate(showKwh ? "COST AND USAGE PER DAY" : "COST PER DAY"));
      if (showKwh) {
        title.appendChild(swatch(config.dailyCostBarColor, unit));
        title.appendChild(swatch(config.dailyConsumptionBarColor, kwhUnit));
      }
      container.appendChild(title);
    }

    const costHeights = barHeights(days.map((d) => d.cost), config.dailyCostBarHeight, 2);
    const kwhHeights = barHeights(days.map((d) => d.consumption), config.dailyCostBarHeight, 2);
    const chart = el("div", "tibber-daily-chart" + (showKwh ? " tibber-daily-pair" : ""));
    days.forEach((d, i) => {
      const col = el("div", "tibber-daily-col");
      const bars = el("div", "tibber-daily-bars");
      bars.appendChild(bar(d.cost, costHeights[i], config.dailyCostBarColor, "cost"));
      if (showKwh) bars.appendChild(bar(d.consumption, kwhHeights[i], config.dailyConsumptionBarColor, "kwh"));
      col.appendChild(bars);
      col.appendChild(el("div", "tibber-daily-day", weekdayLabel(d.from, lang)));
      chart.appendChild(col);
    });
    container.appendChild(chart);

    // dailyCostShowSum: false (older option) hides the summary line as well.
    const summary = config.dailyCostShowSum === false ? "none" : config.dailyCostSummary || "month";
    if (summary === "month") {
      const now = new Date();
      const m = monthToDate(all, now, today);
      const label = translate("MONTH SO FAR").replace("{month}", monthLabel(now, lang));
      container.appendChild(
        el("div", "tibber-daily-sum", label + ": " + formatNumber(m.consumption) + " " + kwhUnit + " · " + formatNumber(m.cost) + " " + unit)
      );
    } else if (summary === "days") {
      const sum = days.reduce((s, d) => s + d.cost, 0);
      container.appendChild(
        el("div", "tibber-daily-sum", translate("SUM DAYS").replace("{days}", days.length) + ": " + formatNumber(sum) + " " + unit)
      );
    }
  }

  return { dailyCosts, barHeights, monthToDate, weekdayLabel, monthLabel, renderDailyCost };
});
