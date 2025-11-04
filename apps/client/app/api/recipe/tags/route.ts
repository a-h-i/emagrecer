import { getDS } from '@/lib/getDS';
import { RecipeTag, recipeTagSchema } from '@emagrecer/storage';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { createTag, isAdmin } from '@emagrecer/control';

export async function GET() {
  const session = await auth();
  if (session?.user?.id == null) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  const source = await getDS();
  const tags = await source.manager.find(RecipeTag);
  return Response.json(tags.map((tag) => tag.serialize()));
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (session?.user?.id == null) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  const source = await getDS();
  const isAdminUser = await isAdmin(source.manager, session.user.id);
  if (!isAdminUser) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }
  const data = await req.json();
  const parsed = recipeTagSchema.safeParse(data);
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid data' }, { status: 400 });
  }
  const tag = await createTag(source.manager, parsed.data, session.user.id);
  return NextResponse.json(tag.serialize(), { status: 201 });
}
