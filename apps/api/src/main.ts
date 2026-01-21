// Must be first import - sets up path resolution for @repo/shared
import './register-paths';

import { NestFactory } from '@nestjs/core';
import { Logger, VersioningType } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import { API_VERSION } from '@repo/shared';


async function bootstrap() {
  const logger = new Logger('Bootstrap');

  try {
    const app = await NestFactory.create(AppModule, {
      cors: false, // Disable default CORS to set up custom configuration below
    });

    const configService = app.get(ConfigService);
    const port = configService.get<number>('app.port', 3001);
    const nodeEnv = configService.get<string>('app.env', 'development');
    const apiPrefix = configService.get<string>('app.apiPrefix', 'api');
    const appName = configService.get<string>('app.name', 'TaskAPI');

    // Cookie parser with secret for signed cookies
    const cookieSecret = configService.get<string>(
      'app.cookieSecret',
      'your-super-secret-cookie-key-change-in-production',
    );

    // Enable cookie parsing for JWT in cookies
    app.use(cookieParser(cookieSecret));

    // Enable CORS for frontend communication
    app.enableCors({
      origin: ['http://localhost:4200', 'http://localhost:3000'],
      credentials: true,
    });

    // Global API prefix
    app.setGlobalPrefix(apiPrefix, {
      exclude: [
        '/', // Health check endpoint
        '/health',
      ],
    });

    // API Versioning
    app.enableVersioning({
      type: VersioningType.URI,
      defaultVersion: '1',
      prefix: 'v',
    });

    // Simple health check
    app.getHttpAdapter().get('/', (_req: any, res: any) => {
      res.json({
        service: appName,
        status: 'healthy',
        timestamp: new Date().toISOString(),
        version: API_VERSION,
        environment: nodeEnv,
        uptime: process.uptime(),
      });
    });

    await app.listen(port);

    logger.log(`API running on http://localhost:${port}`);
  } catch (error: any) {
    logger.error(
      '=== Failed to start application:',
      error.stack || error.message || error,
    );
    process.exit(1);
  }
}

bootstrap();
