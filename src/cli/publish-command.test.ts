import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';

function runCli(args: string[], env: NodeJS.ProcessEnv): Promise<{ code: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn('node', ['--import', 'tsx', 'src/cli/index.ts', ...args], { cwd: process.cwd(), env });
    let stdout = '';
    let stderr = '';
    child.stdout?.on('data', chunk => { stdout += chunk.toString(); });
    child.stderr?.on('data', chunk => { stderr += chunk.toString(); });
    child.on('error', reject);
    child.on('close', code => resolve({ code, stdout, stderr }));
  });
}

test('interview publish and unpublish set the public page of one interview', async () => {
  const bodies: unknown[] = [];
  let publicAt: string | null = null;
  const server = createServer((req, res) => {
    if (req.method === 'PUT' && req.url === '/api/orgs/acme/projects/checkout/sessions/int_1/publication') {
      assert.equal(req.headers.authorization, 'Bearer test-token');
      let raw = '';
      req.on('data', chunk => { raw += chunk.toString(); });
      req.on('end', () => {
        const body = JSON.parse(raw) as { public: boolean };
        bodies.push(body);
        publicAt = body.public ? '2026-12-21T10:00:00.000Z' : null;
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ public_at: publicAt, public_url: '/r/int_1' }));
      });
      return;
    }
    res.writeHead(404).end();
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const env = { ...process.env, USERTOLD_API_BASE: baseUrl, USERTOLD_API_KEY: 'test-token' };

  try {
    // Output that is not a terminal is JSON, for agents and scripts.
    const published = await runCli(['interview', 'publish', 'acme/checkout', 'int_1'], env);
    assert.equal(published.code, 0, published.stderr);
    assert.deepEqual(JSON.parse(published.stdout), {
      interviewId: 'int_1', public: true, publicAt: '2026-12-21T10:00:00.000Z', publicUrl: `${baseUrl}/r/int_1`,
    });

    const unpublished = await runCli(['interview', 'unpublish', 'acme/checkout', 'int_1'], env);
    assert.equal(unpublished.code, 0, unpublished.stderr);
    assert.deepEqual(JSON.parse(unpublished.stdout), {
      interviewId: 'int_1', public: false, publicAt: null, publicUrl: `${baseUrl}/r/int_1`,
    });
    assert.deepEqual(bodies, [{ public: true }, { public: false }]);
  } finally {
    server.close();
  }
});
