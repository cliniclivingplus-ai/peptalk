'use client';

import React, { useMemo, useState } from 'react';
import { Compound, KbTabType } from '@/types';
import { Search, BookOpen, ArrowRight, PlayCircle, Headphones, FileText } from 'lucide-react';

interface KnowledgeBaseViewProps {
  corePeptides: Compound[];
  vaultItems: Compound[];
  clinicalGuides?: Compound[];
  glpInfoItems?: Compound[];
  extraInfoItems?: Compound[];
  activeTab: KbTabType;
  onTabChange: (tab: KbTabType) => void;
  category: string;
  onCategoryChange: (cat: string) => void;
  search: string;
  onSearchChange: (q: string) => void;
  onSelectCompound: (c: Compound) => void;
}

type GlpFormatFilter = 'all' | 'video' | 'book' | 'chapter';

function cleanCardPreview(raw: string): string {
  return raw
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\[\d{2}:\d{2}:\d{2}\]/g, '')
    .replace(/\*\*Source URL:\*\*[^\n]*/gi, '')
    .replace(/\b(um|uh)\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export default function KnowledgeBaseView({
  corePeptides,
  vaultItems,
  clinicalGuides = [],
  glpInfoItems = [],
  extraInfoItems = [],
  activeTab,
  onTabChange,
  category,
  onCategoryChange,
  search,
  onSearchChange,
  onSelectCompound,
}: KnowledgeBaseViewProps) {
  const [glpFormat, setGlpFormat] = useState<GlpFormatFilter>('all');

  const rawTabDataset = useMemo(() => {
    if (activeTab === 'core') return corePeptides;
    if (activeTab === 'vault_peptide') return vaultItems.filter((i) => i.kind === 'peptide');
    if (activeTab === 'vault_supplement') return vaultItems.filter((i) => i.kind === 'supplement');
    if (activeTab === 'vault_cosmetic') return vaultItems.filter((i) => i.kind === 'cosmetic');
    if (activeTab === 'vault_goal') return vaultItems.filter((i) => i.kind === 'goal');
    if (activeTab === 'guides') return clinicalGuides;
    if (activeTab === 'glp_info') return glpInfoItems;
    if (activeTab === 'extra_info') return extraInfoItems;
    return [];
  }, [activeTab, corePeptides, vaultItems, clinicalGuides, glpInfoItems, extraInfoItems]);

  const activeDataset = useMemo(() => {
    if (activeTab !== 'glp_info' || glpFormat === 'all') return rawTabDataset;
    return rawTabDataset.filter((item) => item.glpFormat === glpFormat);
  }, [activeTab, glpFormat, rawTabDataset]);

  const glpFormatCounts = useMemo(() => {
    return {
      all: glpInfoItems.length,
      video: glpInfoItems.filter((i) => i.glpFormat === 'video').length,
      book: glpInfoItems.filter((i) => i.glpFormat === 'book').length,
      chapter: glpInfoItems.filter((i) => i.glpFormat === 'chapter').length,
    };
  }, [glpInfoItems]);

  const matchingGlpCountOnOtherTab = useMemo(() => {
    if (activeTab === 'glp_info' || !search.trim()) return 0;
    const q = search.toLowerCase().trim();
    return glpInfoItems.filter((c) => {
      const nameMatch = c.name.toLowerCase().includes(q);
      const akaMatch = c.fullName?.toLowerCase().includes(q) || c.aka?.toLowerCase().includes(q);
      const overMatch = c.overview?.toLowerCase().includes(q);
      return nameMatch || akaMatch || overMatch;
    }).length;
  }, [activeTab, search, glpInfoItems]);

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    activeDataset.forEach((c) => {
      if (c.category) set.add(c.category);
    });
    return Array.from(set);
  }, [activeDataset]);

  const filteredCompounds = useMemo(() => {
    const q = search.toLowerCase().trim();
    return activeDataset.filter((c) => {
      if (category !== 'All' && c.category.toLowerCase() !== category.toLowerCase()) {
        return false;
      }
      if (q) {
        const nameMatch = c.name.toLowerCase().includes(q);
        const akaMatch = c.fullName?.toLowerCase().includes(q) || c.aka?.toLowerCase().includes(q);
        const overMatch = c.overview?.toLowerCase().includes(q) || c.body?.toLowerCase().includes(q);
        return nameMatch || akaMatch || overMatch;
      }
      return true;
    });
  }, [activeDataset, category, search]);

  const handleGlpFormatSelect = (fmt: GlpFormatFilter) => {
    setGlpFormat(fmt);
    onCategoryChange('All');
  };

  return (
    <div>
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Knowledge Base</h1>
          <p className="page-subtitle">
            Structured peptide monographs, incretin pharmacology texts, clinical lectures, and reconstitution parameters.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="library-tabs-bar">
        <button
          className={`library-tab ${activeTab === 'core' ? 'active' : ''}`}
          onClick={() => { onTabChange('core'); onCategoryChange('All'); }}
        >
          <span>Core Peptides</span>
          <span className="tab-badge-count">{corePeptides.length}</span>
        </button>

        <button
          className={`library-tab ${activeTab === 'vault_peptide' ? 'active' : ''}`}
          onClick={() => { onTabChange('vault_peptide'); onCategoryChange('All'); }}
        >
          <span>Peptide Vault</span>
          <span className="tab-badge-count">{vaultItems.filter((i) => i.kind === 'peptide').length}</span>
        </button>

        <button
          className={`library-tab ${activeTab === 'vault_supplement' ? 'active' : ''}`}
          onClick={() => { onTabChange('vault_supplement'); onCategoryChange('All'); }}
        >
          <span>Supplement Vault</span>
          <span className="tab-badge-count">{vaultItems.filter((i) => i.kind === 'supplement').length}</span>
        </button>

        <button
          className={`library-tab ${activeTab === 'vault_cosmetic' ? 'active' : ''}`}
          onClick={() => { onTabChange('vault_cosmetic'); onCategoryChange('All'); }}
        >
          <span>Cosmetic Vault</span>
          <span className="tab-badge-count">{vaultItems.filter((i) => i.kind === 'cosmetic').length}</span>
        </button>

        <button
          className={`library-tab ${activeTab === 'vault_goal' ? 'active' : ''}`}
          onClick={() => { onTabChange('vault_goal'); onCategoryChange('All'); }}
        >
          <span>Goal Stacks</span>
          <span className="tab-badge-count">{vaultItems.filter((i) => i.kind === 'goal').length}</span>
        </button>

        <button
          className={`library-tab ${activeTab === 'guides' ? 'active' : ''}`}
          onClick={() => { onTabChange('guides'); onCategoryChange('All'); }}
        >
          <span>Guides & Deep Dives</span>
          <span className="tab-badge-count">{clinicalGuides.length}</span>
        </button>

        <button
          className={`library-tab ${activeTab === 'glp_info' ? 'active' : ''}`}
          onClick={() => { onTabChange('glp_info'); onCategoryChange('All'); }}
        >
          <span>GLP-1 Information</span>
          <span className="tab-badge-count">{glpInfoItems.length}</span>
        </button>

        <button
          className={`library-tab ${activeTab === 'extra_info' ? 'active' : ''}`}
          onClick={() => { onTabChange('extra_info'); onCategoryChange('All'); }}
        >
          <span>Extra Information</span>
          <span className="tab-badge-count">{extraInfoItems.length}</span>
        </button>
      </div>

      {/* Format Segmented Control exclusively for GLP-1 Information */}
      {activeTab === 'glp_info' && (
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.25rem',
            padding: '0.28rem',
            background: '#F1F5F9',
            border: '1px solid #E2E8F0',
            borderRadius: '10px',
            marginBottom: '1rem',
            flexWrap: 'wrap',
          }}
        >
          {(
            [
              { id: 'all', label: 'All Resources', count: glpFormatCounts.all, icon: null },
              { id: 'video', label: 'Video & Podcast Lectures', count: glpFormatCounts.video, icon: <PlayCircle size={13} /> },
              { id: 'book', label: 'Clinical Books', count: glpFormatCounts.book, icon: <BookOpen size={13} /> },
              { id: 'chapter', label: 'Book Chapters', count: glpFormatCounts.chapter, icon: <FileText size={13} /> },
            ] as const
          ).map((opt) => {
            const active = glpFormat === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleGlpFormatSelect(opt.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.42rem 0.78rem',
                  borderRadius: '7px',
                  border: active ? '1px solid #E2E8F0' : '1px solid transparent',
                  background: active ? '#FFFFFF' : 'transparent',
                  color: active ? '#0F172A' : '#475569',
                  fontSize: '0.8rem',
                  fontWeight: active ? 700 : 600,
                  cursor: 'pointer',
                  boxShadow: active ? '0 1px 2px rgba(15, 23, 42, 0.05)' : 'none',
                }}
              >
                {opt.icon}
                <span>{opt.label}</span>
                <span
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    padding: '0.06rem 0.42rem',
                    borderRadius: '999px',
                    background: active ? '#F5F3FF' : '#E2E8F0',
                    color: active ? 'var(--primary)' : '#475569',
                  }}
                >
                  {opt.count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Search Input */}
      <div className="search-container">
        <Search className="search-icon-pos" size={18} />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={`Search ${activeDataset.length} entries...`}
          className="search-input-field"
        />
      </div>

      {matchingGlpCountOnOtherTab > 0 && (
        <div
          onClick={() => {
            onTabChange('glp_info');
            onCategoryChange('All');
          }}
          style={{
            marginBottom: '1rem',
            padding: '0.72rem 1.05rem',
            borderRadius: '10px',
            background: '#F8FAFC',
            border: '1px solid #E2E8F0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            cursor: 'pointer',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontSize: '0.84rem', color: '#334155' }}>
            <BookOpen size={15} style={{ color: 'var(--primary)', flexShrink: 0 }} />
            <span>
              <strong>{matchingGlpCountOnOtherTab}</strong> matching clinical chapters, lectures, and books available in <strong>GLP-1 Information</strong>.
            </span>
          </div>
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--primary)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
            <span>View GLP-1 Library</span>
            <ArrowRight size={13} />
          </span>
        </div>
      )}

      {/* Category Chips */}
      <div className="filter-chips-list">
        {categories.map((cat) => (
          <button
            key={cat}
            className={`chip ${category === cat ? 'active' : ''}`}
            onClick={() => onCategoryChange(cat)}
          >
            <span>{cat}</span>
            {cat !== 'All' && (
              <span className="tab-badge-count">
                {activeDataset.filter((c) => c.category === cat).length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className="compounds-grid">
        {filteredCompounds.map((item, idx) => {
          const rawOverview =
            item.overview ||
            (item.body
              ? item.body.split('\n').find((l) => l.trim().length > 25) || item.body.slice(0, 140)
              : 'Clinical peptide monograph, dosing parameters, and research context.');

          const overviewText = cleanCardPreview(rawOverview);

          const ctaLabel =
            item.kind === 'guide'
              ? 'Read Guide'
              : item.kind === 'goal'
              ? 'View Pathway'
              : item.kind === 'glp_transcript'
              ? item.isYouTube
                ? 'Watch & Read'
                : 'Read Transcript'
              : item.kind === 'glp_book'
              ? item.category === 'Clinical Books'
                ? 'Open Book'
                : 'Read Chapter'
              : item.kind === 'extra_info'
              ? item.pdfUrl
                ? 'Open PDF'
                : 'Open Lecture'
              : 'View Monograph';

          return (
            <div
              key={item.id || item.name + idx}
              className="compound-item-card"
              onClick={() => onSelectCompound(item)}
            >
              {item.kind === 'glp_transcript' && (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.32rem',
                    fontSize: '0.69rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    color: item.isYouTube ? '#0F172A' : '#4338CA',
                    background: item.isYouTube ? '#F1F5F9' : '#EEF2FF',
                    borderRadius: '5px',
                    padding: '0.16rem 0.5rem',
                    marginBottom: '0.5rem',
                    alignSelf: 'flex-start',
                  }}
                >
                  {item.isYouTube ? <PlayCircle size={11} /> : <Headphones size={11} />}
                  <span>{item.isYouTube ? 'Video Lecture' : 'Podcast'}</span>
                </div>
              )}

              <h3 className="compound-item-title">{item.name}</h3>
              <p className="compound-item-subtitle">{item.fullName || item.aka || item.category}</p>
              <p className="compound-item-overview">{overviewText}</p>
              <div className="compound-item-footer">
                <span className="badge-tag">{item.category}</span>
                <span
                  style={{
                    marginLeft: 'auto',
                    color: 'var(--primary)',
                    fontWeight: 700,
                    fontSize: '0.84rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.28rem',
                  }}
                >
                  <span>{ctaLabel}</span>
                  <ArrowRight size={13} />
                </span>
              </div>
            </div>
          );
        })}

        {filteredCompounds.length === 0 && (
          <div style={{ gridColumn: '1 / -1', padding: '3.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            No entries found matching your search.
          </div>
        )}
      </div>
    </div>
  );
}
