import { EntityManager } from 'typeorm';
import { ProfileRole } from '@emagrecer/storage';

export async function isAdmin(manager: EntityManager, userId: string) {
  return await manager.existsBy(ProfileRole, {
    user_id: userId,
    is_admin: true,
  });
}
