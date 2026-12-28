// 独立验证器的最小测试框架：断言、HTTP 客户端、用例登记。
// 刻意不引用被测工程的任何源码，只通过 HTTP / 页面 / CSV 观察行为。

export class AssertionError extends Error {}

export function assert(condition, message) {
  if (!condition) throw new AssertionError(message);
}

export function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    throw new AssertionError(message + '｜期望 ' + JSON.stringify(expected) + '，实际 ' + JSON.stringify(actual));
  }
}

export function assertDeepEqual(actual, expected, message) {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a !== b) throw new AssertionError(message + '｜期望 ' + b + '，实际 ' + a);
}

export function assertIncludes(haystack, needle, message) {
  if (typeof haystack !== 'string' || !haystack.includes(needle)) {
    throw new AssertionError(message + '｜未找到片段: ' + needle);
  }
}

export function assertStatus(response, expected, message) {
  if (response.status !== expected) {
    throw new AssertionError(message + '｜期望 HTTP ' + expected + '，实际 ' + response.status + '｜响应体: ' + response.body.slice(0, 400));
  }
}

export function createClient(baseUrl) {
  const call = async (method, path, body) => {
    const init = { method, headers: {} };
    if (body !== undefined) {
      init.headers['content-type'] = 'application/json';
      init.body = JSON.stringify(body);
    }
    const response = await fetch(new URL(path, baseUrl), init);
    const text = await response.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    return { status: response.status, headers: response.headers, text, body: text, json };
  };
  return {
    baseUrl,
    get: (path) => call('GET', path),
    post: (path, body) => call('POST', path, body),
    raw: call,
  };
}
