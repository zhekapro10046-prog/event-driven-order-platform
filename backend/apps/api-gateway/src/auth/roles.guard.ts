import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}
  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.get<string[]>(
      'roles',
      context.getHandler(),
    );
    if (!requiredRoles) return true;
    const request = context
      .switchToHttp()
      .getRequest<{ user: { role: string } }>();
    const user = request.user;
    if (!user || !requiredRoles.includes(user.role))
      throw new ForbiddenException(`Нет прав доступа`);
    return true;
  }
}
