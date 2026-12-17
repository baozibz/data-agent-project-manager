import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { buildExportableSvg } from './exportSvg';
import { getFrameworkById } from './model';

test('buildExportableSvg emits valid interactive XML SVG with 5 scenario tabs and framework toggles', () => {
  const svg = buildExportableSvg('all', getFrameworkById('opencode'));
  assert.ok(svg.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(svg.includes('<svg xmlns="http://www.w3.org/2000/svg"'));
  assert.ok(svg.trim().endsWith('</svg>'));

  for (const label of [
    '全景架构',
    '沙箱与S3挂载',
    '场景1 · 问数',
    '场景2 · 异步任务',
    '项目隔离与共享',
  ]) {
    assert.ok(svg.includes(label), `Missing scenario tab: ${label}`);
  }

  for (const fw of ['OpenCode', 'Pi', 'DeepSeekHarness']) {
    assert.ok(svg.includes(fw), `Missing framework toggle: ${fw}`);
  }

  assert.ok(svg.includes('data-scenario-tab="ask_data"'));
  assert.ok(svg.includes('data-framework-btn="pi"'));
  assert.ok(svg.includes('data-node-id="scene_ask_data"'));
  assert.ok(svg.includes('data-edge-id="e_async_broker"'));
  assert.ok(svg.includes('data-role="detail-panel"'));
  assert.ok(svg.includes('data-clear-node="1"'));
});

test('embedded script inside exported interactive SVG parses cleanly via vm.Script', () => {
  const svg = buildExportableSvg('ask_data', getFrameworkById('deepseekharness'), 'scene_ask_data');
  const match = svg.match(/<script type="application\/ecmascript"><!\[CDATA\[([\s\S]*?)\]\]><\/script>/);
  assert.ok(match && match[1], 'Exported SVG must contain a CDATA script block');

  assert.doesNotThrow(() => {
    new vm.Script(match[1]);
  });

  // Initial selected node shows clear button visible and ask_data dimmed/active state
  assert.ok(svg.includes('"scenarioId":"ask_data"'));
  assert.ok(svg.includes('"frameworkId":"deepseekharness"'));
  assert.ok(svg.includes('"selectedNodeId":"scene_ask_data"'));
  assert.ok(svg.includes('data-clear-node="1" class="svg-btn" visibility="visible"'));
});
