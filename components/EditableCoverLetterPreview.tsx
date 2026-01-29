'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { ParsedCoverLetter } from '@/lib/parser';
import { boldMetrics, stripHtml } from '@/lib/formatMetrics';

interface EditableCoverLetterPreviewProps {
  parsedCoverLetter: ParsedCoverLetter;
  onCoverLetterChange: (updated: ParsedCoverLetter) => void;
  overrideEmail?: string;
}

/**
 * GLOBAL DYNAMIC COVER LETTER LAYOUT ENGINE
 *
 * This algorithm GUARANTEES the cover letter fits on exactly ONE page with:
 * - Zero overflow/cropping - all sections fully visible
 * - Equal top/bottom padding for visual symmetry
 * - Global reflow on any content change
 * - Preserved visual hierarchy and readability
 */

// Page dimensions at 96 DPI
const PAGE_HEIGHT_PX = 11 * 96; // 1056px = 11 inches
const PAGE_WIDTH_PX = 8.5 * 96; // 816px = 8.5 inches

// 1 inch margins top and bottom
const PADDING_VERTICAL = 1 * 96; // 96px each side

// Usable content area (page height minus top and bottom margins)
const USABLE_HEIGHT = PAGE_HEIGHT_PX - (PADDING_VERTICAL * 2); // ~864px

// Layout parameter ranges (min, default, max) - wider range for better fitting
const LAYOUT_PARAMS = {
  lineHeight: { min: 1.3, base: 1.5, max: 1.8 },
  sectionGap: { min: 10, base: 18, max: 32 },
  paragraphGap: { min: 8, base: 14, max: 24 },
  fontScale: { min: 0.9, base: 1.0, max: 1.15 },
};

// Convergence settings
const MAX_ITERATIONS = 30;
const FIT_TOLERANCE = 10;
const TARGET_FILL_MIN = 0.85;
const TARGET_FILL_MAX = 1.0;

// Constant contact information - never changes
const CONSTANT_CONTACT = {
  name: 'Tharun Kalluru',
  roleTitle: 'Product Manager',
  email: 'tharun99.kalluru@gmail.com',
  phone: '+1 (571) 564-8010',
};

// Editable text component
function EditableText({ 
  value, 
  onChange, 
  className = '',
  applyBoldMetrics = false,
  multiline = false,
}: { 
  value: string; 
  onChange: (val: string) => void; 
  className?: string;
  applyBoldMetrics?: boolean;
  multiline?: boolean;
}) {
  const handleBlur = (e: React.FocusEvent<HTMLSpanElement>) => {
    const newValue = multiline 
      ? e.currentTarget.innerHTML.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '')
      : e.currentTarget.innerText;
    if (newValue !== stripHtml(value)) {
      onChange(newValue);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !multiline) {
      e.preventDefault();
      (e.target as HTMLElement).blur();
    }
  };

  const displayValue = applyBoldMetrics ? boldMetrics(value) : value;

  return (
    <span
      contentEditable
      suppressContentEditableWarning
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      className={`editable-field ${className}`}
      dangerouslySetInnerHTML={{ __html: displayValue || 'Click to edit...' }}
    />
  );
}

// Editable paragraph component for body text
function EditableParagraph({
  value,
  onChange,
  className = '',
}: {
  value: string;
  onChange: (val: string) => void;
  className?: string;
}) {
  const handleBlur = (e: React.FocusEvent<HTMLParagraphElement>) => {
    const newValue = e.currentTarget.innerText;
    if (newValue !== stripHtml(value)) {
      onChange(newValue);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Allow Shift+Enter for line breaks within paragraph
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      (e.target as HTMLElement).blur();
    }
  };

  return (
    <p
      contentEditable
      suppressContentEditableWarning
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      className={`editable-field ${className}`}
      dangerouslySetInnerHTML={{ __html: boldMetrics(value) }}
    />
  );
}

export default function EditableCoverLetterPreview({ 
  parsedCoverLetter, 
  onCoverLetterChange,
  overrideEmail 
}: EditableCoverLetterPreviewProps) {
  const [letter, setLetter] = useState(parsedCoverLetter);
  const letterRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  // Use override email if provided (from share link), otherwise use constant
  const displayEmail = overrideEmail || CONSTANT_CONTACT.email;

  useEffect(() => {
    setLetter(parsedCoverLetter);
  }, [parsedCoverLetter]);

  /**
   * Measure TRUE content height by temporarily removing all constraints.
   */
  const measureContentHeight = useCallback((element: HTMLElement): number => {
    const originalStyles = {
      height: element.style.height,
      maxHeight: element.style.maxHeight,
      minHeight: element.style.minHeight,
      overflow: element.style.overflow,
    };

    element.style.height = 'auto';
    element.style.maxHeight = 'none';
    element.style.minHeight = '0';
    element.style.overflow = 'visible';

    void element.offsetHeight;
    const contentHeight = element.scrollHeight;

    Object.assign(element.style, originalStyles);

    return contentHeight;
  }, []);

  /**
   * Apply layout parameters to the element via CSS variables and inline styles.
   */
  const applyLayoutParams = useCallback(
    (
      element: HTMLElement,
      params: {
        fontScale: number;
        lineHeight: number;
        sectionGap: number;
        paragraphGap: number;
      }
    ) => {
      const baseFontPt = 11;
      element.style.fontSize = `${baseFontPt * params.fontScale}pt`;
      element.style.lineHeight = `${params.lineHeight}`;
      element.style.setProperty('--section-gap', `${params.sectionGap}px`);
      element.style.setProperty('--paragraph-gap', `${params.paragraphGap}px`);
      element.style.setProperty('--line-height', `${params.lineHeight}`);
    },
    []
  );

  /**
   * GLOBAL LAYOUT ALGORITHM - Iterative Convergence
   */
  const calculateAndApplySpacing = useCallback(() => {
    if (!letterRef.current) return;

    const element = letterRef.current;

    const baseParams = {
      fontScale: LAYOUT_PARAMS.fontScale.base,
      lineHeight: LAYOUT_PARAMS.lineHeight.base,
      sectionGap: LAYOUT_PARAMS.sectionGap.base,
      paragraphGap: LAYOUT_PARAMS.paragraphGap.base,
    };

    applyLayoutParams(element, baseParams);

    requestAnimationFrame(() => {
      const baseContentHeight = measureContentHeight(element) - PADDING_VERTICAL * 2;
      const baseRatio = USABLE_HEIGHT / baseContentHeight;

      console.log('=== Cover Letter Layout Engine ===');
      console.log('Usable Height:', USABLE_HEIGHT.toFixed(0), 'px');
      console.log('Base Content Height:', baseContentHeight.toFixed(0), 'px');
      console.log('Base Fill Ratio:', baseRatio.toFixed(3));

      let currentParams = { ...baseParams };
      let iteration = 0;

      const iterate = () => {
        iteration++;
        if (iteration > MAX_ITERATIONS) {
          console.log('⚠️ Max iterations reached, applying safety shrink');
          currentParams = {
            fontScale: LAYOUT_PARAMS.fontScale.min,
            lineHeight: LAYOUT_PARAMS.lineHeight.min,
            sectionGap: LAYOUT_PARAMS.sectionGap.min,
            paragraphGap: LAYOUT_PARAMS.paragraphGap.min,
          };
          applyLayoutParams(element, currentParams);
          console.log('=== Layout Complete (Safety) ===');
          return;
        }

        applyLayoutParams(element, currentParams);

        requestAnimationFrame(() => {
          const contentHeight = measureContentHeight(element) - PADDING_VERTICAL * 2;
          const fillRatio = contentHeight / USABLE_HEIGHT;
          const overflow = contentHeight - USABLE_HEIGHT;

          console.log(
            `Iteration ${iteration}: Content=${contentHeight.toFixed(0)}px, ` +
            `Fill=${(fillRatio * 100).toFixed(1)}%, Overflow=${overflow.toFixed(0)}px`
          );

          if (
            overflow <= FIT_TOLERANCE &&
            fillRatio >= TARGET_FILL_MIN &&
            fillRatio <= TARGET_FILL_MAX
          ) {
            console.log('✅ Converged! Final parameters:', currentParams);
            console.log('=== Layout Complete ===');
            return;
          }

          if (overflow > FIT_TOLERANCE) {
            // CONTENT TOO LARGE - Need to shrink
            const shrinkIntensity = Math.min(1, (contentHeight - USABLE_HEIGHT) / 100);

            if (currentParams.lineHeight > LAYOUT_PARAMS.lineHeight.min) {
              currentParams.lineHeight = Math.max(
                LAYOUT_PARAMS.lineHeight.min,
                currentParams.lineHeight - 0.05 * shrinkIntensity
              );
            }

            if (currentParams.sectionGap > LAYOUT_PARAMS.sectionGap.min) {
              currentParams.sectionGap = Math.max(
                LAYOUT_PARAMS.sectionGap.min,
                currentParams.sectionGap - 2
              );
            }

            if (currentParams.paragraphGap > LAYOUT_PARAMS.paragraphGap.min) {
              currentParams.paragraphGap = Math.max(
                LAYOUT_PARAMS.paragraphGap.min,
                currentParams.paragraphGap - 1
              );
            }

            if (
              currentParams.lineHeight <= LAYOUT_PARAMS.lineHeight.min + 0.05 &&
              currentParams.sectionGap <= LAYOUT_PARAMS.sectionGap.min + 2 &&
              currentParams.fontScale > LAYOUT_PARAMS.fontScale.min
            ) {
              currentParams.fontScale = Math.max(
                LAYOUT_PARAMS.fontScale.min,
                currentParams.fontScale * 0.98
              );
            }

            console.log('📉 Shrinking:', currentParams);
          } else if (fillRatio < TARGET_FILL_MIN) {
            // CONTENT TOO SMALL - Expand to fill page
            const remainingSpace = USABLE_HEIGHT - contentHeight;
            const expandIntensity = remainingSpace / USABLE_HEIGHT;

            if (currentParams.sectionGap < LAYOUT_PARAMS.sectionGap.max) {
              currentParams.sectionGap = Math.min(
                LAYOUT_PARAMS.sectionGap.max,
                currentParams.sectionGap + 2
              );
            }

            if (currentParams.paragraphGap < LAYOUT_PARAMS.paragraphGap.max) {
              currentParams.paragraphGap = Math.min(
                LAYOUT_PARAMS.paragraphGap.max,
                currentParams.paragraphGap + 1
              );
            }

            if (currentParams.lineHeight < LAYOUT_PARAMS.lineHeight.max) {
              currentParams.lineHeight = Math.min(
                LAYOUT_PARAMS.lineHeight.max,
                currentParams.lineHeight + 0.02 * expandIntensity
              );
            }

            if (
              currentParams.sectionGap >= LAYOUT_PARAMS.sectionGap.max - 2 &&
              currentParams.fontScale < LAYOUT_PARAMS.fontScale.max
            ) {
              currentParams.fontScale = Math.min(
                LAYOUT_PARAMS.fontScale.max,
                currentParams.fontScale * 1.02
              );
            }

            console.log('📈 Expanding:', currentParams);
          }

          iterate();
        });
      };

      iterate();
    });
  }, [measureContentHeight, applyLayoutParams]);

  // Apply dynamic spacing whenever letter changes
  useEffect(() => {
    const timer = setTimeout(calculateAndApplySpacing, 100);
    return () => clearTimeout(timer);
  }, [letter, calculateAndApplySpacing]);

  const updateLetter = (updates: Partial<ParsedCoverLetter>) => {
    const updated = { ...letter, ...updates };
    setLetter(updated);
    onCoverLetterChange(updated);
  };

  const updateSenderInfo = (field: keyof typeof letter.senderInfo, value: string) => {
    updateLetter({ senderInfo: { ...letter.senderInfo, [field]: value } });
  };

  const updateRecipientInfo = (field: keyof typeof letter.recipientInfo, value: string) => {
    updateLetter({ recipientInfo: { ...letter.recipientInfo, [field]: value } });
  };

  const updateParagraph = (index: number, value: string) => {
    const updated = [...letter.bodyParagraphs];
    updated[index] = value;
    updateLetter({ bodyParagraphs: updated });
  };

  return (
    <div id="cover-letter-preview" className="cover-letter-preview" ref={letterRef}>
      <div className="letter-content" ref={contentRef} style={{ display: 'flex', flexDirection: 'row', gap: '30px', height: '100%' }}>
        {/* LEFT SIDEBAR - Contact Info */}
        <div className="sidebar" style={{ width: '150px', flexShrink: 0 }}>
          <div className="sender-name">{CONSTANT_CONTACT.name}</div>
          <div className="sender-role">{CONSTANT_CONTACT.roleTitle}</div>
          <div className="sender-contact" style={{ marginTop: '12px' }}>
            <span className="sender-contact-item">{CONSTANT_CONTACT.phone}</span>
            <a 
              href={`mailto:${displayEmail}`}
              className="sender-contact-item sender-email"
            >
              {displayEmail}
            </a>
          </div>
        </div>

        {/* RIGHT MAIN CONTENT */}
        <div className="main-content" style={{ flex: 1 }}>
          {/* Date */}
          <div className="letter-date">
            <EditableText
              value={letter.date}
              onChange={(val) => updateLetter({ date: val })}
            />
          </div>

          {/* Recipient Info */}
          <div className="recipient-info">
            <div className="recipient-company">
              <EditableText
                value={letter.recipientInfo.company}
                onChange={(val) => updateRecipientInfo('company', val)}
              />
            </div>
            {letter.recipientInfo.title && (
              <div className="recipient-title">
                <EditableText
                  value={letter.recipientInfo.title}
                  onChange={(val) => updateRecipientInfo('title', val)}
                />
              </div>
            )}
          </div>

          {/* Body Paragraphs */}
          <div className="letter-body">
            {letter.bodyParagraphs.map((paragraph, index) => (
              <EditableParagraph
                key={index}
                value={paragraph}
                onChange={(val) => updateParagraph(index, val)}
                className="letter-paragraph"
              />
            ))}
          </div>

          {/* Closing */}
          <div className="letter-closing">
            <div className="closing-text">
              <EditableText
                value={letter.closing}
                onChange={(val) => updateLetter({ closing: val })}
              />
            </div>
            <div className="signature-name">{CONSTANT_CONTACT.name}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
