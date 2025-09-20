import { z } from 'zod';

// Request validation schemas
export const ScanRequestSchema = z.object({
  subject: z.string().optional(),
  body: z.string().optional(),
  links: z.array(z.string().url('Invalid URL format')).min(1, 'At least one URL is required')
});

export const SafeOpenQuerySchema = z.object({
  url: z.string().url('Invalid URL format')
});

// Response schemas for OpenAPI documentation
export const AnalysisResultSchema = z.object({
  level: z.enum(['green', 'yellow', 'red']),
  score: z.number().min(0).max(1),
  reasons: z.array(z.string()),
  evidence: z.record(z.unknown())
});

export const ErrorResponseSchema = z.object({
  error: z.string(),
  message: z.string(),
  timestamp: z.string(),
  path: z.string().optional(),
  requestId: z.string().optional()
});

export const HealthCheckSchema = z.object({
  status: z.enum(['healthy', 'degraded', 'unhealthy']),
  timestamp: z.string(),
  version: z.string(),
  uptime: z.number(),
  services: z.object({
    nlp: z.enum(['operational', 'degraded', 'down']),
    url: z.enum(['operational', 'degraded', 'down']),
    sandbox: z.enum(['operational', 'degraded', 'down']),
    database: z.enum(['operational', 'degraded', 'down']).optional()
  })
});

// Type exports for TypeScript
export type ScanRequest = z.infer<typeof ScanRequestSchema>;
export type SafeOpenQuery = z.infer<typeof SafeOpenQuerySchema>;
export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;
export type HealthCheck = z.infer<typeof HealthCheckSchema>;