'use client';

import React, { useState, useMemo } from 'react';
import { Compound } from '@/types';
import {
  ArrowLeft,
  ExternalLink,
  PlayCircle,
  FileText,
  Search,
  MessageSquare,
  Clock,
} from 'lucide-react';

interface ExtraInfoDetailViewProps {
  item: Compound;
  onBack: () => void;
  onAskAi?: (title: string) => void;
}

export default function ExtraInfoDetailView({
  item,
  onBack,
  onAskAi,
}: ExtraInfoDetailViewProps) {
  const [transcriptSearch, setTranscriptSearch] = useState('');
  const [showTimestamps, setShowTimestamps] = useState(false);

  const isVideo = !!item.videoUrl;
  const isPdf = !!item.pdfUrl;

  const paragraphs = useMemo(() => {
    const raw = (item.body || '').trim();
    if (!raw) return [];
    const lines = raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => Boolean(l) && !/^https?:\/\/(?:www\.)?youtube\.com/i.test(l) && l !== item.name);

    const processedLines = showTimestamps
      ? lines
      : lines
          .map((l) => l.replace(/\[\d{2}:\d{2}:\d{2}\]\s*/g, '').trim())
          .filter(Boolean);

    const grouped: string[] = [];
    let buffer = '';
    for (const line of processedLines) {
      if (!buffer) {
        buffer = line;
      } else if (buffer.length + line.length < 520) {
        buffer += ' ' + line;
      } else {
        grouped.push(buffer);
        buffer = line;
      }
    }
    if (buffer) grouped.push(buffer);

    const q = transcriptSearch.trim().toLowerCase();
    if (!q) return grouped;
    return grouped.filter((p) => p.toLowerCase().includes(q));
  }, [item.body, item.name, transcriptSearch, showTimestamps]);

  return (
    <div style={{ maxWidth: '1040px', margin: '0 auto', paddingBottom: '2.5rem' }}>
      {/* Top Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '1.15rem',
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

        {onAskAi && (
          <button
            type="button"
            onClick={() => onAskAi(item.name)}
            className="btn btn-primary"
            style={{ fontSize: '0.82rem', padding: '0.44rem 0.9rem' }}
          >
            <MessageSquare size={14} />
            <span>Ask PepTalk</span>
          </button>
        )}
      </div>

      {/* Header Card */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '12px',
          overflow: 'hidden',
          marginBottom: '1.25rem',
        }}
      >
        <div style={{ padding: '1.5rem 1.85rem' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.74rem',
              fontWeight: 700,
              color: isVideo ? '#B91C1C' : 'var(--primary)',
              background: isVideo ? '#FEF2F2' : '#F5F3FF',
              border: isVideo ? '1px solid #FECACA' : '1px solid #DDD6FE',
              borderRadius: '6px',
              padding: '0.2rem 0.65rem',
              marginBottom: '0.65rem',
            }}
          >
            {isVideo ? <PlayCircle size={13} /> : <FileText size={13} />}
            <span>{item.category}</span>
          </div>

          <h1
            style={{
              fontSize: '1.55rem',
              fontWeight: 800,
              color: '#0F172A',
              letterSpacing: '-0.02em',
              margin: '0 0 0.65rem 0',
              lineHeight: 1.25,
            }}
          >
            {item.name}
          </h1>

          {isVideo && item.videoUrl && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.75rem',
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '10px',
                padding: '0.75rem 1rem',
                marginTop: '0.65rem',
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Source Lecture
                </div>
                <a
                  href={item.videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    color: 'var(--primary)',
                    textDecoration: 'underline',
                    wordBreak: 'break-all',
                  }}
                >
                  {item.videoUrl}
                </a>
              </div>

              <a
                href={item.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.45rem 0.9rem',
                  borderRadius: '8px',
                  background: '#0F172A',
                  color: '#FFFFFF',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  textDecoration: 'none',
                  flexShrink: 0,
                }}
              >
                <PlayCircle size={14} />
                <span>Open on YouTube</span>
                <ExternalLink size={12} />
              </a>
            </div>
          )}

          {isPdf && item.pdfUrl && (
            <div style={{ marginTop: '0.5rem' }}>
              <p style={{ fontSize: '0.92rem', color: '#334155', lineHeight: 1.65, margin: 0 }}>
                {item.overview}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Embedded YouTube Player */}
      {isVideo && item.videoId && (
        <div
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
            src={`https://www.youtube.com/embed/${item.videoId}`}
            title={item.name}
            style={{ width: '100%', height: '100%', border: 'none' }}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      )}

      {/* Embedded PDF Viewer */}
      {isPdf && item.pdfUrl && (
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: '12px',
            overflow: 'hidden',
            height: '78vh',
          }}
        >
          <iframe
            src={`${item.pdfUrl}#toolbar=0&navpanes=0`}
            title={item.name}
            style={{ width: '100%', height: '100%', border: 'none' }}
          />
        </div>
      )}

      {/* Full Video Transcript Card */}
      {isVideo && (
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
              padding: '0.95rem 1.5rem',
              background: '#FAFAFC',
              borderBottom: '1px solid #E2E8F0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', fontWeight: 700, color: '#0F172A' }}>
              <FileText size={16} style={{ color: 'var(--primary)' }} />
              <span>Lecture Transcript</span>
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
                  value={transcriptSearch}
                  onChange={(e) => setTranscriptSearch(e.target.value)}
                  placeholder="Search transcript..."
                  style={{
                    padding: '0.38rem 0.75rem 0.38rem 1.9rem',
                    borderRadius: '7px',
                    border: '1px solid #E2E8F0',
                    fontSize: '0.78rem',
                    background: '#FFFFFF',
                    outline: 'none',
                    width: '200px',
                  }}
                />
              </div>
            </div>
          </div>

          <div style={{ padding: '1.6rem 2rem', maxWidth: '80ch', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {paragraphs.length > 0 ? (
              paragraphs.map((p, i) => (
                <p key={i} style={{ fontSize: '0.935rem', color: '#1F2937', lineHeight: 1.75, margin: 0 }}>
                  {p}
                </p>
              ))
            ) : (
              <div style={{ textAlign: 'center', padding: '2rem', color: '#64748B', fontSize: '0.88rem' }}>
                No transcript passages match &ldquo;{transcriptSearch}&rdquo;.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
