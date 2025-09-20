import swaggerJSDoc from 'swagger-jsdoc';

const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'Phishing Shield API',
    version: '1.0.0',
    description: `
      A privacy-respecting AI-powered email security solution that analyzes email content 
      and links in real-time. Phishing Shield uses advanced NLP and sandboxed URL analysis 
      to provide instant Green/Yellow/Red risk assessments.
      
      ## Features
      - 🔍 AI-Powered email content analysis
      - 🌐 Sandboxed URL scanning with headless browser
      - 🚦 Clear risk assessment (Green/Yellow/Red)
      - 🔒 Privacy-first design with no data retention
      - ⚡ Real-time threat detection
      
      ## Rate Limiting
      - General endpoints: 100 requests per 15 minutes
      - Analysis endpoints: 20 requests per 5 minutes
      - Health check: No rate limit
      
      ## Security
      All requests are logged for security monitoring. Sandbox analysis is performed 
      in isolated environments with no persistent storage.
    `,
    contact: {
      name: 'Phishing Shield Team',
      email: 'support@phishing-shield.com',
      url: 'https://github.com/username/phishing-shield'
    },
    license: {
      name: 'MIT',
      url: 'https://opensource.org/licenses/MIT'
    }
  },
  servers: [
    {
      url: process.env.API_BASE_URL || 'http://localhost:3001',
      description: 'Development server'
    },
    {
      url: 'https://api.phishing-shield.com',
      description: 'Production server'
    }
  ],
  tags: [
    {
      name: 'Analysis',
      description: 'Email and URL analysis endpoints'
    },
    {
      name: 'Preview',
      description: 'Safe URL preview functionality'
    },
    {
      name: 'System',
      description: 'System health and monitoring'
    }
  ],
  components: {
    schemas: {
      ScanRequest: {
        type: 'object',
        required: ['links'],
        properties: {
          subject: {
            type: 'string',
            description: 'Email subject line (optional)',
            example: 'Urgent: Verify your account',
            maxLength: 500
          },
          body: {
            type: 'string',
            description: 'Email body content (optional)',
            example: 'Dear customer, please click here to verify your account immediately to avoid suspension.',
            maxLength: 10000
          },
          links: {
            type: 'array',
            description: 'Array of URLs to analyze',
            minItems: 1,
            maxItems: 10,
            items: {
              type: 'string',
              format: 'uri',
              example: 'https://suspicious-site.com/verify?token=abc123'
            }
          }
        }
      },
      AnalysisResult: {
        type: 'object',
        required: ['level', 'score', 'reasons', 'evidence'],
        properties: {
          level: {
            type: 'string',
            enum: ['green', 'yellow', 'red'],
            description: 'Risk level assessment',
            example: 'red'
          },
          score: {
            type: 'number',
            minimum: 0,
            maximum: 1,
            description: 'Risk score (0 = safe, 1 = very dangerous)',
            example: 0.85
          },
          reasons: {
            type: 'array',
            description: 'List of reasons for the risk assessment',
            items: {
              type: 'string',
              example: 'Contains suspicious keywords: urgent, verify, suspended'
            }
          },
          evidence: {
            type: 'object',
            description: 'Detailed evidence and analysis metadata',
            properties: {
              timestamp: {
                type: 'string',
                format: 'date-time',
                description: 'Analysis timestamp'
              },
              scoring: {
                type: 'object',
                description: 'Detailed scoring breakdown',
                properties: {
                  nlp: { type: 'number', description: 'NLP analysis score (0-1)' },
                  url: { type: 'number', description: 'URL analysis score (0-1)' },
                  sandbox: { type: 'number', description: 'Sandbox analysis score (0-1)' },
                  combined: { type: 'number', description: 'Combined risk score (0-1)' }
                }
              },
              analysis: {
                type: 'object',
                description: 'Raw analysis results',
                properties: {
                  requestId: { type: 'string', description: 'Unique request identifier' },
                  processingTime: { type: 'number', description: 'Total processing time in milliseconds' },
                  linksAnalyzed: { type: 'number', description: 'Number of links analyzed' },
                  confidence: { type: 'number', description: 'Confidence level (0-1)' }
                }
              }
            }
          }
        }
      },
      HealthCheck: {
        type: 'object',
        required: ['status', 'timestamp', 'version', 'uptime', 'services'],
        properties: {
          status: {
            type: 'string',
            enum: ['healthy', 'degraded', 'unhealthy'],
            description: 'Overall system health status'
          },
          timestamp: {
            type: 'string',
            format: 'date-time',
            description: 'Health check timestamp'
          },
          version: {
            type: 'string',
            description: 'API version',
            example: '1.0.0'
          },
          uptime: {
            type: 'number',
            description: 'System uptime in seconds',
            example: 3600
          },
          services: {
            type: 'object',
            required: ['nlp', 'url', 'sandbox'],
            properties: {
              nlp: {
                type: 'string',
                enum: ['operational', 'degraded', 'down'],
                description: 'NLP analysis service status'
              },
              url: {
                type: 'string',
                enum: ['operational', 'degraded', 'down'],
                description: 'URL analysis service status'
              },
              sandbox: {
                type: 'string',
                enum: ['operational', 'degraded', 'down'],
                description: 'Sandbox analysis service status'
              }
            }
          }
        }
      },
      ErrorResponse: {
        type: 'object',
        required: ['error', 'message', 'timestamp'],
        properties: {
          error: {
            type: 'string',
            description: 'Error type',
            example: 'Validation Error'
          },
          message: {
            type: 'string',
            description: 'Human-readable error message',
            example: 'Invalid request data'
          },
          timestamp: {
            type: 'string',
            format: 'date-time',
            description: 'Error timestamp'
          },
          path: {
            type: 'string',
            description: 'Request path that caused the error',
            example: '/scan'
          },
          requestId: {
            type: 'string',
            description: 'Unique request identifier for tracking',
            example: 'abc123'
          },
          details: {
            type: 'array',
            description: 'Detailed validation errors (for validation failures)',
            items: {
              type: 'object',
              properties: {
                field: {
                  type: 'string',
                  example: 'links.0'
                },
                message: {
                  type: 'string',
                  example: 'Invalid URL format'
                },
                code: {
                  type: 'string',
                  example: 'invalid_string'
                }
              }
            }
          }
        }
      }
    },
    responses: {
      AnalysisSuccess: {
        description: 'Analysis completed successfully',
        content: {
          'application/json': {
            schema: {
              $ref: '#/components/schemas/AnalysisResult'
            },
            examples: {
              green_safe: {
                summary: 'Green (Safe) - Legitimate content',
                description: 'A legitimate email with no suspicious indicators',
                value: {
                  level: 'green',
                  score: 0.15,
                  reasons: [
                    'Content appears legitimate',
                    'All URLs use HTTPS with valid certificates',
                    'Domain reputation is positive',
                    'No suspicious keywords detected'
                  ],
                  evidence: {
                    timestamp: '2024-03-20T10:30:00Z',
                    scoring: {
                      nlp: 0.12,
                      url: 0.08,
                      sandbox: 0.05,
                      combined: 0.15
                    },
                    analysis: {
                      requestId: 'req_abc123',
                      processingTime: 1250,
                      linksAnalyzed: 2,
                      confidence: 0.92
                    }
                  }
                }
              },
              yellow_suspicious: {
                summary: 'Yellow (Suspicious) - Moderate risk detected',
                description: 'Content with some suspicious characteristics requiring caution',
                value: {
                  level: 'yellow',
                  score: 0.45,
                  reasons: [
                    'Contains urgency indicators: "act now", "limited time"',
                    'URL shortener detected (bit.ly)',
                    'Mixed content quality - some legitimate elements',
                    'Sender domain has moderate reputation score'
                  ],
                  evidence: {
                    timestamp: '2024-03-20T10:35:00Z',
                    scoring: {
                      nlp: 0.38,
                      url: 0.52,
                      sandbox: 0.41,
                      combined: 0.45
                    },
                    analysis: {
                      requestId: 'req_def456',
                      processingTime: 2100,
                      linksAnalyzed: 1,
                      confidence: 0.78
                    }
                  }
                }
              },
              red_dangerous: {
                summary: 'Red (Dangerous) - High risk phishing attempt',
                description: 'Strong indicators of phishing/malicious content - high confidence threat',
                value: {
                  level: 'red',
                  score: 0.87,
                  reasons: [
                    'Multiple phishing indicators detected',
                    'Credential harvesting keywords: "verify password", "confirm account"',
                    'URL uses IP address instead of domain name',
                    'Suspicious domain: payp4l-security[.]com (typosquatting)',
                    'Contains social engineering: fear tactics, urgent action required',
                    'Sandbox detected login forms with password fields',
                    'Domain created recently with poor reputation'
                  ],
                  evidence: {
                    timestamp: '2024-03-20T10:40:00Z',
                    scoring: {
                      nlp: 0.82,
                      url: 0.94,
                      sandbox: 0.89,
                      combined: 0.87
                    },
                    analysis: {
                      requestId: 'req_ghi789',
                      processingTime: 3450,
                      linksAnalyzed: 3,
                      confidence: 0.96
                    }
                  }
                }
              }
            }
          }
        }
      },
      BadRequest: {
        description: 'Invalid request data',
        content: {
          'application/json': {
            schema: {
              $ref: '#/components/schemas/ErrorResponse'
            },
            examples: {
              validation_error: {
                summary: 'Validation Error',
                description: 'Request validation failed due to invalid or missing data',
                value: {
                  error: 'Validation Error',
                  message: 'Invalid request data',
                  timestamp: '2024-03-20T10:25:00Z',
                  path: '/scan',
                  requestId: 'req_err123',
                  details: [
                    {
                      field: 'links.0',
                      message: 'Invalid URL format',
                      code: 'invalid_string'
                    }
                  ]
                }
              },
              missing_links: {
                summary: 'Missing Required Field',
                description: 'The required links array is missing or empty',
                value: {
                  error: 'Validation Error',
                  message: 'At least one URL is required',
                  timestamp: '2024-03-20T10:25:00Z',
                  path: '/scan',
                  requestId: 'req_err124'
                }
              }
            }
          }
        }
      },
      TooManyRequests: {
        description: 'Rate limit exceeded',
        content: {
          'application/json': {
            schema: {
              $ref: '#/components/schemas/ErrorResponse'
            }
          }
        }
      },
      InternalServerError: {
        description: 'Internal server error',
        content: {
          'application/json': {
            schema: {
              $ref: '#/components/schemas/ErrorResponse'
            }
          }
        }
      },
      ServiceUnavailable: {
        description: 'Service temporarily unavailable',
        content: {
          'application/json': {
            schema: {
              $ref: '#/components/schemas/ErrorResponse'
            }
          }
        }
      }
    },
    securitySchemes: {
      ApiKeyAuth: {
        type: 'apiKey',
        in: 'header',
        name: 'X-API-Key',
        description: 'API key for authenticated access (future feature)'
      }
    }
  },
  security: [],
  externalDocs: {
    description: 'GitHub Repository',
    url: 'https://github.com/username/phishing-shield'
  }
};

const options = {
  definition: swaggerDefinition,
  apis: [
    './src/routes/*.ts',
    './src/app.ts'
  ]
};

export function generateOpenAPISpec() {
  return swaggerJSDoc(options);
}