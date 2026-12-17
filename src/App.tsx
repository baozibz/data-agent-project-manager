import { useEffect, useMemo, useState } from 'react';
import {
  buildInteractiveHtml,
  collectDocumentCss,
  type ExportHtmlMode,
} from './architecture/exportHtml';
import {
  ARCH_NODES,
  FRAMEWORKS,
  SCENARIOS,
  applyNodeEdits,
  buildExportableSvg,
  getScenarioById,
  type NodeCardEdit,
  type NodeEditsMap,
  type ScenarioId,
} from './architecture/model';
import { ArchitectureCanvas } from './components/ArchitectureCanvas';
import { ArchitectureMatrix } from './components/ArchitectureMatrix';
import { BusinessContext } from './components/BusinessContext';
import { InspectorPanel } from './components/InspectorPanel';
import { TopBar, type TopNavSection } from './components/TopBar';

const NODE_EDITS_STORAGE_KEY = 'iaudit_arch_node_edits_v1';

function loadSavedNodeEdits(): NodeEditsMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(NODE_EDITS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as NodeEditsMap)
      : {};
  } catch {
    return {};
  }
}

export default function App() {
  const [activeNav, setActiveNav] = useState<TopNavSection>('context');
  const [activeScenarioId, setActiveScenarioId] = useState<ScenarioId>('all');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [nodeEdits, setNodeEdits] = useState<NodeEditsMap>(loadSavedNodeEdits);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      if (Object.keys(nodeEdits).length === 0) {
        window.localStorage.removeItem(NODE_EDITS_STORAGE_KEY);
      } else {
        window.localStorage.setItem(NODE_EDITS_STORAGE_KEY, JSON.stringify(nodeEdits));
      }
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }, [nodeEdits]);

  const effectiveNodes = useMemo(
    () => applyNodeEdits(ARCH_NODES, nodeEdits),
    [nodeEdits]
  );

  const activeScenario = getScenarioById(activeScenarioId);
  const selectedNode = useMemo(
    () =>
      selectedNodeId
        ? effectiveNodes.find((node) => node.id === selectedNodeId) ?? null
        : null,
    [effectiveNodes, selectedNodeId]
  );

  const hasCustomEdits = Object.keys(nodeEdits).length > 0;

  const handleUpdateNodeEdit = (nodeId: string, patch: NodeCardEdit) => {
    setNodeEdits((prev) => ({
      ...prev,
      [nodeId]: {
        ...(prev[nodeId] ?? {}),
        ...patch,
      },
    }));
  };

  const handleResetNodeEdit = (nodeId: string) => {
    setNodeEdits((prev) => {
      const next = { ...prev };
      delete next[nodeId];
      return next;
    });
  };

  const handleResetAllEdits = () => {
    setNodeEdits({});
    setExportNotice('已恢复所有流程卡片默认内容');
    window.setTimeout(() => setExportNotice(null), 2400);
  };

  const handleSelectScenario = (scenarioId: ScenarioId) => {
    setActiveScenarioId(scenarioId);
    setSelectedNodeId(null);
    setActiveNav('all');
  };

  const handleSelectNav = (nav: TopNavSection) => {
    setActiveNav(nav);
    if (nav === 'context') {
      document.getElementById('business-context')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (nav === 'matrix') {
      document.getElementById('architecture-matrix')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    setActiveScenarioId('all');
    setSelectedNodeId(null);
    document.getElementById('architecture-blueprint')?.scrollIntoView({ behavior: 'smooth' });
  };

  const exportHtml = (mode: ExportHtmlMode) => {
    const compiledCss = collectDocumentCss();
    const htmlContent = buildInteractiveHtml({
      initialScenario: activeScenarioId,
      initialSelectedNodeId: selectedNodeId,
      initialNodeEdits: nodeEdits,
      compiledCss,
      mode,
    });
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download =
      mode === 'diagram_only'
        ? `iaudit-diagram-${activeScenarioId}.html`
        : `iaudit-architecture-${activeScenarioId}.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setExportNotice(
      mode === 'diagram_only'
        ? '已导出纯架构图交互式 HTML'
        : '已导出完整交互式 HTML'
    );
    window.setTimeout(() => setExportNotice(null), 2800);
  };

  const handleExportSvg = () => {
    const svgContent = buildExportableSvg(activeScenarioId, {
      selectedNodeId,
      nodeEdits,
    });
    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `iaudit-architecture-${activeScenarioId}.svg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setExportNotice('已导出交互式架构图 SVG');
    window.setTimeout(() => setExportNotice(null), 2800);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <TopBar
        activeNav={activeNav}
        onSelectNav={handleSelectNav}
        onExportHtml={() => exportHtml('full')}
      />

      <main className="flex-1">
        <BusinessContext />

        <section
          id="architecture-blueprint"
          className="max-w-[1440px] mx-auto px-6 pt-5 pb-4 space-y-4"
        >
          {/* Section Title & Scenario Filter Controls */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  系统分层交互架构图
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  切换不同审计场景高亮核心流转链路；点击任意流程卡片可直接在右侧修改卡片文本并同步导出 SVG。
                </p>
              </div>

              {exportNotice && (
                <div
                  role="status"
                  className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 shrink-0"
                >
                  {exportNotice}
                </div>
              )}
            </div>

            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label="核心架构场景过滤"
                className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit"
              >
                {SCENARIOS.map((scenario) => {
                  const isActive = scenario.id === activeScenarioId;
                  return (
                    <button
                      key={scenario.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleSelectScenario(scenario.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                        isActive
                          ? 'bg-white text-slate-900 shadow-xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {scenario.shortLabel}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                <span className="font-mono">
                  沙箱支持框架：{FRAMEWORKS.map((fw) => fw.name).join(' · ')}
                </span>
                {hasCustomEdits && (
                  <button
                    type="button"
                    onClick={handleResetAllEdits}
                    className="px-2.5 py-1 text-xs font-medium text-blue-700 bg-white border border-slate-300 rounded-md hover:border-blue-500 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    重置全部自定义卡片
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Primary Blueprint + Contextual Inspector Grid */}
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px] gap-5 items-start">
            <ArchitectureCanvas
              nodes={effectiveNodes}
              nodeEdits={nodeEdits}
              activeScenario={activeScenarioId}
              selectedNodeId={selectedNodeId}
              onSelectNode={(id) =>
                setSelectedNodeId((prev) => (prev === id ? null : id))
              }
              onExportDiagramHtml={() => exportHtml('diagram_only')}
              onExportSvg={handleExportSvg}
            />

            <InspectorPanel
              nodes={effectiveNodes}
              selectedNode={selectedNode}
              nodeEdits={nodeEdits}
              activeScenario={activeScenario}
              onSelectNode={setSelectedNodeId}
              onUpdateNodeEdit={handleUpdateNodeEdit}
              onResetNodeEdit={handleResetNodeEdit}
            />
          </div>
        </section>

        <ArchitectureMatrix />
      </main>

      <footer className="border-t border-slate-200 bg-white py-5">
        <div className="max-w-[1440px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>iAudit 审计项目空间架构蓝图</span>
          <span>项目级隔离 · 多框架沙箱 · S3 共享挂载 · MCP 问数与异步执行</span>
        </div>
      </footer>
    </div>
  );
}
