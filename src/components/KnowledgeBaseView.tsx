'use client';

import React, { useMemo } from 'react';
import { Compound, KbTabType } from '@/types';
import { Search } from 'lucide-react';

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

  const activeDataset = useMemo(() => {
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

  return (
    <div>
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Knowledge Base</h1>
          <p className="page-subtitle">
            Curated peptide monographs, full clinical mechanisms, reconstitution guidelines, and research papers extracted from PepPal.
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

      {/* Search Input */}
      <div className="search-container">
        <Search className="search-icon-pos" size={18} />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={`Search across ${activeDataset.length} entries...`}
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
            padding: '0.75rem 1.1rem',
            borderRadius: '12px',
            background: '#F5F3FF',
            border: '1px solid #DDD6FE',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            cursor: 'pointer',
            flexWrap: 'wrap',
          }}
        >
          <span style={{ fontSize: '0.86rem', fontWeight: 600, color: '#3730A3' }}>
            📚 <strong>{matchingGlpCountOnOtherTab}</strong> matching clinical chapters & medical books also found in <strong>GLP-1 Information</strong>.
          </span>
          <span style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--primary)' }}>
            Explore GLP-1 Information →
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
          const overviewText =
            item.overview ||
            (item.body
              ? item.body.split('\n').find((l) => l.trim().length > 25) || item.body.slice(0, 120)
              : 'Complete clinical peptide monograph, dosing parameters, and research context.');

          return (
            <div
              key={item.id || item.name + idx}
              className="compound-item-card"
              onClick={() => onSelectCompound(item)}
            >
              <h3 className="compound-item-title">{item.name}</h3>
              <p className="compound-item-subtitle">{item.fullName || item.aka || item.category}</p>
              <p className="compound-item-overview">{overviewText}</p>
              <div className="compound-item-footer">
                <span className="badge-tag">{item.category}</span>
                <span style={{ marginLeft: 'auto', color: 'var(--primary)', fontWeight: 700, fontSize: '0.88rem' }}>
                  {item.kind === 'guide'
                    ? 'Read Full Guide →'
                    : item.kind === 'goal'
                    ? 'View Goal Stack →'
                    : item.kind === 'glp_book'
                    ? item.category === 'Complete Clinical Books'
                      ? 'Open Full Book →'
                      : 'Read GLP-1 Chapter →'
                    : item.kind === 'extra_info'
                    ? item.pdfUrl
                      ? 'Open PDF →'
                      : 'Watch & Read Transcript →'
                    : 'View Monograph →'}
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
