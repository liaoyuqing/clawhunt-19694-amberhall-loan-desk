# 题目包：AMBERHALL 馆藏外借联审台（需求变更·Next.js 全栈）

> 本目录是一道可独立交付、独立评测的「需求变更」全栈题。
> 全部场景、机构、标本、业务数据均为**虚构合成**，不含真实馆藏记录、个人隐私或有效凭证。

## 目录结构

```
TASK.md                    本文件：题面与交付契约
CHANGE-EMAILS.md          四封业务邮件（需求变更的全部来源）
workspace/                初始工程（待改造，含缺陷）
reference/                参考解（完整修复工程）
variants/alt/             另一份正确实现（事件溯源架构）
controls/                 三个反规避对照（残缺实现，必须被 verifier 判失败）
verifier/                 独立 verifier（黑盒自动测试 + rubric）
evidence/                 实跑证据（报告 JSON、干净复现日志）
PROVENANCE.csv            逐文件来源与授权
THIRD_PARTY.md            第三方依赖与许可证
LICENSE                   本题包授权
README.md                 构建与运行说明
```

## 背景

虚构的「琥珀自然史馆（AMBERHALL）」有一张**馆藏外借联审台**。当前工程实现了旧版规则：
一张借展单只对应**一件标本**，整单状态直接写在借展单上。

馆方随后在四封邮件里提出了一连串变更（见 `CHANGE-EMAILS.md`）：

1. 一次申请可包含**多件标本**，各件**独立流转**（分次交运、分次归还）；
2. **模式标本（holotype）**不得外借，且不得部分批准；
3. 归还时必须登记**验状 A/B/C**，验状 C 的标本自动**隔离**，隔离未解除不得批准；
4. 同一标本在**闭区间 `[outbound, due]`** 内不得被两笔借展单同时占用，且并发批准必须**至多一笔成功**。

初始工程 `workspace/` 只实现了旧版规则，**不包含**上述任何新能力（这就是本题的「缺陷」）。

## 任务

在 `workspace/` 基础上完成需求变更，使其满足 `CHANGE-EMAILS.md` 中四封邮件的**全部**要求，
并且**不得破坏**旧版已有能力（旧检索、旧字段、旧 CSV 列序、历史单据语义）。

### 必须满足的行为契约

下面以「请求 → 应答」的形式给出可测契约。评测只看 HTTP 行为与页面/CSV 输出，不看内部实现。

#### A. 多标本申请与行级流转

- `POST /api/loans` 接受 `specimenIds`（数组）。合法区间为 **1 至 6** 件。
- 数组内出现重复标本、或件数越界 → **400**，整单不创建。
- 借展单创建后返回 `lines` 数组，每行含 `lineNo`（从 1 连续递增）、`specimenId`、`specimenCode`、`status`。
- 各行 `status` 取值：`requested` / `approved` / `rejected` / `shipped` / `returned`。
- **整单 `status` 必须由各行状态派生**，不允许外部直接写入。派生规则：
  - 全为 `requested` → `submitted`
  - 全为 `approved` → `approved`
  - 全为 `rejected` → `rejected`
  - 全部 `shipped` → `shipped`；`shipped` 与 `approved` 混合 → `partially_shipped`
  - 全部 `returned` → `completed`；`returned` 与其它混合 → `partially_returned`
- `POST /api/loans/{id}/ship` body `{ specimenId }`：只把**该行**置为 `shipped`；重复交运同一行 → **409**。
- `POST /api/loans/{id}/return` body `{ specimenId, condition }`：只把该行置为 `returned` 并记录验状；
  未交运就归还 → **409**；`condition` 只接受 `A` / `B` / `C`，其它值 → **400**。

#### B. 模式标本红线与整单原子性

- 若某一行是 `holotype` 标本，`POST /api/loans/{id}/approve` 必须 **409**，
  且响应 `error.blockers` 中列出该标本（形如 `HOLOTYPE:AM-101`）。
- 被拒时**不得部分批准**：所有行仍为 `requested`，整单仍为 `submitted`。

#### C. 验状与隔离

- 归还 `condition = "C"` → 该标本自动进入**隔离**，在标本详情里可见 `quarantined = true`。
- 隔离未解除时，该标本不能出现在任何新借展单的批准结果中 → **409**。
- `POST /api/specimens/{id}/release-quarantine` body `{ reason }`：`reason` 为空 → **400**；
  解除后标本不再隔离，且可被正常批准；解除动作要留时间线记录（`quarantine_released`）。

#### D. 区间占用与并发

- 同一标本在两笔借展单上的占用区间为闭区间 `[outbound, due]`。
  若两区间**相交**（含端点相接，如 `[01-01, 06-30]` 与 `[06-30, 12-31]`），后批准者 → **409**。
- 区间**不相交**（如 `[01-01, 03-31]` 与 `[04-01, 09-30]`）→ 后批准者正常 **200**。
- 同一标本**并发**批准两笔借展单：**至多一笔 200**，另一笔 **409**，
  且失败方不得留下半写状态（各行仍为 `requested`、整单仍为 `submitted`）。
- 支持可选请求字段 `expectedVersion`：与当前版本不符 → **409**（`VERSION_CONFLICT`）。

#### E. 不得回归的旧能力

- 馆藏检索 `GET /api/specimens?q=&category=`：编号 / 名称 / 产地子串命中，类别过滤生效。
- 历史借展单仍在，编号（`AH-1001` 等）、`requester`、`outboundAt`、`dueAt` 等字段不变。
- 历史单据状态语义保持：已归还 → `completed`，已驳回 → `rejected`，已交运 → `shipped`，已批准 → `approved`，待审 → `submitted`。
- `GET /api/export/loans.csv`：**前 9 列顺序不变**
  （`loanCode, institution, status, specimenCode, specimenName, category, outboundAt, dueAt, createdAt`），
  新增列**只能追加在末尾**（`lineNo, lineStatus, returnCondition`）。CSV 每行对应一条**标本行**。
- `GET /api/institutions` 仍返回 5 家机构，代码不变。

#### F. 界面

- 新建单页能一次选择多件标本（上限 6）。
- 借展单详情页展示各行状态，并按行状态给出对应的流转入口（交运 / 归还）。
- 表单控件有关联的可访问名称；错误提示使用 `role="alert"`，成功提示使用 `role="status"`。

### 时间与幂等

- 借出日期与应还日期由**请求显式传入**，不读系统时钟，因此同一输入多次运行结果一致。
- 冲突类错误统一返回 **409**，校验类错误返回 **400**，资源不存在返回 **404**。

## 评测方式

评测使用本目录下的 `verifier/`（**黑盒**：只通过 HTTP、页面 HTML、CSV 观察行为，
不读被测工程的内部表、不复用被测工程的校验函数）。

```bash
node verifier/run.mjs --app-dir reference --report evidence/report.json
```

期望退出码 `0`。`verifier/rubric.json` 给出逐条评分细则。

## 环境要求

- Node.js ≥ 22.5（使用内置 `node:sqlite`，无需额外数据库服务）
- pnpm 9+（也可用 npm；`package-lock.json` 不提供，请用 `pnpm install --frozen-lockfile`）
- 依赖安装后 `node scripts/db-reset.mjs` 重建数据库，`pnpm build` 构建，`pnpm start` 启动。
