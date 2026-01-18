import { Router } from 'express';
import { makeCall } from '../controller/callController.js';
import {getCallLogs} from '../controller/callController.js';

const router = Router();

router.get("/", (req, res) => {
  res.status(200).json({
    status: "healthy",
    uptime: process.uptime(),
    message: "Health check successful",
    timestamp: Date.now()
  });
});
router.post('/call', makeCall);
router.get('/getCallLogs', getCallLogs);

export default router;
