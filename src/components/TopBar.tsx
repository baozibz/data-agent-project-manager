import { Download } from 'lucide-react';

export type TopNavSection = 'context' | 'all' | 'matrix';

interface TopBarProps {
  activeNav: TopNavSection;
  onSelectNav: (nav: TopNavSection) => void;
  onExportHtml: () => void;
}

const NAV_ITEMS: { id: TopNavSection; label: string }[] = [
  { id: 'context', label: '业务背景' },
  { id: 'all', label: '全景架构' },
  { id: 'matrix', label: '隔离规约' },
];

export function TopBar({
  activeNav,
  onSelectNav,
  onExportHtml,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#business-context"
          onClick={(e) => {
            e.preventDefault();
            onSelectNav('context');
          }}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
        >
          iAudit 审计项目空间架构
        </a>

        <nav
          aria-label="页面章节与架构视图导航"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectNav(item.id)}
                className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  isActive
                    ? 'border-blue-600 text-slate-900 font-semibold'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onExportHtml}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>导出完整 HTML</span>
          </button>
        </div>
      </div>
    </header>
  );
}
