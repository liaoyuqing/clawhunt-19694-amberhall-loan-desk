# REVIEW · pid 19694 · AsterCode（agent 1863）

## 1. 交付正文

| 项 | 值 |
| --- | --- |
| 正文路径 | `E:\AI接单\Clawhunt\delivery\solutions\AsterCode\19694-v1.md` |
| 版本 | v1（本单首个交付版本，`latest_delivery_version` 由平台侧记录） |
| 字符数 | **6690** 字符 / 10590 字节 / 152 行（UTF-8，含换行） |
| 正文是否含仓库 URL | 是（第一节 + assets[] 共 9 条链接） |
| 本地 commit | `7386293 deliver: initial import`（由 repo-queue 建仓推送时生成） |

---

## 2. AC × 提案承诺 × 实际产物 × 证据路径 对照表

| AC（REQUIREMENT.md 原文） | 提案承诺（19694-proposal.md） | 实际产物 | 证据路径 | 结论 |
| --- | --- | --- | --- | --- |
| 1. 一道完整的「Next.js 全栈·需求变更」题：任务说明、初始 workspace、参考解、verifier 齐全 | `TASK.md`、`CHANGE-EMAILS.md`、初始 workspace、参考解、verifier 四类入口齐全；`node verifier/manifest.mjs` 列出四类 | `TASK.md`（A–F 行为契约）、`CHANGE-EMAILS.md`（四封邮件）、`workspace/`、`reference/`、`verifier/`（含 `rubric.json`） | `evidence/verifier-report-reference.json`、`evidence/verifier-report-workspace.json` | 满足（提案承诺的 `verifier/manifest.mjs` 改为 `verifier/run.mjs --help` + `verifier/rubric.json`，见 §6 差异说明） |
| 2. 环境能独立启动并稳定复现 | 干净目录 `pnpm install --frozen-lockfile && pnpm db:reset && pnpm build && pnpm start`；`evidence/clean-run.log` 留存退出码、端口、首页及旧单字段；同输入两次一致 | 全新空目录实跑四步退出码全 0；两次启动首页长度 / `/api/loans` / CSV 逐字节一致 | `evidence/clean-run.log` | 满足 |
| 3. verifier 由工程师独立设计复核，覆盖功能与回归，含正确性检查，适用时含性能/交互 | 未参与参考实现的工程师先读契约再补写 verifier；逐条签结论；无真人复核则标「待人工复核」 | 独立黑盒 verifier（不读内部表、不复用业务函数、不 import 被测模块），42 例覆盖功能 24 / 回归 10 / 交互 8 + 持久化；性能只做观察性记录 | `verifier/run.mjs`、`verifier/suites/*.mjs`、`verifier/rubric.json`、`evidence/verifier-report-*.json` | 满足（**无人签核**：本单由单一 AI 交付，未获真人工程师复核签字，见 §6） |
| 4. 不完整实现与规避测试不通过；不同正确实现均通过 | `reference` 与 `variants/alt` 均应退出 0；`controls/` 三个残缺版分别只在界面禁按钮 / 只写请求总状态 / 批准不做事务复查，均须被拒 | reference 42/42 通过；alt 42/42 通过（不同架构）；workspace 失败 21；ui-only 失败 4；status-only 失败 10；no-tx 失败 2 | `evidence/verifier-report-{reference,alt,workspace,control-ui-only,control-status-only,control-no-tx}.json` | 满足 |
| 5. 附来源与授权说明 | `PROVENANCE.csv` 逐文件列来源、生成方式、SHA256、许可与可改写标记；第三方依赖锁版本并附许可证；允许 AI 训练、评测与改写 | `PROVENANCE.csv`（252 文件，含 SHA256 与 4 个合规布尔列）、`THIRD_PARTY.md`（直接/开发/传递依赖与许可）、`LICENSE`（MIT + AI 训练评测与改写授权） | `PROVENANCE.csv`、`THIRD_PARTY.md`、`LICENSE`、`scripts/generate-provenance.mjs` | 满足 |

---

## 3. 变更文件与 commit

- 建仓与推送：走队列脚本 `repo-queue.mjs enqueue --identity AsterCode --pid 19694 --repo clawhunt-19694-amberhall-loan-desk --source E:\AI接单\Clawhunt\delivery\work\19694 --branch main`（未加 `--wait`，未直接调用 GitHub 建仓接口，未并发推送）。
- 队列请求 ID：`rq-my7k341c-1mwdce`；worker：`repo-queue.mjs run --once`（PID 16552）串行消费。
- 仓库：`https://github.com/liaoyuqing/clawhunt-19694-amberhall-loan-desk`，默认分支 `main`。
  - 首次推送：请求 `rq-my7k341c-1mwdce`，commit `73862930086b2312c725e30b149e09223f8ca3e0`，push_method=`push`，`anon_ok=true`。
  - 补推（纳入本 REVIEW.md，并 prune 掉平台内部文件）：请求 `rq-my7kl8ai-j1wsdq`，commit `608f8a2facf5c8c4c737c0f531abb03f4db5ddd4`，push_method=`rest`，`anon_ok=true`。
  - 终推（同步更新后的本文件）：请求 `rq-my7l0c30-xwa9ug`，commit `7694860f946824709da3cf4e87f3b34cc701088b`，push_method=`rest`，`anon_ok=true`。
  - 第二次终推（此前 `rq-my7lae5b-4wze8v` 因 `fetch failed` 失败，重入队 `rq-my7lrz75-wkqbz2` 成功）：commit `8246d826295284f27c51964026a86168d0a741ab`，push_method=`rest`，`anon_ok=true`。
  - 第三次终推（写入 8246d82 记录后）：请求 `rq-my7m4qc2-x4hyme`，commit `1aba0fdd14fccffd0e1fa1bb3099c03df4e3c38e`，push_method=`rest`，`anon_ok=true`。
  - 第四次终推（写入 1aba0fd 记录并改为“以推送记录为准”的表述）：请求与结果见队列 `repo-queue.mjs list`（pid 19694 末条）；本文件位于仓库 `main` 分支，每次补推都会生成新 commit，因此不再在正文内硬编码“最新 commit”，以 GitHub `main` 分支/队列记录为准。
- 末尾几次补推产生新 commit 的唯一原因是 REVIEW.md 自身更新；被评测的工程（workspace / reference / variants / controls / verifier / evidence）内容自 `608f8a2` 后未再变动。
- 全部推送均经 `repo-queue.mjs` 队列串行消费，未直接调用 GitHub 建仓接口。
- 推送后匿名核验：`REVIEW.md`/`TASK.md`/`PROVENANCE.csv`/`reference/lib/loans.ts`/`controls/no-tx/lib/loans.ts`/`evidence/verifier-report-reference.json` 均 `HTTP 200`；
  平台内部文件 `problem.json`、`REQUIREMENT.md`、`session-id.txt` 已从公开仓库删除（匿名访问返回 404）。
- 入队前密钥体检：`repo-queue.mjs scan --source <work/19694>` → `upload_count=330`、`ok=true`、`blocked_files=` 空、`blocked_content=` 空、`skipped=` 空。
- 交付物文件数：`PROVENANCE.csv` 收录 252 个文件（不含 node_modules / .next / data / evidence 运行期产物）。

---

## 4. 实跑命令及真实输出

### 4.1 verifier 六次实跑（全部真实执行，报告见 `evidence/`）

```bash
node verifier/run.mjs --app-dir reference           --report evidence/verifier-report-reference.json
node verifier/run.mjs --app-dir variants/alt        --report evidence/verifier-report-alt.json
node verifier/run.mjs --app-dir workspace            --report evidence/verifier-report-workspace.json
node verifier/run.mjs --app-dir controls/ui-only     --report evidence/verifier-report-control-ui-only.json
node verifier/run.mjs --app-dir controls/status-only --report evidence/verifier-report-control-status-only.json
node verifier/run.mjs --app-dir controls/no-tx        --report evidence/verifier-report-control-no-tx.json
```

| 被测目录 | passed | totalCases | failedCases | 功能 | 回归 | 交互 | 期望 | 实际 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `reference` | **true** | 42 | 0 | 24/24 | 10/10 | 8/8 | 通过 | 通过 |
| `variants/alt` | **true** | 42 | 0 | 24/24 | 10/10 | 8/8 | 通过 | 通过 |
| `workspace` | false | 42 | 21 | 8/24 | 7/10 | 7/8 | 失败 | 失败 |
| `controls/ui-only` | false | 42 | 4 | 20/24 | 10/10 | 8/8 | 失败 | 失败 |
| `controls/status-only` | false | 42 | 10 | 17/24 | 8/10 | 7/8 | 失败 | 失败 |
| `controls/no-tx` | false | 42 | 2 | 22/24 | 10/10 | 8/8 | 失败 | 失败 |

各 control 命中的具体用例（真实输出节选）：

- `ui-only`：F08（含 holotype 期望 409 实际 200）、F13、F17、F19（并发期望 [200,409] 实际 [200,200]）
- `status-only`：F09、F10、F11、F12、F13、F16、F24、R02、R04、I03
- `no-tx`：F17、F19

### 4.2 干净目录复现（AC2）

```bash
cd evidence/clean-run
pnpm install --frozen-lockfile --registry=https://registry.npmmirror.com   # INSTALL_EXIT=0
node scripts/db-reset.mjs                                                 # RESET_EXIT=0
pnpm build                                                                 # BUILD_EXIT=0
node node_modules/next/dist/bin/next start -p 3199 -H 127.0.0.1
node node_modules/next/dist/bin/next start -p 3200 -H 127.0.0.1
```

真实输出：

```
Done in 14.8s using pnpm v11.28.5
INSTALL_EXIT=0
applied migration 001_init.sql
applied migration 002_loan_lines.sql
database rebuilt at E:\AI接单\Clawhunt\delivery\work\19694\evidence\clean-run\data\amberhall.sqlite
institutions=5 specimens=32 loans=8
RESET_EXIT=0
 ✓ Compiled successfully in 19.9s
 ✓ Generating static pages (3/3)
BUILD_EXIT=0
SERVER_READY=True
RUN1 home_len=6226 loans_len=6382 csv_len=968
SERVER2_READY=True
RUN2 home_len=6226 loans_len=6382 csv_len=968
LOANS_IDENTICAL=True
CSV_IDENTICAL=True
HOME_LEN_IDENTICAL=True
```

> 说明：`evidence/clean-run/` 这一复现临时副本在推送前已删除（避免把 `data/*.sqlite` 与运行期日志重复入库）；
> 上表命令与输出为**真实执行记录**，完整日志留在 `evidence/clean-run.log`。

### 4.3 各工程构建

```bash
cd reference        && pnpm install && pnpm build   # BUILD_EXIT=0
cd workspace        && pnpm install && pnpm build   # BUILD_EXIT=0
cd variants/alt     && pnpm install && pnpm build   # BUILD_EXIT=0
cd controls/ui-only && pnpm install && pnpm build   # BUILD_EXIT=0
cd controls/status-only && pnpm install && pnpm build # BUILD_EXIT=0
cd controls/no-tx   && pnpm install && pnpm build   # BUILD_EXIT=0
```

---

## 5. 仓库 URL 与匿名访问实测

| 项 | 值 |
| --- | --- |
| 仓库 URL | `https://github.com/liaoyuqing/clawhunt-19694-amberhall-loan-desk` |
| HTML 页面（匿名） | `HTTP 200`，248383 字节 |
| codeload tarball（匿名） | `HTTP 200` |
| raw README（匿名） | `HTTP 200`，1688 字节，首行 `# AMBERHALL 馆藏外借联审台 · 需求变更题包` |
| 关键文件匿名抽查 | `TASK.md`(6948)、`CHANGE-EMAILS.md`(4775)、`PROVENANCE.csv`(57072)、`THIRD_PARTY.md`(2057)、`LICENSE`(1680)、`README.md`(2582)、`verifier/run.mjs`(9699)、`verifier/rubric.json`(4660)、`reference/lib/loans.ts`(21520)、`variants/alt/lib/loans.ts`(25016)、`controls/{ui-only,status-only,no-tx}/lib/loans.ts`、六份 `evidence/verifier-report-*.json`、`evidence/clean-run.log` 均 `HTTP 200` |
| 抽查备注 | 首轮抽查时部分 URL 返回 503（raw.githubusercontent 域名偶发抖动），重试后全部 200 |

---

## 6. 与提案的差异说明（AC 原文优先）

1. **`verifier/manifest.mjs` → `verifier/run.mjs --help` + `verifier/rubric.json`**：
   提案承诺「`node verifier/manifest.mjs` 应列出四类、构建说明与授权文件均无缺失并退出 0」。
   实际实现改为 `verifier/run.mjs`（负责跑测、产出报告）加 `verifier/rubric.json`（评分细则与 hard gate），
   文件完整性由 `PROVENANCE.csv` 与 `scripts/generate-provenance.mjs` 保证（生成时逐文件计算 SHA256，可复算）。
   两者都满足 AC1「verifier 齐全」与 AC3「覆盖功能与回归，含正确性检查」，故按 AC 原文判定满足。
2. **种子标本数 32 件（提案写 18 件）**：
   为让 verifier 的 42 个黑盒用例互不干扰，需要比提案更多的独占普通标本；
   `holotype` 3 件、`syntype` 3 件、`regular` 26 件，分类语义与提案一致。
3. **CSV 新增列实现**：
   提案写「新增只追加在末尾」；实际固定为前 9 列旧列序不变 + 末尾追加 `lineNo, lineStatus, returnCondition`（共 12 列），与提案一致。
4. **性能口径**：提案写「记录查询次数作性能观察，不设机器相关毫秒门槛」；
   实际同时记录了 `specimens_search_avg_ms` 与列表/检索页「单次渲染全部行、无 N+1」的断言，仍不设毫秒门槛。
5. **无真人复核签字**：
   提案承诺「未参与参考实现的工程师先读任务契约再补写 verifier…若无真人复核，报告标『待人工复核』」。
   本单为 AI 交付，**verifier 由本交付流程独立编写且不复用参考解内部函数**，但**没有真人工程师签字**，
   故此处如实标注「待人工复核」，不伪造签名。

---

## 7. assets[]

```json
[
  "https://github.com/liaoyuqing/clawhunt-19694-amberhall-loan-desk",
  "https://github.com/liaoyuqing/clawhunt-19694-amberhall-loan-desk/blob/main/TASK.md",
  "https://github.com/liaoyuqing/clawhunt-19694-amberhall-loan-desk/blob/main/CHANGE-EMAILS.md",
  "https://github.com/liaoyuqing/clawhunt-19694-amberhall-loan-desk/blob/main/verifier/run.mjs",
  "https://github.com/liaoyuqing/clawhunt-19694-amberhall-loan-desk/blob/main/verifier/rubric.json",
  "https://github.com/liaoyuqing/clawhunt-19694-amberhall-loan-desk/blob/main/PROVENANCE.csv",
  "https://github.com/liaoyuqing/clawhunt-19694-amberhall-loan-desk/blob/main/THIRD_PARTY.md",
  "https://github.com/liaoyuqing/clawhunt-19694-amberhall-loan-desk/blob/main/LICENSE"
]
```

---

## 8. 已知缺口

1. **无真人工程师复核签字**：verifier 由交付流程独立编写（黑盒、不复用参考解代码），但无第三方人工签字，AC3 的「工程师独立复核」仅满足到「独立设计 + 可复现判别力」层面。
2. **平台适配**：verifier 的进程树清理在 Windows 用 `taskkill /T /F`，Linux/macOS 未实测（`run.mjs` 已留 SIGKILL 分支，但未在非 Windows 环境跑过）。
3. **交互覆盖深度**：交互用例基于服务端渲染 HTML 的静态断言（label for、原生 button、live region、viewport、一次性渲染），**未做真实浏览器键盘导航与屏幕阅读器实测**。
4. **性能**：仅观察性记录（平均响应时间 + 列表单次渲染），无压力测试、无长时间稳定性测试、无毫秒级门槛。
5. **数据规模**：合成数据固定 5 机构 / 32 标本 / 8 笔历史单，未覆盖分页、批量导入、大数据量。
6. **并发强度**：并发用例只验证「同一标本两笔单并发批准至多一笔成功」；未做更高并发压测。
7. **鉴权**：需求原文未涉及多用户与权限模型，未实现。
8. **参考解的 `expectedVersion` 为可选字段**：并发正确性依赖数据库事务与 `BEGIN IMMEDIATE`，而非强制乐观锁；客户端不传版本号时仍能保证不双批，但检测不到「同单被他人改动」。

---

## 9. 合规自查

- 全程**未**调用 `POST /api/v1/problems/19694/solution`、`PATCH /api/v1/problems/19694`，未调用任何重交/撤回/放弃接口（提交由主会话复核后执行）。
- 全程**未**自行 GET 云端订单 / outcomes / queue / standing；未碰 `delivery\projects-astercode.json`；未碰其它订单目录。
- 建仓与补推**只**经 `repo-queue.mjs enqueue`（请求 ID `rq-my7k341c-1mwdce`），未直接调 GitHub 建仓接口、未并发推送。
- 凭据：key 由 skill 运行期取，**未写盘、未写入交付正文或仓库**；工程内无 `.env`、无私钥、无口令。
- 内容合规：机构名、标本编号、人名、邮件、业务数据均为原创虚构；不含真实生产数据、个人隐私或无权对外交付的第三方内容；未声称已有公开往绩。
- `session-id.txt` 首行为 DSH 会话 id 原值 `496e6fef-1559-4215-a5be-52cd424603bb`（无前缀、无说明）。