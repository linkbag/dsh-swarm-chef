# Worker models

## English

**Roster** sets the defaults for future workers. A chat can use Pro while its workers use Flash. In **Overview**, check **Worker models** for the step counts, then read the provider, model, effort and selection source on each step. Expand a step to change it.

| Priority | What happens |
|---|---|
| 1. Owner choice | **Manual** survives refresh. **Locked** also prevents edits until unlocked. Unlocking leaves the value in Manual. |
| 2. Roster | **Auto** uses the saved model and reasoning effort for that role. This works whether or not the separate Roster editing lock is enabled. |
| 3. Parent suggestion | A parent can fill an unset value. An effort proposed for a different model is ignored. |
| 4. Chat and model defaults | With no choice above, Chef resolves the chat model when preparing the draft. The model supplies its own default effort when none is specified. |

Changing a model manually keeps an explicitly chosen step effort. An Auto effort tied to the previous Roster model falls back to the new model’s default. If you want a specific effort on that step, set it explicitly.

**Example** · To use Flash with Max on every role, save both in Roster. For a single Pro review, expand that review and select Pro manually. Check its effort. Choose **Auto** on the changed fields to return to Roster.

After saving Roster changes, open any existing draft and choose **Refresh Auto**. Chef blocks an old draft whose automatic model or effort conflicts with Roster. Review the refreshed revision before launching. A missing approved route cannot silently switch to another model. An already launched run keeps its approved models, including retries. **Overview** shows worker identity when DSH reports it. The approved plan retains its original selection source.

## 简体中文

在**分工表**中为每个角色保存模型和推理强度。主对话使用 Pro 时，执行任务的智能体仍可使用 Flash。**概览**中的**执行模型**会显示每个模型负责的步骤数。每一步还会显示模型、推理强度和选择来源，展开后可修改。

| 优先级 | 选择规则 |
|---|---|
| 1. 用户选择 | 手动设置在刷新后保留。锁定的选项需要先解锁，解锁后保持手动模式。 |
| 2. 分工表 | 自动模式优先采用该角色保存的模型和推理强度。无需开启分工表的编辑锁。 |
| 3. 主智能体建议 | 主智能体可为未设置的选项提供建议。为其他模型建议的推理强度不会套用到当前模型。 |
| 4. 对话和模型默认值 | 如果都没有指定，生成草案时采用当前对话的模型。未指定推理强度时使用模型默认值。 |

例如，为每个角色保存 Flash 和最高推理强度后，如果只想让终审使用 Pro，可展开终审步骤并手动选择 Pro，再检查该步骤的推理强度。手动指定的强度会保留。原来绑定在 Flash 上的自动强度会改用新模型的默认值。将修改过的字段切换为**自动**即可恢复分工表设置。

修改分工表后，请在已有草案中点击**刷新自动推荐**，核对新版本后再启动。若旧草案中的自动选项与分工表冲突，系统会阻止启动。已启动的运行及其重试保留原先批准的模型。概览会显示 DSH 记录的执行模型。
