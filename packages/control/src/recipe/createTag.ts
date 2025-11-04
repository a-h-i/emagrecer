import { EntityManager } from 'typeorm';
import { RecipeTag, RecipeTagSchemaType } from '@emagrecer/storage';
import { isAdmin } from '../profile';
import { ForbiddenError } from '../errors';

export async function createTag(
  manager: EntityManager,
  tag: RecipeTagSchemaType,
  userId: string,
) {
  const isAdminUser = await isAdmin(manager, userId);
  if (!isAdminUser) {
    throw new ForbiddenError('User is not an admin');
  }
  const tagEntity = manager.create(RecipeTag, tag);
  await manager.save(tagEntity);
  return tagEntity;
}
