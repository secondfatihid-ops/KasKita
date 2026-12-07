import bcrypt from 'bcryptjs';

import { HttpError } from '../../utils/http-error.js';
import { jwtService, type JwtService } from '../../utils/jwt.js';
import { AuthRepository } from './auth.repository.js';
import type { LoginInput, RegisterInput } from './auth.dto.js';

interface AuthRepositoryPort {
    findByEmail(email: string): Promise<{
        id: number;
        name: string;
        email: string;
        password: string;
        role: { name: string };
    } | null>;
    findById(id: number): Promise<{
        id: number;
        name: string;
        email: string;
        role: string;
        ownerId: number | null;
    } | null>;
    createAccount(input: {
        name: string;
        email: string;
        password: string;
        roleName: 'owner' | 'cashier';
    }): Promise<{
        id: number;
        name: string;
        email: string;
        role: { name: string };
    }>;
}

export class AuthService {
    constructor(
        private readonly authRepository: AuthRepositoryPort = new AuthRepository(),
        private readonly tokenService: JwtService = jwtService
    ) {}

    async login(input: LoginInput) {
        return this.loginWithRole(input, 'cashier');
    }

    async loginOwner(input: LoginInput) {
        return this.loginWithRole(input, 'owner');
    }

    async register(input: RegisterInput) {
        const password = await bcrypt.hash(input.password, 12);
        const user = await this.authRepository.createAccount({
            name: input.name,
            email: input.email,
            password,
            roleName: input.role
        });

        return {
            token: this.tokenService.generateToken(user.id),
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role.name
            }
        };
    }

    private async loginWithRole(input: LoginInput, requiredRole: string) {
        const user = await this.authRepository.findByEmail(input.email);
        if (!user || !(await bcrypt.compare(input.password, user.password))) {
            throw new HttpError(401, 'Incorrect email or password.');
        }

        if (user.role.name.toLowerCase() !== requiredRole) {
            throw new HttpError(401, 'Incorrect email or password.');
        }

        const token = this.tokenService.generateToken(user.id);

        return {
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role.name
            }
        };
    }

    async authenticate(token: string) {
        const userId = this.tokenService.verifyToken(token);
        const user = await this.authRepository.findById(userId);
        if (!user) {
            throw new HttpError(401, 'This account is no longer available.');
        }

        return {
            id: user.id,
            email: user.email,
            role: user.role,
            ownerId: user.ownerId
        };
    }
}

export const authService = new AuthService();
