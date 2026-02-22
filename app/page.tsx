"use client";
import { useState, useMemo } from "react";

interface Variant {
  name: string;
  price: number;
  visitors: number;
  conversions: number;
}

export default function Home() {
  const [variants, setVariants] = useState<Variant[]>([
    { name: "Control ($29/mo)", price: 29, visitors: 1000, conversions: 50 },
    { name: "Variant ($49/mo)", price: 49, visitors: 1000, conversions: 35 },
  ]);

  const update = (i: number, updates: Partial<Variant>) => {
    setVariants(variants.map((v, idx) => (idx === i ? { ...v, ...updates } : v)));
  };

  const addVariant = () => {
    setVariants([...variants, { name: `Variant ${variants.length}`, price: 39, visitors: 1000, conversions: 40 }]);
  };

  const removeVariant = (i: number) => {
    if (variants.length <= 2) return;
    setVariants(variants.filter((_, idx) => idx !== i));
  };

  const analysis = useMemo(() => {
    return variants.map((v) => {
      const cr = v.visitors > 0 ? (v.conversions / v.visitors) * 100 : 0;
      const revenuePerVisitor = v.visitors > 0 ? (v.conversions * v.price) / v.visitors : 0;
      const mrr = v.conversions * v.price;
      const arr = mrr * 12;
      return { ...v, cr, revenuePerVisitor, mrr, arr };
    });
  }, [variants]);

  const bestByRevenue = analysis.reduce((best, v) => (v.revenuePerVisitor > best.revenuePerVisitor ? v : best), analysis[0]);
  const bestByCR = analysis.reduce((best, v) => (v.cr > best.cr ? v : best), analysis[0]);

  // Simple z-test for significance between first two variants
  const significance = useMemo(() => {
    if (variants.length < 2) return null;
    const [a, b] = variants;
    const p1 = a.visitors > 0 ? a.conversions / a.visitors : 0;
    const p2 = b.visitors > 0 ? b.conversions / b.visitors : 0;
    const p = (a.conversions + b.conversions) / (a.visitors + b.visitors);
    const se = Math.sqrt(p * (1 - p) * (1 / a.visitors + 1 / b.visitors));
    const z = se > 0 ? Math.abs(p1 - p2) / se : 0;
    const significant = z > 1.96; // 95% confidence
    return { z: z.toFixed(2), significant, confidence: z > 2.58 ? "99%" : z > 1.96 ? "95%" : "Not significant" };
  }, [variants]);

  const fmt = (n: number) => n >= 1000 ? `$${(n / 1000).toFixed(1)}k` : `$${n.toFixed(0)}`;

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-2">🧪 A/B Price Tester</h1>
      <p className="text-gray-400 mb-8">Find the optimal price point for your subscription</p>

      {/* Variant Inputs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        {variants.map((v, i) => (
          <div key={i} className="bg-gray-900 rounded-xl p-5 border border-gray-800">
            <div className="flex items-center justify-between mb-4">
              <input value={v.name} onChange={(e) => update(i, { name: e.target.value })} className="bg-transparent font-semibold focus:outline-none" />
              {variants.length > 2 && <button onClick={() => removeVariant(i)} className="text-red-400 text-sm">Remove</button>}
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-gray-400">Price ($/month)</label>
                <input type="number" value={v.price} onChange={(e) => update(i, { price: Number(e.target.value) })} className="w-full bg-gray-800 rounded-lg px-3 py-2 text-sm mt-1" />
              </div>
              <div>
                <label className="text-xs text-gray-400">Visitors</label>
                <input type="number" value={v.visitors} onChange={(e) => update(i, { visitors: Number(e.target.value) })} className="w-full bg-gray-800 rounded-lg px-3 py-2 text-sm mt-1" />
              </div>
              <div>
                <label className="text-xs text-gray-400">Conversions</label>
                <input type="number" value={v.conversions} onChange={(e) => update(i, { conversions: Number(e.target.value) })} className="w-full bg-gray-800 rounded-lg px-3 py-2 text-sm mt-1" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <button onClick={addVariant} className="bg-gray-800 hover:bg-gray-700 px-4 py-2 rounded-lg text-sm mb-8">+ Add Variant</button>

      {/* Results */}
      <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-x-auto mb-6">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-800 text-gray-400">
              <th className="px-4 py-3 text-left">Variant</th>
              <th className="px-4 py-3 text-right">Price</th>
              <th className="px-4 py-3 text-right">Conv. Rate</th>
              <th className="px-4 py-3 text-right">Rev/Visitor</th>
              <th className="px-4 py-3 text-right">MRR</th>
              <th className="px-4 py-3 text-right">ARR</th>
            </tr>
          </thead>
          <tbody>
            {analysis.map((v, i) => (
              <tr key={i} className={`border-b border-gray-800/50 ${v.name === bestByRevenue.name ? "bg-green-500/5" : ""}`}>
                <td className="px-4 py-3 font-medium">{v.name} {v.name === bestByRevenue.name && "👑"}</td>
                <td className="px-4 py-3 text-right">${v.price}</td>
                <td className="px-4 py-3 text-right">{v.cr.toFixed(1)}%</td>
                <td className="px-4 py-3 text-right font-medium text-green-400">${v.revenuePerVisitor.toFixed(2)}</td>
                <td className="px-4 py-3 text-right">{fmt(v.mrr)}</td>
                <td className="px-4 py-3 text-right text-gray-400">{fmt(v.arr)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Significance */}
      {significance && (
        <div className={`rounded-xl p-5 border mb-6 ${significance.significant ? "bg-green-500/10 border-green-500/30" : "bg-yellow-500/10 border-yellow-500/30"}`}>
          <h3 className="font-semibold mb-1">Statistical Significance</h3>
          <p className="text-sm">
            Z-score: {significance.z} | Confidence: <span className="font-bold">{significance.confidence}</span>
          </p>
          <p className="text-sm text-gray-400 mt-1">
            {significance.significant
              ? "The difference in conversion rates is statistically significant."
              : "Need more data to determine significance. Keep running the test."}
          </p>
        </div>
      )}

      {/* Recommendation */}
      <div className="bg-gray-900 rounded-xl p-5 border border-gray-800">
        <h3 className="font-semibold mb-2">💡 Recommendation</h3>
        <p className="text-sm text-gray-300">
          <strong>{bestByRevenue.name}</strong> generates the most revenue per visitor (${bestByRevenue.revenuePerVisitor.toFixed(2)}/visitor)
          {bestByRevenue.name !== bestByCR.name && <>, while <strong>{bestByCR.name}</strong> has the highest conversion rate ({bestByCR.cr.toFixed(1)}%)</>}.
          {" "}Projected ARR at {bestByRevenue.name}: <strong>{fmt(bestByRevenue.arr)}</strong>.
        </p>
      </div>
    </main>
  );
}
