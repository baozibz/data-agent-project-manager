import { useState } from 'react';
import {
  buildInteractiveHtml,
  collectDocumentCss,
  type ExportHtmlMode,
} from './architecture/exportHtml';
import {
  FRAMEWORKS,
  SCENARIOS,
  buildExportableSvg,
  getFrameworkById,
  getNodeById,
  getScenarioById,
  type FrameworkId,
  type ScenarioId,
} from './architecture/model';
import { ArchitectureCanvas } from './components/ArchitectureCanvas';
import { ArchitectureMatrix } from './components/ArchitectureMatrix';
import { InspectorPanel } from './components/InspectorPanel';
import { TopBar, type TopNavSection } from './components/TopBar';

export default function App() {
  const [activeNav, setActiveNav] = useState<TopNavSection>('all');
  const [activeScenarioId, setActiveScenarioId] = useState<ScenarioId>('all');
  const [activeFrameworkId, setActiveFrameworkId] = useState<FrameworkId>('opencode');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const activeScenario = getScenarioById(activeScenarioId);
  const activeFramework = getFrameworkById(activeFrameworkId);
  const selectedNode = selectedNodeId ? (getNodeById(selectedNodeId) ?? null) : null;

  const handleSelectScenario = (scenarioId: ScenarioId) => {
    setActiveScenarioId(scenarioId);
    setSelectedNodeId(null);
    if (scenarioId === 'ask_data' || scenarioId === 'async_tool') {
      setActiveNav(scenarioId);
    } else {
      setActiveNav('all');
    }
  };

  const handleSelectNav = (nav: TopNavSection) => {
    setActiveNav(nav);
    if (nav === 'matrix') {
      document.getElementById('architecture-matrix')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    setActiveScenarioId(nav);
    setSelectedNodeId(null);
    document.getElementById('architecture-blueprint')?.scrollIntoView({ behavior: 'smooth' });
  };

  const exportHtml = (mode: ExportHtmlMode) => {
    const compiledCss = collectDocumentCss();
    const htmlContent = buildInteractiveHtml({
      initialScenario: activeScenarioId,
      initialFramework: activeFrameworkId,
      initialSelectedNodeId: selectedNodeId,
      compiledCss,
      mode,
    });
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download =
      mode === 'diagram_only'
        ? `iaudit-diagram-${activeScenarioId}-${activeFrameworkId}.html`
        : `iaudit-architecture-${activeScenarioId}-${activeFrameworkId}.html`;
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
    const svgContent = buildExportableSvg(
      activeScenarioId,
      activeFramework,
      selectedNodeId
    );
    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `iaudit-architecture-${activeScenarioId}-${activeFrameworkId}.svg`;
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
        <section
          id="architecture-blueprint"
          className="max-w-[1440px] mx-auto px-6 pt-7 pb-4 space-y-5"
        >
          {/* Header & Controls Bar */}
          <div className="flex flex-col gap-4">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="max-w-3xl space-y-1.5">
                <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900 text-balance">
                  iAudit 审计项目空间系统架构图
                </h1>
                <p className="text-sm text-slate-600 leading-relaxed">
                  中台管理面按“1 会话 = 1 Agent 运行时”动态调度多框架独立沙箱，同步挂载 S3
                  云文件系统实现项目内文件、结构化/非结构化数据与会话共享，并通过 MCP 驱动
                  DuckDB 问数与异步长耗时工具执行。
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

            {/* Interactive Scenario Filter & Framework Selector Toolbar */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-1">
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

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                  沙箱运行时框架：
                </span>
                <div
                  role="group"
                  aria-label="切换沙箱 Agent 框架"
                  className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
                >
                  {FRAMEWORKS.map((fw) => {
                    const isActive = fw.id === activeFrameworkId;
                    return (
                      <button
                        key={fw.id}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => setActiveFrameworkId(fw.id)}
                        className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                          isActive
                            ? 'bg-slate-900 text-white font-semibold'
                            : 'text-slate-700 hover:text-slate-900'
                        }`}
                      >
                        {fw.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Primary Blueprint + Contextual Inspector Grid */}
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_348px] gap-5 items-start">
            <ArchitectureCanvas
              activeScenario={activeScenarioId}
              activeFramework={activeFramework}
              selectedNodeId={selectedNodeId}
              onSelectNode={(id) =>
                setSelectedNodeId((prev) => (prev === id ? null : id))
              }
              onExportDiagramHtml={() => exportHtml('diagram_only')}
              onExportSvg={handleExportSvg}
            />

            <InspectorPanel
              selectedNode={selectedNode}
              activeScenario={activeScenario}
              activeFramework={activeFramework}
              onSelectNode={setSelectedNodeId}
            />
          </div>
        </section>

        <ArchitectureMatrix
          activeFrameworkId={activeFrameworkId}
          onSelectFramework={setActiveFrameworkId}
        />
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
