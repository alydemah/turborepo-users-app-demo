import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';

import { API_VERSION } from '@repo/shared';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {


    return this.appService.getHello();
  }
}
