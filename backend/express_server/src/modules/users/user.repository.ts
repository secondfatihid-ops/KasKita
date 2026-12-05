import type { Prisma } from '@prisma/client';

import { prisma } from '../../config/database.js';
import { HttpError } from '../../utils/http-error.js';
import type { UserRole } from './user.dto.js';

const publicUserSelect = {
    id: true,
    name: true,
    email: true,
    role: {
        select: {
            id: true,
            name: true,
            description: true
        }
    },
    createdAt: true
} satisfies Prisma.UserSelect;

export class UserRepository {
    findAll() {
        return prisma.user.findMany({
            where: { role: { name: 'cashier' } },
            select: publicUserSelect,
            orderBy: { id: 'asc' }
        });
    }

    findById(id: number) {
        return prisma.user.findUnique({
            where: {
                id,
                role: { name: 'cashier' }
            },
            select: publicUserSelect
        });
    }

    async create(data: {
        name: string;
        email: string;
        password: string;
        role: UserRole;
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
                    roleId: role.id
                },
                select: publicUserSelect
            });
        });
    }

    async update(
        id: number,
        data: Prisma.UserUpdateInput,
        nextRole: UserRole | undefined,
        actorRole: string
    ) {
        return prisma.$transaction(async (transaction) => {
            const existing = await transaction.user.findUnique({
                where: { id },
                include: { role: true }
            });
            if (!existing) {
                throw new HttpError(404, 'User not found.');
            }

            if (
                actorRole.toLowerCase() === 'owner' &&
                (existing.role.name.toLowerCase() !== 'cashier' ||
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
            const existing = await transaction.user.findUnique({
                where: { id },
                include: { role: true }
            });
            if (!existing) {
                throw new HttpError(404, 'User not found.');
            }

            if (
                actorRole.toLowerCase() === 'owner' &&
                existing.role.name.toLowerCase() !== 'cashier'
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

}
