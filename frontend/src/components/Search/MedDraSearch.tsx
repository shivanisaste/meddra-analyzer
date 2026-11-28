import React, { useState, useCallback } from 'react';
import axios from 'axios';
import { MedDraCodeEntry } from '@/types';
import {
  Search,
  Database,
  Filter,
  Table,
  ExternalLink
} from 'lucide-react';

interface MedDraSearchProps {
  onTermSelect?: (entry: MedDraCodeEntry) => void;
}

export function MedDraSearch({ onTermSelect }: MedDraSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<MedDraCodeEntry[]>([]);
  const [levelFilter, setLevelFilter] = useState<'LLT' | 'PT' | 'HLT' | 'HLGT' | 'SOC' | 'all'>('all');
  const [exactOnly, setExactOnly] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = useCallback(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    setIsSearching(true);
    axios.get<{ results: MedDraCodeEntry[]; totalMatches: number; subscriberId: string; version: string }>('/api/meddra/search', {
      params: {
        term: query,
        subscriberId: 'sub-001',
        level: levelFilter === 'all' ? undefined : levelFilter,
        exactOnly,
      },
    })
      .then((response) => {
        setResults(response.data.results);
        setIsSearching(false);
      })
      .catch((err) => {
        console.error('MedDRA search failed:', err);
        setResults([]);
        setIsSearching(false);
      });
  }, [query, exactOnly, levelFilter]);

  const handleLevelChange = (level: 'LLT' | 'PT' | 'HLT' | 'HLGT' | 'SOC' | 'all') => {
    setLevelFilter(level);
    handleSearch();
  };

  const handleExactToggle = () => {
    setExactOnly(!exactOnly);
    handleSearch();
  };

  const handleResultClick = (entry: MedDraCodeEntry) => {
    onTermSelect?.(entry);
  };

  return (
    <div className="flex-1 flex flex-col bg-white rounded-2xl border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-gray-100 bg-gray-50">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600">
            <Search className="w-4 h-4" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">Search MedDRA Terms</h2>
        </div>
        <p className="text-sm text-gray-500">
          Search the MedDRA terminology database. <strong className="text-gray-700">Note:</strong> Results come from your connected MedDRA dictionary.
        </p>
      </div>

      {/* Search Controls */}
      <div className="p-6 border-b border-gray-100 bg-white">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 min-w-[200px]">
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Enter medical term (e.g., headache, myocardial infarction)..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-600">
                <input
                  type="checkbox"
                  checked={exactOnly}
                  onChange={handleExactToggle}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                Exact match only
              </label>

              <button
                onClick={handleSearch}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={!query.trim()}
              >
                <Search className="w-4 h-4" /> Search
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <label className="text-sm font-medium text-gray-600">Level:</label>
            {[
              { label: 'All', value: 'all' },
              { label: 'LLT', value: 'LLT' },
              { label: 'PT', value: 'PT' },
              { label: 'HLT', value: 'HLT' },
              { label: 'HLGT', value: 'HLGT' },
              { label: 'SOC', value: 'SOC' },
            ].map(({ label, value }) => (
              <button
                key={value}
                onClick={() => handleLevelChange(value as any)}
                className={`px-3 py-1 rounded-md text-sm font-medium transition-colors border ${
                  levelFilter === value
                    ? 'bg-blue-100 border-blue-200 text-blue-700'
                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="flex-1 overflow-y-auto p-6">
        {isSearching && (
          <div className="flex flex-col items-center justify-center h-48 gap-2">
            <Database className="w-8 h-8 text-gray-300 animate-spin" />
            <p className="text-sm text-gray-500">Searching...</p>
          </div>
        )}

        {!isSearching && query.trim() && results.length === 0 && (
          <div className="flex flex-col items-center justify-center h-64 gap-3 text-center">
            <Database className="w-12 h-12 text-gray-200" />
            <h3 className="text-lg font-medium text-gray-800">No results found</h3>
            <p className="text-sm text-gray-500">Try a different term or disable exact match</p>
          </div>
        )}

        {!isSearching && results.length > 0 && (
          <div className="rounded-xl border border-gray-100 bg-white shadow-sm">
            <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">{results.length} result{results.length > 1 ? 's' : ''} found</span>
              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                Connected Dictionary
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase border-b border-gray-100">Level</th>
                    <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase border-b border-gray-100">Term</th>
                    <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase border-b border-gray-100">Code</th>
                    <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase border-b border-gray-100 text-center">Match</th>
                    <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase border-b border-gray-100 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {results.map((entry) => (
                    <tr key={`${entry.code}-${entry.level}`} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white ${entry.level === 'LLT' ? 'bg-green-600' : 'bg-blue-600'}`}>
                            {entry.level}
                          </div>
                          <span className="text-sm text-gray-600 font-medium">{entry.term}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs font-mono text-gray-400">{entry.code}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-xs font-mono text-gray-400">{entry.code}</div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`px-2 py-1 rounded text-xs font-bold ${
                          exactOnly ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                        }`}>
                          {exactOnly ? 'Exact' : 'Contains'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleResultClick(entry)}
                          className="text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline flex items-center justify-end gap-1"
                        >
                          Select <ExternalLink className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!query.trim() && (
          <div className="text-center py-16 opacity-50">
            <Database className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-600">Enter a search term</h3>
            <p className="text-sm text-gray-400 mt-1">Search MedDRA terminology to find coding matches</p>
          </div>
        )}
      </div>
    </div>
  );
}
