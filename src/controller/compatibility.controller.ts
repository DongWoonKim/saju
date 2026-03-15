import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  NotFoundException,
} from '@nestjs/common';
import { ProfileService, CompatibilityService } from '../service';

@Controller('api/compatibility')
export class CompatibilityController {
  constructor(
    private readonly profileService: ProfileService,
    private readonly compatibilityService: CompatibilityService,
  ) {}

  @Get(':id1/:id2')
  async getCompatibility(
    @Param('id1', ParseIntPipe) id1: number,
    @Param('id2', ParseIntPipe) id2: number,
  ) {
    const profile1 = await this.profileService.findOne(id1);
    const profile2 = await this.profileService.findOne(id2);
    if (!profile1 || !profile2) {
      throw new NotFoundException('프로필을 찾을 수 없습니다.');
    }
    return this.compatibilityService.calculateCompatibility(profile1, profile2);
  }
}
