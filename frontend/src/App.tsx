import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { MedDraCodeEntry } from '@/types';
import {
  MedDraCoding,
  IdentifiedTerm,
  MedicalReport,
  MedDraLicense,
  MedDraExportRow,
} from '@/types';
import { UploadIcon, Download } from 'lucide-react';
import { LicenseOnboarding } from '@/components/LicenseOnboarding/LicenseOnboarding';
import { WorkspaceHeader } from '@/components/WorkspaceHeader/WorkspaceHeader';
import { ReportUpload } from '@/components/Upload/ReportUpload';
import { ReportViewer } from '@/components/ReportViewer/ReportViewer';
import { MedDraSearch } from '@/components/Search/MedDraSearch';
import { CodingResults } from '@/components/CodingResults/CodingResults';
import { MedDraTooltip } from '@/components/MedDraTooltip/MedDraTooltip';
import { SAMPLE_REPORT_TEXT } from '@/types';

// Helper: simple keyword-based term extraction from report text
function analyzeReportText(text: string): IdentifiedTerm[] {
  const keywords: Array<{ term: string; category: IdentifiedTerm['category'] }> = [
    { term: 'chest pain', category: 'symptom' },
    { term: 'myocardial infarction', category: 'diagnosis' },
    { term: 'heart attack', category: 'diagnosis' },
    { term: 'angina pectoris', category: 'diagnosis' },
    { term: 'shortness of breath', category: 'symptom' },
    { term: 'dyspnoea', category: 'symptom' },
    { term: 'hypertension', category: 'medical_condition' },
    { term: 'type 2 diabetes', category: 'medical_condition' },
    { term: 'headache', category: 'symptom' },
    { term: 'nausea', category: 'symptom' },
    { term: 'vomiting', category: 'symptom' },
    { term: 'dizziness', category: 'symptom' },
    { term: 'fatigue', category: 'symptom' },
  ];

  const terms: IdentifiedTerm[] = [];
  const lowerText = text.toLowerCase();

  keywords.forEach(({ term, category }) => {
    let searchFrom = 0;
    while (true) {
      const idx = lowerText.indexOf(term.toLowerCase(), searchFrom);
      if (idx === -1) break;
      terms.push({
        id: `term-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        verbatimTerm: term,
        category,
        startIndex: idx,
        endIndex: idx + term.length,
        status: 'pending',
      });
      searchFrom = idx + 1;
    }
  });

  // Sort by start index and remove duplicates
  terms.sort((a, b) => a.startIndex - b.startIndex);
  return terms;
}

export default function App() {
  const [activeReport, setActiveReport] = useState<MedicalReport | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [hoveredTerm, setHoveredTerm] = useState<IdentifiedTerm | null>(null);
  const [selectedTerm, setSelectedTerm] = useState<IdentifiedTerm | null>(null);
  const [license, setLicense] = useState<MedDraLicense | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isCheckingLicense, setIsCheckingLicense] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  // Check license status on mount
  useEffect(() => {
    checkLicenseStatus();
  }, []);

  const checkLicenseStatus = useCallback(async () => {
    try {
      const response = await axios.get('/api/license/status', {
        params: { subscriberId: 'sub-001' },
        withCredentials: true,
      });
      const data = response.data;

      if (data.connected && data.license) {
        setLicense(data.license);
        setIsConnected(true);
      } else {
        setIsConnected(false);
      }
    } catch (err) {
      console.error('License status check failed:', err);
      setIsConnected(false);
    } finally {
      setIsCheckingLicense(false);
    }
  }, []);

  const handleConnect = useCallback((newLicense: MedDraLicense) => {
    setLicense(newLicense);
    setIsConnected(true);
    setIsCheckingLicense(false);
  }, []);

  const handleDisconnect = useCallback(async () => {
    try {
      await axios.post('/api/license/disconnect', { subscriberId: 'sub-001' }, { withCredentials: true });
    } catch (err) {
      console.error('License disconnect failed:', err);
    } finally {
      setLicense(null);
      setIsConnected(false);
    }
  }, []);

  const handleUpload = useCallback((file: File, text: string) => {
    const terms = analyzeReportText(text);
    const report: MedicalReport = {
      id: `report-${Date.now()}`,
      fileName: file.name,
      fileType: 'pdf',
      fileSize: file.size,
      uploadDate: new Date().toISOString().split('T')[0],
      extractedText: text,
      identifiedTerms: terms,
      totalTerms: terms.length,
      codedTermsCount: 0,
      approvedTermsCount: 0,
    };
    setActiveReport(report);
  }, []);

  const handleTermClick = useCallback((term: IdentifiedTerm) => {
    setSelectedTerm(term);
  }, []);

  const handleStatusChange = useCallback((termId: string, updates: Partial<IdentifiedTerm>) => {
    setActiveReport((prev) => {
      if (!prev) return prev;
      const newTerms = prev.identifiedTerms.map((t) =>
        t.id === termId ? { ...t, ...updates } : t
      );
      return {
        ...prev,
        identifiedTerms: newTerms,
        codedTermsCount: newTerms.filter((t) => !!t.meddraCoding).length,
        approvedTermsCount: newTerms.filter((t) => t.status === 'approved').length,
      };
    });
  }, []);

  const handleExport = useCallback(async () => {
    if (!activeReport || !license) return;

    setIsExporting(true);
    try {
      const rows: MedDraExportRow[] = activeReport.identifiedTerms
        .filter((t) => t.meddraCoding)
        .map((t) => {
          const coding = t.meddraCoding!;
          return {
            verbatimTerm: t.verbatimTerm,
            category: t.category,
            lltCode: coding.llt.code,
            lltName: coding.llt.term,
            ptCode: coding.pt.code,
            ptName: coding.pt.term,
            hlt: coding.hlt.term,
            hltCode: coding.hlt.code,
            hlgt: coding.hlgt.term,
            hlgtCode: coding.hlgt.code,
            primarySOC: coding.soc.term,
            socCode: coding.soc.code,
            secondarySOCs: coding.secondarySOCs?.map((s) => `${s.term} (${s.code})`).join('; '),
            matchType: coding.matchType,
            confidenceScore: coding.confidenceScore,
            status: t.status,
            meddraVersion: license.version,
            subscriberId: license.subscriberId,
          };
        });

      const response = await axios.post(
        '/api/meddra/export',
        { rows, subscriberId: license.subscriberId, version: license.version },
        { responseType: 'blob', withCredentials: true }
      );

      const blob = new Blob([response.data], { type: 'text/csv; charset=utf-8' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `meddra-coding-${license.subscriberId}-${license.version}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Export failed:', err);
      alert('Export failed. Please check the console for details.');
    } finally {
      setIsExporting(false);
    }
  }, [activeReport, license]);

  const handleCodingSelect = useCallback(async (entry: MedDraCodeEntry) => {
    if (!activeReport || !selectedTerm) return;

    try {
      // Resolve the verbatim term through the backend (ICH PTC)
      const response = await axios.post<{ coding: MedDraCoding }>(
        '/api/meddra/resolve',
        {
          verbatimTerm: selectedTerm.verbatimTerm,
          subscriberId: 'sub-001',
          startIndex: selectedTerm.startIndex,
          endIndex: selectedTerm.endIndex,
        },
        { withCredentials: true }
      );

      const coding = response.data.coding;

      setActiveReport((prev) => {
        if (!prev) return prev;
        const newTerms = prev.identifiedTerms.map((term) =>
          term.id === selectedTerm!.id
            ? { ...term, meddraCoding: coding, status: 'approved' as const }
            : term
        );
        return {
          ...prev,
          identifiedTerms: newTerms,
          codedTermsCount: newTerms.filter((t) => !!t.meddraCoding).length,
          approvedTermsCount: newTerms.filter((t) => t.status === 'approved').length,
        };
      });

      setSelectedTerm(null);
    } catch (err) {
      console.error('Coding resolution failed:', err);
      alert('Failed to resolve MedDRA term. Please check the console for details.');
    }
  }, [activeReport, selectedTerm]);

  const handleLoadSample = useCallback((name: string) => {
    const demoTexts: Record<string, string> = {
      'Cardiology Report - Demo': SAMPLE_REPORT_TEXT,
      'Pneumonia Case - Demo': `
Patient: Jane Smith
Diagnosis: Pneumonia
Symptoms: Fever, Cough, Shortness of breath
Treatment: Amoxicillin 500mg TID
`,
      'Diabetes Management - Demo': `
Patient: John Doe
Diagnosis: Type 2 Diabetes Mellitus
Symptoms: Polyuria, Polydipsia, Fatigue
Treatment: Metformin 500mg BID, Insulin Glargine 10u daily
`,
    };
    const text = demoTexts[name] || SAMPLE_REPORT_TEXT;
    const terms = analyzeReportText(text);
    const report: MedicalReport = {
      id: `sample-${name}`,
      fileName: `${name.replace(/[^\w]/g, '_')}.pdf`,
      fileType: 'pdf',
      fileSize: text.length,
      uploadDate: new Date().toISOString().split('T')[0],
      extractedText: text,
      identifiedTerms: terms,
      totalTerms: terms.length,
      codedTermsCount: 0,
      approvedTermsCount: 0,
      patientName: name.includes('Diabetes') ? 'John Doe' : name.includes('Pneumonia') ? 'Jane Smith' : 'John Doe',
      reportDate: '2024-01-15',
      reportingPhysician: 'Dr. Smith',
      institution: 'General Hospital',
    };
    setActiveReport(report);
  }, []);

  if (isCheckingLicense) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-gray-600">Checking MedDRA license connection...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* License Gate: Block if not connected */}
      {!isConnected ? (
        <LicenseOnboarding onConnect={handleConnect} />
      ) : (
        <>
          {/* Workspace Header */}
          <WorkspaceHeader
            license={license!}
            onDisconnect={handleDisconnect}
            onSwitch={() => console.log('Switch license')}
          />

          {/* Main Content Area */}
          <main className="flex-1 max-w-7xl mx-auto p-4 sm:p-6">
            <div className="grid lg:grid-cols-12 gap-6">
              {/* Left Panel - Report Upload & View */}
              <div className="lg:col-span-4 space-y-4">
                <ReportUpload onUpload={handleUpload} />

                {activeReport && (
                  <ReportViewer
                    report={activeReport}
                    selectedTerm={selectedTerm}
                    hoveredTerm={hoveredTerm}
                    setHoveredTerm={setHoveredTerm}
                    onTermClick={handleTermClick}
                    onTermHover={() => {}}
                  />
                )}
              </div>

              {/* Right Panel - Coding Results & Search */}
              <div className="lg:col-span-8 space-y-4">
                {activeReport ? (
                  <>
                    <CodingResults
                      report={activeReport}
                      onTermUpdate={handleStatusChange}
                      onExport={handleExport}
                    />
                    {activeReport.identifiedTerms.length > 0 && (
                      <MedDraSearch onTermSelect={handleCodingSelect} />
                    )}
                  </>
                ) : (
                  <div className="lg:col-span-12">
                    <div className="grid grid-cols-2 gap-6">
                      {[
                        'Cardiology Report - Demo',
                        'Pneumonia Case - Demo',
                        'Diabetes Management - Demo',
                      ].map((reportName) => (
                        <div
                          key={reportName}
                          className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-sm transition-shadow cursor-pointer"
                        >
                          <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                              <UploadIcon className="w-5 h-5 text-gray-400" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="font-medium text-gray-900">{reportName}</h3>
                              <p className="text-sm text-gray-500">
                                {reportName === 'Cardiology Report - Demo'
                                  ? 'Patient presenting with chest pain and cardiac diagnosis'
                                  : reportName === 'Pneumonia Case - Demo'
                                    ? 'Respiratory infection with fever and cough'
                                    : 'Type 2 diabetes with associated symptoms'}
                              </p>
                            </div>
                          </div>
                          <button
                            className="mt-3 w-full text-xs text-blue-600 hover:underline font-medium"
                            onClick={() => handleLoadSample(reportName)}
                          >
                            Try Sample
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </main>
        </>
      )}

      {/* Selected Term Tooltip */}
      {selectedTerm && (
        <MedDraTooltip
          term={selectedTerm}
          coding={selectedTerm.meddraCoding || null}
          onClose={() => setSelectedTerm(null)}
          onTermSelect={() => {}}
          onManualSearch={() => {}}
        />
      )}
    </div>
  );
}
