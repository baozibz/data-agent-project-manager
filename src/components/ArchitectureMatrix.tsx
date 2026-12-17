import { FRAMEWORKS, type FrameworkId } from '../architecture/model';

interface ArchitectureMatrixProps {
  activeFrameworkId: FrameworkId;
  onSelectFramework: (id: FrameworkId) => void;
}

const ISOLATION_ROWS = [
  {
    dimension: 'Agent 运行时与计算沙箱',
    withinProject: '1 会话 = 1 独立沙箱容器（进程、内存、临时计算互不干扰）',
    acrossProjects: '按项目独立命名空间与网络策略，严禁跨项目通信',
  },
  {
    dimension: 'S3 云文件系统挂载',
    withinProject: '同项目沙箱同步挂载同一 S3 前缀，文件与底稿实时共享',
    acrossProjects: '独立 Bucket Prefix 与 STS 临时凭证，跨项目不可挂载',
  },
  {
    dimension: '结构化数据（DB / Parquet）',
    withinProject: '共享项目账套数据库视图与 Parquet 集市，供 DuckDB 问数',
    acrossProjects: '按 Project Schema / 数据集路径严格隔离查询域',
  },
  {
    dimension: '非结构化文档与会话内容',
    withinProject: '共享项目合同/PDF 文档与团队历史会话上下文，支持协同接力',
    acrossProjects: '文档索引与会话存储按 Project ID 隔离，无交叉检索',
  },
  {
    dimension: 'MCP 工具与异步任务执行',
    withinProject: 'MCP 网关统一注入 Project 上下文，异步产物回写项目共享空间',
    acrossProjects: 'Task ID 与工具权限严格校验归属项目，防止越权调用',
  },
];

export function ArchitectureMatrix({
  activeFrameworkId,
  onSelectFramework,
}: ArchitectureMatrixProps) {
  return (
    <section
      id="architecture-matrix"
      className="max-w-[1440px] mx-auto px-6 py-10 space-y-10"
    >
      {/* 1. Isolation & Sharing Matrix */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200">
          <h2 className="text-lg font-bold text-slate-900">
            01. 审计项目空间隔离与内部共享规约
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            审计业务要求严格的“项目间物理/逻辑隔离”与“项目内全要素协同共享”并存。
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-700">
                <th className="py-3 px-6 w-[22%]">架构层级 / 资产维度</th>
                <th className="py-3 px-6 w-[40%]">同一审计项目内部（共享协同）</th>
                <th className="py-3 px-6 w-[38%]">不同审计项目之间（严格隔离）</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-[13.5px]">
              {ISOLATION_ROWS.map((row) => (
                <tr key={row.dimension} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3.5 px-6 font-semibold text-slate-900">{row.dimension}</td>
                  <td className="py-3.5 px-6 text-slate-700">{row.withinProject}</td>
                  <td className="py-3.5 px-6 text-slate-600">{row.acrossProjects}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. Multi-Framework & Core Scenarios Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              02. 多 Agent 框架运行时适配对比
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              中台通过统一 Runtime Adapter 抽象，支持按审计任务特性为每个会话动态拉起不同框架。
            </p>

            <div className="mt-5 divide-y divide-slate-200 border-t border-b border-slate-200">
              {FRAMEWORKS.map((fw) => {
                const isActive = fw.id === activeFrameworkId;
                return (
                  <div key={fw.id} className="py-4 flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">{fw.name}</span>
                        <span className="text-xs text-slate-500">· {fw.runtimeMode}</span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {fw.strengths[0]}
                      </p>
                      <div className="text-[11px] font-mono text-slate-500 pt-0.5">
                        {fw.mcpBinding}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectFramework(fw.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                        isActive
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      {isActive ? '当前预览' : '切换预览'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              03. 核心场景架构设计要点
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              通过 MCP 服务统一挂载工具能力，分别应对高并发轻量问数与长耗时深度审计两类典型场景。
            </p>

            <div className="mt-5 divide-y divide-slate-200 border-t border-b border-slate-200">
              <div className="py-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-blue-950">
                    场景一：智能问数（Parquet + DuckDB）
                  </h3>
                  <span className="text-xs font-mono text-blue-700">同步低延迟通道</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  沙箱内 Agent 通过 MCP 发起问数工具调用，由问数引擎调用 DuckDB 直接读取 S3
                  项目目录下存储的 Parquet 列式账表与业务数据库，避免将海量明细全部拉入沙箱内存。
                </p>
                <div className="text-[11px] font-mono text-slate-500">
                  Agent Sandbox → MCP Gateway → DuckDB (httpfs) → S3 Parquet / PG
                </div>
              </div>

              <div className="py-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-amber-950">
                    场景二：工具执行（长耗时异步 AI 任务）
                  </h3>
                  <span className="text-xs font-mono text-amber-700">异步任务编排通道</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  针对大批量合同比对、多模态票据 OCR 核查等长耗时任务，MCP 网关即刻签发 Task ID
                  交由后台异步 Worker 池持续运行，产出的审计底稿写入项目 S3 共享目录并由中台回调通知。
                </p>
                <div className="text-[11px] font-mono text-slate-500">
                  MCP Call → Task ID → Async Worker → S3 落盘 → 中台异步中心推送回写
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
