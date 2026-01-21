import { Module } from '@nestjs/common';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';

import { ConfigModule } from '@nestjs/config';
import appConfig from './config/app.config';

@Module({
  imports: [
    // =====================================================
    // INFRASTRUCTURE  (MUST BE FIRST)
    // =====================================================
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true, // Cache config values for performance
      expandVariables: true, // Support ${VAR} syntax in .env
      envFilePath: ['.env'],
      load: [appConfig],
    }),

    // =====================================================
    // FEATURE MODULES
    // =====================================================
    UsersModule,
  ],
  controllers: [AppController],
  providers: [AppService],
  exports: [],
})
export class AppModule {}
