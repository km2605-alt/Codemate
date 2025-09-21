
# Web Terminal (Next.js)

This project delivers a sleek, web-based terminal that provides a convenient and accessible command-line experience directly in your browser. It's built with Next.js for a fast, modern, and responsive user interface.

## Features

- **Fully interactive terminal**: Execute commands and view output in a clean, responsive window, just like a native shell.
- **Simulated file system**: Navigate and manage a virtual file and directory structure with commands like `ls`, `cd`, `mkdir`, and `rm`.
- **Built-in commands**: Includes `help`, `echo`, and `clear` for a familiar terminal experience.
- **Modern design**: Looks great and works perfectly on any device, from desktops to tablets.

## Supported Commands

- `help` — List available commands
- `echo [text]` — Print text to the terminal
- `clear` — Clear the terminal output
- `ls` — List files and directories in the current directory
- `cd [dir]` — Change directory (use `cd ..` to go up, `cd ~` for home)
- `mkdir [name]` — Create a new directory
- `rm [name]` — Remove a file or directory

## Usage

1. **Install dependencies:**
	```bash
	npm install
	```
2. **Start the development server:**
	```bash
	npm run dev
	```
3. **Open your browser:**
	Visit [http://localhost:3000](http://localhost:3000) to use the web terminal.

## Development

Edit the terminal logic in `src/components/Terminal.tsx` and the main page in `src/app/page.tsx`.

---
This project uses [Next.js](https://nextjs.org) and [Tailwind CSS](https://tailwindcss.com/).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
