import multer from 'multer';
import type { RequestHandler } from 'express';

import { HttpError } from '../utils/http-error.js';

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 2 * 1024 * 1024,
        files: 1
    },
    fileFilter: (_req, file, callback) => {
        if (file.mimetype !== 'image/jpeg' && file.mimetype !== 'image/png') {
            callback(new HttpError(400, 'Receipts must be JPEG or PNG images.'));
            return;
        }

        callback(null, true);
    }
});

export const uploadReceipt = upload.single('receipt_image');

export const isSupportedReceiptBuffer = (buffer: Buffer): boolean => {
    const isPng =
        buffer.length >= 8 &&
        buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const isJpeg =
        buffer.length >= 3 &&
        buffer[0] === 0xff &&
        buffer[1] === 0xd8 &&
        buffer[2] === 0xff;

    return isPng || isJpeg;
};

export const verifyReceiptSignature: RequestHandler = (req, _res, next) => {
    const file = req.file;
    if (!file) {
        next();
        return;
    }

    if (!isSupportedReceiptBuffer(file.buffer)) {
        next(new HttpError(400, 'The file content does not match a JPEG or PNG image.'));
        return;
    }

    next();
};
