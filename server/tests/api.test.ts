import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';

describe('Phishing Shield API', () => {
  beforeAll(async () => {
    // Initialize test environment
  });

  afterAll(async () => {
    // Cleanup
  });

  describe('Health Check', () => {
    it('should return health status', async () => {
      const response = await request(app)
        .get('/healthz')
        .expect(200);

      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('version');
      expect(response.body).toHaveProperty('uptime');
      expect(response.body).toHaveProperty('services');
    });
  });

  describe('OpenAPI Documentation', () => {
    it('should return OpenAPI spec', async () => {
      const response = await request(app)
        .get('/openapi.json')
        .expect(200);

      expect(response.body).toHaveProperty('openapi');
      expect(response.body).toHaveProperty('info');
      expect(response.body).toHaveProperty('paths');
    });
  });

  describe('Scan Endpoint', () => {
    it('should validate request body', async () => {
      const response = await request(app)
        .post('/scan')
        .send({})
        .expect(400);

      expect(response.body).toHaveProperty('error', 'Validation Error');
    });

    it('should require at least one link', async () => {
      const response = await request(app)
        .post('/scan')
        .send({ links: [] })
        .expect(400);

      expect(response.body).toHaveProperty('error', 'Validation Error');
    });

    it('should validate URL format', async () => {
      const response = await request(app)
        .post('/scan')
        .send({ links: ['not-a-valid-url'] })
        .expect(400);

      expect(response.body).toHaveProperty('error', 'Validation Error');
    });

    it('should analyze valid request', async () => {
      const response = await request(app)
        .post('/scan')
        .send({
          subject: 'Test email',
          body: 'This is a test email',
          links: ['https://example.com']
        })
        .expect(200);

      expect(response.body).toHaveProperty('level');
      expect(response.body).toHaveProperty('score');
      expect(response.body).toHaveProperty('reasons');
      expect(response.body).toHaveProperty('evidence');
      expect(['green', 'yellow', 'red']).toContain(response.body.level);
    }, 30000); // Increase timeout for sandbox analysis
  });

  describe('Safe Open Endpoint', () => {
    it('should require url parameter', async () => {
      const response = await request(app)
        .get('/safe-open')
        .expect(400);

      expect(response.body).toHaveProperty('error', 'Validation Error');
    });

    it('should validate URL format', async () => {
      const response = await request(app)
        .get('/safe-open?url=not-a-valid-url')
        .expect(400);

      expect(response.body).toHaveProperty('error', 'Validation Error');
    });

    it('should return HTML preview', async () => {
      const response = await request(app)
        .get('/safe-open?url=https://example.com')
        .expect(200);

      expect(response.headers['content-type']).toMatch(/text\/html/);
      expect(response.text).toContain('<!DOCTYPE html>');
    }, 30000); // Increase timeout for sandbox analysis
  });

  describe('Error Handling', () => {
    it('should handle 404 for unknown routes', async () => {
      const response = await request(app)
        .get('/unknown-route')
        .expect(404);

      expect(response.body).toHaveProperty('error', 'Not Found');
    });

    it('should handle invalid JSON', async () => {
      const response = await request(app)
        .post('/scan')
        .type('json')
        .send('invalid json')
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });
  });
});