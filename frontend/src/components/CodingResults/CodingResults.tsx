import React, { useState } from 'react';
import { MedicalReport, IdentifiedTerm, MedDraCoding } from '@/types';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { CheckCircle2, XCircle, User, Edit2, Check, ChevronRight, Download } from 'lucide-react';
import { MedDraTooltip } from '@/components/MedDraTooltip/MedDraTooltip';

interface CodingResultsProps {
  report: MedicalReport | null;
  onTermUpdate: (termId: string, updates: Partial<IdentifiedTerm>) => void;
  onExport: () => void;
}

const STATUS_CONFIG = {
  pending: { label: 'Pending', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  approved: { label: 'Approved', color: 'bg-green-100 text-green-800 border-green-200' },
  rejected: { label: 'Rejected', color: 'bg-red-100 text-red-800 border-red-200' },
  modified: { label: 'Modified', color: 'bg-blue-100 text-blue-800 border-blue-200' },
};

export function CodingResults({ report, onTermUpdate, onExport }: CodingResultsProps) {
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved' | 'rejected' | 'modified'>('all');

  if (!report) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50 rounded-2xl">
        <div className="text-center p-8">
          <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-3">
            <Table className="w-6 h-6 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-600">No Coding Results</h3>
          <p className="text-sm text-gray-400 mt-1">Upload and analyze a report to see MedDRA coding results</p>
        </div>
      </div>
    );
  }

  const filteredTerms = report.identifiedTerms.filter(term =>
    filterStatus === 'all' ? true : term.status === filterStatus
  );

  const stats = {
    total: report.identifiedTerms.length,
    coded: report.codedTermsCount,
    approved: report.approvedTermsCount,
    pending: report.identifiedTerms.filter(t => t.status === 'pending').length,
  };

  const handleStatusChange = (term: IdentifiedTerm, status: IdentifiedTerm['status']) => {
    onTermUpdate(term.id, { status });
  };

  const handleManualPtChange = (term: IdentifiedTerm, customPt: string) => {
    onTermUpdate(term.id, { customPt, status: 'modified' });
  };

  return (
    <div className="flex-1 flex flex-col bg-white rounded-2xl border border-gray-200 overflow-hidden flex-[1_1_0%] min-w-0">
      {/* Header with Stats */}
      <div className="p-5 border-b border-gray-100 bg-gray-50 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">MedDRA Coding Results</h2>
          <p className="text-sm text-gray-500">{report.fileName}</p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={onExport}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg font-medium transition-colors flex items-center gap-2"
          >
            <Download className="w-4 h-4" /> Export Results
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-white border-b border-gray-100">
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-blue-600 uppercase tracking-wider">Total Terms</p>
              <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
            </div>
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600">
              <User className="w-5 h-5" />
            </div>
          </div>
        </div>
        <div className="bg-green-50 border border-green-100 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-green-600 uppercase tracking-wider">Coded</p>
              <p className="text-2xl font-bold text-gray-900">{stats.coded}</p>
            </div>
            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center text-green-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
        </div>
        <div className="bg-purple-50 border border-purple-100 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-purple-600 uppercase tracking-wider">Approved</p>
              <p className="text-2xl font-bold text-gray-900">{stats.approved}</p>
            </div>
            <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center text-purple-600">
              <Check className="w-5 h-5" />
            </div>
          </div>
        </div>
        <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-amber-600 uppercase tracking-wider">Pending</p>
              <p className="text-2xl font-bold text-gray-900">{stats.pending}</p>
            </div>
            <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center text-amber-600">
              <XCircle className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="p-4 border-b border-gray-100 flex flex-wrap items-center gap-3 bg-gray-50">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-gray-600">View:</span>
          <div className="flex border bg-white rounded-lg">
            <button
              onClick={() => setViewMode('table')}
              className={`px-3 py-1.5 rounded-l-lg text-sm font-medium transition-colors ${
                viewMode === 'table'
                  ? 'bg-blue-100 text-blue-700 shadow-sm'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              Table
            </button>
            <button
              onClick={() => setViewMode('cards')}
              className={`px-3 py-1.5 rounded-r-lg text-sm font-medium transition-colors ${
                viewMode === 'cards'
                  ? 'bg-blue-100 text-blue-700 shadow-sm'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              Cards
            </button>
          </div>
        </div>

        <div className="flex-1 max-w-md">
          <div className="relative">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400">
              <ChevronRight className="w-4 h-4" />
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as any)}
              className="w-full pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="modified">Modified</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Table */}
      <div className="flex-1 overflow-y-auto p-4">
        {viewMode === 'table' ? (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50 border-b border-gray-200">
                  <TableHead className="px-4 py-3 text-sm font-semibold text-gray-700">Verbatim Term</TableHead>
                  <TableHead className="px-4 py-3 text-sm font-semibold text-gray-700">Category</TableHead>
                  <TableHead className="px-4 py-3 text-sm font-semibold text-gray-700">PT</TableHead>
                  <TableHead className="px-4 py-3 text-sm font-semibold text-gray-700">LLT</TableHead>
                  <TableHead className="px-4 py-3 text-sm font-semibold text-gray-700">HLT</TableHead>
                  <TableHead className="px-4 py-3 text-sm font-semibold text-gray-700">SOC</TableHead>
                  <TableHead className="px-4 py-3 text-sm font-semibold text-gray-700">Status</TableHead>
                  <TableHead className="px-4 py-3 text-sm font-semibold text-gray-700 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTerms.map((term) => {
                  const coding = term.meddraCoding;
                  const hasCoding = !!coding;
                  return (
                    <TableRow
                      key={term.id}
                      className={`border-b border-gray-100 hover:bg-gray-50 transition-colors group ${
                        term.status === 'approved' ? 'bg-green-50' : ''
                      } ${term.status === 'pending' ? 'bg-amber-50/50' : ''}`}
                    >
                      <TableCell className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold ${
                            CATEGORY_COLORS[term.category || 'medical_condition']
                          }`}>
                            {term.verbatimTerm.charAt(0)}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">{term.verbatimTerm}</p>
                            <p className="text-xs text-gray-500">{term.category}</p>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="px-4 py-4 text-sm text-gray-600">
                        {term.category}
                      </TableCell>

                      <TableCell className="px-4 py-4 text-sm">
                        {hasCoding ? (
                          <span className={coding?.matchType === 'exact' ? 'text-green-600 font-medium' : 'text-gray-600'}>
                            {coding?.pt.term || 'No match'}
                            {coding?.matchType === 'exact' && <span className="ml-1 text-xs text-green-500">✓</span>}
                          </span>
                        ) : (
                          <span className="text-gray-400 text-xs italic">No match found</span>
                        )}
                      </TableCell>

                      <TableCell className="px-4 py-4 text-sm text-gray-500">
                        {coding?.llt.term || '-'}
                      </TableCell>

                      <TableCell className="px-4 py-4 text-sm text-gray-500">
                        {coding?.hlt.term || '-'}
                      </TableCell>

                      <TableCell className="px-4 py-4 text-sm text-gray-500">
                        {coding?.soc.term || '-'}
                      </TableCell>

                      <TableCell className="px-4 py-4 text-sm">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${STATUS_CONFIG[term.status].color}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            term.status === 'approved' ? 'bg-green-600' :
                            term.status === 'pending' ? 'bg-amber-500' :
                            term.status === 'rejected' ? 'bg-red-500' :
                            'bg-blue-500'
                          }`} />
                          {STATUS_CONFIG[term.status].label}
                        </span>
                      </TableCell>

                      <TableCell className="px-4 py-4 text-sm text-right">
                        <div className="flex items-center justify-end gap-2">
                          {hasCoding && (
                            <button
                              onClick={() => handleStatusChange(term, 'approved')}
                              disabled={term.status === 'approved'}
                              className={`p-2 rounded-lg text-sm transition-colors ${
                                term.status === 'approved'
                                  ? 'bg-green-100 text-green-600 cursor-default'
                                  : 'text-gray-400 hover:text-green-600 hover:bg-green-50'
                              }`}
                              title="Approve coding"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => handleStatusChange(term, 'rejected')}
                            className="p-2 rounded-lg text-sm text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                            title="Reject coding"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleStatusChange(term, 'modified')}
                            className="p-2 rounded-lg text-sm text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                            title="Edit coding"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {filteredTerms.length === 0 && (
                  <TableRow>
                    <td colSpan={8} className="px-4 py-8 text-center">
                      <div className="flex flex-col items-center gap-2 text-gray-400">
                        <XCircle className="w-8 h-8 mx-auto" />
                        <p className="text-sm">No terms found matching the filter</p>
                      </div>
                    </td>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        ) : (
          // Cards view
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTerms.map((term) => {
              const coding = term.meddraCoding;
              return (
                <div key={term.id} className="bg-white border border-gray-200 rounded-xl p-5 hover:shadow-md transition-shadow group">
                  <div className="flex justify-between items-start mb-3">
                    <div className={`w-2.5 h-2.5 rounded-full ${
                      term.status === 'approved' ? 'bg-green-500' :
                      term.status === 'pending' ? 'bg-amber-500' :
                      term.status === 'rejected' ? 'bg-red-500' :
                      'bg-blue-500'
                    }`} />
                    <span className={`text-xs font-medium border rounded-full px-2 py-0.5 uppercase tracking-tighter ${STATUS_CONFIG[term.status].color}`}>
                      {STATUS_CONFIG[term.status].label}
                    </span>
                  </div>
                  <div className="mb-3">
                    <p className="font-semibold text-gray-900 text-sm">{term.verbatimTerm}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{term.category}</p>
                  </div>
                  {coding ? (
                    <div className="space-y-2 mb-4">
                      <div className="flex justify-between text-xs p-2 bg-gray-50 rounded-lg">
                        <span className="text-gray-500">PT:</span>
                        <span className="font-medium">{coding.pt.term} ({coding.pt.code})</span>
                      </div>
                      <div className="flex justify-between text-xs p-2 bg-gray-50 rounded-lg">
                        <span className="text-gray-500">LLT:</span>
                        <span className="font-medium">{coding.llt.term} ({coding.llt.code})</span>
                      </div>
                      <div className="flex justify-between text-xs p-2 bg-gray-50 rounded-lg">
                        <span className="text-gray-500">SOC:</span>
                        <span className="font-medium">{coding.soc.term} ({coding.soc.code})</span>
                      </div>
                    </div>
                  ) : (
                    <div className="mb-4 text-center text-xs text-gray-400 italic">No MedDRA match found</div>
                  )}
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleStatusChange(term, 'approved')}
                      disabled={term.status === 'approved'}
                      className="flex-1 py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-1 ${
                        term.status === 'approved'
                          ? 'bg-green-100 text-green-600 cursor-default'
                          : 'bg-white border border-gray-200 text-gray-700 hover:bg-green-50 hover:text-green-600'
                      }"
                    >
                      <Check className="w-3 h-3" /> Approve
                    </button>
                    <button
                      onClick={() => handleStatusChange(term, 'rejected')}
                      className="flex-1 py-2 rounded-lg text-sm font-medium transition-colors text-gray-700 border border-gray-200 hover:bg-red-50 hover:text-red-600 hover:border-red-200"
                    >
                      <XCircle className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

const CATEGORY_COLORS: Record<string, string> = {
  disease: 'bg-red-100 text-red-800 border border-red-200',
  symptom: 'bg-yellow-100 text-yellow-800 border border-yellow-200',
  diagnosis: 'bg-blue-100 text-blue-800 border border-blue-200',
  adverse_event: 'bg-purple-100 text-purple-800 border border-purple-200',
  medical_condition: 'bg-green-100 text-green-800 border border-green-200',
};
