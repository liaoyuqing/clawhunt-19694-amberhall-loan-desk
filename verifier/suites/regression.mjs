// 回归套件：旧版单标本流程、旧字段、旧检索与 CSV 列序必须保持可用。
import { assert, assertEqual, assertStatus, assertIncludes } from '../lib/harness.mjs';

export function registerRegressionCases(suite) {
  suite.add('R01 历史借展单仍在且编号与字段不变', async ({ client }) => {
    const response = await client.get('/api/loans');
    assertStatus(response, 200, '借展单列表应返回 200');
    const loans = response.json.loans;
    assert(loans.length >= 8, '历史借展单应保留');
    const legacy = loans.find((loan) => loan.code === 'AH-1001');
    assert(legacy, '应仍存在 AH-1001');
    assertEqual(legacy.requester, '陈砚', '旧字段 requester 保持');
    assertEqual(legacy.outboundAt, '2026-01-05', '旧字段 outboundAt 保持');
    assertEqual(legacy.dueAt, '2026-03-06', '旧字段 dueAt 保持');
    assertEqual(legacy.lines.length, 1, '旧单迁移为单行');
  });

  suite.add('R02 旧单状态语义保持（已归还/已驳回/已交运）', async ({ client }) => {
    const response = await client.get('/api/loans');
    const byCode = Object.fromEntries(response.json.loans.map((loan) => [loan.code, loan]));
    assertEqual(byCode['AH-1004'].status, 'completed', '已完成旧单应为 completed');
    assertEqual(byCode['AH-1005'].status, 'rejected', '已驳回旧单应为 rejected');
    assertEqual(byCode['AH-1003'].status, 'shipped', '已交运旧单应为 shipped');
    assertEqual(byCode['AH-1002'].status, 'approved', '已批准旧单应为 approved');
    assertEqual(byCode['AH-1001'].status, 'submitted', '待审核旧单应为 submitted');
  });

  suite.add('R03 旧单详情仍可打开且含时间线', async ({ client }) => {
    const list = await client.get('/api/loans');
    const legacy = list.json.loans.find((loan) => loan.code === 'AH-1003');
    const detail = await client.get('/api/loans/' + legacy.id);
    assertStatus(detail, 200, '旧单详情应返回 200');
    assert(detail.json.loan.events.length > 0, '旧单应保留历史时间线');
  });

  suite.add('R04 旧单可继续走新的整单审批（不回归）', async ({ client }) => {
    const list = await client.get('/api/loans');
    const legacy = list.json.loans.find((loan) => loan.code === 'AH-1001');
    const approve = await client.post('/api/loans/' + legacy.id + '/approve', {});
    assertStatus(approve, 200, '普通标本旧单应可批准');
    assertEqual(approve.json.loan.status, 'approved', '旧单批准后状态正确');
  });

  suite.add('R05 CSV 保留旧列序且新列追加在末尾', async ({ client }) => {
    const response = await client.get('/api/export/loans.csv');
    assertStatus(response, 200, 'CSV 导出应返回 200');
    const lines = response.text.trim().split('\n');
    const header = lines[0].split(',');
    assertEqual(header[0], 'loanCode', '第 1 列应为 loanCode');
    assertEqual(header[1], 'institution', '第 2 列应为 institution');
    assertEqual(header[2], 'status', '第 3 列应为 status');
    assertEqual(header[3], 'specimenCode', '第 4 列应为 specimenCode');
    assertEqual(header[4], 'specimenName', '第 5 列应为 specimenName');
    assertEqual(header[5], 'category', '第 6 列应为 category');
    assertEqual(header[6], 'outboundAt', '第 7 列应为 outboundAt');
    assertEqual(header[7], 'dueAt', '第 8 列应为 dueAt');
    assertEqual(header[8], 'createdAt', '第 9 列应为 createdAt');
    assertEqual(header.length, 12, '旧 9 列 + 新增 3 列');
    assertEqual(header[9], 'lineNo', '新增列从第 10 列开始');
    assertEqual(header[10], 'lineStatus', '新增列顺序固定');
    assertEqual(header[11], 'returnCondition', '新增列顺序固定');
  });

  suite.add('R06 CSV 每行对应一条标本行且含旧单', async ({ client }) => {
    const response = await client.get('/api/export/loans.csv');
    const lines = response.text.trim().split('\n');
    assert(lines.length > 8, 'CSV 应含多条数据行');
    assertIncludes(response.text, 'AH-1001', 'CSV 应含旧单编号');
    assertIncludes(response.text, 'AM-101', 'CSV 应含标本编号');
    const dataLines = lines.slice(1);
    assert(dataLines.every((line) => line.split(',').length === 12), '每行应有 12 列');
  });

  suite.add('R07 机构列表保持 5 家且代码稳定', async ({ client }) => {
    const response = await client.get('/api/institutions');
    assertStatus(response, 200, '机构列表应返回 200');
    const institutions = response.json.institutions;
    assertEqual(institutions.length, 5, '机构数量应为 5');
    assertEqual(institutions[0].code, 'NIM', '机构代码保持');
  });

  suite.add('R08 馆藏检索旧参数仍可用（q 与空条件）', async ({ client }) => {
    const all = await client.get('/api/specimens');
    assertStatus(all, 200, '无参数检索应返回 200');
    const byLocality = await client.get('/api/specimens?q=' + encodeURIComponent('琥珀谷'));
    assert(byLocality.json.specimens.length >= 5, '按产地检索应命中多件');
    const byCategory = await client.get('/api/specimens?category=holotype');
    assert(byCategory.json.specimens.length >= 3, '按类别过滤应命中多件');
    assert(byCategory.json.specimens.every((item) => item.category === 'holotype'), '过滤结果应全为 holotype');
  });

  suite.add('R09 首页与关键页面可访问且含核心入口', async ({ client }) => {
    for (const path of ['/', '/loans', '/loans/new', '/specimens']) {
      const response = await client.get(path);
      assertStatus(response, 200, path + ' 应返回 200');
      assertIncludes(response.text, 'AMBERHALL', path + ' 应含馆名标识');
    }
  });

  suite.add('R10 借展单详情页可访问', async ({ client }) => {
    const list = await client.get('/api/loans');
    const first = list.json.loans[0];
    const page = await client.get('/loans/' + first.id);
    assertStatus(page, 200, '详情页应返回 200');
    assertIncludes(page.text, first.code, '详情页应含借展单编号');
  });

  return suite;
}