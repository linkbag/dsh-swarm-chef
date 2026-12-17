# Swarm Chef in English and Simplified Chinese

## English

Click the globe at the top of **Swarm Chef**, or open **Settings → Swarm Chef**. Choose **Follow DSH** (the default), **English** or **简体中文**. The change is immediate. On a narrow screen, the globe may appear without a label.

- **Follow DSH** uses the current DSH interface language. Chinese locales use Simplified Chinese. Other languages use English. If the DSH locale is unavailable, Chef checks the page and browser language.
- A manual choice applies only to Swarm Chef on this DSH address in this browser. Other tabs on the same address follow it. Choosing **Follow DSH** clears that preference. If local storage is blocked, the choice lasts until reload.
- Switch during planning to compare the built-in workflow descriptions, Grill Me questions, role labels and checks. Edits and confirmed answers keep their original text. Switching never submits an answer or starts, approves or retries work.
- Search the **Skill library** by skill ID, author, English keywords or Chinese keywords. Try `tdd` or `测试驱动`. Each entry explains how to use the skill. Its install name remains identical in both languages.

The language control affects the interface. It preserves project names, custom roles, model and skill IDs, file paths, commands, chat, agent reports and external diagnostics. To get reports in a particular language, include that request in your goal.

## 简体中文

点击 **Swarm Chef** 顶栏的地球图标，或打开 **设置 → Swarm Chef**。选择 **跟随 DSH**（默认）、**English** 或 **简体中文**，界面会立即切换。屏幕较窄时，按钮可能只显示地球图标。

- **跟随 DSH** 使用 DSH 当前的界面语言。中文环境下显示简体中文，其他语言环境下显示英文。若无法获取 DSH 语言，则优先使用页面语言，其次使用浏览器语言。
- 手动选择仅适用于此浏览器中同一 DSH 地址下的 Swarm Chef，其他标签页会同步切换。选择 **跟随 DSH** 可清除偏好。若浏览器禁用本地存储，刷新页面后需要重新选择。
- 规划时可切换语言，查看内置工作流、Grill Me 问题、角色和验收标准。已编辑或确认的回答会保留原文。切换语言不会提交回答、启动任务、批准验收或重试。
- **技能库** 支持用技能名、作者或中英文关键词搜索。例如，输入 `tdd` 或 `测试驱动` 都可以找到测试驱动开发技能。技能说明随语言切换，安装时使用的名称保持不变。

语言设置只影响插件界面。项目名称、自定义角色、模型和技能标识、文件路径、命令、对话、智能体报告和外部诊断信息会保留原文。如果希望报告使用中文，请在任务目标中注明。

## Maintenance

The interface dictionaries are in `client/locale.ts`. The browser stores only `en` or `zh` under `dsh-swarm-chef.language`. Built-in workflow text is paired in `client/workflow-i18n.ts`, library metadata in `client/skill-i18n.ts` and recognized server messages in `client/messages.ts`. The host uses the original English templates when constructing worker assignments. Run `pnpm exec vitest run tests/chef-languages.test.tsx tests/locale.test.ts` after changing the catalog or templates.
