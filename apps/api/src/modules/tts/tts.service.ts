import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { HttpStatus, Inject, Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ERROR_CODES, type TtsQueryInput } from '@vocab/shared';
import { AppError } from '../../common/errors/app-error';
import type { Env } from '../../config/env';
import { TTS_SYNTHESIZER, type ITtsSynthesizer } from '../../infrastructure/tts/tts-synthesizer';

const MAX_MEMORY_CACHE_ENTRIES = 500;
const DISK_CACHE_DIR = join(tmpdir(), 'vocab-tts-cache');

function buildCacheKey({ text, lang, rate }: TtsQueryInput): string {
  return createHash('sha256')
    .update(`${lang.trim().toLowerCase()}|${rate}|${text.trim()}`)
    .digest('hex');
}

@Injectable()
export class TtsService {
  private readonly memoryCache = new Map<string, Buffer>();
  private readonly inFlight = new Map<string, Promise<Buffer>>();
  private readonly diskCacheEnabled: boolean;

  constructor(
    @Inject(TTS_SYNTHESIZER) private readonly synthesizer: ITtsSynthesizer,
    @Optional() config?: ConfigService<Env, true>,
  ) {
    this.diskCacheEnabled = config?.get('NODE_ENV', { infer: true }) !== 'test';
  }

  async synthesize(query: TtsQueryInput): Promise<Buffer> {
    const key = buildCacheKey(query);
    const cached = this.getFromMemory(key);
    if (cached) return cached;

    const pending = this.inFlight.get(key);
    if (pending) return pending;

    const job = this.loadOrCreate(key, query).finally(() => {
      this.inFlight.delete(key);
    });
    this.inFlight.set(key, job);
    return job;
  }

  private async loadOrCreate(key: string, query: TtsQueryInput): Promise<Buffer> {
    const fromDisk = await this.readFromDisk(key);
    if (fromDisk) {
      this.setInMemory(key, fromDisk);
      return fromDisk;
    }

    try {
      const audio = await this.synthesizer.synthesize(query);
      this.setInMemory(key, audio);
      await this.writeToDisk(key, audio);
      return audio;
    } catch {
      throw new AppError(
        ERROR_CODES.SERVICE_UNAVAILABLE,
        'Không thể tạo âm thanh lúc này.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }

  private getFromMemory(key: string): Buffer | undefined {
    const hit = this.memoryCache.get(key);
    if (!hit) return undefined;
    // Đưa lên cuối để giữ thứ tự LRU.
    this.memoryCache.delete(key);
    this.memoryCache.set(key, hit);
    return hit;
  }

  private setInMemory(key: string, buffer: Buffer): void {
    if (this.memoryCache.has(key)) {
      this.memoryCache.delete(key);
    } else if (this.memoryCache.size >= MAX_MEMORY_CACHE_ENTRIES) {
      const oldest = this.memoryCache.keys().next().value;
      if (oldest) this.memoryCache.delete(oldest);
    }
    this.memoryCache.set(key, buffer);
  }

  private async readFromDisk(key: string): Promise<Buffer | undefined> {
    if (!this.diskCacheEnabled) return undefined;
    try {
      const data = await readFile(join(DISK_CACHE_DIR, `${key}.mp3`));
      return data.length > 0 ? data : undefined;
    } catch {
      return undefined;
    }
  }

  private async writeToDisk(key: string, buffer: Buffer): Promise<void> {
    if (!this.diskCacheEnabled) return;
    try {
      await mkdir(DISK_CACHE_DIR, { recursive: true });
      await writeFile(join(DISK_CACHE_DIR, `${key}.mp3`), buffer);
    } catch {
      // Cache đĩa chỉ là lớp tăng tốc phụ, bỏ qua nếu filesystem chỉ đọc.
    }
  }
}
