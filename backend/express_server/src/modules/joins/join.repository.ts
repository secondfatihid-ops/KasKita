import { prisma } from '../../config/database.js';
import { HttpError } from '../../utils/http-error.js';

export class JoinRepository {
    async listOwners(cashierId: number) {
        const [owners, cashier, pendingRequest] = await Promise.all([
            prisma.user.findMany({
                where: { role: { name: 'owner' }, deletedAt: null },
                select: { id: true, name: true, email: true },
                orderBy: { name: 'asc' }
            }),
            prisma.user.findUnique({ where: { id: cashierId }, select: { ownerId: true } }),
            prisma.joinRequest.findFirst({
                where: { cashierId, status: 'pending' },
                select: { ownerId: true, action: true }
            })
        ]);
        return owners.map((owner) => ({
            ...owner,
            relationshipStatus:
                cashier?.ownerId === owner.id
                    ? pendingRequest?.action === 'leave'
                        ? 'leave_pending'
                        : 'joined'
                    : pendingRequest?.action === 'join' &&
                        pendingRequest.ownerId === owner.id
                      ? 'pending'
                      : pendingRequest
                        ? 'pending_elsewhere'
                        : 'available'
        }));
    }

    request(cashierId: number, ownerId: number) {
        return prisma.$transaction(async (tx) => {
            const [cashier, owner] = await Promise.all([
                tx.user.findUnique({ where: { id: cashierId }, include: { role: true } }),
                tx.user.findUnique({ where: { id: ownerId }, include: { role: true } })
            ]);
            if (!cashier || cashier.role.name !== 'cashier') throw new HttpError(403, 'Only Cashier accounts can request to join.');
            if (!owner || owner.deletedAt || owner.role.name !== 'owner') throw new HttpError(404, 'Owner not found.');
            if (cashier.ownerId) throw new HttpError(409, 'Cashier already belongs to an Owner.');
            const pending = await tx.joinRequest.findFirst({
                where: { cashierId, status: 'pending' }
            });
            if (pending) {
                if (pending.action !== 'join' || pending.ownerId === ownerId) {
                    throw new HttpError(409, 'A request is already waiting for a decision.');
                }
                await tx.joinRequest.update({
                    where: { id: pending.id },
                    data: { status: 'cancelled' }
                });
                await tx.notification.create({
                    data: {
                        userId: pending.ownerId,
                        type: 'cashier_join_cancelled',
                        message: `${cashier.name} membatalkan permintaan bergabung sebelumnya.`
                    }
                });
            }
            const result = await tx.joinRequest.create({
                data: { cashierId, ownerId, action: 'join' },
                include: { cashier: { select: { name: true, email: true } } }
            });
            await tx.notification.create({
                data: {
                    userId: ownerId,
                    type: 'cashier_join_request',
                    message: `${cashier.name} meminta bergabung sebagai Cashier.`
                }
            });
            return result;
        }, { isolationLevel: 'Serializable' });
    }

    requestLeave(cashierId: number, ownerId: number) {
        return prisma.$transaction(async (tx) => {
            const [cashier, owner] = await Promise.all([
                tx.user.findUnique({ where: { id: cashierId }, include: { role: true } }),
                tx.user.findUnique({ where: { id: ownerId }, include: { role: true } })
            ]);
            if (!cashier || cashier.deletedAt || cashier.role.name !== 'cashier') {
                throw new HttpError(403, 'Only active Cashier accounts can request to leave.');
            }
            if (
                !owner ||
                owner.deletedAt ||
                owner.role.name !== 'owner' ||
                cashier.ownerId !== ownerId
            ) {
                throw new HttpError(409, 'This Owner is not linked to your account.');
            }
            const pending = await tx.joinRequest.findFirst({
                where: { cashierId, status: 'pending' }
            });
            if (pending) throw new HttpError(409, 'A request is already waiting for a decision.');

            const result = await tx.joinRequest.create({
                data: { cashierId, ownerId, action: 'leave' },
                include: { cashier: { select: { name: true, email: true } } }
            });
            await tx.notification.create({
                data: {
                    userId: ownerId,
                    type: 'cashier_leave_request',
                    message: `${cashier.name} meminta memutuskan hubungan akun Cashier.`
                }
            });
            return result;
        }, { isolationLevel: 'Serializable' });
    }

    list(ownerId: number) {
        return prisma.joinRequest.findMany({
            where: { ownerId, status: 'pending' },
            include: { cashier: { select: { id: true, name: true, email: true } } },
            orderBy: { createdAt: 'desc' }
        });
    }

    respond(ownerId: number, id: number, approved: boolean) {
        return prisma.$transaction(async (tx) => {
            const request = await tx.joinRequest.findFirst({ where: { id, ownerId, status: 'pending' } });
            if (!request) throw new HttpError(404, 'Pending join request not found.');
            if (approved) {
                const joining = request.action === 'join';
                const updated = await tx.user.updateMany({
                    where: {
                        id: request.cashierId,
                        ownerId: joining ? null : ownerId,
                        deletedAt: null
                    },
                    data: { ownerId: joining ? ownerId : null }
                });
                if (updated.count !== 1) {
                    throw new HttpError(
                        409,
                        joining
                            ? 'Cashier already belongs to an Owner.'
                            : 'Cashier is no longer linked to this Owner.'
                    );
                }
            }
            const status = approved ? 'approved' : 'rejected';
            const result = await tx.joinRequest.update({ where: { id }, data: { status } });
            const action = request.action === 'leave' ? 'leave' : 'join';
            await tx.notification.create({
                data: {
                    userId: request.cashierId,
                    type: `cashier_${action}_${status}`,
                    message: action === 'leave'
                        ? `Permintaan keluar dari Owner telah ${approved ? 'disetujui' : 'ditolak'}.`
                        : `Permintaan bergabung Anda telah ${approved ? 'disetujui' : 'ditolak'}.`
                }
            });
            return result;
        }, { isolationLevel: 'Serializable' });
    }

    notifications(userId: number) {
        return prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
    }
}
