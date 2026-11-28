import React from 'react';
import { MedDraCoding, IdentifiedTerm } from '@/types';
import { AlertCircle, CheckCircle, ExternalLink, Eye, Info } from 'lucide-react';

interface MedDraTooltipProps {
  term: IdentifiedTerm | null;
  coding: MedDraCoding | null;
  onClose: () => void;
  onTermSelect: (term: IdentifiedTerm) => void;
  onManualSearch: (term: string) => void;
}

export function MedDraTooltip({
  term,
  coding,
  onClose,
  onTermSelect,
  onManualSearch,
}: MedDraTooltipProps) {
  if (!term || !coding) return null;

  const isExactMatch = coding.matchType === 'exact';
  const categoryLabels = {
    llt: 'Lowest Level Term (LLT)',
    pt: 'Preferred Term (PT)',
    hlt: 'High Level Term (HLT)',
    hlgt: 'High Level Group Term (HLGT)',
    soc: 'System Organ Class (SOC)',
  };

  return (
    <div
      className="fixed z-50 w-full max-w-xs p-0 pointer-events-none"
      style={{ position: 'fixed', bottom: '100px', left: '50%', transform: 'translateX(-50%)' }}
    >
      <div className="pointer-events-auto bg-white border border-gray-200 rounded-xl shadow-2xl p-6 animate-in fade-in slide-in-from-bottom-4 duration-200">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold text-gray-900">{term.verbatimTerm}</h3>
            <div className="flex items-center gap-2 mt-1">
              <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                isExactMatch
                  ? 'bg-green-100 text-green-700 border border-green-200'
                  : 'bg-amber-100 text-amber-700 border border-amber-200'
              }`}>
                {isExactMatch ? 'Exact Match' : 'Suggested Match'}
              </span>
              {coding.confidenceScore && (
                <span className="text-xs font-medium text-gray-500">
                  Confidence: {Math.round(coding.confidenceScore)}%
                </span>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-900 transition-colors flex items-center justify-center"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>

        {/* MedDRA Hierarchy Table */}
        <div className="space-y-2">
          {[
            { label: categoryLabels.soc, value: coding.soc, code: coding.soc.code, key: 'SOC' },
            { label: categoryLabels.hlgt, value: coding.hlgt, code: coding.hlgt.code, key: 'HLGT' },
            { label: categoryLabels.hlt, value: coding.hlt, code: coding.hlt.code, key: 'HLT' },
            { label: categoryLabels.pt, value: coding.pt, code: coding.pt.code, key: 'PT' },
            { label: categoryLabels.llt, value: coding.llt, code: coding.llt.code, key: 'LLT' },
          ].map(({ label, value, code, key }) => (
            <div
              key={key}
              className={`flex justify-between items-center p-3 rounded-lg border transition-colors ${
                key === 'LLT' ? 'bg-blue-50 border-blue-200' : 'bg-gray-50 border-gray-100'
              }`}
            >
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">{label}</span>
                <span className="text-sm font-medium text-gray-800">{typeof value === 'string' ? value : value?.term || '-'}</span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="font-mono text-gray-400">{code}</span>
                {key === 'LLT' && (
                  <span className="text-xs font-semibold text-blue-600">{key}</span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="mt-5 flex flex-col sm:flex-row gap-3 pt-4 border-t border-gray-100">
          <button
            onClick={() => onTermSelect(term)}
            className="w-full sm:w-1/2 flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
          >
            <Eye className="w-4 h-4" /> View Details
          </button>

          <button
            onClick={() => onManualSearch(term.verbatimTerm)}
            className="w-full sm:w-1/2 flex-1 bg-gray-100 hover:bg-gray-200 text-gray-800 px-4 py-2.5 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
          >
            <ExternalLink className="w-4 h-4" /> Manual Search
          </button>
        </div>
      </div>
    </div>
  );
}

export interface MedDraHighlightProps {
  term: IdentifiedTerm;
  onClick: () => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  isSelected: boolean;
  isHovered: boolean;
}

export function MedDraHighlight({
  term,
  onClick,
  onMouseEnter,
  onMouseLeave,
  isSelected,
  isHovered,
}: MedDraHighlightProps) {
  const categoryColors = {
    disease: 'bg-red-50 border-red-200 text-red-800',
    symptom: 'bg-yellow-50 border-yellow-200 text-yellow-800',
    diagnosis: 'bg-blue-50 border-blue-200 text-blue-800',
    adverse_event: 'bg-purple-50 border-purple-200 text-purple-800',
    medical_condition: 'bg-green-50 border-green-200 text-green-800',
  };

  return (
    <span
      className={`relative inline-block cursor-pointer rounded px-0.5 py-0 font-medium text-xs border transition-all duration-150 ${categoryColors[term.category || 'medical_condition']} ${
        isSelected ? 'ring-2 ring-blue-500' : ''
      } ${isHovered ? 'ring-2 ring-yellow-400 scale-[1.02]' : ''}`}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onClick={onClick}
      title={term.meddraCoding ? `Click for MedDRA coding details` : 'No coding match found'}
    >
      {term.verbatimTerm}
      {term.meddraCoding && (
        <span className="ml-0.5 text-[10px] opacity-60 uppercase tracking-tighter font-bold">
          {term.meddraCoding.matchType === 'exact' ? '✓' : '~'}
        </span>
      )}
    </span>
  );
}
