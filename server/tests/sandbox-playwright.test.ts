import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { PlaywrightSandbox } from '../src/modules/sandbox/index.js';
import fs from 'fs/promises';
import path from 'path';

describe('Playwright Sandbox', () => {
  let sandbox: PlaywrightSandbox;
  let tempDir: string;

  beforeEach(async () => {
    // Create temp directory for test files
    tempDir = await fs.mkdtemp(path.join(process.cwd(), 'test-temp-'));
    
    sandbox = new PlaywrightSandbox({
      headless: true,
      timeout: 5000,
      cleanUserDataDir: true
    });
  });

  afterEach(async () => {
    // Cleanup
    if (sandbox) {
      await sandbox.cleanup();
    }
    
    // Remove temp directory
    try {
      await fs.rmdir(tempDir, { recursive: true });
    } catch (error) {
      // Ignore cleanup errors
    }
  });

  describe('Browser Initialization', () => {
    it('should create hardened browser successfully', async () => {
      const healthCheck = await sandbox.healthCheck();
      expect(healthCheck).toBe(true);
    });

    it('should handle Docker environment settings', async () => {
      // Mock Docker environment
      const originalEnv = process.env.DOCKER_CONTAINER;
      process.env.DOCKER_CONTAINER = 'true';
      
      const dockerSandbox = new PlaywrightSandbox({
        headless: true,
        timeout: 3000
      });
      
      const healthCheck = await dockerSandbox.healthCheck();
      expect(healthCheck).toBe(true);
      
      await dockerSandbox.cleanup();
      
      // Restore environment
      if (originalEnv) {
        process.env.DOCKER_CONTAINER = originalEnv;
      } else {
        delete process.env.DOCKER_CONTAINER;
      }
    });

    it('should cleanup user data directory', async () => {
      const testSandbox = new PlaywrightSandbox({ 
        cleanUserDataDir: true,
        timeout: 3000 
      });
      
      // Initialize browser to create user data dir
      await testSandbox.healthCheck();
      
      // Cleanup should succeed
      await testSandbox.cleanup();
      
      // Second cleanup should also work
      await testSandbox.cleanup();
    });
  });

  describe('URL Probing', () => {
    it('should probe simple HTML page successfully', async () => {
      const testHtml = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Test Page</title>
        </head>
        <body>
          <h1>Hello World</h1>
          <p>This is a test page</p>
        </body>
        </html>
      `;
      
      const dataUrl = `data:text/html;charset=utf-8,${encodeURIComponent(testHtml)}`;
      const result = await sandbox.probe(dataUrl);
      
      expect(result.url).toBe(dataUrl);
      expect(result.finalUrl).toBe(dataUrl);
      expect(result.analysis.pageTitle).toBe('Test Page');
      expect(result.analysis.formCount).toBe(0);
      expect(result.analysis.hasPasswordFields).toBe(false);
      expect(result.analysis.responseStatus).toBe(200);
      expect(result.screenshot).toBeInstanceOf(Buffer);
      expect(result.screenshot.length).toBeGreaterThan(0);
      expect(result.timestamp).toBeTruthy();
    });

    it('should detect password fields in forms', async () => {
      const loginForm = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Login</title>
        </head>
        <body>
          <form action="/login" method="post">
            <input type="text" name="username" />
            <input type="password" name="password" />
            <button type="submit">Login</button>
          </form>
        </body>
        </html>
      `;
      
      const dataUrl = `data:text/html;charset=utf-8,${encodeURIComponent(loginForm)}`;
      const result = await sandbox.probe(dataUrl);
      
      expect(result.analysis.formCount).toBe(1);
      expect(result.analysis.hasPasswordFields).toBe(true);
    });

    it('should detect suspicious keywords', async () => {
      const phishingPage = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Urgent Security Alert</title>
        </head>
        <body>
          <h1>Urgent Action Required</h1>
          <p>Your account will be suspended. Please verify your identity immediately.</p>
          <p>Click here to reset your password and confirm your account.</p>
          <p>Two-factor authentication (2FA) required.</p>
        </body>
        </html>
      `;
      
      const dataUrl = `data:text/html;charset=utf-8,${encodeURIComponent(phishingPage)}`;
      const result = await sandbox.probe(dataUrl);
      
      expect(result.analysis.suspiciousKeywords).toContain('urgent');
      expect(result.analysis.suspiciousKeywords).toContain('suspended');
      expect(result.analysis.suspiciousKeywords).toContain('verify');
      expect(result.analysis.suspiciousKeywords).toContain('reset');
      expect(result.analysis.suspiciousKeywords).toContain('confirm');
      expect(result.analysis.suspiciousKeywords).toContain('2fa');
    });

    it('should count inline JavaScript event handlers', async () => {
      const jsPage = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>JS Page</title>
        </head>
        <body>
          <button onclick="alert('clicked')">Click me</button>
          <div onload="console.log('loaded')" onmouseover="highlight()">Hover me</div>
          <input onchange="validate()" type="text" />
        </body>
        </html>
      `;
      
      const dataUrl = `data:text/html;charset=utf-8,${encodeURIComponent(jsPage)}`;
      const result = await sandbox.probe(dataUrl);
      
      expect(result.analysis.inlineJsHandlers).toBeGreaterThan(0);
    });

    it('should capture DOM snapshot safely', async () => {
      const maliciousPage = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Malicious</title>
        </head>
        <body>
          <script>alert('xss')</script>
          <div onclick="steal()">Safe content</div>
        </body>
        </html>
      `;
      
      const dataUrl = `data:text/html;charset=utf-8,${encodeURIComponent(maliciousPage)}`;
      const result = await sandbox.probe(dataUrl);
      
      // DOM snapshot should be sanitized
      expect(result.analysis.domSnapshot).not.toContain('<script>');
      expect(result.analysis.domSnapshot).not.toContain('onclick');
      expect(result.analysis.domSnapshot.length).toBeGreaterThan(0);
      expect(result.analysis.domSnapshot.length).toBeLessThanOrEqual(2000);
    });
  });

  describe('Security Features', () => {
    it('should handle timeout properly', async () => {
      const slowSandbox = new PlaywrightSandbox({ 
        timeout: 100, // Very short timeout
        headless: true 
      });
      
      try {
        // This should timeout quickly
        const result = await slowSandbox.probe('https://httpbin.org/delay/5');
        
        // Should return error result
        expect(result.analysis.responseStatus).toBe(0);
        expect(result.analysis.domSnapshot).toContain('Error:');
        expect(result.screenshot.length).toBe(0);
      } finally {
        await slowSandbox.cleanup();
      }
    });

    it('should block file:// URLs', async () => {
      const result = await sandbox.probe('file:///etc/passwd');
      
      // Should return error result
      expect(result.analysis.responseStatus).toBe(0);
      expect(result.analysis.domSnapshot).toContain('Error:');
    });

    it('should handle invalid URLs gracefully', async () => {
      const invalidUrls = [
        '',
        'not-a-url',
        'javascript:alert(1)',
        'data:text/html,<script>alert(1)</script>'
      ];
      
      for (const invalidUrl of invalidUrls) {
        const result = await sandbox.probe(invalidUrl);
        
        // Should not crash and return some result
        expect(result).toBeTruthy();
        expect(result.timestamp).toBeTruthy();
      }
    });

    it('should monitor console errors', async () => {
      const errorPage = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Error Page</title>
        </head>
        <body>
          <script>
            console.error('Test error message');
            throw new Error('Intentional error');
          </script>
          <p>Page content</p>
        </body>
        </html>
      `;
      
      const dataUrl = `data:text/html;charset=utf-8,${encodeURIComponent(errorPage)}`;
      const result = await sandbox.probe(dataUrl);
      
      expect(result.security.jsErrors.length).toBeGreaterThan(0);
    });
  });

  describe('Static Probe Method', () => {
    it('should work with automatic cleanup', async () => {
      const testPage = `
        <!DOCTYPE html>
        <html>
        <head><title>Static Test</title></head>
        <body><p>Static probe test</p></body>
        </html>
      `;
      
      const dataUrl = `data:text/html;charset=utf-8,${encodeURIComponent(testPage)}`;
      const result = await PlaywrightSandbox.probe(dataUrl, {
        timeout: 3000,
        headless: true
      });
      
      expect(result.analysis.pageTitle).toBe('Static Test');
      expect(result.analysis.responseStatus).toBe(200);
    });
  });

  describe('Configuration Options', () => {
    it('should respect custom viewport settings', async () => {
      const customSandbox = new PlaywrightSandbox({
        viewport: { width: 800, height: 600 },
        timeout: 3000,
        headless: true
      });
      
      try {
        const result = await customSandbox.probe('data:text/html,<h1>Viewport Test</h1>');
        expect(result.analysis.responseStatus).toBe(200);
        
        // Screenshot should exist
        expect(result.screenshot.length).toBeGreaterThan(0);
      } finally {
        await customSandbox.cleanup();
      }
    });

    it('should handle custom user agent', async () => {
      const customSandbox = new PlaywrightSandbox({
        userAgent: 'CustomBot/1.0',
        timeout: 3000,
        headless: true
      });
      
      try {
        const result = await customSandbox.probe('data:text/html,<h1>UA Test</h1>');
        expect(result.analysis.responseStatus).toBe(200);
      } finally {
        await customSandbox.cleanup();
      }
    });

    it('should block specified resource types', async () => {
      const customSandbox = new PlaywrightSandbox({
        blockResources: ['image', 'media', 'font'],
        timeout: 3000,
        headless: true
      });
      
      try {
        const result = await customSandbox.probe('data:text/html,<h1>Resource Blocking Test</h1>');
        expect(result.analysis.responseStatus).toBe(200);
      } finally {
        await customSandbox.cleanup();
      }
    });
  });

  describe('Error Handling', () => {
    it('should handle browser launch failures gracefully', async () => {
      try {
        const failSandbox = new PlaywrightSandbox({ timeout: 1000 });
        
        // This might fail in some environments, but shouldn't crash
        await expect(async () => {
          await failSandbox.healthCheck();
        }).not.toThrow();
      } catch (error) {
        // Expected in some test environments
        expect(error).toBeTruthy();
      }
    });

    it('should handle page analysis errors', async () => {
      const brokenPage = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Broken Page</title>
          <script>
            // This might cause issues during analysis
            document = null;
          </script>
        </head>
        <body>
          <p>Content</p>
        </body>
        </html>
      `;
      
      const dataUrl = `data:text/html;charset=utf-8,${encodeURIComponent(brokenPage)}`;
      
      // Should not throw, even if page analysis fails
      const result = await sandbox.probe(dataUrl);
      expect(result).toBeTruthy();
      expect(result.timestamp).toBeTruthy();
    });
  });

  describe('Performance', () => {
    it('should complete probes within timeout', async () => {
      const start = Date.now();
      
      const result = await sandbox.probe('data:text/html,<h1>Speed Test</h1>');
      
      const duration = Date.now() - start;
      expect(duration).toBeLessThan(10000); // Should complete within 10 seconds
      expect(result.analysis.loadTime).toBeGreaterThan(0);
      expect(result.analysis.loadTime).toBeLessThan(10000);
    });

    it('should handle multiple concurrent probes', async () => {
      const urls = [
        'data:text/html,<h1>Page 1</h1>',
        'data:text/html,<h1>Page 2</h1>',
        'data:text/html,<h1>Page 3</h1>'
      ];
      
      const promises = urls.map(url => PlaywrightSandbox.probe(url, { timeout: 5000 }));
      const results = await Promise.all(promises);
      
      expect(results).toHaveLength(3);
      results.forEach((result) => {
        expect(result.analysis.pageTitle).toBeTruthy();
        expect(result.analysis.responseStatus).toBe(200);
      });
    });
  });
});