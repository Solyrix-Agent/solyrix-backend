import prisma from '../helper/prisma.js';
import client from '../helper/redis.js';
const BATCH_QUEUE = 'batch_queue';


export const createBatch = async (req, res) => {
    try {
        const {
            batchName,
            fromNumber,
            toNumbers,
            sendNow = true,
            scheduleType,
            scheduleAt,
            cron,
            timezone = 'UTC',
            allowedStart = '00:00',
            allowedEnd = '23:59',
            allowedWeekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            channelCount = 1,
            cost = 0,
            agentId,
            trunkId,
        } = req.body;

        if (!batchName || !fromNumber || !Array.isArray(toNumbers) || toNumbers.length === 0) {
            return res.status(400).json({ error: 'batchName, fromNumber and toNumbers[] are required' });
        }

        if (!agentId) {
            return res.status(400).json({ error: 'agentId is required' });
        }

        const batch = await prisma.batchCall.create({
            data: {
                batchName,
                callCount: toNumbers.length,
                fromNumber,
                toNumbers,
                status: sendNow ? 'pending' : 'scheduled',
                cost,
                channelCount,
                completionPercentage: 0,
                initiatedBy: req.user.id,
                sendNow,
                scheduleType,
                scheduleAt: scheduleAt ? new Date(scheduleAt) : null,
                cron,
                timezone,
                allowedStart,
                allowedEnd,
                allowedWeekdays,
                agentId,
                trunkId,
            },
        });

        res.status(201).json(batch);
    } catch (error) {
        console.error('Error creating batch:', error);
        res.status(500).json({ error: 'Failed to create batch' });
    }
};

export const listBatches = async (req, res) => {
    try {
        const batches = await prisma.batchCall.findMany({
            where: { initiatedBy: req.user.id },
            orderBy: { createdAt: 'desc' },
        });
        res.json(batches);
    } catch (error) {
        console.error('Error listing batches:', error);
        res.status(500).json({ error: 'Failed to list batches' });
    }
};

export const getBatch = async (req, res) => {
    try {
        const { id } = req.params;
        const batch = await prisma.batchCall.findUnique({ where: { id } });
        if (!batch || batch.initiatedBy !== req.user.id) return res.status(404).json({ error: 'Batch not found' });
        res.json(batch);
    } catch (error) {
        console.error('Error getting batch:', error);
        res.status(500).json({ error: 'Failed to get batch' });
    }
};

export const updateBatch = async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;
        const existing = await prisma.batchCall.findUnique({ where: { id } });
        if (!existing || existing.initiatedBy !== req.user.id) return res.status(404).json({ error: 'Batch not found' });
        const batch = await prisma.batchCall.update({ where: { id }, data: updates });
        res.json(batch);
    } catch (error) {
        console.error('Error updating batch:', error);
        res.status(500).json({ error: 'Failed to update batch' });
    }
};

export const deleteBatch = async (req, res) => {
    try {
        const { id } = req.params;
        const existing = await prisma.batchCall.findUnique({ where: { id } });
        if (!existing || existing.initiatedBy !== req.user.id) return res.status(404).json({ error: 'Batch not found' });
        await prisma.batchCall.delete({ where: { id } });
        res.status(204).send();
    } catch (error) {
        console.error('Error deleting batch:', error);
        res.status(500).json({ error: 'Failed to delete batch' });
    }
};

export const startBatch = async (req, res) => {
    try {
        const { id } = req.params;
        const existing = await prisma.batchCall.findUnique({ where: { id } });
        if (!existing || existing.initiatedBy !== req.user.id) return res.status(404).json({ error: 'Batch not found' });
        if (existing.status === 'processing') return res.status(400).json({ error: 'Batch already processing' });

        const updated = await prisma.batchCall.update({ where: { id }, data: { status: 'processing', startedAt: new Date() } });

        if (client.isOpen) {
            await client.lPush(BATCH_QUEUE, id);
            console.log(`Pushed batch ${id} to queue`);
        } else {
            console.error('Redis client not connected, cannot start batch processing');
        }

        res.json(updated);
    } catch (error) {
        console.error('Error starting batch:', error);
        res.status(500).json({ error: 'Failed to start batch' });
    }
};

export const stopBatch = async (req, res) => {
    try {
        const { id } = req.params;
        const existing = await prisma.batchCall.findUnique({ where: { id } });
        if (!existing || existing.initiatedBy !== req.user.id) return res.status(404).json({ error: 'Batch not found' });
        const updated = await prisma.batchCall.update({ where: { id }, data: { status: 'stopped', completedAt: new Date() } });
        res.json(updated);
    } catch (error) {
        console.error('Error stopping batch:', error);
        res.status(500).json({ error: 'Failed to stop batch' });
    }
};

export const getBatchStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const batch = await prisma.batchCall.findUnique({ where: { id } });
        if (!batch || batch.initiatedBy !== req.user.id) return res.status(404).json({ error: 'Batch not found' });
        res.json({ status: batch.status, completionPercentage: batch.completionPercentage, callCount: batch.callCount, startedAt: batch.startedAt, completedAt: batch.completedAt });
    } catch (error) {
        console.error('Error fetching batch status:', error);
        res.status(500).json({ error: 'Failed to fetch batch status' });
    }
};