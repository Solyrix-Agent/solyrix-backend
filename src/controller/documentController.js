import prisma from '../helper/prisma.js';
import crypto from 'crypto';
import { uploadToRAG, deleteFromRAG, queryRAG, listRAGDocuments, getDocumentContent as getRAGContent } from '../services/ragService.js';

export const uploadDocument = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const { originalname, mimetype, size, buffer } = req.file;

        const allowedTypes = ['application/pdf', 'text/plain'];
        if (!allowedTypes.includes(mimetype)) {
            return res.status(400).json({
                error: 'Invalid file type. Only PDF and TXT files are allowed.'
            });
        }


        const documentId = crypto.randomBytes(16).toString('hex');

        const fileType = mimetype === 'application/pdf' ? 'pdf' : 'txt';
        const filename = `${documentId}.${fileType}`;


        await uploadToRAG(buffer, filename, documentId, req.user.id);

        const document = await prisma.document.create({
            data: {
                documentId,
                filename,
                originalName: originalname,
                fileType,
                fileSize: size,
                userId: req.user.id,
            },
        });

        res.status(201).json({
            success: true,
            document: {
                id: document.id,
                documentId: document.documentId,
                originalName: document.originalName,
                fileType: document.fileType,
                fileSize: document.fileSize,
                uploadedAt: document.uploadedAt,
            },
        });
    } catch (error) {
        console.error('Error uploading document:', error);
        res.status(500).json({
            error: 'Failed to upload document',
            message: error.message
        });
    }
};

export const deleteDocument = async (req, res) => {
    try {
        const { id } = req.params;
        const document = await prisma.document.findUnique({
            where: { id },
        });

        if (!document) {
            return res.status(404).json({ error: 'Document not found' });
        }
        if (document.userId !== req.user.id) {
            return res.status(403).json({ error: 'Forbidden: You do not own this document' });
        }
        await deleteFromRAG(document.documentId);

        await prisma.document.delete({
            where: { id },
        });

        res.json({
            success: true,
            message: 'Document deleted successfully',
        });
    } catch (error) {
        console.error('Error deleting document:', error);
        res.status(500).json({
            error: 'Failed to delete document',
            message: error.message
        });
    }
};

export const listDocuments = async (req, res) => {
    try {
        const documents = await prisma.document.findMany({
            where: {
                userId: req.user.id,
            },
            orderBy: {
                uploadedAt: 'desc',
            },
            select: {
                id: true,
                documentId: true,
                originalName: true,
                fileType: true,
                fileSize: true,
                uploadedAt: true,
            },
        });

        res.json({
            success: true,
            documents,
            count: documents.length,
        });
    } catch (error) {
        console.error('Error listing documents:', error);
        res.status(500).json({
            error: 'Failed to list documents',
            message: error.message
        });
    }
};

export const queryDocuments = async (req, res) => {
    try {
        const { query, documentIds, topK = 3 } = req.body;

        if (!query) {
            return res.status(400).json({ error: 'Query is required' });
        }

        if (documentIds && documentIds.length > 0) {
            const documents = await prisma.document.findMany({
                where: {
                    documentId: { in: documentIds },
                    userId: req.user.id,
                },
            });

            if (documents.length !== documentIds.length) {
                return res.status(403).json({
                    error: 'Some documents not found or you do not have access'
                });
            }
        }

        const result = await queryRAG(query, documentIds, req.user.id, topK);

        res.json({
            success: true,
            ...result,
        });
    } catch (error) {
        console.error('Error querying documents:', error);
        res.status(500).json({
            error: 'Failed to query documents',
            message: error.message
        });
    }
};

export const getDocumentContent = async (req, res) => {
    try {
        const { id } = req.params;

        const document = await prisma.document.findUnique({
            where: { id },
        });

        if (!document) {
            return res.status(404).json({ error: 'Document not found' });
        }

        if (document.userId !== req.user.id) {
            return res.status(403).json({ error: 'Forbidden: You do not own this document' });
        }

        const result = await getRAGContent(document.documentId);

        res.json({
            success: true,
            content: result.content,
        });
    } catch (error) {
        console.error('Error getting document content:', error);
        res.status(500).json({
            error: 'Failed to get document content',
            message: error.message
        });
    }
};
