import { Router } from 'express';
import multer from 'multer';
import { makeCall, getCallLogs, updateCallLogData } from '../controller/callController.js';
import { createUser, getUser, login } from '../controller/userController.js';
import { uploadDocument, deleteDocument, listDocuments, queryDocuments, getDocumentContent } from '../controller/documentController.js';
import { authMiddleware } from '../middleware/middleware.js';
import { createBatch, listBatches, getBatch, updateBatch, deleteBatch, startBatch, stopBatch, getBatchStatus } from '../controller/batchController.js';
import { createAgent, listAgents, getAgent, updateAgent, deleteAgent, getAgentConfig } from '../controller/agentController.js';
import { getConfig, updateConfig } from '../controller/configController.js';
import { createInboundTrunk, createOutboundTrunk, listInboundTrunks, listOutboundTrunks, updateInboundTrunk, updateOutboundTrunk, deleteTrunk } from '../controller/sipController.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
});

const router = Router();

router.get("/", (req, res) => {
  res.status(200).json({
    status: "healthy",
    uptime: process.uptime(),
    message: "Health check successful",
    timestamp: Date.now()
  });
});
router.post('/createUser', createUser);

router.post('/login', login);
router.post('/call', authMiddleware, makeCall);
router.get('/getCallLogs', authMiddleware, getCallLogs);
router.post('/call-logs/update', updateCallLogData);  // Public endpoint for agent
router.get('/getUser', authMiddleware, getUser);

router.post('/documents/upload', authMiddleware, upload.single('file'), uploadDocument);
router.delete('/documents/:id', authMiddleware, deleteDocument);
router.get('/documents', authMiddleware, listDocuments);
router.get('/documents/:id/content', authMiddleware, getDocumentContent);
router.post('/documents/query', authMiddleware, queryDocuments);

// Batch calls endpoints
router.post('/batch-calls', authMiddleware, createBatch);
router.get('/batch-calls', authMiddleware, listBatches);
router.get('/batch-calls/:id', authMiddleware, getBatch);
router.patch('/batch-calls/:id', authMiddleware, updateBatch);
router.delete('/batch-calls/:id', authMiddleware, deleteBatch);
router.post('/batch-calls/:id/start', authMiddleware, startBatch);
router.post('/batch-calls/:id/stop', authMiddleware, stopBatch);
router.get('/batch-calls/:id/status', authMiddleware, getBatchStatus);

// Agent endpoints
router.post('/agents', authMiddleware, createAgent);
router.get('/agents', authMiddleware, listAgents);
router.get('/agents/:id', authMiddleware, getAgent);
router.get('/agents/:id/config', getAgentConfig); // Public endpoint for worker
router.patch('/agents/:id', authMiddleware, updateAgent);
router.delete('/agents/:id', authMiddleware, deleteAgent);

// Config endpoints
router.get('/agent/config', getConfig);
router.post('/agent/config', updateConfig);

router.post('/sip/inbound', authMiddleware, createInboundTrunk);
router.post('/sip/outbound', authMiddleware, createOutboundTrunk);
router.get('/sip/inbound', authMiddleware, listInboundTrunks);
router.get('/sip/outbound', authMiddleware, listOutboundTrunks);
router.patch('/sip/inbound/:id', authMiddleware, updateInboundTrunk);
router.patch('/sip/outbound/:id', authMiddleware, updateOutboundTrunk);
router.delete('/sip/:id', authMiddleware, deleteTrunk);
export default router;
