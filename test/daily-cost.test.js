const { test } = require("node:test");
const assert = require("node:assert/strict");
const { dailyCosts, barHeights } = require("../daily-cost.js");

const nodes = [
	{ from: "2026-12-10T00:00:00.000+01:00", cost: 40.2, consumption: 30 },
	{ from: "2026-12-11T00:00:00.000+01:00", cost: null, consumption: null },
	{ from: "2026-12-12T00:00:00.000+01:00", cost: 55.9, consumption: 41.5 }
];

test("dailyCosts adds additional cost per kWh when included", () => {
	const res = dailyCosts(nodes, { additionalCostPerKWH: [{ label: "Nettleie", price: 0.4 }, { price: 0.1 }], includeAdditionalCostsInPrice: true });
	assert.equal(res.length, 2);
	assert.equal(res[0].from, "2026-12-10T00:00:00.000+01:00");
	assert.ok(Math.abs(res[0].cost - (40.2 + 0.5 * 30)) < 1e-9);
	assert.ok(Math.abs(res[1].cost - (55.9 + 0.5 * 41.5)) < 1e-9);
	assert.equal(res[1].consumption, 41.5);
});

test("dailyCosts uses Tibber cost only when additional costs not included", () => {
	const res = dailyCosts(nodes, { additionalCostPerKWH: [{ price: 0.4 }], includeAdditionalCostsInPrice: false });
	assert.equal(res[0].cost, 40.2);
});

test("dailyCosts tolerates missing input", () => {
	assert.deepEqual(dailyCosts(undefined, {}), []);
	assert.deepEqual(dailyCosts([], { additionalCostPerKWH: [] }), []);
});

test("dailyCosts keeps only the last N days", () => {
	const many = Array.from({ length: 9 }, (_, i) => ({ from: `d${i}`, cost: i + 1, consumption: 1 }));
	const res = dailyCosts(many, { additionalCostPerKWH: [] }, 7);
	assert.equal(res.length, 7);
	assert.equal(res[0].from, "d2");
});

test("barHeights scales to max with a visible minimum", () => {
	assert.deepEqual(barHeights([50, 100, 0], 60, 2), [30, 60, 2]);
	assert.deepEqual(barHeights([], 60, 2), []);
	assert.deepEqual(barHeights([0, 0], 60, 2), [2, 2]);
});

const { monthToDate } = require("../daily-cost.js");

test("monthToDate sums complete days in the current month plus today", () => {
	const days = [
		{ from: "2026-11-30T00:00:00.000+01:00", cost: 100, consumption: 50 },
		{ from: "2026-12-01T00:00:00.000+01:00", cost: 60, consumption: 30 },
		{ from: "2026-12-02T00:00:00.000+01:00", cost: 40, consumption: 20 }
	];
	const now = new Date(2026, 11, 3, 12, 0); // local time, 3 Dec
	const res = monthToDate(days, now, { cost: 10, consumption: 5 });
	assert.equal(res.cost, 110);
	assert.equal(res.consumption, 55);
});

test("monthToDate works without today's data and on the first of the month", () => {
	const days = [{ from: "2026-11-30T00:00:00.000+01:00", cost: 100, consumption: 50 }];
	const res = monthToDate(days, new Date(2026, 11, 1, 0, 30), null);
	assert.deepEqual(res, { cost: 0, consumption: 0 });
	assert.deepEqual(monthToDate(undefined, new Date(), { cost: 2, consumption: 1 }), { cost: 2, consumption: 1 });
});

const { weekdayLabel, monthLabel } = require("../daily-cost.js");

test("weekday and month labels follow the language", () => {
	assert.equal(weekdayLabel("2026-12-18T12:00:00.000+01:00", "nb"), "Fr");
	assert.equal(weekdayLabel("2026-12-18T12:00:00.000+01:00", "en"), "Fr");
	assert.equal(monthLabel(new Date(2026, 11, 18), "nb"), "Desember");
	assert.equal(monthLabel(new Date(2026, 11, 18), "en"), "December");
});
