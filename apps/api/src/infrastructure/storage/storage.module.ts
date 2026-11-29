import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env';
import { CloudinaryStorage, OBJECT_STORAGE } from './object-storage';

@Global()
@Module({
  providers: [
    {
      provide: OBJECT_STORAGE,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => {
        const cloudinary = {
          cloudName: config.get('CLOUDINARY_CLOUD_NAME', { infer: true }),
          apiKey: config.get('CLOUDINARY_API_KEY', { infer: true }),
          apiSecret: config.get('CLOUDINARY_API_SECRET', { infer: true }),
        };
        return Object.values(cloudinary).every(Boolean) ? new CloudinaryStorage(cloudinary) : null;
      },
    },
  ],
  exports: [OBJECT_STORAGE],
})
export class StorageModule {}
