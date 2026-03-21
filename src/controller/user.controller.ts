import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  ParseIntPipe,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Request,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { ProfileService, CompatibilityService } from '../service';
import { CreateProfileRequest } from '../model';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { JwtPayload } from '../auth/jwt.strategy';

@Controller('api/profiles')
export class ProfileController {
  constructor(
    private readonly profileService: ProfileService,
    private readonly compatibilityService: CompatibilityService,
  ) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  async create(
    @Body() body: CreateProfileRequest,
    @Request() req: { user: JwtPayload },
  ) {
    return this.profileService.create(body, req.user.userId);
  }

  @Get()
  async findAll() {
    return this.profileService.findAll();
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    const profile = await this.profileService.findOne(id);
    if (!profile) throw new NotFoundException('프로필을 찾을 수 없습니다.');
    return profile;
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: CreateProfileRequest,
    @Request() req: { user: JwtPayload },
  ) {
    const profile = await this.profileService.findOne(id);
    if (!profile) throw new NotFoundException('프로필을 찾을 수 없습니다.');
    if (profile.userId !== req.user.userId) {
      throw new ForbiddenException('본인의 프로필만 수정할 수 있습니다.');
    }
    const updated = await this.profileService.update(
      id,
      body,
      req.user.userId,
    );
    if (!updated) throw new NotFoundException('프로필을 찾을 수 없습니다.');
    return updated;
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  async delete(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: { user: JwtPayload },
  ) {
    const profile = await this.profileService.findOne(id);
    if (!profile) throw new NotFoundException('프로필을 찾을 수 없습니다.');
    if (profile.userId !== req.user.userId) {
      throw new ForbiddenException('본인의 프로필만 삭제할 수 있습니다.');
    }
    return {
      success: await this.profileService.delete(id, req.user.userId),
    };
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/image')
  @UseInterceptors(
    FileInterceptor('image', {
      storage: diskStorage({
        destination: './uploads/profiles',
        filename: (req, file, cb) => {
          const uniqueSuffix =
            Date.now() + '-' + Math.round(Math.random() * 1e9);
          const ext = extname(file.originalname);
          cb(null, `profile-${uniqueSuffix}${ext}`);
        },
      }),
      fileFilter: (req, file, cb) => {
        if (!file.mimetype.match(/\/(jpg|jpeg|png|gif|webp)$/)) {
          cb(
            new BadRequestException('이미지 파일만 업로드 가능합니다.'),
            false,
          );
        } else {
          cb(null, true);
        }
      },
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    }),
  )
  async uploadImage(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File,
    @Request() req: { user: JwtPayload },
  ) {
    const profile = await this.profileService.findOne(id);
    if (!profile) throw new NotFoundException('프로필을 찾을 수 없습니다.');
    if (profile.userId !== req.user.userId) {
      throw new ForbiddenException('본인의 프로필만 수정할 수 있습니다.');
    }
    return this.profileService.updateProfileImage(
      id,
      `/uploads/profiles/${file.filename}`,
    );
  }

  @Get(':id/matches')
  async getMatches(@Param('id', ParseIntPipe) id: number) {
    const profile = await this.profileService.findOne(id);
    if (!profile) throw new NotFoundException('프로필을 찾을 수 없습니다.');
    const allProfiles = await this.profileService.findAll();
    return this.compatibilityService.getMatches(profile, allProfiles);
  }
}
