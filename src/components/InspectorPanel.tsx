import { ArrowRight, Layers, RotateCcw } from 'lucide-react';
import {
  getNodeById,
  type ArchNode,
  type FrameworkSpec,
  type ScenarioSpec,
} from '../architecture/model';

interface InspectorPanelProps {
  selectedNode: ArchNode | null;
  activeScenario: ScenarioSpec;
  activeFramework: FrameworkSpec;
  onSelectNode: (nodeId: string | null) => void;
}

export function InspectorPanel({
  selectedNode,
  activeScenario,
  activeFramework,
  onSelectNode,
}: InspectorPanelProps) {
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
              const targetNode = getNodeById(step.nodeId);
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
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-900">当前沙箱运行时框架</span>
            <span className="text-xs font-mono font-semibold text-emerald-700">
              {activeFramework.name}
            </span>
          </div>
          <p className="text-xs text-slate-600">{activeFramework.vendorOrStyle}</p>
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-mono text-slate-700 break-all">
            {activeFramework.sandboxEntry}
          </div>
          <ul className="space-y-1.5 text-xs text-slate-600 pt-1">
            {activeFramework.strengths.map((item) => (
              <li key={item} className="leading-relaxed">
                · {item}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    );
  }

  return (
    <aside
      aria-label="组件架构详情"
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
