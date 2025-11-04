import { z } from 'zod';
import { RecipeSort, searchRecipe } from '@emagrecer/control';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { getDS } from '@/lib/getDS';

export const recipeSearchQuerySchema = z
  .object({
    query: z.string(),
    tags: z.array(z.string()).optional().nullish(),
    sort: z.enum(RecipeSort),
    sort_direction: z.enum(['ASC', 'DESC']),
    locale: z.enum(['en', 'pt']),
    next_page_token: z.string().optional().nullish(),
  })
  .strict();

/**
 * Recipe search endpoint
 *
 */
export async function GET(req: NextRequest) {
  const session = await auth();
  if (session?.user?.id == null) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  const filters = recipeSearchQuerySchema.safeParse({
    query: req.nextUrl.searchParams.get('query'),
    tags: req.nextUrl.searchParams.getAll('tags'),
    sort: req.nextUrl.searchParams.get('sort'),
    sort_direction: req.nextUrl.searchParams.get('sort_direction'),
    next_page_token: req.nextUrl.searchParams.get('next_page_token'),
    locale: req.nextUrl.searchParams.get('locale'),
  });
  const pageSize = z.coerce
    .number()
    .min(10)
    .max(100)
    .safeParse(req.nextUrl.searchParams.get('page_size') ?? 10);
  if (!filters.success) {
    return NextResponse.json(
      { error: z.treeifyError(filters.error) },
      { status: 400 },
    );
  }
  if (!pageSize.success) {
    return NextResponse.json(
      { error: z.treeifyError(pageSize.error) },
      { status: 400 },
    );
  }
  const source = await getDS();
  const searchResult = await searchRecipe(
    source.manager,
    filters.data,
    pageSize.data,
    filters.data.next_page_token,
  );

  return NextResponse.json(searchResult);
}
