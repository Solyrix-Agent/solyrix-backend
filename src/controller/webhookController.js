import { WebhookReceiver } from 'livekit-server-sdk';
import dotenv from 'dotenv';
dotenv.config();

const apiKey = process.env.LIVEKIT_API_KEY;
const apiSecret = process.env.LIVEKIT_API_SECRET;

const webhookReceiver = new WebhookReceiver(apiKey, apiSecret);

export const handleWebhook = async (req, res) => {
    try {
        let body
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

        res.status(200).send('success');
    } catch (error) {
        console.error('Webhook error:', error);
        res.status(400).json({ error: 'Invalid webhook' });
    }
};

async function onRoomEnded(event) {
    console.log("🍅🍅🍅🍅🍅🍅")
}
