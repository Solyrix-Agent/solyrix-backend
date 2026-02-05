import { connectRedis } from '../helper/redis.js';
import prisma from '../helper/prisma.js';
import { makeCallHelper } from '../controller/callController.js';
import cron from 'node-cron';

const BATCH_QUEUE = 'batch_queue';

async function processBatch(batchId) {
    console.log(`Processing batch: ${batchId}`);
    try {
        const batch = await prisma.batchCall.findUnique({
            where: { id: batchId }
        });

        if (!batch) {
            console.error(`Batch ${batchId} not found`);
            return;
        }

        const { toNumbers, fromNumber, batchName, channelCount, agentId, trunkId } = batch;

        // Validate agentId is provided
        if (!agentId) {
            console.error(`Batch ${batchId} has no agentId, marking as failed`);
            await prisma.batchCall.update({
                where: { id: batchId },
                data: { status: 'failed' }
            });
            return;
        }

        let processedCount = 0;
        let successCount = 0;

        await prisma.batchCall.update({
            where: { id: batchId },
            data: { status: 'processing', startedAt: new Date() }
        });

        for (const number of toNumbers) {

            const roomname = `${batchName}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

            try {
                await makeCallHelper(number, roomname, { batchId }, batch.initiatedBy, agentId, trunkId);
                successCount++;
            } catch (error) {
                console.error(`Failed to initiate call to ${number} for batch ${batchId}:`, error);
            }

            processedCount++;
            const progress = (processedCount / toNumbers.length) * 100;

            if (processedCount % 5 === 0 || processedCount === toNumbers.length) {
                await prisma.batchCall.update({
                    where: { id: batchId },
                    data: { completionPercentage: progress }
                });
            }
        }

        await prisma.batchCall.update({
            where: { id: batchId },
            data: {
                status: 'completed',
                completedAt: new Date(),
                completionPercentage: 100
            }
        });

        console.log(`Batch ${batchId} completed. Success: ${successCount}/${toNumbers.length}`);

    } catch (error) {
        console.error(`Error processing batch ${batchId}:`, error);
        await prisma.batchCall.update({
            where: { id: batchId },
            data: { status: 'failed' }
        });
    }
}

async function startScheduler() {
    console.log('Batch Scheduler started');
    cron.schedule('* * * * *', async () => {
        try {
            const now = new Date();
            const pendingBatches = await prisma.batchCall.findMany({
                where: {
                    status: 'scheduled',
                    scheduleAt: {
                        lte: now
                    }
                }
            });

            if (pendingBatches.length > 0) {
                console.log(`Found ${pendingBatches.length} scheduled batches to process`);
                const client = await connectRedis();

                for (const batch of pendingBatches) {
                    console.log(`Triggering scheduled batch: ${batch.id}`);

                    await prisma.batchCall.update({
                        where: { id: batch.id },
                        data: { status: 'pending' }
                    });

                    if (client.isOpen) {
                        await client.lPush(BATCH_QUEUE, batch.id);
                        console.log(`Pushed scheduled batch ${batch.id} to queue`);
                    }
                }
            }
        } catch (error) {
            console.error('Scheduler error:', error);
        }
    });
}

export async function startWorker() {
    startScheduler();

    const client = await connectRedis();
    const blockingClient = client.duplicate();
    await blockingClient.connect();

    console.log('Batch worker started, waiting for jobs...');

    while (true) {
        try {
            const result = await blockingClient.brPop(BATCH_QUEUE, 0);
            if (result) {
                const batchId = result.element;
                await processBatch(batchId);
            }
        } catch (error) {
            console.error('Worker error:', error);
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
    }
}

if (process.argv[1] === import.meta.url.slice(7)) {
    startWorker();
}
