import { Controller, Post, Body } from '@nestjs/common';
import { SajuService } from '../service/saju.service';
import { Saju, SajuRequest, YearlyFortune } from '../model/saju.model';

@Controller('api/saju')
export class SajuController {
  constructor(private readonly sajuService: SajuService) {}

  @Post()
  calculate(@Body() request: SajuRequest): Saju {
    return this.sajuService.calculate(request);
  }

  @Post('yearly')
  yearlyFortune(@Body() body: { saju: Saju; year: number }): YearlyFortune {
    return this.sajuService.calculateYearlyFortune(body.saju, body.year || new Date().getFullYear());
  }
}
