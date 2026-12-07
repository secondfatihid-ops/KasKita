import { Router, type RequestHandler } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { requireRole } from '../../middlewares/role.middleware.js';
import { HttpError } from '../../utils/http-error.js';
import { parseId } from '../../utils/validation.js';
import { sendSuccess } from '../../utils/response.js';
import { joinService } from './join.service.js';
import { parseJoinDecision } from './join.dto.js';

const router = Router();
const actor = (req: Parameters<RequestHandler>[0]) => {
    if (!req.user) throw new HttpError(401, 'User is not authenticated.');
    return req.user;
};

router.use(authenticate);
router.get('/owners', requireRole('cashier'), async (req, res) => {
    sendSuccess(res, 200, 'Owners retrieved.', await joinService.listOwners(actor(req).id));
});
router.post('/owners/:ownerId/request', requireRole('cashier'), async (req, res) => {
    const result = await joinService.request(actor(req).id, parseId(req.params.ownerId));
    sendSuccess(res, 201, 'Join request submitted.', result);
});
router.post('/owners/:ownerId/leave-request', requireRole('cashier'), async (req, res) => {
    const result = await joinService.requestLeave(actor(req).id, parseId(req.params.ownerId));
    sendSuccess(res, 201, 'Leave request submitted.', result);
});
router.get('/', requireRole('owner'), async (req, res) => {
    sendSuccess(res, 200, 'Join requests retrieved.', await joinService.list(actor(req).id));
});
router.post('/:id/respond', requireRole('owner'), async (req, res) => {
    const result = await joinService.respond(actor(req).id, parseId(req.params.id), parseJoinDecision(req.body));
    sendSuccess(res, 200, 'Join request processed.', result);
});
router.get('/notifications', async (req, res) => {
    sendSuccess(res, 200, 'Notifications retrieved.', await joinService.notifications(actor(req).id));
});

export default router;
