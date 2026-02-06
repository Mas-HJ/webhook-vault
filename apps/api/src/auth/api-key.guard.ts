import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from './auth.service';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    // Check for API key in Authorization header
    // Format: Bearer wv_live_xxxxx
    const authHeader = request.headers.authorization;
    if (!authHeader) {
      throw new UnauthorizedException('Missing Authorization header');
    }

    const [type, key] = authHeader.split(' ');
    if (type !== 'Bearer' || !key) {
      throw new UnauthorizedException('Invalid Authorization header format');
    }

    const isValid = await this.authService.validateApiKey(key);
    if (!isValid) {
      throw new UnauthorizedException('Invalid or revoked API key');
    }

    return true;
  }
}
