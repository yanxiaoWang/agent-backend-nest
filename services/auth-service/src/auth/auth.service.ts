import { Injectable } from '@nestjs/common';
import { PrismaService, RedisService, ConfigService } from '@agent/core';
import { hashPassword, comparePassword, generateToken, generateRefreshToken } from '@agent/core';
import { TokenResponse } from '@agent/core';
import { LoginDto, RegisterDto } from './dto/index.js';
import { UnauthorizedException, BusinessException } from '@agent/core';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
    private config: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<any> {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new BusinessException('Email already exists');
    }

    const hashedPassword = await hashPassword(dto.password);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        password: hashedPassword,
        name: dto.name,
        phone: dto.phone,
        role: dto.role || 'USER',
      },
    });

    const { password, ...result } = user;
    return result;
  }

  async login(dto: LoginDto): Promise<any> {
    let user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user && dto.parentId) {
      user = await this.prisma.user.findFirst({
        where: { parentId: dto.parentId },
      });
    }

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await comparePassword(dto.password, user.password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.status !== 'ACTIVE') {
      throw new BusinessException('Account is not active');
    }

    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      storeId: user.storeId || undefined,
      parentId: user.parentId || undefined,
    };

    const accessToken = generateToken(
      payload,
      this.config.get('JWT_SECRET'),
      '1h',
    );

    const refreshToken = generateRefreshToken(user.id);

    await this.redis.set(`refresh_token:${user.id}`, refreshToken, 7 * 24 * 60 * 60);

    await this.prisma.session.create({
      data: {
        userId: user.id,
        token: refreshToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        device: dto.device,
        ipAddress: dto.ipAddress,
      },
    });

    const stores = await this.prisma.store.findMany({
      where: {
        OR: [
          { ownerId: user.id },
          { parentId: user.parentId || user.id },
        ],
        status: 'ACTIVE',
      },
      orderBy: { createdAt: 'asc' },
    });

    const { password, ...userInfo } = user;

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      user: userInfo,
      stores,
    };
  }

  async refreshToken(userId: string, refreshToken: string): Promise<TokenResponse> {
    const storedToken = await this.redis.get(`refresh_token:${userId}`);

    if (storedToken !== refreshToken) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      storeId: user.storeId || undefined,
    };

    const accessToken = generateToken(
      payload,
      this.config.get('JWT_SECRET'),
      '1h',
    );

    const newRefreshToken = generateRefreshToken(user.id);

    await this.redis.set(`refresh_token:${user.id}`, newRefreshToken, 7 * 24 * 60 * 60);

    return {
      access_token: accessToken,
      refresh_token: newRefreshToken,
      user: null,
    };
  }

  async logout(userId: string): Promise<void> {
    await this.redis.del(`refresh_token:${userId}`);
    await this.prisma.session.deleteMany({
      where: { userId },
    });
  }

  async getStores(userId: string, parentId?: string): Promise<any> {
    const stores = await this.prisma.store.findMany({
      where: {
        OR: [
          { ownerId: userId },
          { parentId: parentId || userId },
        ],
        status: 'ACTIVE',
      },
      orderBy: { createdAt: 'asc' },
    });
    return { stores };
  }

  async switchStore(userId: string, storeId: string): Promise<any> {
    const store = await this.prisma.store.findFirst({
      where: {
        id: storeId,
        status: 'ACTIVE',
        OR: [
          { ownerId: userId },
          { users: { some: { id: userId } } },
        ],
      },
    });

    if (!store) {
      throw new BusinessException('Store not found or not accessible');
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { storeId },
    });

    return { message: 'Store switched successfully', store };
  }
}
