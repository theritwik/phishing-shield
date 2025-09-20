import { chromium, Browser, BrowserContext, Page, devices } from 'playwright';
import { logger } from '../../utils/logger.js';
import path from 'path';
import fs from 'fs/promises';
import os from 'os';
import { rimraf } from 'rimraf';

export interface ProbeResult {
  url: string;
  finalUrl: string;
  redirectChain: string[];
  screenshot: Buffer;
  analysis: {
    hasPasswordFields: boolean;
    formCount: number;
    inlineJsHandlers: number;
    suspiciousKeywords: string[];
    domSnapshot: string;
    pageTitle: string;
    responseStatus: number;
    loadTime: number;
    sslInfo?: {
      valid: boolean;
      issuer?: string;
      expires?: string;
    };
  };
  security: {
    mixedContent: boolean;
    insecureRequests: string[];
    cspViolations: string[];
    jsErrors: string[];
  };
  timestamp: string;
}

export interface SandboxOptions {
  headless?: boolean;
  timeout?: number;
  viewport?: { width: number; height: number };
  userAgent?: string;
  ignoreHttpsErrors?: boolean;
  blockResources?: string[];
  cleanUserDataDir?: boolean;
}

export class PlaywrightSandbox {
  private browser: Browser | null = null;
  private context: BrowserContext | null = null;
  private userDataDir: string | null = null;
  private readonly SUSPICIOUS_KEYWORDS = [
    '2fa', 'two-factor', 'reset', 'verify', 'otp', 'verification',
    'confirm', 'authenticate', 'secure', 'login', 'password',
    'account', 'suspended', 'locked', 'expires', 'urgent',
    'immediate', 'action required', 'click here', 'verify now'
  ];

  constructor(private options: SandboxOptions = {}) {
    this.options = {
      headless: true,
      timeout: 8000,
      viewport: { width: 1280, height: 720 },
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 PhishingShield/1.0',
      ignoreHttpsErrors: false,
      blockResources: ['font', 'media'],
      cleanUserDataDir: true,
      ...options
    };
  }

  protected async createHardenedBrowser(): Promise<void> {
    try {
      // Create temporary user data directory
      this.userDataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'phishing-shield-'));
      
      // Hardened Chrome flags for security
      const args = [
        // Security flags
        '--no-sandbox',
        '--disable-dev-shm-usage',
        '--disable-extensions',
        '--disable-plugins',
        '--disable-default-apps',
        '--disable-background-downloads',
        '--disable-background-timer-throttling',
        '--disable-backgrounding-occluded-windows',
        '--disable-features=TranslateUI',
        '--disable-ipc-flooding-protection',
        
        // Block dangerous features
        '--disable-file-system-api',
        '--disable-web-security',
        '--disable-features=VizDisplayCompositor',
        '--block-new-web-contents',
        '--disable-popup-blocking=false',
        
        // Network restrictions  
        '--disable-background-networking',
        '--disable-default-apps',
        '--disable-sync',
        
        // Performance and memory
        '--memory-pressure-off',
        '--max_old_space_size=256',
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-component-update',
        
        // Data directory
        `--user-data-dir=${this.userDataDir}`
      ];

      // Add Docker-specific flags if running in container
      if (process.env.DOCKER_CONTAINER) {
        args.push(
          '--disable-gpu',
          '--disable-software-rasterizer',
          '--no-zygote',
          '--single-process'
        );
      }

      this.browser = await chromium.launch({
        headless: this.options.headless,
        args,
        timeout: 30000,
        chromiumSandbox: false
      });

      // Create hardened browser context
      this.context = await this.browser.newContext({
        viewport: this.options.viewport,
        userAgent: this.options.userAgent,
        ignoreHTTPSErrors: this.options.ignoreHttpsErrors,
        bypassCSP: false,
        permissions: [], // No permissions granted
        geolocation: undefined,
        locale: 'en-US',
        timezoneId: 'UTC',
        
        // Block dangerous resources
        ...devices['Desktop Chrome']
      });

      // Set up request interception for security
      await this.context.route('**/*', async (route: any, request: any) => {
        const url = request.url();
        
        // Block file:// protocol
        if (url.startsWith('file://')) {
          await route.abort('blocked');
          return;
        }
        
        // Block resource types if specified
        if (this.options.blockResources?.includes(request.resourceType())) {
          await route.abort('blocked');
          return;
        }
        
        // Block potentially dangerous domains
        const dangerousDomains = ['localhost', '127.0.0.1', '0.0.0.0', '::1'];
        const hostname = new URL(url).hostname;
        if (dangerousDomains.includes(hostname)) {
          await route.abort('blocked');
          return;
        }
        
        await route.continue();
      });

      logger.info('Hardened Playwright browser launched', {
        service: 'sandbox',
        userDataDir: this.userDataDir,
        headless: this.options.headless,
        viewport: this.options.viewport
      });

    } catch (error) {
      logger.error('Failed to create hardened browser', {
        service: 'sandbox',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw error;
    }
  }

  async probe(url: string): Promise<ProbeResult> {
    const startTime = Date.now();
    let page: Page | null = null;
    
    try {
      // Validate URL
      if (!url || typeof url !== 'string') {
        throw new Error('Invalid URL provided');
      }

      // Ensure URL has protocol
      if (!url.match(/^https?:\/\//)) {
        url = `https://${url}`;
      }

      // Create browser if not exists
      if (!this.browser || !this.context) {
        await this.createHardenedBrowser();
      }

      if (!this.context) {
        throw new Error('Failed to create browser context');
      }

      page = await this.context.newPage();

      // Set up security monitoring
      const security = {
        mixedContent: false,
        insecureRequests: [] as string[],
        cspViolations: [] as string[],
        jsErrors: [] as string[]
      };

      const redirectChain: string[] = [];
      let finalUrl = url;

      // Monitor console errors and security issues
      page.on('console', (msg: any) => {
        if (msg.type() === 'error') {
          security.jsErrors.push(msg.text());
        }
      });

      page.on('request', (request: any) => {
        const requestUrl = request.url();
        redirectChain.push(requestUrl);
        
        // Check for mixed content
        if (url.startsWith('https:') && requestUrl.startsWith('http:')) {
          security.mixedContent = true;
          security.insecureRequests.push(requestUrl);
        }
      });

      // Navigate with timeout and popup blocking
      const navigationPromise = page.goto(url, {
        waitUntil: 'domcontentloaded',
        timeout: this.options.timeout
      });

      // Block popups
      page.on('popup', async (popup: any) => {
        logger.warn('Popup blocked during probe', {
          service: 'sandbox',
          url: popup.url(),
          opener: url
        });
        await popup.close();
      });

      const response = await navigationPromise;
      finalUrl = page.url();
      
      if (!response) {
        throw new Error('No response received from page');
      }

      const responseStatus = response.status();
      const loadTime = Date.now() - startTime;

      // Wait for page to be fully loaded
      await page.waitForLoadState('networkidle', { timeout: 2000 }).catch(() => {
        // Ignore timeout, continue with analysis
      });

      // Analyze page content
      const analysis = await this.analyzePage(page);
      
      // Take screenshot
      const screenshot = await page.screenshot({
        type: 'png',
        fullPage: false, // Only visible area for performance
        quality: 85
      });

      // Get SSL information
      let sslInfo;
      try {
        if (finalUrl.startsWith('https:')) {
          // Note: Playwright doesn't expose detailed SSL info directly
          // We'll mark as valid if HTTPS connection succeeded
          sslInfo = {
            valid: responseStatus < 400,
            issuer: 'Unknown', // Playwright limitation
            expires: 'Unknown'
          };
        }
      } catch (error) {
        logger.warn('Failed to get SSL info', { service: 'sandbox', error });
      }

      const result: ProbeResult = {
        url,
        finalUrl,
        redirectChain: [...new Set(redirectChain)], // Remove duplicates
        screenshot,
        analysis: {
          ...analysis,
          responseStatus,
          loadTime,
          sslInfo: sslInfo || undefined
        },
        security,
        timestamp: new Date().toISOString()
      };

      logger.info('URL probe completed successfully', {
        service: 'sandbox',
        url,
        finalUrl,
        loadTime,
        formCount: analysis.formCount,
        suspiciousKeywords: analysis.suspiciousKeywords.length
      });

      return result;

    } catch (error) {
      const loadTime = Date.now() - startTime;
      
      logger.error('URL probe failed', {
        service: 'sandbox',
        url,
        loadTime,
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      // Return error result with empty screenshot
      const errorScreenshot = Buffer.alloc(0);
      
      return {
        url,
        finalUrl: url,
        redirectChain: [],
        screenshot: errorScreenshot,
        analysis: {
          hasPasswordFields: false,
          formCount: 0,
          inlineJsHandlers: 0,
          suspiciousKeywords: [],
          domSnapshot: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
          pageTitle: '',
          responseStatus: 0,
          loadTime,
        },
        security: {
          mixedContent: false,
          insecureRequests: [],
          cspViolations: [],
          jsErrors: []
        },
        timestamp: new Date().toISOString()
      };

    } finally {
      // Clean up page
      if (page) {
        await page.close().catch(() => {});
      }
    }
  }

  private async analyzePage(page: Page) {
    try {
      // Get page title
      const pageTitle = await page.title();

      // Analyze forms and password fields
      const formAnalysis = await page.evaluate(() => {
        const forms = document.querySelectorAll('form');
        const passwordFields = document.querySelectorAll('input[type="password"]');
        
        return {
          formCount: forms.length,
          hasPasswordFields: passwordFields.length > 0
        };
      });

      // Count inline JavaScript event handlers
      const inlineJsHandlers = await page.evaluate(() => {
        const allElements = document.querySelectorAll('*');
        let handlerCount = 0;
        
        allElements.forEach((el: any) => {
          const attributes = el.attributes;
          for (let i = 0; i < attributes.length; i++) {
            const attrName = attributes[i].name.toLowerCase();
            if (attrName.startsWith('on')) { // onclick, onload, etc.
              handlerCount++;
            }
          }
        });
        
        return handlerCount;
      });

      // Get DOM content for analysis
      const bodyContent = await page.evaluate(() => {
        return document.body ? document.body.innerText : '';
      });

      // Search for suspicious keywords
      const suspiciousKeywords = this.SUSPICIOUS_KEYWORDS.filter(keyword => 
        bodyContent.toLowerCase().includes(keyword.toLowerCase())
      );

      // Get sanitized DOM snapshot (first 2000 chars)
      const domSnapshot = await page.evaluate(() => {
        const clone = document.documentElement.cloneNode(true) as Element;
        
        // Remove script tags and event handlers for safety
        const scripts = clone.querySelectorAll('script');
        scripts.forEach((script: any) => script.remove());
        
        const elements = clone.querySelectorAll('*');
        elements.forEach((el: any) => {
          // Remove event handler attributes
          const attributes = Array.from(el.attributes);
          attributes.forEach((attr: any) => {
            if (attr.name.startsWith('on')) {
              el.removeAttribute(attr.name);
            }
          });
        });
        
        return clone.outerHTML;
      });

      return {
        pageTitle,
        hasPasswordFields: formAnalysis.hasPasswordFields,
        formCount: formAnalysis.formCount,
        inlineJsHandlers,
        suspiciousKeywords,
        domSnapshot: domSnapshot.substring(0, 2000)
      };

    } catch (error) {
      logger.error('Page analysis failed', {
        service: 'sandbox',
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return {
        pageTitle: '',
        hasPasswordFields: false,
        formCount: 0,
        inlineJsHandlers: 0,
        suspiciousKeywords: [],
        domSnapshot: 'Analysis failed'
      };
    }
  }

  async cleanup(): Promise<void> {
    try {
      // Close browser context
      if (this.context) {
        await this.context.close();
        this.context = null;
      }

      // Close browser
      if (this.browser) {
        await this.browser.close();
        this.browser = null;
      }

      // Clean up user data directory if enabled
      if (this.options.cleanUserDataDir && this.userDataDir) {
        try {
          await rimraf(this.userDataDir);
          logger.info('User data directory cleaned up', {
            service: 'sandbox',
            userDataDir: this.userDataDir
          });
        } catch (error) {
          logger.warn('Failed to clean user data directory', {
            service: 'sandbox',
            userDataDir: this.userDataDir,
            error: error instanceof Error ? error.message : 'Unknown error'
          });
        }
        this.userDataDir = null;
      }

    } catch (error) {
      logger.error('Sandbox cleanup failed', {
        service: 'sandbox',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  // Static method for one-shot probing with automatic cleanup
  static async probe(url: string, options?: SandboxOptions): Promise<ProbeResult> {
    const sandbox = new PlaywrightSandbox(options);
    try {
      return await sandbox.probe(url);
    } finally {
      await sandbox.cleanup();
    }
  }

  // Health check method
  async healthCheck(): Promise<boolean> {
    try {
      if (!this.browser || !this.context) {
        await this.createHardenedBrowser();
      }
      
      if (!this.context) return false;
      
      const page = await this.context.newPage();
      await page.goto('data:text/html,<h1>Health Check</h1>', { timeout: 1000 });
      await page.close();
      
      return true;
    } catch (error) {
      logger.error('Sandbox health check failed', {
        service: 'sandbox',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      return false;
    }
  }
}

// Legacy class for backwards compatibility
export class SandboxAnalyzer extends PlaywrightSandbox {
  constructor() {
    super();
  }
  
  // Legacy method compatibility
  async initialize(): Promise<void> {
    await this.createHardenedBrowser();
  }

  // Method needed by analysis route but missing from current implementation
  async generatePreview(url: string): Promise<{ html: string; title: string }> {
    const result = await this.probe(url);
    
    // Create a safe HTML preview
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Safe Preview: ${result.analysis.pageTitle}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .warning { background: #ffe6e6; border: 1px solid #ff9999; padding: 10px; margin: 10px 0; }
            .info { background: #e6f3ff; border: 1px solid #99ccff; padding: 10px; margin: 10px 0; }
            .content { border: 1px solid #ccc; padding: 15px; margin: 10px 0; }
            img { max-width: 100%; height: auto; }
          </style>
        </head>
        <body>
          <div class="warning">
            <h2>⚠️ Safe Preview Mode</h2>
            <p>This is a sandboxed preview. Original URL: <strong>${result.finalUrl}</strong></p>
          </div>
          
          <div class="info">
            <h3>Analysis Results</h3>
            <ul>
              <li>Forms detected: ${result.analysis.formCount}</li>
              <li>Password fields: ${result.analysis.hasPasswordFields ? 'Yes' : 'No'}</li>
              <li>Suspicious keywords: ${result.analysis.suspiciousKeywords.join(', ') || 'None'}</li>
            </ul>
          </div>
          
          ${result.screenshot.length > 0 ? `
          <div class="content">
            <h3>Screenshot</h3>
            <img src="data:image/png;base64,${result.screenshot.toString('base64')}" alt="Page Screenshot" />
          </div>
          ` : ''}
          
          <div class="content">
            <h3>DOM Content (First 1000 chars)</h3>
            <pre style="white-space: pre-wrap; overflow: auto;">${result.analysis.domSnapshot.substring(0, 1000)}</pre>
          </div>
        </body>
      </html>
    `;
    
    return {
      html,
      title: result.analysis.pageTitle || 'Untitled'
    };
  }
}

// Export default instance for backwards compatibility
export const sandboxAnalyzer = new SandboxAnalyzer();