import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { GridFSBucket, GridFSFile, ObjectId } from 'mongodb';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { MongoService } from '../mongo/mongo.service';
import { detectImageType } from './image-type';

export interface UploadedImage {
  originalname: string;
  buffer: Buffer;
}

export interface MediaFile extends GridFSFile {
  metadata: { originalName: string; contentType: string; uploadedBy: ObjectId };
}

@Injectable()
export class MediaService {
  private readonly bucket: GridFSBucket;

  constructor(mongo: MongoService) {
    this.bucket = new GridFSBucket(mongo.db, { bucketName: 'media' });
  }

  async saveImage(image: UploadedImage | undefined, uploadedBy: ObjectId): Promise<ObjectId> {
    if (!image) throw new BadRequestException('Pošaljite jednu sliku u polju file');
    const contentType = detectImageType(image.buffer);
    if (!contentType) {
      throw new UnsupportedMediaTypeException('Dozvoljene su samo png, jpg i webp slike');
    }
    const metadata: MediaFile['metadata'] = {
      originalName: image.originalname,
      contentType,
      uploadedBy,
    };
    const upload = this.bucket.openUploadStream(image.originalname, { metadata });
    await pipeline(Readable.from([image.buffer]), upload);
    return upload.id;
  }

  async getFile(id: ObjectId): Promise<MediaFile> {
    const file = await this.bucket.find({ _id: id }).next();
    if (!file) throw new NotFoundException('Slika ne postoji');
    return file as MediaFile;
  }

  openFile(id: ObjectId): Readable {
    return this.bucket.openDownloadStream(id);
  }

  async findExistingIds(ids: readonly string[]): Promise<Set<string>> {
    if (ids.length === 0) return new Set();
    const files = await this.bucket
      .find({ _id: { $in: ids.map((id) => new ObjectId(id)) } }, { projection: { _id: 1 } })
      .toArray();
    return new Set(files.map((file) => file._id.toHexString()));
  }
}
