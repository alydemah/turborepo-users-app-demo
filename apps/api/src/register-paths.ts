/* eslint-disable @typescript-eslint/no-require-imports */
import path from 'path';
import Module from 'module';

// Register ts-node to handle .ts files from shared package
require('ts-node').register({
  transpileOnly: true,
  compilerOptions: {
    module: 'nodenext',
    moduleResolution: 'nodenext',
    esModuleInterop: true,
    resolvePackageJsonExports: true,
  },
});

// Intercept require to fix monorepo paths at runtime
// SWC/NestJS resolves @repo/shared to relative paths at compile time,
// but those paths are relative to source, not dist

const originalResolveFilename = (Module as any)._resolveFilename;
const sharedSrcPath = path.resolve(__dirname, '../../../packages/shared/src');

(Module as any)._resolveFilename = function (
  request: string,
  parent: any,
  isMain: boolean,
  options: any,
) {
  // Fix the relative path that SWC generates
  if (request.includes('packages/shared/src')) {
    const newRequest = request.replace(/.*packages\/shared\/src/, sharedSrcPath);
    return originalResolveFilename.call(this, newRequest, parent, isMain, options);
  }

  // Also handle @repo/shared if it somehow isn't resolved
  if (request === '@repo/shared' || request.startsWith('@repo/shared/')) {
    const subPath = request.replace('@repo/shared', '');
    const newRequest = path.join(sharedSrcPath, subPath || 'index.ts');
    return originalResolveFilename.call(this, newRequest, parent, isMain, options);
  }

  return originalResolveFilename.call(this, request, parent, isMain, options);
};

export {};
