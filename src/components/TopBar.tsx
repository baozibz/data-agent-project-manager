import { Download } from 'lucide-react';
import type { ScenarioId } from '../architecture/model';

interface TopBarProps {
  onSelectScenario: (scenarioId: ScenarioId) => void;
  onScrollToMatrix: () => void;
  onExportHtml: () => void;
  activeScenario: ScenarioId;
}

export function TopBar({
  onSelectScenario,
  onScrollToMatrix,
  onExportHtml,
  activeScenario,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#architecture-blueprint"
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
        >
          iAudit 审计项目空间架构
        </a>

        <nav
          aria-label="架构视图导航"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <button
            type="button"
            onClick={() => {
              onSelectScenario('all');
              document.getElementById('architecture-blueprint')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              activeScenario === 'all'
                ? 'border-blue-600 text-slate-900 font-semibold'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            全景架构
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectScenario('ask_data');
              document.getElementById('architecture-blueprint')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              activeScenario === 'ask_data'
                ? 'border-blue-600 text-slate-900 font-semibold'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            智能问数
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectScenario('async_tool');
              document.getElementById('architecture-blueprint')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              activeScenario === 'async_tool'
                ? 'border-blue-600 text-slate-900 font-semibold'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            异步执行
          </button>
          <button
            type="button"
            onClick={onScrollToMatrix}
            className="py-1 border-b-2 border-transparent hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            隔离规约
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onExportHtml}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>导出交互式 HTML</span>
          </button>
        </div>
      </div>
    </header>
  );
}
