import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';

export async function GET() {
  const db = getServiceClient();
  const { data, error } = await db
    .from('topics')
    .select('*')
    .order('created_at', { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ topics: data || [] });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const db = getServiceClient();

  const { data, error } = await db
    .from('topics')
    .insert({
      name: body.name,
      slug: body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      keywords: body.keywords || [body.name],
      sources: body.sources || ['news', 'papers'],
      color: body.color || '#F59E0B',
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ topic: data });
}

export async function DELETE(request: NextRequest) {
  const { id } = await request.json();
  const db = getServiceClient();
  await db.from('topics').delete().eq('id', id);
  return NextResponse.json({ success: true });
}
