import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { CreateBlogPostDto, UpdateBlogPostDto } from './blog.dto';
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';

@Injectable()
export class BlogService {
  private s3: S3Client;
  private bucket: string;
  private publicUrl: string;

  constructor(private prisma: PrismaService, private config: ConfigService) {
    this.bucket = config.get('R2_BUCKET', 'bys-media');
    this.publicUrl = config.get('R2_PUBLIC_URL', '');
    this.s3 = new S3Client({
      region: 'auto',
      endpoint: config.get('R2_ENDPOINT', ''),
      credentials: {
        accessKeyId: config.get('R2_ACCESS_KEY_ID', ''),
        secretAccessKey: config.get('R2_SECRET_ACCESS_KEY', ''),
      },
    });
  }

  /** Returns a presigned PUT URL for direct browser → R2 upload */
  async presignCoverUpload(filename: string) {
    if (!filename.endsWith('.webp')) throw new BadRequestException('Only .webp images are accepted');
    const key = `blog/covers/${randomUUID()}.webp`;
    const cmd = new PutObjectCommand({ Bucket: this.bucket, Key: key, ContentType: 'image/webp' });
    const url = await getSignedUrl(this.s3, cmd, { expiresIn: 300 });
    return { uploadUrl: url, publicUrl: `${this.publicUrl}/${key}`, key };
  }

  async deleteR2Object(key: string) {
    await this.s3.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }

  async create(dto: CreateBlogPostDto, authorId: string) {
    const exists = await this.prisma.blogPost.findUnique({ where: { slug: dto.slug } });
    if (exists) throw new ConflictException('Slug already in use');
    return this.prisma.blogPost.create({
      data: {
        ...dto,
        authorId,
        publishedAt: dto.status === 'PUBLISHED' ? new Date() : null,
      },
      include: { author: { select: { id: true, name: true, avatarUrl: true } } },
    });
  }

  async findAll(page = 1, limit = 12, tag?: string) {
    const where = {
      status: 'PUBLISHED' as const,
      ...(tag ? { tags: { has: tag } } : {}),
    };
    const [posts, total] = await Promise.all([
      this.prisma.blogPost.findMany({
        where,
        orderBy: { publishedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: { author: { select: { id: true, name: true, avatarUrl: true } } },
      }),
      this.prisma.blogPost.count({ where }),
    ]);
    return { posts, total, page, limit };
  }

  async findAllAdmin(page = 1, limit = 20) {
    const [posts, total] = await Promise.all([
      this.prisma.blogPost.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: { author: { select: { id: true, name: true } } },
      }),
      this.prisma.blogPost.count(),
    ]);
    return { posts, total, page, limit };
  }

  async findBySlug(slug: string) {
    const post = await this.prisma.blogPost.findUnique({
      where: { slug },
      include: { author: { select: { id: true, name: true, avatarUrl: true } } },
    });
    if (!post || post.status !== 'PUBLISHED') throw new NotFoundException('Post not found');
    return post;
  }

  async findById(id: string) {
    const post = await this.prisma.blogPost.findUnique({
      where: { id },
      include: { author: { select: { id: true, name: true, avatarUrl: true } } },
    });
    if (!post) throw new NotFoundException('Post not found');
    return post;
  }

  async update(id: string, dto: UpdateBlogPostDto) {
    await this.findById(id);
    if (dto.slug) {
      const conflict = await this.prisma.blogPost.findFirst({ where: { slug: dto.slug, NOT: { id } } });
      if (conflict) throw new ConflictException('Slug already in use');
    }
    const wasPublished = dto.status === 'PUBLISHED';
    return this.prisma.blogPost.update({
      where: { id },
      data: {
        ...dto,
        ...(wasPublished ? { publishedAt: new Date() } : {}),
      },
      include: { author: { select: { id: true, name: true, avatarUrl: true } } },
    });
  }

  async remove(id: string) {
    await this.findById(id);
    return this.prisma.blogPost.delete({ where: { id } });
  }
}
