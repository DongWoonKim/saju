import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { UserEntity } from './user.entity';
import { DateRequestEntity } from './date-request.entity';

@Entity('notification')
export class NotificationEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int' })
  userId: number;

  @Column({
    type: 'enum',
    enum: [
      'date_request_received',
      'date_request_accepted',
      'date_request_rejected',
    ],
  })
  type:
    | 'date_request_received'
    | 'date_request_accepted'
    | 'date_request_rejected';

  @Column({ type: 'int' })
  dateRequestId: number;

  @Column({ type: 'varchar', length: 500 })
  message: string;

  @Column({ type: 'boolean', default: false })
  isRead: boolean;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: UserEntity;

  @ManyToOne(() => DateRequestEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'dateRequestId' })
  dateRequest: DateRequestEntity;

  @CreateDateColumn()
  createdAt: Date;
}
