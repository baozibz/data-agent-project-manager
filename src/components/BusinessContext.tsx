export function BusinessContext() {
  return (
    <section
      id="business-context"
      aria-labelledby="business-context-heading"
      className="max-w-[1440px] mx-auto px-6 pt-7 pb-3"
    >
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-4xl space-y-2">
            <div className="text-xs font-semibold text-blue-700 tracking-wide">
              业务背景
            </div>
            <h1
              id="business-context-heading"
              className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900 text-balance"
            >
              iAudit 审计项目空间系统架构
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              审计工作围绕独立项目开展，项目过程中需对公司发文等非结构化文档与业务数据库表等结构化数据进行综合分析。为兼顾数据安全与团队协同，不同审计项目之间的内容严格隔离，同一项目内部的数据、文件与会话记录充分共享。
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200 bg-slate-50/45">
          <div className="px-6 py-4 space-y-1.5">
            <h2 className="text-xs font-bold text-slate-900">01. 项目隔离与内部共享</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              审计以项目为单位独立开展，各项目之间内容完全隔离、互不越权；同一项目内的公司发文、业务数据表及分析会话内容支持实时共享与协同。
            </p>
          </div>

          <div className="px-6 py-4 space-y-1.5">
            <h2 className="text-xs font-bold text-slate-900">02. 场景一 · 问数分析</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              面向审计过程中的常见数据查询、指标核对与多表关联分析场景，辅助审计人员快速定位业务数据线索。
            </p>
          </div>

          <div className="px-6 py-4 space-y-1.5">
            <h2 className="text-xs font-bold text-slate-900">03. 场景二 · 审计工具执行</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              按需调用文件属性提取、文档篡改检测等各类现有专业 AI 审计工具，支撑复杂文档审查与专项核验任务。
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
