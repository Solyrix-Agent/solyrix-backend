import { Router } from 'express';
import multer from 'multer';
import { makeCall } from '../controller/callController.js';
import { getCallLogs } from '../controller/callController.js';
import { createUser, getUser, login } from '../controller/userController.js';
import { uploadDocument, deleteDocument, listDocuments, queryDocuments, getDocumentContent } from '../controller/documentController.js';
import { authMiddleware } from '../middleware/middleware.js';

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
router.get('/getUser', authMiddleware, getUser);

router.post('/documents/upload', authMiddleware, upload.single('file'), uploadDocument);
router.delete('/documents/:id', authMiddleware, deleteDocument);
router.get('/documents', authMiddleware, listDocuments);
router.get('/documents/:id/content', authMiddleware, getDocumentContent);
router.post('/documents/query', authMiddleware, queryDocuments);


export default router;
