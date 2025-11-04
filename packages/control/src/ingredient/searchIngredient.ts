import { EntityManager } from 'typeorm';
import { Ingredient, ingredientSchema } from '@emagrecer/storage';
import { z } from 'zod';
import { InvalidPageTokenError } from '../errors';
import { deserializeNextPageToken, serializeNextPageToken } from '../utils';

export type IngredientFilter = {
  query?: string | null;
  locale: 'en' | 'pt';
};

const nextPageTokenSchema = z
  .object({
    last_value: z.string(),
    last_id: z.string(),
  })
  .strict();
type NextPageToken = z.infer<typeof nextPageTokenSchema>;

export const ingredientSearchResultsSchema = z
  .object({
    ingredients: z.array(ingredientSchema),
    next_page_token: z.string().optional().nullish(),
  })
  .strict();

export type IngredientSearchResults = z.infer<
  typeof ingredientSearchResultsSchema
>;

/**
 * Searches for ingredients based on the provided filters, pagination settings, and sorting parameters.
 * Only returns ingredients that are marked as active.
 * @param {EntityManager} manager - The database entity manager used to build and execute the query.
 * @param {IngredientFilter} filters - An object containing search filters such as query text and locale.
 * @param {number} pageSize - The maximum number of ingredients to retrieve in one page.
 * @param {string|null} [pageToken] - An optional token for pagination, representing the starting point for the query.
 * @return {Promise<IngredientSearchResults>} Returns a promise that resolves to the search results, including the ingredients and the next page token if more results are available.
 */
export async function searchIngredient(
  manager: EntityManager,
  filters: IngredientFilter,
  pageSize: number,
  pageToken?: string | null,
): Promise<IngredientSearchResults> {
  let query = manager
    .createQueryBuilder()
    .select('ingredient')
    .from(Ingredient, 'ingredient')
    .where('is_active is true');

  let lastValueColumn: 'created_at' | 'rank';
  if (filters.query && filters.query.trim().length > 0) {
    const textSearchColumn =
      filters.locale === 'en' ? 'text_searchable_en' : 'text_searchable_pt';
    const languageConfig = filters.locale === 'en' ? 'english' : 'portuguese';
    query = query.andWhere(
      `${textSearchColumn} @@ plainto_tsquery(:language_config, :query)`,
    );
    query = query
      .setParameter('language_config', languageConfig)
      .setParameter('query', filters.query);
    lastValueColumn = 'rank';
    query.addSelect(
      `ts_rank(${textSearchColumn}, plainto_tsquery(:language_config, :query), 8) as rank`,
    );
    query = query.orderBy(`rank`, 'DESC').addOrderBy('id', 'ASC');
  } else {
    lastValueColumn = 'created_at';
    query = query.orderBy('created_at', 'DESC').addOrderBy('id', 'ASC');
  }
  if (pageToken != null) {
    const parsedToken = deserializeNextPageToken(
      pageToken,
      nextPageTokenSchema,
    );
    query = query
      .andWhere(`${lastValueColumn} < :last_value`, {
        last_value: parsedToken.last_value,
      })
      .andWhere(`id > :last_id`, {
        last_id: parsedToken.last_id,
      });
  }
  query = query.limit(pageSize + 1);
  const results = await query.getRawAndEntities();
  let nextPageToken: NextPageToken | null = null;
  if (results.entities.length > pageSize) {
    const lastEntity = results.raw[pageSize - 1];
    const lastValueColumnNameMapped =
      lastValueColumn === 'rank' ? 'rank' : `ingredient_${lastValueColumn}`;
    if (lastValueColumnNameMapped in lastEntity) {
      nextPageToken = {
        last_value: results.raw[pageSize - 1][
          lastValueColumnNameMapped
        ] as string,
        last_id: results.entities[pageSize - 1].id,
      };
    } else {
      throw new InvalidPageTokenError(
        `Invalid last_value: unable to map ${lastValueColumn}`,
      );
    }
  }

  return {
    ingredients: results.entities
      .slice(0, pageSize)
      .map((ingredient) => ingredient.serialize()),
    next_page_token:
      nextPageToken != null ? serializeNextPageToken(nextPageToken) : null,
  };
}
