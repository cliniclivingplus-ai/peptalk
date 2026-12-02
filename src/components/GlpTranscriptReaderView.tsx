'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Compound } from '@/types';
import {
  ArrowLeft,
  ExternalLink,
  PlayCircle,
  Headphones,
  FileText,
  Search,
  MessageSquare,
  Clock,
  X,
} from 'lucide-react';

interface TranscriptBlock {
  seconds: number;
  timestamp: string;
  text: string;
}

interface GlpTranscriptData {
  id: string;
  title: string;
  speaker: string;
  category: string;
  overview: string;
  url: string;
  videoId: string | null;
  isYouTube: boolean;
  durationSeconds: number;
  durationLabel: string;
  chars: number;
  blocks: TranscriptBlock[];
}

interface GlpTranscriptReaderViewProps {
  item: Compound;
  onBack: () => void;
  onAskAi?: (promptTopic: string) => void;
  onSessionExpired?: (reason?: string) => void;
}

export default function GlpTranscriptReaderView({
  item,
  onBack,
  onAskAi,
  onSessionExpired,
}: GlpTranscriptReaderViewProps) {
  const transcriptId = item.id || '';
  const [transcript, setTranscript] = useState<GlpTranscriptData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showTimestamps, setShowTimestamps] = useState<boolean>(true);
  const [seekSeconds, setSeekSeconds] = useState<number | null>(null);
  const playerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError('');
    setSeekSeconds(null);

    fetch(`/api/glp-library?transcriptId=${encodeURIComponent(transcriptId)}`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (res.status === 401 || data?.error === 'UNAUTHORIZED') {
          if (onSessionExpired) onSessionExpired('Your login session expired. Please sign back in to continue.');
          return;
        }
        if (data?.transcript) {
          setTranscript(data.transcript);
        } else {
          setError(data?.message || 'Unable to load lecture transcript.');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load lecture transcript.');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [transcriptId]);

  const filteredBlocks = useMemo(() => {
    if (!transcript) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return transcript.blocks;
    return transcript.blocks.filter((b) => b.text.toLowerCase().includes(q));
  }, [transcript, searchQuery]);

  const handleJumpToTime = (sec: number) => {
    if (!transcript?.isYouTube || !transcript.videoId) return;
    setSeekSeconds(sec);
    playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const title = transcript?.title || item.name;
  const speaker = transcript?.speaker || item.source || item.fullName || '';
  const category = transcript?.category || item.category;
  const durationLabel = transcript?.durationLabel || item.durationLabel || '';
  const sourceUrl = transcript?.url || item.videoUrl || '';
  const isYouTube = transcript ? transcript.isYouTube : !!item.videoId;
  const videoId = transcript ? transcript.videoId : item.videoId || null;

  const embedSrc =
    isYouTube && videoId
      ? seekSeconds !== null
        ? `https://www.youtube.com/embed/${videoId}?start=${seekSeconds}&autoplay=1`
        : `https://www.youtube.com/embed/${videoId}`
      : null;

  return (
    <div style={{ maxWidth: '1040px', margin: '0 auto', paddingBottom: '3rem' }}>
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

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', color: '#64748B' }}>
            <span>/</span>
            <span style={{ fontWeight: 600, color: '#0F172A' }}>
              {isYouTube ? 'GLP-1 Video Lecture' : 'GLP-1 Clinical Podcast'}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
          {sourceUrl && (
            <a
              href={sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline"
              style={{ fontSize: '0.8rem', padding: '0.4rem 0.78rem', textDecoration: 'none' }}
            >
              <span>{isYouTube ? 'Watch on YouTube' : 'Open Podcast'}</span>
              <ExternalLink size={13} />
            </a>
          )}

          {onAskAi && (
            <button
              type="button"
              onClick={() => onAskAi(`${title} (${speaker})`)}
              className="btn btn-primary"
              style={{ fontSize: '0.82rem', padding: '0.44rem 0.9rem' }}
            >
              <MessageSquare size={14} />
              <span>Ask PepTalk</span>
            </button>
          )}
        </div>
      </div>

      {/* Lecture Header Card */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '12px',
          padding: '1.55rem 2rem',
          marginBottom: '1.25rem',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.55rem',
            flexWrap: 'wrap',
            marginBottom: '0.6rem',
            fontSize: '0.75rem',
            fontWeight: 600,
            color: '#64748B',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              color: 'var(--primary)',
              background: '#F5F3FF',
              border: '1px solid #DDD6FE',
              borderRadius: '6px',
              padding: '0.18rem 0.58rem',
              fontWeight: 700,
            }}
          >
            {isYouTube ? <PlayCircle size={12} /> : <Headphones size={12} />}
            <span>{isYouTube ? 'Video Lecture' : 'Clinical Podcast'}</span>
          </span>

          <span className="badge-tag">{category}</span>

          {durationLabel && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
              <Clock size={12} />
              <span>{durationLabel}</span>
            </span>
          )}
        </div>

        <h1
          style={{
            fontSize: '1.58rem',
            fontWeight: 800,
            color: '#0F172A',
            letterSpacing: '-0.02em',
            lineHeight: 1.25,
            margin: '0 0 0.35rem 0',
          }}
        >
          {title}
        </h1>

        {speaker && (
          <div style={{ fontSize: '0.88rem', fontWeight: 600, color: '#475569', marginBottom: '0.65rem' }}>
            {speaker}
          </div>
        )}

        <p style={{ fontSize: '0.92rem', color: '#475569', lineHeight: 1.62, margin: 0, maxWidth: '78ch' }}>
          {transcript?.overview || item.overview}
        </p>
      </div>

      {/* Embedded YouTube Player */}
      {embedSrc && (
        <div
          ref={playerRef}
          style={{
            background: '#0F172A',
            borderRadius: '12px',
            overflow: 'hidden',
            marginBottom: '1.25rem',
            aspectRatio: '16 / 9',
            border: '1px solid #E2E8F0',
          }}
        >
          <iframe
            key={embedSrc}
            src={embedSrc}
            title={title}
            style={{ width: '100%', height: '100%', border: 'none' }}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      )}

      {/* Transcript Body */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '12px',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            padding: '0.95rem 1.65rem',
            background: '#FAFAFC',
            borderBottom: '1px solid #E2E8F0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FileText size={16} style={{ color: 'var(--primary)' }} />
            <span style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0F172A' }}>
              Full Clinical Transcript
            </span>
            {transcript && (
              <span style={{ fontSize: '0.76rem', color: '#64748B', fontWeight: 500 }}>
                · {filteredBlocks.length} {filteredBlocks.length === 1 ? 'section' : 'sections'}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setShowTimestamps((v) => !v)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.32rem',
                padding: '0.38rem 0.68rem',
                borderRadius: '7px',
                border: '1px solid #E2E8F0',
                background: showTimestamps ? '#F5F3FF' : '#FFFFFF',
                color: showTimestamps ? 'var(--primary)' : '#475569',
                fontSize: '0.76rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Clock size={12} />
              <span>{showTimestamps ? 'Hide Timestamps' : 'Show Timestamps'}</span>
            </button>

            <div style={{ position: 'relative' }}>
              <Search size={13} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search transcript..."
                style={{
                  padding: '0.38rem 1.8rem 0.38rem 1.9rem',
                  borderRadius: '7px',
                  border: '1px solid #E2E8F0',
                  fontSize: '0.78rem',
                  background: '#FFFFFF',
                  color: '#0F172A',
                  outline: 'none',
                  width: '210px',
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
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
          </div>
        </div>

        <div style={{ padding: '1.65rem 2rem' }}>
          {isLoading && (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748B', fontSize: '0.9rem' }}>
              Loading transcript...
            </div>
          )}

          {error && !isLoading && (
            <div style={{ padding: '1.5rem', color: '#991B1B', fontSize: '0.9rem', fontWeight: 600 }}>
              {error}
            </div>
          )}

          {!isLoading && !error && filteredBlocks.length === 0 && (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748B', fontSize: '0.88rem' }}>
              No transcript sections match &ldquo;{searchQuery}&rdquo;.
            </div>
          )}

          {!isLoading && !error && filteredBlocks.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.05rem', maxWidth: '82ch' }}>
              {filteredBlocks.map((blk, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: showTimestamps ? '1rem' : 0,
                  }}
                >
                  {showTimestamps && (
                    isYouTube && videoId ? (
                      <button
                        type="button"
                        onClick={() => handleJumpToTime(blk.seconds)}
                        title={`Seek video to ${blk.timestamp}`}
                        style={{
                          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                          fontSize: '0.73rem',
                          fontWeight: 600,
                          color: 'var(--primary)',
                          background: '#F5F3FF',
                          border: '1px solid #DDD6FE',
                          borderRadius: '6px',
                          padding: '0.18rem 0.48rem',
                          cursor: 'pointer',
                          flexShrink: 0,
                          marginTop: '0.2rem',
                        }}
                      >
                        {blk.timestamp}
                      </button>
                    ) : (
                      <span
                        style={{
                          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                          fontSize: '0.73rem',
                          fontWeight: 600,
                          color: '#64748B',
                          background: '#F1F5F9',
                          border: '1px solid #E2E8F0',
                          borderRadius: '6px',
                          padding: '0.18rem 0.48rem',
                          flexShrink: 0,
                          marginTop: '0.2rem',
                        }}
                      >
                        {blk.timestamp}
                      </span>
                    )
                  )}

                  <p style={{ fontSize: '0.945rem', color: '#1F2937', lineHeight: 1.74, margin: 0, flex: 1 }}>
                    {blk.text}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
