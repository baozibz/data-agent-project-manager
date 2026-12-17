import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { buildInteractiveHtml } from './exportHtml';

test('buildInteractiveHtml emits a valid self-contained HTML5 document', () => {
  const html = buildInteractiveHtml({
    initialScenario: 'ask_data',
    initialFramework: 'deepseekharness',
    initialSelectedNodeId: 'scene_ask_data',
    compiledCss: '.bg-white { background-color: #ffffff; }',
  });

  assert.ok(html.startsWith('<!doctype html>'));
  assert.ok(html.includes('<title>iAudit 审计项目空间架构图</title>'));
  assert.ok(html.includes('.bg-white { background-color: #ffffff; }'));
  assert.ok(html.includes('DeepSeekHarness'));
  assert.ok(html.includes('DuckDB'));
  assert.ok(html.includes('S3 云文件系统'));
});

test('embedded script inside exported HTML parses cleanly without syntax errors', () => {
  const html = buildInteractiveHtml({
    initialScenario: 'all',
    initialFramework: 'opencode',
    initialSelectedNodeId: null,
  });

  const match = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(match && match[1], 'Exported HTML must contain an inline <script> block');

  // Verify JS syntax compiles cleanly via Node vm.Script
  assert.doesNotThrow(() => {
    new vm.Script(match[1]);
  });
});

test('exported HTML preserves initial state passed at export time', () => {
  const html = buildInteractiveHtml({
    initialScenario: 'async_tool',
    initialFramework: 'pi',
    initialSelectedNodeId: 'ctrl_async_broker',
  });

  assert.ok(html.includes('"scenarioId":"async_tool"'));
  assert.ok(html.includes('"frameworkId":"pi"'));
  assert.ok(html.includes('"selectedNodeId":"ctrl_async_broker"'));
  assert.ok(html.includes('"mode":"full"'));
  assert.ok(html.includes('"activeNav":"async_tool"'));
});

test('diagram_only mode omits matrix/header/footer in runtime while retaining all 5 scenario toggles', () => {
  const html = buildInteractiveHtml({
    initialScenario: 'all',
    initialFramework: 'opencode',
    initialSelectedNodeId: null,
    mode: 'diagram_only',
  });

  assert.ok(html.includes('"mode":"diagram_only"'));
  assert.ok(html.includes("if (DATA.mode === 'diagram_only')"));
  for (const label of [
    '全景架构',
    '沙箱与S3挂载',
    '场景1 · 问数',
    '场景2 · 异步任务',
    '项目隔离与共享',
  ]) {
    assert.ok(html.includes(label), `Missing scenario label: ${label}`);
  }

  const match = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(match && match[1]);
  assert.doesNotThrow(() => {
    new vm.Script(match[1]);
  });
});

