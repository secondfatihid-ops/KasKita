import type { Prisma } from '@prisma/client';

import { prisma } from '../../config/database.js';
import { HttpError } from '../../utils/http-error.js';
import type { TransactionInput } from './transaction.dto.js';
import { ReceiptRepository, type ReceiptRecord } from '../receipts/receipt.repository.js';

const transactionInclude = {
    user: { select: { name: true } },
    category: {
        select: {
            name: true,
            transactionType: { select: { name: true } }
        }
    },
    receipts: {
        select: { id: true, fileUrl: true, createdAt: true },
        orderBy: { createdAt: 'desc' as const }
    }
} satisfies Prisma.TransactionInclude;

export interface TransactionActor {
    id: number;
}

export const transactionAccessFilter = (
    actor: TransactionActor
): Prisma.TransactionWhereInput => ({ userId: actor.id });

export class TransactionRepository {
    constructor(private readonly receiptRepository = new ReceiptRepository()) {}

    private accessWhere(actor: TransactionActor): Prisma.TransactionWhereInput {
        return transactionAccessFilter(actor);
    }

    findAll(actor: TransactionActor) {
        return prisma.transaction.findMany({
            where: this.accessWhere(actor),
            include: transactionInclude,
            orderBy: [{ transactionDate: 'desc' }, { id: 'desc' }]
        });
    }

    findById(id: number, actor: TransactionActor) {
        return prisma.transaction.findFirst({
            where: { id, ...this.accessWhere(actor) },
            include: transactionInclude
        });
    }

    async create(
        userId: number,
        input: TransactionInput,
        receipt?: ReceiptRecord
    ) {
        return prisma.$transaction(async (client) => {
            const transaction = await client.transaction.create({
                data: {
                    userId,
                    categoryId: input.categoryId,
                    amount: input.amount,
                    description: input.description,
                    transactionDate: input.transactionDate ?? new Date()
                }
            });

            if (receipt) {
                await this.receiptRepository.save(client, transaction.id, receipt);
            }

            return client.transaction.findUniqueOrThrow({
                where: { id: transaction.id },
                include: transactionInclude
            });
        });
    }

    async update(
        id: number,
        actor: TransactionActor,
        input: TransactionInput,
        receipt?: ReceiptRecord
    ) {
        return prisma.$transaction(async (client) => {
            const existing = await client.transaction.findFirst({
                where: { id, ...this.accessWhere(actor) },
                select: { id: true }
            });

            if (!existing) {
                throw new HttpError(404, 'Transaction not found.');
            }

            await client.transaction.update({
                where: { id },
                data: {
                    categoryId: input.categoryId,
                    amount: input.amount,
                    description: input.description,
                    ...(input.transactionDate ? { transactionDate: input.transactionDate } : {})
                }
            });

            if (receipt) {
                await this.receiptRepository.save(client, id, receipt);
            }

            return client.transaction.findUniqueOrThrow({
                where: { id },
                include: transactionInclude
            });
        });
    }

    async delete(id: number, actor: TransactionActor) {
        return prisma.$transaction(async (client) => {
            const transaction = await client.transaction.findFirst({
                where: { id, ...this.accessWhere(actor) },
                include: {
                    receipts: {
                        select: { fileUrl: true }
                    }
                }
            });

            if (!transaction) {
                throw new HttpError(404, 'Transaction not found.');
            }

            await client.receipt.deleteMany({ where: { transactionId: id } });
            await client.transaction.delete({ where: { id } });
            return transaction;
        });
    }
}
