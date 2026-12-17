import { ArrowRight, Layers, RotateCcw } from 'lucide-react';
import {
  FRAMEWORKS,
  getSandboxDisplayPaths,
  type ArchNode,
  type NodeCardEdit,
  type NodeEditsMap,
  type ScenarioSpec,
} from '../architecture/model';

interface InspectorPanelProps {
  nodes: ArchNode[];
  selectedNode: ArchNode | null;
  nodeEdits: NodeEditsMap;
  activeScenario: ScenarioSpec;
  onSelectNode: (nodeId: string | null) => void;
  onUpdateNodeEdit: (nodeId: string, patch: NodeCardEdit) => void;
  onResetNodeEdit: (nodeId: string) => void;
}

export function InspectorPanel({
  nodes,
  selectedNode,
  nodeEdits,
  activeScenario,
  onSelectNode,
  onUpdateNodeEdit,
  onResetNodeEdit,
}: InspectorPanelProps) {
  const nodeMap = new Map(nodes.map((node) => [node.id, node]));

  if (!selectedNode) {
    return (
      <aside
        aria-label="场景执行链路详情"
        data-testid="inspector-panel"
        className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-5"
      >
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <div className="text-xs font-medium text-blue-700">当前场景链路</div>
            <h2 className="text-base font-bold text-slate-900 mt-1">{activeScenario.label}</h2>
          </div>
          <Layers className="w-4 h-4 text-slate-400 shrink-0 mt-1" aria-hidden="true" />
        </div>

        <p className="text-[13.5px] leading-relaxed text-slate-600">{activeScenario.description}</p>

        <div className="space-y-3">
          <div className="text-xs font-semibold text-slate-900">关键流转步骤（点击定位节点）</div>
          <div className="space-y-2.5">
            {activeScenario.steps.map((step) => {
              const targetNode = nodeMap.get(step.nodeId);
              return (
                <button
                  key={step.stepNumber}
                  type="button"
                  onClick={() => onSelectNode(step.nodeId)}
                  className="w-full text-left p-3 rounded-lg border border-slate-200 hover:border-blue-400 hover:bg-slate-50/70 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 tabular-nums">
                      0{step.stepNumber}. {step.title}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{step.detail}</p>
                  {targetNode && (
                    <div className="text-[11px] font-mono text-blue-700 mt-1.5">
                      关联组件：{targetNode.title}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 space-y-2.5">
          <div className="text-xs font-semibold text-slate-900">沙箱支持 Agent 运行时框架</div>
          <ul className="space-y-2 text-xs text-slate-600">
            {FRAMEWORKS.map((fw) => (
              <li key={fw.id} className="leading-relaxed">
                <span className="font-mono font-semibold text-emerald-800">{fw.name}</span>
                <span className="text-slate-400 mx-1.5">·</span>
                <span>{fw.vendorOrStyle}</span>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-slate-500 pt-1">
            提示：点击架构图中的任意流程卡片，可直接修改卡片显示值并同步导出到 SVG。
          </p>
        </div>
      </aside>
    );
  }

  const currentEdit = nodeEdits[selectedNode.id];
  const hasOverride = Boolean(currentEdit && Object.keys(currentEdit).length > 0);
  const isSandbox = selectedNode.id === 'sandbox_1' || selectedNode.id === 'sandbox_2';
  const sandboxPaths = isSandbox ? getSandboxDisplayPaths(selectedNode.id, nodeEdits) : null;
  const techStackInputValue =
    currentEdit?.techStackText !== undefined
      ? currentEdit.techStackText
      : selectedNode.techStack.join(' · ');

  return (
    <aside
      aria-label="组件架构详情与卡片编辑"
      data-testid="inspector-panel"
      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4"
    >
      <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-slate-200">
        <div>
          <div className="text-xs text-slate-500">
            {selectedNode.category} · {selectedNode.isolationScope}
          </div>
          <h2 className="text-base font-bold text-slate-900 mt-1">{selectedNode.title}</h2>
        </div>
        <button
          type="button"
          onClick={() => onSelectNode(null)}
          aria-label="返回场景链路总览"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-md hover:bg-slate-50 transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <RotateCcw className="w-3 h-3" aria-hidden="true" />
          <span>返回总览</span>
        </button>
      </div>

      {/* Inline Card Value Editor */}
      <div className="rounded-lg border border-slate-200 bg-slate-50/75 p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-slate-900">
            自定义流程卡片值（同步画布与 SVG）
          </h3>
          {hasOverride && (
            <button
              type="button"
              onClick={() => onResetNodeEdit(selectedNode.id)}
              className="text-[11px] font-medium text-blue-700 hover:text-blue-900 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
            >
              恢复默认
            </button>
          )}
        </div>

        <div className="space-y-2.5">
          <div>
            <label
              htmlFor={`edit-title-${selectedNode.id}`}
              className="block text-[11px] font-medium text-slate-600 mb-1"
            >
              卡片标题
            </label>
            <input
              id={`edit-title-${selectedNode.id}`}
              type="text"
              value={selectedNode.title}
              onChange={(e) =>
                onUpdateNodeEdit(selectedNode.id, { title: e.target.value })
              }
              className="w-full px-2.5 py-1.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />
          </div>

          <div>
            <label
              htmlFor={`edit-subtitle-${selectedNode.id}`}
              className="block text-[11px] font-medium text-slate-600 mb-1"
            >
              流程副标题
            </label>
            <input
              id={`edit-subtitle-${selectedNode.id}`}
              type="text"
              value={selectedNode.subtitle}
              onChange={(e) =>
                onUpdateNodeEdit(selectedNode.id, { subtitle: e.target.value })
              }
              className="w-full px-2.5 py-1.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />
          </div>

          {isSandbox && sandboxPaths ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor={`edit-workdir-${selectedNode.id}`}
                  className="block text-[11px] font-medium text-slate-600 mb-1"
                >
                  沙箱工作目录
                </label>
                <input
                  id={`edit-workdir-${selectedNode.id}`}
                  type="text"
                  value={sandboxPaths.workDir}
                  onChange={(e) =>
                    onUpdateNodeEdit(selectedNode.id, { workDir: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                />
              </div>
              <div>
                <label
                  htmlFor={`edit-mount-${selectedNode.id}`}
                  className="block text-[11px] font-medium text-slate-600 mb-1"
                >
                  项目空间挂载标识
                </label>
                <input
                  id={`edit-mount-${selectedNode.id}`}
                  type="text"
                  value={sandboxPaths.mountLabel}
                  onChange={(e) =>
                    onUpdateNodeEdit(selectedNode.id, { mountLabel: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                />
              </div>
            </div>
          ) : (
            <div>
              <label
                htmlFor={`edit-tech-${selectedNode.id}`}
                className="block text-[11px] font-medium text-slate-600 mb-1"
              >
                底部技术栈 / 能力标签（以 · 分隔）
              </label>
              <input
                id={`edit-tech-${selectedNode.id}`}
                type="text"
                value={techStackInputValue}
                onChange={(e) =>
                  onUpdateNodeEdit(selectedNode.id, { techStackText: e.target.value })
                }
                className="w-full px-2.5 py-1.5 text-xs font-mono text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
            </div>
          )}
        </div>
      </div>

      <p className="text-[13.5px] leading-relaxed text-slate-700">{selectedNode.summary}</p>

      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-slate-900">核心职责与能力</h3>
        <ul className="space-y-1.5 text-xs text-slate-600 leading-relaxed">
          {selectedNode.responsibilities.map((resp) => (
            <li key={resp}>· {resp}</li>
          ))}
        </ul>
      </div>

      <div className="pt-3 border-t border-slate-200 grid grid-cols-1 gap-3">
        <div>
          <h3 className="text-xs font-semibold text-slate-900 mb-1">输入 (Inputs)</h3>
          <div className="text-xs text-slate-600 leading-relaxed">
            {selectedNode.ioContract.inputs.join(' / ')}
          </div>
        </div>
        <div>
          <h3 className="text-xs font-semibold text-slate-900 mb-1">输出 (Outputs)</h3>
          <div className="text-xs text-slate-600 leading-relaxed">
            {selectedNode.ioContract.outputs.join(' / ')}
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-200">
        <h3 className="text-xs font-semibold text-slate-900 mb-1.5">技术栈与协议</h3>
        <div className="text-xs font-mono text-slate-700 leading-relaxed">
          {selectedNode.techStack.join(' · ')}
        </div>
      </div>
    </aside>
  );
}
