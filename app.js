const defaults = {
  requirement:
    "在报表列表页新增“按业务线筛选”功能。用户可以选择一个或多个业务线，列表应实时刷新；空结果时显示明确的空状态；刷新后保留当前筛选条件。",
  userPaths: ["进入报表列表页 → 打开业务线筛选 → 选择多个业务线 → 查看列表结果 → 刷新页面"],
};

const fields = {
  requirement: document.querySelector("#requirement"),
};

const generatedPrompt = document.querySelector("#generatedPrompt");
const copyButton = document.querySelector("#copyButton");
const clearButton = document.querySelector("#clearButton");
const restoreButton = document.querySelector("#restoreButton");
const addPathButton = document.querySelector("#addPathButton");
const pathList = document.querySelector("#pathList");
const copyStatus = document.querySelector("#copyStatus");

function valueOf(fieldName, fallback) {
  const value = fields[fieldName].value.trim();
  return value || fallback;
}

function getPathInputs() {
  return [...pathList.querySelectorAll("[data-path-input]")];
}

function getUserPaths() {
  return getPathInputs()
    .map((input) => input.value.trim())
    .filter(Boolean);
}

function formatUserPaths() {
  const paths = getUserPaths();

  if (paths.length === 0) {
    return "1. 请按需求描述中的主要操作路径逐步验证";
  }

  return paths.map((path, index) => `${index + 1}. ${path}`).join("\n");
}

function createPathItem(value = "") {
  const item = document.createElement("div");
  const input = document.createElement("textarea");
  const removeButton = document.createElement("button");

  item.className = "path-item";
  input.className = "path-input";
  input.rows = 2;
  input.placeholder = "例如：进入页面 → 点击按钮 → 查看结果";
  input.dataset.pathInput = "true";
  input.value = value;

  removeButton.className = "remove-path-button";
  removeButton.type = "button";
  removeButton.textContent = "×";

  input.addEventListener("input", refreshPrompt);
  removeButton.addEventListener("click", () => {
    item.remove();
    updatePathControls();
    refreshPrompt();
    setStatus("已删除一条操作路径。");
  });

  item.append(input, removeButton);
  pathList.append(item);
  updatePathControls();

  return input;
}

function updatePathControls() {
  const items = [...pathList.querySelectorAll(".path-item")];

  items.forEach((item, index) => {
    const input = item.querySelector("[data-path-input]");
    const removeButton = item.querySelector(".remove-path-button");

    input.setAttribute("aria-label", `操作路径 ${index + 1}`);
    removeButton.setAttribute("aria-label", `删除操作路径 ${index + 1}`);
    removeButton.title = `删除操作路径 ${index + 1}`;
    removeButton.hidden = index === 0;
  });
}

function setPaths(paths) {
  pathList.replaceChildren();
  const nextPaths = paths.length > 0 ? paths : [""];
  nextPaths.forEach((path) => createPathItem(path));
  updatePathControls();
}

function buildPrompt() {
  const requirement = valueOf("requirement", "请在这里粘贴本次改动的完整需求描述");
  const userPaths = formatUserPaths();

  return `你是一名严谨的产品/前端验收专家。请基于下面信息，对本次改动进行验收，并输出清晰、可执行的问题清单。

第一部分：上下文
这次改动的需求是什么：
"""
${requirement}
"""

第二部分：验收清单
请按照下面三个层次依次验收，不要跳步。

1. UI 层
- 页面是否可以正常渲染，是否有白屏、报错、加载异常
- 布局是否符合需求描述和已有设计风格
- 是否存在明显样式错误，例如错位、遮挡、溢出、间距异常、颜色或字体不一致
- 响应式表现是否合理，至少检查桌面宽屏和移动端窄屏

2. 数据层
- 关键数据是否正确显示，字段、数量、状态、默认值是否符合预期
- 空数据、超长文本、缺失字段、加载中、失败状态等边界情况是否被处理
- 筛选、刷新、缓存、排序、分页等数据状态是否和需求一致
- 如果页面依赖接口或本地状态，请说明数据来源是否可信，是否存在明显同步问题

3. 交互层
请按照下面操作路径逐条验证：
${userPaths}

每条路径的每一步都需要检查：
- 用户操作是否可以完成
- 页面反馈是否及时、明确
- 操作后的结果是否符合需求预期
- 刷新、返回、重复点击、快速切换等情况是否稳定

第三部分：判断标准
如果发现问题，请按严重程度分级：

- 阻断性：功能完全不工作，用户无法完成核心流程，或页面严重报错
- 明显错误：功能可以进入但和需求明显不符，关键数据错误，关键交互结果错误
- 轻微问题：可以接受但不够好，例如样式细节、文案清晰度、边界体验、轻微响应式问题

请用下面格式输出验收结果：

【结论】
通过 / 不通过 / 有条件通过

【问题清单】
1. 严重程度：
   问题描述：
   复现步骤：
   期望结果：
   实际结果：
   建议修复：

【补充说明】
列出你无法确认的信息、需要人工二次确认的点，以及建议增加的测试场景。`;
}

function refreshPrompt() {
  generatedPrompt.value = buildPrompt();
}

function setStatus(message, kind = "success") {
  copyStatus.textContent = message;
  copyStatus.style.color = kind === "error" ? "var(--danger)" : "var(--accent)";
}

async function copyPrompt() {
  const text = generatedPrompt.value;

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      generatedPrompt.focus();
      generatedPrompt.select();
      document.execCommand("copy");
      generatedPrompt.setSelectionRange(0, 0);
    }

    setStatus("已复制，可直接粘贴给 AI 验收。");
  } catch (error) {
    setStatus("复制失败，请手动选中文本复制。", "error");
  }
}

function clearInputs() {
  Object.values(fields).forEach((field) => {
    field.value = "";
  });
  setPaths([""]);
  refreshPrompt();
  setStatus("已清空输入，模板仍会保留占位提醒。");
}

function restoreDefaults() {
  fields.requirement.value = defaults.requirement;
  setPaths(defaults.userPaths);
  refreshPrompt();
  setStatus("已恢复示例内容。");
}

Object.values(fields).forEach((field) => {
  field.addEventListener("input", refreshPrompt);
});

addPathButton.addEventListener("click", () => {
  const input = createPathItem();
  input.focus();
  refreshPrompt();
  setStatus("已添加一条操作路径。");
});

copyButton.addEventListener("click", copyPrompt);
clearButton.addEventListener("click", clearInputs);
restoreButton.addEventListener("click", restoreDefaults);

setPaths(defaults.userPaths);
refreshPrompt();
