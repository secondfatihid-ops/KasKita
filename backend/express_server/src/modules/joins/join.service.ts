import { JoinRepository } from './join.repository.js';

export class JoinService {
    constructor(private readonly repository = new JoinRepository()) {}
    listOwners(cashierId: number) { return this.repository.listOwners(cashierId); }
    request(cashierId: number, ownerId: number) { return this.repository.request(cashierId, ownerId); }
    requestLeave(cashierId: number, ownerId: number) {
        return this.repository.requestLeave(cashierId, ownerId);
    }
    list(ownerId: number) { return this.repository.list(ownerId); }
    respond(ownerId: number, requestId: number, approved: boolean) {
        return this.repository.respond(ownerId, requestId, approved);
    }
    notifications(userId: number) { return this.repository.notifications(userId); }
}

export const joinService = new JoinService();
