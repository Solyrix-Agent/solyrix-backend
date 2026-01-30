import zod from "zod";

export const callLogMetadataSchema = zod.object({
    reportUrl: zod.string(),
    analyticsUrl: zod.string(),
    recordingUrl: zod.string(),
    transcriptUrl: zod.string(),
});

export const agentMetadataSchema = zod.object({
    global: zod.object({
        instructions: zod.string().optional(),
        system_instruction: zod.string().optional(),
    }).optional(),
    greet: zod.object({
        status: zod.boolean().optional(),
        allow_interruptions: zod.boolean().optional(),
        type: zod.string().optional(),
        text: zod.string().optional(),
    }).optional(),
    voice: zod.object({
        id: zod.string().optional(),
    }).optional(),
    emotions: zod.array(zod.string()).optional(),
    tone: zod.array(zod.string()).optional(),
    effects: zod.array(zod.string()).optional(),
    language: zod.object({
        id: zod.string().optional(),
    }).optional(),
    ambience: zod.object({
        id: zod.string().optional(),
    }).optional(),
    knowledgebase: zod.object({
        id: zod.string().optional(),
        topk: zod.number().optional(),
    }).optional(),
    idleuser: zod.object({
        nudge: zod.number().optional(),
        nudge_interval: zod.number().optional(),
        nudge_text: zod.string().optional(),
    }).optional(),
    tools: zod.array(zod.string()).optional(),
}).passthrough();