import { Router } from 'express';
import { makeCall } from '../controller/controller.js';

const router = Router();

router.post('/call', makeCall);

export default router;
