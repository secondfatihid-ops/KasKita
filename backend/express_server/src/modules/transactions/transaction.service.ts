import { TransactionRepository } from './transaction.repository.js';
import type { TransactionInput } from './transaction.dto.js';
import { receiptStorage, type UploadedReceiptResult } from '../receipts/receipt.storage.js';
import type { ReceiptRecord } from '../receipts/receipt.repository.js';
import { HttpError } from '../../utils/http-error.js';

export interface TransactionActor {
    id: number;
    role?: string;
    ownerId?: number | null;
}

export class TransactionService {
    constructor(
        private readonly transactionRepository = new TransactionRepository(),
        private readonly storage = receiptStorage
    ) {}

    getAll(actor: TransactionActor) {
        return this.transactionRepository.findAll(actor);
    }

    getBalance(actor: TransactionActor) {
        return this.transactionRepository.getBalance(actor);
    }

    getById(id: number, actor: TransactionActor) {
        return this.transactionRepository.findById(id, actor);
    }

    async create(actor: TransactionActor, input: TransactionInput, file?: Buffer) {
        let uploaded: UploadedReceiptResult | undefined;
        let receiptRecord: ReceiptRecord | undefined;

        if (file) {
            uploaded = await this.storage.upload(file);
            receiptRecord = { fileUrl: uploaded.fileUrl };
        }

        try {
            return await this.transactionRepository.create(actor.id, input, receiptRecord);
        } catch (error) {
            if (uploaded) {
                await this.cleanupFailedUpload(uploaded.publicId);
            }
            throw error;
        }
    }

    async update(
        id: number,
        actor: TransactionActor,
        input: TransactionInput,
        file?: Buffer
    ) {
        const existing = await this.transactionRepository.findById(id, actor);
        if (!existing) {
            throw new HttpError(404, 'Transaction not found.');
        }

        let uploaded: UploadedReceiptResult | undefined;
        let receiptRecord: ReceiptRecord | undefined;

        if (file) {
            uploaded = await this.storage.upload(file);
            receiptRecord = { fileUrl: uploaded.fileUrl };
        }

        try {
            const updated = await this.transactionRepository.update(id, actor, input, receiptRecord);
            if (uploaded && existing.receipts.length > 0) {
                const cleanupWarning = await this.storage.deleteFileUrls(
                    existing.receipts.map((receipt) => receipt.fileUrl)
                );
                if (cleanupWarning) {
                    console.warn('Receipt was replaced but its previous asset could not be removed.');
                }
            }
            return updated;
        } catch (error) {
            if (uploaded) {
                await this.cleanupFailedUpload(uploaded.publicId);
            }
            throw error;
        }
    }

    async delete(id: number, actor: TransactionActor) {
        const transaction = await this.transactionRepository.delete(id, actor);
        const cleanupWarning = await this.storage.deleteFileUrls(
            transaction.receipts.map((receipt) => receipt.fileUrl)
        );
        return { cleanupWarning };
    }

    private async cleanupFailedUpload(publicId: string): Promise<void> {
        try {
            await this.storage.delete([publicId]);
        } catch (cleanupError) {
            console.error('Failed to clean up receipt after database error:', cleanupError);
        }
    }
}

export const transactionService = new TransactionService();
