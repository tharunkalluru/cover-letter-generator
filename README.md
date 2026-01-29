# CoverForge - Professional Cover Letter Generator

Transform your GPT-generated cover letter text into a beautifully formatted, professional PDF in seconds.

## Features

- **Smart Detection**: Auto-detects sections, company details, and role information
- **Live Editing**: Click any text to edit directly on the preview
- **Perfect PDF**: Download ATS-friendly, high-quality PDFs
- **Role-Specific Tailoring**: Customizable for any job application
- **Professional Format**: Clean, modern cover letter template

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build for Production

```bash
npm run build
npm start
```

## Usage

1. Paste your GPT-generated cover letter text
2. The system automatically formats it into a professional template
3. Click any text to edit directly on the preview
4. Download your perfectly formatted PDF

## Project Structure

```
cover-letter-generator/
├── app/
│   ├── globals.css
│   ├── layout.tsx
│   ├── page.tsx
│   └── share/
│       └── [token]/
│           └── page.tsx
├── components/
│   ├── DownloadButton.tsx
│   ├── EditableCoverLetterPreview.tsx
│   └── TextInput.tsx
├── lib/
│   ├── formatMetrics.ts
│   ├── parser.ts
│   ├── pdfGenerator.ts
│   └── shareLinks.ts
└── public/
    └── fonts/
```

## Tech Stack

- **Framework**: Next.js 14
- **Styling**: Tailwind CSS
- **PDF Generation**: jsPDF
- **Fonts**: Carlito (metrically identical to Calibri)
- **Icons**: Lucide React

## License

Private - All rights reserved
