import prisma from '../helper/prisma.js';
import { agentMetadataSchema } from '../helper/schema.js';


export const createAgent = async (req, res) => {
    try {
        const { name, metadata } = req.body;

        if (!name) {
            return res.status(400).json({ error: 'Agent name is required' });
        }
        let safeMetadata = {};
        if (metadata) {
            const result = agentMetadataSchema.safeParse(metadata);
            if (!result.success) {
                return res.status(400).json({ error: 'Invalid metadata format', details: result.error.errors });
            }
            safeMetadata = result.data;
        }

        const agent = await prisma.agents.create({
            data: {
                name,
                metadata: safeMetadata,
                userId: req.user.id,
            },
        });

        res.status(201).json(agent);
    } catch (error) {
        console.error('Error creating agent:', error);
        res.status(500).json({ error: 'Failed to create agent' });
    }
};

export const listAgents = async (req, res) => {
    try {
        const agents = await prisma.agents.findMany({
            where: {
                userId: req.user.id,
            },
            orderBy: { createdAt: 'desc' },
        });
        res.json(agents);
    } catch (error) {
        console.error('Error listing agents:', error);
        res.status(500).json({ error: 'Failed to list agents' });
    }
};


export const getAgent = async (req, res) => {
    try {
        const { id } = req.params;
        const agent = await prisma.agents.findFirst({ 
            where: { 
                id,
                userId: req.user.id 
            } 
        });

        if (!agent) {
            return res.status(404).json({ error: 'Agent not found' });
        }

        res.json(agent);
    } catch (error) {
        console.error('Error getting agent:', error);
        res.status(500).json({ error: 'Failed to get agent' });
    }
};


export const updateAgent = async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;

        const existing = await prisma.agents.findFirst({ 
            where: { 
                id,
                userId: req.user.id 
            } 
        });
        if (!existing) {
            return res.status(404).json({ error: 'Agent not found' });
        }

        if (updates.metadata) {
            const result = agentMetadataSchema.safeParse(updates.metadata);
            if (!result.success) {
                return res.status(400).json({ error: 'Invalid metadata format', details: result.error.errors });
            }
            updates.metadata = result.data;
        }

        const updatedAgent = await prisma.agents.update({
            where: { id },
            data: updates,
        });

        res.json(updatedAgent);
    } catch (error) {
        console.error('Error updating agent:', error);
        res.status(500).json({ error: 'Failed to update agent' });
    }
};

export const deleteAgent = async (req, res) => {
    try {
        const { id } = req.params;

        const existing = await prisma.agents.findFirst({ 
            where: { 
                id,
                userId: req.user.id 
            } 
        });
        if (!existing) {
            return res.status(404).json({ error: 'Agent not found' });
        }

        await prisma.agents.delete({ where: { id } });
        res.status(204).send();
    } catch (error) {
        console.error('Error deleting agent:', error);
        res.status(500).json({ error: 'Failed to delete agent' });
    }
};

export const getAgentConfig = async (req, res) => {
    try {
        const { id } = req.params;
        const agent = await prisma.agents.findUnique({ where: { id } });

        if (!agent) {
            return res.status(404).json({ error: 'Agent not found' });
        }

        res.json(agent.metadata || {});
    } catch (error) {
        console.error('Error getting agent config:', error);
        res.status(500).json({ error: 'Failed to get agent configuration' });
    }
};
