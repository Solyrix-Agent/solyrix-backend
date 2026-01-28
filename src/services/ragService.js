import axios from 'axios';

const RAG_SERVICE_URL = process.env.RAG_SERVICE_URL || 'http://localhost:8000';

/**
 * Upload a file to the RAG service with metadata
 */
export async function uploadToRAG(fileBuffer, filename, documentId, userId) {
    try {
        const FormData = (await import('form-data')).default;
        const formData = new FormData();

        formData.append('files', fileBuffer, filename);
        formData.append('document_id', documentId);
        formData.append('user_id', userId);

        const response = await axios.post(`${RAG_SERVICE_URL}/upload`, formData, {
            headers: formData.getHeaders(),
            timeout: 30000,
        });

        return response.data;
    } catch (error) {
        console.error('Error uploading to RAG service:', error.message);
        throw new Error(`Failed to upload to RAG service: ${error.message}`);
    }
}

/**
 * Delete a document from the RAG service
 */
export async function deleteFromRAG(documentId) {
    try {
        const response = await axios.delete(`${RAG_SERVICE_URL}/documents/${documentId}`, {
            timeout: 10000,
        });

        return response.data;
    } catch (error) {
        console.error('Error deleting from RAG service:', error.message);
        throw new Error(`Failed to delete from RAG service: ${error.message}`);
    }
}

/**
 * Query the RAG service with optional document filtering
 */
export async function queryRAG(query, documentIds = null, userId = null, topK = 3) {
    try {
        const response = await axios.post(`${RAG_SERVICE_URL}/query`, {
            query,
            top_k: topK,
            document_ids: documentIds,
            user_id: userId,
        }, {
            timeout: 30000,
        });

        return response.data;
    } catch (error) {
        console.error('Error querying RAG service:', error.message);
        throw new Error(`Failed to query RAG service: ${error.message}`);
    }
}

/**
 * List documents in the RAG service
 */
export async function listRAGDocuments(userId = null) {
    try {
        const params = userId ? { user_id: userId } : {};
        const response = await axios.get(`${RAG_SERVICE_URL}/documents`, {
            params,
            timeout: 10000,
        });

        return response.data;
    } catch (error) {
        console.error('Error listing RAG documents:', error.message);
        throw new Error(`Failed to list RAG documents: ${error.message}`);
    }
}

/**
 * Check RAG service health
 */
export async function checkRAGHealth() {
    try {
        const response = await axios.get(`${RAG_SERVICE_URL}/health`, {
            timeout: 5000,
        });

        return response.data;
    } catch (error) {
        console.error('RAG service health check failed:', error.message);
        return { status: 'unavailable', error: error.message };
    }
}

/**
 * Get document content from RAG service
 */
export async function getDocumentContent(documentId) {
    try {
        const response = await axios.get(`${RAG_SERVICE_URL}/documents/${documentId}/content`, {
            timeout: 10000,
        });

        return response.data;
    } catch (error) {
        console.error('Error fetching document content:', error.message);
        throw new Error(`Failed to fetch document content: ${error.message}`);
    }
}
