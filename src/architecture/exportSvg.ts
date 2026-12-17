import {
  ARCH_EDGES,
  ARCH_NODES,
  FRAMEWORKS,
  LAYER_BANDS,
  SCENARIOS,
  computeEdgePath,
  type ArchEdge,
  type ArchNode,
  type FrameworkId,
  type FrameworkSpec,
  type ScenarioId,
  type ScenarioSpec,
} from './model';

export interface InteractiveSvgParams {
  layers: typeof LAYER_BANDS;
  frameworks: FrameworkSpec[];
  nodes: ArchNode[];
  edges: ArchEdge[];
  scenarios: ScenarioSpec[];
  activeScenario: ScenarioId;
  activeFramework: FrameworkId;
  selectedNodeId: string | null;
  computeEdgePathFn: typeof computeEdgePath;
}

export function renderInteractiveSvgDocument(params: InteractiveSvgParams): string {
  function escXml(value: unknown): string {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&apos;');
  }

  function escJsonForXml(data: unknown): string {
    return JSON.stringify(data)
      .replaceAll('<', '\\u003c')
      .replaceAll(']]>', ']]\\u003e');
  }

  function wrapLines(text: string, maxUnits: number, maxLines: number): string[] {
    const src = String(text || '').trim();
    if (!src) return [];
    const lines: string[] = [];
    let current = '';
    let units = 0;

    for (let i = 0; i < src.length; i += 1) {
      const ch = src[i];
      const chUnits = ch.charCodeAt(0) > 127 ? 2 : 1;
      if (units + chUnits > maxUnits && current.length > 0) {
        lines.push(current);
        if (lines.length >= maxLines) {
          const lastIdx = lines.length - 1;
          if (i < src.length && lines[lastIdx].length > 1) {
            lines[lastIdx] = `${lines[lastIdx].slice(0, -1)}…`;
          }
          return lines;
        }
        current = ch === ' ' ? '' : ch;
        units = ch === ' ' ? 0 : chUnits;
      } else {
        current += ch;
        units += chUnits;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  const width = 1200;
  const diagramOffsetY = 62;
  const detailY = 918;
  const height = 1044;

  const accentPalette: Record<
    ArchNode['accent'],
    { fill: string; stroke: string; selectedStroke: string; title: string }
  > = {
    slate: {
      fill: '#FFFFFF',
      stroke: '#CBD5E1',
      selectedStroke: '#0F172A',
      title: '#0F172A',
    },
    blue: {
      fill: '#F8FAFF',
      stroke: '#93C5FD',
      selectedStroke: '#2563EB',
      title: '#1E3A8A',
    },
    emerald: {
      fill: '#F4FBF7',
      stroke: '#6EE7B7',
      selectedStroke: '#059669',
      title: '#065F46',
    },
    amber: {
      fill: '#FFFDF5',
      stroke: '#FCD34D',
      selectedStroke: '#D97706',
      title: '#92400E',
    },
    indigo: {
      fill: '#F6F7FF',
      stroke: '#A5B4FC',
      selectedStroke: '#4F46E5',
      title: '#312E81',
    },
  };

  const scenarioTabWidths: Record<string, number> = {
    all: 84,
    sandbox_mount: 112,
    ask_data: 102,
    async_tool: 122,
    isolation: 118,
  };

  let tabCursorX = 18;
  const scenarioTabsSvg = params.scenarios
    .map((sc) => {
      const w = scenarioTabWidths[sc.id] ?? 108;
      const x = tabCursorX;
      tabCursorX += w + 6;
      const active = sc.id === params.activeScenario;
      return `<g data-scenario-tab="${escXml(sc.id)}" class="svg-btn" role="tab" tabindex="0" aria-selected="${active}">
        <rect data-role="tab-bg" x="${x}" y="19" width="${w}" height="28" rx="6" fill="${active ? '#FFFFFF' : '#E2E8F0'}" stroke="${active ? '#CBD5E1' : 'transparent'}" stroke-width="1" />
        <text data-role="tab-text" x="${x + w / 2}" y="37" text-anchor="middle" font-size="11.5" font-weight="${active ? '700' : '500'}" fill="${active ? '#0F172A' : '#475569'}">${escXml(sc.shortLabel)}</text>
      </g>`;
    })
    .join('\n');

  const fwWidths: Record<string, number> = {
    opencode: 86,
    pi: 46,
    deepseekharness: 134,
  };
  let fwCursorX = 900;
  const fwButtonsSvg = params.frameworks
    .map((fw) => {
      const w = fwWidths[fw.id] ?? 90;
      const x = fwCursorX;
      fwCursorX += w + 6;
      const active = fw.id === params.activeFramework;
      return `<g data-framework-btn="${escXml(fw.id)}" class="svg-btn" role="button" tabindex="0" aria-pressed="${active}">
        <rect data-role="fw-bg" x="${x}" y="19" width="${w}" height="28" rx="6" fill="${active ? '#0F172A' : '#FFFFFF'}" stroke="${active ? '#0F172A' : '#CBD5E1'}" stroke-width="1" />
        <text data-role="fw-text" x="${x + w / 2}" y="37" text-anchor="middle" font-size="11" font-family="'JetBrains Mono', ui-monospace, monospace" font-weight="${active ? '700' : '500'}" fill="${active ? '#FFFFFF' : '#334155'}">${escXml(fw.name)}</text>
      </g>`;
    })
    .join('\n');

  const toolbarSvg = `
    <g>
      <rect x="14" y="12" width="1172" height="42" rx="9" fill="#F1F5F9" stroke="#E2E8F0" stroke-width="1" />
      ${scenarioTabsSvg}
      <text x="890" y="37" text-anchor="end" font-size="11.5" font-weight="600" fill="#64748B">沙箱运行时框架：</text>
      ${fwButtonsSvg}
    </g>
  `;

  const layerSvg = params.layers
    .map((band) => {
      const subLines = wrapLines(band.subtitle, 28, 2);
      const subTspans = subLines
        .map(
          (line, idx) =>
            `<tspan x="28" dy="${idx === 0 ? 0 : 16}">${escXml(line)}</tspan>`
        )
        .join('');
      return `
    <g>
      <rect x="14" y="${band.y}" width="1172" height="${band.h}" rx="10" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1" />
      <text x="28" y="${band.y + 28}" font-size="12.5" font-weight="700" fill="#0F172A">${escXml(band.indexLabel)}. ${escXml(band.title)}</text>
      <text x="28" y="${band.y + 49}" font-size="10.8" fill="#64748B">${subTspans}</text>
    </g>`;
    })
    .join('\n');

  const activeFwObj =
    params.frameworks.find((f) => f.id === params.activeFramework) ?? params.frameworks[0];

  const projectContainerSvg = `
    <rect x="226" y="308" width="662" height="198" rx="10" fill="#ECFDF5" fill-opacity="0.5" stroke="#10B981" stroke-width="1.5" stroke-dasharray="6 4" />
    <text data-role="project-a-title" x="242" y="328" font-size="11.5" font-weight="700" fill="#065F46">Project A 独立审计项目空间（框架：${escXml(activeFwObj.name)}）</text>
    <rect x="898" y="308" width="268" height="198" rx="10" fill="#F1F5F9" fill-opacity="0.75" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="6 4" />
    <text x="912" y="328" font-size="11.5" font-weight="700" fill="#334155">Project B 强隔离边界（零共享）</text>
  `;

  const nodeMap = new Map<string, ArchNode>();
  for (const n of params.nodes) nodeMap.set(n.id, n);

  const selectedConnectedEdgeIds = params.selectedNodeId
    ? new Set(
        params.edges
          .filter((e) => e.from === params.selectedNodeId || e.to === params.selectedNodeId)
          .map((e) => e.id)
      )
    : null;

  const edgesSvg = params.edges
    .map((edge) => {
      const fromNode = nodeMap.get(edge.from);
      const toNode = nodeMap.get(edge.to);
      if (!fromNode || !toNode) return '';

      const activeByScenario =
        params.activeScenario === 'all' || edge.scenarios.includes(params.activeScenario);
      const highlightedBySelection = selectedConnectedEdgeIds
        ? selectedConnectedEdgeIds.has(edge.id)
        : activeByScenario;
      const isFocused = activeByScenario && highlightedBySelection;

      const geom = params.computeEdgePathFn(fromNode, toNode, edge.id);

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

      const showAnimatedFlow = isFocused && params.activeScenario !== 'all' && !edge.dashed;
      const labelWidth = Math.max(58, edge.label.length * 10 + 16);
      const showLabelNow = isFocused && params.activeScenario !== 'all' && geom.showLabel;

      return `<g data-edge-id="${escXml(edge.id)}" opacity="${isFocused ? '0.95' : '0.28'}">
        <path data-role="edge-path" d="${geom.path}" fill="none" stroke="${stroke}" stroke-width="${isFocused ? '1.85' : '1.15'}" ${edge.dashed ? 'stroke-dasharray="5 4"' : ''} marker-end="${marker}" ${showAnimatedFlow ? 'class="flow-dash-animated"' : ''} />
        ${
          geom.showLabel
            ? `<g data-role="edge-label" visibility="${showLabelNow ? 'visible' : 'hidden'}">
                <rect x="${geom.labelX - labelWidth / 2}" y="${geom.labelY - 9}" width="${labelWidth}" height="16" rx="4" fill="#FFFFFF" fill-opacity="0.96" stroke="#CBD5E1" stroke-width="0.75" />
                <text x="${geom.labelX}" y="${geom.labelY + 2}" text-anchor="middle" font-size="9.5" font-weight="600" fill="#1E293B">${escXml(edge.label)}</text>
              </g>`
            : ''
        }
      </g>`;
    })
    .join('\n');

  const nodesSvg = params.nodes
    .map((node) => {
      const palette = accentPalette[node.accent];
      const active =
        params.activeScenario === 'all' || node.scenarios.includes(params.activeScenario);
      const isSelected = params.selectedNodeId === node.id;
      const isSandbox = node.id === 'sandbox_1' || node.id === 'sandbox_2';

      const subtitleRaw =
        isSandbox && node.id === 'sandbox_1'
          ? '1 会话 = 1 Agent 运行时 · 独立容器隔离'
          : node.subtitle;
      const maxSubUnits = Math.max(24, Math.floor((node.rect.w - 28) / 5.7));
      const subLines = wrapLines(subtitleRaw, maxSubUnits, 2);
      const subTspans = subLines
        .map(
          (line, idx) =>
            `<tspan x="${node.rect.x + 14}" dy="${idx === 0 ? 0 : 14}">${escXml(line)}</tspan>`
        )
        .join('');

      let bottomSvg = '';
      if (isSandbox) {
        const chipWidths: Record<string, number> = {
          opencode: 62,
          pi: 24,
          deepseekharness: 102,
        };
        let chipX = node.rect.x + 14;
        const chipY = node.rect.y + 62;
        const chipsSvg = params.frameworks
          .map((fw) => {
            const cw = chipWidths[fw.id] ?? 60;
            const cx = chipX;
            chipX += cw + 5;
            const highlighted =
              node.id === 'sandbox_1' ? fw.id === params.activeFramework : fw.id === 'pi';
            return `<g data-sandbox-chip="${escXml(node.id)}:${escXml(fw.id)}">
              <rect data-role="chip-bg" x="${cx}" y="${chipY}" width="${cw}" height="19" rx="4" fill="${highlighted ? '#064E3B' : '#FFFFFF'}" stroke="${highlighted ? '#064E3B' : '#A7F3D0'}" stroke-width="1" />
              <text data-role="chip-text" x="${cx + cw / 2}" y="${chipY + 13}" text-anchor="middle" font-size="9.5" font-family="'JetBrains Mono', ui-monospace, monospace" font-weight="${highlighted ? '700' : '500'}" fill="${highlighted ? '#FFFFFF' : '#475569'}">${escXml(fw.name)}</text>
            </g>`;
          })
          .join('');

        bottomSvg = `
          ${chipsSvg}
          <line x1="${node.rect.x + 14}" y1="${node.rect.y + 90}" x2="${node.rect.x + node.rect.w - 14}" y2="${node.rect.y + 90}" stroke="#A7F3D0" stroke-opacity="0.7" stroke-width="1" />
          <text x="${node.rect.x + 14}" y="${node.rect.y + 106}" font-size="10" font-family="'JetBrains Mono', ui-monospace, monospace" fill="#064E3B">/workspace/project</text>
          <text x="${node.rect.x + node.rect.w - 14}" y="${node.rect.y + 106}" text-anchor="end" font-size="10" font-family="'JetBrains Mono', ui-monospace, monospace" fill="#64748B">S3 同步挂载</text>
        `;
      } else {
        const techText = wrapLines(node.techStack.slice(0, 3).join(' · '), maxSubUnits + 4, 1)[0] ?? '';
        bottomSvg = `<text x="${node.rect.x + 14}" y="${node.rect.y + node.rect.h - 13}" font-size="10" font-family="'JetBrains Mono', ui-monospace, monospace" fill="#64748B">${escXml(techText)}</text>`;
      }

      return `
    <g data-node-id="${escXml(node.id)}" class="svg-node" opacity="${active ? '1' : '0.36'}" role="button" tabindex="0">
      <rect data-role="card-bg" x="${node.rect.x}" y="${node.rect.y}" width="${node.rect.w}" height="${node.rect.h}" rx="8" fill="${isSelected ? '#FFFFFF' : palette.fill}" stroke="${isSelected ? palette.selectedStroke : palette.stroke}" stroke-width="${isSelected ? '2.4' : '1.4'}" />
      <text x="${node.rect.x + 14}" y="${node.rect.y + 24}" font-size="12.5" font-weight="700" fill="${palette.title}">${escXml(node.title)}</text>
      <text x="${node.rect.x + 14}" y="${node.rect.y + 42}" font-size="10.8" fill="#475569">${subTspans}</text>
      ${bottomSvg}
    </g>`;
    })
    .join('\n');

  const activeScenarioObj =
    params.scenarios.find((s) => s.id === params.activeScenario) ?? params.scenarios[0];
  const selectedNodeObj = params.selectedNodeId ? nodeMap.get(params.selectedNodeId) ?? null : null;

  const initialDetailEyebrow = selectedNodeObj
    ? `${selectedNodeObj.category} · ${selectedNodeObj.isolationScope}`
    : `当前场景链路 · ${activeScenarioObj.shortLabel}（框架：${activeFwObj.name}）`;
  const initialDetailTitle = selectedNodeObj ? selectedNodeObj.title : activeScenarioObj.label;
  const initialDetailLine1 = selectedNodeObj
    ? wrapLines(selectedNodeObj.summary, 132, 1)[0] ?? ''
    : wrapLines(activeScenarioObj.description, 132, 1)[0] ?? '';
  const initialDetailLine2 = selectedNodeObj
    ? wrapLines(
        `输入: ${selectedNodeObj.ioContract.inputs.join(' / ')}  |  输出: ${selectedNodeObj.ioContract.outputs.join(' / ')}`,
        140,
        1
      )[0] ?? ''
    : wrapLines(
        activeScenarioObj.steps.map((s) => `0${s.stepNumber}.${s.title}`).join('   →   '),
        140,
        1
      )[0] ?? '';
  const initialDetailLine3 = selectedNodeObj
    ? wrapLines(`技术栈: ${selectedNodeObj.techStack.join(' · ')}`, 140, 1)[0] ?? ''
    : wrapLines(
        `框架入口: ${activeFwObj.sandboxEntry}  ·  提示：点击任意架构节点可查看职责边界与输入输出规约`,
        142,
        1
      )[0] ?? '';

  const detailPanelSvg = `
    <g data-role="detail-panel">
      <rect x="14" y="${detailY}" width="1172" height="112" rx="10" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1" />
      <text data-role="detail-eyebrow" x="32" y="${detailY + 24}" font-size="11" font-weight="600" fill="#2563EB">${escXml(initialDetailEyebrow)}</text>
      <text data-role="detail-title" x="32" y="${detailY + 46}" font-size="15" font-weight="700" fill="#0F172A">${escXml(initialDetailTitle)}</text>
      <g data-clear-node="1" class="svg-btn" visibility="${selectedNodeObj ? 'visible' : 'hidden'}" role="button" tabindex="0">
        <rect x="1062" y="${detailY + 18}" width="104" height="28" rx="6" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1" />
        <text x="1114" y="${detailY + 36}" text-anchor="middle" font-size="11" font-weight="600" fill="#334155">返回场景总览</text>
      </g>
      <text data-role="detail-line1" x="32" y="${detailY + 68}" font-size="11.5" fill="#334155">${escXml(initialDetailLine1)}</text>
      <text data-role="detail-line2" x="32" y="${detailY + 86}" font-size="11" fill="#475569">${escXml(initialDetailLine2)}</text>
      <text data-role="detail-line3" x="32" y="${detailY + 102}" font-size="10.5" font-family="'JetBrains Mono', ui-monospace, monospace" fill="#64748B">${escXml(initialDetailLine3)}</text>
    </g>
  `;

  const runtimePayload = {
    frameworks: params.frameworks,
    nodes: params.nodes,
    edges: params.edges,
    scenarios: params.scenarios,
    accentPalette,
    state: {
      scenarioId: params.activeScenario,
      frameworkId: params.activeFramework,
      selectedNodeId: params.selectedNodeId,
    },
  };

  const svgScript = `
(function () {
  var DATA = ${escJsonForXml(runtimePayload)};
  var state = {
    scenarioId: DATA.state.scenarioId || 'all',
    frameworkId: DATA.state.frameworkId || 'opencode',
    selectedNodeId: DATA.state.selectedNodeId || null
  };

  var nodeMap = {};
  for (var i = 0; i < DATA.nodes.length; i++) {
    nodeMap[DATA.nodes[i].id] = DATA.nodes[i];
  }
  var scenarioMap = {};
  for (var j = 0; j < DATA.scenarios.length; j++) {
    scenarioMap[DATA.scenarios[j].id] = DATA.scenarios[j];
  }
  var fwMap = {};
  for (var k = 0; k < DATA.frameworks.length; k++) {
    fwMap[DATA.frameworks[k].id] = DATA.frameworks[k];
  }

  function wrapLines(text, maxUnits, maxLines) {
    var src = String(text || '').trim();
    if (!src) return [];
    var lines = [];
    var current = '';
    var units = 0;
    for (var i = 0; i < src.length; i++) {
      var ch = src.charAt(i);
      var chUnits = ch.charCodeAt(0) > 127 ? 2 : 1;
      if (units + chUnits > maxUnits && current.length > 0) {
        lines.push(current);
        if (lines.length >= maxLines) {
          var lastIdx = lines.length - 1;
          if (i < src.length && lines[lastIdx].length > 1) {
            lines[lastIdx] = lines[lastIdx].slice(0, -1) + '…';
          }
          return lines;
        }
        current = ch === ' ' ? '' : ch;
        units = ch === ' ' ? 0 : chUnits;
      } else {
        current += ch;
        units += chUnits;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function isNodeActive(node, scenarioId) {
    return scenarioId === 'all' || node.scenarios.indexOf(scenarioId) !== -1;
  }

  function isEdgeActive(edge, scenarioId) {
    return scenarioId === 'all' || edge.scenarios.indexOf(scenarioId) !== -1;
  }

  function syncSvgView() {
    var root = document.documentElement;
    var activeFw = fwMap[state.frameworkId] || DATA.frameworks[0];
    var activeScenario = scenarioMap[state.scenarioId] || DATA.scenarios[0];
    var selectedNode = state.selectedNodeId ? nodeMap[state.selectedNodeId] : null;

    // 1. Update 5 scenario tabs
    var tabs = root.querySelectorAll('[data-scenario-tab]');
    for (var t = 0; t < tabs.length; t++) {
      var tab = tabs[t];
      var sid = tab.getAttribute('data-scenario-tab');
      var isActiveTab = sid === state.scenarioId;
      tab.setAttribute('aria-selected', String(isActiveTab));
      var tBg = tab.querySelector('[data-role="tab-bg"]');
      var tText = tab.querySelector('[data-role="tab-text"]');
      if (tBg) {
        tBg.setAttribute('fill', isActiveTab ? '#FFFFFF' : '#E2E8F0');
        tBg.setAttribute('stroke', isActiveTab ? '#CBD5E1' : 'transparent');
      }
      if (tText) {
        tText.setAttribute('font-weight', isActiveTab ? '700' : '500');
        tText.setAttribute('fill', isActiveTab ? '#0F172A' : '#475569');
      }
    }

    // 2. Update 3 framework toggle buttons + Project A title + Sandbox #1 chips
    var fwBtns = root.querySelectorAll('[data-framework-btn]');
    for (var f = 0; f < fwBtns.length; f++) {
      var fBtn = fwBtns[f];
      var fid = fBtn.getAttribute('data-framework-btn');
      var isActiveFw = fid === state.frameworkId;
      fBtn.setAttribute('aria-pressed', String(isActiveFw));
      var fBg = fBtn.querySelector('[data-role="fw-bg"]');
      var fText = fBtn.querySelector('[data-role="fw-text"]');
      if (fBg) {
        fBg.setAttribute('fill', isActiveFw ? '#0F172A' : '#FFFFFF');
        fBg.setAttribute('stroke', isActiveFw ? '#0F172A' : '#CBD5E1');
      }
      if (fText) {
        fText.setAttribute('font-weight', isActiveFw ? '700' : '500');
        fText.setAttribute('fill', isActiveFw ? '#FFFFFF' : '#334155');
      }
    }

    var projTitle = root.querySelector('[data-role="project-a-title"]');
    if (projTitle) {
      projTitle.textContent = 'Project A 独立审计项目空间（框架：' + activeFw.name + '）';
    }

    var sbChips = root.querySelectorAll('[data-sandbox-chip]');
    for (var c = 0; c < sbChips.length; c++) {
      var chip = sbChips[c];
      var parts = (chip.getAttribute('data-sandbox-chip') || '').split(':');
      var sbId = parts[0];
      var chipFwId = parts[1];
      var highlighted = sbId === 'sandbox_1' ? (chipFwId === state.frameworkId) : (chipFwId === 'pi');
      var cBg = chip.querySelector('[data-role="chip-bg"]');
      var cText = chip.querySelector('[data-role="chip-text"]');
      if (cBg) {
        cBg.setAttribute('fill', highlighted ? '#064E3B' : '#FFFFFF');
        cBg.setAttribute('stroke', highlighted ? '#064E3B' : '#A7F3D0');
      }
      if (cText) {
        cText.setAttribute('font-weight', highlighted ? '700' : '500');
        cText.setAttribute('fill', highlighted ? '#FFFFFF' : '#475569');
      }
    }

    // 3. Update architecture nodes active/dimmed visibility & selection border
    var connectedSet = null;
    if (selectedNode) {
      connectedSet = {};
      for (var eIdx = 0; eIdx < DATA.edges.length; eIdx++) {
        var ed = DATA.edges[eIdx];
        if (ed.from === selectedNode.id || ed.to === selectedNode.id) {
          connectedSet[ed.id] = true;
        }
      }
    }

    var nodeEls = root.querySelectorAll('[data-node-id]');
    for (var n = 0; n < nodeEls.length; n++) {
      var nEl = nodeEls[n];
      var nid = nEl.getAttribute('data-node-id');
      var nodeSpec = nodeMap[nid];
      if (!nodeSpec) continue;
      var activeNode = isNodeActive(nodeSpec, state.scenarioId);
      var selected = state.selectedNodeId === nid;
      var pal = DATA.accentPalette[nodeSpec.accent] || DATA.accentPalette.slate;
      nEl.setAttribute('opacity', activeNode ? '1' : '0.36');
      var cardBg = nEl.querySelector('[data-role="card-bg"]');
      if (cardBg) {
        cardBg.setAttribute('fill', selected ? '#FFFFFF' : pal.fill);
        cardBg.setAttribute('stroke', selected ? pal.selectedStroke : pal.stroke);
        cardBg.setAttribute('stroke-width', selected ? '2.4' : '1.4');
      }
    }

    // 4. Update edges active/dimmed visibility, markers, animation & labels
    var edgeEls = root.querySelectorAll('[data-edge-id]');
    for (var m = 0; m < edgeEls.length; m++) {
      var eEl = edgeEls[m];
      var eid = eEl.getAttribute('data-edge-id');
      var edgeSpec = null;
      for (var x = 0; x < DATA.edges.length; x++) {
        if (DATA.edges[x].id === eid) {
          edgeSpec = DATA.edges[x];
          break;
        }
      }
      if (!edgeSpec) continue;
      var activeByScenario = isEdgeActive(edgeSpec, state.scenarioId);
      var highlightedBySelection = connectedSet ? !!connectedSet[eid] : activeByScenario;
      var isFocused = activeByScenario && highlightedBySelection;

      var stroke = '#CBD5E1';
      var marker = 'url(#arrow-muted)';
      if (isFocused) {
        if (edgeSpec.routeHint === 'mount') {
          stroke = '#059669';
          marker = 'url(#arrow-emerald)';
        } else if (edgeSpec.routeHint === 'async') {
          stroke = '#D97706';
          marker = 'url(#arrow-amber)';
        } else {
          stroke = '#2563EB';
          marker = 'url(#arrow-primary)';
        }
      }

      eEl.setAttribute('opacity', isFocused ? '0.95' : '0.28');
      var pEl = eEl.querySelector('[data-role="edge-path"]');
      if (pEl) {
        pEl.setAttribute('stroke', stroke);
        pEl.setAttribute('stroke-width', isFocused ? '1.85' : '1.15');
        pEl.setAttribute('marker-end', marker);
        var showAnim = isFocused && state.scenarioId !== 'all' && !edgeSpec.dashed;
        if (showAnim) {
          pEl.setAttribute('class', 'flow-dash-animated');
        } else {
          pEl.removeAttribute('class');
        }
      }
      var lEl = eEl.querySelector('[data-role="edge-label"]');
      if (lEl) {
        lEl.setAttribute('visibility', (isFocused && state.scenarioId !== 'all') ? 'visible' : 'hidden');
      }
    }

    // 5. Update bottom inspector strip
    var eyebrowEl = root.querySelector('[data-role="detail-eyebrow"]');
    var titleEl = root.querySelector('[data-role="detail-title"]');
    var line1El = root.querySelector('[data-role="detail-line1"]');
    var line2El = root.querySelector('[data-role="detail-line2"]');
    var line3El = root.querySelector('[data-role="detail-line3"]');
    var clearBtn = root.querySelector('[data-clear-node]');

    if (selectedNode) {
      if (eyebrowEl) eyebrowEl.textContent = selectedNode.category + ' · ' + selectedNode.isolationScope;
      if (titleEl) titleEl.textContent = selectedNode.title;
      if (line1El) line1El.textContent = wrapLines(selectedNode.summary, 132, 1)[0] || '';
      if (line2El) {
        line2El.textContent = wrapLines(
          '输入: ' + selectedNode.ioContract.inputs.join(' / ') + '  |  输出: ' + selectedNode.ioContract.outputs.join(' / '),
          140,
          1
        )[0] || '';
      }
      if (line3El) {
        line3El.textContent = wrapLines('技术栈: ' + selectedNode.techStack.join(' · '), 140, 1)[0] || '';
      }
      if (clearBtn) clearBtn.setAttribute('visibility', 'visible');
    } else {
      if (eyebrowEl) eyebrowEl.textContent = '当前场景链路 · ' + activeScenario.shortLabel + '（框架：' + activeFw.name + '）';
      if (titleEl) titleEl.textContent = activeScenario.label;
      if (line1El) line1El.textContent = wrapLines(activeScenario.description, 132, 1)[0] || '';
      if (line2El) {
        var stepStr = activeScenario.steps.map(function (s) {
          return '0' + s.stepNumber + '.' + s.title;
        }).join('   →   ');
        line2El.textContent = wrapLines(stepStr, 140, 1)[0] || '';
      }
      if (line3El) {
        line3El.textContent = wrapLines(
          '框架入口: ' + activeFw.sandboxEntry + '  ·  提示：点击任意架构节点可查看职责边界与输入输出规约',
          142,
          1
        )[0] || '';
      }
      if (clearBtn) clearBtn.setAttribute('visibility', 'hidden');
    }
  }

  function handleActivate(target) {
    if (!target || !target.closest) return;
    var tabEl = target.closest('[data-scenario-tab]');
    if (tabEl) {
      state.scenarioId = tabEl.getAttribute('data-scenario-tab') || 'all';
      state.selectedNodeId = null;
      syncSvgView();
      return;
    }
    var fwEl = target.closest('[data-framework-btn]');
    if (fwEl) {
      state.frameworkId = fwEl.getAttribute('data-framework-btn') || 'opencode';
      syncSvgView();
      return;
    }
    var clearEl = target.closest('[data-clear-node]');
    if (clearEl) {
      state.selectedNodeId = null;
      syncSvgView();
      return;
    }
    var nodeEl = target.closest('[data-node-id]');
    if (nodeEl) {
      var nid = nodeEl.getAttribute('data-node-id');
      state.selectedNodeId = state.selectedNodeId === nid ? null : nid;
      syncSvgView();
    }
  }

  document.documentElement.addEventListener('click', function (evt) {
    handleActivate(evt.target);
  });

  document.documentElement.addEventListener('keydown', function (evt) {
    if (evt.key === 'Enter' || evt.key === ' ') {
      var t = evt.target;
      if (t && t.closest && t.closest('[data-scenario-tab], [data-framework-btn], [data-clear-node], [data-node-id]')) {
        evt.preventDefault();
        handleActivate(t);
      }
    }
  });
})();
`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" style="font-family: 'Plus Jakarta Sans', 'Noto Sans SC', -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif; background: #F8FAFC;">
  <defs>
    <marker id="arrow-primary" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563EB" />
    </marker>
    <marker id="arrow-emerald" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#059669" />
    </marker>
    <marker id="arrow-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#D97706" />
    </marker>
    <marker id="arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#CBD5E1" />
    </marker>
  </defs>
  <style type="text/css"><![CDATA[
    .svg-btn, .svg-node { cursor: pointer; }
    .svg-node:hover [data-role="card-bg"] { stroke-width: 2; }
    .svg-btn:focus, .svg-node:focus { outline: none; }
    @media (prefers-reduced-motion: no-preference) {
      .flow-dash-animated {
        stroke-dasharray: 6 6;
        animation: svgFlowDash 1.4s linear infinite;
      }
    }
    @keyframes svgFlowDash {
      to { stroke-dashoffset: -24; }
    }
  ]]></style>
  <rect width="${width}" height="${height}" fill="#F8FAFC" />
  ${toolbarSvg}
  <g transform="translate(0, ${diagramOffsetY})">
    ${layerSvg}
    ${projectContainerSvg}
    ${edgesSvg}
    ${nodesSvg}
  </g>
  ${detailPanelSvg}
  <script type="application/ecmascript"><![CDATA[${svgScript}]]><${'/'}script>
</svg>`;
}

export function buildExportableSvg(
  activeScenario: ScenarioId,
  activeFramework: FrameworkSpec,
  selectedNodeId: string | null = null
): string {
  return renderInteractiveSvgDocument({
    layers: LAYER_BANDS,
    frameworks: FRAMEWORKS,
    nodes: ARCH_NODES,
    edges: ARCH_EDGES,
    scenarios: SCENARIOS,
    activeScenario,
    activeFramework: activeFramework.id,
    selectedNodeId,
    computeEdgePathFn: computeEdgePath,
  });
}
