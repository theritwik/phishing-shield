import { Request, Response } from 'express';
import { logger } from '@/utils/logger.js';

const startTime = Date.now();

/**
 * @swagger
 * /healthz:
 *   get:
 *     summary: System health check endpoint
 *     description: |
 *       Provides comprehensive health status of the Phishing Shield API and all its components.
 *       Monitors service availability, resource usage, and system performance.
 *       
 *       **Health Statuses:**
 *       - ✅ **Healthy**: All services operational, normal resource usage
 *       - ⚠️ **Degraded**: Some services slow or resource constraints detected
 *       - ❌ **Unhealthy**: Critical services down, system not functional
 *       
 *       **Monitoring Components:**
 *       - Unified phishing analyzer engine
 *       - System resources (memory, uptime)
 *       - Service response times
 *     tags: [System]
 *     responses:
 *       200:
 *         description: Service is healthy or degraded but operational
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/HealthCheck'
 *             examples:
 *               healthy:
 *                 summary: 'All Systems Healthy'
 *                 description: 'All services are operational with good performance'
 *                 value:
 *                   status: 'healthy'
 *                   timestamp: '2024-03-20T10:30:00Z'
 *                   version: '1.0.0'
 *                   uptime: 3600
 *                   services:
 *                     analyzer: 'operational'
 *                     system: 'operational'
 *               degraded:
 *                 summary: 'System Degraded'
 *                 description: 'Services are running but performance may be impacted'
 *                 value:
 *                   status: 'degraded'
 *                   timestamp: '2024-03-20T10:35:00Z'
 *                   version: '1.0.0'
 *                   uptime: 1800
 *                   services:
 *                     analyzer: 'degraded'
 *                     system: 'operational'
 *       503:
 *         description: Service is unhealthy - critical components are down
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/HealthCheck'
 *             examples:
 *               unhealthy:
 *                 summary: 'System Unhealthy'
 *                 description: 'Critical services are down, API may not function properly'
 *                 value:
 *                   status: 'unhealthy'
 *                   timestamp: '2024-03-20T10:40:00Z'
 *                   version: '1.0.0'
 *                   uptime: 900
 *                   services:
 *                     analyzer: 'down'
 *                     system: 'down'
 *                   error: 'Critical services unavailable'
 * /health:
 *   get:
 *     summary: System health check endpoint (alias)
 *     description: Alias for /healthz endpoint providing the same health check functionality
 *     tags: [System]
 *     responses:
 *       200:
 *         $ref: '#/paths/~1healthz/get/responses/200'
 *       503:
 *         $ref: '#/paths/~1healthz/get/responses/503'
 */
export async function healthCheckHandler(req: Request, res: Response): Promise<void> {
  try {
    const uptime = Date.now() - startTime;
    const services = await checkServices();
    
    const overallStatus = determineOverallStatus(services);
    const statusCode = overallStatus === 'unhealthy' ? 503 : 200;

    const healthCheck = {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0',
      uptime: Math.floor(uptime / 1000), // uptime in seconds
      services
    };

    logger.info('Health check performed', {
      status: overallStatus,
      uptime: healthCheck.uptime,
      services
    });

    res.status(statusCode).json(healthCheck);

  } catch (error) {
    logger.error('Health check failed', {
      error: error instanceof Error ? error.message : 'Unknown error'
    });

    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0',
      error: 'Health check failed',
      services: {
        nlp: 'down',
        url: 'down',
        sandbox: 'down'
      }
    });
  }
}

async function checkServices(): Promise<{
  analyzer: 'operational' | 'degraded' | 'down';
  system: 'operational' | 'degraded' | 'down';
}> {
  const checks = await Promise.allSettled([
    checkAnalyzerService(),
    checkSystemHealth()
  ]);

  return {
    analyzer: checks[0].status === 'fulfilled' ? checks[0].value : 'down',
    system: checks[1].status === 'fulfilled' ? checks[1].value : 'down'
  };
}

async function checkAnalyzerService(): Promise<'operational' | 'degraded' | 'down'> {
  try {
    // Test the unified analyzer
    const startTime = Date.now();
    
    // Import dynamically to avoid circular dependencies
    const { PhishingAnalysis } = await import('../modules/phishing-scorer/unified-analyzer.js');
    const analyzer = PhishingAnalysis.createDefault();
    
    try {
      // Quick health check of the analyzer
      const health = await analyzer.healthCheck();
      const duration = Date.now() - startTime;
      
      await analyzer.cleanup();
      
      if (!health.overall) {
        return 'down';
      }
      
      // If health check takes too long, consider it degraded
      return duration > 5000 ? 'degraded' : 'operational';
      
    } catch (error) {
      await analyzer.cleanup();
      throw error;
    }
    
  } catch (error) {
    logger.error('Analyzer service check failed', { error });
    return 'down';
  }
}

async function checkSystemHealth(): Promise<'operational' | 'degraded' | 'down'> {
  try {
    // Check basic system resources
    const memoryUsage = process.memoryUsage();
    
    // Check if memory usage is too high (over 900MB)
    if (memoryUsage.heapUsed > 900 * 1024 * 1024) {
      return 'degraded';
    }
    
    // Check if uptime is reasonable
    const uptime = process.uptime();
    if (uptime < 10) { // Less than 10 seconds, might be starting up
      return 'degraded';
    }
    
    return 'operational';
    
  } catch (error) {
    logger.error('System health check failed', { error });
    return 'down';
  }
}

function determineOverallStatus(services: Record<string, string>): 'healthy' | 'degraded' | 'unhealthy' {
  const serviceStates = Object.values(services);
  
  if (serviceStates.every(state => state === 'operational')) {
    return 'healthy';
  }
  
  if (serviceStates.some(state => state === 'down')) {
    return 'unhealthy';
  }
  
  return 'degraded';
}