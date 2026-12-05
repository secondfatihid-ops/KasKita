import bcrypt from 'bcryptjs';
import type { Prisma } from '@prisma/client';

import type { CreateUserInput, UpdateUserInput } from './user.dto.js';
import { UserRepository } from './user.repository.js';
import { HttpError } from '../../utils/http-error.js';

export class UserService {
    constructor(private readonly userRepository = new UserRepository()) {}

    getAll() {
        return this.userRepository.findAll();
    }

    getById(id: number) {
        return this.userRepository.findById(id);
    }

    async create(input: CreateUserInput, actorRole: string) {
        if (actorRole.toLowerCase() === 'owner' && input.role !== 'cashier') {
            throw new HttpError(403, 'Owners can only create cashier accounts.');
        }

        const password = await bcrypt.hash(input.password, 12);
        return this.userRepository.create({
            name: input.name,
            email: input.email,
            password,
            role: input.role
        });
    }

    async update(id: number, input: UpdateUserInput, actorRole: string) {
        const data: Prisma.UserUpdateInput = {
            ...(input.name !== undefined ? { name: input.name } : {}),
            ...(input.email !== undefined ? { email: input.email } : {}),
            ...(input.role !== undefined ? { role: { connect: { name: input.role } } } : {})
        };

        if (input.password !== undefined) {
            data.password = await bcrypt.hash(input.password, 12);
        }

        return this.userRepository.update(id, data, input.role, actorRole);
    }

    delete(id: number, actorId: number, actorRole: string) {
        return this.userRepository.delete(id, actorId, actorRole);
    }
}

export const userService = new UserService();
