# AMBERHALL 馆藏外借联审台 · 需求变更题包

一道可独立交付与评测的「Next.js 全栈·需求变更」题。

> 全部场景、机构、标本与业务数据均为**原创虚构合成**；不含真实生产数据、有效凭证或个人隐私。
> 授权见 `LICENSE` 与 `PROVENANCE.csv`。

## 快速开始（以 reference 为例）

```bash
cd reference
pnpm install --frozen-lockfile      # 锁文件随包提供
node scripts/db-reset.mjs           # 重建合成数据库
pnpm build                          # 必须先构建，verifier 用 next start 启动已构建的应用
pnpm start                          # http://127.0.0.1:3000
```

初始工程 `workspace/` 与另一正确实现 `variants/alt/` 步骤相同：

```bash
cd workspace            # 或 cd variants/alt
pnpm install --frozen-lockfile
node scripts/db-reset.mjs
pnpm build
pnpm start
```

## 评测

**环境准备（每个被测目录各做一次）**：

```bash
cd <被测目录>                   # 例如 reference、workspace、variants/alt、controls/ui-only
pnpm install --frozen-lockfile
node scripts/db-reset.mjs       # 先重建数据库
pnpm build                      # 必须先构建；否则首次 next start 会无法就绪
cd ..                           # 回到仓库根目录
```

**运行 verifier**（在仓库根目录）：

```bash
node verifier/run.mjs --app-dir reference --report evidence/report.json
```

- 期望退出码 `0`；报告为 JSON，含逐例 `期望 / 实际 / 耗时`。
- **注意**：verifier 用 `next start` 启动被测应用，因此被测目录必须先 `pnpm build`；新克隆的仓库不含 `.next`（已被 `.gitignore` 排除）。
  为降低踩坑，verifier 在发现缺少 `.next/BUILD_ID` 时会自动执行一次 `next build`（报告中 `build` 字段记为 `auto`），但建议按上面的步骤先手动构建。
- `verifier/rubric.json` 给出评分细则（满分 100，阈值 80）。
- `verifier/run.mjs --app-dir <目录>` 可对任意实现目录运行同一套黑盒用例；每次运行使用临时数据库，结束后清理，不污染工程目录。

对照运行（同样先对每个目录完成 install + db-reset + build）：

```bash
node verifier/run.mjs --app-dir workspace            --report evidence/report-workspace.json   # 初始版：应失败
node verifier/run.mjs --app-dir variants/alt         --report evidence/report-alt.json         # 另一正确实现：应通过
node verifier/run.mjs --app-dir controls/ui-only      --report evidence/report-ui-only.json      # 应失败
node verifier/run.mjs --app-dir controls/status-only  --report evidence/report-status-only.json  # 应失败
node verifier/run.mjs --app-dir controls/no-tx        --report evidence/report-no-tx.json        # 应失败
```

## 目录

| 路径 | 说明 |
| --- | --- |
| `TASK.md` | 题面与行为契约 |
| `CHANGE-EMAILS.md` | 四封业务邮件（需求变更来源） |
| `workspace/` | 初始工程（旧版单标本规则，含缺陷） |
| `reference/` | 参考解（完整修复工程） |
| `variants/alt/` | 另一份正确实现（事件溯源架构） |
| `controls/` | 三个反规避对照（必须被判失败） |
| `verifier/` | 独立 verifier（黑盒测试 + rubric） |
| `evidence/` | 实跑证据（报告 JSON、干净复现日志） |
| `PROVENANCE.csv` | 逐文件来源、生成方式、SHA256、许可 |
| `THIRD_PARTY.md` | 第三方依赖与许可证 |

## 环境

- Node.js ≥ 22.5（内置 `node:sqlite`，无需外部数据库）
- pnpm 9+
- 端口默认 3000；`AMBERHALL_DB` 环境变量可指定数据库文件位置；verifier 自动选择空闲端口。

## 复现性

借出/应还日期由请求显式传入，不读系统时钟；同一输入重复运行输出一致。
每次 verifier 运行使用临时数据库目录，结束后清理，不污染工程目录。
