import { WebhookReceiver } from 'livekit-server-sdk';
import dotenv from 'dotenv';
dotenv.config();

const apiKey = process.env.LIVEKIT_API_KEY;
const apiSecret = process.env.LIVEKIT_API_SECRET;

const webhookReceiver = new WebhookReceiver(apiKey, apiSecret);

export const handleWebhook = async (req, res) => {
    try {
        // Debug logging
        console.log('Webhook received:', {
            hasBody: !!req.body,
            bodyType: typeof req.body,
            isBuffer: Buffer.isBuffer(req.body),
            contentType: req.headers['content-type'],
            hasAuth: !!req.headers.authorization
        });

        // Get body as string - handle both Buffer and already-parsed cases
        let body;
        if (Buffer.isBuffer(req.body)) {
            body = req.body.toString('utf8');
        } else if (typeof req.body === 'string') {
            body = req.body;
        } else if (typeof req.body === 'object') {
            // Body was already parsed as JSON
            body = JSON.stringify(req.body);
        } else {
            throw new Error('Unexpected body type: ' + typeof req.body);
        }

        const event = webhookReceiver.receive(
            body,
            req.headers.authorization
        );

        switch (event.event) {
            case 'room_finished':
                console.log('Room ended:', event.room);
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

async function onRoomEnded(event) {
    const room = event.room;
    console.log('Room ended:', room);
}
