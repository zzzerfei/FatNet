import { Controller, Get, Inject, Req, Res, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';
import { config } from '@fatnet/config';
import { AuthService } from './auth.service';
import { AuthGuard } from './auth.guard';
import { Public } from './public.decorator';

@Controller('auth')
export class AuthController {
  constructor(@Inject(AuthService) private readonly authService: AuthService) {}

  @Public()
  @Get('github')
  githubLogin(@Res() res: Response) {
    const url = this.authService.getGitHubAuthUrl();
    res.redirect(url);
  }

  @Public()
  @Get('github/callback')
  async githubCallback(@Req() req: Request, @Res() res: Response) {
    try {
      const code = req.query.code as string;
      if (!code) {
        res.redirect(`${config.FRONTEND_URL}/login?error=授权已取消`);
        return;
      }

      const accessToken = await this.authService.getAccessToken(code);
      const githubUser = await this.authService.getGitHubUser(accessToken);
      const user = await this.authService.upsertUser(githubUser);
      const jwt = this.authService.signJwt(user.id);

      res.cookie('access_token', jwt, {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        path: '/',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      res.redirect(config.FRONTEND_URL);
    } catch (err) {
      const message = err instanceof Error ? err.message : '授权失败';
      res.redirect(`${config.FRONTEND_URL}/login?error=${encodeURIComponent(message)}`);
    }
  }

  @Get('me')
  async me(@Req() req: Request) {
    const user = (
      req as unknown as {
        user?: {
          id: string;
          email: string;
          name: string;
          avatarUrl: string;
          role: string;
          status: string;
        };
      }
    ).user;
    if (!user) {
      return { user: null };
    }
    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatarUrl,
        role: user.role,
      },
    };
  }

  @UseGuards(AuthGuard)
  @Get('logout')
  logout(@Res() res: Response) {
    res.clearCookie('access_token', { path: '/' });
    res.json({ ok: true });
  }
}
