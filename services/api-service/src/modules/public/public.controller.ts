import { Controller, Get, Inject } from '@nestjs/common';
import { HomepageService } from './homepage.service';

@Controller()
export class PublicController {
  constructor(@Inject(HomepageService) private readonly homepageService: HomepageService) {}

  @Get('homepage')
  async getHomepage() {
    const data = await this.homepageService.getHomepageData();
    return { success: true, data };
  }
}
