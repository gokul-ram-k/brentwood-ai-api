import { Module } from '@nestjs/common';
import { ChatModule } from './chat/chat.module';
import * as dotenv from 'dotenv';

dotenv.config();

@Module({
  imports: [ChatModule],
})
export class AppModule {}