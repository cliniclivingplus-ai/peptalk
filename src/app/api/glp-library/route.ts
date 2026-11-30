import { NextRequest, NextResponse } from 'next/server';
import { getGlpBook, getGlpBooks, getGlpTranscript } from '@/lib/glpLibrary';
import { verifySessionToken, isValidClinicEmail, SESSION_COOKIE_NAME } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const sessionCookie = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(sessionCookie);

  if (!session || !isValidClinicEmail(session.email)) {
    return NextResponse.json(
      {
        error: 'UNAUTHORIZED',
        message: 'Access restricted: Please authenticate with your authorized @cliniclivingplus.com email address.',
      },
      { status: 401 }
    );
  }

  const bookId = req.nextUrl.searchParams.get('bookId');
  const transcriptId = req.nextUrl.searchParams.get('transcriptId');

  if (transcriptId) {
    const transcript = getGlpTranscript(transcriptId);
    if (!transcript) {
      return NextResponse.json({ error: 'NOT_FOUND', message: 'GLP-1 lecture transcript not found.' }, { status: 404 });
    }
    return NextResponse.json({ transcript });
  }

  if (bookId) {
    const book = getGlpBook(bookId);
    if (!book) {
      return NextResponse.json({ error: 'NOT_FOUND', message: 'GLP-1 reference not found.' }, { status: 404 });
    }
    return NextResponse.json({ book });
  }

  const books = getGlpBooks().map((b) => ({
    id: b.id,
    title: b.title,
    shortTitle: b.shortTitle,
    author: b.author,
    credentials: b.credentials,
    overview: b.overview,
    chars: b.chars,
    chapterCount: b.chapters.length,
    chapters: b.chapters.map((c) => ({
      index: c.index,
      label: c.label,
      title: c.title,
      subtitle: c.subtitle,
      category: c.category,
      chars: c.chars,
      readMinutes: c.readMinutes,
      excerpt: c.excerpt,
    })),
  }));

  return NextResponse.json({ books });
}
