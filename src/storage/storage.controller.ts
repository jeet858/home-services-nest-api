import { Controller, Post, Req, Res, UseInterceptors } from '@nestjs/common';
import type { Request, Response } from 'express';
import { ValidationError } from '../common/errors/app-errors';
import { AdminOnly } from '../common/guards/admin-only.decorator';
import { isUuid } from '../common/utils/ids';
import { logger } from '../common/logger/logger';
import { PrismaService } from '../prisma/prisma.service';
import { serviceCoverKey, subserviceImageKey } from './paths';
import { StorageService } from './storage.service';
import { UploadFieldsInterceptor } from './upload-fields.interceptor';

// Admin catalogue image uploads; returns the public URL to store on the record.
// Form fields: image, plus `service` (name) for a service image, or `subservice` (name) with
// `serviceId` (or `service`) for a subservice image -> services/<service>/[<subservice>/]...
@Controller('api/uploads')
export class StorageController {
  constructor(
    private readonly storageService: StorageService,
    private readonly prisma: PrismaService,
  ) {}

  @Post('image')
  @AdminOnly()
  @UseInterceptors(UploadFieldsInterceptor([{ name: 'image', maxCount: 1 }]))
  async uploadImage(@Req() req: Request, @Res() res: Response) {
    const files = req.files as Record<string, Express.Multer.File[]> | undefined;
    const file = files?.image?.[0];
    if (!file) {
      throw new ValidationError('No image provided');
    }

    const { serviceId, subservice } = req.body ?? {};
    let service: string | undefined = req.body?.service;
    if (typeof serviceId === 'string' && isUuid(serviceId)) {
      service = (await this.prisma.service.findUnique({ where: { id: serviceId }, select: { name: true } }))?.name ?? service;
    }

    const key = subservice
      ? subserviceImageKey(service, subservice, file.mimetype)
      : serviceCoverKey(service, file.mimetype);
    logger.info('Uploading catalogue image', { key });

    const { url } = await this.storageService.uploadImage(file, key);

    res.status(201).json({ status: 'success', data: { url, key } });
  }
}
