# Ward: Survival AI

**Ward** is a next-generation survival assistant application designed for the **Google - The Gemma 3n Impact Challenge**. It provides critical analysis and assistance in high-stakes situations, leveraging a dual-AI model approach for both online and offline scenarios.

## Current Status (as of 2025-08-04)

- **Core Functionality:** The application's UI/UX templates, user flows, and core components are complete and stable.
- **Critical Bug Fix:** A major data-loss bug related to state management and IndexedDB has been identified and fixed.
- **Next Stage:** The project is now ready for the integration of the AI models:
    - **Gemma:** For offline, on-device analysis.
    - **Gemini API:** For enhanced, online capabilities.

## Getting Started

This is a [Next.js](https://nextjs.org/) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

### Prerequisites

- Node.js (v18.x or later)
- npm or yarn

### Installation

1.  Clone the repository:
    ```bash
    git clone https://github.com/atNeoCoder/Ward.git
    ```
2.  Navigate to the project directory:
    ```bash
    cd Ward
    ```
3.  Install dependencies:
    ```bash
    npm install
    ```

### Running the Development Server

First, create a `.env.local` file in the root of the `Ward` directory and add your Google AI API key:

```
NEXT_PUBLIC_GEMINI_API_KEY=YOUR_API_KEY
```

Then, run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the main page by modifying `src/app/page.tsx`.