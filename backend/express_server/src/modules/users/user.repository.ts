import type { Prisma } from '@prisma/client';

import { prisma } from '../../config/database.js';
import { HttpError } from '../../utils/http-error.js';
import type { UserRole } from './user.dto.js';

const publicUserSelect = {
    id: true,
    name: true,
    email: true,
    ownerId: true,
    role: {
        select: {
            id: true,
            name: true,
            description: true
        }
    },
    createdAt: true
} satisfies Prisma.UserSelect;

export const ownerCashierScope = (ownerId: number): Prisma.UserWhereInput => ({
    ownerId,
    role: { name: 'cashier' },
    deletedAt: null
});

export class UserRepository {
    findAll(ownerId: number) {
        return prisma.user.findMany({
            where: ownerCashierScope(ownerId),
            select: publicUserSelect,
            orderBy: { id: 'asc' }
        });
    }

    findById(id: number, ownerId: number) {
        return prisma.user.findFirst({
            where: { id, ...ownerCashierScope(ownerId) },
            select: publicUserSelect
        });
    }

    async create(data: {
        name: string;
        email: string;
        password: string;
        role: UserRole;
        ownerId?: number;
    }) {
        return prisma.$transaction(async (transaction) => {
            let role = await transaction.role.findUnique({
                where: { name: data.role }
            });
            if (!role) {
                role = await transaction.role.create({
                    data: {
                        name: data.role,
                        description:
                            data.role === 'owner'
                                ? 'Administrator with full access'
                                : 'Cashier standard access'
                    }
                });
            }

            return transaction.user.create({
                data: {
                    name: data.name,
                    email: data.email,
                    password: data.password,
                    roleId: role.id,
                    ...(data.ownerId !== undefined ? { ownerId: data.ownerId } : {})
                },
                select: publicUserSelect
            });
        });
    }

    async update(
        id: number,
        data: Prisma.UserUpdateInput,
        nextRole: UserRole | undefined,
        actorId: number,
        actorRole: string
    ) {
        return prisma.$transaction(async (transaction) => {
            const existing = await transaction.user.findFirst({
                where: {
                    id,
                    ...(actorRole.toLowerCase() === 'owner'
                        ? ownerCashierScope(actorId)
                        : {})
                },
                include: { role: true }
            });
            if (!existing) {
                throw new HttpError(404, 'User not found.');
            }

            if (
                actorRole.toLowerCase() === 'owner' &&
                (existing.role.name.toLowerCase() !== 'cashier' ||
                    existing.ownerId !== actorId ||
                    (nextRole && nextRole !== 'cashier'))
            ) {
                throw new HttpError(403, 'Owners can only manage cashier accounts.');
            }

            if (existing.role.name === 'owner' && nextRole && nextRole !== 'owner') {
                const ownerCount = await transaction.user.count({
                    where: { role: { name: 'owner' } }
                });
                if (ownerCount <= 1) {
                    throw new HttpError(409, 'At least one owner account must remain.');
                }
            }

            return transaction.user.update({
                where: { id },
                data,
                select: publicUserSelect
            });
        }, { isolationLevel: 'Serializable' });
    }

    async delete(id: number, actorId: number, actorRole: string) {
        if (id === actorId) {
            throw new HttpError(409, 'You cannot delete the account you are currently using.');
        }

        return prisma.$transaction(async (transaction) => {
            const existing = await transaction.user.findFirst({
                where: {
                    id,
                    ...(actorRole.toLowerCase() === 'owner'
                        ? ownerCashierScope(actorId)
                        : {})
                },
                include: { role: true }
            });
            if (!existing) {
                throw new HttpError(404, 'User not found.');
            }

            if (
                actorRole.toLowerCase() === 'owner' &&
                (existing.role.name.toLowerCase() !== 'cashier' ||
                    existing.ownerId !== actorId)
            ) {
                throw new HttpError(403, 'Owners can only manage cashier accounts.');
            }

            if (existing.role.name === 'owner') {
                const ownerCount = await transaction.user.count({
                    where: { role: { name: 'owner' } }
                });
                if (ownerCount <= 1) {
                    throw new HttpError(409, 'At least one owner account must remain.');
                }
            }

            return transaction.user.delete({
                where: { id },
                select: publicUserSelect
            });
        }, { isolationLevel: 'Serializable' });
    }

    async deleteOwnAccount(id: number, replacementPassword: string) {
        return prisma.$transaction(async (transaction) => {
            const account = await transaction.user.findUnique({
                where: { id },
                include: { role: true }
            });
            if (!account || account.deletedAt) {
                throw new HttpError(404, 'Account not found.');
            }

            if (account.role.name.toLowerCase() === 'owner') {
                await transaction.user.updateMany({
                    where: { ownerId: id },
                    data: { ownerId: null }
                });
            }

            await transaction.joinRequest.deleteMany({
                where: { OR: [{ cashierId: id }, { ownerId: id }] }
            });

            return transaction.user.update({
                where: { id },
                data: {
                    name: 'Akun dihapus',
                    email: `deleted-${id}@deleted.kaskita.invalid`,
                    password: replacementPassword,
                    ownerId: null,
                    deletedAt: new Date()
                },
                select: { id: true }
            });
        }, { isolationLevel: 'Serializable' });
    }

}
