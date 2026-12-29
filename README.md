English · [简体中文](./README.zh-CN.md)

# Jieming · 借名

When you ask AI to polish a handover or translate a report, Jieming masks private details offline, restores them in the reply and flags changes to numbers and units.

**[Try Jieming online](https://wind127.github.io/Jieming/)** · [Download for offline use](https://github.com/wind127/Jieming/releases/download/v1.0.0/Jieming.html) · [Quick start](#quick-start) · [Release notes](https://github.com/wind127/Jieming/releases/tag/v1.0.0)

![The same project lead appears twice in a handover and gets the same placeholder both times.](./docs/demo.png)

## Quick start

To have a coding assistant verify the online demo, give it this prompt.

```text
Follow the Quick start at https://github.com/wind127/Jieming to open https://wind127.github.io/Jieming/ in a headless browser, click 回复还原 and 试用回复, verify that both mentions of the name return and 24 MB changes to 42 MB, click 改用原文数值 and report the URL and result.
```

1. [Open Jieming in your browser](https://wind127.github.io/Jieming/). No download, account or API key is required. GitHub Pages serves the app, and your browser processes the text locally. The interface is in Simplified Chinese. For offline use, [download Jieming.html](https://github.com/wind127/Jieming/releases/download/v1.0.0/Jieming.html) and open the file in your browser.
2. In the built-in fictional handover, click **回复还原** (Restore reply), then **试用回复** (Try sample reply).
3. Both mentions of **林知夏** should return. The checklist flags the change from **24 MB** to **42 MB**. Click **改用原文数值** to put 24 MB back. The sample reply is built in, so you can try this without sending anything to an AI.

![The restored reply brings back the original names and highlights a change from 24 MB to 42 MB.](./docs/reply.png)

**Check the preview before every copy or download.** A missed match can leave private details visible without triggering a warning. The [standalone file in this source tree](./Jieming.html) and the Pages build ask for confirmation in Chinese and English in these cases.

- You copy or download the masking preview when nothing was masked, a detection rule is off or you chose to keep a match unchanged.
- You copy a reply where Jieming replaced a credential placeholder with its original value, or you download any restored reply as plain text.

Choose **取消 / Cancel** to go back. Session save, open and close dialogs are bilingual too. The rest of the interface is mainly Chinese. The v1.0.0 release predates these prompts.

## Use your own text

**Save before you refresh or close the page.** Unsaved sessions disappear, including the mapping you need to restore a reply. If you plan to come back, choose **会话 → 保存加密会话** and [keep the private `.jm` file](#save-and-review) before you leave.

1. Under **文本脱敏** (Mask text), paste over the sample or drop one UTF-8 text file onto the page. Start a separate **会话 → 新建会话** (New session) for each source.
2. Check the preview. Rules look for names in context, email addresses, phone numbers, local paths, IPs, some internal URLs, credentials and ID numbers. Select a missed project name and click **设为脱敏词** to mask every exact, case-sensitive match. Uncheck a mistaken match to keep its original value.
3. Optionally enable **附上 AI 提示词** to ask the AI to preserve placeholders, numbers and units. Press **Ctrl + Enter** to copy the preview. You choose where to paste it. Jieming does not send it anywhere.
4. Press **Ctrl + Shift + Enter** to switch modes. Paste the reply into the same session. Only exact placeholders are restored. Check unexpected tags, occurrence counts and quantities before using the result.

For another example, choose **示例 → 排查报错** to mask a log or **示例 → 校对译文** to compare an English update with a Chinese reply. If the browser blocks clipboard access, paste into the input with **Ctrl + V**.

## Save and review

- **Keep the mapping.** Restoration uses the last masked copy or TXT download from that session. Before your first export, it uses the current preview. Refreshing or closing the page loses unsaved sessions. Use **会话 → 保存加密会话** to save the current source, mapping, rules and reply in a private `.jm` file. Use a separate passphrase of at least 10 characters. There is no recovery. Reopen it via **打开加密会话**.
- **Check both directions.** Rules can miss details or mark the wrong text. A summary may legitimately omit a quantity. The checklist compares counts, so two people can swap amounts without triggering an alert. Read the full reply before acting on it.
- **Review proposed edits.** A correction is offered only when a single substitution at a unique location clears all numerical differences and the placeholder counts match. Check the context first. Click **撤销数值修改** to undo it before making further edits.
- **Mind local copies.** Clipboard history, browser extensions and downloaded files can retain content. Restored TXT files are plain text. Keep them private and review any restored commands before running them.
- **Split long inputs.** Plain text only. The source, masked text and reply each have a 120,000 UTF-16 code unit limit. A source can contain up to 5,000 matches. Extract text from PDFs and images separately.

## Build and test

Only source builds and tests need Node.js 22+. Run these commands from the project root. The build writes the same app to `Jieming.html` and `docs/index.html` without installing packages. GitHub Pages publishes the latter from the `main` branch.

```sh
node build.cjs
node --test tests/*.test.cjs
```

The optional UI test uses Playwright and headless Chromium. Run `node tests/ui.cjs` and optionally set `JM_BROWSER` to a Chromium executable. This test simulates clipboard operations without touching the system clipboard.

To download the standalone file from PowerShell in an empty folder and compare its SHA-256 with [SHA256SUMS.txt](https://github.com/wind127/Jieming/releases/download/v1.0.0/SHA256SUMS.txt), run these commands.

```powershell
Invoke-WebRequest -Uri "https://github.com/wind127/Jieming/releases/download/v1.0.0/Jieming.html" -OutFile "Jieming.html"
Get-FileHash -Algorithm SHA256 -LiteralPath "./Jieming.html"
```

[Comparison with related projects (Chinese)](./docs/research.zh-CN.md)
