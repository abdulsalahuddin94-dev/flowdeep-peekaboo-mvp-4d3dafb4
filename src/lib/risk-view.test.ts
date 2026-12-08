import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { filterRiskView } from './risk-view';
import { risks } from './mock-data';
import type { RiskRecord } from './risk-store';
const rows: RiskRecord[] = risks.map((r) => ({ ...r, updates: [] }));
test('table and heatmap share combined search and project/category/status filters', () => {
 const result = filterRiskView(rows, { query: 'delivery', projects: ['ERP System Upgrade'], categories: ['Vendor'], status: 'In Progress', severity: 'High' }, () => 'High');
 assert.deepEqual(result.map((r) => r.id), ['R-091']);
 assert.equal(filterRiskView(rows, { query: 'delivery', projects: ['ERP System Upgrade'], categories: ['Technical'], status: 'In Progress', severity: 'High' }, () => 'High').length, 0);
});
test('empty project and category selections include all risks', () => { assert.equal(filterRiskView(rows, { query: '', projects: [], categories: [], severity: 'all', status: 'all' }, () => 'High').length, rows.length); });
