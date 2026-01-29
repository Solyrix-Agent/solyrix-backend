import prisma from '../helper/prisma.js';

export const getConfig = async (req, res) => {
    try {
        const config = await prisma.config.findFirst({
            orderBy: { updatedAt: 'desc' }
        });

        if (!config) {
            return res.status(404).json({ error: 'Configuration not found' });
        }

        res.json(config.metadata);
    } catch (error) {
        console.error('Error fetching config:', error);
        res.status(500).json({ error: 'Failed to fetch configuration' });
    }
};

export const updateConfig = async (req, res) => {
    try {
        const metadata = req.body;

        if (!metadata || Object.keys(metadata).length === 0) {
            return res.status(400).json({ error: 'Metadata is required' });
        }

        const existing = await prisma.config.findFirst();

        let config;
        if (existing) {
            config = await prisma.config.update({
                where: { id: existing.id },
                data: { metadata }
            });
        } else {
            config = await prisma.config.create({
                data: { metadata }
            });
        }

        res.json(config.metadata);
    } catch (error) {
        console.error('Error updating config:', error);
        res.status(500).json({ error: 'Failed to update configuration' });
    }
};
