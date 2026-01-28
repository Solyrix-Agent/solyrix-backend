import prisma from '../helper/prisma.js';
import crypto from 'crypto';
import bcrypt from 'bcrypt';

export const createUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;
        const hashedPassword = await bcrypt.hash(password, 10);
        const token = crypto.randomBytes(16).toString('hex');
        const user = await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword,
                token
            }
        });
        res.status(201).json(user);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to create user' });
    }
}

export const getUser = async (req, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: {
                id: req.user.id
            }
        });
        res.status(200).json(user);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to get user' });
    }
}

export const updateUser = async (req, res) => {
    try {
        const user = await prisma.user.update({
            where: {
                id: req.user.id
            },
            data: {
                name: req.body.name,
                email: req.body.email
            }
        });
        res.status(200).json(user);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to update user' });
    }
}

export const login = async (req, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: {
                email: req.body.email
            },
            select: {
                id: true,
                name: true,
                email: true,
                token: true,
                password: true
            }
        });
        if (!user) {
            return res.status(401).json({ error: 'User not found' });
        }
        const isPasswordValid = await bcrypt.compare(req.body.password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({ error: 'Invalid password' });
        }
        return res.status(200).json(user);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to login' });
    }
}