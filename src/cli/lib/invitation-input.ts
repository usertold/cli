import { getBooleanOption, requireOption } from './args';
import { failArgs } from './errors';
import type { ParsedArgs } from './types';

export function invitationInput(parsed: ParsedArgs) {
  const task = requireOption(parsed, 'task').trim();
  if (!task || task.length > 300) failArgs('Give the participant a task of 1–300 characters.');
  const website = requireOption(parsed, 'website');
  let page: URL;
  try {
    page = new URL(website);
  } catch {
    failArgs('Provide a complete HTTPS page URL.');
  }
  if (page.protocol !== 'https:' || page.username || page.password || /[?#\\\s]/.test(website) || page.pathname.startsWith('//')) {
    failArgs('Use one HTTPS page without credentials, query or fragment.');
  }
  const format = parsed.options.mode ?? 'observation';
  if (format !== 'voice' && format !== 'observation') failArgs('Choose observation or voice.');
  const readAloud = getBooleanOption(parsed, 'read-aloud');
  if (readAloud && format === 'voice') failArgs('--read-aloud is only available for observation.');
  const ref = parsed.options['external-ref'];
  if (ref !== undefined && (!ref.trim() || ref === 'true' || ref.length > 200)) {
    failArgs('Provide a stable --external-ref of 1–200 characters.');
  }
  return { task, format, website, ...(readAloud ? { readAloud } : {}) };
}
