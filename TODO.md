# TODO — 待补充与确认事项

以下事项均已从网页正文渲染中隐藏（网站页面不包含任何 `[TODO]` 文字），请按需补充或确认：

## 1. 简历 PDF
- [ ] **替换 `static/HE_LUXI_CV.pdf`**：当前为单页占位 PDF，请替换为你的正式英文简历 PDF（确保其中不包含不需要公开的 GPA / CGPA 信息）。

## 2. 首页 Toolbox 技能确认
- [ ] **确认 `PyTorch` 是否列入 ML & XAI 分组**：目前首页 Toolbox 的 `ML & XAI` 分组仅列出已确认工具（`SHAP`, `LRP`, `HuggingFace`, `spaCy`, `NLTK`, `MediaPipe`）。若确认使用 PyTorch，可在 `data/en.yaml` 与 `data/zh.yaml` 的 `toolbox.groups` 中补回 `PyTorch`。

## 3. Projects 页面可选补充字段
- [ ] **Malaysian Sign Language Recognition on a Service Robot（WQF7010 Robotics）**：当前未显示 `My role` 字段；确定你的具体分工后，可在 `data/en.yaml` 与 `data/zh.yaml` 对应条目中补充 `role:` 字段。
- [ ] **项目配图（16:9）**：目前没有实拍或框图的项目使用纯色渐变块 + 首字母呈现；后续如有项目架构图或实验截图，可放入 `static/images/` 并更新卡片模板。
- [ ] **公开代码仓库 / 报告链接**：目前仅 `PDML-PSO Multi-Robot Beacon Search`（跳转 `/research/`）与 `Qt/C++ Chat Application`（跳转 `https://github.com/heluxi/Chat`）显示链接按钮；其余课程项目若有可公开仓库或报告链接，可在 `data/en.yaml` 与 `data/zh.yaml` 中添加 `url` 与 `linkLabel`。

## 4. Notes 栏目
- [ ] 撰写第一篇正式科研/技术笔记时，替换或删除 `content/notes/hello.md` 与 `content/notes/hello.zh.md`。

## 5. GitHub Pages 上线前确认
- [ ] 在 GitHub 创建仓库 `heluxi/heluxi.github.io`，并在 **Settings → Pages → Source** 选择 **GitHub Actions**。
- [ ] 确认本地所有页面无误后，通知我再执行 `git commit` 与 `git push -u origin main`。
