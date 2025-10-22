import { NextRequest, NextResponse } from 'next/server';

// Health check endpoint for server monitoring
export async function GET(request: NextRequest) {
  try {
    const healthStatus = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      version: '103',
      environment: process.env.NODE_ENV || 'development',
      domain: process.env.NEXT_PUBLIC_SITE_URL || 'localhost',
      port: process.env.PORT || '10000',
      uptime: process.uptime(),
      memory: {
        used: Math.round((process.memoryUsage().heapUsed / 1024 / 1024) * 100) / 100,
        total: Math.round((process.memoryUsage().heapTotal / 1024 / 1024) * 100) / 100,
        external: Math.round((process.memoryUsage().external / 1024 / 1024) * 100) / 100
      },
      services: {
        database: 'not_implemented', // Will be added when database is implemented
        telegram_bot: process.env.TELEGRAM_BOT_TOKEN ? 'configured' : 'not_configured',
        api_sources: 'active'
      }
    };

    // Basic system checks
    const checks = {
      memory_ok: process.memoryUsage().heapUsed < 1024 * 1024 * 1024, // Less than 1GB
      uptime_ok: process.uptime() > 0,
      env_ok: !!process.env.NODE_ENV
    };

    const allChecksPass = Object.values(checks).every(check => check);

    return NextResponse.json({
      ...healthStatus,
      checks,
      overall_status: allChecksPass ? 'healthy' : 'warning'
    }, {
      status: allChecksPass ? 200 : 503,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    });

  } catch (error) {
    console.error('Health check error:', error);

    return NextResponse.json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Unknown error',
      version: '103'
    }, {
      status: 503,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate'
      }
    });
  }
}

// Support for HEAD requests (some monitoring tools use this)
export async function HEAD(request: NextRequest) {
  try {
    const checks = {
      memory_ok: process.memoryUsage().heapUsed < 1024 * 1024 * 1024,
      uptime_ok: process.uptime() > 0
    };

    const allChecksPass = Object.values(checks).every(check => check);

    return new NextResponse(null, {
      status: allChecksPass ? 200 : 503,
      headers: {
        'X-Health-Status': allChecksPass ? 'healthy' : 'warning',
        'X-App-Version': '103',
        'X-Uptime': process.uptime().toString(),
        'Cache-Control': 'no-cache'
      }
    });

  } catch (error) {
    return new NextResponse(null, {
      status: 503,
      headers: {
        'X-Health-Status': 'unhealthy',
        'X-App-Version': '103'
      }
    });
  }
}
