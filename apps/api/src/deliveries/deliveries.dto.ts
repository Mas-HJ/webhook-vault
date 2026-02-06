import {
  IsString,
  IsObject,
  IsOptional,
  MinLength,
} from 'class-validator';

export class SendWebhookDto {
  @IsString()
  @MinLength(1)
  endpointId: string;

  @IsString()
  @MinLength(1)
  eventType: string;

  @IsObject()
  payload: Record<string, unknown>;

  @IsString()
  @IsOptional()
  idempotencyKey?: string;
}
