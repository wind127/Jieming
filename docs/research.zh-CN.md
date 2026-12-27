# 在 AI 回复里找回原文，还要核对什么？

2026 年 12 月 27 日在 GitHub 分别检索 `pii stars:>50 pushed:>2026-01-01` 和 `redact stars:>50 pushed:>2026-01-01`，按 Star 数降序筛选。下表采用查询时 GitHub API 返回的 Star 数。日期取默认分支最近改变用户可见行为的提交或发布，按 UTC 记录，排除例行依赖、构建和文档更新。演示与上手路径依据各项目自述，未做识别率横评。

| 项目与 Star 数 | 最近功能变化 | 面向谁，如何试用 | 用于中文日常工作的难点 |
| --- | --- | --- | --- |
| [Presidio](https://github.com/data-privacy-stack/presidio) · 12,825 | [2026-12-19 减少长数字被误判为日期](https://github.com/data-privacy-stack/presidio/commit/70af1e0af126d5d3931008395b79d380afd168a2) | 面向需要自定义识别规则的开发者。可用合成文本试[交互演示](https://huggingface.co/spaces/presidio/presidio_demo)，本机用 pip 或 Docker 部署。 | 用它处理一次粘贴，还要自己串起检测、替换、回复还原和校对。 |
| [Rizzo PII](https://github.com/Rizzo-AI-Academy/rizzo-pii) · 1,375 | [2026-11-16 新增扫描件和图片 OCR](https://github.com/Rizzo-AI-Academy/rizzo-pii/releases/tag/v2.2.0) | 面向意大利法律与财务文书。看[协议原稿和遮盖效果对照](https://github.com/Rizzo-AI-Academy/rizzo-pii/blob/main/report/images/app_ocr_pdf_censurato.png)，安装桌面版后导入文档。 | 模型侧重意大利语和当地证件，中文姓名、项目代号仍需专门核对。 |
| [PasteGuard](https://github.com/sgasser/pasteguard) · 871 | [2026-12-17 修复流式回复的空闲超时](https://github.com/sgasser/pasteguard/commit/4c5d3a6fe46c57eb5d76d0037784cfae4ad442bb) | 面向长期使用聊天窗口、API 或编程助手的团队。看[输入与发出内容对照](https://github.com/sgasser/pasteguard/blob/main/assets/comparison.png)，选浏览器扩展，或启动 Docker 代理并修改客户端地址。 | 偶尔处理一段日志也要安装扩展或配置代理。 |
| [MedRedact](https://github.com/liuxiaomingskm/MedRedact) · 242 | [2026-11-22 发布浏览器脱敏与还原功能](https://github.com/liuxiaomingskm/MedRedact/commit/206878528ee6a035454f8e2850ee18b8fd33e69a) | 面向英文病历。在[在线演示](https://liuxiaomingskm.github.io/MedRedact/)点 Load sample，或在本地打开仓库中的 HTML。 | 识别规则围绕病历字段。中文工作记录还常有本机路径、内网地址、项目名。 |

## 借名的取舍

假设待润色的原文两次提到同一个负责人，约定交付 12 份报告。回复中只有一次人名，数量变成了 21 份。即使人名能还原，数量也可能已经写错。

借名沿用左右对照、同词复用标签和虚构样本，把核对延伸到粘回回复之后。标签出现次数和数字的变化交给人判断，摘要省略与笔误都可能触发提示。它用单个 HTML 处理中文纯文本，用户可以选词补充规则，无需接入聊天网站。代价是每次都要手动复制粘贴，图片、扫描件和缺少上下文的人名需要另外处理。
