import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DataSource } from 'typeorm';
import {
  Aisle,
  Ingredient,
  UnitEnum,
  createPgDataSource,
} from '@emagrecer/storage';
import { searchIngredient } from '../../src';
import { faker } from '@faker-js/faker';

describe('searchIngredient', () => {
  let source: DataSource;

  beforeAll(async () => {
    source = createPgDataSource(true);
    await source.initialize();
  });

  beforeEach(async () => {
    await source.manager.query(
      `
      truncate ingredient cascade;
      truncate aisle cascade;
      `,
    );
  });

  afterAll(async () => {
    await source.manager.query(
      `
      truncate ingredient cascade;
      truncate aisle cascade;
      `,
    );
    await source.destroy();
  });

  it('returns only active ingredients ordered by created_at when no query is provided', async () => {
    const aisle = await source.manager.save(
      source.manager.create(Aisle, {
        slug: 'aisle-1',
        name_en: 'Aisle 1',
        name_pt: 'Aisla 1',
        description_en: 'Aisle 1 description',
        description_pt: 'Descripción de la aisla 1',
        icon_key: 'uid1',
        is_active: true,
      }),
    );

    const inactive = source.manager.create(Ingredient, {
      name_en: 'Inactive Flour',
      name_pt: 'Farinha Inativa',
      aisle_slug: aisle.slug,
      unit_base: UnitEnum.GRAM,
      allergens: [],
      is_active: false,
      nutrition_per_100g: { kcal: 10, carbs_g: 1, fat_g: 1, protein_g: 1 },
    });
    const olderActive = source.manager.create(Ingredient, {
      name_en: 'Old Salt',
      name_pt: 'Sal Antigo',
      aisle_slug: aisle.slug,
      unit_base: UnitEnum.GRAM,
      allergens: [],
      is_active: true,
      nutrition_per_100g: { kcal: 1, carbs_g: 0, fat_g: 0, protein_g: 0 },
    });
    const newerActive = source.manager.create(Ingredient, {
      name_en: 'New Pepper',
      name_pt: 'Pimenta Nova',
      aisle_slug: aisle.slug,
      unit_base: UnitEnum.GRAM,
      allergens: [],
      is_active: true,
      nutrition_per_100g: { kcal: 2, carbs_g: 0, fat_g: 0, protein_g: 0 },
    });
    await source.manager.save([inactive, olderActive]);
    // small delay to ensure created_at ordering
    await new Promise((r) => setTimeout(r, 15));
    await source.manager.save(newerActive);

    const res = await searchIngredient(
      source.manager,
      { locale: 'en' },
      10,
      null,
    );

    expect(res.next_page_token ?? null).toBeNull();
    expect(res.ingredients.map((i) => i.name_en)).toEqual([
      'New Pepper',
      'Old Salt',
    ]);
  });

  it('filters by full-text query in English', async () => {
    const aisle = await source.manager.save(
      source.manager.create(Aisle, {
        slug: 'aisle-2',
        name_en: 'Aisle 2',
        name_pt: 'Aisla 2',
        description_en: 'Aisle 2 description',
        description_pt: 'Descripción de la aisla 2',
        icon_key: 'uid2',
        is_active: true,
      }),
    );

    const match1 = source.manager.create(Ingredient, {
      name_en: 'Fresh Basil Leaves',
      name_pt: 'Folhas de Manjericão Fresco',
      aisle_slug: aisle.slug,
      unit_base: UnitEnum.GRAM,
      allergens: [],
      is_active: true,
      nutrition_per_100g: { kcal: 3, carbs_g: 1, fat_g: 0, protein_g: 0 },
    });
    const match2 = source.manager.create(Ingredient, {
      name_en: 'Dried Basil',
      name_pt: 'Manjericão Seco',
      aisle_slug: aisle.slug,
      unit_base: UnitEnum.GRAM,
      allergens: [],
      is_active: true,
      nutrition_per_100g: { kcal: 3, carbs_g: 1, fat_g: 0, protein_g: 0 },
    });
    const nonMatch = source.manager.create(Ingredient, {
      name_en: 'Tomato Puree',
      name_pt: 'Purê de Tomate',
      aisle_slug: aisle.slug,
      unit_base: UnitEnum.GRAM,
      allergens: [],
      is_active: true,
      nutrition_per_100g: { kcal: 3, carbs_g: 1, fat_g: 0, protein_g: 0 },
    });
    await source.manager.save([match1, match2, nonMatch]);

    const res = await searchIngredient(
      source.manager,
      { locale: 'en', query: 'basil' },
      10,
      null,
    );

    const names = res.ingredients.map((i) => i.name_en);
    expect(names).toContain('Fresh Basil Leaves');
    expect(names).toContain('Dried Basil');
    expect(names).not.toContain('Tomato Puree');
  });

  it('filters by full-text query in Portuguese', async () => {
    const aisle = await source.manager.save(
      source.manager.create(Aisle, {
        slug: 'aisle-3',
        name_en: 'Aisle 3',
        name_pt: 'Aisla 3',
        description_en: 'Aisle 3 description',
        description_pt: 'Descripción de la aisla 3',
        icon_key: 'uid3',
        is_active: true,
      }),
    );

    const ptMatch = source.manager.create(Ingredient, {
      name_en: 'Sugar',
      name_pt: 'Açúcar Mascavo',
      aisle_slug: aisle.slug,
      unit_base: UnitEnum.GRAM,
      allergens: [],
      is_active: true,
      nutrition_per_100g: { kcal: 4, carbs_g: 1, fat_g: 0, protein_g: 0 },
    });
    const ptNonMatch = source.manager.create(Ingredient, {
      name_en: 'Salt',
      name_pt: 'Sal',
      aisle_slug: aisle.slug,
      unit_base: UnitEnum.GRAM,
      allergens: [],
      is_active: true,
      nutrition_per_100g: { kcal: 0, carbs_g: 0, fat_g: 0, protein_g: 0 },
    });
    await source.manager.save([ptMatch, ptNonMatch]);

    const res = await searchIngredient(
      source.manager,
      { locale: 'pt', query: 'açúcar' },
      10,
      null,
    );

    const namesPT = res.ingredients.map((i) => i.name_pt.toLowerCase());
    expect(namesPT.some((n) => n.includes('açúcar'))).toBe(true);
    expect(namesPT).not.toContain('sal');
  });

  it('supports pagination via next_page_token', async () => {
    const aisle = await source.manager.save(
      source.manager.create(Aisle, {
        slug: 'aisle-4',
        name_en: 'Aisle 4',
        name_pt: 'Aisla 4',
        description_en: 'Aisle 4 description',
        description_pt: 'Descripción de la aisla 4',
        icon_key: 'uid4',
        is_active: true,
      }),
    );

    // Create several records to paginate
    const created: Ingredient[] = [];
    for (let i = 0; i < 5; i++) {
      const ing = source.manager.create(Ingredient, {
        name_en: `Paginated Item ${i}`,
        name_pt: `Item Paginado ${i}`,
        aisle_slug: aisle.slug,
        unit_base: UnitEnum.GRAM,
        allergens: [],
        is_active: true,
        nutrition_per_100g: { kcal: i + 1, carbs_g: 0, fat_g: 0, protein_g: 0 },
      });
      // spread creation slightly for created_at ordering
      await source.manager.save(ing);
      await new Promise((r) => setTimeout(r, 10));
      created.push(ing);
    }

    const pageSize = 2;
    const page1 = await searchIngredient(
      source.manager,
      { locale: 'en' },
      pageSize,
      null,
    );
    expect(page1.ingredients.length).toBe(pageSize);
    expect(page1.next_page_token).toBeTruthy();

    const page2 = await searchIngredient(
      source.manager,
      { locale: 'en' },
      pageSize,
      page1.next_page_token!,
    );
    expect(page2.ingredients.length).toBe(pageSize);
    expect(page2.next_page_token).toBeTruthy();

    const page3 = await searchIngredient(
      source.manager,
      { locale: 'en' },
      pageSize,
      page2.next_page_token!,
    );
    // remaining items should be <= pageSize and no further token
    expect(page3.ingredients.length).toBeLessThanOrEqual(pageSize);
    expect(page3.next_page_token ?? null).toBeNull();
  });
});
