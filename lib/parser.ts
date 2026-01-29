/**
 * Cover Letter Parser
 * 
 * Parses GPT-generated cover letter text into structured data
 * for formatting and PDF generation.
 */

export interface SenderInfo {
  name: string;
  address?: string;
  city?: string;
  email?: string;
  phone?: string;
  linkedin?: string;
  portfolio?: string;
}

export interface RecipientInfo {
  name?: string;
  title?: string;
  company: string;
  address?: string;
  city?: string;
}

export interface ParsedCoverLetter {
  senderInfo: SenderInfo;
  recipientInfo: RecipientInfo;
  date: string;
  salutation: string;
  bodyParagraphs: string[];
  closing: string;
  signatureName: string;
  targetRole?: string;
}

// Common salutation patterns
const SALUTATION_PATTERNS = [
  /^Dear\s+.+[,:]$/i,
  /^Hello\s+.+[,:]$/i,
  /^Hi\s+.+[,:]$/i,
  /^To\s+Whom\s+It\s+May\s+Concern[,:]$/i,
  /^Dear\s+Hiring\s+(?:Manager|Team|Committee)[,:]$/i,
];

// Common closing patterns
const CLOSING_PATTERNS = [
  /^Sincerely[,]?$/i,
  /^Best\s+(?:regards|wishes)[,]?$/i,
  /^Kind\s+regards[,]?$/i,
  /^Regards[,]?$/i,
  /^Respectfully[,]?$/i,
  /^Warm\s+regards[,]?$/i,
  /^Thank\s+you[,]?$/i,
  /^With\s+(?:appreciation|gratitude)[,]?$/i,
];

// Date patterns
const DATE_PATTERNS = [
  /^(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}$/i,
  /^\d{1,2}\/\d{1,2}\/\d{4}$/,
  /^\d{4}-\d{2}-\d{2}$/,
  /^\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}$/i,
];

function isSalutation(line: string): boolean {
  return SALUTATION_PATTERNS.some(pattern => pattern.test(line.trim()));
}

function isClosing(line: string): boolean {
  return CLOSING_PATTERNS.some(pattern => pattern.test(line.trim()));
}

function isDate(line: string): boolean {
  return DATE_PATTERNS.some(pattern => pattern.test(line.trim()));
}

function looksLikeAddress(line: string): boolean {
  // Check for common address patterns
  if (/\d{5}(-\d{4})?/.test(line)) return true; // ZIP code
  if (/,\s*[A-Z]{2}\s*\d{5}/.test(line)) return true; // City, ST ZIP
  if (/^\d+\s+\w+/.test(line) && /(?:St|Street|Ave|Avenue|Blvd|Boulevard|Rd|Road|Dr|Drive|Ln|Lane|Way|Ct|Court)/i.test(line)) return true;
  return false;
}

function looksLikeContactInfo(line: string): boolean {
  // Email
  if (/[\w.-]+@[\w.-]+\.\w+/.test(line)) return true;
  // Phone
  if (/\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/.test(line)) return true;
  // LinkedIn
  if (/linkedin/i.test(line)) return true;
  // Website
  if (/\.(com|io|dev|me|org|net)/i.test(line) && !/@/.test(line)) return true;
  
  return false;
}

function extractContactInfo(lines: string[]): { email?: string; phone?: string; linkedin?: string; portfolio?: string } {
  const result: { email?: string; phone?: string; linkedin?: string; portfolio?: string } = {};
  
  for (const line of lines) {
    // Email
    const emailMatch = line.match(/[\w.-]+@[\w.-]+\.\w+/);
    if (emailMatch && !result.email) {
      result.email = emailMatch[0];
    }
    
    // Phone
    const phoneMatch = line.match(/\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/);
    if (phoneMatch && !result.phone) {
      result.phone = phoneMatch[0];
    }
    
    // LinkedIn
    if (/linkedin/i.test(line) && !result.linkedin) {
      const linkedinMatch = line.match(/(?:linkedin\.com\/in\/|in\/)?([\w-]+)/i);
      if (linkedinMatch) {
        result.linkedin = `in/${linkedinMatch[1]}`;
      }
    }
    
    // Portfolio/Website
    const websiteMatch = line.match(/([\w-]+\.(?:com|io|dev|me|org|net))/i);
    if (websiteMatch && !/@/.test(websiteMatch[0]) && !/linkedin/i.test(websiteMatch[0]) && !result.portfolio) {
      result.portfolio = websiteMatch[0];
    }
  }
  
  return result;
}

function getOrdinalSuffix(day: number): string {
  if (day > 3 && day < 21) return 'th';
  switch (day % 10) {
    case 1: return 'st';
    case 2: return 'nd';
    case 3: return 'rd';
    default: return 'th';
  }
}

function getCurrentDate(): string {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 
                  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const now = new Date();
  const day = now.getDate();
  const suffix = getOrdinalSuffix(day);
  return `${months[now.getMonth()]} ${day}${suffix}, ${now.getFullYear()}`;
}

export function parseCoverLetterText(text: string): ParsedCoverLetter {
  // Normalize line endings and clean up
  const normalizedText = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = normalizedText.split('\n').map(line => line.trim());
  
  const result: ParsedCoverLetter = {
    senderInfo: { name: '' },
    recipientInfo: { company: '', title: 'Hiring Manager' },
    date: getCurrentDate(),
    salutation: '',
    bodyParagraphs: [],
    closing: 'Sincerely,',
    signatureName: '',
  };

  let currentIndex = 0;
  
  // Skip empty lines at the start
  while (currentIndex < lines.length && !lines[currentIndex]) {
    currentIndex++;
  }
  
  // FIRST LINE IS ALWAYS THE COMPANY NAME
  if (currentIndex < lines.length && lines[currentIndex]) {
    result.recipientInfo.company = lines[currentIndex];
    currentIndex++;
  }
  
  // Skip empty lines after company name
  while (currentIndex < lines.length && !lines[currentIndex]) {
    currentIndex++;
  }
  
  // Check if next line looks like a title (optional)
  if (currentIndex < lines.length && lines[currentIndex]) {
    const line = lines[currentIndex];
    // Check if it looks like a title/role line
    if (/(?:Hiring|Manager|Director|Head|Lead|VP|President|Officer|Recruiter|Coordinator|Team|Product|Engineering|HR|Talent)/i.test(line) && !isSalutation(line) && !isDate(line)) {
      result.recipientInfo.title = line;
      currentIndex++;
    }
  }
  
  // Skip empty lines
  while (currentIndex < lines.length && !lines[currentIndex]) {
    currentIndex++;
  }
  
  // Skip any date line in input - we always use current date
  if (currentIndex < lines.length && isDate(lines[currentIndex])) {
    currentIndex++;
  }
  
  // Skip empty lines
  while (currentIndex < lines.length && !lines[currentIndex]) {
    currentIndex++;
  }
  
  // Skip salutation if present (Dear..., Hello..., etc.)
  if (currentIndex < lines.length && isSalutation(lines[currentIndex])) {
    currentIndex++;
  }
  
  // Skip empty lines
  while (currentIndex < lines.length && !lines[currentIndex]) {
    currentIndex++;
  }
  
  // Parse body paragraphs until we hit closing
  let currentParagraph: string[] = [];
  let foundClosing = false;
  
  while (currentIndex < lines.length && !foundClosing) {
    const line = lines[currentIndex];
    
    if (isClosing(line)) {
      // Save current paragraph if exists
      if (currentParagraph.length > 0) {
        result.bodyParagraphs.push(currentParagraph.join(' '));
        currentParagraph = [];
      }
      result.closing = line.endsWith(',') ? line : line + ',';
      foundClosing = true;
      currentIndex++;
      continue;
    }
    
    if (!line) {
      // Empty line - end of paragraph
      if (currentParagraph.length > 0) {
        result.bodyParagraphs.push(currentParagraph.join(' '));
        currentParagraph = [];
      }
    } else {
      currentParagraph.push(line);
    }
    
    currentIndex++;
  }
  
  // Add any remaining paragraph
  if (currentParagraph.length > 0) {
    result.bodyParagraphs.push(currentParagraph.join(' '));
  }
  
  // Skip empty lines after closing
  while (currentIndex < lines.length && !lines[currentIndex]) {
    currentIndex++;
  }
  
  // Look for signature name
  if (currentIndex < lines.length) {
    result.signatureName = lines[currentIndex];
  }
  
  // Try to extract target role from body
  const fullBody = result.bodyParagraphs.join(' ');
  const roleMatch = fullBody.match(/(?:position|role|opportunity)\s+(?:of|as)\s+(?:a\s+)?([^.,]+)/i);
  if (roleMatch) {
    result.targetRole = roleMatch[1].trim();
  }
  
  // Default title if not set or empty
  if (!result.recipientInfo.title) {
    result.recipientInfo.title = 'Hiring Manager';
  }
  
  console.log('[Parser] Parsed cover letter:', result);
  
  return result;
}

/**
 * Convert parsed cover letter back to formatted text
 */
export function coverLetterToText(parsed: ParsedCoverLetter): string {
  let text = '';
  
  // Sender info
  if (parsed.senderInfo.name) {
    text += parsed.senderInfo.name + '\n';
  }
  if (parsed.senderInfo.address) {
    text += parsed.senderInfo.address + '\n';
  }
  if (parsed.senderInfo.city) {
    text += parsed.senderInfo.city + '\n';
  }
  if (parsed.senderInfo.email) {
    text += parsed.senderInfo.email + '\n';
  }
  if (parsed.senderInfo.phone) {
    text += parsed.senderInfo.phone + '\n';
  }
  
  text += '\n';
  
  // Date
  text += parsed.date + '\n\n';
  
  // Recipient info
  if (parsed.recipientInfo.name) {
    text += parsed.recipientInfo.name + '\n';
  }
  if (parsed.recipientInfo.title) {
    text += parsed.recipientInfo.title + '\n';
  }
  if (parsed.recipientInfo.company) {
    text += parsed.recipientInfo.company + '\n';
  }
  if (parsed.recipientInfo.address) {
    text += parsed.recipientInfo.address + '\n';
  }
  if (parsed.recipientInfo.city) {
    text += parsed.recipientInfo.city + '\n';
  }
  
  text += '\n';
  
  // Salutation
  text += parsed.salutation + '\n\n';
  
  // Body
  text += parsed.bodyParagraphs.join('\n\n') + '\n\n';
  
  // Closing
  text += parsed.closing + '\n\n';
  
  // Signature
  text += parsed.signatureName;
  
  return text;
}
