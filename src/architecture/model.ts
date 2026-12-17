export type ScenarioId = 'all' | 'sandbox_mount' | 'ask_data' | 'async_tool' | 'isolation';

export type FrameworkId = 'opencode' | 'pi' | 'deepseekharness';

export type LayerId =
  | 'gateway'
  | 'control_plane'
  | 'sandbox_plane'
  | 'mcp_plane'
  | 'storage_plane';

export interface ArchNode {
  id: string;
  layer: LayerId;
  title: string;
  subtitle: string;
  category: string;
  summary: string;
  responsibilities: string[];
  techStack: string[];
  isolationScope: string;
  ioContract: {
    inputs: string[];
    outputs: string[];
  };
  scenarios: ScenarioId[];
  /** Visual box placement on the 1200x820 blueprint coordinate system */
  rect: {
    x: number;
    y: number;
    w: number;
    h: number;
  };
  accent: 'slate' | 'blue' | 'emerald' | 'amber' | 'indigo';
}

export interface ArchEdge {
  id: string;
  from: string;
  to: string;
  label: string;
  protocol: string;
  scenarios: ScenarioId[];
  bidirectional?: boolean;
  dashed?: boolean;
  /** Optional explicit anchor hints for crisp orthogonal/curved routing */
  routeHint?: 'vertical' | 'horizontal' | 'mount' | 'async';
}

export interface FrameworkSpec {
  id: FrameworkId;
  name: string;
  vendorOrStyle: string;
  runtimeMode: string;
  strengths: string[];
  sandboxEntry: string;
  mcpBinding: string;
  mountPath: string;
}

export interface ScenarioSpec {
  id: ScenarioId;
  label: string;
  shortLabel: string;
  description: string;
  steps: {
    stepNumber: number;
    title: string;
    detail: string;
    nodeId: string;
  }[];
}

export const LAYER_BANDS: {
  id: LayerId;
  indexLabel: string;
  title: string;
  subtitle: string;
  y: number;
  h: number;
}[] = [
  {
    id: 'gateway',
    indexLabel: '01',
    title: '接入与项目会话网关',
    subtitle: '多端并发接入 · Project ID 鉴权与路由',
    y: 16,
    h: 102,
  },
  {
    id: 'control_plane',
    indexLabel: '02',
    title: '中台管理面 (Control Plane)',
    subtitle: '项目空间治理 · 1 会话=1 Agent 调度 · 共享会话 · 异步编排',
    y: 138,
    h: 136,
  },
  {
    id: 'sandbox_plane',
    indexLabel: '03',
    title: '项目隔离沙箱运行时平面',
    subtitle: '项目级强隔离边界 · 独立容器沙箱 · 多框架运行时 · S3 同步挂载',
    y: 294,
    h: 222,
  },
  {
    id: 'mcp_plane',
    indexLabel: '04',
    title: 'MCP 服务与核心场景执行层',
    subtitle: 'MCP 统一网关 · DuckDB/Parquet 问数引擎 · 长耗时异步工具池',
    y: 536,
    h: 136,
  },
  {
    id: 'storage_plane',
    indexLabel: '05',
    title: 'S3 云文件系统与共享数据面',
    subtitle: 'S3 同步挂载（项目文件共享） · 结构化库/Parquet · 非结构化与会话库',
    y: 692,
    h: 136,
  },
];

export const FRAMEWORKS: FrameworkSpec[] = [
  {
    id: 'opencode',
    name: 'OpenCode',
    vendorOrStyle: '代码与文件系统原生 Agent 运行时',
    runtimeMode: 'CLI / Daemon 进程驻留沙箱',
    strengths: [
      '擅长沙箱内脚本编写、Python/SQL 审计底稿生成与文件操作',
      '原生支持 Tool Loop 与多轮文件读写上下文管理',
      '直接操作挂载在 /workspace/project 下的共享文档与 Parquet',
    ],
    sandboxEntry: 'opencode serve --workspace /workspace/project --session $SID',
    mcpBinding: 'stdio / Streamable HTTP -> MCP Gateway (携带 X-Project-ID)',
    mountPath: '/workspace/project (S3FS / Mountpoint 读写同步)',
  },
  {
    id: 'pi',
    name: 'Pi',
    vendorOrStyle: '轻量极简可扩展 Agent Harness',
    runtimeMode: '单会话独立 Node/Worker 运行时',
    strengths: [
      '极低冷启动开销，适合高频并发审计会话与快速问数路由',
      '可插拔 Extension/Skill 机制，精确约束审计工具调用权限',
      '会话状态轻量化持久化，易于在项目成员间同步回放',
    ],
    sandboxEntry: 'pi-agent --project $PID --session $SID --sandbox-fs /workspace/project',
    mcpBinding: 'MCP Client Bridge -> 统一鉴权与项目上下文注入',
    mountPath: '/workspace/project (只读数据卷 + 读写工作区)',
  },
  {
    id: 'deepseekharness',
    name: 'DeepSeekHarness',
    vendorOrStyle: '长链路推理与复杂审计任务编排框架',
    runtimeMode: '支持长上下文与异步 Checkpoint 的推理运行时',
    strengths: [
      '针对复杂财务勾稽、大批量合同核验等长耗时 AI 任务优化',
      '原生配合中台异步任务队列，支持断点续跑与子任务状态回调',
      '强结构化输出与多步工具规划能力，适配 DuckDB 多维下钻分析',
    ],
    sandboxEntry: 'ds-harness run --project-id $PID --async-callback $CTRL_URL',
    mcpBinding: 'Async-Aware MCP Proxy -> Task ID 异步句柄追踪',
    mountPath: '/workspace/project (共享中间产物落盘至 S3)',
  },
];

export const ARCH_NODES: ArchNode[] = [
  // Layer 1: Gateway
  {
    id: 'audit_users',
    layer: 'gateway',
    title: '审计项目成员（多会话并发）',
    subtitle: '审计师 A 会话 #101 · 审计师 B 会话 #102',
    category: '用户与终端',
    summary: '同一审计项目下的多名审计师可并发发起会话，查看共享文件、结构化分析结果与团队历史会话上下文。',
    responsibilities: [
      '发起问数分析、底稿核查、文档解析等审计会话请求',
      '在同项目空间内浏览其他成员共享的会话记录与产物文件',
      '接收长耗时异步工具任务的实时进度推送与结果通知',
    ],
    techStack: ['Web Workspace', 'SSE / WebSocket', 'OAuth2'],
    isolationScope: '按用户角色 + 项目成员 ACL 鉴权',
    ioContract: {
      inputs: ['审计自然语言指令', '上传凭证/文档', '项目切换选择'],
      outputs: ['流式分析结论', '问数表格/图表', '异步任务状态回执'],
    },
    scenarios: ['all', 'sandbox_mount', 'ask_data', 'async_tool', 'isolation'],
    rect: { x: 226, y: 28, w: 438, h: 78 },
    accent: 'slate',
  },
  {
    id: 'project_gateway',
    layer: 'gateway',
    title: '项目空间接入网关',
    subtitle: 'Project ID 路由 · 会话鉴权 · 跨项目防火墙',
    category: '接入网关',
    summary: '所有请求在入口处强制绑定唯一 Project ID，阻断跨项目越权访问，并将会话路由至中台管理面。',
    responsibilities: [
      '校验用户对目标审计项目空间的读写权限',
      '为每个新会话签发携带 Project Scope 的临时运行时凭证',
      '隔离 Project A 与 Project B 的会话流与实时事件通道',
    ],
    techStack: ['API Gateway', 'JWT Project Claims', 'RBAC'],
    isolationScope: '强租户/项目边界校验入口',
    ioContract: {
      inputs: ['HTTPS / WSS 会话请求', 'Project ID Token'],
      outputs: ['已鉴权会话上下文', '中台调度指令'],
    },
    scenarios: ['all', 'sandbox_mount', 'ask_data', 'async_tool', 'isolation'],
    rect: { x: 706, y: 28, w: 460, h: 78 },
    accent: 'blue',
  },

  // Layer 2: Control Plane
  {
    id: 'ctrl_project_mgr',
    layer: 'control_plane',
    title: '项目空间隔离管理',
    subtitle: 'Project Registry · S3 前缀与权限编排',
    category: '中台管理面',
    summary: '中台核心治理模块，负责创建审计项目空间、分配独立存储命名空间与数据源绑定策略，确保项目间零串扰。',
    responsibilities: [
      '维护审计项目元信息、成员权限及关联的数据集清单',
      '为每个项目生成隔离的 S3 Bucket Prefix 与数据库 Schema 凭证',
      '下发项目级网络与沙箱策略，禁止跨项目访问挂载目录',
    ],
    techStack: ['Control Plane API', 'PostgreSQL', 'IAM / STS'],
    isolationScope: '跨项目硬隔离控制点',
    ioContract: {
      inputs: ['项目创建/配置请求', '成员授权变更'],
      outputs: ['Project STS 挂载凭证', '数据源隔离策略'],
    },
    scenarios: ['all', 'isolation', 'sandbox_mount'],
    rect: { x: 226, y: 154, w: 222, h: 104 },
    accent: 'blue',
  },
  {
    id: 'ctrl_session_scheduler',
    layer: 'control_plane',
    title: '会话与运行时调度器',
    subtitle: '1 会话 → 1 Agent 运行时 · 框架适配器',
    category: '中台管理面',
    summary: '每到来一个新会话即动态分配 1 个专属 Agent 运行时，并根据任务类型选择 OpenCode、Pi 或 DeepSeekHarness 框架启动独立沙箱。',
    responsibilities: [
      '严格执行 1 Session = 1 Agent Runtime 实例映射与生命周期管理',
      '通过统一框架适配器拉起 OpenCode / Pi / DeepSeekHarness',
      '协调沙箱冷启动、空闲休眠回收及 S3 云文件系统挂载参数注入',
    ],
    techStack: ['K8s / Firecracker', 'Runtime Adapter', 'Warm Pool'],
    isolationScope: '单会话独立运行时，项目内可并发多实例',
    ioContract: {
      inputs: ['新会话请求 + 框架偏好', 'Project 挂载配置'],
      outputs: ['独立沙箱 Pod/VM', 'Agent 运行时端点'],
    },
    scenarios: ['all', 'sandbox_mount', 'ask_data', 'async_tool'],
    rect: { x: 464, y: 154, w: 230, h: 104 },
    accent: 'indigo',
  },
  {
    id: 'ctrl_shared_session',
    layer: 'control_plane',
    title: '项目共享会话中心',
    subtitle: '项目内会话内容共享 · 协同回放',
    category: '中台管理面',
    summary: '将项目内各个独立运行时产生的对话记录、推理步骤与工具输出归集到项目共享上下文中，供同项目成员检索与接力。',
    responsibilities: [
      '记录每个会话的提示词、Agent 工具轨迹与生成的底稿引用',
      '支持项目内审计师查看、引用或基于同事会话继续追问',
      '保证会话内容仅在所属 Project 空间内可见与共享',
    ],
    techStack: ['Event Sourcing', 'Shared Thread Store', 'Redis'],
    isolationScope: '项目内共享，跨项目不可见',
    ioContract: {
      inputs: ['运行时流式对话事件', '工具调用摘要'],
      outputs: ['共享会话时间线', '历史上下文快照'],
    },
    scenarios: ['all', 'isolation', 'async_tool'],
    rect: { x: 710, y: 154, w: 222, h: 104 },
    accent: 'blue',
  },
  {
    id: 'ctrl_async_broker',
    layer: 'control_plane',
    title: '异步任务编排中心',
    subtitle: '长耗时 AI / 工具队列 · 状态回调',
    category: '中台管理面',
    summary: '针对耗时较长的 AI 深度核查或大批量工具执行任务，中台接管异步调度与状态持久化，防止会话超时阻塞。',
    responsibilities: [
      '为长耗时任务生成全局 Task ID 并持久化状态（排队/运行/完成/失败）',
      '解耦前端会话连接与后台长时间运行，支持断线重连后拉取结果',
      '任务完成后自动触发消息回写到共享会话中心并推送用户',
    ],
    techStack: ['Temporal / BullMQ', 'State Machine', 'SSE Push'],
    isolationScope: 'Task 绑定 Project ID 与触发 Session ID',
    ioContract: {
      inputs: ['MCP 异步任务提交', 'Worker 心跳与进度'],
      outputs: ['Task ID 句柄', '任务完成通知与产物路径'],
    },
    scenarios: ['all', 'async_tool'],
    rect: { x: 948, y: 154, w: 218, h: 104 },
    accent: 'amber',
  },

  // Layer 3: Sandbox Plane
  {
    id: 'sandbox_1',
    layer: 'sandbox_plane',
    title: 'Agent 沙箱 #1（会话 A）',
    subtitle: '独立容器隔离 · OpenCode / Pi / DeepSeekHarness',
    category: 'Project A 独立沙箱',
    summary: '为会话 A 独占创建的隔离沙箱环境（CPU/内存/网络/进程全隔离），内部运行选定的 Agent 框架，并通过挂载目录共享项目文件。',
    responsibilities: [
      '在隔离沙箱内执行 Agent 推理循环、脚本生成与本地临时计算',
      '将 /workspace/project 目录实时双向同步挂载至项目 S3 云文件系统',
      '通过受控 MCP Client 通道调用中台授权的外部工具与问数服务',
    ],
    techStack: ['Kata / gVisor', '多框架运行时', 'S3 Mount + MCP'],
    isolationScope: '单会话独立计算沙箱 + Project A 文件挂载权限',
    ioContract: {
      inputs: ['用户会话消息', 'S3 挂载共享文件', 'MCP 工具返回'],
      outputs: ['沙箱产物落盘 S3', 'MCP 调用请求', '会话响应流'],
    },
    scenarios: ['all', 'sandbox_mount', 'ask_data', 'async_tool', 'isolation'],
    rect: { x: 244, y: 344, w: 304, h: 152 },
    accent: 'emerald',
  },
  {
    id: 'sandbox_2',
    layer: 'sandbox_plane',
    title: 'Agent 沙箱 #2（会话 B）',
    subtitle: '独立容器隔离 · 并发多框架运行时实例',
    category: 'Project A 独立沙箱',
    summary: '同一项目内另一个并发会话拉起的独立 Agent 沙箱，可运行与沙箱 #1 不同的 Agent 框架，但挂载同一份 Project A S3 云文件系统。',
    responsibilities: [
      '独立运行另一审计师会话的 Agent 运行时，进程与环境互不干扰',
      '即时读取沙箱 #1 写入 S3 云文件系统的审计中间表格与文档产物',
      '并发发起 DuckDB 问数或提交异步长耗时核查任务',
    ],
    techStack: ['Kata / gVisor', '并发多框架', 'S3FS 共享挂载'],
    isolationScope: '与沙箱 #1 进程隔离，但共享 Project A 存储空间',
    ioContract: {
      inputs: ['并发会话指令', '沙箱 #1 产出的共享文件'],
      outputs: ['协同审计结果', '共享会话记录更新'],
    },
    scenarios: ['all', 'sandbox_mount', 'isolation'],
    rect: { x: 568, y: 344, w: 304, h: 152 },
    accent: 'emerald',
  },
  {
    id: 'project_b_boundary',
    layer: 'sandbox_plane',
    title: 'Project B 隔离项目空间',
    subtitle: '独立沙箱组 · 独立 S3 前缀 · 数据与会话完全隔离',
    category: '跨项目隔离对照',
    summary: '展示平台的多项目硬隔离能力：Project B 的 Agent 沙箱、S3 挂载目录、数据库凭证与会话历史均与 Project A 完全物理/逻辑隔离。',
    responsibilities: [
      '独立签发 Project B 的 S3 挂载凭证与 MCP 数据域范围',
      '确保审计项目 A 与项目 B 的敏感财务、文档与会话绝不交叉',
      '同样支持项目 B 内部多会话共享与 1 Session = 1 Runtime 调度',
    ],
    techStack: ['Tenant Namespace', 'NetworkPolicy', 'Dedicated S3'],
    isolationScope: '与 Project A 零共享（独立命名空间）',
    ioContract: {
      inputs: ['Project B 专属请求'],
      outputs: ['Project B 隔离沙箱与存储'],
    },
    scenarios: ['all', 'isolation'],
    rect: { x: 908, y: 344, w: 244, h: 152 },
    accent: 'slate',
  },

  // Layer 4: MCP & Scene Execution Layer
  {
    id: 'mcp_gateway',
    layer: 'mcp_plane',
    title: 'MCP 服务统一网关',
    subtitle: '工具注册发现 · Project 上下文注入 · 同步/异步路由',
    category: 'MCP 服务层',
    summary: 'Agent 运行时调用外部能力的唯一标准化协议入口（Model Context Protocol），自动注入当前 Project ID 并分发至对应场景引擎。',
    responsibilities: [
      '向不同 Agent 框架暴露统一的工具 Schema（问数工具、文档工具、核查工具）',
      '强制校验调用所属 Project 权限，防止越权查询其他项目数据库或文件',
      '识别快速查询与长耗时工具，分别路由至 DuckDB 引擎或异步任务队列',
    ],
    techStack: ['MCP Streamable HTTP', 'Tool Registry', 'Scope Auth'],
    isolationScope: '每次工具调用强制携带 Project Context',
    ioContract: {
      inputs: ['Agent MCP Tool Call (JSON-RPC)'],
      outputs: ['同步问数结果集', '或异步 Task ID 句柄'],
    },
    scenarios: ['all', 'ask_data', 'async_tool', 'sandbox_mount'],
    rect: { x: 226, y: 554, w: 288, h: 102 },
    accent: 'indigo',
  },
  {
    id: 'scene_ask_data',
    layer: 'mcp_plane',
    title: '场景 1 · 智能问数引擎',
    subtitle: 'DuckDB 高性能查询 · 直读 Parquet 与结构化库',
    category: '核心场景一：问数',
    summary: '面向财务明细、交易流水等大规模审计数据的交互式问数引擎，通过 DuckDB 直接在 S3 上对 Parquet 列式文件及业务数据库执行联邦 SQL 查询。',
    responsibilities: [
      '接收 MCP 问数工具传入的 SQL / 指标查询请求',
      '利用 DuckDB httpfs 扩展直接扫描 S3 项目目录下的 Parquet 文件',
      '联邦关联结构化审计数据库，毫秒级返回聚合统计与异常明细',
    ],
    techStack: ['DuckDB', 'Apache Parquet', 'httpfs / S3', 'Text-to-SQL'],
    isolationScope: '仅挂载当前 Project 的 Parquet 与库表视图',
    ioContract: {
      inputs: ['结构化 SQL 查询', 'S3 Parquet 路径'],
      outputs: ['聚合分析结果', '导出底稿 CSV/Parquet'],
    },
    scenarios: ['all', 'ask_data'],
    rect: { x: 546, y: 554, w: 296, h: 102 },
    accent: 'blue',
  },
  {
    id: 'scene_async_worker',
    layer: 'mcp_plane',
    title: '场景 2 · 异步工具执行池',
    subtitle: '长耗时 AI 推理 · 大文档深度审阅 · 批量核对',
    category: '核心场景二：工具执行',
    summary: '承载运行时间长、资源密集的工具与 AI 子任务（如百页合同比对、跨表勾稽校验、OCR 深度解析），通过异步机制避免沙箱与会话阻塞。',
    responsibilities: [
      '快速签收 MCP 工具调用并立即返回 Task ID，释放 Agent 交互线程',
      '在独立后台 Worker 中运行长耗时 AI 模型推理或外部工具脚本',
      '将生成的审计报告/中间文件直接写入项目 S3，并通知中台更新任务状态',
    ],
    techStack: ['Async Worker Pool', 'Long-Running AI', 'Checkpoint'],
    isolationScope: 'Task 级沙箱资源配额 + Project S3 写回权限',
    ioContract: {
      inputs: ['异步任务载荷', '目标文档/数据集引用'],
      outputs: ['进度事件流', 'S3 持久化产物', '结构化核查结论'],
    },
    scenarios: ['all', 'async_tool'],
    rect: { x: 874, y: 554, w: 292, h: 102 },
    accent: 'amber',
  },

  // Layer 5: Storage & Data Plane
  {
    id: 's3_cloud_fs',
    layer: 'storage_plane',
    title: 'S3 云文件系统（项目共享挂载）',
    subtitle: 's3://iaudit/projects/{id}/ · POSIX 同步挂载',
    category: '共享云文件系统',
    summary: '作为所有同项目 Agent 沙箱的统一文件底座，沙箱内本地工作目录实时同步挂载至 S3，使不同会话、不同框架生成的文件在项目内即时共享。',
    responsibilities: [
      '为每个审计项目提供独立的 S3 路径空间与 POSIX 文件系统视图',
      '支持多个沙箱并发挂载读写，实现脚本、底稿、中间数据跨会话共享',
      '提供版本控制与审计留痕，保障文件资产高可靠持久化',
    ],
    techStack: ['S3 / MinIO', 'Mountpoint / JuiceFS', 'POSIX Sync'],
    isolationScope: '按项目 Prefix 隔离，项目内全沙箱共享',
    ioContract: {
      inputs: ['沙箱本地读写 I/O', '异步 Worker 输出文件'],
      outputs: ['项目内跨沙箱实时可见文件视图'],
    },
    scenarios: ['all', 'sandbox_mount', 'async_tool', 'isolation', 'ask_data'],
    rect: { x: 226, y: 710, w: 298, h: 102 },
    accent: 'emerald',
  },
  {
    id: 'structured_data',
    layer: 'storage_plane',
    title: '项目结构化数据资产',
    subtitle: '业务数据库 (PG/MySQL) · Parquet 分析集市',
    category: '结构化数据',
    summary: '存储项目导入的账套流水、凭证分录、ERP 数据库切片及列式 Parquet 文件，供 DuckDB 问数引擎与审计脚本直接高速查询。',
    responsibilities: [
      '沉淀标准化账表、科目余额及海量交易明细分片（Parquet 格式）',
      '支持 DuckDB 零拷贝列式扫描与结构化业务数据库联邦查询',
      '按审计项目独立分库或 Schema 隔离，严控只读/分析权限',
    ],
    techStack: ['Apache Parquet', 'PostgreSQL / MySQL', 'DuckDB Lake'],
    isolationScope: 'Project 专属数据集市与数据库视图',
    ioContract: {
      inputs: ['ETL 导入账套数据', '沙箱加工生成的 Parquet'],
      outputs: ['DuckDB 列式扫描流', 'SQL 查询结果'],
    },
    scenarios: ['all', 'ask_data', 'isolation'],
    rect: { x: 546, y: 710, w: 296, h: 102 },
    accent: 'blue',
  },
  {
    id: 'unstructured_data',
    layer: 'storage_plane',
    title: '非结构化文档与共享会话库',
    subtitle: '合同/PDF/扫描件 · 向量索引 · 共享会话内容',
    category: '非结构化与会话共享',
    summary: '集中保存项目内的各类非结构化审计资料（PDF 合同、发票影像、Word 报告）以及全部共享会话内容，供项目内所有成员与 Agent 检索引用。',
    responsibilities: [
      '存储与索引非结构化审计文档，支撑异步深度解析与多模态核验',
      '持久化项目内所有历史会话消息、推理结论与工具调用链路',
      '与 S3 云文件系统联动，为 Agent 提供完整的项目知识上下文',
    ],
    techStack: ['Object Store', 'Vector / Full-Text', 'Session DB'],
    isolationScope: '项目空间内共享，跨项目物理/逻辑隔离',
    ioContract: {
      inputs: ['上传文档/凭证', '中台归档的会话流'],
      outputs: ['文档原文与切片', '项目级共享会话记忆'],
    },
    scenarios: ['all', 'async_tool', 'isolation'],
    rect: { x: 874, y: 710, w: 292, h: 102 },
    accent: 'slate',
  },
];

export const ARCH_EDGES: ArchEdge[] = [
  {
    id: 'e_user_gw',
    from: 'audit_users',
    to: 'project_gateway',
    label: '会话请求',
    protocol: 'HTTPS / WSS',
    scenarios: ['all', 'sandbox_mount', 'ask_data', 'async_tool', 'isolation'],
    bidirectional: true,
    routeHint: 'horizontal',
  },
  {
    id: 'e_gw_proj',
    from: 'project_gateway',
    to: 'ctrl_project_mgr',
    label: '项目鉴权',
    protocol: 'RPC',
    scenarios: ['all', 'isolation'],
    routeHint: 'vertical',
  },
  {
    id: 'e_gw_sched',
    from: 'project_gateway',
    to: 'ctrl_session_scheduler',
    label: '分发新会话',
    protocol: 'Session Dispatch',
    scenarios: ['all', 'sandbox_mount', 'ask_data', 'async_tool'],
    routeHint: 'vertical',
  },
  {
    id: 'e_gw_shared_sess',
    from: 'project_gateway',
    to: 'ctrl_shared_session',
    label: '共享上下文',
    protocol: 'SSE / Query',
    scenarios: ['all', 'isolation'],
    bidirectional: true,
    routeHint: 'vertical',
  },
  {
    id: 'e_sched_sb1',
    from: 'ctrl_session_scheduler',
    to: 'sandbox_1',
    label: '拉起运行时 #1',
    protocol: '1 Session = 1 Runtime',
    scenarios: ['all', 'sandbox_mount', 'ask_data', 'async_tool'],
    routeHint: 'vertical',
  },
  {
    id: 'e_sched_sb2',
    from: 'ctrl_session_scheduler',
    to: 'sandbox_2',
    label: '拉起运行时 #2',
    protocol: '并发多框架',
    scenarios: ['all', 'sandbox_mount', 'isolation'],
    routeHint: 'vertical',
  },
  {
    id: 'e_proj_b_iso',
    from: 'ctrl_project_mgr',
    to: 'project_b_boundary',
    label: '隔离策略',
    protocol: 'Tenant Policy',
    scenarios: ['all', 'isolation'],
    dashed: true,
    routeHint: 'vertical',
  },
  {
    id: 'e_sb1_shared_sess',
    from: 'sandbox_1',
    to: 'ctrl_shared_session',
    label: '回写共享轨迹',
    protocol: 'Event Stream',
    scenarios: ['all', 'isolation', 'async_tool'],
    dashed: true,
    routeHint: 'vertical',
  },
  {
    id: 'e_sb1_s3',
    from: 'sandbox_1',
    to: 's3_cloud_fs',
    label: 'S3 同步挂载',
    protocol: 'S3FS Mount',
    scenarios: ['all', 'sandbox_mount', 'isolation', 'async_tool'],
    bidirectional: true,
    routeHint: 'mount',
  },
  {
    id: 'e_sb2_s3',
    from: 'sandbox_2',
    to: 's3_cloud_fs',
    label: '共享挂载文件',
    protocol: 'S3FS Mount',
    scenarios: ['all', 'sandbox_mount', 'isolation'],
    bidirectional: true,
    routeHint: 'mount',
  },
  {
    id: 'e_sb1_mcp',
    from: 'sandbox_1',
    to: 'mcp_gateway',
    label: '调用 MCP',
    protocol: 'MCP Protocol',
    scenarios: ['all', 'ask_data', 'async_tool', 'sandbox_mount'],
    bidirectional: true,
    routeHint: 'vertical',
  },
  {
    id: 'e_sb2_mcp',
    from: 'sandbox_2',
    to: 'mcp_gateway',
    label: '并发 MCP',
    protocol: 'MCP Protocol',
    scenarios: ['all', 'sandbox_mount'],
    routeHint: 'vertical',
  },
  {
    id: 'e_mcp_ask',
    from: 'mcp_gateway',
    to: 'scene_ask_data',
    label: '问数',
    protocol: 'SQL / Arrow',
    scenarios: ['all', 'ask_data'],
    bidirectional: true,
    routeHint: 'horizontal',
  },
  {
    id: 'e_mcp_async',
    from: 'mcp_gateway',
    to: 'scene_async_worker',
    label: '异步派发',
    protocol: 'Async Task ID',
    scenarios: ['all', 'async_tool'],
    routeHint: 'horizontal',
  },
  {
    id: 'e_async_broker',
    from: 'scene_async_worker',
    to: 'ctrl_async_broker',
    label: '进度回调',
    protocol: 'Status Callback',
    scenarios: ['all', 'async_tool'],
    bidirectional: true,
    dashed: true,
    routeHint: 'async',
  },
  {
    id: 'e_ask_struct',
    from: 'scene_ask_data',
    to: 'structured_data',
    label: 'DuckDB 查库',
    protocol: 'httpfs / SQL',
    scenarios: ['all', 'ask_data'],
    bidirectional: true,
    routeHint: 'vertical',
  },
  {
    id: 'e_ask_s3',
    from: 'scene_ask_data',
    to: 's3_cloud_fs',
    label: '读 Parquet',
    protocol: 'S3 Range Read',
    scenarios: ['all', 'ask_data'],
    routeHint: 'vertical',
  },
  {
    id: 'e_worker_s3',
    from: 'scene_async_worker',
    to: 's3_cloud_fs',
    label: '产物落盘 S3',
    protocol: 'S3 Write',
    scenarios: ['all', 'async_tool'],
    routeHint: 'vertical',
  },
  {
    id: 'e_worker_unstruct',
    from: 'scene_async_worker',
    to: 'unstructured_data',
    label: '文档读写',
    protocol: 'Doc & Session IO',
    scenarios: ['all', 'async_tool', 'isolation'],
    bidirectional: true,
    routeHint: 'vertical',
  },
  {
    id: 'e_shared_unstruct',
    from: 'ctrl_shared_session',
    to: 'unstructured_data',
    label: '持久化会话',
    protocol: 'Append Log',
    scenarios: ['all', 'isolation'],
    dashed: true,
    routeHint: 'vertical',
  },
];

export const SCENARIOS: ScenarioSpec[] = [
  {
    id: 'all',
    label: '全景架构总览',
    shortLabel: '全景架构',
    description:
      '完整展示 iAudit 从接入鉴权、中台管理面调度、按项目隔离的多框架 Agent 独立沙箱、S3 云文件系统同步挂载，到 MCP 问数与异步工具执行的全链路设计。',
    steps: [
      {
        stepNumber: 1,
        title: '项目空间路由与鉴权',
        detail: '用户会话绑定 Project ID 进入系统，中台校验项目成员身份与隔离策略。',
        nodeId: 'project_gateway',
      },
      {
        stepNumber: 2,
        title: '1 会话创建 1 Agent 运行时',
        detail: '调度器按需求启动 OpenCode / Pi / DeepSeekHarness 实例并置入独立沙箱。',
        nodeId: 'ctrl_session_scheduler',
      },
      {
        stepNumber: 3,
        title: 'S3 同步挂载与 MCP 调用',
        detail: '沙箱挂载同项目 S3 云文件系统实现文件共享，并通过 MCP 调用问数与异步工具。',
        nodeId: 's3_cloud_fs',
      },
    ],
  },
  {
    id: 'sandbox_mount',
    label: '会话创建与 S3 同步挂载',
    shortLabel: '沙箱与S3挂载',
    description:
      '每来一个新会话即由中台管理面拉起 1 个独立 Agent 沙箱（可选 OpenCode / Pi / DeepSeekHarness），沙箱本地工作目录双向同步挂载到项目专属 S3 云文件系统。',
    steps: [
      {
        stepNumber: 1,
        title: '会话触发运行时调度',
        detail: '新会话抵达中台调度器，动态分配独立容器沙箱与对应 Agent 框架。',
        nodeId: 'ctrl_session_scheduler',
      },
      {
        stepNumber: 2,
        title: '独立沙箱隔离执行',
        detail: '会话 A 与会话 B 运行在各自隔离的沙箱容器中，互不争抢进程与环境。',
        nodeId: 'sandbox_1',
      },
      {
        stepNumber: 3,
        title: 'S3 云文件系统同步挂载',
        detail: '所有同项目沙箱挂载同一 S3 前缀，实现脚本、表格、底稿等项目内文件实时共享。',
        nodeId: 's3_cloud_fs',
      },
    ],
  },
  {
    id: 'ask_data',
    label: '场景一：智能问数 (Parquet + DuckDB)',
    shortLabel: '场景1 · 问数',
    description:
      'Agent 通过 MCP 协议调用问数服务，使用 DuckDB 高速分析引擎直接读取 S3 挂载目录下的 Parquet 文件与项目结构化数据库，毫秒级返回多维审计查询结果。',
    steps: [
      {
        stepNumber: 1,
        title: 'Agent 发起 MCP 问数请求',
        detail: '沙箱内 Agent 将审计师的自然语言问题转化为标准 MCP 问数工具调用。',
        nodeId: 'mcp_gateway',
      },
      {
        stepNumber: 2,
        title: 'DuckDB 联邦查询执行',
        detail: '问数引擎启用 DuckDB 直接扫描列式 Parquet 并关联结构化业务库表。',
        nodeId: 'scene_ask_data',
      },
      {
        stepNumber: 3,
        title: '结构化数据与结果沉淀',
        detail: '查询直连项目隔离的 Parquet 数据集市，分析结果可保存至 S3 供团队共享。',
        nodeId: 'structured_data',
      },
    ],
  },
  {
    id: 'async_tool',
    label: '场景二：长耗时异步工具执行',
    shortLabel: '场景2 · 异步任务',
    description:
      '面对耗时较长的 AI 文档审阅、跨账套核查等工具调用，MCP 网关交由异步执行池签收 Task ID 并后台长时运行，完成后落盘 S3 并由中台异步编排中心通知会话。',
    steps: [
      {
        stepNumber: 1,
        title: 'MCP 派发异步工具任务',
        detail: 'Agent 触发长耗时工具，MCP 网关立即签发 Task ID 避免请求超时阻塞。',
        nodeId: 'mcp_gateway',
      },
      {
        stepNumber: 2,
        title: '异步 Worker 池长时运行',
        detail: '后台执行深度 AI 任务与大文档解析，读取非结构化资料并将产物写入 S3。',
        nodeId: 'scene_async_worker',
      },
      {
        stepNumber: 3,
        title: '中台编排回调与会话共享',
        detail: '异步任务中心追踪状态推进，完成后自动回写至项目共享会话并推送前端。',
        nodeId: 'ctrl_async_broker',
      },
    ],
  },
  {
    id: 'isolation',
    label: '项目隔离与内部分享机制',
    shortLabel: '项目隔离与共享',
    description:
      '不同审计项目（Project A vs Project B）在网关、沙箱、S3 路径、数据库与会话存储上严格隔离；同一项目内部则打通文件、结构化/非结构化数据与会话内容共享。',
    steps: [
      {
        stepNumber: 1,
        title: '跨项目强隔离边界',
        detail: '中台管理面为 Project A 与 Project B 签发互不相通的沙箱策略与 S3 前缀。',
        nodeId: 'project_b_boundary',
      },
      {
        stepNumber: 2,
        title: '项目内会话与文档共享',
        detail: '同项目多名审计师可检索团队共享会话历史、合同 PDF 与审计底稿。',
        nodeId: 'ctrl_shared_session',
      },
      {
        stepNumber: 3,
        title: '全模态数据统一共享底座',
        detail: '结构化库/Parquet 与非结构化文档均绑定项目空间，供项目内所有沙箱安全访问。',
        nodeId: 'unstructured_data',
      },
    ],
  },
];

export function getNodeById(nodeId: string): ArchNode | undefined {
  return ARCH_NODES.find((n) => n.id === nodeId);
}

export function getScenarioById(scenarioId: ScenarioId): ScenarioSpec {
  return SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];
}

export function getFrameworkById(frameworkId: FrameworkId): FrameworkSpec {
  return FRAMEWORKS.find((f) => f.id === frameworkId) ?? FRAMEWORKS[0];
}

export function isNodeActiveInScenario(node: ArchNode, scenarioId: ScenarioId): boolean {
  if (scenarioId === 'all') return true;
  return node.scenarios.includes(scenarioId);
}

export function isEdgeActiveInScenario(edge: ArchEdge, scenarioId: ScenarioId): boolean {
  if (scenarioId === 'all') return true;
  return edge.scenarios.includes(scenarioId);
}

export function getConnectedEdgeIds(nodeId: string): string[] {
  return ARCH_EDGES.filter((e) => e.from === nodeId || e.to === nodeId).map((e) => e.id);
}

export function computeEdgePath(
  fromNode: ArchNode,
  toNode: ArchNode,
  edgeId?: string
): {
  path: string;
  labelX: number;
  labelY: number;
  showLabel: boolean;
} {
  const fromCenterX = fromNode.rect.x + fromNode.rect.w / 2;
  const fromCenterY = fromNode.rect.y + fromNode.rect.h / 2;
  const toCenterX = toNode.rect.x + toNode.rect.w / 2;
  const toCenterY = toNode.rect.y + toNode.rect.h / 2;

  // Dedicated outer/gutter routing for cross-layer connections so connectors never slice across cards
  if (edgeId === 'e_async_broker') {
    const startX = fromNode.rect.x + fromNode.rect.w;
    const startY = fromCenterY;
    const endX = toNode.rect.x + toNode.rect.w;
    const endY = toCenterY;
    const gutterX = 1179;
    return {
      path: `M ${startX} ${startY} L ${gutterX} ${startY} L ${gutterX} ${endY} L ${endX} ${endY}`,
      labelX: gutterX - 34,
      labelY: 282,
      showLabel: true,
    };
  }

  if (edgeId === 'e_sb1_s3') {
    const startX = fromNode.rect.x;
    const startY = fromNode.rect.y + fromNode.rect.h - 24;
    const endX = toNode.rect.x;
    const endY = toCenterY;
    const gutterX = 213;
    return {
      path: `M ${startX} ${startY} L ${gutterX} ${startY} L ${gutterX} ${endY} L ${endX} ${endY}`,
      labelX: gutterX + 42,
      labelY: 525,
      showLabel: true,
    };
  }

  if (edgeId === 'e_sb2_s3') {
    const startX = fromNode.rect.x + 18;
    const startY = fromNode.rect.y + fromNode.rect.h;
    const endX = toNode.rect.x + toNode.rect.w - 30;
    const endY = toNode.rect.y;
    const gutterX = 530;
    const midY = 516;
    return {
      path: `M ${startX} ${startY} L ${startX} ${midY} L ${gutterX} ${midY} L ${gutterX} 682 L ${endX} 682 L ${endX} ${endY}`,
      labelX: gutterX,
      labelY: 676,
      showLabel: true,
    };
  }

  if (edgeId === 'e_worker_s3') {
    const startX = fromCenterX - 36;
    const startY = fromNode.rect.y + fromNode.rect.h;
    const endX = toNode.rect.x + toNode.rect.w - 14;
    const endY = toNode.rect.y;
    const busY = 678;
    return {
      path: `M ${startX} ${startY} L ${startX} ${busY} L ${endX} ${busY} L ${endX} ${endY}`,
      labelX: (startX + endX) / 2,
      labelY: busY - 6,
      showLabel: true,
    };
  }

  if (edgeId === 'e_ask_s3') {
    const startX = fromNode.rect.x + 34;
    const startY = fromNode.rect.y + fromNode.rect.h;
    const endX = toNode.rect.x + toNode.rect.w - 50;
    const endY = toNode.rect.y;
    const busY = 672;
    return {
      path: `M ${startX} ${startY} L ${startX} ${busY} L ${endX} ${busY} L ${endX} ${endY}`,
      labelX: 526,
      labelY: busY - 6,
      showLabel: true,
    };
  }

  if (edgeId === 'e_gw_proj' || edgeId === 'e_gw_sched' || edgeId === 'e_gw_shared_sess') {
    const startX =
      edgeId === 'e_gw_proj'
        ? fromNode.rect.x + 48
        : edgeId === 'e_gw_sched'
          ? fromNode.rect.x + 120
          : fromNode.rect.x + 220;
    const startY = fromNode.rect.y + fromNode.rect.h;
    const endX = toCenterX;
    const endY = toNode.rect.y;
    const busY = 126;
    return {
      path: `M ${startX} ${startY} L ${startX} ${busY} L ${endX} ${busY} L ${endX} ${endY}`,
      labelX: endX,
      labelY: busY + 12,
      showLabel: edgeId === 'e_gw_sched',
    };
  }

  if (edgeId === 'e_proj_b_iso') {
    const startX = fromNode.rect.x + 44;
    const startY = fromNode.rect.y + fromNode.rect.h;
    const endX = toCenterX + 20;
    const endY = toNode.rect.y;
    const busY = 282;
    return {
      path: `M ${startX} ${startY} L ${startX} ${busY} L ${endX} ${busY} L ${endX} ${endY}`,
      labelX: 830,
      labelY: busY - 6,
      showLabel: true,
    };
  }

  if (edgeId === 'e_sched_sb1' || edgeId === 'e_sched_sb2') {
    const startX = edgeId === 'e_sched_sb1' ? fromCenterX - 36 : fromCenterX + 36;
    const startY = fromNode.rect.y + fromNode.rect.h;
    const endX = edgeId === 'e_sched_sb1' ? toNode.rect.x + toNode.rect.w - 42 : toCenterX;
    const endY = toNode.rect.y;
    const busY = 288;
    return {
      path: `M ${startX} ${startY} L ${startX} ${busY} L ${endX} ${busY} L ${endX} ${endY}`,
      labelX: endX,
      labelY: busY + 14,
      showLabel: true,
    };
  }

  if (edgeId === 'e_sb1_shared_sess') {
    const startX = fromNode.rect.x + fromNode.rect.w - 24;
    const startY = fromNode.rect.y;
    const endX = toCenterX - 24;
    const endY = toNode.rect.y + toNode.rect.h;
    const midY = 296;
    return {
      path: `M ${startX} ${startY} L ${startX} ${midY} L ${endX} ${midY} L ${endX} ${endY}`,
      labelX: (startX + endX) / 2,
      labelY: midY - 4,
      showLabel: true,
    };
  }

  if (edgeId === 'e_mcp_async') {
    const startX = fromNode.rect.x + fromNode.rect.w / 2 + 40;
    const startY = fromNode.rect.y + fromNode.rect.h;
    const endX = toCenterX - 50;
    const endY = toNode.rect.y + toNode.rect.h;
    const busY = 666;
    return {
      path: `M ${startX} ${startY} L ${startX} ${busY} L ${endX} ${busY} L ${endX} ${endY}`,
      labelX: (startX + endX) / 2,
      labelY: busY - 6,
      showLabel: true,
    };
  }

  if (edgeId === 'e_shared_unstruct') {
    const startX = fromNode.rect.x + fromNode.rect.w - 18;
    const startY = fromNode.rect.y + fromNode.rect.h;
    const endX = toCenterX - 24;
    const endY = toNode.rect.y;
    const gutterX = 890;
    return {
      path: `M ${startX} ${startY} L ${startX} 280 L ${gutterX} 280 L ${gutterX} 682 L ${endX} 682 L ${endX} ${endY}`,
      labelX: gutterX,
      labelY: 525,
      showLabel: true,
    };
  }

  const sameRow = Math.abs(fromCenterY - toCenterY) < 40;
  if (sameRow) {
    const goingRight = toCenterX > fromCenterX;
    const startX = goingRight ? fromNode.rect.x + fromNode.rect.w : fromNode.rect.x;
    const endX = goingRight ? toNode.rect.x : toNode.rect.x + toNode.rect.w;
    const y = fromCenterY;
    return {
      path: `M ${startX} ${y} L ${endX} ${y}`,
      labelX: (startX + endX) / 2,
      labelY: y - 10,
      showLabel: Math.abs(endX - startX) >= 36,
    };
  }

  const goingDown = toCenterY > fromCenterY;
  const startY = goingDown ? fromNode.rect.y + fromNode.rect.h : fromNode.rect.y;
  const endY = goingDown ? toNode.rect.y : toNode.rect.y + toNode.rect.h;
  const startX = fromCenterX;
  const endX = toCenterX;
  const midY = (startY + endY) / 2;

  return {
    path: `M ${startX} ${startY} C ${startX} ${midY}, ${endX} ${midY}, ${endX} ${endY}`,
    labelX: (startX + endX) / 2,
    labelY: midY - 2,
    showLabel: true,
  };
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function buildExportableSvg(
  activeScenario: ScenarioId,
  activeFramework: FrameworkSpec
): string {
  const width = 1200;
  const height = 845;

  const accentPalette: Record<ArchNode['accent'], { fill: string; stroke: string; text: string }> = {
    slate: { fill: '#FFFFFF', stroke: '#CBD5E1', text: '#0F172A' },
    blue: { fill: '#F8FAFF', stroke: '#93C5FD', text: '#1E3A8A' },
    emerald: { fill: '#F4FBF7', stroke: '#6EE7B7', text: '#065F46' },
    amber: { fill: '#FFFBEB', stroke: '#FCD34D', text: '#92400E' },
    indigo: { fill: '#F5F7FF', stroke: '#A5B4FC', text: '#312E81' },
  };

  const layerSvg = LAYER_BANDS.map(
    (band) => `
    <g>
      <rect x="14" y="${band.y}" width="1172" height="${band.h}" rx="10" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1" />
      <text x="28" y="${band.y + 28}" font-size="13" font-weight="700" fill="#0F172A">${escapeXml(band.indexLabel)}. ${escapeXml(band.title)}</text>
      <text x="28" y="${band.y + 49}" font-size="11" fill="#64748B">${escapeXml(band.subtitle.slice(0, 26))}</text>
    </g>`
  ).join('\n');

  const projectContainerSvg = `
    <rect x="226" y="308" width="662" height="198" rx="10" fill="#ECFDF5" fill-opacity="0.45" stroke="#10B981" stroke-width="1.5" stroke-dasharray="6 4" />
    <text x="242" y="328" font-size="11" font-weight="700" fill="#065F46">Project A 独立审计项目空间（项目内共享文件 / 数据 / 会话 · 当前框架: ${escapeXml(activeFramework.name)}）</text>
    <rect x="896" y="308" width="270" height="198" rx="10" fill="#F1F5F9" fill-opacity="0.65" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="6 4" />
    <text x="910" y="328" font-size="11" font-weight="700" fill="#334155">Project B 隔离边界</text>
  `;

  const edgesSvg = ARCH_EDGES.map((edge) => {
    const fromNode = getNodeById(edge.from);
    const toNode = getNodeById(edge.to);
    if (!fromNode || !toNode) return '';
    const active = isEdgeActiveInScenario(edge, activeScenario);
    const { path } = computeEdgePath(fromNode, toNode, edge.id);
    const stroke = active ? '#2563EB' : '#CBD5E1';
    const opacity = active ? '0.9' : '0.35';
    return `<path d="${path}" fill="none" stroke="${stroke}" stroke-width="${active ? 1.8 : 1.1}" stroke-opacity="${opacity}" ${edge.dashed ? 'stroke-dasharray="5 4"' : ''} marker-end="url(#arrow-${active ? 'active' : 'muted'})" />`;
  }).join('\n');

  const nodesSvg = ARCH_NODES.map((node) => {
    const palette = accentPalette[node.accent];
    const active = isNodeActiveInScenario(node, activeScenario);
    const opacity = active ? '1' : '0.38';
    return `
    <g opacity="${opacity}">
      <rect x="${node.rect.x}" y="${node.rect.y}" width="${node.rect.w}" height="${node.rect.h}" rx="8" fill="${palette.fill}" stroke="${palette.stroke}" stroke-width="1.5" />
      <text x="${node.rect.x + 14}" y="${node.rect.y + 26}" font-size="13" font-weight="700" fill="${palette.text}">${escapeXml(node.title)}</text>
      <text x="${node.rect.x + 14}" y="${node.rect.y + 47}" font-size="11" fill="#475569">${escapeXml(node.subtitle.slice(0, 44))}</text>
      <text x="${node.rect.x + 14}" y="${node.rect.y + 68}" font-size="10" fill="#64748B">${escapeXml(node.techStack.slice(0, 3).join(' · '))}</text>
    </g>`;
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" style="font-family: 'Plus Jakarta Sans', 'Noto Sans SC', sans-serif; background: #FFFFFF;">
  <defs>
    <marker id="arrow-active" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563EB" />
    </marker>
    <marker id="arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#CBD5E1" />
    </marker>
  </defs>
  <rect width="${width}" height="${height}" fill="#FFFFFF" />
  ${layerSvg}
  ${projectContainerSvg}
  ${edgesSvg}
  ${nodesSvg}
</svg>`;
}
