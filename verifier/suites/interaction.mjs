// 交互与可访问性套件：键盘可达、表单可访问名称、错误提示语义、列表单次渲染无 N+1。
// 性能只做观察性记录（延迟与请求规模），不设与机器相关的硬性毫秒门槛。
import { assert, assertEqual, assertStatus, assertIncludes } from '../lib/harness.mjs';

export function registerInteractionCases(suite) {
  suite.add('I01 表单控件具有可访问名称（label for 关联）', async ({ client }) => {
    const page = await client.get('/loans/new');
    assertStatus(page, 200, '新建页应返回 200');
    const labels = [...page.text.matchAll(/<label[^>]*for="([^"]+)"/g)].map((match) => match[1]);
    assert(labels.length >= 4, '新建页至少应有 4 个关联标签，实际 ' + labels.length);
    const ids = [...page.text.matchAll(/id="([^"]+)"/g)].map((match) => match[1]);
    for (const target of labels) {
      assert(ids.includes(target), 'label for=' + target + ' 应有同名控件');
    }
  });

  suite.add('I02 交互控件使用原生可聚焦元素', async ({ client }) => {
    const page = await client.get('/loans');
    assertStatus(page, 200, '借展单页应返回 200');
    assertIncludes(page.text, '<button', '操作入口应为原生 button（可键盘聚焦）');
    assert(!/<div[^>]*onclick/i.test(page.text), '不应使用 div+onclick 模拟按钮');
  });

  suite.add('I03 详情页按行状态给出对应的流转入口', async ({ client }) => {
    const list = await client.get('/api/loans');
    const shipped = list.json.loans.find((item) => item.status === 'shipped');
    assert(shipped, '种子数据应含已交运借展单');
    const page = await client.get('/loans/' + shipped.id);
    assertStatus(page, 200, '详情页应返回 200');
    assertIncludes(page.text, '归还', '已交运行的详情页应给出归还入口');
    assertIncludes(page.text, '验状', '归还入口应说明验状要求');
  });

  suite.add('I04 客户端错误提示使用 role=alert 语义', async ({ client }) => {
    const page = await client.get('/loans');
    assertIncludes(page.text, 'role="alert"', '错误提示应使用 role=alert');
    assertIncludes(page.text, 'role="status"', '成功提示应使用 role=status');
  });

  suite.add('I05 借展单列表单次请求渲染全部行（无 N+1 拉取）', async ({ client }) => {
    const list = await client.get('/api/loans');
    const page = await client.get('/loans');
    assertStatus(page, 200, '借展单页应返回 200');
    const codes = list.json.loans.map((loan) => loan.code);
    const missing = codes.filter((code) => !page.text.includes(code));
    assertEqual(missing.length, 0, '列表页应一次渲染全部借展单编号，缺失: ' + missing.join(','));
  });

  suite.add('I06 检索页一次渲染全部标本', async ({ client }) => {
    const list = await client.get('/api/specimens');
    const page = await client.get('/specimens');
    assertStatus(page, 200, '检索页应返回 200');
    const codes = list.json.specimens.map((item) => item.code);
    const missing = codes.filter((code) => !page.text.includes(code));
    assertEqual(missing.length, 0, '检索页应一次渲染全部标本编号，缺失: ' + missing.slice(0, 5).join(','));
  });

  suite.add('I07 窄屏可用：页面声明视口并含可读标签', async ({ client }) => {
    const page = await client.get('/loans/new');
    assertIncludes(page.text, 'name="viewport"', '应声明 viewport 以适配窄屏');
    assertIncludes(page.text, 'aria-label', '复选框等控件应带可访问名称');
  });

  suite.add('I08 响应时间观察（记录均值，不设毫秒门槛）', async ({ client, metrics }) => {
    const samples = [];
    for (let index = 0; index < 10; index += 1) {
      const started = Date.now();
      const response = await client.get('/api/specimens?q=AM-1');
      samples.push(Date.now() - started);
      assertStatus(response, 200, '检索应稳定返回 200');
    }
    const average = Math.round(samples.reduce((sum, value) => sum + value, 0) / samples.length);
    metrics.observations.push({ name: 'specimens_search_avg_ms', average, samples });
    assert(average < 5000, '检索平均耗时应在合理范围，实际 ' + average + 'ms');
  });

  return suite;
}