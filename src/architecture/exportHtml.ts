import { renderInteractiveSvgDocument } from './exportSvg';
import {
  ARCH_EDGES,
  ARCH_NODES,
  FRAMEWORKS,
  LAYER_BANDS,
  SCENARIOS,
  applyNodeEdits,
  computeEdgePath,
  parseTechStackText,
  type NodeEditsMap,
  type ScenarioId,
} from './model';

export type ExportHtmlMode = 'full' | 'diagram_only';

export interface ExportHtmlOptions {
  initialScenario: ScenarioId;
  initialSelectedNodeId: string | null;
  initialNodeEdits?: NodeEditsMap;
  compiledCss?: string;
  mode?: ExportHtmlMode;
}

export function collectDocumentCss(): string {
  if (typeof document === 'undefined') return '';
  const chunks: string[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = sheet.cssRules;
      if (!rules) continue;
      for (const rule of Array.from(rules)) {
        chunks.push(rule.cssText);
      }
    } catch {
      // Skip cross-origin stylesheets (e.g., Google Fonts) that block cssRules access
    }
  }
  return chunks.join('\n');
}

function escapeJsonForHtml(data: unknown): string {
  return JSON.stringify(data).replaceAll('<', '\\u003c');
}

const FALLBACK_BASE_CSS = `
  *, *::before, *::after { box-sizing: border-box; }
  body {
    margin: 0;
    background-color: #F8FAFC;
    color: #0F172A;
    font-family: "Plus Jakarta Sans", "Noto Sans SC", -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .font-mono {
    font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
    font-variant-numeric: tabular-nums;
  }
  .tabular-nums { font-variant-numeric: tabular-nums; }
  @media (prefers-reduced-motion: no-preference) {
    .flow-dash-animated {
      stroke-dasharray: 6 6;
      animation: flowDash 1.4s linear infinite;
    }
  }
  @keyframes flowDash {
    to { stroke-dashoffset: -24; }
  }
`;

export function buildInteractiveHtml(options: ExportHtmlOptions): string {
  const mode: ExportHtmlMode = options.mode ?? 'full';
  const initialNav = mode === 'full' ? 'context' : 'all';
  const cssContent = [FALLBACK_BASE_CSS, options.compiledCss ?? ''].filter(Boolean).join('\n');

  const payload = {
    mode,
    LAYER_BANDS,
    FRAMEWORKS,
    ARCH_NODES,
    ARCH_EDGES,
    SCENARIOS,
    initialState: {
      activeNav: initialNav,
      scenarioId: options.initialScenario,
      selectedNodeId: options.initialSelectedNodeId,
      nodeEdits: options.initialNodeEdits ?? {},
    },
  };

  const clientRuntimeScript = `
(function () {
  var DATA = ${escapeJsonForHtml(payload)};
  var state = {
    activeNav: DATA.initialState.activeNav || 'context',
    scenarioId: DATA.initialState.scenarioId || 'all',
    selectedNodeId: DATA.initialState.selectedNodeId || null,
    nodeEdits: DATA.initialState.nodeEdits || {},
    notice: null
  };

  var NODE_SURFACE = {
    slate: {
      base: 'bg-white border-slate-300 hover:border-slate-500',
      selected: 'bg-white border-slate-900 ring-2 ring-slate-900/15',
      title: 'text-slate-900'
    },
    blue: {
      base: 'bg-[#F8FAFF] border-blue-200 hover:border-blue-500',
      selected: 'bg-white border-blue-600 ring-2 ring-blue-600/20',
      title: 'text-blue-950'
    },
    emerald: {
      base: 'bg-[#F4FBF7] border-emerald-200 hover:border-emerald-500',
      selected: 'bg-white border-emerald-600 ring-2 ring-emerald-600/20',
      title: 'text-emerald-950'
    },
    amber: {
      base: 'bg-[#FFFDF5] border-amber-200 hover:border-amber-500',
      selected: 'bg-white border-amber-600 ring-2 ring-amber-600/20',
      title: 'text-amber-950'
    },
    indigo: {
      base: 'bg-[#F6F7FF] border-indigo-200 hover:border-indigo-500',
      selected: 'bg-white border-indigo-600 ring-2 ring-indigo-600/20',
      title: 'text-indigo-950'
    }
  };

  var ISOLATION_ROWS = [
    {
      dimension: 'Agent 运行时与计算沙箱',
      withinProject: '1 会话 = 1 独立沙箱与独立工作目录（进程、内存、临时计算互不干扰）',
      acrossProjects: '按项目独立命名空间与网络策略，严禁跨项目通信'
    },
    {
      dimension: 'S3 云文件系统挂载',
      withinProject: '同项目沙箱通过项目空间同步挂载同一 S3 前缀，文件与底稿实时共享',
      acrossProjects: '独立 Bucket Prefix 与 STS 临时凭证，跨项目不可挂载'
    },
    {
      dimension: '结构化数据（DB / Parquet）',
      withinProject: '共享项目账套数据库视图与 Parquet 集市，供 DuckDB 问数',
      acrossProjects: '按 Project Schema / 数据集路径严格隔离查询域'
    },
    {
      dimension: '非结构化文档与会话内容',
      withinProject: '共享项目合同/PDF 文档与团队历史会话上下文，支持协同接力',
      acrossProjects: '文档索引与会话存储按 Project ID 隔离，无交叉检索'
    },
    {
      dimension: 'MCP 工具与异步任务执行',
      withinProject: 'MCP 网关统一注入 Project 上下文，异步产物回写项目共享空间',
      acrossProjects: 'Task ID 与工具权限严格校验归属项目，防止越权调用'
    }
  ];

  function esc(str) {
    return String(str)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  var parseTechStackText = ${parseTechStackText.toString()};
  var applyNodeEdits = ${applyNodeEdits.toString()};
  var computeEdgePath = ${computeEdgePath.toString()};
  var renderInteractiveSvgDocument = ${renderInteractiveSvgDocument.toString()};

  function getEffectiveNodes() {
    return applyNodeEdits(DATA.ARCH_NODES, state.nodeEdits);
  }

  function getSandboxPaths(nodeId) {
    var patch = state.nodeEdits[nodeId];
    var defaultWorkDir = nodeId === 'sandbox_2' ? '/workspace/session-b' : '/workspace/session-a';
    return {
      workDir: patch && patch.workDir !== undefined ? patch.workDir : defaultWorkDir,
      mountLabel: patch && patch.mountLabel !== undefined ? patch.mountLabel : '共享 /project-space'
    };
  }

  function getNodeByIdFrom(nodes, id) {
    return nodes.find(function (n) { return n.id === id; });
  }

  function getScenarioById(id) {
    return DATA.SCENARIOS.find(function (s) { return s.id === id; }) || DATA.SCENARIOS[0];
  }

  function isNodeActive(node, scenarioId) {
    return scenarioId === 'all' || node.scenarios.indexOf(scenarioId) !== -1;
  }

  function isEdgeActive(edge, scenarioId) {
    return scenarioId === 'all' || edge.scenarios.indexOf(scenarioId) !== -1;
  }

  function getConnectedEdgeIds(nodeId) {
    return DATA.ARCH_EDGES
      .filter(function (e) { return e.from === nodeId || e.to === nodeId; })
      .map(function (e) { return e.id; });
  }

  function exportSvgSnapshot() {
    var effectiveNodes = getEffectiveNodes();
    var svg = renderInteractiveSvgDocument({
      layers: DATA.LAYER_BANDS,
      frameworks: DATA.FRAMEWORKS,
      nodes: effectiveNodes,
      edges: DATA.ARCH_EDGES,
      scenarios: DATA.SCENARIOS,
      activeScenario: state.scenarioId,
      selectedNodeId: state.selectedNodeId,
      nodeEdits: state.nodeEdits,
      computeEdgePathFn: computeEdgePath
    });
    var blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'iaudit-architecture-' + state.scenarioId + '.svg';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    state.notice = '已导出交互式架构图 SVG';
    render();
    setTimeout(function () {
      state.notice = null;
      render();
    }, 2400);
  }

  function renderBusinessContext() {
    return '<section id="business-context" aria-labelledby="business-context-heading" class="max-w-[1440px] mx-auto px-6 pt-7 pb-3">' +
      '<div class="bg-white border border-slate-200 rounded-xl overflow-hidden">' +
        '<div class="px-6 py-5 border-b border-slate-200">' +
          '<div class="max-w-4xl space-y-2">' +
            '<div class="text-xs font-semibold text-blue-700 tracking-wide">业务背景</div>' +
            '<h1 id="business-context-heading" class="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900 text-balance">iAudit 审计项目空间系统架构</h1>' +
            '<p class="text-sm text-slate-600 leading-relaxed">审计工作围绕独立项目开展，项目过程中需对公司发文等非结构化文档与业务数据库表等结构化数据进行综合分析。为兼顾数据安全与团队协同，不同审计项目之间的内容严格隔离，同一项目内部的数据、文件与会话记录充分共享。</p>' +
          '</div>' +
        '</div>' +
        '<div class="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200 bg-slate-50/45">' +
          '<div class="px-6 py-4 space-y-1.5">' +
            '<h2 class="text-xs font-bold text-slate-900">01. 项目隔离与内部共享</h2>' +
            '<p class="text-xs text-slate-600 leading-relaxed">审计以项目为单位独立开展，各项目之间内容完全隔离、互不越权；同一项目内的公司发文、业务数据表及分析会话内容支持实时共享与协同。</p>' +
          '</div>' +
          '<div class="px-6 py-4 space-y-1.5">' +
            '<h2 class="text-xs font-bold text-slate-900">02. 场景一 · 问数分析</h2>' +
            '<p class="text-xs text-slate-600 leading-relaxed">面向审计过程中的常见数据查询、指标核对与多表关联分析场景，辅助审计人员快速定位业务数据线索。</p>' +
          '</div>' +
          '<div class="px-6 py-4 space-y-1.5">' +
            '<h2 class="text-xs font-bold text-slate-900">03. 场景二 · 审计工具执行</h2>' +
            '<p class="text-xs text-slate-600 leading-relaxed">按需调用文件属性提取、文档篡改检测等各类现有专业 AI 审计工具，支撑复杂文档审查与专项核验任务。</p>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  function renderCanvas(nodes) {
    var connectedEdges = state.selectedNodeId ? new Set(getConnectedEdgeIds(state.selectedNodeId)) : null;
    var fwSummary = DATA.FRAMEWORKS.map(function (f) { return f.name; }).join(' · ');

    var layerRects = DATA.LAYER_BANDS.map(function (band) {
      return '<rect x="14" y="' + band.y + '" width="1172" height="' + band.h + '" rx="10" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1" />';
    }).join('');

    var isolationFrames =
      '<rect x="226" y="308" width="662" height="198" rx="10" fill="#ECFDF5" fill-opacity="0.5" stroke="#10B981" stroke-width="1.5" stroke-dasharray="6 4" />' +
      '<text x="242" y="328" font-size="11.5" font-weight="700" fill="#065F46">Project A 独立审计项目空间（支持 ' + esc(fwSummary) + '）</text>' +
      '<rect x="898" y="308" width="268" height="198" rx="10" fill="#F1F5F9" fill-opacity="0.75" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="6 4" />' +
      '<text x="912" y="328" font-size="11.5" font-weight="700" fill="#334155">Project B 强隔离边界（零共享）</text>';

    var edgesSvg = DATA.ARCH_EDGES.map(function (edge) {
      var fromNode = getNodeByIdFrom(nodes, edge.from);
      var toNode = getNodeByIdFrom(nodes, edge.to);
      if (!fromNode || !toNode) return '';
      var activeByScenario = isEdgeActive(edge, state.scenarioId);
      var highlightedBySelection = connectedEdges ? connectedEdges.has(edge.id) : activeByScenario;
      var isFocused = activeByScenario && highlightedBySelection;
      var geom = computeEdgePath(fromNode, toNode, edge.id);

      var stroke = '#CBD5E1';
      var marker = 'url(#arrow-muted)';
      if (isFocused) {
        if (edge.routeHint === 'mount') {
          stroke = '#059669';
          marker = 'url(#arrow-emerald)';
        } else if (edge.routeHint === 'async') {
          stroke = '#D97706';
          marker = 'url(#arrow-amber)';
        } else {
          stroke = '#2563EB';
          marker = 'url(#arrow-primary)';
        }
      }

      var showAnimatedFlow = isFocused && state.scenarioId !== 'all' && !edge.dashed;
      var labelWidth = Math.max(58, edge.label.length * 10 + 16);
      var labelMarkup = (isFocused && state.scenarioId !== 'all' && geom.showLabel)
        ? '<g><rect x="' + (geom.labelX - labelWidth / 2) + '" y="' + (geom.labelY - 9) + '" width="' + labelWidth + '" height="16" rx="4" fill="#FFFFFF" fill-opacity="0.96" stroke="#CBD5E1" stroke-width="0.75" />' +
          '<text x="' + geom.labelX + '" y="' + (geom.labelY + 2) + '" text-anchor="middle" font-size="9.5" font-weight="600" fill="#1E293B">' + esc(edge.label) + '</text></g>'
        : '';

      return '<g opacity="' + (isFocused ? '0.95' : '0.28') + '">' +
        '<path d="' + geom.path + '" fill="none" stroke="' + stroke + '" stroke-width="' + (isFocused ? '1.85' : '1.15') + '" ' +
        (edge.dashed ? 'stroke-dasharray="5 4"' : '') + ' marker-end="' + marker + '" ' +
        (showAnimatedFlow ? 'class="flow-dash-animated"' : '') + ' />' +
        labelMarkup + '</g>';
    }).join('');

    var layerLabelsHtml = DATA.LAYER_BANDS.map(function (band) {
      return '<div style="left:' + ((26 / 1200) * 100) + '%;top:' + (((band.y + 12) / 845) * 100) + '%;width:' + ((182 / 1200) * 100) + '%" class="absolute pointer-events-none space-y-1">' +
        '<div class="text-[12.5px] font-bold text-slate-900 leading-snug">' + esc(band.indexLabel + '. ' + band.title) + '</div>' +
        '<div class="text-[11px] leading-relaxed text-slate-500">' + esc(band.subtitle) + '</div>' +
        '</div>';
    }).join('');

    var nodesHtml = nodes.map(function (node) {
      var isSelected = state.selectedNodeId === node.id;
      var active = isNodeActive(node, state.scenarioId);
      var surface = NODE_SURFACE[node.accent];
      var isSandbox = node.id === 'sandbox_1' || node.id === 'sandbox_2';

      var leftPct = (node.rect.x / 1200) * 100;
      var topPct = (node.rect.y / 845) * 100;
      var widthPct = (node.rect.w / 1200) * 100;
      var heightPct = (node.rect.h / 845) * 100;

      var bottomHtml;
      if (isSandbox) {
        var sp = getSandboxPaths(node.id);
        bottomHtml = '<div class="space-y-1.5">' +
          '<div class="flex items-center gap-1.5 text-[10.5px] font-mono">' +
            DATA.FRAMEWORKS.map(function (fw) {
              return '<span class="px-1.5 py-0.5 rounded border bg-white text-emerald-900 border-emerald-300 font-medium">' + esc(fw.name) + '</span>';
            }).join('') +
          '</div>' +
          '<div class="pt-1 border-t border-emerald-200/70 flex items-center justify-between gap-1.5 text-[9.5px] tracking-tight font-mono text-emerald-900">' +
            '<span class="truncate">' + esc(sp.workDir) + '</span><span class="shrink-0 text-slate-500">' + esc(sp.mountLabel) + '</span>' +
          '</div>' +
        '</div>';
      } else {
        bottomHtml = '<div class="text-[10.5px] font-mono text-slate-500 truncate">' + esc(node.techStack.join(' · ')) + '</div>';
      }

      return '<button type="button" data-node-id="' + esc(node.id) + '" aria-label="' + esc(node.title + ' — ' + node.category) + '" aria-pressed="' + isSelected + '" ' +
        'style="left:' + leftPct + '%;top:' + topPct + '%;width:' + widthPct + '%;height:' + heightPct + '%" ' +
        'class="absolute text-left rounded-lg border px-3 py-2 transition-all duration-150 cursor-pointer flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ' +
        (isSelected ? surface.selected : surface.base) + ' ' + (active ? 'opacity-100' : 'opacity-40 hover:opacity-80') + '">' +
        '<div class="min-w-0">' +
          '<div class="text-[12.5px] font-bold leading-snug truncate text-slate-900"><span class="' + surface.title + '">' + esc(node.title) + '</span></div>' +
          '<p class="text-[11px] text-slate-600 leading-snug mt-0.5 line-clamp-2">' + esc(node.subtitle) + '</p>' +
        '</div>' +
        bottomHtml +
        '</button>';
    }).join('');

    return '<div data-testid="architecture-canvas" class="bg-white border border-slate-200 rounded-xl overflow-hidden">' +
      '<div class="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">' +
        '<div class="flex flex-wrap items-center gap-2 text-xs text-slate-600">' +
          '<span class="font-semibold text-slate-900 whitespace-nowrap shrink-0">系统分层拓扑</span>' +
          '<span aria-hidden="true">·</span>' +
          '<span>点击任意流程卡片可查看规约并自定义卡片内容</span>' +
          '<span class="sm:hidden text-blue-700 font-medium">（左右滑动查看全图）</span>' +
        '</div>' +
        '<div class="flex items-center gap-4 text-xs text-slate-600 shrink-0">' +
          '<span class="inline-flex items-center gap-1.5 whitespace-nowrap"><span class="w-4 h-0.5 bg-blue-600 inline-block" aria-hidden="true"></span><span>主数据/控制流</span></span>' +
          '<span class="inline-flex items-center gap-1.5 whitespace-nowrap"><span class="w-4 h-0 border-t border-dashed border-emerald-600 inline-block" aria-hidden="true"></span><span>S3 挂载与异步回调</span></span>' +
        '</div>' +
      '</div>' +
      '<div class="overflow-x-auto">' +
        '<div class="relative min-w-[1040px] w-full aspect-[1200/845] select-none">' +
          '<svg viewBox="0 0 1200 845" class="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">' +
            '<defs>' +
              '<marker id="arrow-primary" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#2563EB" /></marker>' +
              '<marker id="arrow-emerald" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#059669" /></marker>' +
              '<marker id="arrow-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#D97706" /></marker>' +
              '<marker id="arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#CBD5E1" /></marker>' +
            '</defs>' +
            layerRects + isolationFrames + edgesSvg +
          '</svg>' +
          layerLabelsHtml + nodesHtml +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderInspector(nodes, activeScenario, selectedNode) {
    if (!selectedNode) {
      var stepsHtml = activeScenario.steps.map(function (step) {
        var target = getNodeByIdFrom(nodes, step.nodeId);
        return '<button type="button" data-step-node-id="' + esc(step.nodeId) + '" class="w-full text-left p-3 rounded-lg border border-slate-200 hover:border-blue-400 hover:bg-slate-50/70 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">' +
          '<div class="flex items-center justify-between gap-2">' +
            '<span class="text-xs font-semibold text-slate-900 tabular-nums">0' + step.stepNumber + '. ' + esc(step.title) + '</span>' +
            '<span class="text-xs text-slate-400" aria-hidden="true">→</span>' +
          '</div>' +
          '<p class="text-xs text-slate-600 mt-1 leading-relaxed">' + esc(step.detail) + '</p>' +
          (target ? '<div class="text-[11px] font-mono text-blue-700 mt-1.5">关联组件：' + esc(target.title) + '</div>' : '') +
        '</button>';
      }).join('');

      var fwListHtml = DATA.FRAMEWORKS.map(function (fw) {
        return '<li class="leading-relaxed"><span class="font-mono font-semibold text-emerald-800">' + esc(fw.name) + '</span><span class="text-slate-400 mx-1.5">·</span><span>' + esc(fw.vendorOrStyle) + '</span></li>';
      }).join('');

      return '<aside aria-label="场景执行链路详情" data-testid="inspector-panel" class="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-5">' +
        '<div class="flex items-start justify-between gap-3 pb-4 border-b border-slate-200">' +
          '<div>' +
            '<div class="text-xs font-medium text-blue-700">当前场景链路</div>' +
            '<h2 class="text-base font-bold text-slate-900 mt-1">' + esc(activeScenario.label) + '</h2>' +
          '</div>' +
        '</div>' +
        '<p class="text-[13.5px] leading-relaxed text-slate-600">' + esc(activeScenario.description) + '</p>' +
        '<div class="space-y-3">' +
          '<div class="text-xs font-semibold text-slate-900">关键流转步骤（点击定位节点）</div>' +
          '<div class="space-y-2.5">' + stepsHtml + '</div>' +
        '</div>' +
        '<div class="pt-4 border-t border-slate-200 space-y-2.5">' +
          '<div class="text-xs font-semibold text-slate-900">沙箱支持 Agent 运行时框架</div>' +
          '<ul class="space-y-2 text-xs text-slate-600">' + fwListHtml + '</ul>' +
          '<p class="text-[11px] text-slate-500 pt-1">提示：点击架构图中的任意流程卡片，可直接修改卡片显示值并同步导出到 SVG。</p>' +
        '</div>' +
      '</aside>';
    }

    var currentEdit = state.nodeEdits[selectedNode.id];
    var hasOverride = Boolean(currentEdit && Object.keys(currentEdit).length > 0);
    var isSandbox = selectedNode.id === 'sandbox_1' || selectedNode.id === 'sandbox_2';
    var sp = isSandbox ? getSandboxPaths(selectedNode.id) : null;
    var techStackInputValue = currentEdit && currentEdit.techStackText !== undefined
      ? currentEdit.techStackText
      : selectedNode.techStack.join(' · ');

    var editorFieldsHtml = isSandbox && sp
      ? '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">' +
          '<div><label for="html-edit-workdir" class="block text-[11px] font-medium text-slate-600 mb-1">沙箱工作目录</label>' +
          '<input id="html-edit-workdir" type="text" data-edit-node="' + esc(selectedNode.id) + '" data-edit-field="workDir" value="' + esc(sp.workDir) + '" class="w-full px-2.5 py-1.5 text-xs font-mono text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600" /></div>' +
          '<div><label for="html-edit-mount" class="block text-[11px] font-medium text-slate-600 mb-1">项目空间挂载标识</label>' +
          '<input id="html-edit-mount" type="text" data-edit-node="' + esc(selectedNode.id) + '" data-edit-field="mountLabel" value="' + esc(sp.mountLabel) + '" class="w-full px-2.5 py-1.5 text-xs font-mono text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600" /></div>' +
        '</div>'
      : '<div><label for="html-edit-tech" class="block text-[11px] font-medium text-slate-600 mb-1">底部技术栈 / 能力标签（以 · 分隔）</label>' +
        '<input id="html-edit-tech" type="text" data-edit-node="' + esc(selectedNode.id) + '" data-edit-field="techStackText" value="' + esc(techStackInputValue) + '" class="w-full px-2.5 py-1.5 text-xs font-mono text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600" /></div>';

    var respHtml = selectedNode.responsibilities.map(function (r) {
      return '<li>· ' + esc(r) + '</li>';
    }).join('');

    return '<aside aria-label="组件架构详情与卡片编辑" data-testid="inspector-panel" class="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4">' +
      '<div class="flex items-start justify-between gap-3 pb-3.5 border-b border-slate-200">' +
        '<div>' +
          '<div class="text-xs text-slate-500">' + esc(selectedNode.category + ' · ' + selectedNode.isolationScope) + '</div>' +
          '<h2 data-inspector-node-title="1" class="text-base font-bold text-slate-900 mt-1">' + esc(selectedNode.title) + '</h2>' +
        '</div>' +
        '<button type="button" data-clear-node="1" aria-label="返回场景链路总览" class="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-md hover:bg-slate-50 transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">返回总览</button>' +
      '</div>' +
      '<div class="rounded-lg border border-slate-200 bg-slate-50/75 p-3.5 space-y-3">' +
        '<div class="flex items-center justify-between gap-2">' +
          '<h3 class="text-xs font-bold text-slate-900">自定义流程卡片值（同步画布与 SVG）</h3>' +
          (hasOverride ? '<button type="button" data-reset-node="' + esc(selectedNode.id) + '" class="text-[11px] font-medium text-blue-700 hover:text-blue-900 cursor-pointer">恢复默认</button>' : '') +
        '</div>' +
        '<div class="space-y-2.5">' +
          '<div><label for="html-edit-title" class="block text-[11px] font-medium text-slate-600 mb-1">卡片标题</label>' +
          '<input id="html-edit-title" type="text" data-edit-node="' + esc(selectedNode.id) + '" data-edit-field="title" value="' + esc(selectedNode.title) + '" class="w-full px-2.5 py-1.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600" /></div>' +
          '<div><label for="html-edit-subtitle" class="block text-[11px] font-medium text-slate-600 mb-1">流程副标题</label>' +
          '<input id="html-edit-subtitle" type="text" data-edit-node="' + esc(selectedNode.id) + '" data-edit-field="subtitle" value="' + esc(selectedNode.subtitle) + '" class="w-full px-2.5 py-1.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600" /></div>' +
          editorFieldsHtml +
        '</div>' +
      '</div>' +
      '<p class="text-[13.5px] leading-relaxed text-slate-700">' + esc(selectedNode.summary) + '</p>' +
      '<div class="space-y-2">' +
        '<h3 class="text-xs font-semibold text-slate-900">核心职责与能力</h3>' +
        '<ul class="space-y-1.5 text-xs text-slate-600 leading-relaxed">' + respHtml + '</ul>' +
      '</div>' +
      '<div class="pt-3 border-t border-slate-200 grid grid-cols-1 gap-3">' +
        '<div><h3 class="text-xs font-semibold text-slate-900 mb-1">输入 (Inputs)</h3><div class="text-xs text-slate-600 leading-relaxed">' + esc(selectedNode.ioContract.inputs.join(' / ')) + '</div></div>' +
        '<div><h3 class="text-xs font-semibold text-slate-900 mb-1">输出 (Outputs)</h3><div class="text-xs text-slate-600 leading-relaxed">' + esc(selectedNode.ioContract.outputs.join(' / ')) + '</div></div>' +
      '</div>' +
      '<div class="pt-3 border-t border-slate-200">' +
        '<h3 class="text-xs font-semibold text-slate-900 mb-1.5">技术栈与协议</h3>' +
        '<div class="text-xs font-mono text-slate-700 leading-relaxed">' + esc(selectedNode.techStack.join(' · ')) + '</div>' +
      '</div>' +
    '</aside>';
  }

  function renderMatrix() {
    var tableRows = ISOLATION_ROWS.map(function (row) {
      return '<tr class="hover:bg-slate-50/60 transition-colors">' +
        '<td class="py-3.5 px-6 font-semibold text-slate-900">' + esc(row.dimension) + '</td>' +
        '<td class="py-3.5 px-6 text-slate-700">' + esc(row.withinProject) + '</td>' +
        '<td class="py-3.5 px-6 text-slate-600">' + esc(row.acrossProjects) + '</td>' +
      '</tr>';
    }).join('');

    var fwRows = DATA.FRAMEWORKS.map(function (fw) {
      return '<div class="py-4 space-y-1">' +
        '<div class="flex items-center gap-2"><span class="text-sm font-bold text-slate-900">' + esc(fw.name) + '</span><span class="text-xs text-slate-500">· ' + esc(fw.runtimeMode) + '</span></div>' +
        '<p class="text-xs text-slate-600 leading-relaxed">' + esc(fw.strengths[0]) + '</p>' +
        '<div class="text-[11px] font-mono text-slate-500 pt-0.5">' + esc(fw.mcpBinding) + '</div>' +
      '</div>';
    }).join('');

    return '<section id="architecture-matrix" class="max-w-[1440px] mx-auto px-6 py-10 space-y-10">' +
      '<div class="bg-white border border-slate-200 rounded-xl overflow-hidden">' +
        '<div class="px-6 py-5 border-b border-slate-200">' +
          '<h2 class="text-lg font-bold text-slate-900">01. 审计项目空间隔离与内部共享规约</h2>' +
          '<p class="text-sm text-slate-600 mt-1">审计业务要求严格的“项目间物理/逻辑隔离”与“项目内全要素协同共享”并存。</p>' +
        '</div>' +
        '<div class="overflow-x-auto"><table class="w-full text-left border-collapse">' +
          '<thead><tr class="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-700">' +
            '<th class="py-3 px-6 w-[22%]">架构层级 / 资产维度</th>' +
            '<th class="py-3 px-6 w-[40%]">同一审计项目内部（共享协同）</th>' +
            '<th class="py-3 px-6 w-[38%]">不同审计项目之间（严格隔离）</th>' +
          '</tr></thead>' +
          '<tbody class="divide-y divide-slate-200 text-[13.5px]">' + tableRows + '</tbody>' +
        '</table></div>' +
      '</div>' +
      '<div class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">' +
        '<div class="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"><div>' +
          '<h2 class="text-lg font-bold text-slate-900">02. 多 Agent 框架运行时适配说明</h2>' +
          '<p class="text-sm text-slate-600 mt-1">中台通过统一 Runtime Adapter 抽象，支持按审计任务特性为每个会话动态拉起以下框架。</p>' +
          '<div class="mt-5 divide-y divide-slate-200 border-t border-b border-slate-200">' + fwRows + '</div>' +
        '</div></div>' +
        '<div class="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"><div>' +
          '<h2 class="text-lg font-bold text-slate-900">03. 核心场景架构设计要点</h2>' +
          '<p class="text-sm text-slate-600 mt-1">通过 MCP 服务统一挂载工具能力，分别应对高并发轻量问数与长耗时深度审计两类典型场景。</p>' +
          '<div class="mt-5 divide-y divide-slate-200 border-t border-b border-slate-200">' +
            '<div class="py-4 space-y-1.5">' +
              '<div class="flex items-center justify-between gap-2"><h3 class="text-sm font-bold text-blue-950">场景一：智能问数（Parquet + DuckDB）</h3><span class="text-xs font-mono text-blue-700">同步低延迟通道</span></div>' +
              '<p class="text-xs text-slate-600 leading-relaxed">沙箱内 Agent 通过 MCP 发起问数工具调用，由问数引擎调用 DuckDB 直接读取 S3 项目目录下存储的 Parquet 列式账表与业务数据库，避免将海量明细全部拉入沙箱内存。</p>' +
              '<div class="text-[11px] font-mono text-slate-500">Agent Sandbox → MCP Gateway → DuckDB (httpfs) → S3 Parquet / PG</div>' +
            '</div>' +
            '<div class="py-4 space-y-1.5">' +
              '<div class="flex items-center justify-between gap-2"><h3 class="text-sm font-bold text-amber-950">场景二：工具执行（长耗时异步 AI 任务）</h3><span class="text-xs font-mono text-amber-700">异步任务编排通道</span></div>' +
              '<p class="text-xs text-slate-600 leading-relaxed">针对大批量合同比对、多模态票据 OCR 核查等长耗时任务，MCP 网关即刻签发 Task ID 交由后台异步 Worker 池持续运行，产出的审计底稿写入项目 S3 共享目录并由中台回调通知。</p>' +
              '<div class="text-[11px] font-mono text-slate-500">MCP Call → Task ID → Async Worker → S3 落盘 → 中台异步中心推送回写</div>' +
            '</div>' +
          '</div>' +
        '</div></div>' +
      '</div>' +
    '</section>';
  }

  function render() {
    var root = document.getElementById('app');
    if (!root) return;
    var nodes = getEffectiveNodes();
    var activeScenario = getScenarioById(state.scenarioId);
    var selectedNode = state.selectedNodeId ? getNodeByIdFrom(nodes, state.selectedNodeId) : null;
    var fwSummary = DATA.FRAMEWORKS.map(function (f) { return f.name; }).join(' · ');

    var navItems = [
      { id: 'context', label: '业务背景' },
      { id: 'all', label: '全景架构' },
      { id: 'matrix', label: '隔离规约' }
    ].map(function (item) {
      var active = state.activeNav === item.id;
      return '<button type="button" ' + (active ? 'aria-current="page" ' : '') + 'data-nav-item="' + item.id + '" class="py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ' +
        (active ? 'border-blue-600 text-slate-900 font-semibold' : 'border-transparent hover:text-slate-900') + '">' + item.label + '</button>';
    }).join('');

    var scenarioTabs = DATA.SCENARIOS.map(function (s) {
      var isActive = s.id === state.scenarioId;
      return '<button type="button" role="tab" aria-selected="' + isActive + '" data-scenario-id="' + esc(s.id) + '" class="px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ' +
        (isActive ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900') + '">' + esc(s.shortLabel) + '</button>';
    }).join('');

    var noticeHtml = state.notice
      ? '<div role="status" class="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 shrink-0">' + esc(state.notice) + '</div>'
      : '';

    var blueprintHeading = DATA.mode === 'diagram_only'
      ? '<h1 class="text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900 text-balance">iAudit 审计项目空间系统架构图</h1>'
      : '<h2 class="text-lg font-bold text-slate-900">系统分层交互架构图</h2>';

    var blueprintSection =
      '<section id="architecture-blueprint" class="max-w-[1440px] mx-auto px-6 pt-5 pb-6 space-y-4">' +
        '<div class="flex flex-col gap-3">' +
          '<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">' +
            '<div>' +
              blueprintHeading +
              '<p class="text-xs text-slate-600 mt-0.5">切换不同审计场景高亮核心流转链路；点击任意流程卡片可直接在右侧修改卡片文本并同步导出 SVG。</p>' +
            '</div>' +
            noticeHtml +
          '</div>' +
          '<div class="flex flex-col xl:flex-row xl:items-center justify-between gap-3">' +
            '<div role="tablist" aria-label="核心架构场景过滤" class="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">' + scenarioTabs + '</div>' +
            '<div class="text-xs font-mono text-slate-600">沙箱支持框架：' + esc(fwSummary) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px] gap-5 items-start">' +
          '<div id="html-canvas-wrap">' + renderCanvas(nodes) + '</div>' +
          renderInspector(nodes, activeScenario, selectedNode) +
        '</div>' +
      '</section>';

    if (DATA.mode === 'diagram_only') {
      root.innerHTML =
        '<div class="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">' +
          '<main class="flex-1">' +
            blueprintSection +
          '</main>' +
        '</div>';
      return;
    }

    root.innerHTML =
      '<div class="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">' +
        '<header class="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">' +
          '<div class="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">' +
            '<a href="#business-context" data-nav-brand="1" class="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">iAudit 审计项目空间架构</a>' +
            '<nav aria-label="页面章节与架构视图导航" class="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">' +
              navItems +
            '</nav>' +
            '<div class="flex items-center shrink-0">' +
              '<button type="button" data-export-svg="1" class="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">导出交互式 SVG</button>' +
            '</div>' +
          '</div>' +
        '</header>' +
        '<main class="flex-1">' +
          renderBusinessContext() +
          blueprintSection +
          renderMatrix() +
        '</main>' +
        '<footer class="border-t border-slate-200 bg-white py-5">' +
          '<div class="max-w-[1440px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">' +
            '<span>iAudit 审计项目空间架构蓝图</span>' +
            '<span>项目级隔离 · 多框架沙箱 · S3 共享挂载 · MCP 问数与异步执行</span>' +
          '</div>' +
        '</footer>' +
      '</div>';
  }

  document.addEventListener('input', function (event) {
    var input = event.target;
    if (!input || !input.dataset || !input.dataset.editNode || !input.dataset.editField) return;
    var nid = input.dataset.editNode;
    var field = input.dataset.editField;
    state.nodeEdits[nid] = Object.assign({}, state.nodeEdits[nid] || {});
    state.nodeEdits[nid][field] = input.value;

    var nodes = getEffectiveNodes();
    var canvasWrap = document.getElementById('html-canvas-wrap');
    if (canvasWrap) {
      canvasWrap.innerHTML = renderCanvas(nodes);
    }
    if (field === 'title') {
      var titleHeading = document.querySelector('[data-inspector-node-title]');
      if (titleHeading) titleHeading.textContent = input.value;
    }
  });

  document.addEventListener('click', function (event) {
    var brandLink = event.target.closest('a[data-nav-brand]');
    if (brandLink) {
      event.preventDefault();
      state.activeNav = 'context';
      render();
      var ctxEl = document.getElementById('business-context');
      if (ctxEl) ctxEl.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    var target = event.target.closest('button');
    if (!target) return;

    if (target.dataset.scenarioId) {
      var sid = target.dataset.scenarioId;
      state.scenarioId = sid;
      state.selectedNodeId = null;
      state.activeNav = 'all';
      render();
      return;
    }
    if (target.dataset.navItem) {
      var navId = target.dataset.navItem;
      state.activeNav = navId;
      if (navId === 'context') {
        render();
        var ctx = document.getElementById('business-context');
        if (ctx) ctx.scrollIntoView({ behavior: 'smooth' });
        return;
      }
      if (navId === 'matrix') {
        render();
        var mx = document.getElementById('architecture-matrix');
        if (mx) mx.scrollIntoView({ behavior: 'smooth' });
        return;
      }
      state.scenarioId = 'all';
      state.selectedNodeId = null;
      render();
      var bp = document.getElementById('architecture-blueprint');
      if (bp) bp.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (target.dataset.nodeId) {
      var nid = target.dataset.nodeId;
      state.selectedNodeId = state.selectedNodeId === nid ? null : nid;
      render();
      return;
    }
    if (target.dataset.stepNodeId) {
      state.selectedNodeId = target.dataset.stepNodeId;
      render();
      return;
    }
    if (target.dataset.clearNode) {
      state.selectedNodeId = null;
      render();
      return;
    }
    if (target.dataset.resetNode) {
      delete state.nodeEdits[target.dataset.resetNode];
      render();
      return;
    }
    if (target.dataset.exportSvg) {
      exportSvgSnapshot();
    }
  });

  render();
})();
`;

  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>iAudit 审计项目空间架构图</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Noto+Sans+SC:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap"
      rel="stylesheet"
    />
    <style>
${cssContent}
    </style>
  </head>
  <body class="bg-[#F8FAFC] text-[#0F172A] antialiased">
    <div id="app"></div>
    <script>
${clientRuntimeScript}
    </script>
  </body>
</html>`;
}
