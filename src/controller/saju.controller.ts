import { Controller, Post, Body } from '@nestjs/common';
import { SajuService } from '../service/saju.service';
import { Saju, SajuRequest } from '../model/saju.model';

@Controller('api/saju')
export class SajuController {
  constructor(private readonly sajuService: SajuService) {}

  @Post()
  calculate(@Body() request: SajuRequest): Saju {
    return this.sajuService.calculate(request);
  }
}
