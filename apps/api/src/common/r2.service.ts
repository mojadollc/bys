import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_SIZE_BYTES = 10 * 1024 * 1024;

@Injectable()
export class R2Service {
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly publicUrl: string;

  constructor(private config: ConfigService) {
    const accountId = this.config.getOrThrow<string>('R2_ACCOUNT_ID');
    this.bucket    = this.config.getOrThrow<string>('R2_BUCKET');
    this.publicUrl = this.config.getOrThrow<string>('R2_PUBLIC_URL').replace(/\/$/, '');

    this.client = new S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId:     this.config.getOrThrow<string>('R2_ACCESS_KEY_ID'),
        secretAccessKey: this.config.getOrThrow<string>('R2_SECRET_ACCESS_KEY'),
      },
    });
  }

  async uploadBuffer(folder: string, buffer: Buffer, contentType: string): Promise<string> {
    if (!ALLOWED_TYPES.includes(contentType))
      throw new BadRequestException(`Unsupported type. Allowed: ${ALLOWED_TYPES.join(', ')}`);
    if (buffer.length > MAX_SIZE_BYTES)
      throw new BadRequestException('File too large. Max 10 MB.');

    const ext = contentType.split('/')[1].replace('jpeg', 'jpg');
    const key = `${folder}/${randomUUID()}.${ext}`;

    await this.client.send(new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    }));

    return `${this.publicUrl}/${key}`;
  }
}
