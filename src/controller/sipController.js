import { SipClient } from 'livekit-server-sdk';
import dotenv from 'dotenv';
dotenv.config();

const livekitUrl = process.env.LIVEKIT_URL;
const apiKey = process.env.LIVEKIT_API_KEY;
const apiSecret = process.env.LIVEKIT_API_SECRET;

const sipClient = new SipClient(livekitUrl, apiKey, apiSecret);

import prisma from '../helper/prisma.js';

export const createInboundTrunk = async (req, res) => {
    try {
        const { name, numbers, allowed_addresses, allowed_numbers } = req.body;

        if (!numbers || !Array.isArray(numbers) || numbers.length === 0) {
            return res.status(400).json({ error: 'At least one number is required' });
        }

        const trunk = await sipClient.createSipInboundTrunk(name, numbers, {
            allowed_addresses,
            allowed_numbers
        });

        // Save to database
        await prisma.sipTrunk.create({
            data: {
                trunkId: trunk.sipTrunkId,
                type: 'inbound',
                name: name || 'Unnamed Trunk',
                numbers: numbers,
                metadata: trunk, // Store full response as metadata
                userId: req.user.id
            }
        });

        res.status(201).json(trunk);
    } catch (error) {
        console.error('Error creating inbound SIP trunk:', error);
        res.status(500).json({ error: 'Failed to create inbound SIP trunk', details: error.message });
    }
};

export const createOutboundTrunk = async (req, res) => {
    try {
        const { name, address, numbers, auth_username, auth_password } = req.body;

        if (!address) {
            return res.status(400).json({ error: 'Address is required' });
        }
        if (!numbers || !Array.isArray(numbers) || numbers.length === 0) {
            return res.status(400).json({ error: 'At least one number is required' });
        }

        const trunk = await sipClient.createSipOutboundTrunk(name, address, numbers, {
            auth_username,
            auth_password
        });

        // Save to database
        await prisma.sipTrunk.create({
            data: {
                trunkId: trunk.sipTrunkId,
                type: 'outbound',
                name: name || 'Unnamed Trunk',
                numbers: numbers,
                metadata: trunk,
                userId: req.user.id
            }
        });

        res.status(201).json(trunk);
    } catch (error) {
        console.error('Error creating outbound SIP trunk:', error);
        res.status(500).json({ error: 'Failed to create outbound SIP trunk', details: error.message });
    }
};

export const updateInboundTrunk = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, numbers, allowed_addresses, allowed_numbers } = req.body;

        // Find existing trunk
        const existingTrunk = await prisma.sipTrunk.findFirst({
            where: {
                userId: req.user.id,
                type: 'inbound',
                OR: [
                    { id: id },
                    { trunkId: id }
                ]
            }
        });

        if (!existingTrunk) {
            return res.status(404).json({ error: 'Trunk not found' });
        }

        if (!numbers || !Array.isArray(numbers) || numbers.length === 0) {
            return res.status(400).json({ error: 'At least one number is required' });
        }

        // Delete old trunk from LiveKit
        try {
            await sipClient.deleteSipTrunk(existingTrunk.trunkId);
        } catch (lkError) {
            console.warn(`Could not delete old trunk from LiveKit: ${lkError.message}`);
        }

        // Create new trunk in LiveKit with updated parameters
        const newTrunk = await sipClient.createSipInboundTrunk(
            name || existingTrunk.name,
            numbers,
            {
                allowed_addresses,
                allowed_numbers
            }
        );

        // Update database record
        const updatedTrunk = await prisma.sipTrunk.update({
            where: { id: existingTrunk.id },
            data: {
                trunkId: newTrunk.sipTrunkId,
                name: name || existingTrunk.name,
                numbers: numbers,
                metadata: newTrunk
            }
        });

        res.json(updatedTrunk);
    } catch (error) {
        console.error('Error updating inbound SIP trunk:', error);
        res.status(500).json({ error: 'Failed to update inbound SIP trunk', details: error.message });
    }
};

export const listInboundTrunks = async (req, res) => {
    try {
        const trunks = await prisma.sipTrunk.findMany({
            where: {
                userId: req.user.id,
                type: 'inbound'
            },
            orderBy: {
                createdAt: 'desc'
            }
        });
        res.json(trunks);
    } catch (error) {
        console.error('Error listing inbound SIP trunks:', error);
        res.status(500).json({ error: 'Failed to list inbound SIP trunks', details: error.message });
    }
};

export const updateOutboundTrunk = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, address, numbers, auth_username, auth_password } = req.body;

        // Find existing trunk
        const existingTrunk = await prisma.sipTrunk.findFirst({
            where: {
                userId: req.user.id,
                type: 'outbound',
                OR: [
                    { id: id },
                    { trunkId: id }
                ]
            }
        });

        if (!existingTrunk) {
            return res.status(404).json({ error: 'Trunk not found' });
        }

        if (!address) {
            return res.status(400).json({ error: 'Address is required' });
        }
        if (!numbers || !Array.isArray(numbers) || numbers.length === 0) {
            return res.status(400).json({ error: 'At least one number is required' });
        }

        // Delete old trunk from LiveKit
        try {
            await sipClient.deleteSipTrunk(existingTrunk.trunkId);
        } catch (lkError) {
            console.warn(`Could not delete old trunk from LiveKit: ${lkError.message}`);
        }

        // Create new trunk in LiveKit with updated parameters
        const newTrunk = await sipClient.createSipOutboundTrunk(
            name || existingTrunk.name,
            address,
            numbers,
            {
                auth_username,
                auth_password
            }
        );

        // Update database record
        const updatedTrunk = await prisma.sipTrunk.update({
            where: { id: existingTrunk.id },
            data: {
                trunkId: newTrunk.sipTrunkId,
                name: name || existingTrunk.name,
                numbers: numbers,
                metadata: newTrunk
            }
        });

        res.json(updatedTrunk);
    } catch (error) {
        console.error('Error updating outbound SIP trunk:', error);
        res.status(500).json({ error: 'Failed to update outbound SIP trunk', details: error.message });
    }
};

export const listOutboundTrunks = async (req, res) => {
    try {
        const trunks = await prisma.sipTrunk.findMany({
            where: {
                userId: req.user.id,
                type: 'outbound'
            },
            orderBy: {
                createdAt: 'desc'
            }
        });
        res.json(trunks);
    } catch (error) {
        console.error('Error listing outbound SIP trunks:', error);
        res.status(500).json({ error: 'Failed to list outbound SIP trunks', details: error.message });
    }
};

export const deleteTrunk = async (req, res) => {
    try {
        const { id } = req.params;
        if (!id) {
            return res.status(400).json({ error: 'Trunk ID is required' });
        }

        const trunk = await prisma.sipTrunk.findFirst({
            where: {
                userId: req.user.id,
                OR: [
                    { id: id },
                    { trunkId: id }
                ]
            }
        });

        if (!trunk) {
            return res.status(404).json({ error: 'Trunk not found' });
        }

        // Delete from LiveKit
        try {
            await sipClient.deleteSipTrunk(trunk.trunkId);
        } catch (lkError) {
            console.warn(`Could not delete from LiveKit (maybe already deleted): ${lkError.message}`);
        }

        // Delete from DB
        await prisma.sipTrunk.delete({
            where: {
                id: trunk.id
            }
        });

        res.status(204).send();
    } catch (error) {
        console.error('Error deleting SIP trunk:', error);
        res.status(500).json({ error: 'Failed to delete SIP trunk', details: error.message });
    }
};
