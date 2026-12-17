import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ARCH_EDGES,
  ARCH_NODES,
  FRAMEWORKS,
  LAYER_BANDS,
  SCENARIOS,
  applyNodeEdits,
  buildExportableSvg,
  computeEdgePath,
  getConnectedEdgeIds,
  getFrameworkById,
  getNodeById,
  getSandboxDisplayPaths,
  getScenarioById,
  isEdgeActiveInScenario,
  isNodeActiveInScenario,
} from './model';

test('all architecture edges reference valid existing nodes', () => {
  for (const edge of ARCH_EDGES) {
    assert.ok(getNodeById(edge.from), `Missing source node: ${edge.from}`);
    assert.ok(getNodeById(edge.to), `Missing target node: ${edge.to}`);
  }
});

test('all 5 architectural layers contain at least one node', () => {
  for (const band of LAYER_BANDS) {
    const count = ARCH_NODES.filter((node) => node.layer === band.id).length;
    assert.ok(count > 0, `Layer ${band.id} should have at least one node`);
  }
});

test('frameworks include opencode, pi, and deepseekharness', () => {
  const ids = FRAMEWORKS.map((f) => f.id);
  assert.deepEqual(ids, ['opencode', 'pi', 'deepseekharness']);
  assert.equal(getFrameworkById('deepseekharness').name, 'DeepSeekHarness');
});

test('scenario filtering highlights DuckDB/Parquet nodes in ask_data scenario', () => {
  const askDataNode = getNodeById('scene_ask_data');
  const asyncWorkerNode = getNodeById('scene_async_worker');
  assert.ok(askDataNode && asyncWorkerNode);
  assert.equal(isNodeActiveInScenario(askDataNode, 'ask_data'), true);
  assert.equal(isNodeActiveInScenario(asyncWorkerNode, 'ask_data'), false);
});

test('async_tool scenario activates async worker, broker, and S3 writeback edges', () => {
  const asyncEdge = ARCH_EDGES.find((e) => e.id === 'e_async_broker');
  const askEdge = ARCH_EDGES.find((e) => e.id === 'e_ask_struct');
  assert.ok(asyncEdge && askEdge);
  assert.equal(isEdgeActiveInScenario(asyncEdge, 'async_tool'), true);
  assert.equal(isEdgeActiveInScenario(askEdge, 'async_tool'), false);
});

test('scenario step references point to valid architecture nodes', () => {
  for (const scenario of SCENARIOS) {
    const fetched = getScenarioById(scenario.id);
    assert.equal(fetched.id, scenario.id);
    for (const step of scenario.steps) {
      assert.ok(getNodeById(step.nodeId), `Invalid nodeId in scenario ${scenario.id}: ${step.nodeId}`);
    }
  }
});

test('computeEdgePath and getConnectedEdgeIds produce valid geometry and connectivity', () => {
  const s3Node = getNodeById('s3_cloud_fs');
  const sb1Node = getNodeById('sandbox_1');
  assert.ok(s3Node && sb1Node);
  const geom = computeEdgePath(sb1Node, s3Node);
  assert.ok(geom.path.startsWith('M '));
  assert.ok(getConnectedEdgeIds('s3_cloud_fs').includes('e_sb1_s3'));
});

test('applyNodeEdits and getSandboxDisplayPaths apply user overrides without mutating ARCH_NODES', () => {
  const edited = applyNodeEdits(ARCH_NODES, {
    scene_ask_data: {
      title: '自定义问数卡片',
      subtitle: '直读 Parquet 数据集',
      techStackText: 'DuckDB · Parquet · S3',
    },
    sandbox_1: {
      workDir: '/sandbox/audit-01',
      mountLabel: '项目文件共享挂载',
    },
  });

  const editedAsk = edited.find((n) => n.id === 'scene_ask_data');
  assert.equal(editedAsk?.title, '自定义问数卡片');
  assert.equal(editedAsk?.subtitle, '直读 Parquet 数据集');
  assert.deepEqual(editedAsk?.techStack, ['DuckDB', 'Parquet', 'S3']);
  assert.equal(getNodeById('scene_ask_data')?.title, '场景 1 · 智能问数引擎');

  const paths = getSandboxDisplayPaths('sandbox_1', {
    sandbox_1: { workDir: '/sandbox/audit-01', mountLabel: '项目文件共享挂载' },
  });
  assert.equal(paths.workDir, '/sandbox/audit-01');
  assert.equal(paths.mountLabel, '项目文件共享挂载');
});

test('buildExportableSvg emits valid SVG containing key iAudit labels', () => {
  const svg = buildExportableSvg('ask_data');
  assert.ok(svg.startsWith('<?xml version="1.0"'));
  assert.ok(svg.includes('<svg'));
  assert.ok(svg.includes('Project A 独立审计项目空间'));
  assert.ok(svg.includes('DuckDB'));
  assert.ok(svg.includes('OpenCode'));
  assert.ok(svg.includes('Pi'));
  assert.ok(svg.includes('DeepSeekHarness'));
});
