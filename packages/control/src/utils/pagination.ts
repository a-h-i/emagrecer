import { z } from 'zod';
import { InvalidPageTokenError } from '../errors';

export function serializeNextPageToken<T>(token: T): string {
  const json = JSON.stringify(token);
  const buffer = Buffer.from(json, 'utf-8');
  return buffer.toString('base64url');
}

export function deserializeNextPageToken<T extends z.ZodSchema>(
  token: string,
  schema: T,
): z.infer<T> {
  const buffer = Buffer.from(token, 'base64url');
  const json = buffer.toString('utf-8');
  const parsed = JSON.parse(json);
  const validated = schema.safeParse(parsed);
  if (!validated.success) {
    throw new InvalidPageTokenError(
      JSON.stringify(z.treeifyError(validated.error)),
    );
  }
  return validated.data;
}
