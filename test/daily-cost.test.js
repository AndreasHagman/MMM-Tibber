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
