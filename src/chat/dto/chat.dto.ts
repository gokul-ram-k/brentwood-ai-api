import { IsString } from 'class-validator';

export class ChatRequestDto {
  @IsString()
  query: string;
}

export class ChatResponseDto {
  answer: string;
}