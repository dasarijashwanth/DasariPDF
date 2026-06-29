"use client";

import { useState } from "react";
import Link from "next/link";
import { 
  ChevronDown, 
  Menu, 
  X, 
  Combine, 
  Scissors, 
  Trash2, 
  RotateCw, 
  Grid, 
  FileText, 
  FileSpreadsheet, 
  Image as ImageIcon, 
  FileImage, 
  Edit3, 
  Stamp, 
  Binary, 
  Crop, 
  FormInput, 
  Shrink, 
  Brain, 
  Sparkles,
  Columns,
  Lock,
  Unlock,
  Eye,
  HelpCircle
} from "lucide-react";
import { TOOLS, CATEGORIES, Tool } from "@/utils/tools";

// Map iconName strings to Lucide components
const ICON_MAP: Record<string, React.ComponentType<any>> = {
  Combine,
  Scissors,
  Trash2,
  RotateCw,
  Grid,
  FileText,
  FileSpreadsheet,
  Image: ImageIcon,
  FileImage,
  Edit3,
  Stamp,
  Binary,
  Crop,
  FormInput,
  Shrink,
  Brain,
  Sparkles,
  Columns,
  Lock,
  Unlock,
  Eye,
};

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

  const getIcon = (name: string) => {
    const IconComp = ICON_MAP[name];
    return IconComp ? <IconComp className="w-4 h-4" /> : <HelpCircle className="w-4 h-4" />;
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200 bg-white/80 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <div className="flex items-center">
            <Link href="/" className="flex items-center gap-1.5 text-xl font-bold tracking-tight text-slate-900">
              <span className="bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent">Dasari</span>
              <span className="rounded bg-teal-600 px-1.5 py-0.5 text-xs font-extrabold text-white">PDF</span>
            </Link>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-6">
            <div className="relative group">
              <button
                className="flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-teal-600 transition-colors py-2"
                onClick={() => setActiveDropdown(activeDropdown === "tools" ? null : "tools")}
                onMouseEnter={() => setActiveDropdown("tools")}
              >
                Tools
                <ChevronDown className="w-4 h-4" />
              </button>

              {/* Mega Dropdown */}
              <div 
                className={`absolute left-1/2 -translate-x-1/2 top-full mt-1 w-[800px] rounded-xl border border-slate-200 bg-white p-6 shadow-xl transition-all duration-200 ${
                  activeDropdown === "tools" 
                    ? "opacity-100 translate-y-0 visible" 
                    : "opacity-0 -translate-y-2 invisible group-hover:opacity-100 group-hover:translate-y-0 group-hover:visible"
                }`}
                onMouseLeave={() => setActiveDropdown(null)}
              >
                <div className="grid grid-cols-3 gap-x-6 gap-y-6 max-h-[450px] overflow-y-auto pr-2">
                  {CATEGORIES.map((cat) => (
                    <div key={cat.id} className="space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        {cat.name}
                      </h4>
                      <ul className="space-y-1.5">
                        {TOOLS.filter((t) => t.category === cat.id).map((tool) => (
                          <li key={tool.slug}>
                            <Link
                              href={tool.href}
                              className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm text-slate-700 hover:bg-teal-50 hover:text-teal-700 transition-all"
                              onClick={() => setActiveDropdown(null)}
                            >
                              <span className="text-teal-600">{getIcon(tool.iconName)}</span>
                              <span className="font-medium">{tool.name}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <Link href="/about" className="text-sm font-medium text-slate-600 hover:text-teal-600 transition-colors">
              About
            </Link>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700 border border-teal-200">
              <span className="h-1.5 w-1.5 rounded-full bg-teal-500 animate-pulse"></span>
              100% Client-Side
            </span>
          </nav>

          {/* Mobile menu button */}
          <div className="flex md:hidden items-center gap-3">
            <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700 border border-teal-200">
              Client-Side
            </span>
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="inline-flex items-center justify-center rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus:outline-none transition-colors"
            >
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-4 shadow-inner max-h-[80vh] overflow-y-auto">
          <div className="space-y-4">
            {CATEGORIES.map((cat) => (
              <div key={cat.id} className="space-y-1">
                <h4 className="px-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                  {cat.name}
                </h4>
                <div className="grid grid-cols-2 gap-1 mt-1">
                  {TOOLS.filter((t) => t.category === cat.id).map((tool) => (
                    <Link
                      key={tool.slug}
                      href={tool.href}
                      className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-slate-700 hover:bg-teal-50 hover:text-teal-700 transition-all"
                      onClick={() => setIsOpen(false)}
                    >
                      <span className="text-teal-600">{getIcon(tool.iconName)}</span>
                      <span className="font-medium truncate">{tool.name}</span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-100 pt-3">
            <Link
              href="/about"
              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              onClick={() => setIsOpen(false)}
            >
              About
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
