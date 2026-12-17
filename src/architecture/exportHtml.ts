import {
  ARCH_EDGES,
  ARCH_NODES,
  FRAMEWORKS,
  LAYER_BANDS,
  SCENARIOS,
  buildExportableSvg,
  computeEdgePath,
  type FrameworkId,
  type ScenarioId,
} from './model';

export type ExportHtmlMode = 'full' | 'diagram_only';

export interface ExportHtmlOptions {
  initialScenario: ScenarioId;
  initialFramework: FrameworkId;
  initialSelectedNodeId: string | null;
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
  const initialNav =
    options.initialScenario === 'ask_data' || options.initialScenario === 'async_tool'
      ? options.initialScenario
      : 'all';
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
      frameworkId: options.initialFramework,
      selectedNodeId: options.initialSelectedNodeId,
    },
  };

  // Reuse pure computeEdgePath and buildExportableSvg logic inside the standalone HTML
  const clientRuntimeScript = `
(function () {
  var DATA = ${escapeJsonForHtml(payload)};
  var state = {
    activeNav: DATA.initialState.activeNav || 'all',
    scenarioId: DATA.initialState.scenarioId || 'all',
    frameworkId: DATA.initialState.frameworkId || 'opencode',
    selectedNodeId: DATA.initialState.selectedNodeId || null,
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
      withinProject: '1 会话 = 1 独立沙箱容器（进程、内存、临时计算互不干扰）',
      acrossProjects: '按项目独立命名空间与网络策略，严禁跨项目通信'
    },
    {
      dimension: 'S3 云文件系统挂载',
      withinProject: '同项目沙箱同步挂载同一 S3 前缀，文件与底稿实时共享',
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

  function getNodeById(id) {
    return DATA.ARCH_NODES.find(function (n) { return n.id === id; });
  }

  function getScenarioById(id) {
    return DATA.SCENARIOS.find(function (s) { return s.id === id; }) || DATA.SCENARIOS[0];
  }

  function getFrameworkById(id) {
    return DATA.FRAMEWORKS.find(function (f) { return f.id === id; }) || DATA.FRAMEWORKS[0];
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

  var computeEdgePath = ${computeEdgePath.toString()};

  function exportSvgSnapshot() {
    var fw = getFrameworkById(state.frameworkId);
    var width = 1200;
    var height = 845;
    var palette = {
      slate: { fill: '#FFFFFF', stroke: '#CBD5E1', text: '#0F172A' },
      blue: { fill: '#F8FAFF', stroke: '#93C5FD', text: '#1E3A8A' },
      emerald: { fill: '#F4FBF7', stroke: '#6EE7B7', text: '#065F46' },
      amber: { fill: '#FFFBEB', stroke: '#FCD34D', text: '#92400E' },
      indigo: { fill: '#F5F7FF', stroke: '#A5B4FC', text: '#312E81' }
    };
    var layerSvg = DATA.LAYER_BANDS.map(function (band) {
      return '<g><rect x="14" y="' + band.y + '" width="1172" height="' + band.h + '" rx="10" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1" />' +
        '<text x="28" y="' + (band.y + 28) + '" font-size="13" font-weight="700" fill="#0F172A">' + esc(band.indexLabel + '. ' + band.title) + '</text>' +
        '<text x="28" y="' + (band.y + 49) + '" font-size="11" fill="#64748B">' + esc(band.subtitle.slice(0, 26)) + '</text></g>';
    }).join('\\n');
    var projectContainerSvg =
      '<rect x="226" y="308" width="662" height="198" rx="10" fill="#ECFDF5" fill-opacity="0.45" stroke="#10B981" stroke-width="1.5" stroke-dasharray="6 4" />' +
      '<text x="242" y="328" font-size="11" font-weight="700" fill="#065F46">Project A 独立审计项目空间（当前框架: ' + esc(fw.name) + '）</text>' +
      '<rect x="896" y="308" width="270" height="198" rx="10" fill="#F1F5F9" fill-opacity="0.65" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="6 4" />' +
      '<text x="910" y="328" font-size="11" font-weight="700" fill="#334155">Project B 隔离边界</text>';
    var edgesSvg = DATA.ARCH_EDGES.map(function (edge) {
      var fromNode = getNodeById(edge.from);
      var toNode = getNodeById(edge.to);
      if (!fromNode || !toNode) return '';
      var active = isEdgeActive(edge, state.scenarioId);
      var geom = computeEdgePath(fromNode, toNode, edge.id);
      return '<path d="' + geom.path + '" fill="none" stroke="' + (active ? '#2563EB' : '#CBD5E1') + '" stroke-width="' + (active ? 1.8 : 1.1) + '" stroke-opacity="' + (active ? '0.9' : '0.35') + '" ' + (edge.dashed ? 'stroke-dasharray="5 4"' : '') + ' marker-end="url(#arrow-' + (active ? 'active' : 'muted') + ')" />';
    }).join('\\n');
    var nodesSvg = DATA.ARCH_NODES.map(function (node) {
      var p = palette[node.accent];
      var active = isNodeActive(node, state.scenarioId);
      return '<g opacity="' + (active ? '1' : '0.38') + '">' +
        '<rect x="' + node.rect.x + '" y="' + node.rect.y + '" width="' + node.rect.w + '" height="' + node.rect.h + '" rx="8" fill="' + p.fill + '" stroke="' + p.stroke + '" stroke-width="1.5" />' +
        '<text x="' + (node.rect.x + 14) + '" y="' + (node.rect.y + 26) + '" font-size="13" font-weight="700" fill="' + p.text + '">' + esc(node.title) + '</text>' +
        '<text x="' + (node.rect.x + 14) + '" y="' + (node.rect.y + 47) + '" font-size="11" fill="#475569">' + esc(node.subtitle.slice(0, 44)) + '</text>' +
        '<text x="' + (node.rect.x + 14) + '" y="' + (node.rect.y + 68) + '" font-size="10" fill="#64748B">' + esc(node.techStack.slice(0, 3).join(' · ')) + '</text>' +
        '</g>';
    }).join('\\n');
    var svg = '<?xml version="1.0" encoding="UTF-8"?>\\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + ' ' + height + '" width="' + width + '" height="' + height + '" style="font-family: \\'Plus Jakarta Sans\\', \\'Noto Sans SC\\', sans-serif; background: #FFFFFF;">' +
      '<defs><marker id="arrow-active" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#2563EB" /></marker>' +
      '<marker id="arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#CBD5E1" /></marker></defs>' +
      '<rect width="' + width + '" height="' + height + '" fill="#FFFFFF" />' +
      layerSvg + projectContainerSvg + edgesSvg + nodesSvg + '</svg>';
    var blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'iaudit-architecture-' + state.scenarioId + '-' + state.frameworkId + '.svg';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    state.notice = '已导出当前视图矢量图 SVG';
    render();
    setTimeout(function () {
      state.notice = null;
      render();
    }, 2400);
  }

  function renderCanvas(activeScenario, activeFramework) {
    var connectedEdges = state.selectedNodeId ? new Set(getConnectedEdgeIds(state.selectedNodeId)) : null;

    var layerRects = DATA.LAYER_BANDS.map(function (band) {
      return '<rect x="14" y="' + band.y + '" width="1172" height="' + band.h + '" rx="10" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1" />';
    }).join('');

    var isolationFrames =
      '<rect x="226" y="308" width="662" height="198" rx="10" fill="#ECFDF5" fill-opacity="0.5" stroke="#10B981" stroke-width="1.5" stroke-dasharray="6 4" />' +
      '<text x="242" y="328" font-size="11.5" font-weight="700" fill="#065F46">Project A 独立项目空间（框架：' + esc(activeFramework.name) + '）</text>' +
      '<rect x="898" y="308" width="268" height="198" rx="10" fill="#F1F5F9" fill-opacity="0.75" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="6 4" />' +
      '<text x="912" y="328" font-size="11.5" font-weight="700" fill="#334155">Project B 强隔离边界（零共享）</text>';

    var edgesSvg = DATA.ARCH_EDGES.map(function (edge) {
      var fromNode = getNodeById(edge.from);
      var toNode = getNodeById(edge.to);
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

    var nodesHtml = DATA.ARCH_NODES.map(function (node) {
      var isSelected = state.selectedNodeId === node.id;
      var active = isNodeActive(node, state.scenarioId);
      var surface = NODE_SURFACE[node.accent];
      var isSandbox = node.id === 'sandbox_1' || node.id === 'sandbox_2';

      var leftPct = (node.rect.x / 1200) * 100;
      var topPct = (node.rect.y / 845) * 100;
      var widthPct = (node.rect.w / 1200) * 100;
      var heightPct = (node.rect.h / 845) * 100;

      var subtitleText = (isSandbox && node.id === 'sandbox_1')
        ? '1 会话 = 1 Agent 运行时 · 独立容器隔离'
        : node.subtitle;

      var bottomHtml = isSandbox
        ? '<div class="space-y-1.5">' +
            '<div class="flex items-center gap-1.5 text-[10.5px] font-mono">' +
              DATA.FRAMEWORKS.map(function (fw) {
                var highlighted = node.id === 'sandbox_1' ? fw.id === activeFramework.id : fw.id === 'pi';
                return '<span class="px-1.5 py-0.5 rounded border ' +
                  (highlighted ? 'bg-emerald-900 text-white border-emerald-900 font-semibold' : 'bg-white text-slate-600 border-emerald-200') +
                  '">' + esc(fw.name) + '</span>';
              }).join('') +
            '</div>' +
            '<div class="pt-1 border-t border-emerald-200/70 flex items-center justify-between gap-2 text-[10.5px] font-mono text-emerald-900">' +
              '<span class="truncate">/workspace/project</span><span class="shrink-0 text-slate-500">S3 同步挂载</span>' +
            '</div>' +
          '</div>'
        : '<div class="text-[10.5px] font-mono text-slate-500 truncate">' + esc(node.techStack.slice(0, 3).join(' · ')) + '</div>';

      return '<button type="button" data-node-id="' + esc(node.id) + '" aria-label="' + esc(node.title + ' — ' + node.category) + '" aria-pressed="' + isSelected + '" ' +
        'style="left:' + leftPct + '%;top:' + topPct + '%;width:' + widthPct + '%;height:' + heightPct + '%" ' +
        'class="absolute text-left rounded-lg border px-3 py-2 transition-all duration-150 cursor-pointer flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ' +
        (isSelected ? surface.selected : surface.base) + ' ' + (active ? 'opacity-100' : 'opacity-40 hover:opacity-80') + '">' +
        '<div class="min-w-0">' +
          '<div class="text-[12.5px] font-bold leading-snug truncate text-slate-900"><span class="' + surface.title + '">' + esc(node.title) + '</span></div>' +
          '<p class="text-[11px] text-slate-600 leading-snug mt-0.5 line-clamp-2">' + esc(subtitleText) + '</p>' +
        '</div>' +
        bottomHtml +
        '</button>';
    }).join('');

    return '<div data-testid="architecture-canvas" class="bg-white border border-slate-200 rounded-xl overflow-hidden">' +
      '<div class="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">' +
        '<div class="flex flex-wrap items-center gap-2 text-xs text-slate-600">' +
          '<span class="font-semibold text-slate-900 whitespace-nowrap shrink-0">系统分层拓扑</span>' +
          '<span aria-hidden="true">·</span>' +
          '<span>点击任意架构组件查看职责边界与输入输出规约</span>' +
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

  function renderInspector(activeScenario, activeFramework, selectedNode) {
    if (!selectedNode) {
      var stepsHtml = activeScenario.steps.map(function (step) {
        var target = getNodeById(step.nodeId);
        return '<button type="button" data-step-node-id="' + esc(step.nodeId) + '" class="w-full text-left p-3 rounded-lg border border-slate-200 hover:border-blue-400 hover:bg-slate-50/70 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">' +
          '<div class="flex items-center justify-between gap-2">' +
            '<span class="text-xs font-semibold text-slate-900 tabular-nums">0' + step.stepNumber + '. ' + esc(step.title) + '</span>' +
            '<span class="text-xs text-slate-400" aria-hidden="true">→</span>' +
          '</div>' +
          '<p class="text-xs text-slate-600 mt-1 leading-relaxed">' + esc(step.detail) + '</p>' +
          (target ? '<div class="text-[11px] font-mono text-blue-700 mt-1.5">关联组件：' + esc(target.title) + '</div>' : '') +
        '</button>';
      }).join('');

      var strengthsHtml = activeFramework.strengths.map(function (item) {
        return '<li class="leading-relaxed">· ' + esc(item) + '</li>';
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
          '<div class="flex items-center justify-between">' +
            '<span class="text-xs font-semibold text-slate-900">当前沙箱运行时框架</span>' +
            '<span class="text-xs font-mono font-semibold text-emerald-700">' + esc(activeFramework.name) + '</span>' +
          '</div>' +
          '<p class="text-xs text-slate-600">' + esc(activeFramework.vendorOrStyle) + '</p>' +
          '<div class="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-mono text-slate-700 break-all">' + esc(activeFramework.sandboxEntry) + '</div>' +
          '<ul class="space-y-1.5 text-xs text-slate-600 pt-1">' + strengthsHtml + '</ul>' +
        '</div>' +
      '</aside>';
    }

    var respHtml = selectedNode.responsibilities.map(function (r) {
      return '<li>· ' + esc(r) + '</li>';
    }).join('');

    return '<aside aria-label="组件架构详情" data-testid="inspector-panel" class="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4">' +
      '<div class="flex items-start justify-between gap-3 pb-3.5 border-b border-slate-200">' +
        '<div>' +
          '<div class="text-xs text-slate-500">' + esc(selectedNode.category + ' · ' + selectedNode.isolationScope) + '</div>' +
          '<h2 class="text-base font-bold text-slate-900 mt-1">' + esc(selectedNode.title) + '</h2>' +
        '</div>' +
        '<button type="button" data-clear-node="1" aria-label="返回场景链路总览" class="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-md hover:bg-slate-50 transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">返回总览</button>' +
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

  function renderMatrix(activeFramework) {
    var tableRows = ISOLATION_ROWS.map(function (row) {
      return '<tr class="hover:bg-slate-50/60 transition-colors">' +
        '<td class="py-3.5 px-6 font-semibold text-slate-900">' + esc(row.dimension) + '</td>' +
        '<td class="py-3.5 px-6 text-slate-700">' + esc(row.withinProject) + '</td>' +
        '<td class="py-3.5 px-6 text-slate-600">' + esc(row.acrossProjects) + '</td>' +
      '</tr>';
    }).join('');

    var fwRows = DATA.FRAMEWORKS.map(function (fw) {
      var isActive = fw.id === activeFramework.id;
      return '<div class="py-4 flex items-start justify-between gap-4">' +
        '<div class="space-y-1">' +
          '<div class="flex items-center gap-2"><span class="text-sm font-bold text-slate-900">' + esc(fw.name) + '</span><span class="text-xs text-slate-500">· ' + esc(fw.runtimeMode) + '</span></div>' +
          '<p class="text-xs text-slate-600 leading-relaxed">' + esc(fw.strengths[0]) + '</p>' +
          '<div class="text-[11px] font-mono text-slate-500 pt-0.5">' + esc(fw.mcpBinding) + '</div>' +
        '</div>' +
        '<button type="button" data-framework-id="' + esc(fw.id) + '" class="px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ' +
          (isActive ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400') +
        '">' + (isActive ? '当前预览' : '切换预览') + '</button>' +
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
          '<h2 class="text-lg font-bold text-slate-900">02. 多 Agent 框架运行时适配对比</h2>' +
          '<p class="text-sm text-slate-600 mt-1">中台通过统一 Runtime Adapter 抽象，支持按审计任务特性为每个会话动态拉起不同框架。</p>' +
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
    var activeScenario = getScenarioById(state.scenarioId);
    var activeFramework = getFrameworkById(state.frameworkId);
    var selectedNode = state.selectedNodeId ? getNodeById(state.selectedNodeId) : null;

    var navLinks = [
      { id: 'all', label: '全景架构' },
      { id: 'ask_data', label: '智能问数' },
      { id: 'async_tool', label: '异步执行' }
    ].map(function (item) {
      var active = state.activeNav === item.id;
      return '<button type="button" ' + (active ? 'aria-current="page" ' : '') + 'data-nav-scenario="' + item.id + '" class="py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ' +
        (active ? 'border-blue-600 text-slate-900 font-semibold' : 'border-transparent hover:text-slate-900') + '">' + item.label + '</button>';
    }).join('');

    var matrixNavActive = state.activeNav === 'matrix';
    var matrixNavBtn = '<button type="button" ' + (matrixNavActive ? 'aria-current="page" ' : '') + 'data-scroll-matrix="1" class="py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ' +
      (matrixNavActive ? 'border-blue-600 text-slate-900 font-semibold' : 'border-transparent hover:text-slate-900') + '">隔离规约</button>';

    var scenarioTabs = DATA.SCENARIOS.map(function (s) {
      var isActive = s.id === state.scenarioId;
      return '<button type="button" role="tab" aria-selected="' + isActive + '" data-scenario-id="' + esc(s.id) + '" class="px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ' +
        (isActive ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900') + '">' + esc(s.shortLabel) + '</button>';
    }).join('');

    var frameworkButtons = DATA.FRAMEWORKS.map(function (fw) {
      var isActive = fw.id === state.frameworkId;
      return '<button type="button" aria-pressed="' + isActive + '" data-framework-id="' + esc(fw.id) + '" class="px-3 py-1.5 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ' +
        (isActive ? 'bg-slate-900 text-white font-semibold' : 'text-slate-700 hover:text-slate-900') + '">' + esc(fw.name) + '</button>';
    }).join('');

    var noticeHtml = state.notice
      ? '<div role="status" class="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 shrink-0">' + esc(state.notice) + '</div>'
      : '';

    var blueprintSection =
      '<section id="architecture-blueprint" class="max-w-[1440px] mx-auto px-6 pt-7 pb-6 space-y-5">' +
        '<div class="flex flex-col gap-4">' +
          '<div class="flex flex-col lg:flex-row lg:items-end justify-between gap-4">' +
            '<div class="max-w-3xl space-y-1.5">' +
              '<h1 class="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900 text-balance">iAudit 审计项目空间系统架构图</h1>' +
              '<p class="text-sm text-slate-600 leading-relaxed">中台管理面按“1 会话 = 1 Agent 运行时”动态调度多框架独立沙箱，同步挂载 S3 云文件系统实现项目内文件、结构化/非结构化数据与会话共享，并通过 MCP 驱动 DuckDB 问数与异步长耗时工具执行。</p>' +
            '</div>' +
            noticeHtml +
          '</div>' +
          '<div class="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-1">' +
            '<div role="tablist" aria-label="核心架构场景过滤" class="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">' + scenarioTabs + '</div>' +
            '<div class="flex flex-wrap items-center gap-2">' +
              '<span class="text-xs font-medium text-slate-500 whitespace-nowrap">沙箱运行时框架：</span>' +
              '<div role="group" aria-label="切换沙箱 Agent 框架" class="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">' + frameworkButtons + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_348px] gap-5 items-start">' +
          renderCanvas(activeScenario, activeFramework) +
          renderInspector(activeScenario, activeFramework, selectedNode) +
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
            '<a href="#architecture-blueprint" data-nav-brand="1" class="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">iAudit 审计项目空间架构</a>' +
            '<nav aria-label="架构视图导航" class="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">' +
              navLinks +
              matrixNavBtn +
            '</nav>' +
            '<div class="flex items-center shrink-0">' +
              '<button type="button" data-export-svg="1" class="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">导出架构图 SVG</button>' +
            '</div>' +
          '</div>' +
        '</header>' +
        '<main class="flex-1">' +
          blueprintSection +
          renderMatrix(activeFramework) +
        '</main>' +
        '<footer class="border-t border-slate-200 bg-white py-5">' +
          '<div class="max-w-[1440px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">' +
            '<span>iAudit 审计项目空间架构蓝图</span>' +
            '<span>项目级隔离 · 多框架沙箱 · S3 共享挂载 · MCP 问数与异步执行</span>' +
          '</div>' +
        '</footer>' +
      '</div>';
  }

  document.addEventListener('click', function (event) {
    var brandLink = event.target.closest('a[data-nav-brand]');
    if (brandLink) {
      state.activeNav = 'all';
      state.scenarioId = 'all';
      state.selectedNodeId = null;
      render();
      return;
    }

    var target = event.target.closest('button');
    if (!target) return;

    if (target.dataset.scenarioId) {
      var sid = target.dataset.scenarioId;
      state.scenarioId = sid;
      state.selectedNodeId = null;
      state.activeNav = (sid === 'ask_data' || sid === 'async_tool') ? sid : 'all';
      render();
      return;
    }
    if (target.dataset.navScenario) {
      var navId = target.dataset.navScenario;
      state.activeNav = navId;
      state.scenarioId = navId;
      state.selectedNodeId = null;
      render();
      var bp = document.getElementById('architecture-blueprint');
      if (bp) bp.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (target.dataset.frameworkId) {
      state.frameworkId = target.dataset.frameworkId;
      render();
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
    if (target.dataset.scrollMatrix) {
      state.activeNav = 'matrix';
      render();
      var mx = document.getElementById('architecture-matrix');
      if (mx) mx.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (target.dataset.exportSvg) {
      exportSvgSnapshot();
    }
  });

  render();
})();
`;

  // Ensure buildExportableSvg reference is preserved for tree-shaking clarity if needed
  void buildExportableSvg;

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
