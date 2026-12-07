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
    role?: string;
    ownerId?: number | null;
}

export const transactionAccessFilter = (
    actor: TransactionActor
): Prisma.TransactionWhereInput => {
    const ownerId = actor.role?.toLowerCase() === 'owner' ? actor.id : actor.ownerId;
    return ownerId
        ? { user: { OR: [{ id: ownerId }, { ownerId }] } }
        : { userId: actor.id };
};

export class TransactionRepository {
    constructor(private readonly receiptRepository = new ReceiptRepository()) {}

    private accessWhere(actor: TransactionActor): Prisma.TransactionWhereInput {
        return transactionAccessFilter(actor);
    }

    private writeWhere(actor: TransactionActor): Prisma.TransactionWhereInput {
        return actor.role?.toLowerCase() === 'owner'
            ? this.accessWhere(actor)
            : { userId: actor.id };
    }

    findAll(actor: TransactionActor) {
        return prisma.transaction.findMany({
            where: this.accessWhere(actor),
            include: transactionInclude,
            orderBy: [{ transactionDate: 'desc' }, { id: 'desc' }]
        });
    }

    async getBalance(actor: TransactionActor) {
        const entries = await prisma.transaction.findMany({
            where: this.accessWhere(actor),
            select: {
                amount: true,
                category: { select: { transactionType: { select: { name: true } } } }
            }
        });
        let income = 0n;
        let expense = 0n;
        for (const entry of entries) {
            const amount = BigInt(entry.amount.toFixed(0));
            if (entry.category.transactionType.name.toLowerCase() === 'income') income += amount;
            else if (entry.category.transactionType.name.toLowerCase() === 'expense') expense += amount;
        }
        return { income: income.toString(), expense: expense.toString(), balance: (income - expense).toString() };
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
                where: { id, ...this.writeWhere(actor) },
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
                where: { id, ...this.writeWhere(actor) },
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
