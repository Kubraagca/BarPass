import { z } from 'zod';

export const encryptionTestSchema = z.object({
  companyId: z.string().trim().min(1, 'companyId is required.'),
  text: z.string().min(1, 'text is required.')
});

export type EncryptionTestInput = z.infer<typeof encryptionTestSchema>;
