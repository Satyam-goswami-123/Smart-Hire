import React, { useState, useMemo } from 'react';
import { Sparkles, ArrowLeft, Check, Copy, Zap, RotateCcw, FileText, ArrowRight } from 'lucide-react';
import { askAssistantSmart, getInitialAnalysisPrompts } from '../../utils/assistantEngine';
import './WebLLMTest.css';

function loadLatestAnalysis() {
  try {
    const raw = localStorage.getItem('smarthire_analysis_history');
    if (!raw) return null;
    const list = JSON.parse(raw);
    return Array.isArray(list) && list.length > 0 ? list[0] : null;
  } catch {
    return null;
  }
}

export default function WebLLMTest({ onNavigateHome }) {
  const [messages, setMessages] = useState([]);
  const [copiedIndex, setCopiedIndex] = useState(null);

  const latestAnalysis = useMemo(() => loadLatestAnalysis(), []);
  const initialPrompts = useMemo(() => getInitialAnalysisPrompts(latestAnalysis), [latestAnalysis]);
  const [suggestedPrompts, setSuggestedPrompts] = useState(initialPrompts);

  const latestResult = latestAnalysis?.fullData?.analysisResult;

  const handleSelectPrompt = async (promptText) => {
    const { reply, nextPrompts } = await askAssistantSmart({
      prompt: promptText,
      latestAnalysis
    });

    setMessages((prev) => [
      ...prev,
      { role: 'user', content: promptText },
      { role: 'assistant', content: reply }
    ]);
    setSuggestedPrompts(nextPrompts);
  };

  const handleCopy = (text, idx) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleReset = () => {
    setMessages([]);
    setSuggestedPrompts(initialPrompts);
  };

  return (
    <div className="webllm-page">
      <div className="webllm-container">
        <div className="webllm-header">
          <button onClick={onNavigateHome} className="back-btn">
            <ArrowLeft size={16} /> Back Home
          </button>
          <div className="webllm-title-wrap">
            <Sparkles size={24} color="#2563EB" />
            <h2>SmartHire AI Career & Resume Assistant</h2>
          </div>
          {messages.length > 0 && (
            <button onClick={handleReset} className="clear-btn header-reset-btn" type="button">
              <RotateCcw size={14} /> Start Over
            </button>
          )}
        </div>

        <div className="status-box">
          <div>
            <h4>
              <Zap size={16} /> Guided Resume & Career Assistant
            </h4>
            <span className="status-subtitle">
              {latestAnalysis ? (
                <>
                  <FileText size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                  Tailored to latest analysis: <strong>{latestAnalysis.resumeName}</strong>
                  {latestResult
                    ? ` (Match: ${latestResult.matchScore}% • ATS: ${latestResult.atsScore}%)`
                    : ''}
                </>
              ) : (
                'Click any prompt below for tailored resume, ATS, and interview guidance'
              )}
            </span>
          </div>
        </div>

        {/* Conversation Thread */}
        {messages.length > 0 && (
          <div className="response-box" style={{ marginBottom: '20px' }}>
            <div className="response-box__header">
              <h4>
                <Sparkles size={16} /> Guidance History
              </h4>
            </div>
            <div className="chat-thread">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`chat-msg ${msg.role === 'user' ? 'chat-msg--user' : 'chat-msg--assistant'}`}
                >
                  <div className="chat-msg__meta">
                    <span className="chat-msg__sender">
                      {msg.role === 'user' ? 'Selected Prompt' : 'SmartHire AI'}
                    </span>
                    {msg.role === 'assistant' && (
                      <button
                        onClick={() => handleCopy(msg.content, idx)}
                        className={`copy-btn ${copiedIndex === idx ? 'copy-btn--copied' : ''}`}
                      >
                        {copiedIndex === idx ? <><Check size={12} /> Copied</> : <><Copy size={12} /> Copy</>}
                      </button>
                    )}
                  </div>
                  <div className="response-content">{msg.content}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Dynamic Suggested Prompts */}
        <div className="prompts-card">
          <div className="quick-prompts__label">
            {messages.length === 0
              ? latestAnalysis
                ? `Recommended Prompts for ${latestAnalysis.resumeName}:`
                : 'Choose a Prompt to Begin:'
              : 'Suggested Next Prompts (Based on your previous question & resume analysis):'}
          </div>
          <div className="guided-prompts-grid">
            {suggestedPrompts.map((p, idx) => (
              <button
                key={idx}
                className="guided-prompt-btn"
                onClick={() => handleSelectPrompt(p)}
              >
                <span>{p}</span>
                <ArrowRight size={15} className="guided-prompt-arrow" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
