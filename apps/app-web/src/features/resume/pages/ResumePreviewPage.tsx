import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, Loader2 } from 'lucide-react';
import { useResumePreview } from '../hooks/useResumePreview';
import { TemplateSelector } from '../components/TemplateSelector';
import { useState } from 'react';

export function ResumePreviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [templateCode, setTemplateCode] = useState('classic');
  const { html, loading, error } = useResumePreview(id as string, templateCode);

  const handleExportPdf = async () => {
    if (!html) return;
    const html2pdf = (await import('html2pdf.js')).default;
    const container = document.createElement('div');
    container.innerHTML = html;
    html2pdf()
      .set({
        margin: 0,
        filename: `resume-${id}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      })
      .from(container)
      .save();
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b px-4 py-3">
        <button
          onClick={() => navigate(`/interview/resume/${id}/edit`)}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
        >
          <ArrowLeft className="h-4 w-4" />
          返回编辑
        </button>
        <h1 className="text-base font-semibold text-gray-800">简历预览</h1>
        <div className="ml-auto flex items-center gap-3">
          <TemplateSelector value={templateCode} onChange={setTemplateCode} />
          <button
            onClick={handleExportPdf}
            disabled={loading || !!error}
            className="flex items-center gap-1 rounded-md bg-blue-500 px-3 py-1.5 text-sm text-white hover:bg-blue-600 disabled:opacity-50"
          >
            <Download className="h-4 w-4" /> 导出 PDF
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-hidden bg-gray-100 p-4">
        {loading ? (
          <div className="flex h-full items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
          </div>
        ) : error ? (
          <div className="flex h-full items-center justify-center">
            <p className="text-sm text-red-500">{error}</p>
          </div>
        ) : (
          <div className="mx-auto h-full max-w-[210mm] shadow-lg">
            <iframe
              srcDoc={html}
              className="h-full w-full border-0"
              title="简历预览"
              sandbox="allow-same-origin"
            />
          </div>
        )}
      </div>
    </div>
  );
}
