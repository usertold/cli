import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer, type IncomingMessage } from 'node:http';

type Result = { code: number | null; stdout: string; stderr: string };

function runCli(args: string[], env: NodeJS.ProcessEnv): Promise<Result> {
  return new Promise((resolve, reject) => {
    const child = spawn('node', ['--import', 'tsx', 'src/cli/index.ts', ...args], {
      cwd: process.cwd(),
      env: { ...process.env, ...env },
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', chunk => { stdout += chunk.toString(); });
    child.stderr.on('data', chunk => { stderr += chunk.toString(); });
    child.on('error', reject);
    child.on('close', code => resolve({ code, stdout, stderr }));
  });
}

async function readBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(Buffer.from(chunk));
  return chunks.length > 0 ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : null;
}

test('browser-session exchanges durable CLI auth into Playwright storage state', async () => {
  const requests: Array<{ url: string; authorization?: string }> = [];
  const server = createServer((req, res) => {
    requests.push({ url: req.url ?? '', authorization: req.headers.authorization });
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ token: 'browser-jwt', cookieName: '__Host-usertold-session', expiresIn: 300 }));
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  try {
    const result = await runCli([
      'auth', 'browser-session', '--token', 'durable-oauth-token',
      '--base-url', `http://127.0.0.1:${address.port}`,
    ], {});
    assert.equal(result.code, 0, result.stderr);
    const storage = JSON.parse(result.stdout) as { cookies: Array<{ value: string; domain: string }> };
    assert.equal(storage.cookies[0].value, 'browser-jwt');
    assert.equal(storage.cookies[0].domain, '127.0.0.1');
    assert.deepEqual(requests, [{ url: '/api/auth/session-state', authorization: 'Bearer durable-oauth-token' }]);
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});

test('organization and typed settings commands call only customer workspace APIs', async () => {
  const requests: Array<{ method?: string; url?: string; body: unknown }> = [];
  const server = createServer(async (req, res) => {
    requests.push({ method: req.method, url: req.url, body: await readBody(req) });
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify(req.url?.includes('/settings') ? { settings: { retention_days: '90' } } : { accepted: true }));
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const env = { USERTOLD_API_BASE: `http://127.0.0.1:${address.port}`, USERTOLD_API_KEY: 'test-token' };
  try {
    const invite = await runCli([
      'organization', 'invite', 'acme', '--email', 'teammate@example.com', '--role', 'member',
      '--access', 'selected', '--projects', 'prj_one,prj_two', '--json',
    ], env);
    assert.equal(invite.code, 0, invite.stderr);

    const setting = await runCli([
      'settings', 'set', 'acme/checkout', '--key', 'retention_days', '--value', '90', '--json',
    ], env);
    assert.equal(setting.code, 0, setting.stderr);

    assert.deepEqual(requests, [
      {
        method: 'POST', url: '/api/organizations/acme/invitations',
        body: { email: 'teammate@example.com', role: 'member', projectAccess: { scope: 'selected', projectIds: ['prj_one', 'prj_two'] } },
      },
      {
        method: 'PATCH', url: '/api/orgs/acme/projects/checkout/settings',
        body: { retention_days: '90' },
      },
    ]);
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});

test('the daily lesson task supports two widget formats and a separate Chrome invitation', async () => {
  const requests: Array<{ method?: string; url?: string; body: unknown }> = [];
  const task = 'Finish the daily lesson';
  const website = 'https://example.com/lesson';
  const widget = { title: task, handle: 'lesson', status: 'draft', script_json: 'internal' };
  const chrome = { id: 'link_1', launchUrl: 'https://example.com/recording', expiresAt: '2026-12-25' };
  const server = createServer(async (req, res) => {
    const body = await readBody(req);
    requests.push({ method: req.method, url: req.url, body });
    res.writeHead(200, { 'content-type': 'application/json' });
    if (req.url?.endsWith('/recording-invitations')) res.end(JSON.stringify(chrome));
    else if (req.method === 'DELETE') res.end(JSON.stringify({ revoked: true }));
    else if (req.url?.endsWith('/sessions')) res.end(JSON.stringify({
      sessions: [{ id: 'int_1', status: 'completed', signal_count: 7, participant_email: 'private' }], total: 1,
    }));
    else if (req.method === 'GET') res.end(JSON.stringify({ studies: [widget] }));
    else res.end(JSON.stringify({ study: { ...widget, ...(req.method === 'PATCH' ? body as object : {}) } }));
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const env = { USERTOLD_API_BASE: `http://127.0.0.1:${address.port}`, USERTOLD_API_KEY: 'test-token' };
  const run = async (command: string, ...args: string[]) => {
    const result = await runCli(['interview', command, 'acme/lessons', ...args, '--json'], env);
    assert.equal(result.code, 0, result.stderr);
    assert.doesNotMatch(result.stdout, /script_json|signal_count|participant_email/);
    return JSON.parse(result.stdout);
  };
  const page = ['--website', website, '--task', task];
  try {
    for (const flags of [[], ['--read-aloud'], ['--mode', 'voice']]) {
      const draft = await run('create', ...page, ...flags);
      assert.equal(draft.status, 'draft');
    }
    assert.equal((await run('invitations')).invitations[0].handle, 'lesson');
    assert.equal((await run('start', 'lesson')).status, 'active');
    assert.equal((await run('pause', 'lesson')).status, 'paused');
    assert.deepEqual(await run('link', ...page, '--external-ref', 'lesson-1'), chrome);
    assert.deepEqual(await run('revoke', 'link_1'), { revoked: true });
    assert.deepEqual(await run('list'), { interviews: [{ id: 'int_1', status: 'completed' }], total: 1 });
    const base = '/api/orgs/acme/projects/lessons';
    assert.deepEqual(requests.map(r => [r.method, r.url?.slice(base.length)]), [
      ['POST', '/studies'], ['POST', '/studies'], ['POST', '/studies'], ['GET', '/studies'],
      ['PATCH', '/studies/lesson'], ['PATCH', '/studies/lesson'],
      ['POST', '/recording-invitations'], ['DELETE', '/recording-invitations/link_1'], ['GET', '/sessions'],
    ]);
    assert.ok(requests.every(r => r.url?.startsWith(base)));
    assert.deepEqual(requests.slice(0, 3).map(r => r.body), [
      { interview: { task, format: 'observation', website } },
      { interview: { task, format: 'observation', website, readAloud: true } },
      { interview: { task, format: 'voice', website } },
    ]);
    assert.deepEqual(requests[6].body, {
      plan: { version: 1, title: task, targetUrl: website, steps: [{ instruction: task }] },
      externalRef: 'lesson-1',
    });
    for (const args of [
      ['create', ...page, '--mode', 'voice', '--read-aloud'],
      ['link', ...page, '--mode', 'voice'],
      ['create', '--task', task, '--website', 'https://example.com?session=private'],
      ['create', '--task', ' ', '--website', website],
      ['create', ...page, '--script', '{}'],
    ]) {
      const result = await runCli(['interview', ...args, '--json'], env);
      assert.equal(result.code, 2, result.stderr);
    }
    assert.equal(requests.length, 9);
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
});
