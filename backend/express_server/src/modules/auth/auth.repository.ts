import { prisma } from '../../config/database.js';

export class AuthRepository {
    findByEmail(email: string) {
        return prisma.user.findUnique({
            where: { email },
            include: { role: true }
        });
    }

    createCashier(input: { name: string; email: string; password: string }) {
        return prisma.$transaction(async (transaction) => {
            const role = await transaction.role.upsert({
                where: { name: 'cashier' },
                update: {},
                create: {
                    name: 'cashier',
                    description: 'Cashier standard access'
                }
            });

            return transaction.user.create({
                data: {
                    name: input.name,
                    email: input.email,
                    password: input.password,
                    roleId: role.id
                },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    role: { select: { name: true } }
                }
            });
        });
    }

    async findById(id: number) {
        const user = await prisma.user.findUnique({
            where: { id },
            select: {
                id: true,
                name: true,
                email: true,
                role: { select: { name: true } }
            }
        });

        if (!user) return null;

        return {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role.name
        };
    }

}
