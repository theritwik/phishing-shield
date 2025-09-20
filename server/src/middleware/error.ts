import { Request, Response, NextFunction } from 'express';
import { logger } from '@/utils/logger.js';

export interface CustomError extends Error {
  statusCode?: number;
  code?: string;
}

/**
 * Global error handler middleware
 * Catches all unhandled errors and returns appropriate responses
 */
export function errorHandler(
  error: CustomError,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // If response has already been sent, delegate to default Express error handler
  if (res.headersSent) {
    return next(error);
  }

  // Log the error
  logger.error('Unhandled error', {
    requestId: req.id,
    error: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    statusCode: error.statusCode || 500
  });

  // Determine status code
  const statusCode = error.statusCode || 500;

  // Create error response
  const errorResponse = {
    error: getErrorType(statusCode),
    message: getErrorMessage(error, statusCode),
    timestamp: new Date().toISOString(),
    path: req.path,
    requestId: req.id
  };

  // Don't expose internal error details in production
  if (process.env.NODE_ENV === 'production' && statusCode === 500) {
    errorResponse.message = 'Internal server error';
  }

  res.status(statusCode).json(errorResponse);
}

/**
 * 404 handler for unmatched routes
 */
export function notFoundHandler(req: Request, res: Response): void {
  logger.warn('Route not found', {
    requestId: req.id,
    method: req.method,
    url: req.url,
    userAgent: req.get('User-Agent'),
    ip: req.ip
  });

  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.path} not found`,
    timestamp: new Date().toISOString(),
    path: req.path,
    requestId: req.id
  });
}

/**
 * Async error wrapper for route handlers
 * Catches async errors and passes them to the error handler
 */
export function asyncHandler<T extends Request, U extends Response>(
  fn: (req: T, res: U, next: NextFunction) => Promise<void>
) {
  return (req: T, res: U, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Validation error handler
 * Specifically handles Zod validation errors
 */
export function validationErrorHandler(
  error: any,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // Check if it's a Zod validation error
  if (error.name === 'ZodError') {
    const validationErrors = error.errors.map((err: any) => ({
      field: err.path.join('.'),
      message: err.message,
      code: err.code,
      received: err.received
    }));

    logger.warn('Validation error', {
      requestId: req.id,
      errors: validationErrors,
      body: req.body,
      query: req.query
    });

    res.status(400).json({
      error: 'Validation Error',
      message: 'Request validation failed',
      timestamp: new Date().toISOString(),
      path: req.path,
      requestId: req.id,
      details: validationErrors
    });

    return;
  }

  // Pass to general error handler
  next(error);
}

/**
 * Rate limit error handler
 */
export function rateLimitHandler(req: Request, res: Response): void {
  logger.warn('Rate limit exceeded', {
    requestId: req.id,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    url: req.url
  });

  res.status(429).json({
    error: 'Too Many Requests',
    message: 'Rate limit exceeded. Please try again later.',
    timestamp: new Date().toISOString(),
    path: req.path,
    requestId: req.id,
    retryAfter: '1 minute'
  });
}

/**
 * Request timeout handler
 */
export function timeoutHandler(req: Request, res: Response): void {
  logger.warn('Request timeout', {
    requestId: req.id,
    url: req.url,
    method: req.method
  });

  res.status(408).json({
    error: 'Request Timeout',
    message: 'Request took too long to process',
    timestamp: new Date().toISOString(),
    path: req.path,
    requestId: req.id
  });
}

// Helper functions
function getErrorType(statusCode: number): string {
  switch (statusCode) {
    case 400:
      return 'Bad Request';
    case 401:
      return 'Unauthorized';
    case 403:
      return 'Forbidden';
    case 404:
      return 'Not Found';
    case 405:
      return 'Method Not Allowed';
    case 409:
      return 'Conflict';
    case 422:
      return 'Unprocessable Entity';
    case 429:
      return 'Too Many Requests';
    case 500:
      return 'Internal Server Error';
    case 502:
      return 'Bad Gateway';
    case 503:
      return 'Service Unavailable';
    case 504:
      return 'Gateway Timeout';
    default:
      return 'Error';
  }
}

function getErrorMessage(error: CustomError, statusCode: number): string {
  if (error.message && statusCode !== 500) {
    return error.message;
  }
  
  return getErrorType(statusCode);
}