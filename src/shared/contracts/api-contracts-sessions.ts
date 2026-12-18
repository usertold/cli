import { z } from 'zod';
import * as Api from '../api-types';
import {
  ApiEnrichedTimelineEntrySchema,
  ApiProcessingStatusSchema,
  ApiSessionDetailResponseSchema,
  ApiSessionMutationResponseSchema,
  ApiSessionReprocessResponseSchema,
  ApiSessionUploadVideoResponseSchema,
  ApiMediaUploadInitiateResponseSchema,
  ApiMediaUploadPartUrlResponseSchema,
  ApiSessionsListResponseSchema,
  ApiSuccessResponseSchema,
} from '../schemas';
import { defineContract } from './api-contracts-common';
import { InterviewArtifactManifestSchema } from '../schemas/interview-artifacts';

export const sessionsApiContracts = {
  sessionsList: defineContract({
    method: 'GET',
    path: '/api/orgs/:orgHandle/projects/:projectHandle/sessions',
    pathParams: ['orgHandle', 'projectHandle'],
    query: Api.ApiSessionListQuerySchema,
    response: ApiSessionsListResponseSchema,
  }),
  sessionGetArtifacts: defineContract({
    method: 'GET',
    path: '/api/orgs/:orgHandle/projects/:projectHandle/sessions/:sessionId/artifacts',
    pathParams: ['orgHandle', 'projectHandle', 'sessionId'],
    response: InterviewArtifactManifestSchema,
  }),
  sessionGet: defineContract({
    method: 'GET',
    path: '/api/orgs/:orgHandle/projects/:projectHandle/sessions/:sessionId',
    pathParams: ['orgHandle', 'projectHandle', 'sessionId'],
    response: ApiSessionDetailResponseSchema,
  }),
  sessionTranscript: defineContract({
    method: 'GET',
    path: '/api/orgs/:orgHandle/projects/:projectHandle/sessions/:sessionId/transcript',
    pathParams: ['orgHandle', 'projectHandle', 'sessionId'],
    response: z.unknown(),
  }),
} as const;
