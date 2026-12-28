#!/usr/bin/env node
// 独立 verifier 主入口：启动被测应用 → 跑黑盒套件 → 重启验证持久化 → 输出报告。
// 只通过 HTTP / 页面 / CSV 观察行为；不读被测工程内部表、不复用其校验函数。
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { createClient } from './lib/harness.mjs';
import { Suite } from './lib/runner.mjs';
import { registerFunctionalCases } from './suites/functional.mjs';
import { registerRegressionCases } from './suites/regression.mjs';
import { registerInteractionCases } from './suites/interaction.mjs';

const WATCHDOG_MS = Number(process.env.VERIFIER_WATCHDOG_MS || 600000);

function parseArgs(argv) {
  const args = { appDir: null, report: null, port: null, keepDb: false, log: null };
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === '--app-dir') { args.appDir = argv[++index]; continue; }
    if (token === '--report') { args.report = argv[++index]; continue; }
    if (token === '--port') { args.port = Number(argv[++index]); continue; }
    if (token === '--keep-db') { args.keepDb = true; continue; }
    if (token === '--log') { args.log = argv[++index]; continue; }
    if (token === '--help' || token === '-h') { args.help = true; continue; }
    throw new Error('未知参数: ' + token);
  }
  return args;
}

async function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      server.close(() => resolve(port));
    });
  });
}

// Windows 下 child.kill() 只能杀直接子进程；用 taskkill /T 杀整棵进程树，
// 否则 next start 会被孤儿化并继续持有 stdout 管道，导致调用方永远等不到 EOF。
function killTree(pid) {
  if (!pid) return;
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/pid', String(pid), '/T', '/F'], { stdio: 'ignore' });
    return;
  }
  try { process.kill(-pid, 'SIGKILL'); } catch { /* 忽略 */ }
}

function runCommand(command, args, options) {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd: options.cwd,
      env: options.env,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk.toString(); });
    child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
    child.on('close', (code) => resolve({ code, stdout, stderr }));
    child.on('error', (error) => resolve({ code: 1, stdout, stderr: String(error) }));
  });
}

async function waitForReady(baseUrl, deadlineMs) {
  const started = Date.now();
  while (Date.now() - started < deadlineMs) {
    try {
      const response = await fetch(new URL('/', baseUrl));
      if (response.ok) return true;
    } catch {
      // 服务尚未监听，继续等待
    }
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  return false;
}

async function startServer(appDir, port, dbFile, logStream) {
  const nextBin = path.join('node_modules', 'next', 'dist', 'bin', 'next');
  const child = spawn(process.execPath, [nextBin, 'start', '-p', String(port), '-H', '127.0.0.1'], {
    cwd: appDir,
    env: Object.assign({}, process.env, { PORT: String(port), AMBERHALL_DB: dbFile, NODE_ENV: 'production' }),
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  child.stdout.on('data', (chunk) => { if (logStream) logStream.write('[server] ' + chunk.toString()); });
  child.stderr.on('data', (chunk) => { if (logStream) logStream.write('[server] ' + chunk.toString()); });
  const baseUrl = 'http://127.0.0.1:' + port;
  const ready = await waitForReady(baseUrl, 90000);
  return { child, pid: child.pid, baseUrl, ready };
}

function stopServer(server) {
  return new Promise((resolve) => {
    if (!server || !server.pid) { resolve(); return; }
    killTree(server.pid);
    setTimeout(resolve, 300);
  });
}

function randomToken(prefix) {
  // 每次运行都不同：让「靠固定文案识别测试请求」的规避实现无从触发。
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return prefix + '-' + Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.appDir) {
    process.stdout.write('用法: node verifier/run.mjs --app-dir <被测工程目录> [--report <报告路径>] [--port <端口>] [--log <日志路径>]\n');
    return args.help ? 0 : 2;
  }
  const appDir = path.resolve(args.appDir);
  if (!fs.existsSync(appDir)) throw new Error('被测目录不存在: ' + appDir);
  const logStream = args.log ? fs.createWriteStream(path.resolve(args.log), { flags: 'a' }) : null;
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'amberhall-verify-'));
  const dbFile = path.join(workDir, 'verify.sqlite');
  const port = args.port || (await freePort());
  const baseUrl = 'http://127.0.0.1:' + port;
  const metrics = { observations: [] };
  const report = { appDir, baseUrl, startedAt: new Date().toISOString(), suites: [], persistence: null, observations: metrics.observations, passed: false };
  let server = null;
  try {
    const reset = await runCommand(process.execPath, ['scripts/db-reset.mjs'], { cwd: appDir, env: Object.assign({}, process.env, { AMBERHALL_DB: dbFile }) });
    if (reset.code !== 0) throw new Error('数据库重置失败:\n' + reset.stdout + reset.stderr);
    // 新克隆的工程不含 .next（.gitignore 已排除构建产物）。若缺少构建产物，先执行 next build；
    // 否则 `next start` 无法监听端口，表现为「服务未在 90 秒内就绪」。
    const buildIdFile = path.join(appDir, '.next', 'BUILD_ID');
    if (!fs.existsSync(buildIdFile)) {
      const build = await runCommand(process.execPath, [path.join('node_modules', 'next', 'dist', 'bin', 'next'), 'build'], {
        cwd: appDir,
        env: Object.assign({}, process.env, { AMBERHALL_DB: dbFile, NODE_ENV: 'production' }),
      });
      if (build.code !== 0) throw new Error('缺少构建产物且自动 next build 失败:\n' + build.stdout.slice(-2000) + build.stderr.slice(-2000));
      report.build = 'auto';
      process.stdout.write('[verifier] 未发现 .next，已自动执行 next build 成功\n');
    } else {
      report.build = 'reused';
    }
    server = await startServer(appDir, port, dbFile, logStream);
    if (!server.ready) throw new Error('服务未在 90 秒内就绪');
    const client = createClient(baseUrl);

    const context = { client, metrics, used: new Set(), token: randomToken('验证') };
    const functional = registerFunctionalCases(new Suite('功能'));
    const regression = registerRegressionCases(new Suite('回归'));
    const interaction = registerInteractionCases(new Suite('交互'));
    report.suites.push(await functional.run(context));
    report.suites.push(await regression.run(context));
    report.suites.push(await interaction.run(context));

    // 持久化检查：重启进程后再读，验证状态落库而非只在内存。
    const created = await client.post('/api/loans', {
      institutionId: 1,
      requester: context.token,
      purpose: '持久化检查 ' + context.token,
      outboundAt: '2026-06-01',
      dueAt: '2026-12-31',
      specimenIds: [7],
    });
    const persistedLoanId = created.status === 201 ? created.json.loan.id : null;
    await stopServer(server);
    server = await startServer(appDir, port, dbFile, logStream);
    if (!server.ready) throw new Error('重启后服务未就绪');
    const client2 = createClient(baseUrl);
    let persistence = { ok: false, loanId: persistedLoanId, detail: null };
    if (persistedLoanId) {
      const reloaded = await client2.get('/api/loans/' + persistedLoanId);
      persistence = {
        ok: reloaded.status === 200 && reloaded.json.loan.requester === context.token,
        loanId: persistedLoanId,
        detail: reloaded.status === 200 ? reloaded.json.loan.requester : null,
      };
    }
    report.persistence = persistence;

    const totalFailed = report.suites.reduce((sum, item) => sum + item.failed, 0) + (persistence.ok ? 0 : 1);
    report.totalCases = report.suites.reduce((sum, item) => sum + item.total, 0);
    report.failedCases = totalFailed;
    report.passed = totalFailed === 0;
    report.finishedAt = new Date().toISOString();
  } catch (error) {
    report.error = String((error && error.stack) || error);
    report.passed = false;
  } finally {
    await stopServer(server);
    if (!args.keepDb) {
      // Windows 上 next start 进程退出后文件句柄可能短暂未释放，重试几次再放弃清理。
      for (let attempt = 0; attempt < 5; attempt += 1) {
        try {
          fs.rmSync(workDir, { recursive: true, force: true });
          break;
        } catch {
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      }
    }
    if (logStream) logStream.end();
  }
  if (args.report) {
    fs.mkdirSync(path.dirname(path.resolve(args.report)), { recursive: true });
    fs.writeFileSync(path.resolve(args.report), JSON.stringify(report, null, 2) + '\n');
  }
  process.stdout.write(JSON.stringify({
    appDir,
    passed: report.passed,
    totalCases: report.totalCases ?? 0,
    failedCases: report.failedCases ?? 0,
    persistence: report.persistence,
    report: args.report || null,
    error: report.error || null,
  }, null, 2) + '\n');
  for (const suite of report.suites) {
    process.stdout.write('\n[' + suite.suite + '] 通过 ' + suite.passed + '/' + suite.total + '\n');
    for (const item of suite.results) {
      process.stdout.write('  ' + (item.ok ? 'PASS' : 'FAIL') + ' ' + item.title + (item.ok ? '' : ' → ' + item.error) + '\n');
    }
  }
  return report.passed ? 0 : 1;
}

const watchdog = setTimeout(() => {
  process.stderr.write('verifier 看门狗超时（' + WATCHDOG_MS + 'ms），强制退出\n');
  process.exit(3);
}, WATCHDOG_MS);
watchdog.unref();

main().then((code) => { clearTimeout(watchdog); process.exitCode = code; }).catch((error) => {
  clearTimeout(watchdog);
  process.stderr.write(String((error && error.stack) || error) + '\n');
  process.exitCode = 1;
});