export interface ITtsAdapter {
  synthesize(text: string, voiceType?: number, speed?: number): Promise<Buffer>;
  healthCheck(): Promise<boolean>;
}
