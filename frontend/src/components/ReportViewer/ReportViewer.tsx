import React, { useState, useEffect, useRef } from 'react';
import { IdentifiedTerm, MedicalReport } from '@/types';
import { MedDraTooltip } from '@/components/MedDraTooltip/MedDraTooltip';
import { FileText, Search, Highlighter, Download, Eye, EyeOff } from 'lucide-react';

interface ReportViewerProps {
  report: MedicalReport | null;
  onTermClick: (term: IdentifiedTerm) => void;
  onTermHover: (term: IdentifiedTerm | null) => void;
  selectedTerm: IdentifiedTerm | null;
  hoveredTerm: IdentifiedTerm | null;
  setHoveredTerm: (term: IdentifiedTerm | null) => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  disease: 'bg-red-100 border-red-300 text-red-800',
  symptom: 'bg-yellow-100 border-yellow-300 text-yellow-800',
  diagnosis: 'bg-blue-100 border-blue-300 text-blue-800',
  adverse_event: 'bg-purple-100 border-purple-300 text-purple-800',
  medical_condition: 'bg-green-100 border-green-300 text-green-800',
};

const CATEGORY_LABELS: Record<string, string> = {
  disease: 'Disease',
  symptom: 'Symptom',
  diagnosis: 'Diagnosis',
  adverse_event: 'Adverse Event',
  medical_condition: 'Medical Condition',
};

export function ReportViewer({
  report,
  onTermClick,
  onTermHover,
  selectedTerm,
  hoveredTerm,
  setHoveredTerm,
}: ReportViewerProps) {
  const [showHighlights, setShowHighlights] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  if (!report) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50 rounded-2xl">
        <div className="text-center p-8">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-600">No Report Loaded</h3>
          <p className="text-sm text-gray-400 mt-1">Upload a medical report to begin analysis</p>
        </div>
      </div>
    );
  }

  // Highlight terms in the text
  const renderHighlightedText = () => {
    if (!report.extractedText) return <span className="text-gray-500">No text extracted</span>;

    const terms = [...report.identifiedTerms].sort((a, b) => a.startIndex - b.startIndex);
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;

    terms.forEach((term, index) => {
      // Add text before this term
      if (term.startIndex > lastIndex) {
        parts.push(
          <span key={`text-${index}`}>
            {report.extractedText.slice(lastIndex, term.startIndex)}
          </span>
        );
      }

      // Add the highlighted term
      const isHovered = hoveredTerm?.id === term.id;
      const isSelected = selectedTerm?.id === term.id;

      parts.push(
        <span
          key={`term-${term.id}`}
          className={`relative inline-block cursor-pointer transition-all duration-150 ${
            showHighlights
              ? `${CATEGORY_COLORS[term.category || 'medical_condition']} rounded px-0.5`
              : ''
          } ${isSelected ? 'ring-2 ring-blue-500' : ''} ${isHovered ? 'ring-2 ring-yellow-400 scale-[1.02]' : ''}`}
          onMouseEnter={() => {
            if (showHighlights) {
              setHoveredTerm(term);
              onTermHover(term);
            }
          }}
          onMouseLeave={() => {
            setHoveredTerm(null);
            onTermHover(null);
          }}
          onClick={() => onTermClick(term)}
          title={showHighlights ? 'Click for details' : ''}
        >
          {report.extractedText.slice(term.startIndex, term.endIndex)}
        </span>
      );
      lastIndex = term.endIndex;
    });

    // Add remaining text
    if (lastIndex < report.extractedText.length) {
      parts.push(
        <span key="text-end">
          {report.extractedText.slice(lastIndex)}
        </span>
      );
    }

    return <>{parts}</>;
  };

  const filteredTerms = report.identifiedTerms.filter(term =>
    term.verbatimTerm.toLowerCase().includes(searchQuery.toLowerCase()) ||
    term.meddraCoding?.pt?.term?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    term.meddraCoding?.llt?.term?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex-1 flex flex-col bg-white rounded-2xl border border-gray-200 overflow-hidden">
      {/* Toolbar */}
      <div className="p-4 border-b border-gray-100 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-3">
          <h3 className="font-semibold text-gray-800">Report Viewer</h3>
          <span className="bg-blue-100 text-blue-700 text-xs px-2 py-1 rounded-full font-medium">
            {report.fileName}
          </span>
        </div>

        <div className="flex-1 max-w-md mx-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search terms in report..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <button
            onClick={() => setShowHighlights(!showHighlights)}
            className={`p-2 rounded-lg transition-colors flex items-center gap-1 text-sm ${
              showHighlights
                ? 'bg-blue-100 text-blue-700'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
            title={showHighlights ? 'Hide highlights' : 'Show highlights'}
          >
            <Highlighter className="w-4 h-4" />
            <span className="hidden sm:inline">Highlights</span>
          </button>

          <div className="flex items-center gap-1 text-xs text-gray-500 px-3 py-1 bg-gray-50 rounded-lg">
            <span>{report.identifiedTerms.length} terms identified</span>
            <span className="mx-1">|</span>
            <span className="text-blue-600">{report.codedTermsCount} coded</span>
            <span className="mx-1">|</span>
            <span className="text-green-600">{report.approvedTermsCount} approved</span>
          </div>
        </div>
      </div>

      {/* Report Content */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto p-6 bg-gray-50"
        style={{ fontSize: '14px', lineHeight: '1.7' }}
      >
        <div className="max-w-3xl mx-auto bg-white rounded-xl shadow-sm p-8 border border-gray-100 whitespace-pre-wrap font-sans text-gray-800">
          {renderHighlightedText()}
        </div>
      </div>

      {/* Search Results Sidebar */}
      {searchQuery && filteredTerms.length > 0 && (
        <div className="border-t border-gray-100 p-4 bg-gray-50">
          <h4 className="font-medium text-gray-800 mb-3 flex items-center gap-2">
            <Search className="w-4 h-4" />
            Search Results ({filteredTerms.length} matches)
          </h4>
          <div className="flex flex-wrap gap-2">
            {filteredTerms.map(term => (
              <button
                key={term.id}
                onClick={() => onTermClick(term)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  CATEGORY_COLORS[term.category || 'medical_condition']
                } hover:opacity-80`}
              >
                {term.verbatimTerm}
                {term.meddraCoding && (
                  <span className="ml-1 opacity-70">→ {term.meddraCoding.pt?.term || '-'}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}