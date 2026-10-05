'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const workflowPath = path.join(__dirname, 'lunch-email-to-calendar.workflow.json');
const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));
const nodes = workflow.nodes ?? [];
const nodeNames = new Set(nodes.map((node) => String(node.name ?? '')));
const nodeByName = new Map(nodes.map((node) => [String(node.name ?? ''), node]));

assert.equal(nodeNames.has('Calendar Create Placeholder'), false);
assert.equal(nodeNames.has('Apply Gmail Label Placeholder'), false);
assert.equal(nodeNames.has('Build Calendar Request'), true);
assert.equal(nodeNames.has('Create Calendar Event (Simulated)'), true);
assert.equal(nodeNames.has('Calendar API Required?'), true);
assert.equal(nodeNames.has('Create Calendar Event API'), true);
assert.equal(nodeNames.has('Normalize Calendar API Result'), true);
assert.equal(nodeNames.has('Normalize Calendar API Error'), true);
assert.equal(nodeNames.has('Build Gmail Modify Request'), true);
assert.equal(nodeNames.has('Gmail Label Catalog API Required?'), true);
assert.equal(nodeNames.has('List Gmail Labels API'), true);
assert.equal(nodeNames.has('Normalize Gmail Label Catalog From API'), true);
assert.equal(nodeNames.has('Use Provided Gmail Label Catalog'), true);
assert.equal(nodeNames.has('Fallback Gmail Label Catalog On API Error'), true);
assert.equal(nodeNames.has('Gmail Label API Required?'), true);
assert.equal(nodeNames.has('Apply Gmail Labels API'), true);
assert.equal(nodeNames.has('Normalize Gmail Label API Result'), true);
assert.equal(nodeNames.has('Normalize Gmail Label API Error'), true);
assert.equal(nodeNames.has('Apply Gmail Labels (Simulated)'), true);
assert.equal(nodeNames.has('Run Result Output'), true);

assert.equal(nodeByName.get('Create Calendar Event API')?.onError, 'continueErrorOutput');
assert.equal(nodeByName.get('Apply Gmail Labels API')?.onError, 'continueErrorOutput');
assert.equal(nodeByName.get('List Gmail Labels API')?.onError, 'continueErrorOutput');

const connections = workflow.connections ?? {};
assert.equal(Boolean(connections['Build Calendar Request']), true);
assert.equal(Boolean(connections['Calendar API Required?']), true);
assert.equal(Boolean(connections['Create Calendar Event (Simulated)']), true);
assert.equal(Boolean(connections['Create Calendar Event API']), true);
assert.equal(Boolean(connections['Normalize Calendar API Result']), true);
assert.equal(Boolean(connections['Normalize Calendar API Error']), true);
assert.equal(Boolean(connections['Build Gmail Modify Request']), true);
assert.equal(Boolean(connections['Gmail Label Catalog API Required?']), true);
assert.equal(Boolean(connections['List Gmail Labels API']), true);
assert.equal(Boolean(connections['Normalize Gmail Label Catalog From API']), true);
assert.equal(Boolean(connections['Use Provided Gmail Label Catalog']), true);
assert.equal(Boolean(connections['Fallback Gmail Label Catalog On API Error']), true);
assert.equal(Boolean(connections['Gmail Label API Required?']), true);
assert.equal(Boolean(connections['Apply Gmail Labels API']), true);
assert.equal(Boolean(connections['Normalize Gmail Label API Result']), true);
assert.equal(Boolean(connections['Normalize Gmail Label API Error']), true);
assert.equal(Boolean(connections['Apply Gmail Labels (Simulated)']), true);

console.log('Workflow JSON structure tests passed.');
