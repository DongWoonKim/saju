import {
  Controller,
  Post,
  Patch,
  Get,
  Body,
  Param,
  UseGuards,
  Req,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { DateRequestService } from '../service/date-request.service';
import { CreateDateRequestDto, RespondDateRequestDto } from '../model/date-request.model';

@Controller('api/date-requests')
@UseGuards(JwtAuthGuard)
export class DateRequestController {
  constructor(private readonly dateRequestService: DateRequestService) {}

  @Post()
  create(@Req() req: any, @Body() dto: CreateDateRequestDto) {
    return this.dateRequestService.create(
      req.user.userId,
      dto.receiverId,
      dto.message,
    );
  }

  @Patch(':id/respond')
  respond(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: RespondDateRequestDto,
  ) {
    return this.dateRequestService.respond(
      parseInt(id, 10),
      req.user.userId,
      dto.status,
    );
  }

  @Get('sent')
  getSent(@Req() req: any) {
    return this.dateRequestService.getSent(req.user.userId);
  }

  @Get('received')
  getReceived(@Req() req: any) {
    return this.dateRequestService.getReceived(req.user.userId);
  }
}
