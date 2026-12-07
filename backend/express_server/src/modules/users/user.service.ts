import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import type { Prisma } from '@prisma/client';

import type { CreateUserInput, UpdateUserInput } from './user.dto.js';
import { UserRepository } from './user.repository.js';
import { HttpError } from '../../utils/http-error.js';

export class UserService {
    constructor(private readonly userRepository = new UserRepository()) {}

    getAll(ownerId: number) {
        return this.userRepository.findAll(ownerId);
    }

    getById(id: number, ownerId: number) {
        return this.userRepository.findById(id, ownerId);
    }

    async create(input: CreateUserInput, actorRole: string, actorId: number) {
        if (actorRole.toLowerCase() === 'owner' && input.role !== 'cashier') {
            throw new HttpError(403, 'Owners can only create cashier accounts.');
        }

        const password = await bcrypt.hash(input.password, 12);
        return this.userRepository.create({
            name: input.name,
            email: input.email,
            password,
            role: input.role,
            ...(actorRole.toLowerCase() === 'owner' ? { ownerId: actorId } : {})
        });
    }

    async update(id: number, input: UpdateUserInput, actorId: number, actorRole: string) {
        const data: Prisma.UserUpdateInput = {
            ...(input.name !== undefined ? { name: input.name } : {}),
            ...(input.email !== undefined ? { email: input.email } : {}),
            ...(input.role !== undefined ? { role: { connect: { name: input.role } } } : {})
        };

        if (input.password !== undefined) {
            data.password = await bcrypt.hash(input.password, 12);
        }

        return this.userRepository.update(id, data, input.role, actorId, actorRole);
    }

    delete(id: number, actorId: number, actorRole: string) {
        return this.userRepository.delete(id, actorId, actorRole);
    }

    async deleteOwnAccount(id: number) {
        const replacementPassword = await bcrypt.hash(randomBytes(64).toString('hex'), 12);
        return this.userRepository.deleteOwnAccount(id, replacementPassword);
    }
}

export const userService = new UserService();
