"use client";

import { useState } from "react";
import Link from "next/link";
import { 
  Search, 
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
  ArrowRight,
  Shield,
  Cpu,
  Zap,
  HelpCircle
} from "lucide-react";
import { TOOLS, CATEGORIES, Tool } from "@/utils/tools";

// Map iconName to Lucide components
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

export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");

  const getIcon = (name: string, category: string) => {
    const IconComp = ICON_MAP[name];
    const colorClass = category === 'ai' 
      ? 'text-indigo-600 bg-indigo-50 border-indigo-150' 
      : category === 'security'
      ? 'text-emerald-600 bg-emerald-50 border-emerald-150'
      : 'text-teal-650 bg-teal-50 border-teal-150';
    
    // Precise, quiet tool-specific micro-animations triggered on parent hover (.group)
    let animationClass = "transition-mechanical duration-200";
    if (name === "RotateCw") {
      animationClass += " group-hover:rotate-45";
    } else if (name === "Combine") {
      animationClass += " group-hover:scale-95 group-hover:-translate-x-0.5";
    } else if (name === "Scissors") {
      animationClass += " group-hover:-rotate-12";
    } else if (name === "Shrink") {
      animationClass += " group-hover:scale-90";
    } else if (name === "Lock") {
      animationClass += " group-hover:scale-95";
    } else if (name === "Unlock") {
      animationClass += " group-hover:translate-y-[-2px]";
    } else if (name === "Eye") {
      animationClass += " group-hover:scale-105";
    } else if (name === "Trash2") {
      animationClass += " group-hover:translate-y-[-1px]";
    } else if (name === "Crop") {
      animationClass += " group-hover:scale-90";
    } else if (name === "FileText" || name === "FileSpreadsheet" || name === "Image") {
      animationClass += " group-hover:translate-y-[-2px]";
    } else if (name === "Brain" || name === "Sparkles") {
      animationClass += " group-hover:scale-105";
    } else if (name === "Columns") {
      animationClass += " group-hover:translate-x-0.5";
    }

    return IconComp 
      ? <div className={`p-2.5 rounded-xl border ${colorClass} transition-mechanical duration-200 group-hover:bg-white group-hover:shadow-2xs`}><IconComp className={`w-5 h-5 ${animationClass}`} /></div> 
      : <div className={`p-2.5 rounded-xl border ${colorClass}`}><HelpCircle className="w-5 h-5" /></div>;
  };

  const filteredTools = TOOLS.filter((tool) =>
    tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    tool.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex flex-col flex-1">
      {/* Hero Section */}
      <section className="relative overflow-hidden py-20 px-4 sm:px-6 lg:px-8 text-center bg-gradient-to-b from-white to-slate-50 border-b border-slate-100">
        {/* Abstract backdrop blur */}
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-teal-100/40 blur-3xl -z-10"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[55%] h-[55%] rounded-full bg-indigo-100/30 blur-3xl -z-10"></div>

        <div className="mx-auto max-w-4xl space-y-6">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3.5 py-1 text-xs font-semibold text-teal-800 border border-teal-200/60 shadow-sm">
            <Shield className="w-3.5 h-3.5" />
            100% In-Browser Security
          </div>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.15]">
            Every PDF & Word tool you need —{" "}
            <span className="bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent">
              free and private
            </span>
          </h1>
          <p className="text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Merge, split, edit, convert, and compress files locally. Your files never leave your browser, so your private data remains yours.
          </p>

          {/* Search bar */}
          <div className="max-w-md mx-auto relative mt-8">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-slate-400" />
            </div>
            <input
              type="text"
              placeholder="Search tools (e.g., merge, crop, summarizer...)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="block w-full pl-10 pr-4 py-3 border border-slate-200 rounded-2xl bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm transition-all"
            />
          </div>
        </div>
      </section>

      {/* Feature Badges */}
      <section className="py-8 bg-slate-50 border-b border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row items-center gap-3 p-4 rounded-xl bg-white/50 border border-slate-100">
              <div className="p-2 bg-teal-100/50 rounded-lg text-teal-700">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-semibold text-slate-800 text-sm">Strictly Private</h4>
                <p className="text-xs text-slate-500">Processing is local. No servers, no uploads.</p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-3 p-4 rounded-xl bg-white/50 border border-slate-100">
              <div className="p-2 bg-teal-100/50 rounded-lg text-teal-700">
                <Cpu className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-semibold text-slate-800 text-sm">Blazing Fast</h4>
                <p className="text-xs text-slate-500">Zero queue times, files convert instantly.</p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-3 p-4 rounded-xl bg-white/50 border border-slate-100">
              <div className="p-2 bg-teal-100/50 rounded-lg text-teal-700">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-semibold text-slate-800 text-sm">Free Forever</h4>
                <p className="text-xs text-slate-500">No account required, no file size caps.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tools Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 mx-auto max-w-7xl w-full flex-1">
        {searchQuery ? (
          /* Search Results view */
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-slate-850">
              Search Results ({filteredTools.length})
            </h2>
            {filteredTools.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredTools.map((tool) => (
                  <Link
                    key={tool.slug}
                    href={tool.href}
                    className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hover:shadow-sm hover:border-teal-600 transition-mechanical duration-200"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        {getIcon(tool.iconName, tool.category)}
                        <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                          {tool.category}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 group-hover:text-teal-600 transition-colors">
                        {tool.name}
                      </h3>
                      <p className="text-sm text-slate-555 leading-relaxed line-clamp-2">
                        {tool.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-teal-600 group-hover:text-teal-700 transition-colors pt-4 mt-auto">
                      Open Tool
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-slate-500">
                No tools found matching your search. Try "merge", "convert", or "compress".
              </div>
            )}
          </div>
        ) : (
          /* Grouped Categories view */
          <div className="space-y-16">
            {CATEGORIES.map((cat) => {
              const catTools = TOOLS.filter((t) => t.category === cat.id);
              if (catTools.length === 0) return null;

              return (
                <div key={cat.id} className="space-y-6">
                  {/* Category Title & Desc */}
                  <div>
                    <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                      {cat.name}
                    </h2>
                    <p className="text-sm text-slate-500">
                      {cat.description}
                    </p>
                  </div>

                  {/* Category Tools Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {catTools.map((tool) => (
                      <Link
                        key={tool.slug}
                        href={tool.href}
                        className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hover:shadow-sm hover:border-teal-600 transition-mechanical duration-200"
                      >
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            {getIcon(tool.iconName, tool.category)}
                            {tool.category === 'ai' && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-150 animate-pulse">
                                Gemini AI
                              </span>
                            )}
                            {tool.category === 'security' && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-150">
                                Secure
                              </span>
                            )}
                          </div>
                          <h3 className="text-base font-bold text-slate-900 group-hover:text-teal-600 transition-colors">
                            {tool.name}
                          </h3>
                          <p className="text-sm text-slate-555 leading-relaxed line-clamp-2">
                            {tool.description}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs font-bold text-teal-600 group-hover:text-teal-700 transition-colors pt-4 mt-auto">
                          Open Tool
                          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
