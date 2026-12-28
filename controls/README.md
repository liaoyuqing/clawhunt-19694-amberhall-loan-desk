# 反规避对照组（controls）

本目录是三个**残缺实现**，用于验证 verifier 具备判别力（AC4）。每个 control 都从参考解复制而来，
只改动一处「看似能过演示、实则能被直调接口绕过」的缺陷：

| 目录 | 残缺点 | 预期被哪些用例抓到 |
| --- | --- | --- |
| `ui-only/` | 只在界面上把「批准」按钮置灰，服务端不做 holotype / 隔离 / 区间重叠校验 | F08、F13、F17、F19 |
| `status-only/` | 只把整单 `status` 字段写成请求态，不派生行状态，也不做行级流转 | F03、F10、F11、F12、F13 |
| `no-tx/` | 批准时不复查占用区间、不用事务（先查后写），并发下可能双写或半写 | F19 |

运行方式与参考解完全一致：

```bash
node ../verifier/run.mjs --app-dir controls/ui-only --report ../evidence/verifier-report-control-ui-only.json
```

期望：三个 control 的 verifier 退出码均为非 0，且报告里 `passed` 为 `false`。
若某个 control 竟然被判通过，说明 verifier 判别力不足，需要补充用例。
