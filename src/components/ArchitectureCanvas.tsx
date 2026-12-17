import { Download } from 'lucide-react';
import {
  ARCH_EDGES,
  ARCH_NODES,
  FRAMEWORKS,
  LAYER_BANDS,
  computeEdgePath,
  getConnectedEdgeIds,
  getNodeById,
  isEdgeActiveInScenario,
  isNodeActiveInScenario,
  type ArchNode,
  type FrameworkSpec,
  type ScenarioId,
} from '../architecture/model';

interface ArchitectureCanvasProps {
  activeScenario: ScenarioId;
  activeFramework: FrameworkSpec;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
  onExportDiagramHtml?: () => void;
  onExportSvg?: () => void;
}

const NODE_SURFACE: Record<
  ArchNode['accent'],
  { base: string; selected: string; title: string }
> = {
  slate: {
    base: 'bg-white border-slate-300 hover:border-slate-500',
    selected: 'bg-white border-slate-900 ring-2 ring-slate-900/15',
    title: 'text-slate-900',
  },
  blue: {
    base: 'bg-[#F8FAFF] border-blue-200 hover:border-blue-500',
    selected: 'bg-white border-blue-600 ring-2 ring-blue-600/20',
    title: 'text-blue-950',
  },
  emerald: {
    base: 'bg-[#F4FBF7] border-emerald-200 hover:border-emerald-500',
    selected: 'bg-white border-emerald-600 ring-2 ring-emerald-600/20',
    title: 'text-emerald-950',
  },
  amber: {
    base: 'bg-[#FFFDF5] border-amber-200 hover:border-amber-500',
    selected: 'bg-white border-amber-600 ring-2 ring-amber-600/20',
    title: 'text-amber-950',
  },
  indigo: {
    base: 'bg-[#F6F7FF] border-indigo-200 hover:border-indigo-500',
    selected: 'bg-white border-indigo-600 ring-2 ring-indigo-600/20',
    title: 'text-indigo-950',
  },
};

export function ArchitectureCanvas({
  activeScenario,
  activeFramework,
  selectedNodeId,
  onSelectNode,
  onExportDiagramHtml,
  onExportSvg,
}: ArchitectureCanvasProps) {
  const connectedEdges = selectedNodeId ? new Set(getConnectedEdgeIds(selectedNodeId)) : null;

  return (
    <div
      data-testid="architecture-canvas"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="font-semibold text-slate-900 whitespace-nowrap shrink-0">
            系统分层拓扑
          </span>
          <span aria-hidden="true">·</span>
          <span>点击任意架构组件查看职责边界与输入输出规约</span>
          <span className="sm:hidden text-blue-700 font-medium">（左右滑动查看全图）</span>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 shrink-0">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-4 h-0.5 bg-blue-600 inline-block" aria-hidden="true" />
            <span>主数据/控制流</span>
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span
              className="w-4 h-0 border-t border-dashed border-emerald-600 inline-block"
              aria-hidden="true"
            />
            <span>S3 挂载与异步回调</span>
          </span>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onExportSvg && (
              <button
                type="button"
                onClick={onExportSvg}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:border-slate-500 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <Download className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                <span>导出交互式 SVG</span>
              </button>
            )}
            {onExportDiagramHtml && (
              <button
                type="button"
                onClick={onExportDiagramHtml}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:border-slate-500 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <Download className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                <span>仅导出架构图 HTML</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="relative min-w-[1040px] w-full aspect-[1200/845] select-none">
          {/* Layer 1: Precision SVG Backdrop, Isolation Frames & Directed Edges */}
          <svg
            viewBox="0 0 1200 845"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <defs>
              <marker
                id="arrow-primary"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563EB" />
              </marker>
              <marker
                id="arrow-emerald"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#059669" />
              </marker>
              <marker
                id="arrow-amber"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#D97706" />
              </marker>
              <marker
                id="arrow-muted"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#CBD5E1" />
              </marker>
            </defs>

            {/* Horizontal Layer Bands */}
            {LAYER_BANDS.map((band) => (
              <rect
                key={band.id}
                x={14}
                y={band.y}
                width={1172}
                height={band.h}
                rx={10}
                fill="#F8FAFC"
                stroke="#E2E8F0"
                strokeWidth={1}
              />
            ))}

            {/* Project A & Project B Isolation Frames inside Sandbox Plane */}
            <rect
              x={226}
              y={308}
              width={662}
              height={198}
              rx={10}
              fill="#ECFDF5"
              fillOpacity={0.5}
              stroke="#10B981"
              strokeWidth={1.5}
              strokeDasharray="6 4"
            />
            <text x={242} y={328} fontSize="11.5" fontWeight="700" fill="#065F46">
              Project A 独立项目空间（框架：{activeFramework.name}）
            </text>

            <rect
              x={898}
              y={308}
              width={268}
              height={198}
              rx={10}
              fill="#F1F5F9"
              fillOpacity={0.75}
              stroke="#94A3B8"
              strokeWidth={1.5}
              strokeDasharray="6 4"
            />
            <text x={912} y={328} fontSize="11.5" fontWeight="700" fill="#334155">
              Project B 强隔离边界（零共享）
            </text>

            {/* Directed Connections */}
            {ARCH_EDGES.map((edge) => {
              const fromNode = getNodeById(edge.from);
              const toNode = getNodeById(edge.to);
              if (!fromNode || !toNode) return null;

              const activeByScenario = isEdgeActiveInScenario(edge, activeScenario);
              const highlightedBySelection = connectedEdges
                ? connectedEdges.has(edge.id)
                : activeByScenario;
              const isFocused = activeByScenario && highlightedBySelection;

              const { path, labelX, labelY, showLabel } = computeEdgePath(
                fromNode,
                toNode,
                edge.id
              );

              let stroke = '#CBD5E1';
              let marker = 'url(#arrow-muted)';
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

              const showAnimatedFlow =
                isFocused && activeScenario !== 'all' && !edge.dashed;
              const labelWidth = Math.max(58, edge.label.length * 10 + 16);

              return (
                <g key={edge.id} opacity={isFocused ? 0.95 : 0.28}>
                  <path
                    d={path}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={isFocused ? 1.85 : 1.15}
                    strokeDasharray={edge.dashed ? '5 4' : undefined}
                    markerEnd={marker}
                    className={showAnimatedFlow ? 'flow-dash-animated' : undefined}
                  />
                  {isFocused && activeScenario !== 'all' && showLabel && (
                    <g>
                      <rect
                        x={labelX - labelWidth / 2}
                        y={labelY - 9}
                        width={labelWidth}
                        height={16}
                        rx={4}
                        fill="#FFFFFF"
                        fillOpacity={0.96}
                        stroke="#CBD5E1"
                        strokeWidth={0.75}
                      />
                      <text
                        x={labelX}
                        y={labelY + 2}
                        textAnchor="middle"
                        fontSize="9.5"
                        fontWeight="600"
                        fill="#1E293B"
                      >
                        {edge.label}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Layer 2: Unified HTML Layer Titles & Descriptors (Clean Vertical Rhythm) */}
          {LAYER_BANDS.map((band) => (
            <div
              key={`meta-${band.id}`}
              style={{
                left: `${(26 / 1200) * 100}%`,
                top: `${((band.y + 12) / 845) * 100}%`,
                width: `${(182 / 1200) * 100}%`,
              }}
              className="absolute pointer-events-none space-y-1"
            >
              <div className="text-[12.5px] font-bold text-slate-900 leading-snug">
                {band.indexLabel}. {band.title}
              </div>
              <div className="text-[11px] leading-relaxed text-slate-500">
                {band.subtitle}
              </div>
            </div>
          ))}

          {/* Layer 3: Interactive Architecture Node Cards */}
          {ARCH_NODES.map((node) => {
            const isSelected = selectedNodeId === node.id;
            const active = isNodeActiveInScenario(node, activeScenario);
            const surface = NODE_SURFACE[node.accent];
            const isSandbox = node.id === 'sandbox_1' || node.id === 'sandbox_2';

            const leftPct = (node.rect.x / 1200) * 100;
            const topPct = (node.rect.y / 845) * 100;
            const widthPct = (node.rect.w / 1200) * 100;
            const heightPct = (node.rect.h / 845) * 100;

            return (
              <button
                key={node.id}
                type="button"
                data-testid={`arch-node-${node.id}`}
                aria-label={`${node.title} — ${node.category}`}
                aria-pressed={isSelected}
                onClick={() => onSelectNode(node.id)}
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  width: `${widthPct}%`,
                  height: `${heightPct}%`,
                }}
                className={`absolute text-left rounded-lg border px-3 py-2 transition-all duration-150 cursor-pointer flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  isSelected ? surface.selected : surface.base
                } ${active ? 'opacity-100' : 'opacity-40 hover:opacity-80'}`}
              >
                <div className="min-w-0">
                  <div className="text-[12.5px] font-bold leading-snug truncate text-slate-900">
                    <span className={surface.title}>{node.title}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-snug mt-0.5 line-clamp-2">
                    {isSandbox && node.id === 'sandbox_1'
                      ? `1 会话 = 1 Agent 运行时 · 独立容器隔离`
                      : node.subtitle}
                  </p>
                </div>

                {isSandbox ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[10.5px] font-mono">
                      {FRAMEWORKS.map((fw) => {
                        const highlighted =
                          node.id === 'sandbox_1'
                            ? fw.id === activeFramework.id
                            : fw.id === 'pi';
                        return (
                          <span
                            key={fw.id}
                            className={`px-1.5 py-0.5 rounded border ${
                              highlighted
                                ? 'bg-emerald-900 text-white border-emerald-900 font-semibold'
                                : 'bg-white text-slate-600 border-emerald-200'
                            }`}
                          >
                            {fw.name}
                          </span>
                        );
                      })}
                    </div>
                    <div className="pt-1 border-t border-emerald-200/70 flex items-center justify-between gap-2 text-[10.5px] font-mono text-emerald-900">
                      <span className="truncate">/workspace/project</span>
                      <span className="shrink-0 text-slate-500">S3 同步挂载</span>
                    </div>
                  </div>
                ) : (
                  <div className="text-[10.5px] font-mono text-slate-500 truncate">
                    {node.techStack.slice(0, 3).join(' · ')}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
