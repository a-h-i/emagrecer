import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DataSource } from 'typeorm';
import {
  createPgDataSource,
  DietPreference,
  ProfileRole,
  RecipeTag,
  UserEntity,
  UserProfile,
} from '@emagrecer/storage';
import { createTag, ForbiddenError } from '../../src';
import { faker } from '@faker-js/faker';

describe('createTag', () => {
  let source: DataSource;

  beforeAll(async () => {
    source = createPgDataSource(true);
    await source.initialize();
  });
  beforeEach(async () => {
    await source.manager.query(
      `
      truncate recipe_tag cascade;
      truncate profile_role cascade;
      truncate "users" cascade;
      `,
    );
  });

  afterAll(async () => {
    await source.manager.query(
      `
      truncate recipe_tag cascade;
      truncate profile_role cascade;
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

    await expect(
      createTag(
        source.manager,
        {
          slug: 'low-carb',
          slug_en: 'low-carb',
          slug_pt: 'baixo-carbo',
        },
        user.id,
      ),
    ).rejects.throws(ForbiddenError);

    const saved = await source.manager.findOneBy(RecipeTag, {
      slug: 'low-carb',
    });
    expect(saved).toBeNull();
  });

  it('creates a tag when user is admin', async () => {
    const admin = source.manager.create(UserEntity, {
      name: faker.person.fullName(),
      email: faker.internet.email(),
    });
    await source.manager.save(admin);

    await source.manager.save(
      source.manager.create(UserProfile, {
        user_id: admin.id,
        diet_preference: DietPreference.OMNIVORE,
      }),
    );
    await source.manager.save(
      source.manager.create(ProfileRole, {
        user_id: admin.id,
        is_admin: true,
      }),
    );

    const tagInput = {
      slug: 'vegetarian',
      slug_en: 'vegetarian',
      slug_pt: 'vegetariano',
    };

    const created = await createTag(source.manager, tagInput, admin.id);
    expect(created.slug).toBe(tagInput.slug);

    const reloaded = await source.manager.findOneBy(RecipeTag, {
      slug: tagInput.slug,
    });
    expect(reloaded).not.toBeNull();
    expect(reloaded!.slug_en).toBe(tagInput.slug_en);
    expect(reloaded!.slug_pt).toBe(tagInput.slug_pt);
  });
});
