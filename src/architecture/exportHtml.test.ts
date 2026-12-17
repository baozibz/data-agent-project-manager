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
});
