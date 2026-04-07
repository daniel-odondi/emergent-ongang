import React from 'react';
import { FileDown, FileText } from 'lucide-react';
import { Button } from '../components/ui/button';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const ReportsPage = () => {
  const handleDownload = async (endpoint, filename) => {
    try {
      const response = await fetch(`${BACKEND_URL}${endpoint}`, {
        method: 'GET',
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error('Failed to download report');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error downloading report:', error);
      alert('Failed to download report');
    }
  };

  const reports = [
    {
      title: 'Members Report',
      description: 'Export complete list of all members with their details',
      icon: FileText,
      endpoint: '/api/reports/members-csv',
      filename: 'members_report.csv',
      format: 'CSV',
      testId: 'download-members-csv'
    },
    {
      title: 'Contributions Report',
      description: 'Export all contributions with member and project details',
      icon: FileText,
      endpoint: '/api/reports/contributions-csv',
      filename: 'contributions_report.csv',
      format: 'CSV',
      testId: 'download-contributions-csv'
    },
    {
      title: 'Financial Summary',
      description: 'Comprehensive financial report with project breakdowns',
      icon: FileText,
      endpoint: '/api/reports/financial-summary-pdf',
      filename: 'financial_summary.pdf',
      format: 'PDF',
      testId: 'download-financial-pdf'
    }
  ];

  return (
    <div data-testid="reports-page" className="space-y-6">
      <div>
        <h1 className="font-heading text-4xl sm:text-5xl tracking-tight leading-none text-text-primary mb-2">
          Reports
        </h1>
        <p className="text-base leading-relaxed text-text-secondary">
          Download financial and member reports
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {reports.map((report) => {
          const Icon = report.icon;
          return (
            <div
              key={report.title}
              className="bg-background-paper p-6 rounded-xl border border-border shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="bg-primary/10 p-3 rounded-lg">
                  <Icon className="w-6 h-6 text-primary" strokeWidth={1.5} />
                </div>
                <span className="px-3 py-1 bg-background-muted text-text-primary text-xs font-semibold rounded-full uppercase tracking-wider">
                  {report.format}
                </span>
              </div>

              <h3 className="font-heading text-xl font-semibold text-text-primary mb-2">
                {report.title}
              </h3>
              <p className="text-text-secondary text-sm mb-6">
                {report.description}
              </p>

              <Button
                data-testid={report.testId}
                onClick={() => handleDownload(report.endpoint, report.filename)}
                className="w-full bg-primary text-white hover:bg-primary-hover rounded-lg px-4 py-2 flex items-center justify-center space-x-2"
              >
                <FileDown className="w-4 h-4" />
                <span>Download {report.format}</span>
              </Button>
            </div>
          );
        })}
      </div>

      <div className="bg-accent-ochre/10 border border-accent-ochre/30 rounded-xl p-6">
        <h2 className="font-heading text-xl font-semibold text-text-primary mb-3">
          Report Information
        </h2>
        <ul className="space-y-2 text-text-secondary text-sm">
          <li className="flex items-start">
            <span className="text-primary mr-2">•</span>
            <span>CSV reports can be opened in Excel, Google Sheets, or any spreadsheet application</span>
          </li>
          <li className="flex items-start">
            <span className="text-primary mr-2">•</span>
            <span>PDF reports are formatted for printing and sharing</span>
          </li>
          <li className="flex items-start">
            <span className="text-primary mr-2">•</span>
            <span>All reports reflect real-time data from the system</span>
          </li>
          <li className="flex items-start">
            <span className="text-primary mr-2">•</span>
            <span>Reports are generated securely and include only data you have access to</span>
          </li>
        </ul>
      </div>
    </div>
  );
};

export default ReportsPage;
