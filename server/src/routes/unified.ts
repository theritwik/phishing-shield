import { Request, Response, NextFunction } from 'express';
import { UnifiedPhishingAnalyzer } from '@/modules/phishing-scorer/unified-analyzer.js';
import { logger } from '@/utils/logger.js';

const analyzer = new UnifiedPhishingAnalyzer();

// Extend Request to include optional id property
interface RequestWithId extends Request {
  id?: string;
}

/**
 * @swagger
 * /analyze:
 *   post:
 *     summary: Analyze a URL for phishing threats using unified analyzer
 *     tags: [Analysis]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [url]
 *             properties:
 *               url:
 *                 type: string
 *                 format: uri
 *                 description: URL to analyze for phishing threats
 *                 example: "https://suspicious-site.com/login"
 *     responses:
 *       200:
 *         description: Analysis completed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                   description: Unique scan identifier
 *                 url:
 *                   type: string
 *                   description: Original URL analyzed
 *                 subject:
 *                   type: string
 *                   description: Page title or subject
 *                 riskLevel:
 *                   type: string
 *                   enum: [green, yellow, red]
 *                   description: Risk level assessment
 *                 totalScore:
 *                   type: number
 *                   description: Total risk score (0-100)
 *                 confidence:
 *                   type: number
 *                   description: Analysis confidence (0-1)
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                   description: Analysis timestamp
 *                 humanReadableReasons:
 *                   type: array
 *                   items:
 *                     type: string
 *                   description: Human-readable analysis reasons
 *                 evidenceBundle:
 *                   type: object
 *                   description: Detailed evidence and technical analysis
 *                 performanceMetrics:
 *                   type: object
 *                   description: Performance timing metrics
 *       400:
 *         description: Invalid request data
 *       429:
 *         description: Rate limit exceeded
 *       500:
 *         description: Internal server error
 */
export async function analyzeHandler(req: RequestWithId, res: Response, next: NextFunction): Promise<void> {
  try {
    const { url } = req.body;
    
    if (!url || typeof url !== 'string') {
      res.status(400).json({
        error: 'Validation Error',
        message: 'URL is required and must be a string',
        timestamp: new Date().toISOString(),
        path: req.path
      });
      return;
    }

    logger.info('Starting unified analysis', {
      requestId: req.id || 'unknown',
      url
    });

    // Perform unified analysis
    const result = await analyzer.analyzeUrl(url);

    logger.info('Unified analysis completed', {
      requestId: req.id || 'unknown',
      url,
      riskLevel: result.riskLevel,
      totalScore: result.totalScore,
      analysisTime: result.performanceMetrics.totalTime
    });

    res.json(result);

  } catch (error) {
    logger.error('Unified analysis error', {
      requestId: req.id || 'unknown',
      url: req.body?.url,
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    });
    
    next(error);
  }
}

/**
 * @swagger
 * /api/scans:
 *   get:
 *     summary: Get recent scan results
 *     tags: [Scans]
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 50
 *         description: Number of recent scans to return
 *     responses:
 *       200:
 *         description: Recent scans retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/ScanResult'
 *                 total:
 *                   type: integer
 *                   description: Total number of scans available
 *                 limit:
 *                   type: integer
 *                   description: Requested limit
 */
export async function getRecentScansHandler(req: RequestWithId, res: Response, next: NextFunction): Promise<void> {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit as string) || 50, 1), 100);
    
    // For now, return empty array as we don't have persistent storage
    // In a real application, this would fetch from a database
    const mockScans: any[] = [];
    
    logger.info('Retrieved recent scans', {
      requestId: req.id || 'unknown',
      limit,
      count: mockScans.length
    });

    res.json({
      data: mockScans,
      total: mockScans.length,
      limit
    });

  } catch (error) {
    logger.error('Get recent scans error', {
      requestId: req.id || 'unknown',
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    });
    
    next(error);
  }
}

/**
 * @swagger
 * /api/dashboard/kpis:
 *   get:
 *     summary: Get dashboard KPIs (Key Performance Indicators)
 *     tags: [Dashboard]
 *     responses:
 *       200:
 *         description: Dashboard KPIs retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: object
 *                   properties:
 *                     scansToday:
 *                       type: integer
 *                       description: Number of scans performed today
 *                     redFlags:
 *                       type: integer
 *                       description: Number of high-risk detections
 *                     avgScore:
 *                       type: number
 *                       description: Average risk score
 *                     totalScans:
 *                       type: integer
 *                       description: Total number of scans performed
 *                     trendsUp:
 *                       type: boolean
 *                       description: Whether risk trends are increasing
 */
export async function getDashboardKPIsHandler(req: RequestWithId, res: Response, next: NextFunction): Promise<void> {
  try {
    // For now, return mock data as we don't have persistent storage
    // In a real application, this would calculate from database records
    const mockKPIs = {
      scansToday: 0,
      redFlags: 0,
      avgScore: 0,
      totalScans: 0,
      trendsUp: false
    };
    
    logger.info('Retrieved dashboard KPIs', {
      requestId: req.id || 'unknown',
      kpis: mockKPIs
    });

    res.json({
      data: mockKPIs
    });

  } catch (error) {
    logger.error('Get dashboard KPIs error', {
      requestId: req.id || 'unknown',
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    });
    
    next(error);
  }
}