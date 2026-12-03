import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import './AIReportView.css';

interface AIReportViewProps {
    report: string | null;
    onClose: () => void;
}

export const AIReportView: React.FC<AIReportViewProps> = ({ report, onClose }) => {
    if (!report) return null;

    // Solo normalizar los delimitadores si es estrictamente necesario, 
    // pero asegurando que no rompemos el formato Markdown de tablas.
    const processedReport = report
        .replace(/\\\[/g, '$$$$')
        .replace(/\\\]/g, '$$$$')
        .replace(/\\\(/g, '$$')
        .replace(/\\\)/g, '$$');

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        alert('Copiado al portapapeles');
    };

    return (
        <div className="ai-report-overlay">
            <div className="ai-report-content">
                <div className="ai-report-header">
                    <h3>Análisis de IA DeepSeek</h3>
                    <button onClick={onClose} className="close-btn">×</button>
                </div>
                <div className="markdown-body">
                    <ReactMarkdown 
                        remarkPlugins={[remarkMath, remarkGfm]} 
                        rehypePlugins={[rehypeKatex]}
                    >
                        {processedReport}
                    </ReactMarkdown>
                </div>
                <div className="ai-report-footer">
                    <button onClick={() => copyToClipboard(report)} className="btn-copy">Copiar Todo (MD/LaTeX)</button>
                    <button onClick={onClose} className="btn-done">Cerrar</button>
                    <button onClick={() => window.print()} className="btn-print">Imprimir informe</button>
                </div>
            </div>
        </div>
    );
};
