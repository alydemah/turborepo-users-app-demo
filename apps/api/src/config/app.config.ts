import { registerAs } from '@nestjs/config';
import { z } from 'zod';

/**
 * Zod schema for application configuration validation
 * Validates all env variables at startup - fail fast if invalid
 */
const appConfigSchema = z.object({
  // Core application settings
  name: z.string().min(1).default('Task API'),
  env: z.enum(['development', 'production', 'test']).default('development'),
  debug: z.boolean().default(false),
  url: z.string().url().default('http://localhost:3001'),
  port: z.number().int().min(1).max(65535).default(3001),

  // API configuration
  apiPrefix: z.string().default('rest'),
  apiVersion: z.string().default('v1'),

  // CORS settings
  cors: z.object({
    enabled: z.boolean().default(true),
    origin: z.array(z.string()).default(['*']),
    methods: z
      .array(z.string())
      .default(['GET', 'POST', 'PUT', 'DELETE', 'PATCH']),
    credentials: z.boolean().default(true),
  }),

  // Security settings
  cookieSecret: z
    .string()
    .min(32, 'Cookie secret must be at least 32 characters')
    .default('your-super-secret-cookie-key-change-in-production'),
});

// Export the inferred type
export type AppConfig = z.infer<typeof appConfigSchema>;

/**
 * Application configuration
 * General application settings and metadata
 */
export default registerAs('app', (): AppConfig => {
  // Parse raw env values
  const rawConfig = {
    name: process.env.APP_NAME,
    env: process.env.NODE_ENV,
    debug: process.env.APP_DEBUG === 'true',
    url: process.env.APP_URL,
    port: process.env.PORT ? parseInt(process.env.PORT, 10) : undefined,
    apiPrefix: process.env.API_PREFIX,
    apiVersion: process.env.API_VERSION,
    cors: {
      enabled: process.env.CORS_ENABLED !== 'false', // default true
      origin: process.env.CORS_ORIGINS
        ? process.env.CORS_ORIGINS.split(',').map((o) => o.trim())
        : undefined,
      methods: process.env.CORS_METHODS?.split(','),
      credentials: process.env.CORS_CREDENTIALS !== 'false', // default true
    },
    cookieSecret: process.env.COOKIE_SECRET,
  };

  // Validate with Zod - throws if invalid
  const result = appConfigSchema.safeParse(rawConfig);

  if (!result.success) {
    console.error('Invalid application configuration:');
    result.error.issues.forEach((issue) => {
      console.error(`#==> ${issue.path.join('.')}: ${issue.message}`);
    });
    throw new Error('Application configuration validation failed');
  } else {
    console.log('Application configuration validated successfully.');
  }

  return result.data;
});
