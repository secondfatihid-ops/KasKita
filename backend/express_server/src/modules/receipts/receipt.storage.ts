import { Readable } from 'node:stream';
import type { UploadApiResponse } from 'cloudinary';

import { env } from '../../config/env.js';
import cloudinary from '../../config/cloudinary.js';
import { HttpError } from '../../utils/http-error.js';

export interface UploadedReceiptResult {
    fileUrl: string;
    publicId: string;
}

export class ReceiptStorage {
    private publicIdFromUrl(fileUrl: string): string | null {
        if (!env.cloudinary) return null;

        try {
            const url = new URL(fileUrl);
            const segments = url.pathname.split('/').filter(Boolean);
            if (
                url.hostname !== 'res.cloudinary.com' ||
                segments[0] !== env.cloudinary.cloudName ||
                segments[1] !== 'image' ||
                segments[2] !== 'upload'
            ) {
                return null;
            }

            const assetPath = segments.slice(3);
            if (assetPath[0] && /^v\d+$/.test(assetPath[0])) assetPath.shift();
            const lastSegment = assetPath[assetPath.length - 1];
            if (!lastSegment) return null;
            assetPath[assetPath.length - 1] = lastSegment.replace(/\.[^.]+$/, '');
            return assetPath.join('/') || null;
        } catch {
            return null;
        }
    }

    async deleteFileUrls(fileUrls: string[]): Promise<boolean> {
        const publicIds = fileUrls
            .map((fileUrl) => this.publicIdFromUrl(fileUrl))
            .filter((publicId): publicId is string => publicId !== null);
        let cleanupWarning = publicIds.length !== fileUrls.length;

        if (publicIds.length > 0) {
            try {
                await this.delete(publicIds);
            } catch (error) {
                console.error('Failed to clean up receipt assets:', error);
                cleanupWarning = true;
            }
        }

        return cleanupWarning;
    }

    async upload(buffer: Buffer): Promise<UploadedReceiptResult> {
        if (!env.cloudinary) {
            throw new HttpError(503, 'Receipt storage is not configured.');
        }

        const result = await new Promise<UploadApiResponse>((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
                {
                    folder: 'kaskita_receipts',
                    resource_type: 'image',
                    allowed_formats: ['jpg', 'png']
                },
                (error, uploaded) => {
                    if (error) {
                        reject(error);
                        return;
                    }

                    if (!uploaded) {
                        reject(new Error('Cloudinary returned an empty upload result.'));
                        return;
                    }

                    resolve(uploaded);
                }
            );

            Readable.from([buffer]).pipe(stream);
        });

        return {
            fileUrl: result.secure_url,
            publicId: result.public_id
        };
    }

    async delete(publicIds: string[]): Promise<void> {
        if (publicIds.length === 0) return;
        if (!env.cloudinary) {
            throw new HttpError(503, 'Receipt storage is not configured.');
        }

        const result = await cloudinary.api.delete_resources(publicIds, {
            resource_type: 'image'
        });
        const failures = Object.entries(result.deleted ?? {})
            .filter(([, status]) => status !== 'deleted' && status !== 'not found')
            .map(([publicId]) => publicId);

        if (failures.length > 0) {
            throw new Error(`Cloudinary failed to delete receipt assets: ${failures.join(', ')}`);
        }
    }
}

export const receiptStorage = new ReceiptStorage();
