import { Controller, Get, Optional } from "@nestjs/common";
import { ServiceClient } from "@fatnet-service/http-client";
import { config } from "@fatnet/config";
import { Public } from "./modules/auth/public.decorator";
import { VoiceService } from "./modules/voice/voice.service";

const aiClient = new ServiceClient({
  baseURL: config.AI_SERVICE_URL,
  token: config.SERVICE_TOKEN,
  timeout: 5000,
});

@Controller("health")
export class HealthController {
  constructor(
    @Optional() private readonly voiceService?: VoiceService,
  ) {}

  @Public()
  @Get()
  async check() {
    let aiService: { status: string; error?: string };

    try {
      await aiClient.get<{ status: string }>("/health");
      aiService = { status: "ok" };
    } catch (err) {
      aiService = {
        status: "unavailable",
        error: err instanceof Error ? err.message : "unknown error",
      };
    }

    let ttsAvailable = false;
    if (this.voiceService) {
      try {
        ttsAvailable = await this.voiceService.ttsHealthCheck();
      } catch {
        ttsAvailable = false;
      }
    }

    return {
      status: "ok",
      timestamp: new Date().toISOString(),
      aiService,
      features: {
        tts: ttsAvailable,
      },
    };
  }
}