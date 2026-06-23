import { Injectable, Inject } from '@nestjs/common';
import { PrismaService } from '@fatnet-service/prisma';
import { config } from '@fatnet/config';
import * as jwt from 'jsonwebtoken';

import type { StringValue } from 'ms';

interface GitHubUser {
  id: number;
  login: string;
  email: string;
  avatar_url: string;
}

interface JwtPayload {
  sub: string;
}

@Injectable()
export class AuthService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  private get expiresIn(): StringValue {
    return config.JWT_EXPIRES_IN as StringValue;
  }

  getGitHubAuthUrl(): string {
    const params = new URLSearchParams({
      client_id: config.GITHUB_CLIENT_ID,
      redirect_uri: config.GITHUB_CALLBACK_URL,
      scope: 'user:email',
    });
    return `https://github.com/login/oauth/authorize?${params.toString()}`;
  }

  async getAccessToken(code: string): Promise<string> {
    // eslint-disable-next-line no-restricted-globals -- GitHub OAuth 外部 API，ServiceClient 不适用
    const res = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        client_id: config.GITHUB_CLIENT_ID,
        client_secret: config.GITHUB_CLIENT_SECRET,
        code,
      }),
    });

    const data = (await res.json()) as { access_token?: string; error?: string };
    if (data.error) {
      throw new Error(`GitHub OAuth error: ${data.error}`);
    }

    return data.access_token!;
  }

  async getGitHubUser(accessToken: string): Promise<GitHubUser> {
    // eslint-disable-next-line no-restricted-globals -- GitHub API 外部调用，ServiceClient 不适用
    const res = await fetch('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      throw new Error(`GitHub API error: ${res.status}`);
    }

    return res.json() as Promise<GitHubUser>;
  }

  async upsertUser(
    githubUser: GitHubUser,
  ): Promise<{ id: string; email: string; name: string; avatarUrl: string; role: string }> {
    const email = githubUser.email || `${githubUser.login}@github.com`;
    const user = await this.prisma.user.upsert({
      where: {
        provider_providerId: {
          provider: 'github',
          providerId: String(githubUser.id),
        },
      },
      update: {
        email,
        name: githubUser.login,
        avatarUrl: githubUser.avatar_url,
      },
      create: {
        provider: 'github',
        providerId: String(githubUser.id),
        email,
        name: githubUser.login,
        avatarUrl: githubUser.avatar_url,
      },
    });

    let { role } = user;

    const adminEmails = config.AUTO_ADMIN_EMAILS.split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);

    if (adminEmails.length > 0 && role === 'user') {
      const normalizedEmail = email.toLowerCase();
      if (adminEmails.includes(normalizedEmail)) {
        const updated = await this.prisma.user.update({
          where: { id: user.id },
          data: { role: 'admin' },
        });
        role = updated.role;
      }
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      role,
    };
  }

  signJwt(userId: string): string {
    return jwt.sign({ sub: userId } satisfies JwtPayload, config.JWT_SECRET, {
      expiresIn: this.expiresIn,
    });
  }

  verifyJwt(token: string): JwtPayload {
    return jwt.verify(token, config.JWT_SECRET) as JwtPayload;
  }

  async findUserById(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, avatarUrl: true, role: true, status: true },
    });
  }
}
