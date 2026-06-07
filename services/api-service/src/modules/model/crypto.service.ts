import { Injectable } from '@nestjs/common';
import crypto from 'crypto';
import { config } from '@fatnet/config';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;
const TAG_LENGTH = 16;

@Injectable()
export class CryptoService {
  private readonly key: Buffer;

  constructor() {
    if (!config.MODEL_ENCRYPTION_KEY) {
      throw new Error('MODEL_ENCRYPTION_KEY is not set in environment');
    }
    this.key = Buffer.from(config.MODEL_ENCRYPTION_KEY, 'hex');
  }

  encrypt(plaintext: string): string {
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, this.key, iv);
    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return Buffer.concat([iv, encrypted, tag]).toString('hex');
  }

  decrypt(encryptedHex: string): string {
    const data = Buffer.from(encryptedHex, 'hex');
    const iv = data.subarray(0, IV_LENGTH);
    const tag = data.subarray(data.length - TAG_LENGTH);
    const encrypted = data.subarray(IV_LENGTH, data.length - TAG_LENGTH);
    const decipher = crypto.createDecipheriv(ALGORITHM, this.key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
  }

  decryptSafe(encryptedHex: string): string | null {
    try {
      return this.decrypt(encryptedHex);
    } catch {
      return null;
    }
  }

  mask(encryptedHex: string): string {
    const plaintext = this.decryptSafe(encryptedHex);
    if (!plaintext) {
      return '***';
    }
    if (plaintext.length <= 7) {
      return '***';
    }
    return `${plaintext.slice(0, 3)}***${plaintext.slice(-4)}`;
  }
}
