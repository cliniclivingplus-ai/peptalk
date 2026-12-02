'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Compound } from '@/types';
import ClinicalMarkdown from './ClinicalMarkdown';
import {
  ArrowLeft,
  BookOpen,
  Search,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  List,
  Clock,
  X,
} from 'lucide-react';

interface GlpChapterData {
  index: number;
  label: string;
  title: string;
  subtitle: string;
  category: string;
  chars: number;
  readMinutes: number;
  excerpt: string;
  text: string;
}

interface GlpBookData {
  id: string;
  title: string;
  shortTitle: string;
  author: string;
  credentials?: string;
  overview: string;
  chars: number;
  chapters: GlpChapterData[];
}

interface GlpBookReaderViewProps {
  item: Compound;
  onBack: () => void;
  onAskAi?: (promptTopic: string) => void;
  onSessionExpired?: (reason?: string) => void;
}

export default function GlpBookReaderView({
  item,
  onBack,
  onAskAi,
  onSessionExpired,
}: GlpBookReaderViewProps) {
  const bookId = item.bookId || item.id || '';
  const initialChapterIdx = typeof item.chapterIndex === 'number' ? item.chapterIndex : 0;

  const [book, setBook] = useState<GlpBookData | null>(null);
  const [activeChapterIdx, setActiveChapterIdx] = useState<number>(initialChapterIdx);
  const [bookSearch, setBookSearch] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [showMobileToc, setShowMobileToc] = useState<boolean>(false);
  const readerTopRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActiveChapterIdx(typeof item.chapterIndex === 'number' ? item.chapterIndex : 0);
  }, [item.id, item.chapterIndex]);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError('');

    fetch(`/api/glp-library?bookId=${encodeURIComponent(bookId)}`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (res.status === 401 || data?.error === 'UNAUTHORIZED') {
          if (onSessionExpired) onSessionExpired('Your login session expired. Please sign back in to continue.');
          return;
        }
        if (data?.book) {
          setBook(data.book);
        } else {
          setError(data?.message || 'Unable to load clinical text.');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load clinical text.');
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
      const hay = `${ch.title}\n${ch.subtitle || ''}\n${ch.text}`.toLowerCase();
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

  const prevChapter = useMemo(() => {
    if (!book || !activeChapter || activeChapter.index <= 0) return null;
    return book.chapters[activeChapter.index - 1] || null;
  }, [book, activeChapter]);

  const nextChapter = useMemo(() => {
    if (!book || !activeChapter || activeChapter.index >= book.chapters.length - 1) return null;
    return book.chapters[activeChapter.index + 1] || null;
  }, [book, activeChapter]);

  const displayedMarkdown = useMemo(() => {
    if (!activeChapter) return '';
    const q = bookSearch.trim().toLowerCase();
    if (!q) return activeChapter.text;

    const blocks = activeChapter.text.split(/\n\s*\n/);
    const matching = blocks.filter((b) => b.toLowerCase().includes(q));
    if (matching.length === 0) {
      return `> No paragraphs in **${activeChapter.title}** match "${bookSearch.trim()}". Select a highlighted chapter in the Contents panel to view matching sections.`;
    }
    return matching.join('\n\n---\n\n');
  }, [activeChapter, bookSearch]);

  const handleSelectChapter = (idx: number) => {
    setActiveChapterIdx(idx);
    setShowMobileToc(false);
    readerTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto', paddingBottom: '3rem' }} ref={readerTopRef}>
      {/* Top Breadcrumb & Action Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '1rem',
          flexWrap: 'wrap',
          gap: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={onBack}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: '8px',
              color: '#334155',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
              padding: '0.38rem 0.75rem',
            }}
          >
            <ArrowLeft size={14} />
            <span>Knowledge Base</span>
          </button>

          {book && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', color: '#64748B' }}>
              <span>/</span>
              <span style={{ fontWeight: 600, color: '#0F172A' }}>{book.shortTitle}</span>
              <span style={{ color: '#94A3B8' }}>· {book.author}</span>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
          {book && (
            <button
              type="button"
              onClick={() => setShowMobileToc((v) => !v)}
              className="btn btn-outline"
              style={{ fontSize: '0.8rem', padding: '0.4rem 0.75rem' }}
            >
              <List size={14} />
              <span>{showMobileToc ? 'Close Contents' : 'Contents'}</span>
            </button>
          )}

          {onAskAi && (
            <button
              type="button"
              onClick={() =>
                onAskAi(
                  activeChapter && book
                    ? `${activeChapter.title} (${book.shortTitle} by ${book.author})`
                    : item.name
                )
              }
              className="btn btn-primary"
              style={{ fontSize: '0.82rem', padding: '0.44rem 0.9rem' }}
            >
              <MessageSquare size={14} />
              <span>Ask PepTalk</span>
            </button>
          )}
        </div>
      </div>

      {/* Loading / Error State */}
      {isLoading && (
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: '12px',
            padding: '3rem',
            textAlign: 'center',
            color: '#64748B',
            fontSize: '0.9rem',
            fontWeight: 500,
          }}
        >
          Loading clinical reference...
        </div>
      )}

      {error && !isLoading && (
        <div
          style={{
            background: '#FEF2F2',
            border: '1px solid #FECACA',
            borderRadius: '12px',
            padding: '1.5rem',
            color: '#991B1B',
            fontSize: '0.9rem',
            fontWeight: 600,
          }}
        >
          {error}
        </div>
      )}

      {/* Main Split Reader Layout */}
      {book && activeChapter && !isLoading && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: showMobileToc ? '1fr' : '276px minmax(0, 1fr)',
            gap: '1.35rem',
            alignItems: 'start',
          }}
          className="glp-reader-grid"
        >
          {/* Left Sticky Contents Rail */}
          <aside
            style={{
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: '12px',
              overflow: 'hidden',
              position: showMobileToc ? 'static' : 'sticky',
              top: '0.75rem',
              maxHeight: showMobileToc ? 'none' : 'calc(100vh - 108px)',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Book Identity & Search inside Rail */}
            <div style={{ padding: '0.95rem 1rem', borderBottom: '1px solid #E2E8F0', background: '#FAFAFC' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.7rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>
                <BookOpen size={12} style={{ color: 'var(--primary)' }} />
                <span>Contents · {book.chapters.length} Sections</span>
              </div>
              <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0F172A', lineHeight: 1.3 }}>
                {book.shortTitle}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '0.12rem' }}>
                {book.author}
              </div>

              {/* Compact Search Input */}
              <div style={{ position: 'relative', marginTop: '0.75rem' }}>
                <Search
                  size={13}
                  style={{
                    position: 'absolute',
                    left: '9px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: '#94A3B8',
                  }}
                />
                <input
                  type="text"
                  value={bookSearch}
                  onChange={(e) => setBookSearch(e.target.value)}
                  placeholder="Filter in book..."
                  style={{
                    width: '100%',
                    padding: '0.4rem 1.8rem 0.4rem 1.85rem',
                    borderRadius: '7px',
                    border: '1px solid #E2E8F0',
                    fontSize: '0.78rem',
                    background: '#FFFFFF',
                    color: '#0F172A',
                    outline: 'none',
                  }}
                />
                {bookSearch && (
                  <button
                    type="button"
                    onClick={() => setBookSearch('')}
                    aria-label="Clear book search"
                    style={{
                      position: 'absolute',
                      right: '6px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: '#94A3B8',
                      cursor: 'pointer',
                      display: 'flex',
                      padding: '2px',
                    }}
                  >
                    <X size={12} />
                  </button>
                )}
              </div>

              {bookSearch.trim() && (
                <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#059669', marginTop: '0.4rem' }}>
                  Matches in {chapterMatchCounts.size} of {book.chapters.length} chapters
                </div>
              )}
            </div>

            {/* Clean Chapter List */}
            <div style={{ overflowY: 'auto', padding: '0.4rem' }}>
              {book.chapters.map((ch) => {
                const isActive = ch.index === activeChapter.index;
                const hits = chapterMatchCounts.get(ch.index) || 0;

                return (
                  <button
                    key={ch.index}
                    type="button"
                    onClick={() => handleSelectChapter(ch.index)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '0.55rem 0.7rem',
                      marginBottom: '2px',
                      borderRadius: '8px',
                      border: 'none',
                      borderLeft: isActive ? '3px solid var(--primary)' : '3px solid transparent',
                      background: isActive ? '#F5F3FF' : hits > 0 ? '#F0FDF4' : 'transparent',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                      transition: 'background 0.12s ease',
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          fontSize: '0.67rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: '0.04em',
                          color: isActive ? 'var(--primary)' : '#94A3B8',
                          marginBottom: '0.12rem',
                        }}
                      >
                        {ch.label}
                      </div>
                      <div
                        style={{
                          fontSize: '0.82rem',
                          fontWeight: isActive ? 700 : 500,
                          color: isActive ? '#0F172A' : '#334155',
                          lineHeight: 1.35,
                        }}
                      >
                        {ch.title}
                      </div>
                    </div>

                    {hits > 0 && (
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          background: '#DCFCE7',
                          color: '#166534',
                          borderRadius: '999px',
                          padding: '0.08rem 0.42rem',
                          flexShrink: 0,
                          marginTop: '0.15rem',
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

          {/* Right Editorial Reading Surface */}
          {!showMobileToc && (
            <article
              style={{
                background: '#FFFFFF',
                border: '1px solid #E2E8F0',
                borderRadius: '12px',
                overflow: 'hidden',
              }}
            >
              {/* Chapter Header */}
              <header
                style={{
                  padding: '1.65rem 2.4rem 1.35rem 2.4rem',
                  borderBottom: '1px solid #F1F5F9',
                  background: '#FFFFFF',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.55rem',
                    flexWrap: 'wrap',
                    marginBottom: '0.55rem',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    color: '#64748B',
                  }}
                >
                  <span style={{ color: 'var(--primary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {activeChapter.label}
                  </span>
                  <span>·</span>
                  <span>{activeChapter.category}</span>
                  <span>·</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Clock size={12} />
                    <span>{activeChapter.readMinutes || Math.max(2, Math.round(activeChapter.chars / 1300))} min read</span>
                  </span>
                </div>

                <h1
                  style={{
                    fontSize: '1.65rem',
                    fontWeight: 800,
                    color: '#0F172A',
                    letterSpacing: '-0.022em',
                    lineHeight: 1.25,
                    margin: 0,
                  }}
                >
                  {activeChapter.title}
                </h1>

                {activeChapter.subtitle && (
                  <p
                    style={{
                      fontSize: '0.95rem',
                      color: '#64748B',
                      lineHeight: 1.55,
                      margin: '0.45rem 0 0 0',
                      maxWidth: '68ch',
                    }}
                  >
                    {activeChapter.subtitle}
                  </p>
                )}
              </header>

              {/* Chapter Prose Body */}
              <div style={{ padding: '1.75rem 2.4rem 2.25rem 2.4rem', maxWidth: '82ch' }}>
                <ClinicalMarkdown content={displayedMarkdown} />
              </div>

              {/* Clean Docs-Style Prev / Next Chapter Footer */}
              <footer
                style={{
                  padding: '1.25rem 2.4rem',
                  borderTop: '1px solid #E2E8F0',
                  background: '#FAFAFC',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '0.85rem',
                }}
              >
                {prevChapter ? (
                  <button
                    type="button"
                    onClick={() => handleSelectChapter(prevChapter.index)}
                    style={{
                      textAlign: 'left',
                      padding: '0.75rem 1rem',
                      borderRadius: '9px',
                      border: '1px solid #E2E8F0',
                      background: '#FFFFFF',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.2rem',
                    }}
                  >
                    <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#64748B', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                      <ChevronLeft size={13} />
                      <span>Previous · {prevChapter.label}</span>
                    </span>
                    <span style={{ fontSize: '0.86rem', fontWeight: 700, color: '#0F172A' }}>
                      {prevChapter.title}
                    </span>
                  </button>
                ) : (
                  <div />
                )}

                {nextChapter ? (
                  <button
                    type="button"
                    onClick={() => handleSelectChapter(nextChapter.index)}
                    style={{
                      textAlign: 'right',
                      padding: '0.75rem 1rem',
                      borderRadius: '9px',
                      border: '1px solid #E2E8F0',
                      background: '#FFFFFF',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-end',
                      gap: '0.2rem',
                    }}
                  >
                    <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#64748B', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                      <span>Next · {nextChapter.label}</span>
                      <ChevronRight size={13} />
                    </span>
                    <span style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--primary)' }}>
                      {nextChapter.title}
                    </span>
                  </button>
                ) : (
                  <div />
                )}
              </footer>
            </article>
          )}
        </div>
      )}
    </div>
  );
}
