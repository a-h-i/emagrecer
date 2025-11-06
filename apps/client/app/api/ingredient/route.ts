import { auth } from '@/auth';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDS } from '@/lib/getDS';
import { searchIngredient } from '@emagrecer/control';

export const ingredientSearchQuerySchema = z
  .object({
    query: z.string().optional().nullish(),
    locale: z.enum(['en', 'pt']),
    next_page_token: z.string().optional().nullish(),
  })
  .strict();

/**
 *
 * Ingredient search endpoint
 */
export async function GET(req: NextRequest) {
  const session = await auth();
  if (session?.user?.id == null) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  const filters = ingredientSearchQuerySchema.safeParse({
    query: req.nextUrl.searchParams.get('query'),
    locale: req.nextUrl.searchParams.get('locale'),
    next_page_token: req.nextUrl.searchParams.get('next_page_token'),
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
  const searchResult = await searchIngredient(
    source.manager,
    filters.data,
    pageSize.data,
    filters.data.next_page_token,
  );
  return NextResponse.json(searchResult);
}


export async function POST() {
  throw new Error('Not implemented');
  //TODO: Implement
}