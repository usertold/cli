import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const temp = await mkdtemp(path.join(tmpdir(), 'usertold-package-'));
try {
  const output = execFileSync('npm', ['pack', '--json', '--ignore-scripts', '--pack-destination', temp], {
    encoding: 'utf8',
  });
  const [{ filename }] = JSON.parse(output);
  const tarball = path.join(temp, filename);
  const entries = execFileSync('tar', ['-tf', tarball], { encoding: 'utf8' }).trim().split('\n');
  const manifest = JSON.parse(execFileSync('tar', ['-xOf', tarball, 'package/package.json'], {
    encoding: 'utf8',
  }));
  const required = [
    'package/package.json',
    'package/README.md',
    'package/CHANGELOG.md',
    'package/docs/COMMAND_SURFACE.md',
    'package/docs/RELEASE_NOTES_1X.md',
    'package/LICENSE',
    'package/NOTICE',
    'package/TRADEMARKS.md',
    'package/THIRD_PARTY_NOTICES.md',
    'package/dist/usertold.js',
  ];
  for (const entry of required) {
    if (!entries.includes(entry)) throw new Error(`Package is missing ${entry}`);
  }
  if (entries.some(entry => entry.startsWith('package/src/') || entry.includes('/scripts/'))) {
    throw new Error('Package includes development or private source files');
  }
  if (manifest.name !== 'usertold' || manifest.license !== 'Apache-2.0') {
    throw new Error('Package identity or license is incorrect');
  }
  for (const field of ['dependencies', 'optionalDependencies', 'peerDependencies']) {
    if (manifest[field]?.zod) {
      throw new Error(`Published CLI must not declare Zod in ${field}`);
    }
  }
  const bundledDependencies = manifest.bundledDependencies ?? manifest.bundleDependencies ?? [];
  if (bundledDependencies.includes('zod')) {
    throw new Error('Published CLI must not bundle Zod as a package dependency');
  }

  const installRoot = path.join(temp, 'install');
  execFileSync('npm', [
    'install', '--prefix', installRoot, '--ignore-scripts', '--no-audit', '--no-fund', tarball,
  ], { encoding: 'utf8', stdio: 'pipe' });
  const executable = path.join(installRoot, 'node_modules', '.bin', 'usertold');
  const rootHelp = JSON.parse(execFileSync(executable, ['--help', '--json'], { encoding: 'utf8' }));
  if (rootHelp.version !== manifest.version) {
    throw new Error(`Packed CLI JSON help version ${rootHelp.version} differs from package ${manifest.version}`);
  }
  const commandNames = rootHelp.commands.map(command => command.name);
  for (const removed of ['work', 'findings', 'study', 'intake', 'knowledge', 'integration', 'evidence', 'init']) {
    if (commandNames.includes(removed)) throw new Error(`Unexpected legacy group: ${removed}`);
  }
  const interview = JSON.parse(execFileSync(executable, ['interview', '--help', '--json'], { encoding: 'utf8' }));
  const names = Object.keys(interview.subcommands);
  const expected = ['create', 'invitations', 'start', 'pause', 'link', 'revoke', 'list', 'transcript', 'artifacts', 'artifact', 'screen', 'audio'];
  if (JSON.stringify(names) !== JSON.stringify(expected)) throw new Error(`Unexpected commands: ${names.join(', ')}`);
  const help = execFileSync(executable, ['interview', 'create', '--help'], { encoding: 'utf8' });
  if (!help.includes('--mode <observation|voice>') || !help.includes('--read-aloud')) {
    throw new Error('Missing interview options in packed CLI');
  }

  console.log(`Verified and smoke-tested ${filename}: ${entries.length} files`);
} finally {
  await rm(temp, { recursive: true, force: true });
}
