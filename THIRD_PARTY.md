# 第三方依赖与许可证

本题目包的**代码、文案、合成业务数据**全部为原创（见 `PROVENANCE.csv` 与 `LICENSE`）。
以下仅为构建与运行所依赖的第三方开源包，均通过 npm 公共 registry 获取，
版本已在各工程的 `package.json` 与 `pnpm-lock.yaml` 中锁定。

## 直接依赖

| 包 | 版本 | 许可证 | 用途 |
| --- | --- | --- | --- |
| `next` | 15.5.31 | MIT | App Router 框架、构建与运行时 |
| `react` | 19.1.10 | MIT | UI 运行时 |
| `react-dom` | 19.1.10 | MIT | DOM 渲染 |

## 开发依赖

| 包 | 版本 | 许可证 | 用途 |
| --- | --- | --- | --- |
| `typescript` | 5.9.3 | Apache-2.0 | 类型检查（`tsc --noEmit` 由 Next 构建调用） |
| `@types/node` | 22.20.8 | MIT | Node 类型声明 |
| `@types/react` | 19.3.4 | MIT | React 类型声明 |
| `@types/react-dom` | 19.3.0 | MIT | React DOM 类型声明 |

## 传递依赖

`next` 的传递依赖（`@next/env`、`@next/swc-*`、`@swc/*`、`postcss`、`styled-jsx`、`@img/*` 等）
同样以 MIT 为主，个别为 Apache-2.0 或 BSD 风格。
完整清单与各自许可证可用以下命令在本工程目录复现：

```bash
pnpm licenses list --json
```

精确版本与解析结果见 `reference/pnpm-lock.yaml`（其余工程同）。

## 运行时依赖的系统能力

- **Node.js ≥ 22.5 的内置 `node:sqlite`**：Node.js 官方模块（MIT 许可，随 Node 发行），
  用于本地文件数据库。无需安装额外数据库服务。
- 未使用任何外部 API、云服务、鉴权服务或付费数据源。

## 不含的内容

- 不含任何真实馆藏记录、标本照片、采集记录或数据库导出；
- 不含任何真实姓名、身份证、联系方式等个人隐私（邮件与申请人是虚构角色名）；
- 不含任何有效凭证（无 API Key、无口令、无私钥、无 `.env` 文件）；
- 不含任何无权对外交付的第三方内容。

## 字体与图形

界面仅使用系统字体栈，未内嵌第三方字体文件；无外部图片资源。
