import { Request, Response, NextFunction } from 'express';
import { nlpAnalyzer } from '@/modules/nlp/index.js';
import { urlAnalyzer } from '@/modules/url/index.js';
import { sandboxAnalyzer } from '@/modules/sandbox/index.js';
import { scoreCalculator } from '@/modules/score/index.js';
import { ScanRequestSchema, SafeOpenQuerySchema } from '@/validation/schemas.js';
import { logger } from '@/utils/logger.js';

/**
 * @swagger
 * /scan:
 *   post:
 *     summary: Analyze email content and links for phishing threats
 *     description: |
 *       Performs comprehensive analysis of email content and embedded URLs to detect phishing attempts.
 *       Uses multiple analysis engines (NLP, URL analysis, sandbox) to provide accurate risk assessment.
 *       
 *       **Risk Levels:**
 *       - 🟢 **Green (0.0-0.3)**: Safe content with no significant threats detected
 *       - 🟡 **Yellow (0.3-0.7)**: Suspicious content requiring caution - verify sender
 *       - 🔴 **Red (0.7-1.0)**: High risk phishing attempt - do not interact
 *       
 *       **Analysis Components:**
 *       - **NLP Analysis**: Detects social engineering, urgency tactics, credential harvesting keywords
 *       - **URL Analysis**: Checks domain reputation, URL structure, redirects, HTTPS usage
 *       - **Sandbox Analysis**: Safe browser simulation to detect malicious behavior
 *     tags: [Analysis]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ScanRequest'
 *           examples:
 *             legitimate_email:
 *               summary: 'Legitimate Newsletter'
 *               description: 'A typical legitimate email newsletter'
 *               value:
 *                 subject: 'Weekly Newsletter - March Updates'
 *                 body: 'Hello! Here are this week''s updates from our team. Visit our website to learn more about our latest features.'
 *                 links: ['https://company.com/newsletter', 'https://company.com/unsubscribe']
 *             suspicious_email:
 *               summary: 'Suspicious Phishing Attempt'
 *               description: 'Email with multiple phishing indicators'
 *               value:
 *                 subject: 'URGENT: Your account will be suspended!'
 *                 body: 'Your PayPal account requires immediate verification. Click here to confirm your password and prevent account suspension within 24 hours.'
 *                 links: ['https://payp4l-security.com/verify', 'http://192.168.1.100/confirm']
 *             url_only_scan:
 *               summary: 'URL-Only Analysis'
 *               description: 'Analyze suspicious URLs without email context'
 *               value:
 *                 links: ['https://bit.ly/suspicious123', 'http://phishing-site.tk/login']
 *     responses:
 *       200:
 *         $ref: '#/components/responses/AnalysisSuccess'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       429:
 *         $ref: '#/components/responses/TooManyRequests'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
export async function scanHandler(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // Validate request body
    const validationResult = ScanRequestSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid request data',
        details: validationResult.error.errors,
        timestamp: new Date().toISOString(),
        path: req.path
      });
      return;
    }

    const { subject, body, links } = validationResult.data;
    
    logger.info('Starting scan analysis', {
      requestId: req.id,
      linksCount: links.length,
      hasSubject: !!subject,
      hasBody: !!body
    });

    // Perform parallel analysis
    const [nlpAnalysis, urlAnalyses] = await Promise.all([
      nlpAnalyzer.analyzeText(subject, body),
      urlAnalyzer.analyzeBatch(links)
    ]);

    // Analyze first link in sandbox for detailed inspection
    let sandboxResult;
    if (links.length > 0) {
      try {
        sandboxResult = await sandboxAnalyzer.probe(links[0]);
      } catch (sandboxError) {
        logger.warn('Sandbox analysis failed', {
          requestId: req.id,
          url: links[0],
          error: sandboxError instanceof Error ? sandboxError.message : 'Unknown error'
        });
        // Continue without sandbox result
      }
    }

    // Combine results into final score
    const result = scoreCalculator.combine(nlpAnalysis, urlAnalyses, sandboxResult);

    logger.info('Scan analysis completed', {
      requestId: req.id,
      level: result.level,
      score: result.score,
      reasonsCount: result.reasons.length
    });

    res.json(result);

  } catch (error) {
    logger.error('Scan analysis error', {
      requestId: req.id,
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    });
    
    next(error);
  }
}

/**
 * @swagger
 * /safe-open:
 *   get:
 *     summary: Safely preview a URL in a sandboxed environment
 *     description: |
 *       Generates a safe preview of potentially malicious URLs using sandboxed browser analysis.
 *       The URL is loaded in an isolated environment and returned as sanitized HTML with risk assessment.
 *       
 *       **Security Features:**
 *       - Isolated browser environment with no network persistence
 *       - Content Security Policy headers to prevent script execution
 *       - All external resources are blocked or sanitized
 *       - No cookies or session data retained
 *       
 *       **Use Cases:**
 *       - Preview suspicious links before deciding to visit them
 *       - Analyze phishing pages safely
 *       - Security research and threat analysis
 *       - Email security analysis workflows
 *     tags: [Preview]
 *     parameters:
 *       - in: query
 *         name: url
 *         required: true
 *         schema:
 *           type: string
 *           format: uri
 *           maxLength: 2048
 *         description: URL to preview safely
 *         examples:
 *           legitimate_site:
 *             summary: 'Legitimate Website'
 *             description: 'Preview a legitimate website safely'
 *             value: 'https://github.com/explore'
 *           suspicious_domain:
 *             summary: 'Suspicious Domain'
 *             description: 'Preview a potentially malicious domain'
 *             value: 'https://payp4l-security.com/login'
 *           ip_based_url:
 *             summary: 'IP-Based URL'
 *             description: 'Preview a URL using IP address instead of domain'
 *             value: 'http://192.168.1.100/phishing-page'
 *     responses:
 *       200:
 *         description: Safe preview generated successfully
 *         headers:
 *           X-Frame-Options:
 *             description: 'DENY - Prevents embedding in frames'
 *             schema:
 *               type: string
 *               example: 'DENY'
 *           X-Content-Type-Options:
 *             description: 'nosniff - Prevents MIME type sniffing'
 *             schema:
 *               type: string
 *               example: 'nosniff'
 *           Content-Security-Policy:
 *             description: 'Restrictive CSP to prevent script execution'
 *             schema:
 *               type: string
 *               example: "default-src 'none'; style-src 'unsafe-inline'; img-src data: https:;"
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *               description: Sanitized HTML preview with risk assessment banner
 *             examples:
 *               safe_preview:
 *                 summary: 'Safe Website Preview'
 *                 description: 'HTML preview of a legitimate website with safety indicators'
 *                 value: |
 *                   <!DOCTYPE html>
 *                   <html>
 *                     <head>
 *                       <title>Safe Preview: GitHub Explore</title>
 *                       <style>
 *                         .phishing-shield-banner { background: #22c55e; color: white; padding: 10px; text-align: center; }
 *                         .risk-green { border-left: 4px solid #22c55e; }
 *                       </style>
 *                     </head>
 *                     <body>
 *                       <div class="phishing-shield-banner risk-green">
 *                         🟢 SAFE PREVIEW - Risk Level: Green | This appears to be a legitimate website
 *                       </div>
 *                       <!-- Sanitized website content -->
 *                       <div class="preview-content">
 *                         <h1>GitHub Explore</h1>
 *                         <p>Discover interesting projects and repositories...</p>
 *                       </div>
 *                     </body>
 *                   </html>
 *               suspicious_preview:
 *                 summary: 'Suspicious Website Preview'
 *                 description: 'HTML preview of a suspicious website with warning indicators'
 *                 value: |
 *                   <!DOCTYPE html>
 *                   <html>
 *                     <head>
 *                       <title>Safe Preview: Suspicious Site</title>
 *                       <style>
 *                         .phishing-shield-banner { background: #ef4444; color: white; padding: 10px; text-align: center; }
 *                         .risk-red { border-left: 4px solid #ef4444; }
 *                       </style>
 *                     </head>
 *                     <body>
 *                       <div class="phishing-shield-banner risk-red">
 *                         🔴 HIGH RISK - This appears to be a phishing attempt. Do not enter personal information.
 *                       </div>
 *                       <!-- Sanitized suspicious content -->
 *                       <div class="preview-content">
 *                         <h1>PayPal Account Security</h1>
 *                         <form>
 *                           <p>Please verify your account immediately...</p>
 *                           <input type="password" placeholder="Password" disabled>
 *                           <button type="button" disabled>Login (Disabled in Preview)</button>
 *                         </form>
 *                       </div>
 *                     </body>
 *                   </html>
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       429:
 *         $ref: '#/components/responses/TooManyRequests'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
export async function safeOpenHandler(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // Validate query parameters
    const validationResult = SafeOpenQuerySchema.safeParse(req.query);
    
    if (!validationResult.success) {
      res.status(400).json({
        error: 'Validation Error',
        message: 'Invalid URL provided',
        details: validationResult.error.errors,
        timestamp: new Date().toISOString(),
        path: req.path
      });
      return;
    }

    const { url } = validationResult.data;
    
    logger.info('Generating safe preview', {
      requestId: req.id,
      url
    });

    // Generate safe preview using sandbox
    const { html, title } = await sandboxAnalyzer.generatePreview(url);

    logger.info('Safe preview generated', {
      requestId: req.id,
      url,
      title: title.substring(0, 50)
    });

    // Set security headers for the preview
    res.set({
      'Content-Type': 'text/html; charset=utf-8',
      'X-Frame-Options': 'DENY',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data: https:; connect-src 'none'; script-src 'none';"
    });

    res.send(html);

  } catch (error) {
    logger.error('Safe preview error', {
      requestId: req.id,
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    });
    
    next(error);
  }
}