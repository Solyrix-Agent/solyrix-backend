import { WebhookReceiver } from 'livekit-server-sdk';
import dotenv from 'dotenv';
import { updateCallLogDuration } from './callController.js';
dotenv.config();

const apiKey = process.env.LIVEKIT_API_KEY;
const apiSecret = process.env.LIVEKIT_API_SECRET;

const webhookReceiver = new WebhookReceiver(apiKey, apiSecret);

export const handleWebhook = async (req, res) => {
    try {
        let body;
        if (Buffer.isBuffer(req.body)) {
            body = req.body.toString('utf8');
        } else if (typeof req.body === 'string') {
            body = req.body;
        } else if (typeof req.body === 'object') {
            body = JSON.stringify(req.body);
        } else {
            throw new Error('Unexpected body type: ' + typeof req.body);
        }

        const event = await webhookReceiver.receive(
            body,
            req.headers.authorization
        );

        switch (event.event) {
            case 'room_finished':
                await onRoomEnded(event);
                break;

            default:
                break;
        }

        res.status(200).send('OK');
    } catch (error) {
        console.error('Webhook error:', error);
        res.status(400).json({ error: 'Invalid webhook' });
    }
};

async function notifyFrontend(payload) {
    try {
        const frontendWebhookUrl = process.env.FRONTEND_WEBHOOK_URL;

        if (!frontendWebhookUrl) {
            return
        }
        const response = await fetch(frontendWebhookUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            console.error('Failed to notify frontend:', response.status);
        } else {
            console.log('Frontend notified successfully');
        }
    } catch (error) {
        console.error('Error notifying frontend:', error.message);
    }
}

async function onRoomEnded(event) {
    const room = event.room;
    const endTime = Date.now();
    const callLog = await updateCallLogDuration(room.name, endTime);
    console.log(`Room ended: ${room.name}`);

    await notifyFrontend({
        event: 'room_finished',
        room: {
            name: room.name,
            sid: room.sid
        },
        duration: callLog.duration
    });
} 