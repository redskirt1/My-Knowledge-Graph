const API_URL = "/api/data";

const promptTemplate = `请你把我提供的知识点拆分成一棵可学习的分层知识树。

要求：
1. 输出必须是 JSON，不要输出 Markdown，不要输出解释。
2. JSON 根节点必须包含 title、description、status、children。
3. status 统一先填 "not_started"。
4. children 是数组，每个子节点结构与父节点一致。
5. 层级通常控制在 3~5 层。
6. 每层尽量做到从宏观到具体，不要遗漏关键基础知识。
7. 如果输入本身就是目录，请先整理重复项，再重建合理层级。

JSON 结构示例：
{
  "title": "机器学习",
  "description": "用于系统梳理机器学习的核心知识体系",
  "status": "not_started",
  "children": [
    {
      "title": "数学基础",
      "description": "支撑机器学习理解与推导的基础",
      "status": "not_started",
      "children": [
        {
          "title": "线性代数",
          "description": "向量、矩阵、特征值等",
          "status": "not_started",
          "children": []
        }
      ]
    }
  ]
}

我的输入内容如下：
{{INPUT}}`;

const statusMeta = {
  not_started: { label: "未学习", className: "not_started" },
  learning: { label: "学习中", className: "learning" },
  mastered: { label: "已学完", className: "mastered" },
};

const sampleData = {
  trees: [
    {
      id: crypto.randomUUID(),
      title: "前端工程知识图谱",
      description: "从基础语言到工程化与体验设计的完整学习路径。",
      status: "learning",
      children: [
        {
          id: crypto.randomUUID(),
          title: "HTML 与语义化",
          description: "理解结构、表单、可访问性与 SEO 基础。",
          status: "mastered",
          children: [
            {
              id: crypto.randomUUID(),
              title: "表单与校验",
              description: "输入组件、原生校验、交互反馈。",
              status: "mastered",
              children: [],
            },
            {
              id: crypto.randomUUID(),
              title: "可访问性",
              description: "ARIA、语义标签、键盘导航。",
              status: "learning",
              children: [],
            },
          ],
        },
        {
          id: crypto.randomUUID(),
          title: "JavaScript",
          description: "语言基础、异步、模块化与浏览器运行机制。",
          status: "learning",
          children: [
            {
              id: crypto.randomUUID(),
              title: "语言核心",
              description: "作用域、闭包、原型链、this。",
              status: "learning",
              children: [],
            },
            {
              id: crypto.randomUUID(),
              title: "异步编程",
              description: "Promise、async/await、事件循环。",
              status: "not_started",
              children: [],
            },
          ],
        },
        {
          id: crypto.randomUUID(),
          title: "工程化",
          description: "构建、包管理、测试、CI/CD 与部署。",
          status: "not_started",
          children: [
            {
              id: crypto.randomUUID(),
              title: "构建工具",
              description: "Vite、Webpack、打包与模块分析。",
              status: "not_started",
              children: [],
            },
            {
              id: crypto.randomUUID(),
              title: "自动化测试",
              description: "单元测试、集成测试、端到端测试。",
              status: "not_started",
              children: [],
            },
          ],
        },
      ],
    },
  ],
};

const els = {
  treeSelect: document.querySelector("#tree-select"),
  createTreeBtn: document.querySelector("#create-tree-btn"),
  statNotStarted: document.querySelector("#stat-not-started"),
  statLearning: document.querySelector("#stat-learning"),
  statMastered: document.querySelector("#stat-mastered"),
  nodeEmpty: document.querySelector("#node-empty-state"),
  nodeForm: document.querySelector("#node-form"),
  nodeTitle: document.querySelector("#node-title"),
  nodeDescription: document.querySelector("#node-description"),
  nodeStatus: document.querySelector("#node-status"),
  nodeStatusHint: document.querySelector("#node-status-hint"),
  enterNodeBtn: document.querySelector("#enter-node-btn"),
  addChildBtn: document.querySelector("#add-child-btn"),
  deleteNodeBtn: document.querySelector("#delete-node-btn"),
  aiJsonInput: document.querySelector("#ai-json-input"),
  jsonFileInput: document.querySelector("#json-file-input"),
  importJsonBtn: document.querySelector("#import-json-btn"),
  loadSampleBtn: document.querySelector("#load-sample-btn"),
  reloadFileBtn: document.querySelector("#reload-file-btn"),
  exportJsonBtn: document.querySelector("#export-json-btn"),
  resetViewBtn: document.querySelector("#reset-view-btn"),
  promptTemplate: document.querySelector("#prompt-template"),
  toast: document.querySelector("#toast"),
  breadcrumb: document.querySelector("#breadcrumb"),
  focusTitle: document.querySelector("#focus-title"),
  focusDescription: document.querySelector("#focus-description"),
  orbitSystem: document.querySelector("#orbit-system"),
  nodeTemplate: document.querySelector("#orbit-node-template"),
};

const state = {
  data: { trees: [] },
  selectedTreeId: null,
  focusedNodeId: null,
  selectedNodeId: null,
  saveTimer: null,
  isSaving: false,
};

initialize().catch((error) => {
  console.error(error);
  toast(`初始化失败：${error.message}`, true);
});

async function initialize() {
  els.promptTemplate.value = promptTemplate;
  bindEvents();
  await loadDataFromFile();
  syncAllTreeStatuses();

  state.selectedTreeId = state.data.trees[0]?.id ?? null;
  state.focusedNodeId = state.selectedTreeId;
  state.selectedNodeId = state.selectedTreeId;
  renderAll();
}

function bindEvents() {
  els.treeSelect.addEventListener("change", (event) => {
    const treeId = event.target.value;
    state.selectedTreeId = treeId;
    state.focusedNodeId = treeId;
    state.selectedNodeId = treeId;
    renderAll();
  });

  els.createTreeBtn.addEventListener("click", () => {
    const title = window.prompt("输入新的知识树名称", "新的知识树");
    if (!title) return;
    const tree = createNode({ title, description: "请补充这个知识树的说明。", children: [] });
    state.data.trees.push(tree);
    state.selectedTreeId = tree.id;
    state.focusedNodeId = tree.id;
    state.selectedNodeId = tree.id;
    persistAndRender("已创建新的知识树。");
  });

  els.nodeTitle.addEventListener("input", (event) => {
    const node = getSelectedNode();
    if (!node) return;
    node.title = event.target.value.trim() || "未命名知识点";
    persistAndRender();
  });

  els.nodeDescription.addEventListener("input", (event) => {
    const node = getSelectedNode();
    if (!node) return;
    node.description = event.target.value;
    persistAndRender();
  });

  els.nodeStatus.addEventListener("change", (event) => {
    const node = getSelectedNode();
    if (!node) return;
    applyStatusToNodeAndDescendants(node, event.target.value);
    syncAllTreeStatuses();
    persistAndRender();
  });

  els.enterNodeBtn.addEventListener("click", () => {
    const node = getSelectedNode();
    if (!node) return;
    state.focusedNodeId = node.id;
    renderAll();
  });

  els.addChildBtn.addEventListener("click", () => {
    const node = getSelectedNode();
    if (!node) return;
    const title = window.prompt("输入子知识点名称", "新的子知识点");
    if (!title) return;
    node.children ??= [];
    node.children.push(
      createNode({
        title,
        description: `补充 ${title} 的学习范围与目标。`,
        children: [],
      }),
    );
    persistAndRender("已新增子知识点。");
  });

  els.deleteNodeBtn.addEventListener("click", () => {
    const selectedId = state.selectedNodeId;
    const tree = getSelectedTree();
    if (!selectedId || !tree) return;

    if (selectedId === tree.id) {
      if (!window.confirm("删除整棵知识树？这会移除它的全部节点。")) return;
      state.data.trees = state.data.trees.filter((item) => item.id !== tree.id);
      state.selectedTreeId = state.data.trees[0]?.id ?? null;
      state.focusedNodeId = state.selectedTreeId;
      state.selectedNodeId = state.selectedTreeId;
      persistAndRender("知识树已删除。");
      return;
    }

    if (!window.confirm("删除当前节点及其所有子节点？")) return;
    removeNodeById(tree, selectedId);
    state.focusedNodeId = tree.id;
    state.selectedNodeId = tree.id;
    persistAndRender("节点已删除。");
  });

  els.importJsonBtn.addEventListener("click", () => {
    importTreeFromJson(els.aiJsonInput.value);
  });

  els.jsonFileInput.addEventListener("change", async (event) => {
    const [file] = event.target.files ?? [];
    if (!file) return;
    const text = await file.text();
    importTreeFromJson(text);
    event.target.value = "";
  });

  els.loadSampleBtn.addEventListener("click", () => {
    state.data = structuredClone(sampleData);
    state.selectedTreeId = state.data.trees[0]?.id ?? null;
    state.focusedNodeId = state.selectedTreeId;
    state.selectedNodeId = state.selectedTreeId;
    persistAndRender("示例数据已载入。");
  });

  els.reloadFileBtn.addEventListener("click", async () => {
    try {
      window.clearTimeout(state.saveTimer);
      await loadDataFromFile();
      state.selectedTreeId = state.data.trees[0]?.id ?? null;
      state.focusedNodeId = state.selectedTreeId;
      state.selectedNodeId = state.selectedTreeId;
      renderAll();
      toast("已从本地文件重新加载。");
    } catch (error) {
      toast(error.message, true);
    }
  });

  els.exportJsonBtn.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state.data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "knowledge-graph-data.json";
    anchor.click();
    URL.revokeObjectURL(url);
    toast("已导出全部数据。");
  });

  els.resetViewBtn.addEventListener("click", () => {
    const tree = getSelectedTree();
    if (!tree) return;
    state.focusedNodeId = tree.id;
    state.selectedNodeId = tree.id;
    renderAll();
  });
}

function renderAll() {
  renderTreeSelect();
  renderStats();
  renderInspector();
  renderBreadcrumb();
  renderFocus();
  renderOrbitSystem();
}

function renderTreeSelect() {
  els.treeSelect.innerHTML = "";

  if (!state.data.trees.length) {
    const option = document.createElement("option");
    option.textContent = "暂无知识树";
    option.value = "";
    els.treeSelect.append(option);
    return;
  }

  state.data.trees.forEach((tree) => {
    const option = document.createElement("option");
    option.value = tree.id;
    option.textContent = tree.title;
    option.selected = tree.id === state.selectedTreeId;
    els.treeSelect.append(option);
  });
}

function renderStats() {
  const counts = { not_started: 0, learning: 0, mastered: 0 };
  const tree = getSelectedTree();
  if (tree) {
    walkNodes(tree, (node) => {
      counts[node.status] += 1;
    });
  }
  els.statNotStarted.textContent = counts.not_started;
  els.statLearning.textContent = counts.learning;
  els.statMastered.textContent = counts.mastered;
}

function renderInspector() {
  const node = getSelectedNode();
  const hasNode = Boolean(node);
  els.nodeEmpty.classList.toggle("hidden", hasNode);
  els.nodeForm.classList.toggle("hidden", !hasNode);
  if (!node) return;
  els.nodeTitle.value = node.title;
  els.nodeDescription.value = node.description ?? "";
  els.nodeStatus.value = node.status ?? "not_started";
  const hasChildren = (node.children ?? []).length > 0;
  els.nodeStatusHint.textContent = hasChildren
    ? "修改这里会批量应用到这个节点及其全部子节点，父节点状态会自动汇总。"
    : "叶子节点可直接改状态，父节点状态会自动根据子节点结果更新。";
  els.enterNodeBtn.classList.toggle("hidden", !hasChildren || state.focusedNodeId === node.id);
}

function renderBreadcrumb() {
  const tree = getSelectedTree();
  const focusNode = getFocusedNode();
  els.breadcrumb.innerHTML = "";

  if (!tree || !focusNode) return;

  const path = findPath(tree, focusNode.id) ?? [tree];
  path.forEach((node) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "crumb";
    button.textContent = node.title;
    button.addEventListener("click", () => {
      state.focusedNodeId = node.id;
      state.selectedNodeId = node.id;
      renderAll();
    });
    els.breadcrumb.append(button);
  });
}

function renderFocus() {
  const node = getFocusedNode();
  if (!node) {
    els.focusTitle.textContent = "请选择一个知识树";
    els.focusDescription.textContent = "导入或创建知识树后，就能在这里查看知识宇宙。";
    return;
  }
  els.focusTitle.textContent = node.title;
  els.focusDescription.textContent = node.description || "这个知识点还没有补充说明。";
}

function renderOrbitSystem() {
  const focusNode = getFocusedNode();
  els.orbitSystem.innerHTML = "";

  if (!focusNode) return;

  const cluster = document.createElement("div");
  cluster.className = "central-cluster";

  const core = document.createElement("button");
  core.type = "button";
  core.className = `central-core ${statusMeta[focusNode.status].className}`;
  core.innerHTML = `
    <div>
      <div class="core-title">${escapeHtml(focusNode.title)}</div>
      <div class="status-chip">${statusMeta[focusNode.status].label}</div>
    </div>
  `;
  core.addEventListener("click", () => {
    if (state.selectedNodeId === focusNode.id) {
      renderAll();
      return;
    }
    state.selectedNodeId = focusNode.id;
    renderAll();
  });
  cluster.append(core);
  cluster.append(createQuickStatusButton(focusNode));
  els.orbitSystem.append(cluster);

  const children = focusNode.children ?? [];
  children.forEach((child, index) => {
    const ring = document.createElement("div");
    ring.className = "orbit-ring";
    const radius = 180 + Math.floor(index / 6) * 110;
    ring.style.width = `${radius * 2}px`;
    ring.style.height = `${radius * 2}px`;
    els.orbitSystem.append(ring);

    const angle = (Math.PI * 2 * index) / Math.max(children.length, 1);
    const x = window.innerWidth > 980 ? Math.cos(angle) * radius : Math.cos(angle) * (radius * 0.72);
    const y = window.innerWidth > 980 ? Math.sin(angle) * radius : Math.sin(angle) * (radius * 0.58);
    const nodeCard = els.nodeTemplate.content.firstElementChild.cloneNode(true);
    nodeCard.classList.add(statusMeta[child.status].className);
    nodeCard.style.left = `calc(50% + ${x}px)`;
    nodeCard.style.top = `calc(50% + ${y}px)`;

    const nodeButton = nodeCard.querySelector(".orbit-node");
    nodeButton.querySelector(".node-label").textContent = child.title;
    nodeButton.title = `${child.title} · ${statusMeta[child.status].label}`;
    nodeButton.addEventListener("click", () => {
      if (state.selectedNodeId === child.id) {
        state.focusedNodeId = child.id;
        renderAll();
        return;
      }
      state.selectedNodeId = child.id;
      renderAll();
    });

    const quickStatusBtn = nodeCard.querySelector(".quick-status-btn");
    hydrateQuickStatusButton(quickStatusBtn, child);

    els.orbitSystem.append(nodeCard);
  });
}

function importTreeFromJson(rawText) {
  if (!rawText.trim()) {
    toast("请先粘贴 JSON 内容。", true);
    return;
  }

  try {
    const parsed = JSON.parse(rawText);
    if (Array.isArray(parsed.trees)) {
      const normalizedTrees = parsed.trees.map(normalizeNode);
      state.data.trees.push(...normalizedTrees);
      state.selectedTreeId = normalizedTrees[0]?.id ?? state.selectedTreeId;
      state.focusedNodeId = state.selectedTreeId;
      state.selectedNodeId = state.selectedTreeId;
      persistAndRender(`已导入 ${normalizedTrees.length} 棵知识树。`);
      return;
    }

    const normalized = normalizeNode(parsed);
    state.data.trees.push(normalized);
    state.selectedTreeId = normalized.id;
    state.focusedNodeId = normalized.id;
    state.selectedNodeId = normalized.id;
    persistAndRender("AI 知识树已导入。");
  } catch (error) {
    toast(`导入失败：${error.message}`, true);
  }
}

async function loadDataFromFile() {
  const response = await fetch(API_URL, { cache: "no-store" });
  if (!response.ok) {
    throw new Error("无法读取本地数据文件。");
  }
  const payload = await response.json();
  if (!payload || !Array.isArray(payload.trees)) {
    throw new Error("本地数据文件格式不正确。");
  }
  state.data = {
    trees: payload.trees.map(normalizeNode),
  };
  syncAllTreeStatuses();

  if (!state.data.trees.length) {
    state.data = structuredClone(sampleData);
    syncAllTreeStatuses();
    await saveDataToFile();
  }
}

async function saveDataToFile() {
  state.isSaving = true;
  els.toast.textContent = "正在保存到本地文件...";
  els.toast.style.color = "var(--muted)";

  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(state.data),
  });

  const payload = await response.json().catch(() => ({}));
  state.isSaving = false;

  if (!response.ok) {
    throw new Error(payload.error || "保存失败。");
  }
}

function persistAndRender(message) {
  renderAll();
  scheduleSave(message);
}

function scheduleSave(message) {
  window.clearTimeout(state.saveTimer);
  state.saveTimer = window.setTimeout(async () => {
    try {
      await saveDataToFile();
      if (message) {
        toast(`${message} 已写入本地文件。`);
      } else {
        toast("修改已写入本地文件。");
      }
    } catch (error) {
      toast(error.message, true);
    }
  }, 180);
}

function toast(message, isError = false) {
  els.toast.textContent = message;
  els.toast.style.color = isError ? "var(--danger)" : "var(--accent-strong)";
  window.clearTimeout(toast.timer);
  toast.timer = window.setTimeout(() => {
    els.toast.textContent = "";
  }, 3000);
}

function getSelectedTree() {
  return state.data.trees.find((tree) => tree.id === state.selectedTreeId) ?? null;
}

function getSelectedNode() {
  const tree = getSelectedTree();
  return tree ? findNodeById(tree, state.selectedNodeId) : null;
}

function getFocusedNode() {
  const tree = getSelectedTree();
  return tree ? findNodeById(tree, state.focusedNodeId) : null;
}

function findNodeById(node, id) {
  if (!node || !id) return null;
  if (node.id === id) return node;
  for (const child of node.children ?? []) {
    const found = findNodeById(child, id);
    if (found) return found;
  }
  return null;
}

function findPath(node, targetId, path = []) {
  const nextPath = [...path, node];
  if (node.id === targetId) return nextPath;
  for (const child of node.children ?? []) {
    const result = findPath(child, targetId, nextPath);
    if (result) return result;
  }
  return null;
}

function walkNodes(node, visitor) {
  visitor(node);
  for (const child of node.children ?? []) {
    walkNodes(child, visitor);
  }
}

function removeNodeById(parentNode, id) {
  parentNode.children = (parentNode.children ?? []).filter((child) => child.id !== id);
  for (const child of parentNode.children) {
    removeNodeById(child, id);
  }
}

function createQuickStatusButton(node) {
  const button = document.createElement("button");
  button.type = "button";
  hydrateQuickStatusButton(button, node);
  return button;
}

function hydrateQuickStatusButton(button, node) {
  button.className = "quick-status-btn";
  if (state.selectedNodeId === node.id) {
    button.classList.add("is-selected");
  }
  button.textContent = statusMeta[node.status].label;
  button.title = "点击快速切换状态";
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    const nextStatus = nextStatusValue(node.status);
    applyStatusToNodeAndDescendants(node, nextStatus);
    syncAllTreeStatuses();
    state.selectedNodeId = node.id;
    renderAll();
    scheduleSave(`已将 ${node.title} 设为${statusMeta[nextStatus].label}`);
  });
}

function applyStatusToNodeAndDescendants(node, status) {
  node.status = status;
  for (const child of node.children ?? []) {
    applyStatusToNodeAndDescendants(child, status);
  }
}

function syncAllTreeStatuses() {
  state.data.trees.forEach(syncNodeStatusFromChildren);
}

function syncNodeStatusFromChildren(node) {
  const children = node.children ?? [];
  if (!children.length) {
    return node.status;
  }

  const childStatuses = children.map(syncNodeStatusFromChildren);
  if (childStatuses.every((status) => status === "mastered")) {
    node.status = "mastered";
  } else if (childStatuses.every((status) => status === "not_started")) {
    node.status = "not_started";
  } else {
    node.status = "learning";
  }
  return node.status;
}

function nextStatusValue(status) {
  if (status === "not_started") return "learning";
  if (status === "learning") return "mastered";
  return "not_started";
}

function normalizeNode(node) {
  if (!node || typeof node !== "object") {
    throw new Error("JSON 根节点格式不正确。");
  }

  return {
    id: node.id || crypto.randomUUID(),
    title: node.title || "未命名知识树",
    description: node.description || "",
    status: statusMeta[node.status] ? node.status : "not_started",
    children: Array.isArray(node.children) ? node.children.map(normalizeNode) : [],
  };
}

function createNode({ title, description, status = "not_started", children = [] }) {
  return normalizeNode({
    id: crypto.randomUUID(),
    title,
    description,
    status,
    children,
  });
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
