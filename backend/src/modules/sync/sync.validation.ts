import { z } from 'zod';

export const syncQuerySchema = z.object({
  since: z.string().datetime().optional()
});

export type SyncQuery = z.infer<typeof syncQuerySchema>;
