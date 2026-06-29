import Link from "next/link";
import { ShieldCheck, Cpu, HardDrive } from "lucide-react";

export default function Footer() {
  return (
    <footer className="w-full border-t border-slate-200 bg-white text-slate-600">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Brand Info */}
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-1.5 text-lg font-bold text-slate-900">
              <span className="bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent">Dasari</span>
              <span className="rounded bg-teal-600 px-1.5 py-0.5 text-xs font-extrabold text-white">PDF</span>
            </Link>
            <p className="text-sm text-slate-500 leading-relaxed max-w-sm">
              DasariPDF is a fast, 100% private PDF and Word toolkit. Everything runs locally in your web browser. Your files never hit our servers.
            </p>
          </div>

          {/* Privacy highlights */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-900">Security & Privacy</h4>
            <div className="space-y-2.5 text-sm">
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                <span><strong>No Uploads:</strong> Files remain on your machine.</span>
              </div>
              <div className="flex items-start gap-2">
                <Cpu className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                <span><strong>Local Processing:</strong> Run calculations on your CPU/GPU.</span>
              </div>
              <div className="flex items-start gap-2">
                <HardDrive className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                <span><strong>Serverless AI:</strong> Text blocks are sent over TLS only for AI tools.</span>
              </div>
            </div>
          </div>

          {/* Site Links */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-900">Information</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/about" className="hover:text-teal-600 transition-colors">
                  About DasariPDF
                </Link>
              </li>
              <li>
                <Link href="/" className="hover:text-teal-600 transition-colors">
                  Explore All Tools
                </Link>
              </li>
              <li>
                <span className="text-xs text-slate-400">
                  Built with Next.js, PDF-lib, PDF.js, and Mammoth.
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-6 text-center text-xs text-slate-400">
          <p>© {new Date().getFullYear()} DasariPDF. Created by Jashwanth Dasari. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
