import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DateRequestEntity } from '../entity/date-request.entity';
import { NotificationEntity } from '../entity/notification.entity';
import { ProfileEntity } from '../entity/profile.entity';
import { NotificationGateway } from '../gateway/notification.gateway';

@Injectable()
export class DateRequestService {
  constructor(
    @InjectRepository(DateRequestEntity)
    private readonly dateRequestRepo: Repository<DateRequestEntity>,
    @InjectRepository(NotificationEntity)
    private readonly notificationRepo: Repository<NotificationEntity>,
    @InjectRepository(ProfileEntity)
    private readonly profileRepo: Repository<ProfileEntity>,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  async create(senderId: number, receiverId: number, message?: string) {
    if (senderId === receiverId) {
      throw new BadRequestException('자기 자신에게는 데이트 신청을 할 수 없습니다.');
    }

    // 이미 pending 상태의 신청이 있는지 확인
    const existing = await this.dateRequestRepo.findOne({
      where: { senderId, receiverId, status: 'pending' },
    });
    if (existing) {
      throw new BadRequestException('이미 대기 중인 데이트 신청이 있습니다.');
    }

    const dateRequest = this.dateRequestRepo.create({
      senderId,
      receiverId,
      message: message || null,
      status: 'pending',
    });
    const saved = await this.dateRequestRepo.save(dateRequest);

    // 발신자 프로필 이름 조회
    const senderProfile = await this.profileRepo.findOne({
      where: { userId: senderId },
    });
    const senderName = senderProfile?.name || '알 수 없는 사용자';

    // 알림 생성
    const notification = this.notificationRepo.create({
      userId: receiverId,
      type: 'date_request_received',
      dateRequestId: saved.id,
      message: `${senderName}님이 데이트 신청을 보냈습니다.`,
    });
    const savedNotif = await this.notificationRepo.save(notification);

    // WebSocket 실시간 알림
    this.notificationGateway.sendToUser(receiverId, {
      id: savedNotif.id,
      type: 'date_request_received',
      dateRequestId: saved.id,
      message: savedNotif.message,
      senderName,
      createdAt: savedNotif.createdAt,
    });

    return saved;
  }

  async respond(
    dateRequestId: number,
    userId: number,
    status: 'accepted' | 'rejected',
  ) {
    const dateRequest = await this.dateRequestRepo.findOne({
      where: { id: dateRequestId },
    });

    if (!dateRequest) {
      throw new NotFoundException('데이트 신청을 찾을 수 없습니다.');
    }

    if (dateRequest.receiverId !== userId) {
      throw new ForbiddenException('본인에게 온 신청만 응답할 수 있습니다.');
    }

    if (dateRequest.status !== 'pending') {
      throw new BadRequestException('이미 처리된 신청입니다.');
    }

    dateRequest.status = status;
    const saved = await this.dateRequestRepo.save(dateRequest);

    // 응답자 프로필 이름 조회
    const responderProfile = await this.profileRepo.findOne({
      where: { userId },
    });
    const responderName = responderProfile?.name || '알 수 없는 사용자';

    const notifType =
      status === 'accepted'
        ? ('date_request_accepted' as const)
        : ('date_request_rejected' as const);
    const notifMessage =
      status === 'accepted'
        ? `${responderName}님이 데이트 신청을 수락했습니다!`
        : `${responderName}님이 데이트 신청을 거절했습니다.`;

    // 결과 알림 생성
    const notification = this.notificationRepo.create({
      userId: dateRequest.senderId,
      type: notifType,
      dateRequestId: saved.id,
      message: notifMessage,
    });
    const savedNotif = await this.notificationRepo.save(notification);

    // WebSocket 실시간 알림
    this.notificationGateway.sendToUser(dateRequest.senderId, {
      id: savedNotif.id,
      type: notifType,
      dateRequestId: saved.id,
      message: notifMessage,
      senderName: responderName,
      createdAt: savedNotif.createdAt,
    });

    return saved;
  }

  async getSent(userId: number) {
    return this.dateRequestRepo.find({
      where: { senderId: userId },
      relations: ['receiver'],
      order: { createdAt: 'DESC' },
    });
  }

  async getReceived(userId: number) {
    return this.dateRequestRepo.find({
      where: { receiverId: userId },
      relations: ['sender'],
      order: { createdAt: 'DESC' },
    });
  }
}
