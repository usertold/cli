import test from 'node:test';
import assert from 'node:assert/strict';
import { parseArgs } from './lib/args';
import {
  buildCommandSurface,
  commandOptionNames,
  renderCommandHelp,
  renderRootHelp,
  validateCommandInput,
} from './commands/help-manifest';
import { generateBashCompletions, generateFishCompletions } from './commands/completions';

test('root human help is rendered from the registered command hierarchy', () => {
  const surface = buildCommandSurface();
  const help = renderRootHelp();

  for (const command of surface.commands) {
    assert.match(help, new RegExp(`\\b${command.name}\\b`));
    if (command.kind === 'group') {
      for (const subcommand of Object.keys(command.subcommands)) {
        assert.match(help, new RegExp(`\\b${subcommand}\\b`));
      }
    }
  }
});

test('nested human and JSON help share descriptions, required inputs, and aliases', () => {
  const surface = buildCommandSurface();
  const create = surface.commands.find(command => command.name === 'interview');
  assert.ok(create && create.kind === 'group');
  const help = renderCommandHelp('interview', 'create');
  assert.ok(help.includes(create.subcommands.create.description));
  assert.match(help, /--website <value>.*\(required\)/);
  assert.match(help, /--task <value>.*\(required\)/);
  assert.match(help, /--mode <observation\|voice>/);
  assert.ok(commandOptionNames('interview', 'create').includes('read-aloud'));
  assert.ok(!commandOptionNames('interview', 'link').includes('mode'));

  const settings = surface.commands.find(command => command.name === 'settings');
  assert.ok(settings && settings.kind === 'group');
  assert.deepEqual(
    settings.subcommands.set.options.find(option => option.name === 'key')?.values,
    ['openai_api_key', 'retention_days'],
  );

  const auth = surface.commands.find(command => command.name === 'auth');
  assert.ok(auth && auth.kind === 'group');
  assert.deepEqual(
    auth.subcommands['browser-session'].options.find(option => option.name === 'format')?.values,
    ['storage', 'env', 'cookie', 'jwt'],
  );

  const interview = surface.commands.find(command => command.name === 'interview');
  assert.ok(interview && interview.kind === 'group');
  assert.doesNotMatch(interview.description, /export/);
  assert.ok(!('end' in interview.subcommands));
  assert.ok(!('forensics' in interview.subcommands));
});

test('registry projection exposes dry-run for every registered command', () => {
  const surface = buildCommandSurface();
  const interview = surface.commands.find(command => command.name === 'interview');
  assert.ok(interview && interview.kind === 'group');
  assert.equal(interview.deprecated, false);
  assert.equal(interview.subcommands.list.destructive, false);
  assert.equal(interview.subcommands.list.dryRunSupported, true);
  assert.equal(interview.subcommands.revoke.destructive, true);
  assert.equal(interview.subcommands.revoke.dryRunSupported, true);
  assert.equal(interview.subcommands.create.operation, 'write');
  assert.equal(interview.subcommands.link.operation, 'write');

  for (const command of surface.commands) {
    const leaves = command.kind === 'command' ? [command] : Object.values(command.subcommands);
    for (const leaf of leaves) {
      assert.equal(leaf.dryRunSupported, true);
    }
  }

  assert.ok(interview.subcommands.audio.options.some(option => option.name === 'output'));
  assert.ok(interview.subcommands.screen.options.some(option => option.name === 'output'));
  assert.equal(interview.subcommands.artifacts.operation, 'read');
  assert.ok(interview.subcommands.artifact.options.some(option => option.name === 'download'));
  assert.ok(interview.subcommands.artifact.options.some(option => option.name === 'output'));
  assert.match(renderCommandHelp('interview', 'artifact'), /screen, audio, assistant_audio, transcript_text, transcript_vtt or events/);
  assert.match(renderCommandHelp('interview', 'transcript'), /original stored transcript/);
  assert.ok(!('watch' in interview.subcommands));
});

test('registry validates required inputs and interview formats', () => {
  const values = ['--website', 'https://example.com', '--task', 'Finish the lesson'];
  assert.throws(() => validateCommandInput('interview', 'create', parseArgs([])), /Missing required option: --website/);
  assert.throws(() => validateCommandInput('interview', 'link', parseArgs(values.slice(0, 2))), /Missing required option: --task/);
  assert.doesNotThrow(() => validateCommandInput('interview', 'create', parseArgs([...values, '--mode', 'voice'])));
  assert.throws(
    () => validateCommandInput('interview', 'create', parseArgs([...values, '--mode', 'complex'])),
    /Invalid value "complex" for --mode/,
  );
  assert.throws(
    () => validateCommandInput('project', 'verify-widget-installation', parseArgs(['acme/checkout'])),
    /Missing required option: --url/,
  );
  assert.throws(
    () => validateCommandInput('interview', 'create', parseArgs(['--bogus'])),
    /Unknown flag\(s\): --bogus/,
  );
});

test('shell completions derive nested commands, option aliases, and descriptions from the registry', () => {
  const surface = buildCommandSurface();
  const bash = generateBashCompletions(surface);
  const fish = generateFishCompletions(surface);

  assert.match(bash, /interview/);
  for (const script of [bash, fish]) {
    assert.match(script, /invitations/);
    assert.match(script, /read-aloud/);
    assert.doesNotMatch(script, /findings|evidence|reprocess/);
  }
  assert.match(fish, /Read the task aloud/);
});

test('every registered required input and option description is internally complete', () => {
  const commands = buildCommandSurface().commands;
  const command = (name: string) => {
    const found = commands.find(candidate => candidate.name === name);
    assert.ok(found);
    return found;
  };
  const subcommand = (groupName: string, name: string) => {
    const group = command(groupName);
    assert.equal(group.kind, 'group');
    return group.subcommands[name];
  };

  assert.equal(subcommand('interview', 'artifacts').auth, 'required');
  assert.equal(subcommand('auth', 'logout').auth, 'none');
  assert.equal(subcommand('auth', 'token').auth, 'required');
  assert.equal(subcommand('interview', 'link').auth, 'required');
  assert.equal(subcommand('project', 'current').auth, 'none');
  assert.equal(subcommand('project', 'use').auth, 'required');

  for (const internalName of ['admin', 'api', 'extract', 'config']) {
    assert.equal(commands.some(candidate => candidate.name === internalName), false);
  }
  const interview = command('interview');
  assert.equal(interview.kind, 'group');
  for (const internalName of ['forensics', 'events', 'end', 'retry-media-merge']) {
    assert.equal(internalName in interview.subcommands, false);
  }

  const completions = command('completions');
  assert.equal(completions.kind, 'group');
  assert.equal(completions.subcommands.bash.auth, 'none');
  assert.equal(completions.subcommands.bash.operation, 'read');

  const list = subcommand('interview', 'list');
  assert.equal(list.pagination?.style, 'limit_offset');
  assert.ok(list.positionals.some(positional => positional.name === 'projectRef' && !positional.required));

  const verifyWidgetInstallation = subcommand('project', 'verify-widget-installation');
  assert.equal(verifyWidgetInstallation.auth, 'required');
  assert.equal(verifyWidgetInstallation.operation, 'read');
  assert.ok(verifyWidgetInstallation.positionals.some(positional => positional.name === 'projectRef' && !positional.required));
  assert.ok(verifyWidgetInstallation.options.some(option => option.name === 'url' && option.required));
  assert.match(renderCommandHelp('project', 'verify-widget-installation'), /--url <value>.*Exact public HTTPS page for the widget installation preflight.*\(required\)/);

  const projectSnippet = subcommand('project', 'snippet');
  assert.match(projectSnippet.description, /Project-owned install-once widget snippet/);
  assert.match(renderCommandHelp('project', 'snippet'), /Project-owned install-once widget snippet/);

  for (const command of commands) {
    const leaves = command.kind === 'command' ? [command] : Object.values(command.subcommands);
    for (const leaf of leaves) {
      const optionNames = new Set(leaf.options.map(option => option.name));
      assert.equal(optionNames.size, leaf.options.length, `${command.name} has duplicate options`);
      for (const option of leaf.options) {
        assert.doesNotMatch(option.description, /^Set .+\.$/, `${command.name} --${option.name} needs a specific description`);
        if (option.required) assert.ok(optionNames.has(option.name));
      }
      const positionalNames = leaf.positionals.map(positional => positional.name);
      assert.equal(new Set(positionalNames).size, positionalNames.length, `${command.name} has duplicate positionals`);
    }
  }
});
