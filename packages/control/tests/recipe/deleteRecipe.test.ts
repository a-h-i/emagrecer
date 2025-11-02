import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DataSource } from 'typeorm';
import {
  createPgDataSource,
  DietPreference,
  ProfileRole,
  Recipe,
  UserEntity,
  UserProfile,
} from '@emagrecer/storage';
import { deleteRecipe, ForbiddenError } from '../../src';
import { faker } from '@faker-js/faker';

describe('deleteRecipe', () => {
  let source: DataSource;

  beforeAll(async () => {
    source = createPgDataSource(true);
    await source.initialize();
  });
  beforeEach(async () => {
    await source.manager.query(
      `
      truncate profile_role cascade;
      truncate recipe cascade;
      truncate "users" cascade;
      `,
    );
  });

  afterAll(async () => {
    await source.manager.query(
      `
      truncate profile_role cascade;
      truncate recipe cascade;
      truncate "users" cascade;
      `,
    );
    await source.destroy();
  });

  it('throws ForbiddenError when user is not admin', async () => {
    const user = source.manager.create(UserEntity, {
      name: faker.person.fullName(),
      email: faker.internet.email(),
    });
    await source.manager.save(user);
    const profile = source.manager.create(UserProfile, {
      user_id: user.id,
      diet_preference: DietPreference.OMNIVORE,
    });
    await source.manager.save(profile);

    const recipe = source.manager.create(Recipe, {
      title_en: faker.lorem.sentence(),
      title_pt: faker.lorem.sentence(),
      servings: 2,
      instructions_md_en: faker.lorem.paragraph(),
      instructions_md_pt: faker.lorem.paragraph(),
      kcal_per_serving: 100,
      protein_g_per_serving: 10,
      carbs_g_per_serving: 5,
      fat_g_per_serving: 2,
      description: faker.lorem.paragraph(),
      estimated_cook_time_s: 60 * 30,
    });
    await source.manager.save(recipe);

    await expect(
      deleteRecipe(source.manager, recipe.id, user.id),
    ).rejects.toThrowError(ForbiddenError);

    const stillThere = await source.manager.findOneBy(Recipe, {
      id: recipe.id,
    });
    expect(stillThere).not.toBeNull();
  });

  it('deletes recipe when user is admin', async () => {
    const adminUser = source.manager.create(UserEntity, {
      name: faker.person.fullName(),
      email: faker.internet.email(),
    });
    await source.manager.save(adminUser);

    const profile = source.manager.create(UserProfile, {
      user_id: adminUser.id,
      diet_preference: DietPreference.OMNIVORE,
    });
    await source.manager.save(profile);

    const role = source.manager.create(ProfileRole, {
      user_id: adminUser.id,
      is_admin: true,
    });
    await source.manager.save(role);

    const recipe = source.manager.create(Recipe, {
      title_en: faker.lorem.sentence(),
      title_pt: faker.lorem.sentence(),
      servings: 2,
      instructions_md_en: faker.lorem.paragraph(),
      instructions_md_pt: faker.lorem.paragraph(),
      kcal_per_serving: 100,
      protein_g_per_serving: 10,
      carbs_g_per_serving: 5,
      fat_g_per_serving: 2,
      description: faker.lorem.paragraph(),
      estimated_cook_time_s: 60 * 30,
    });
    await source.manager.save(recipe);

    await deleteRecipe(source.manager, recipe.id, adminUser.id);

    const deleted = await source.manager.findOneBy(Recipe, { id: recipe.id });
    expect(deleted).toBeNull();
  });
});
