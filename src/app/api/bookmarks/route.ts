import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';

export async function PATCH(request: NextRequest) {
  const { id, is_bookmarked } = await request.json();
  const db = getServiceClient();

  const { data, error } = await db
    .from('articles')
    .update({ is_bookmarked })
    .eq('id', id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ article: data });
}
