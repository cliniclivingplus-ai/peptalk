import { NextRequest, NextResponse } from 'next/server';
import { allCompounds } from '@/lib/data/compounds';
import { protocols } from '@/lib/data/protocols';
import { clinicalGuides } from '@/lib/data/guides';
import { glpInfoItems } from '@/lib/data/glpInfo';
import { searchInternalKnowledge, searchSupplementVault } from '@/lib/ragService';
import { verifySessionToken, isValidClinicEmail, SESSION_COOKIE_NAME } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DEFAULT_BRIDGE_SECRET = 'clp-clinical-bridge-2026';

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, x-clp-bridge-secret',
  };
}

function isAuthorizedBridge(req: NextRequest): boolean {
  const expectedSecret = (process.env.CLP_BRIDGE_SECRET || DEFAULT_BRIDGE_SECRET).trim();
  const providedSecret = (req.headers.get('x-clp-bridge-secret') || '').trim();
  if (providedSecret && providedSecret === expectedSecret) {
    return true;
  }
  const sessionCookie = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(sessionCookie);
  return !!(session && isValidClinicEmail(session.email));
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() });
}

export async function GET(req: NextRequest) {
  if (!isAuthorizedBridge(req)) {
    return NextResponse.json(
      { error: 'UNAUTHORIZED', message: 'Valid x-clp-bridge-secret header required.' },
      { status: 401, headers: corsHeaders() }
    );
  }
  return NextResponse.json(
    {
      status: 'ok',
      service: 'PepTalk Clinical Bridge',
      compounds: allCompounds.length,
      protocols: protocols.length,
    },
    { headers: corsHeaders() }
  );
}

export async function POST(req: NextRequest) {
  if (!isAuthorizedBridge(req)) {
    return NextResponse.json(
      { error: 'UNAUTHORIZED', message: 'Valid x-clp-bridge-secret header required.' },
      { status: 401, headers: corsHeaders() }
    );
  }

  try {
    const body = await req.json();
    const query = String(body?.query || '').trim();
    const conditionContext = String(body?.conditionContext || '').trim();
    const maxResults = Math.min(Math.max(Number(body?.maxResults) || 10, 3), 20);

    if (!query) {
      return NextResponse.json(
        { error: 'INVALID_INPUT', message: 'query is required.' },
        { status: 400, headers: corsHeaders() }
      );
    }

    const combinedSearch = conditionContext ? `${query} ${conditionContext}` : query;
    const ragDocs = searchInternalKnowledge(query, maxResults, conditionContext);
    const supplementDocs = searchSupplementVault(combinedSearch, 6);

    const tokens = combinedSearch
      .toLowerCase()
      .replace(/[^\w\s-]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 2);

    // Match structured Peptide Compounds for direct clickable cards
    const peptidePool = [
      ...allCompounds.filter((c) => c.kind !== 'supplement'),
      ...clinicalGuides,
      ...glpInfoItems,
    ];

    const scoredCompounds = peptidePool
      .map((c) => {
        const nameLower = (c.name || '').toLowerCase();
        const akaLower = `${c.fullName || ''} ${c.aka || ''}`.toLowerCase();
        const catLower = (c.category || '').toLowerCase();
        const textLower = `${c.tagline || ''} ${c.overview || ''} ${c.mechanism || ''} ${(c.contexts || []).join(' ')}`.toLowerCase();

        let score = 0;
        if (combinedSearch.toLowerCase().includes(nameLower) && nameLower.length >= 3) score += 80;
        for (const t of tokens) {
          if (nameLower.includes(t)) score += 30;
          if (akaLower.includes(t)) score += 18;
          if (catLower.includes(t)) score += 14;
          if (textLower.includes(t)) score += 6;
        }
        return { item: c, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8)
      .map(({ item, score }) => {
        const key = item.id || item.name;
        return {
          id: key,
          name: item.name,
          kind: item.kind || 'peptide',
          category: item.category,
          tagline: item.tagline || item.fullName || '',
          overview: (item.overview || item.body || '').slice(0, 420),
          dosing: (item.dosing || item.dosageRanges || '').slice(0, 280),
          mechanism: (item.mechanism || item.mechanismOfAction || '').slice(0, 320),
          score,
          deepLinkPath: `/?compound=${encodeURIComponent(key)}`,
          calculatorPath: `/?view=calculator&compound=${encodeURIComponent(item.name)}`,
          askAiPath: `/?q=${encodeURIComponent(`Provide a targeted clinical protocol using ${item.name} for: ${query}`)}`,
        };
      });

    // Match structured Vetted Protocols
    const scoredProtocols = protocols
      .map((p) => {
        const nameLower = (p.name || '').toLowerCase();
        const textLower = `${p.subtitle || ''} ${p.tagline || ''} ${p.summary || ''} ${p.whatDoesItDo || ''} ${p.instructions || ''}`.toLowerCase();
        let score = 0;
        if (combinedSearch.toLowerCase().includes(nameLower) && nameLower.length >= 4) score += 70;
        for (const t of tokens) {
          if (nameLower.includes(t)) score += 28;
          if (textLower.includes(t)) score += 8;
        }
        return { proto: p, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map(({ proto, score }) => ({
        id: proto.id,
        name: proto.name,
        subtitle: proto.subtitle || proto.tagline || '',
        summary: (proto.summary || proto.whatDoesItDo || proto.corePrinciple || '').slice(0, 380),
        cycleInfo: proto.cycleInfo || '',
        score,
        deepLinkPath: `/?protocol=${encodeURIComponent(proto.id)}`,
      }));

    // Match Supplement / Botanical Vault items
    const scoredSupplements = allCompounds
      .filter((c) => c.kind === 'supplement')
      .map((s) => {
        const nameLower = (s.name || '').toLowerCase();
        const textLower = `${s.aka || ''} ${s.category || ''} ${s.overview || ''} ${s.body || ''}`.toLowerCase();
        let score = 0;
        if (combinedSearch.toLowerCase().includes(nameLower) && nameLower.length >= 3) score += 60;
        for (const t of tokens) {
          if (nameLower.includes(t)) score += 24;
          if (textLower.includes(t)) score += 5;
        }
        return { item: s, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map(({ item, score }) => {
        const key = item.id || item.name;
        return {
          id: key,
          name: item.name,
          category: item.category,
          overview: (item.overview || item.body || '').slice(0, 320),
          score,
          deepLinkPath: `/?compound=${encodeURIComponent(key)}`,
        };
      });

    return NextResponse.json(
      {
        compounds: scoredCompounds,
        protocols: scoredProtocols,
        supplements: scoredSupplements,
        ragPassages: ragDocs,
        supplementPassages: supplementDocs,
        chatDeepLinkPath: `/?q=${encodeURIComponent(`Based on clinical presentation (${query}), design a comprehensive phased peptide protocol with dosing, reconstitution, lab monitoring, and contraindications.`)}`,
      },
      { headers: corsHeaders() }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: 'SERVER_ERROR', message: err?.message || 'Bridge search error' },
      { status: 500, headers: corsHeaders() }
    );
  }
}
