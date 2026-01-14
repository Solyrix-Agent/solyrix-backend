import { WebhookReceiver } from 'livekit-server-sdk';
import dotenv from 'dotenv';
dotenv.config();

const apiKey = process.env.LIVEKIT_API_KEY;
const apiSecret = process.env.LIVEKIT_API_SECRET;

const webhookReceiver = new WebhookReceiver(apiKey, apiSecret);

export const handleWebhook = async (req, res) => {
    try {
        console.log('Webhook received:', {
            hasBody: !!req.body,
            bodyType: typeof req.body,
            isBuffer: Buffer.isBuffer(req.body),
            contentType: req.headers['content-type'],
            hasAuth: !!req.headers.authorization
        });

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

        const event = webhookReceiver.receive(
            body,
            req.headers.authorization
        );

        console.log('📨 Event type:', event.event);

        switch (event.event) {
            case 'room_finished':
                console.log('🍅Room ended:', event.room);
                await onRoomEnded(event);
                break;

            default:
                console.log('ℹ️ Unhandled event type:', event.event);
                break;
        }

        res.status(200).send('OK');
    } catch (error) {
        console.error('Webhook error:', error);
        res.status(400).json({ error: 'Invalid webhook' });
    }
};

async function onRoomEnded(event) {
    const room = event.room;
    console.log('Room ended:', room);
}
