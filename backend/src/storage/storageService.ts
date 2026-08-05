import {
  CreateBucketCommand,
  DeleteObjectCommand,
  HeadBucketCommand,
  PutObjectCommand
} from "@aws-sdk/client-s3";
import sharp from "sharp";
import { env } from "../config/env.js";
import { s3Client } from "./s3Client.js";

export class StorageService {
  async ensureBucketExists() {
    try {
      await s3Client.send(new HeadBucketCommand({ Bucket: env.S3_BUCKET }));
    } catch {
      await s3Client.send(new CreateBucketCommand({ Bucket: env.S3_BUCKET }));
    }
  }

  async optimizeImage(fileBuffer: Buffer, mimeType: string): Promise<{ buffer: Buffer; contentType: string }> {
    const pipeline = sharp(fileBuffer).rotate().resize({
      width: 1920,
      height: 1080,
      fit: "inside",
      withoutEnlargement: true
    });

    if (mimeType === "image/png") {
      return { buffer: await pipeline.png({ quality: 80 }).toBuffer(), contentType: "image/png" };
    }

    if (mimeType === "image/webp") {
      return { buffer: await pipeline.webp({ quality: 80 }).toBuffer(), contentType: "image/webp" };
    }

    return { buffer: await pipeline.jpeg({ quality: 80 }).toBuffer(), contentType: "image/jpeg" };
  }

  async uploadObject(key: string, body: Buffer, contentType: string) {
    await s3Client.send(
      new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: key,
        Body: body,
        ContentType: contentType
      })
    );

    return `${env.S3_ENDPOINT.replace(/\/$/, "")}/${env.S3_BUCKET}/${key}`;
  }

  async deleteObject(key: string) {
    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: key
      })
    );
  }
}
