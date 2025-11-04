import { EntityManager } from 'typeorm';
import { Recipe } from '@emagrecer/storage';
import { ForbiddenError } from '../errors';
import { isAdmin } from '../profile';

export async function deleteRecipe(
  manager: EntityManager,
  recipeId: string,
  userId: string,
) {
  const isAdminUser = await isAdmin(manager, userId);
  if (!isAdminUser) {
    throw new ForbiddenError('User is not an admin');
  }
  await manager.delete(Recipe, recipeId);
}
