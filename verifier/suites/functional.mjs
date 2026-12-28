// 功能套件：多标本申请、整单原子批准、重点标本阻断、部分流转、验状与隔离、并发。
// 全部通过 HTTP 黑盒断言：不读被测工程内部表、不复用其校验函数。
// 用例之间用「独占标本分配」避免相互干扰。
import { assert, assertEqual, assertStatus, assertDeepEqual } from '../lib/harness.mjs';

const BASE_DATE = '2026-06-01';
const DUE_DATE = '2026-12-31';

async function createLoan(client, specimenIds, overrides = {}) {
  const payload = {
    institutionId: overrides.institutionId ?? 1,
    requester: overrides.requester ?? '验证员',
    purpose: overrides.purpose ?? '验收测试',
    outboundAt: overrides.outboundAt ?? BASE_DATE,
    dueAt: overrides.dueAt ?? DUE_DATE,
    specimenIds,
  };
  const response = await client.post('/api/loans', payload);
  assertStatus(response, 201, '创建借展单应返回 201');
  assert(response.json && response.json.loan, '创建响应应包含 loan 对象');
  return response.json.loan;
}

// 从当前空闲（不在借）标本中分配 n 件，返回标本 id 列表。
async function allocate(context, n) {
  const response = await context.client.get('/api/specimens');
  assertStatus(response, 200, '标本列表应返回 200');
  // 只取普通标本：holotype 永远不可批准，另有用例专门检查它的阻断行为。
  const candidates = response.json.specimens.filter((item) => !item.onLoan && !item.quarantined && item.category === 'regular' && !context.used.has(item.id));
  assert(candidates.length >= n, '空闲标本不足，无法分配 ' + n + ' 件');
  const picked = candidates.slice(0, n);
  for (const item of picked) context.used.add(item.id);
  return picked.map((item) => item.id);
}

export function registerFunctionalCases(suite) {
  suite.add('F01 馆藏检索返回全部合成标本且分类可分辨', async ({ client }) => {
    const response = await client.get('/api/specimens');
    assertStatus(response, 200, '检索接口应返回 200');
    const specimens = response.json.specimens;
    assert(specimens.length >= 18, '种子标本数量应不少于 18 件');
    assert(specimens.some((item) => item.category === 'holotype'), '应含 holotype 标本');
    assert(specimens.some((item) => item.category === 'syntype'), '应含 syntype 标本');
    assert(specimens.some((item) => item.category === 'regular'), '应含 regular 标本');
    assert(specimens.every((item) => typeof item.code === 'string' && item.code.startsWith('AM-')), '标本编号应统一前缀');
  });

  suite.add('F02 关键词检索命中子串并可按编号过滤', async ({ client }) => {
    const byCode = await client.get('/api/specimens?q=AM-107');
    assertStatus(byCode, 200, '检索应返回 200');
    assertEqual(byCode.json.specimens.length, 1, '按编号检索应唯一命中');
    assertEqual(byCode.json.specimens[0].code, 'AM-107', '命中编号');
    const byName = await client.get('/api/specimens?q=' + encodeURIComponent('琥珀'));
    assert(byName.json.specimens.length >= 10, '按名称检索应命中多件');
  });

  suite.add('F03 一次申请可含多件标本并生成多行', async (context) => {
    const ids = await allocate(context, 3);
    const loan = await createLoan(context.client, ids);
    assertEqual(loan.lines.length, 3, '应生成 3 行');
    assertEqual(loan.status, 'submitted', '新单整单状态应为 submitted');
    assert(loan.lines.every((line) => line.status === 'requested'), '各行初始为 requested');
    assertDeepEqual(loan.lines.map((line) => line.lineNo), [1, 2, 3], '行号应连续');
  });

  suite.add('F04 超过 6 件标本整单拒收', async ({ client }) => {
    const response = await client.post('/api/loans', {
      institutionId: 1, requester: '验证员', purpose: '越界测试',
      outboundAt: BASE_DATE, dueAt: DUE_DATE,
      specimenIds: [7, 8, 9, 10, 11, 12, 13],
    });
    assertStatus(response, 400, '7 件应被拒收');
  });

  suite.add('F05 同一标本重复出现在一单内整单拒收', async ({ client }) => {
    const response = await client.post('/api/loans', {
      institutionId: 1, requester: '验证员', purpose: '重复行测试',
      outboundAt: BASE_DATE, dueAt: DUE_DATE,
      specimenIds: [7, 7],
    });
    assertStatus(response, 400, '重复标本应被拒收');
  });

  suite.add('F06 空标本列表被拒收', async ({ client }) => {
    const response = await client.post('/api/loans', {
      institutionId: 1, requester: '验证员', purpose: '空列表测试',
      outboundAt: BASE_DATE, dueAt: DUE_DATE, specimenIds: [],
    });
    assertStatus(response, 400, '空列表应被拒收');
  });

  suite.add('F07 非法日期与倒置区间被拒收', async ({ client }) => {
    const badDate = await client.post('/api/loans', {
      institutionId: 1, requester: '验证员', purpose: '日期校验',
      outboundAt: '2026-13-01', dueAt: DUE_DATE, specimenIds: [7],
    });
    assertStatus(badDate, 400, '非法月份应被拒收');
    const reversed = await client.post('/api/loans', {
      institutionId: 1, requester: '验证员', purpose: '区间校验',
      outboundAt: '2026-10-01', dueAt: '2026-09-01', specimenIds: [7],
    });
    assertStatus(reversed, 400, '倒置区间应被拒收');
  });

  suite.add('F08 含 holotype 的整单批准被拒且返回全部 blockers', async (context) => {
    const ids = await allocate(context, 2);
    const holotype = await context.client.get('/api/specimens?q=AM-101');
    const holotypeId = holotype.json.specimens[0].id;
    const loan = await createLoan(context.client, [ids[0], holotypeId]);
    const response = await context.client.post('/api/loans/' + loan.id + '/approve', {});
    assertStatus(response, 409, '含 holotype 应被拒');
    const blockers = response.json.error.blockers;
    assert(Array.isArray(blockers) && blockers.length > 0, '应返回 blockers 列表');
    assert(blockers.some((item) => String(item).includes('AM-101')), 'blockers 应指出 holotype 标本');
    const after = await context.client.get('/api/loans/' + loan.id);
    assertEqual(after.json.loan.status, 'submitted', '被拒后整单状态不变');
    assert(after.json.loan.lines.every((line) => line.status === 'requested'), '被拒后各行状态不变');
  });

  suite.add('F09 正常标本可整单批准且状态由行派生', async (context) => {
    const ids = await allocate(context, 2);
    const loan = await createLoan(context.client, ids);
    const approve = await context.client.post('/api/loans/' + loan.id + '/approve', {});
    assertStatus(approve, 200, '普通标本应可批准');
    assertEqual(approve.json.loan.status, 'approved', '整单状态应为 approved');
    assert(approve.json.loan.lines.every((line) => line.status === 'approved'), '各行应为 approved');
    const again = await context.client.post('/api/loans/' + loan.id + '/approve', {});
    assertStatus(again, 409, '重复批准应被拒');
  });

  suite.add('F10 部分交运显示部分进度且整单不回到待批', async (context) => {
    const ids = await allocate(context, 2);
    const loan = await createLoan(context.client, ids);
    await context.client.post('/api/loans/' + loan.id + '/approve', {});
    const ship = await context.client.post('/api/loans/' + loan.id + '/ship', { specimenId: ids[0] });
    assertStatus(ship, 200, '交运应成功');
    assertEqual(ship.json.loan.status, 'partially_shipped', '整单应为部分交运');
    assertEqual(ship.json.loan.lines.filter((line) => line.status === 'shipped').length, 1, '一行应已交运');
    assertEqual(ship.json.loan.lines.filter((line) => line.status === 'approved').length, 1, '另一行仍待交运');
  });

  suite.add('F11 重复交运返回 409', async (context) => {
    const ids = await allocate(context, 1);
    const loan = await createLoan(context.client, ids);
    await context.client.post('/api/loans/' + loan.id + '/approve', {});
    assertStatus(await context.client.post('/api/loans/' + loan.id + '/ship', { specimenId: ids[0] }), 200, '首次交运成功');
    assertStatus(await context.client.post('/api/loans/' + loan.id + '/ship', { specimenId: ids[0] }), 409, '重复交运应 409');
  });

  suite.add('F12 未交运不可归还', async (context) => {
    const ids = await allocate(context, 1);
    const loan = await createLoan(context.client, ids);
    await context.client.post('/api/loans/' + loan.id + '/approve', {});
    assertStatus(await context.client.post('/api/loans/' + loan.id + '/return', { specimenId: ids[0], condition: 'A' }), 409, '未交运归还应 409');
  });

  suite.add('F13 归还验状 C 自动隔离并阻止后续批准', async (context) => {
    const ids = await allocate(context, 1);
    const loan = await createLoan(context.client, ids);
    await context.client.post('/api/loans/' + loan.id + '/approve', {});
    await context.client.post('/api/loans/' + loan.id + '/ship', { specimenId: ids[0] });
    const returned = await context.client.post('/api/loans/' + loan.id + '/return', { specimenId: ids[0], condition: 'C' });
    assertStatus(returned, 200, '归还应成功');
    assertEqual(returned.json.loan.lines[0].returnCondition, 'C', '行应记录验状 C');
    assertEqual(returned.json.loan.status, 'completed', '整单应为 completed');
    const specimen = await context.client.get('/api/specimens/' + ids[0]);
    assertEqual(specimen.json.specimen.quarantined, true, '标本应处于隔离');
    const next = await createLoan(context.client, [ids[0]]);
    const blocked = await context.client.post('/api/loans/' + next.id + '/approve', {});
    assertStatus(blocked, 409, '隔离标本所在新单应被拒');
    const after = await context.client.get('/api/loans/' + next.id);
    assert(after.json.loan.lines.every((line) => line.status === 'requested'), '被拒后各行不得批准');
  });

  suite.add('F14 验状 A/B 不触发隔离', async (context) => {
    const ids = await allocate(context, 1);
    const loan = await createLoan(context.client, ids);
    await context.client.post('/api/loans/' + loan.id + '/approve', {});
    await context.client.post('/api/loans/' + loan.id + '/ship', { specimenId: ids[0] });
    const returned = await context.client.post('/api/loans/' + loan.id + '/return', { specimenId: ids[0], condition: 'B' });
    assertStatus(returned, 200, '归还应成功');
    const specimen = await context.client.get('/api/specimens/' + ids[0]);
    assertEqual(specimen.json.specimen.quarantined, false, '不应隔离');
  });

  suite.add('F15 非法验状值被拒收', async (context) => {
    const ids = await allocate(context, 1);
    const loan = await createLoan(context.client, ids);
    await context.client.post('/api/loans/' + loan.id + '/approve', {});
    await context.client.post('/api/loans/' + loan.id + '/ship', { specimenId: ids[0] });
    assertStatus(await context.client.post('/api/loans/' + loan.id + '/return', { specimenId: ids[0], condition: 'D' }), 400, 'D 应被拒');
    assertStatus(await context.client.post('/api/loans/' + loan.id + '/return', { specimenId: ids[0] }), 400, '缺验状应被拒');
  });

  suite.add('F16 驳回需理由且状态落到行', async (context) => {
    const ids = await allocate(context, 1);
    const loan = await createLoan(context.client, ids);
    const noReason = await context.client.post('/api/loans/' + loan.id + '/reject', {});
    assertStatus(noReason, 400, '缺理由应被拒');
    const rejected = await context.client.post('/api/loans/' + loan.id + '/reject', { reason: '排期冲突' });
    assertStatus(rejected, 200, '驳回应成功');
    assertEqual(rejected.json.loan.status, 'rejected', '整单应为 rejected');
    assertEqual(rejected.json.loan.rejectReason, '排期冲突', '应记录驳回理由');
  });

  suite.add('F17 区间重叠的同标本申请被拒（闭区间端点相交）', async (context) => {
    const ids = await allocate(context, 1);
    const first = await createLoan(context.client, ids, { outboundAt: '2026-01-01', dueAt: '2026-06-30' });
    assertStatus(await context.client.post('/api/loans/' + first.id + '/approve', {}), 200, '首个单应可批准');
    const overlap = await createLoan(context.client, ids, { outboundAt: '2026-06-30', dueAt: '2026-12-31' });
    const response = await context.client.post('/api/loans/' + overlap.id + '/approve', {});
    assertStatus(response, 409, '端点相接应判为冲突');
    const after = await context.client.get('/api/loans/' + overlap.id);
    assertEqual(after.json.loan.status, 'submitted', '被拒后不得部分批准');
  });

  suite.add('F18 区间不重叠的同标本申请可批准', async (context) => {
    const ids = await allocate(context, 1);
    const first = await createLoan(context.client, ids, { outboundAt: '2026-01-01', dueAt: '2026-03-31' });
    assertStatus(await context.client.post('/api/loans/' + first.id + '/approve', {}), 200, '首个单应可批准');
    const later = await createLoan(context.client, ids, { outboundAt: '2026-04-01', dueAt: '2026-09-30' });
    assertStatus(await context.client.post('/api/loans/' + later.id + '/approve', {}), 200, '不重叠应可批准');
  });

  suite.add('F19 同一标本并发批准至多一笔成功且无半写', async (context) => {
    const ids = await allocate(context, 1);
    const a = await createLoan(context.client, ids, { outboundAt: '2026-01-01', dueAt: '2026-06-30' });
    const b = await createLoan(context.client, ids, { outboundAt: '2026-01-01', dueAt: '2026-06-30' });
    const [ra, rb] = await Promise.all([
      context.client.post('/api/loans/' + a.id + '/approve', {}),
      context.client.post('/api/loans/' + b.id + '/approve', {}),
    ]);
    assertDeepEqual([ra.status, rb.status].sort(), [200, 409], '并发批准应一成一败');
    const loserId = ra.status === 409 ? a.id : b.id;
    const loser = await context.client.get('/api/loans/' + loserId);
    assertEqual(loser.json.loan.status, 'submitted', '失败方不得留下半写');
    assert(loser.json.loan.lines.every((line) => line.status === 'requested'), '失败方各行不得已批准');
  });

  suite.add('F20 版本冲突返回 409', async (context) => {
    const ids = await allocate(context, 1);
    const loan = await createLoan(context.client, ids);
    assertStatus(await context.client.post('/api/loans/' + loan.id + '/approve', { expectedVersion: 999 }), 409, '过期版本应 409');
  });

  suite.add('F21 详情时间线记录创建/批准/交运/归还', async (context) => {
    const ids = await allocate(context, 1);
    const loan = await createLoan(context.client, ids);
    await context.client.post('/api/loans/' + loan.id + '/approve', {});
    await context.client.post('/api/loans/' + loan.id + '/ship', { specimenId: ids[0] });
    await context.client.post('/api/loans/' + loan.id + '/return', { specimenId: ids[0], condition: 'A' });
    const detail = await context.client.get('/api/loans/' + loan.id);
    const types = detail.json.loan.events.map((event) => event.type);
    assert(types.includes('created'), '应含创建事件');
    assert(types.includes('approved'), '应含批准事件');
    assert(types.includes('line_shipped'), '应含交运事件');
    assert(types.includes('line_returned'), '应含归还事件');
  });

  suite.add('F22 未知借展单返回 404', async ({ client }) => {
    assertStatus(await client.get('/api/loans/999999'), 404, '不存在的借展单应 404');
  });

  suite.add('F23 未知标本返回 404', async ({ client }) => {
    assertStatus(await client.get('/api/specimens/999999'), 404, '不存在的标本应 404');
  });

  suite.add('F24 解除隔离须填原因且之后可再批准', async (context) => {
    const ids = await allocate(context, 1);
    const loan = await createLoan(context.client, ids);
    await context.client.post('/api/loans/' + loan.id + '/approve', {});
    await context.client.post('/api/loans/' + loan.id + '/ship', { specimenId: ids[0] });
    await context.client.post('/api/loans/' + loan.id + '/return', { specimenId: ids[0], condition: 'C' });
    const noReason = await context.client.post('/api/specimens/' + ids[0] + '/release-quarantine', {});
    assertStatus(noReason, 400, '解除隔离缺原因应被拒');
    const released = await context.client.post('/api/specimens/' + ids[0] + '/release-quarantine', { reason: '消杀处理完成' });
    assertStatus(released, 200, '解除隔离应成功');
    assertEqual(released.json.specimen.quarantined, false, '解除后不应隔离');
    const next = await createLoan(context.client, [ids[0]]);
    assertStatus(await context.client.post('/api/loans/' + next.id + '/approve', {}), 200, '解除隔离后应可批准');
  });

  return suite;
}