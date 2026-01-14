import {
    SipClient,
    RoomServiceClient,
} from 'livekit-server-sdk';
import dotenv from 'dotenv';
dotenv.config();

const livekitUrl = process.env.LIVEKIT_URL;
const apiKey = process.env.LIVEKIT_API_KEY;
const apiSecret = process.env.LIVEKIT_API_SECRET;

const sipClient = new SipClient(livekitUrl, apiKey, apiSecret);
const roomService = new RoomServiceClient(livekitUrl, apiKey, apiSecret);

const trunkId = process.env.SIP_TRUNK_ID;

const sipParticipantOptions = {
    participantIdentity: 'sip-participant',
    krispEnabled: true,
    waitUntilAnswered: true
};

export async function initiateCall(number, roomname, info) {
    try {
        if (!number || !roomname) {
            throw new Error('Phone number and room name are required');
        }

        const roomMetadata = JSON.stringify({ info });
        const room = await roomService.createRoom({
            name: roomname,
            emptyTimeout: 600,
            maxParticipants: 2,
            metadata: roomMetadata,
        });
        console.log('Room created with metadata:', room);

        const participant = await createSipCall(number, room.name);

        return {
            message: 'Call initiated successfully',
            roomName: room.name,
            participant,
        };
    } catch (error) {
        console.error(`Error initiating call to ${number}:`, error);
        throw error;
    }
}

async function createSipCall(phoneNumber, roomName) {
    try {
        const participant = await sipClient.createSipParticipant(
            trunkId,
            phoneNumber,
            roomName,
            sipParticipantOptions
        );
        console.log('SIP Participant created:', participant);
        return participant;
    } catch (error) {
        console.error('Error creating SIP participant:', error);
        throw error;
    }
}


export const makeCall = async (req, res) => {
    try {
        const { number, info, roomname } = req.body;
        const result = await initiateCall(number, roomname, info);
        const transcriptUrl = process.env.TRANSCRIPT_URL + roomname + '.json'
        const reportUrl = process.env.REPORT_URL + roomname + '.json'
        const analyticsUrl = process.env.ANALYTICS_URL + roomname + '.json'
        const recordingUrl = process.env.RECORDING_URL + roomname + '.ogg'
        res.json({ ...result, transcriptUrl, reportUrl, analyticsUrl, recordingUrl });
    } catch (error) {
        console.error('Error in makeCall:', error);
        res.status(500).json({
            error: 'Failed to initiate call',
            message: error.message
        });
    }
};