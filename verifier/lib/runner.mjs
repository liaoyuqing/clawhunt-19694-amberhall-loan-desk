// 用例登记与执行：每个用例独立记录期望、实际与结论。
export class Suite {
  constructor(name) {
    this.name = name;
    this.cases = [];
  }

  add(title, fn) {
    this.cases.push({ title, fn });
    return this;
  }

  async run(context) {
    const results = [];
    for (const testCase of this.cases) {
      const started = Date.now();
      try {
        await testCase.fn(context);
        results.push({ title: testCase.title, ok: true, error: null, durationMs: Date.now() - started });
      } catch (error) {
        results.push({ title: testCase.title, ok: false, error: String((error && error.message) || error), durationMs: Date.now() - started });
      }
    }
    const passed = results.filter((item) => item.ok).length;
    return {
      suite: this.name,
      total: results.length,
      passed,
      failed: results.length - passed,
      results,
    };
  }
}
