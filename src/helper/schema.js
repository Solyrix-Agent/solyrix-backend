import zod from "zod";

export const callLogMetadataSchema = zod.object({
    reportUrl: zod.string(),
    analyticsUrl: zod.string(),
    recordingUrl: zod.string(),
    transcriptUrl: zod.string(),
});