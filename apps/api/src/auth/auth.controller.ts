import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { ApiKeyGuard } from './api-key.guard';
import { IsString, MinLength } from 'class-validator';

class CreateApiKeyDto {
  @IsString()
  @MinLength(1)
  name: string;
}

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  /**
   * Create a new API key
   * Note: In production, this endpoint should be protected by admin auth
   */
  @Post('keys')
  async createKey(@Body() dto: CreateApiKeyDto) {
    return this.authService.createApiKey(dto.name);
  }

  /**
   * List all API keys
   */
  @Get('keys')
  @UseGuards(ApiKeyGuard)
  async listKeys() {
    return this.authService.listApiKeys();
  }

  /**
   * Revoke an API key
   */
  @Delete('keys/:id')
  @UseGuards(ApiKeyGuard)
  async revokeKey(@Param('id') id: string) {
    await this.authService.revokeApiKey(id);
    return { success: true };
  }
}
