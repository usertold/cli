import type { CliEnvironment, ParsedArgs } from '../lib/types';
import {
  getBooleanOption,
  hasHelpFlag,
  parseEnvironment,
} from '../lib/args';

import { fail } from '../lib/errors';
import {
  requestProjectContractJson,
  requestProjectContractText,
} from '../lib/contract-api';
import { isJsonOutput, printOutput } from '../lib/output';
import { consumeProjectRef } from '../lib/project-defaults';
import { invitationInput } from '../lib/invitation-input';
import { printCommandHelp } from './help-manifest';
import {
  INTERVIEW_ARTIFACT_KINDS,
  type InterviewArtifact,
  type InterviewArtifactKind,
  type InterviewArtifactManifest,
} from '../../shared/interview-artifacts';
import {
  ArtifactDownloadHttpError,
  artifactLinkIsExpired,
  downloadArtifactResponse,
  fetchArtifactResponse,
  parseInterviewArtifactManifest,
  requireAvailableArtifact,
} from '../lib/artifact-download';

function isInterviewArtifactKind(value: string): value is InterviewArtifactKind {
  return (INTERVIEW_ARTIFACT_KINDS as readonly string[]).includes(value);
}

async function loadArtifactManifest(
  env: CliEnvironment,
  projectRef: string,
  interviewRef: string,
): Promise<InterviewArtifactManifest> {
  const manifest = parseInterviewArtifactManifest(await requestProjectContractJson('sessionGetArtifacts', {
    env,
    projectRef,
    pathParams: { sessionId: interviewRef },
  }));
  if (manifest.interviewRef !== interviewRef) {
    fail(`Artifact manifest returned a different interview reference: ${manifest.interviewRef}.`);
  }
  return manifest;
}

async function loadAvailableArtifact(
  env: CliEnvironment,
  projectRef: string,
  interviewRef: string,
  kind: InterviewArtifactKind,
): Promise<InterviewArtifact & { downloadUrl: string }> {
  let artifact = requireAvailableArtifact(await loadArtifactManifest(env, projectRef, interviewRef), kind);
  if (artifactLinkIsExpired(artifact)) {
    artifact = requireAvailableArtifact(await loadArtifactManifest(env, projectRef, interviewRef), kind);
    if (artifactLinkIsExpired(artifact)) {
      fail(`Artifact ${kind} download link is already expired. Try again.`);
    }
  }
  return artifact;
}

async function withArtifactResponse<T>(
  env: CliEnvironment,
  projectRef: string,
  interviewRef: string,
  kind: InterviewArtifactKind,
  consume: (artifact: InterviewArtifact & { downloadUrl: string }, response: Response) => Promise<T>,
): Promise<T> {
  let artifact = await loadAvailableArtifact(env, projectRef, interviewRef, kind);
  try {
    return await consume(artifact, await fetchArtifactResponse(artifact));
  } catch (error) {
    if (!(error instanceof ArtifactDownloadHttpError) || error.status !== 403) throw error;
    artifact = requireAvailableArtifact(await loadArtifactManifest(env, projectRef, interviewRef), kind);
    return consume(artifact, await fetchArtifactResponse(artifact));
  }
}

async function downloadInterviewArtifact(
  env: CliEnvironment,
  projectRef: string,
  interviewRef: string,
  kind: InterviewArtifactKind,
  outputPath?: string,
) {
  return withArtifactResponse(
    env,
    projectRef,
    interviewRef,
    kind,
    async (artifact, response) => ({
      artifact,
      result: await downloadArtifactResponse(artifact, response, outputPath),
    }),
  );
}

function printArtifactManifestHuman(manifest: InterviewArtifactManifest): void {
  console.log(`Interview: ${manifest.interviewRef}`);
  for (const artifact of manifest.artifacts) {
    const details: string[] = [artifact.availability];
    if (artifact.mimeType) details.push(artifact.mimeType);
    if (artifact.sizeBytes !== null) details.push(`${artifact.sizeBytes} bytes`);
    console.log(`${artifact.kind}: ${details.join(', ')}`);
    if (artifact.downloadUrl) console.log(`  ${artifact.downloadUrl}`);
    if (artifact.expiresAt) console.log(`  expires ${artifact.expiresAt}`);
  }
}

function invitationSummary({ handle, title, status }: { handle: string; title: string; status: string }) {
  return { handle, title, status };
}

export async function handleSessionCommand(subcommand: string | undefined, parsed: ParsedArgs): Promise<void> {
  if (!subcommand || hasHelpFlag(parsed) || subcommand === 'help' || subcommand === '--help' || subcommand === '-h') {
    printCommandHelp('interview');
    return;
  }

  const env = parseEnvironment(parsed);

  switch (subcommand) {
    case 'create':
    case 'link': {
      const interview = invitationInput(parsed);
      const { projectRef } = await consumeProjectRef(parsed, env, {
        resourceArgCount: 0, commandLabel: `interview ${subcommand}`,
      });
      if (subcommand === 'link') {
        const { id, launchUrl, expiresAt } = await requestProjectContractJson('recorderInvitationCreate', {
          env, projectRef,
          body: {
            plan: {
              version: 1,
              title: interview.task.length <= 160 ? interview.task : 'Website recording',
              targetUrl: interview.website,
              steps: [{ instruction: interview.task }],
            },
            externalRef: parsed.options['external-ref'],
          },
        });
        if (!id || !launchUrl) fail('The service did not return a Chrome recording invitation.');
        if (isJsonOutput(parsed)) printOutput({ id, launchUrl, expiresAt }, parsed);
        else console.log(`Invitation ${id} (expires ${expiresAt})\n${launchUrl}`);
        return;
      }

      const { study } = await requestProjectContractJson('studyCreate', { env, projectRef, body: { interview } });
      if (!study?.handle) fail('The service did not return a widget invitation handle.');
      printOutput({ ...invitationSummary(study), ...interview }, parsed);
      return;
    }

    case 'invitations': {
      const { projectRef } = await consumeProjectRef(parsed, env, {
        resourceArgCount: 0, commandLabel: 'interview invitations',
      });
      const { studies } = await requestProjectContractJson('studiesList', { env, projectRef });
      printOutput({ invitations: studies.map(invitationSummary) }, parsed);
      return;
    }

    case 'start':
    case 'pause':
    case 'revoke': {
      const { projectRef, args: [id] } = await consumeProjectRef(parsed, env, {
        resourceArgCount: 1, commandLabel: `interview ${subcommand}`,
      });
      if (subcommand === 'revoke') {
        const result = await requestProjectContractJson('recorderInvitationRevoke', {
          env, projectRef, pathParams: { invitationId: id },
        });
        printOutput(result, parsed);
        return;
      }
      const { study, warning } = await requestProjectContractJson('studyPatch', {
        env, projectRef, pathParams: { studyHandle: id },
        body: { status: subcommand === 'start' ? 'active' : 'paused' },
      });
      printOutput({ ...invitationSummary(study), warning }, parsed);
      return;
    }

    case 'list': {
      const { projectRef } = await consumeProjectRef(parsed, env, {
        resourceArgCount: 0, commandLabel: 'interview list',
      });
      const { limit, offset } = parsed.options;
      const { sessions, total } = await requestProjectContractJson('sessionsList', {
        env, projectRef, query: { limit, offset },
      });
      const interviews = sessions.map(({ id, status, started_at, completed_at, duration_seconds, study_ref }) => ({
        id, status, started_at, completed_at, duration_seconds, invitation: study_ref,
      }));
      printOutput({ interviews, total }, parsed);
      return;
    }

    case 'transcript': {
      const { projectRef: projectId, args } = await consumeProjectRef(parsed, env, { resourceArgCount: 1, commandLabel: 'interview transcript' });
      const sessionId = args[0];

      const useRaw = getBooleanOption(parsed, 'raw');

      if (useRaw) {
        const bytes = await withArtifactResponse(
          env,
          projectId,
          sessionId,
          'transcript_text',
          async (_artifact, response) => Buffer.from(await response.arrayBuffer()),
        );
        process.stdout.write(bytes);
        return;
      }

      // Retain the existing presentation behavior for compatibility. Exact
      // stored bytes are available through --raw or interview artifact.
      if (!getBooleanOption(parsed, 'json')) {
        const transcript = await requestProjectContractText('sessionTranscript', {
          env,
          projectRef: projectId,
          pathParams: { sessionId },
        });
        if (transcript !== null) {
          console.log(transcript);
          return;
        }
      }

      const data = await requestProjectContractJson('sessionGet', {
        env,
        projectRef: projectId,
        pathParams: { sessionId },
      }) as Record<string, unknown>;
      if (getBooleanOption(parsed, 'json')) {
        console.log(JSON.stringify(data.messages ?? [], null, 2));
      } else {
        const messages = (data.messages ?? []) as Array<{ role: string; content: string }>;
        if (messages.length === 0) {
          console.log('No messages in this interview.');
        } else {
          for (const message of messages) {
            const label = message.role === 'user' ? 'Participant' : message.role === 'interviewer' ? 'Interviewer' : 'System';
            console.log(`[${label}] ${message.content}`);
          }
        }
      }
      return;
    }

    case 'artifacts': {
      const { projectRef: projectId, args } = await consumeProjectRef(parsed, env, { resourceArgCount: 1, commandLabel: 'interview artifacts' });
      const sessionId = args[0];
      const manifest = await loadArtifactManifest(env, projectId, sessionId);
      if (isJsonOutput(parsed)) {
        console.log(JSON.stringify(manifest, null, 2));
      } else {
        printArtifactManifestHuman(manifest);
      }
      return;
    }

    case 'artifact': {
      const { projectRef: projectId, args } = await consumeProjectRef(parsed, env, { resourceArgCount: 2, commandLabel: 'interview artifact' });
      const [sessionId, rawKind] = args;
      if (!isInterviewArtifactKind(rawKind)) {
        fail(`Unsupported artifact kind "${rawKind}". Supported values: ${INTERVIEW_ARTIFACT_KINDS.join(', ')}.`);
      }
      const shouldDownload = getBooleanOption(parsed, 'download');
      const outputPath = parsed.options.output && parsed.options.output !== 'true' ? parsed.options.output : undefined;
      if (outputPath && !shouldDownload) {
        fail('--output requires --download.');
      }

      if (!shouldDownload) {
        const artifact = await loadAvailableArtifact(env, projectId, sessionId, rawKind);
        if (getBooleanOption(parsed, 'json') || parsed.options.format === 'json') {
          console.log(JSON.stringify(artifact, null, 2));
        } else {
          console.log(artifact.downloadUrl);
        }
        return;
      }

      const { artifact, result } = await downloadInterviewArtifact(env, projectId, sessionId, rawKind, outputPath);
      if (isJsonOutput(parsed)) {
        console.log(JSON.stringify({
          kind: artifact.kind,
          mimeType: artifact.mimeType,
          path: result.path,
          sizeBytes: result.sizeBytes,
        }, null, 2));
      } else {
        console.log(`Downloaded ${artifact.kind} → ${result.path} (${result.sizeBytes} bytes)`);
      }
      return;
    }

    case 'audio':
    case 'screen': {
      const { projectRef, args: [id] } = await consumeProjectRef(parsed, env, {
        resourceArgCount: 1, commandLabel: `interview ${subcommand}`,
      });
      if (parsed.options.output === 'true') fail('Provide a filename after --output.');
      const { result } = await downloadInterviewArtifact(env, projectRef, id, subcommand, parsed.options.output);
      if (isJsonOutput(parsed)) printOutput({ kind: subcommand, ...result }, parsed);
      else console.log(`Downloaded ${subcommand} → ${result.path} (${result.sizeBytes} bytes)`);
      return;
    }

    default:
      fail(`Unknown interview command: ${subcommand}`);
  }
}
