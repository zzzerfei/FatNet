type LogLevel = 'error' | 'warn' | 'info' | 'debug';

export class LoggerService {
  private readonly context: string;

  constructor(context?: string) {
    this.context = context || 'Application';
  }

  private log(level: LogLevel, message: string, meta?: Record<string, unknown>) {
    const timestamp = new Date().toISOString();
    const metaStr = meta ? ` ${JSON.stringify(meta)}` : '';
    const output = `[${timestamp}] [${level.toUpperCase()}] [${this.context}] ${message}${metaStr}`;

    switch (level) {
      case 'error':
        console.error(output);
        break;
      case 'warn':
        console.warn(output);
        break;
      case 'info':
        console.log(output);
        break;
      case 'debug':
        console.debug(output);
        break;
    }
  }

  error(message: string, meta?: Record<string, unknown>) {
    this.log('error', message, meta);
  }

  warn(message: string, meta?: Record<string, unknown>) {
    this.log('warn', message, meta);
  }

  info(message: string, meta?: Record<string, unknown>) {
    this.log('info', message, meta);
  }

  debug(message: string, meta?: Record<string, unknown>) {
    this.log('debug', message, meta);
  }
}