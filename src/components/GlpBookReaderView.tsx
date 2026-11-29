'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Compound } from '@/types';
import ClinicalMarkdown from './ClinicalMarkdown';
import {
  ArrowLeft,
  BookOpen,
  Search,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  List,
  CheckCircle2,
} from 'lucide-react';

interface GlpChapterData {
  index: number;
  title: string;
  category: string;
  chars: number;
  excerpt: string;
  text: string;
}

interface GlpBookData {
  id: string;
  title: string;
  shortTitle: string;
  author: string;
  overview: string;
  chars: number;
  chapters: GlpChapterData[];
}

interface GlpBookReaderViewProps {
  item: Compound;
  onBack: () => void;
  onAskAi?: (promptTopic: string) => void;
}

export default function GlpBookReaderView({
  item,
  onBack,
  onAskAi,
}: GlpBookReaderViewProps) {
  const bookId = item.bookId || item.id || '';
  const initialChapterIdx = typeof item.chapterIndex === 'number' ? item.chapterIndex : 0;

  const [book, setBook] = useState<GlpBookData | null>(null);
  const [activeChapterIdx, setActiveChapterIdx] = useState<number>(initialChapterIdx);
  const [bookSearch, setBookSearch] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [showMobileToc, setShowMobileToc] = useState<boolean>(false);
  const chapterTopRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActiveChapterIdx(typeof item.chapterIndex === 'number' ? item.chapterIndex : 0);
  }, [item.id, item.chapterIndex]);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError('');

    fetch(`/api/glp-library?bookId=${encodeURIComponent(bookId)}`)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        if (data?.book) {
          setBook(data.book);
        } else {
          setError(data?.message || 'Unable to load GLP-1 clinical book.');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load GLP-1 clinical book.');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [bookId]);

  const chapterMatchCounts = useMemo(() => {
    if (!book || !bookSearch.trim()) return new Map<number, number>();
    const q = bookSearch.trim().toLowerCase();
    const counts = new Map<number, number>();
    for (const ch of book.chapters) {
      const hay = `${ch.title}\n${ch.text}`.toLowerCase();
      let count = 0;
      let pos = 0;
      while ((pos = hay.indexOf(q, pos)) !== -1) {
        count++;
        pos += q.length;
      }
      if (count > 0) counts.set(ch.index, count);
    }
    return counts;
  }, [book, bookSearch]);

  const activeChapter = useMemo(() => {
    if (!book || book.chapters.length === 0) return null;
    return book.chapters[activeChapterIdx] || book.chapters[0];
  }, [book, activeChapterIdx]);

  // Filter chapter blocks if user searches inside book and wants focused hits, or show full chapter if not searching
  const displayedMarkdown = useMemo(() => {
    if (!activeChapter) return '';
    const q = bookSearch.trim().toLowerCase();
    if (!q) return activeChapter.text;

    const blocks = activeChapter.text.split(/\n\s*\n/);
    const matching = blocks.filter((b) => b.toLowerCase().includes(q));
    if (matching.length === 0) {
      return `> No exact paragraphs in **${activeChapter.title}** contain "${bookSearch.trim()}". Select a highlighted chapter in the Table of Contents on the left to jump directly to matching sections.`;
    }
    return matching.join('\n\n---\n\n');
  }, [activeChapter, bookSearch]);

  const handleSelectChapter = (idx: number) => {
    setActiveChapterIdx(idx);
    setShowMobileToc(false);
    chapterTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div style={{ maxWidth: '1220px', margin: '0 auto', paddingBottom: '3rem' }} ref={chapterTopRef}>
      {/* Top Action Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '1.25rem',
          flexWrap: 'wrap',
          gap: '0.75rem',
        }}
      >
        <button
          type="button"
          onClick={onBack}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            background: 'none',
            border: 'none',
            color: 'var(--text-secondary)',
            fontSize: '0.9rem',
            fontWeight: 600,
            cursor: 'pointer',
            padding: '0.25rem 0',
          }}
        >
          <ArrowLeft size={16} />
          <span>Back to Knowledge Base</span>
        </button>

        {onAskAi && (
          <button
            type="button"
            onClick={() =>
              onAskAi(
                activeChapter && book
                  ? `${activeChapter.title} (from ${book.shortTitle})`
                  : item.name
              )
            }
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.52rem 1.05rem',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #7F66FF 0%, #583EDB 100%)',
              color: '#FFFFFF',
              border: 'none',
              fontSize: '0.84rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(127, 102, 255, 0.28)',
            }}
          >
            <Sparkles size={14} />
            <span>Ask PepTalk AI About This GLP-1 Topic</span>
          </button>
        )}
      </div>

      {/* Book Header Card */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid var(--border)',
          borderRadius: '16px',
          padding: '1.6rem 1.85rem',
          marginBottom: '1.35rem',
          boxShadow: '0 2px 12px rgba(17, 17, 22, 0.04)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.65rem' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.38rem',
              fontSize: '0.75rem',
              fontWeight: 700,
              color: 'var(--primary)',
              background: '#F1EEFE',
              border: '1px solid #DDD6FE',
              borderRadius: '9999px',
              padding: '0.24rem 0.75rem',
            }}
          >
            <BookOpen size={13} />
            <span>GLP-1 Clinical Library</span>
          </span>
          {book && (
            <span className="badge-tag">{book.chapters.length} Chapters</span>
          )}
          {activeChapter && (
            <span className="badge-tag" style={{ background: '#ECFDF5', color: '#065F46' }}>
              {activeChapter.category}
            </span>
          )}
        </div>

        <h1
          style={{
            fontSize: '1.65rem',
            fontWeight: 800,
            color: 'var(--text-main)',
            letterSpacing: '-0.02em',
            margin: '0 0 0.35rem 0',
            lineHeight: 1.25,
          }}
        >
          {book ? book.title : item.name}
        </h1>

        <p style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--primary)', margin: '0 0 0.65rem 0' }}>
          {book ? book.author : item.fullName}
        </p>

        <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
          {book ? book.overview : item.overview}
        </p>

        {/* Search across all chapters in this book */}
        {book && (
          <div style={{ marginTop: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: '460px' }}>
              <Search
                size={15}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              />
              <input
                type="text"
                value={bookSearch}
                onChange={(e) => setBookSearch(e.target.value)}
                placeholder="Search across all chapters of this GLP-1 book (e.g. protein, nausea, titration, stopping)..."
                style={{
                  width: '100%',
                  padding: '0.52rem 0.85rem 0.52rem 2.2rem',
                  borderRadius: '10px',
                  border: '1px solid var(--border)',
                  fontSize: '0.84rem',
                  background: '#FAF9FE',
                  outline: 'none',
                }}
              />
            </div>

            {bookSearch.trim() && (
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--primary)' }}>
                Found in {chapterMatchCounts.size} of {book.chapters.length} chapters
              </span>
            )}

            <button
              type="button"
              onClick={() => setShowMobileToc((v) => !v)}
              className="btn btn-outline"
              style={{ fontSize: '0.8rem', padding: '0.45rem 0.85rem' }}
            >
              <List size={14} />
              <span>{showMobileToc ? 'Hide Chapters' : 'All Chapters'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Loading / Error State */}
      {isLoading && (
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid var(--border)',
            borderRadius: '16px',
            padding: '3rem',
            textAlign: 'center',
            color: 'var(--text-secondary)',
            fontWeight: 600,
          }}
        >
          Loading GLP-1 clinical chapters...
        </div>
      )}

      {error && !isLoading && (
        <div
          style={{
            background: '#FEF2F2',
            border: '1px solid #FECACA',
            borderRadius: '16px',
            padding: '2rem',
            color: '#991B1B',
            fontWeight: 600,
          }}
        >
          {error}
        </div>
      )}

      {/* Reader Body: Chapter Sidebar + Active Chapter Content */}
      {book && activeChapter && !isLoading && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: showMobileToc ? '1fr' : 'minmax(260px, 310px) minmax(0, 1fr)',
            gap: '1.25rem',
            alignItems: 'start',
          }}
          className="glp-reader-grid"
        >
          {/* Table of Contents */}
          <aside
            style={{
              background: '#FFFFFF',
              border: '1px solid var(--border)',
              borderRadius: '16px',
              overflow: 'hidden',
              position: showMobileToc ? 'static' : 'sticky',
              top: '1rem',
              maxHeight: showMobileToc ? 'none' : 'calc(100vh - 120px)',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div
              style={{
                padding: '0.9rem 1.1rem',
                background: '#FAF9FE',
                borderBottom: '1px solid var(--border)',
                fontSize: '0.82rem',
                fontWeight: 800,
                color: 'var(--text-main)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              Book Chapters ({book.chapters.length})
            </div>

            <div style={{ overflowY: 'auto', padding: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              {book.chapters.map((ch) => {
                const isActive = ch.index === activeChapter.index;
                const hits = chapterMatchCounts.get(ch.index) || 0;

                return (
                  <button
                    key={ch.index}
                    type="button"
                    onClick={() => handleSelectChapter(ch.index)}
                    style={{
                      textAlign: 'left',
                      padding: '0.62rem 0.78rem',
                      borderRadius: '10px',
                      border: isActive ? '1px solid #DDD6FE' : '1px solid transparent',
                      background: isActive ? '#F5F3FF' : hits > 0 ? '#F0FDF4' : 'transparent',
                      color: isActive ? 'var(--primary)' : 'var(--text-main)',
                      fontSize: '0.82rem',
                      fontWeight: isActive ? 700 : 500,
                      lineHeight: 1.4,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                    }}
                  >
                    <span style={{ flex: 1 }}>{ch.title}</span>
                    {hits > 0 && (
                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 800,
                          background: '#DCFCE7',
                          color: '#166534',
                          borderRadius: '999px',
                          padding: '0.1rem 0.45rem',
                          flexShrink: 0,
                        }}
                      >
                        {hits}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Active Chapter Reader Card */}
          {!showMobileToc && (
            <div
              style={{
                background: '#FFFFFF',
                border: '1px solid var(--border)',
                borderRadius: '16px',
                overflow: 'hidden',
                boxShadow: '0 2px 12px rgba(17, 17, 22, 0.04)',
              }}
            >
              <div
                style={{
                  padding: '1.25rem 1.85rem',
                  background: '#FAF9FE',
                  borderBottom: '1px solid var(--border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--primary)', marginBottom: '0.2rem' }}>
                    Chapter {activeChapter.index + 1} of {book.chapters.length} · {activeChapter.category}
                  </div>
                  <h2 style={{ fontSize: '1.28rem', fontWeight: 800, color: 'var(--text-main)', margin: 0, lineHeight: 1.3 }}>
                    {activeChapter.title}
                  </h2>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                  <CheckCircle2 size={14} color="#10B981" />
                  <span>{(activeChapter.chars / 1000).toFixed(1)}k chars</span>
                </div>
              </div>

              <div style={{ padding: '1.85rem 2.1rem' }}>
                <ClinicalMarkdown content={displayedMarkdown} />
              </div>

              {/* Chapter Footer Navigation */}
              <div
                style={{
                  padding: '1.15rem 1.85rem',
                  background: '#FAF9FE',
                  borderTop: '1px solid var(--border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  flexWrap: 'wrap',
                }}
              >
                <button
                  type="button"
                  disabled={activeChapter.index === 0}
                  onClick={() => handleSelectChapter(activeChapter.index - 1)}
                  className="btn btn-outline"
                  style={{
                    opacity: activeChapter.index === 0 ? 0.45 : 1,
                    cursor: activeChapter.index === 0 ? 'not-allowed' : 'pointer',
                    fontSize: '0.84rem',
                    padding: '0.5rem 0.95rem',
                  }}
                >
                  <ChevronLeft size={15} />
                  <span>Previous Chapter</span>
                </button>

                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                  {book.shortTitle}
                </span>

                <button
                  type="button"
                  disabled={activeChapter.index >= book.chapters.length - 1}
                  onClick={() => handleSelectChapter(activeChapter.index + 1)}
                  className="btn btn-primary"
                  style={{
                    opacity: activeChapter.index >= book.chapters.length - 1 ? 0.45 : 1,
                    cursor: activeChapter.index >= book.chapters.length - 1 ? 'not-allowed' : 'pointer',
                    fontSize: '0.84rem',
                    padding: '0.5rem 0.95rem',
                  }}
                >
                  <span>Next Chapter</span>
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
