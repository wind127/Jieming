[English](./README.md) · 简体中文

# 借名 · Jieming

请 AI 润色交接说明、翻译报告时，借名能在本机把隐私换成代号，等回复回来再还原原值，帮你核对数字和单位有没有变。

**[在线体验借名](https://wind127.github.io/Jieming/)** · [下载离线版](https://github.com/wind127/Jieming/releases/download/v1.0.0/Jieming.html) · [快速开始](#快速开始) · [发布说明](https://github.com/wind127/Jieming/releases/tag/v1.0.0)

![项目交接示例。负责人在原文中出现两次，脱敏预览中两处使用同一个代号。](./docs/demo.png)

## 快速开始

也可以把这句话交给 AI 编程助手，让它验证在线示例。

```text
请按 https://github.com/wind127/Jieming 的快速开始，用无头浏览器打开 https://wind127.github.io/Jieming/ ，依次点「回复还原」和「试用回复」，确认两处姓名都已还原、清单标出 24 MB 变为 42 MB，再点「改用原文数值」并返回网址和验证结果。
```

1. [打开借名网页版](https://wind127.github.io/Jieming/)，无需下载、注册或配置 API 密钥。页面从 GitHub Pages 加载，输入的文字只在本机浏览器中处理。需要离线使用时，[下载 Jieming.html](https://github.com/wind127/Jieming/releases/download/v1.0.0/Jieming.html) 并用浏览器打开即可。
2. 保留首页虚构的项目交接示例，先点 **回复还原**，再点 **试用回复**。
3. 两处 **林知夏** 都会还原。核对清单会标出从 **24 MB** 到 **42 MB** 的变化。点 **改用原文数值**，确认回复里的数字变回 24 MB。示例回复已内置，试用时无需向 AI 发送任何内容。

![还原后的交接说明中，姓名已恢复，核对清单标出了从 24 MB 到 42 MB 的变化。](./docs/reply.png)

## 换成自己的文本

1. 回到 **文本脱敏**，直接粘贴到示例上，或拖入一个 UTF-8 纯文本文件。每份原文用一个会话，处理下一份时点 **会话 → 新建会话**。
2. 核对预览。自动规则会查找带上下文的姓名、邮箱、电话、本机路径、IP、部分内网地址、凭据和证件号。漏掉的项目名可以划选后点 **设为脱敏词**，同时替换所有相同的文字，区分大小写。误判的项目可取消勾选，保留原值。
3. 可选 **附上 AI 提示词**，提醒 AI 保留代号、数字和单位。按 **Ctrl + Enter** 复制预览，再自行粘贴到目标位置。借名不会替你发送。
4. 按 **Ctrl + Shift + Enter** 切换模式，在同一会话中粘贴回复。只有完全匹配的代号才会还原。使用结果前，核对未识别的代号、出现次数和数字变化。

还可以选 **示例 → 排查报错** 试试日志脱敏，或选 **示例 → 校对译文** 对照英文原文与中文回复。如果浏览器限制读取剪贴板，点进输入框后按 **Ctrl + V**。

## 保存与复核

- **留好代号清单。** 还原时优先使用本会话上次复制或下载脱敏文本时的清单。首次导出前使用当前预览。刷新或关闭页面会丢失未保存的会话。要稍后继续，请点 **会话 → 保存加密会话**，把当前原文、代号、规则和回复保存为自用的 `.jm` 文件。请设置至少 10 个字符的独立口令，遗忘后无法找回。下次点 **打开加密会话** 继续。
- **来回都要读一遍。** 规则可能漏判或误判。摘要省略数字可能合理。清单按出现次数核对，两个人的金额互换也可能通过，仍需人工确认归属和语义。
- **按需纠正数字。** 只有替换一处就能消除全部数字差异、位置唯一且代号计数匹配时，才会提供修正按钮。请先判断改动是否合理。点 **撤销数值修改** 可恢复之前的回复，继续编辑后撤销入口会消失。
- **留意本机副本。** 系统剪贴板历史、浏览器扩展和下载目录都可能保留内容。还原后的 TXT 是明文，请妥善保管。还原出的命令应先检查再执行。
- **长文请分段。** 仅处理纯文本。原文、脱敏文本和回复各限 12 万个 UTF-16 码元，每份原文最多匹配 5,000 处。图片和 PDF 需先自行提取文字。

## 构建与测试

只有从源码构建和测试才需要 Node.js 22 或更高版本。在项目根目录运行以下命令，无需安装依赖包。构建会同时生成内容相同的 `Jieming.html` 和 `docs/index.html`，GitHub Pages 从 `main` 分支发布后者。

```sh
node build.cjs
node --test tests/*.test.cjs
```

可选的界面测试使用 Playwright 和无头 Chromium，运行 `node tests/ui.cjs`。可用 `JM_BROWSER` 环境变量指定 Chromium 的可执行文件。测试模拟剪贴板，不读取或改写系统剪贴板。

如需从 PowerShell 下载单文件版并核对完整性，在空目录运行以下命令，将输出的 SHA-256 与 [SHA256SUMS.txt](https://github.com/wind127/Jieming/releases/download/v1.0.0/SHA256SUMS.txt) 对照。

```powershell
Invoke-WebRequest -Uri "https://github.com/wind127/Jieming/releases/download/v1.0.0/Jieming.html" -OutFile "Jieming.html"
Get-FileHash -Algorithm SHA256 -LiteralPath "./Jieming.html"
```

[同类项目调研](./docs/research.zh-CN.md)
