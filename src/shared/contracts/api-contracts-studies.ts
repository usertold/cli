import { z } from 'zod';
import { defineContract } from './api-contracts-common';

const widget = '/api/orgs/:orgHandle/projects/:projectHandle/studies';
const chrome = '/api/orgs/:orgHandle/projects/:projectHandle/recording-invitations';
const project = ['orgHandle', 'projectHandle'] as const;
const invitation = z.object({ handle: z.string(), title: z.string(), status: z.string() });

export const studiesApiContracts = {
  studiesList: defineContract({
    method: 'GET', path: widget, pathParams: project,
    response: z.object({ studies: z.array(invitation) }),
  }),
  studyCreate: defineContract({
    method: 'POST', path: widget, pathParams: project,
    body: z.object({
      interview: z.object({
        format: z.enum(['voice', 'observation']),
        task: z.string().min(1).max(300),
        website: z.string().url(),
        readAloud: z.boolean().optional(),
      }),
    }),
    response: z.object({ study: invitation }),
  }),
  studyPatch: defineContract({
    method: 'PATCH', path: `${widget}/:studyHandle`, pathParams: [...project, 'studyHandle'],
    body: z.object({ status: z.enum(['active', 'paused']) }),
    response: z.object({ study: invitation, warning: z.string().optional() }),
  }),
  recorderInvitationCreate: defineContract({
    method: 'POST', path: chrome, pathParams: project,
    body: z.object({
      plan: z.object({
        version: z.literal(1),
        title: z.string().max(160),
        targetUrl: z.string().url(),
        steps: z.array(z.object({ instruction: z.string() })).length(1),
      }),
      externalRef: z.string().optional(),
    }),
    response: z.object({ id: z.string(), launchUrl: z.string(), expiresAt: z.string() }),
  }),
  recorderInvitationRevoke: defineContract({
    method: 'DELETE', path: `${chrome}/:invitationId`, pathParams: [...project, 'invitationId'],
    response: z.object({ revoked: z.boolean() }),
  }),
} as const;
