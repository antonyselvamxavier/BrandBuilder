/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { GoogleGenAI } from "@google/genai";
import { motion, AnimatePresence } from "motion/react";
import { 
  Layout, 
  Newspaper, 
  Share2, 
  Loader2, 
  Sparkles,
  ArrowRight,
  Info,
  Plus,
  Image as ImageIcon
} from 'lucide-react';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

type Medium = 'billboard' | 'newspaper' | 'social';

interface GeneratedAsset {
  medium: Medium;
  url: string;
  prompt: string;
}

export default function App() {
  const [description, setDescription] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [assets, setAssets] = useState<GeneratedAsset[]>([]);
  const [detailedDescription, setDetailedDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const generateAssets = async () => {
    if (!description.trim()) return;

    setIsGenerating(true);
    setError(null);
    setAssets([]);

    try {
      // 1. Generate a detailed visual description for consistency
      const textModel = "gemini-2.5-flash";
      const textResponse = await ai.models.generateContent({
        model: textModel,
        contents: `Create a highly detailed visual description of a product based on this: "${description}". 
        Focus on: materials, colors, shape, logo placement, and unique textures. 
        The description should be purely visual and objective. 
        Do NOT include people in the description. 
        Keep it concise but specific enough to ensure consistency in image generation.`,
      });

      const visualDetail = textResponse.text || description;
      setDetailedDescription(visualDetail);

      const mediums: Medium[] = ['billboard', 'newspaper', 'social'];
      const imageModel = "gemini-2.5-flash-image";

      const assetPromises = mediums.map(async (medium) => {
        let mediumPrompt = "";
        let aspectRatio: "1:1" | "16:9" | "4:3" | "3:4" | "9:16" = "1:1";

        switch (medium) {
          case 'billboard':
            mediumPrompt = `A high-end outdoor billboard advertisement featuring the following product: ${visualDetail}. The billboard is located in a clean, modern urban environment at dusk. The product is the hero of the shot. Professional commercial photography, sharp focus, cinematic lighting. NO PEOPLE.`;
            aspectRatio = "16:9";
            break;
          case 'newspaper':
            mediumPrompt = `A full-page newspaper advertisement in a premium broadsheet. The ad features a high-contrast, elegant photograph of the following product: ${visualDetail}. The layout is minimalist with sophisticated typography. NO PEOPLE. The image should look like a high-quality print ad.`;
            aspectRatio = "3:4";
            break;
          case 'social':
            mediumPrompt = `A vibrant, high-energy social media product shot for Instagram. The product is: ${visualDetail}. It is placed on a stylish, minimalist background with creative studio lighting and soft shadows. Modern, trendy aesthetic. NO PEOPLE.`;
            aspectRatio = "1:1";
            break;
        }

        const response = await ai.models.generateContent({
          model: imageModel,
          contents: { parts: [{ text: mediumPrompt }] },
          config: {
            imageConfig: {
              aspectRatio: aspectRatio,
            }
          }
        });

        let imageUrl = "";
        for (const part of response.candidates?.[0]?.content?.parts || []) {
          if (part.inlineData) {
            imageUrl = `data:image/png;base64,${part.inlineData.data}`;
            break;
          }
        }

        if (!imageUrl) throw new Error(`Failed to generate image for ${medium}`);

        return {
          medium,
          url: imageUrl,
          prompt: mediumPrompt
        };
      });

      const results = await Promise.all(assetPromises);
      setAssets(results);
    } catch (err) {
      console.error(err);
      setError("Something went wrong during generation. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5] text-[#1a1a1a] font-sans selection:bg-emerald-100">
      {/* Header */}
      <header className="border-b border-black/5 bg-white/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-semibold tracking-tight">Brand Builder</h1>
          </div>
          <div className="text-xs font-mono text-gray-400 uppercase tracking-widest">
            Powered by Nano-Banana
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid lg:grid-cols-[400px_1fr] gap-12 items-start">
          {/* Controls */}
          <section className="space-y-8 sticky top-28">
            <div className="space-y-4">
              <h2 className="text-3xl font-light tracking-tight leading-tight">
                Imagine your product <br />
                <span className="font-semibold text-emerald-600 italic">everywhere.</span>
              </h2>
              <p className="text-gray-500 text-sm leading-relaxed">
                Describe your product in detail. We'll generate consistent brand assets for billboards, newspapers, and social media.
              </p>
            </div>

            <div className="space-y-4">
              <div className="relative">
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. A sleek, matte black espresso machine with copper accents and a minimalist interface..."
                  className="w-full h-40 p-4 bg-white border border-black/10 rounded-2xl shadow-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all resize-none text-sm leading-relaxed"
                />
                <div className="absolute bottom-3 right-3 text-[10px] font-mono text-gray-400 uppercase">
                  Product Description
                </div>
              </div>

              <button
                onClick={generateAssets}
                disabled={isGenerating || !description.trim()}
                className="w-full py-4 bg-[#1a1a1a] text-white rounded-2xl font-medium flex items-center justify-center gap-2 hover:bg-black transition-all disabled:opacity-50 disabled:cursor-not-allowed group"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Generating Assets...
                  </>
                ) : (
                  <>
                    Generate Brand Assets
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            </div>

            {error && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 bg-red-50 border border-red-100 rounded-xl text-red-600 text-xs flex gap-2 items-start"
              >
                <Info className="w-4 h-4 shrink-0" />
                {error}
              </motion.div>
            )}

            {detailedDescription && !isGenerating && (
              <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-xl space-y-2">
                <div className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">Consistency Model</div>
                <p className="text-xs text-emerald-800 leading-relaxed italic">
                  "{detailedDescription}"
                </p>
              </div>
            )}
          </section>

          {/* Results */}
          <section className="space-y-12">
            <AnimatePresence mode="wait">
              {isGenerating ? (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="grid grid-cols-1 md:grid-cols-2 gap-6"
                >
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="aspect-square bg-white rounded-3xl border border-black/5 animate-pulse flex items-center justify-center">
                      <div className="text-center space-y-2">
                        <Loader2 className="w-8 h-8 animate-spin text-gray-300 mx-auto" />
                        <div className="text-[10px] font-mono text-gray-400 uppercase tracking-widest">Rendering Medium {i}</div>
                      </div>
                    </div>
                  ))}
                </motion.div>
              ) : assets.length > 0 ? (
                <motion.div
                  key="results"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="grid grid-cols-1 md:grid-cols-2 gap-8"
                >
                  {assets.map((asset, index) => (
                    <motion.div
                      key={asset.medium}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className={`group relative bg-white rounded-3xl border border-black/5 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-500 ${
                        asset.medium === 'billboard' ? 'md:col-span-2' : ''
                      }`}
                    >
                      <div className="absolute top-4 left-4 z-10">
                        <div className="px-3 py-1.5 bg-white/90 backdrop-blur-sm rounded-full flex items-center gap-2 shadow-sm border border-black/5">
                          {asset.medium === 'billboard' && <Layout className="w-3.5 h-3.5" />}
                          {asset.medium === 'newspaper' && <Newspaper className="w-3.5 h-3.5" />}
                          {asset.medium === 'social' && <Share2 className="w-3.5 h-3.5" />}
                          <span className="text-[10px] font-bold uppercase tracking-wider">
                            {asset.medium}
                          </span>
                        </div>
                      </div>
                      
                      <div className="relative overflow-hidden aspect-[16/9] md:aspect-auto">
                        <img
                          src={asset.url}
                          alt={`${asset.medium} asset`}
                          referrerPolicy="no-referrer"
                          className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 ${
                            asset.medium === 'billboard' ? 'aspect-[21/9]' : 'aspect-square'
                          }`}
                        />
                      </div>

                      <div className="p-6 bg-white border-t border-black/5">
                        <div className="flex items-center justify-between">
                          <div className="space-y-1">
                            <div className="text-xs font-medium text-gray-400 uppercase tracking-widest">Medium</div>
                            <div className="text-lg font-semibold capitalize">{asset.medium}</div>
                          </div>
                          <a 
                            href={asset.url} 
                            download={`brand-${asset.medium}.png`}
                            className="p-3 rounded-full bg-gray-50 hover:bg-emerald-50 text-gray-400 hover:text-emerald-600 transition-colors"
                          >
                            <Plus className="w-5 h-5" />
                          </a>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              ) : (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center justify-center py-32 text-center space-y-6"
                >
                  <div className="w-20 h-20 bg-white rounded-3xl border border-black/5 flex items-center justify-center shadow-sm">
                    <ImageIcon className="w-8 h-8 text-gray-300" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-medium tracking-tight">No assets generated yet</h3>
                    <p className="text-gray-400 text-sm max-w-xs mx-auto">
                      Enter a product description on the left to start building your brand visual identity.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-black/5 py-12 mt-12 bg-white">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2 opacity-50">
            <Sparkles className="w-4 h-4" />
            <span className="text-xs font-semibold uppercase tracking-widest">Brand Builder App</span>
          </div>
          <div className="text-[10px] font-mono text-gray-400 uppercase tracking-[0.2em]">
            Strictly No People • Consistent Branding • AI Generated
          </div>
        </div>
      </footer>
    </div>
  );
}
