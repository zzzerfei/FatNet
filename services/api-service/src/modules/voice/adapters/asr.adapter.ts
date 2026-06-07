export interface IAsrAdapter {
  recognize(audioBase64: string, format: string): Promise<{ text: string; duration: number }>;
  healthCheck(): Promise<boolean>;
}
