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
import prisma from '../helper/prisma.js';
import { callLogMetadataSchema } from "../helper/schema.js";

const sipParticipantOptions = {
    participantIdentity: 'sip-participant',
    krispEnabled: true,
    waitUntilAnswered: true
};

export async function initiateCall(number, roomname, info, agentId = null, userTrunkId = null) {
    try {
        if (!number || !roomname) {
            throw new Error('Phone number and room name are required');
        }

        // Include agentId in room metadata if provided
        const roomMetadata = JSON.stringify({
            info,
            agentId: agentId || undefined  // Include agentId if provided
        });

        const room = await roomService.createRoom({
            name: roomname,
            emptyTimeout: 600,
            maxParticipants: 2,
            metadata: roomMetadata,
        });
        console.log('Room created with metadata:', room);

        const participant = await createSipCall(number, room.name, userTrunkId);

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

async function createSipCall(phoneNumber, roomName, userTrunkId = null) {
    try {
        // Use provided trunkId or fall back to environment variable
        const activeTrunkId = userTrunkId || trunkId;
        
        if (!activeTrunkId) {
            throw new Error('No SIP trunk ID provided or configured');
        }
        
        const participant = await sipClient.createSipParticipant(
            activeTrunkId,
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

export const getCallLogs = async (req, res) => {
    try {
        const callLogs = await prisma.callLogs.findMany({
            where: {
                userId: req.user.id
            },
            orderBy: {
                createdAt: 'desc',
            },
            select: {
                id: true,
                origin: true,
                destination: true,
                roomname: true,
                sipStatus: true,
                sipStatusCode: true,
                duration: true,
                metadata: true,
                createdAt: true,
            },
        });
        res.json(callLogs);
    } catch (error) {
        console.error('Error fetching call logs:', error);
        res.status(500).json({ error: 'Failed to fetch call logs' });
    }
};

export const createCallLog = async (destination, roomname, duration, metadata, userId, sipStatus = 'unknown', sipStatusCode = '') => {
    try {
        const callLog = await prisma.callLogs.create({
            data: {
                origin: "",
                destination: destination,
                roomname: roomname,
                sipStatus: sipStatus,
                sipStatusCode: sipStatusCode,
                duration: duration,
                metadata: callLogMetadataSchema.parse(metadata),
                transcript: {},
                report: {},
                analytics: {},
                userId: userId,
            },
        });
        return callLog;
    } catch (error) {
        console.error('Error creating call log', error);
        throw error;
    }
};

export const updateCallLogDuration = async (roomname, endTime) => {
    try {
        const findCallLog = await prisma.callLogs.findUnique({
            where: {
                roomname: roomname
            }
        });

        if (!findCallLog) {
            throw new Error('Call log not found');
        }
        const startTime = findCallLog.createdAt.getTime();
        const duration = (endTime - startTime) / 1000
        const updatedCallLog = await prisma.callLogs.update({
            where: {
                roomname: roomname
            },
            data: {
                duration: duration
            }
        });

        return updatedCallLog;
    } catch (error) {
        console.error('Error updating call log duration', error);
        throw error;
    }
}

export function extractSipStatusFromError(error) {
    // Prefer structured metadata when available (e.g., Twirp error metadata)
    const meta = error?.metadata || error?.response?.metadata || {};
    const metaCode = meta?.sip_status_code || meta?.sip_status_code || meta?.sip_status || null;
    if (metaCode) {
        // metaCode may be numeric string or status token
        const rawCode = String(meta?.sip_status_code || metaCode);
        const code = /^\d+$/.test(rawCode) ? Number(rawCode) : 0;
        const token = meta?.sip_status || (meta?.sip_status_code ? String(meta?.sip_status_code) : null) || '';
        const status = token ? `${code ? code : ''}${code && token ? ` (${token})` : token}`.trim() : 'failed';
        return { code: code || 0, status, token };
    }

    // Fallback: parse the message text
    const msg = error?.message || (error?.response?.data && (typeof error.response.data === 'string' ? error.response.data : error.response.data.message)) || '';
    const regex = /sip status:\s*(\d+)(?:\s*\(([^)]+)\))?/i;
    const m = regex.exec(msg);
    if (m) {
        const code = Number(m[1]);
        const token = m[2] || '';
        const status = token ? `${m[1]} (${token})` : m[1];
        return { code, status, token };
    }

    const codeMatch = msg.match(/\b(\d{3})\b/);
    if (codeMatch) return { code: Number(codeMatch[1]), status: codeMatch[1], token: '' };

    return { code: 0, status: 'failed', token: '' };
}

export function parseSipStatusFromResult(result) {
    const participant = result?.participant || {};
    const codeField = participant?.sipStatusCode || participant?.sip_status_code || participant?.sip_status || null;
    const code = codeField && /^\d+$/.test(String(codeField)) ? Number(codeField) : 0;
    const status = participant?.sipStatus || participant?.status || (participant?.sipCallId ? 'created' : 'initiated');
    return { code, status };
}

export const makeCallHelper = async (number, roomname, info, userId, agentId, trunkId = null) => {
    // agentId is now required
    if (!agentId) {
        throw new Error('agentId is required to make a call');
    }

    const metadata = {
        roomname: roomname,
        reportUrl: process.env.REPORT_URL + roomname + '.json',
        analyticsUrl: process.env.ANALYTICS_URL + roomname + '.json',
        recordingUrl: process.env.RECORDING_URL + roomname + '.ogg',
        transcriptUrl: process.env.TRANSCRIPT_URL + roomname + '.json'
    };

    // Validate agent exists
    try {
        const agent = await prisma.agents.findUnique({ where: { id: agentId } });
        if (!agent) {
            throw new Error(`Agent with ID ${agentId} not found`);
        }
    } catch (error) {
        console.error('Agent validation error:', error);
        throw new Error(`Invalid agent: ${error.message}`);
    }

    try {
        const result = await initiateCall(number, roomname, info, agentId, trunkId);
        const { code: successCode, status: successStatus } = parseSipStatusFromResult(result);
        await createCallLog(number, roomname, 0, metadata, userId, successStatus, successCode);
        return result;
    } catch (error) {
        console.error('Error in makeCallHelper:', error);
        const { code: failureCode, status: failureStatus } = extractSipStatusFromError(error);
        try {
            await createCallLog(number, roomname, 0, metadata, userId, failureStatus, failureCode);
        } catch (logError) {
            console.error('Error creating call log after failure:', logError);
        }
        throw error;
    }
};

export const makeCall = async (req, res) => {
    const { number, info, roomname, agentId, trunkId } = req.body;

    // Require agentId
    if (!agentId) {
        return res.status(400).json({
            error: 'agentId is required',
            message: 'You must specify an agentId to make a call'
        });
    }

    try {
        const result = await makeCallHelper(number, roomname, info, req.user.id, agentId, trunkId);
        res.json(result);
    } catch (error) {
        const { code: failureCode, status: failureStatus } = extractSipStatusFromError(error);
        res.status(500).json({
            error: 'Failed to initiate call',
            message: error.message,
            sipStatus: failureStatus,
            sipStatusCode: failureCode
        });
    }
};

export const updateCallLogData = async (req, res) => {
    try {
        const { roomname, transcript, report, analytics } = req.body;

        if (!roomname) {
            return res.status(400).json({ error: 'roomname is required' });
        }

        // Find the call log first to ensure it exists
        const existingLog = await prisma.callLogs.findUnique({
            where: { roomname }
        });

        if (!existingLog) {
            return res.status(404).json({ error: 'Call log not found' });
        }

        // Update the call log with new data
        const updatedCallLog = await prisma.callLogs.update({
            where: { roomname },
            data: {
                transcript: transcript || existingLog.transcript,
                report: report || existingLog.report,
                analytics: analytics || existingLog.analytics
            }
        });

        res.json({ 
            success: true, 
            message: 'Call log updated successfully',
            callLog: updatedCallLog 
        });
    } catch (error) {
        console.error('Error updating call log data:', error);
        res.status(500).json({ error: 'Failed to update call log data' });
    }
};