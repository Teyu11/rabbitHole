import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';

export async function PATCH(request: NextRequest) {
  const { id } = await request.json();
  const db = getServiceClient();

  await db.from('articles').update({ is_read: true }).eq('id', id);
  await db.from('reading_progress').upsert({
    date: new Date().toISOString().split('T')[0],
    topic_id: (await db.from('articles').select('topic_id').eq('id', id).single()).data?.topic_id,
    articles_read: 1,
  }, { onConflict: 'date,topic_id', ignoreDuplicates: false });

  return NextResponse.json({ success: true });
}
