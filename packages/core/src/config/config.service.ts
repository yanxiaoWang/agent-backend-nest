import { Injectable } from '@nestjs/common';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

@Injectable()
export class ConfigService {
  private readonly envConfig: Record<string, string>;

  constructor() {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const projectRoot = path.resolve(__dirname, '../../../../');
    const envFile = `.env.${process.env.NODE_ENV || 'development'}`;
    const envPath = fs.existsSync(path.join(projectRoot, envFile)) 
      ? path.join(projectRoot, envFile) 
      : path.join(projectRoot, '.env');
    this.envConfig = dotenv.parse(fs.readFileSync(envPath));
    Object.entries(this.envConfig).forEach(([key, value]) => {
      if (!process.env[key]) {
        process.env[key] = value;
      }
    });
  }

  get(key: string, defaultValue?: string): string {
    return this.envConfig[key] || process.env[key] || defaultValue || '';
  }

  getNumber(key: string, defaultValue?: number): number {
    const value = this.get(key);
    return value ? parseInt(value, 10) : (defaultValue || 0);
  }

  getBoolean(key: string, defaultValue?: boolean): boolean {
    const value = this.get(key);
    return value ? value.toLowerCase() === 'true' : (defaultValue || false);
  }

  getJSON<T = any>(key: string, defaultValue?: T): T {
    const value = this.get(key);
    return value ? JSON.parse(value) : (defaultValue as T);
  }
}
