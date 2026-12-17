import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { buildExportableSvg } from './exportSvg';

test('buildExportableSvg emits valid interactive XML SVG with 5 scenario tabs and lists all 3 frameworks statically', () => {
  const svg = buildExportableSvg('all');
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
    assert.ok(svg.includes(fw), `Missing listed framework: ${fw}`);
  }

  assert.ok(svg.includes('data-scenario-tab="ask_data"'));
  assert.ok(!svg.includes('data-framework-btn='), 'Framework toggle buttons should not be present');
  assert.ok(svg.includes('data-node-id="scene_ask_data"'));
  assert.ok(svg.includes('data-edge-id="e_async_broker"'));
  assert.ok(svg.includes('data-role="detail-panel"'));
  assert.ok(svg.includes('data-clear-node="1"'));
});

test('embedded script inside exported interactive SVG parses cleanly and preserves user card edits', () => {
  const svg = buildExportableSvg('ask_data', {
    selectedNodeId: 'scene_ask_data',
    nodeEdits: {
      scene_ask_data: {
        title: '问数引擎 V2',
        subtitle: '自定义 DuckDB 联邦问数',
        techStackText: 'DuckDB · Parquet · S3',
      },
      sandbox_1: {
        workDir: '/workspace/audit-a',
        mountLabel: '项目文件共享目录',
      },
    },
  });

  const match = svg.match(/<script type="application\/ecmascript"><!\[CDATA\[([\s\S]*?)\]\]><\/script>/);
  assert.ok(match && match[1], 'Exported SVG must contain a CDATA script block');

  assert.doesNotThrow(() => {
    new vm.Script(match[1]);
  });

  assert.ok(svg.includes('问数引擎 V2'));
  assert.ok(svg.includes('自定义 DuckDB 联邦问数'));
  assert.ok(svg.includes('/workspace/audit-a'));
  assert.ok(svg.includes('项目文件共享目录'));
  assert.ok(svg.includes('data-clear-node="1" class="svg-btn" visibility="visible"'));
});
