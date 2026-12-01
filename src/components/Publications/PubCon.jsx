import React, { useMemo, useState } from "react";
import { useDataLoader } from "../../hooks/useDataLoader";
import { useSmoothFollow } from "../../hooks/useSmoothFollow";
import { Link } from "react-router-dom";

const TYPES = [
  { id: 'journal', label: 'Journal', heading: 'Journal Publications' },
  { id: 'international', label: 'International Conference', heading: 'International Conference' },
  { id: 'national', label: 'National Conference', heading: 'National Conference Presentation' },
];

const SORTS = [
  { id: 'year-desc', label: 'Year (newest first)' },
  { id: 'year-asc', label: 'Year (oldest first)' },
  { id: 'title-asc', label: 'Title (A–Z)' },
];

function blogPath(slug) {
  return `/publications/${slug}`;
}

function asArray(data) {
  return Array.isArray(data) ? data : [];
}

function sortItems(items, sortBy) {
  const year = (item) => Number(item.date) || 0;
  if (sortBy === 'title-asc') {
    return [...items].sort((a, b) => (a.title || '').localeCompare(b.title || '', undefined, { sensitivity: 'base' }));
  }
  if (sortBy === 'year-asc') {
    // Data is stored newest-first, so reverse before the (stable) sort to also flip order within a year.
    return [...items].reverse().sort((a, b) => year(a) - year(b));
  }
  return [...items].sort((a, b) => year(b) - year(a));
}

function Chevron({ open }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden="true"
      className={`h-4 w-4 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`}
    >
      <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.06l3.71-3.83a.75.75 0 111.08 1.04l-4.25 4.39a.75.75 0 01-1.08 0L5.21 8.27a.75.75 0 01.02-1.06z" clipRule="evenodd" />
    </svg>
  );
}

function FacetGroup({ title, options, selected, onToggle, defaultOpen = true, className = '' }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between rounded-md py-1 text-left"
      >
        <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
          {title}
          {selected.length > 0 && (
            <span className="rounded-full bg-slate-900 px-1.5 py-px text-[10px] font-semibold leading-4 text-white">
              {selected.length}
            </span>
          )}
        </span>
        <Chevron open={open} />
      </button>

      {open && (
        <ul className="mt-1 max-h-64 space-y-0.5 overflow-y-auto">
          {options.map(({ value, label, count }) => {
            const checked = selected.includes(value);
            const empty = count === 0 && !checked;
            return (
              <li key={value}>
                <label
                  className={`flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-slate-100 ${
                    empty ? 'text-slate-400' : 'text-slate-700'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggle(value)}
                    className="h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 accent-slate-900"
                  />
                  <span className="flex-1">{label}</span>
                  <span className="text-xs tabular-nums text-slate-400">{count}</span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function PubConCard({ slug, title, href, journal, conference, authors, date, podcast, podcast_status }) {
  const [isPodcastOpen, setIsPodcastOpen] = useState(false);

  const venueLine =
    journal != null && String(journal).trim()
      ? date ? `${journal}, ${date}` : journal
      : conference != null && String(conference).trim()
        ? date ? `${conference}, ${date}` : conference
        : date || null;

  return (
    <div className="bg-white px-3 py-1.5 rounded-sm border-l-4 border-slate-600 hover:shadow-md transition">
      <div className="flex flex-col">
        <h2 className="text-[16px] font-semibold">
          {href ? (
            <a href={href} target="_blank" rel="noopener noreferrer" className="text-inherit no-underline hover:underline">
              {title}
            </a>
          ) : title}
        </h2>
        {venueLine && <p className="text-[14px] text-gray-500 italic">{venueLine}</p>}
        <p className="text-[14px] text-gray-600">{authors}</p>

        <div className="flex flex-row gap-3 items-center mt-1.5 text-[14px]">
          {slug && (
            <Link to={blogPath(slug)} className="text-blue-600 no-underline hover:underline">Blog</Link>
          )}
          {podcast && (
            podcast_status ? (
              <button
                type="button"
                onClick={() => setIsPodcastOpen(p => !p)}
                className="text-blue-600 hover:underline"
              >
                {isPodcastOpen ? "Hide Podcast" : "Podcast"}
              </button>
            ) : (
              <div className="text-blue-500">Podcast</div>
            )
          )}
        </div>

        {podcast && isPodcastOpen && (
          <audio controls preload="none" className="w-full mt-3">
            <source src={podcast} type="audio/mp4" />
            <source src={podcast} type="audio/mpeg" />
            Your browser does not support the audio element.
          </audio>
        )}
      </div>
    </div>
  );
}

export default function PubCon() {
  const { data: publicationsData, loading: pubLoading } = useDataLoader('publicationsData');
  const { data: internationalData, loading: intLoading } = useDataLoader('internationalData');
  const { data: nationalData, loading: natLoading } = useDataLoader('nationalData');

  const [selectedTypes, setSelectedTypes] = useState([]);
  const [selectedYears, setSelectedYears] = useState([]);
  const [titleSearch, setTitleSearch] = useState('');
  const [selectedAuthor, setSelectedAuthor] = useState(null);
  const [selectedKeyword, setSelectedKeyword] = useState(null);
  const [sortBy, setSortBy] = useState('year-desc');
  // Mobile only: the filter panel is collapsed behind a button so the list shows first.
  const [filtersOpen, setFiltersOpen] = useState(false);

  const loading = pubLoading || intLoading || natLoading;
  const { trackRef: sidebarRef, boxRef: sidebarBoxRef } = useSmoothFollow({ enabled: !loading });

  const datasets = useMemo(() => ({
    journal: asArray(publicationsData),
    international: asArray(internationalData),
    national: asArray(nationalData),
  }), [publicationsData, internationalData, nationalData]);

  const { years, keywords } = useMemo(() => {
    const yearSet = new Set();
    const authorSet = new Set();
    const kwSet = new Set();
    Object.values(datasets).flat().forEach(item => {
      if (item.date) yearSet.add(String(item.date));
      const fa = item.authors?.split(',')[0]?.trim();
      if (fa) authorSet.add(fa);
      (item.keywords || []).forEach(k => kwSet.add(k));
    });
    return {
      years: Array.from(yearSet).sort((a, b) => Number(b) - Number(a)),
      firstAuthors: Array.from(authorSet).sort(),
      keywords: Array.from(kwSet).sort(),
    };
  }, [datasets]);

  // Filters other than type and year.
  const matchesBase = useMemo(() => {
    const q = titleSearch.trim().toLowerCase();
    return (item) => {
      if (q && !item.title?.toLowerCase().includes(q)) return false;
      if (selectedAuthor) {
        const fa = item.authors?.split(',')[0]?.trim();
        if (fa !== selectedAuthor) return false;
      }
      if (selectedKeyword && !item.keywords?.includes(selectedKeyword)) return false;
      return true;
    };
  }, [titleSearch, selectedAuthor, selectedKeyword]);

  const matchesYear = (item) => selectedYears.length === 0 || selectedYears.includes(String(item.date));
  const typeActive = (id) => selectedTypes.length === 0 || selectedTypes.includes(id);

  // Each facet's counts apply every other active filter, so a count is the number of results you get by checking it.
  const yearOptions = useMemo(() => {
    const counts = {};
    TYPES.forEach(({ id }) => {
      if (!typeActive(id)) return;
      datasets[id].forEach(item => {
        if (!matchesBase(item)) return;
        const y = String(item.date);
        counts[y] = (counts[y] || 0) + 1;
      });
    });
    return years.map(y => ({ value: y, label: y, count: counts[y] || 0 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datasets, years, matchesBase, selectedTypes]);

  const typeOptions = useMemo(() => (
    TYPES.map(({ id, label }) => ({
      value: id,
      label,
      count: datasets[id].filter(item => matchesBase(item) && matchesYear(item)).length,
    }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ), [datasets, matchesBase, selectedYears]);

  const sections = useMemo(() => (
    TYPES.filter(({ id }) => typeActive(id)).map(type => ({
      ...type,
      items: sortItems(datasets[type.id].filter(item => matchesBase(item) && matchesYear(item)), sortBy),
    }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ), [datasets, matchesBase, selectedTypes, selectedYears, sortBy]);

  const resultCount = sections.reduce((sum, s) => sum + s.items.length, 0);

  const activeFilterCount =
    selectedTypes.length + selectedYears.length + (selectedKeyword ? 1 : 0) +(titleSearch.trim() ? 1 : 0) + (selectedAuthor ? 1 : 0);
  const hasActiveFilters = activeFilterCount > 0;

  const clearFilters = () => {
    setSelectedTypes([]);
    setSelectedYears([]);
    setTitleSearch('');
    setSelectedAuthor(null);
    setSelectedKeyword(null);
  };

  const toggleIn = (setter) => (value) => {
    setter(prev => prev.includes(value) ? prev.filter(v => v !== value) : [...prev, value]);
  };
  const toggleType = toggleIn(setSelectedTypes);
  const toggleYear = toggleIn(setSelectedYears);
  // Single-select: clicking a keyword replaces the current one; clicking it again clears it.
  const toggleKeyword = (kw) => setSelectedKeyword(prev => (prev === kw ? null : kw));

  if (loading) {
    return (
      <div className="container pt-32 text-center">
        <p className="text-gray-600">Loading publications data...</p>
      </div>
    );
  }

  return (
    <>
      <header className="py-5">
        <div className="container">
          <h1 className="pagetitle">Publications and Proceedings</h1>
          <div className="divider" />
        </div>
      </header>

      <main className="py-1">
        <div className="container flex flex-col lg:flex-row gap-8">

          {/* Sidebar */}
          <aside ref={sidebarRef} className="lg:w-64 shrink-0 lg:self-start lg:order-2">

            {/* Mobile filter toggle */}
            <button
              type="button"
              onClick={() => setFiltersOpen(o => !o)}
              aria-expanded={filtersOpen}
              aria-controls="publication-filters"
              className="lg:hidden flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white/80 px-4 py-3 shadow-sm"
            >
              <span className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-600">
                Filters
                {activeFilterCount > 0 && (
                  <span className="rounded-full bg-slate-900 px-1.5 py-px text-[10px] font-semibold leading-4 text-white">
                    {activeFilterCount}
                  </span>
                )}
              </span>
              <Chevron open={filtersOpen} />
            </button>

            <div
              id="publication-filters"
              ref={sidebarBoxRef}
              className={`${filtersOpen ? 'mt-2' : 'hidden'} lg:mt-0 lg:block lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:will-change-transform lg:transition-transform lg:duration-500 lg:ease-out motion-reduce:transition-none space-y-4 rounded-xl border border-slate-200 bg-white/80 p-4 shadow-lg shadow-slate-200/80`}
            >
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="w-full rounded-md border border-blue-300 px-3 py-2 text-sm font-medium text-blue-600 hover:bg-slate-200 transition-colors"
                >
                  Reset filters
                </button>
              )}

              {/* Type */}
              <FacetGroup
                title="Type"
                options={typeOptions}
                selected={selectedTypes}
                onToggle={toggleType}
              />

              {/* Year */}
              <FacetGroup
                title="Year"
                options={yearOptions}
                selected={selectedYears}
                onToggle={toggleYear}
                defaultOpen={false}
                className="border-t border-slate-200 pt-4"
              />

              {/* Title search */}
              <div className="border-t border-slate-200 pt-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Search Title</h2>
                <input
                  type="text"
                  placeholder="Search titles..."
                  value={titleSearch}
                  onChange={e => setTitleSearch(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              {/* First Author chips */}
              {/* <div className="border-t border-slate-200 pt-4">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-2">First Author</h2>
                <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                  {firstAuthors.map(author => (
                    <button
                      key={author}
                      type="button"
                      onClick={() => setSelectedAuthor(prev => prev === author ? null : author)}
                      className={`rounded bg-slate-100 px-2 py-0.5 text-xs font-medium transition-colors ${
                        selectedAuthor === author
                          ? 'ring-2 ring-sky-500 ring-offset-1 bg-sky-100 text-sky-800'
                          : 'text-slate-700 hover:bg-slate-300'
                      }`}
                    >
                      {author}
                    </button>
                  ))}
                </div>
              </div> */}

              {/* Keywords */}
              <div className="border-t border-slate-200 pt-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Keywords</h2>
                <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                  {keywords.map(kw => (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => toggleKeyword(kw)}
                      className={`text-start rounded bg-slate-100 px-2 py-0.5 text-xs font-medium transition-colors ${
                        selectedKeyword === kw
                          ? 'ring-2 ring-sky-500 ring-offset-1 bg-sky-100 text-sky-800'
                          : 'text-slate-700 hover:bg-slate-300'
                      }`}
                    >
                      #{kw}
                    </button>
                  ))}
                </div>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="w-full rounded-md border border-blue-300 px-3 py-2 text-sm font-medium text-blue-600 hover:bg-slate-200 transition-colors"
                >
                  Reset filters
                </button>
              )}
            </div>
          </aside>

          {/* Main content */}
          <div className="min-w-0 flex-1 lg:order-1">

            {/* Result count + sort */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <p className="text-sm text-slate-500">
                <span className="font-semibold text-slate-700 tabular-nums">{resultCount}</span> publications
              </p>
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <span className="font-medium">Sort by</span>
                <select
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value)}
                  className="cursor-pointer rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  {SORTS.map(({ id, label }) => (
                    <option key={id} value={id}>{label}</option>
                  ))}
                </select>
              </label>
            </div>

            {sections.map(({ id, heading, items }) => (
              <section key={id} id={id} className="scroll-mt-24 mb-16">
                <h2 className="sectiontitle text-2xl font-bold mb-4">{heading}</h2>
                {items.length === 0 ? (
                  <p className="text-slate-500 py-4">No results match the current filters.</p>
                ) : (
                  <div className="space-y-3">
                    {items.map(item => <PubConCard key={item.id} {...item} />)}
                  </div>
                )}
              </section>
            ))}

          </div>
        </div>
      </main>
    </>
  );
}
