"use client";
import { useState } from "react";
import jsPDF from "jspdf";

export default function Home() {
  const [resume, setResume] = useState("");
  const [file, setFile] = useState<any>(null);
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  const handleFile = (e: any) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;
    setFile(selectedFile);
  };

  const handleClick = async () => {
    try {
      setLoading(true);

      const formData = new FormData();
      if (resume) formData.append("resume", resume);
      if (file) formData.append("file", file);

      const res = await fetch("/api/analyze", {
        method: "POST",
        body: formData
      });

      const data = await res.json();
      setResult(data.result || "❌ No result");
    } catch (err: any) {
      setResult("❌ Error: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const getATS = () => {
    if (!result) return 0;
    const match = result.match(/([0-9]{2,3})\s*\/\s*100/);
    return match ? parseInt(match[1]) : 70;
  };

  const ats = getATS();


  const extractSection = (key: string) => {
  const regex = new RegExp(`${key}[\\s\\S]*?(?=\\n\\n|$)`, "i");
  const match = result.match(regex);
  return match ? match[0] : "Not available";
};

  const downloadPDF = () => {
  const doc = new jsPDF();

  const ats = getATS();

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(18);
  doc.text("Resume Analysis Report", 20, 20);

  doc.setFontSize(12);
  doc.setFont("Helvetica", "normal");

  doc.text(`ATS Score: ${ats}/100`, 20, 35);

  const sections = [
    { title: "Summary", content: extractSection("Summary") },
    { title: "Experience", content: extractSection("Experience") },
    { title: "Skills", content: extractSection("Skills") },
    { title: "Formatting", content: extractSection("Formatting") }
  ];

  let y = 50;

  sections.forEach((sec) => {
    doc.setFont("Helvetica", "bold");
    doc.text(sec.title, 20, y);

    doc.setFont("Helvetica", "normal");

    const lines = doc.splitTextToSize(sec.content, 170);
    y += 8;

    doc.text(lines, 20, y);
    y += lines.length * 6 + 10;

    if (y > 270) {
      doc.addPage();
      y = 20;
    }
  });

  doc.save("Resume_Report.pdf");
};
  return (
    // <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black text-white p-6">
    <div className="relative min-h-screen animated-bg text-white p-6 overflow-hidden">
      

      <div className="max-w-6xl mx-auto space-y-8">

        {/* HERO */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 text-transparent bg-clip-text">
            🚀 AI Resume Enhancer
          </h1>
          <p className="text-gray-400">
            Get ATS score, smart suggestions & improve your resume instantly
          </p>
        </div>

        {/* INPUT BOX */}
        <div className="bg-white/5 backdrop-blur-lg border border-white/10 p-6 rounded-2xl shadow-lg">

          <textarea
            className="w-full h-40 p-4 rounded-xl bg-black/40 border border-gray-700 focus:ring-2 focus:ring-purple-500 outline-none transition"
            placeholder="Paste your resume..."
            value={resume}
            onChange={(e) => setResume(e.target.value)}
          />

          <div className="flex items-center justify-between mt-3">
            <input
              type="file"
              accept=".pdf"
              onChange={handleFile}
              className="text-sm"
            />
            <span className="text-xs text-yellow-400">
              ⚠️ PDF parsing limited
            </span>
          </div>

          <button
            onClick={handleClick}
            className="mt-5 w-full py-3 rounded-xl bg-gradient-to-r from-blue-500 to-purple-600 hover:scale-105 active:scale-95 transition-all duration-300 shadow-lg"
          >
            {loading ? "⏳ Analyzing..." : "✨ Analyze Resume"}
          </button>
        </div>

        {/* RESULTS */}
        {result && (
          <div className="space-y-6">

            {/* ATS SCORE */}
            <div className="bg-white/5 p-5 rounded-2xl border border-white/10">
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-semibold">📊 ATS Score</h2>
                <span className="text-xl font-bold">{ats}/100</span>
              </div>

              <div className="w-full bg-gray-700 h-3 rounded-full mt-3 overflow-hidden">
                <div
                  className={`h-3 rounded-full transition-all duration-1000 ${
                    ats > 75 ? "bg-green-500" : ats > 50 ? "bg-yellow-400" : "bg-red-500"
                  }`}
                  style={{ width: `${ats}%` }}
                />
              </div>
            </div>

            {/* CARDS */}
            <div className="grid md:grid-cols-2 gap-6">

              {[
                { title: "📄 Summary", key: "Summary" },
                { title: "💼 Experience", key: "Experience" },
                { title: "🛠 Skills", key: "Skills" },
                { title: "🎨 Formatting", key: "Formatting" }
              ].map((item, i) => (
                <div
                  key={i}
                  className="bg-white/5 p-5 rounded-2xl border border-white/10 hover:scale-[1.03] hover:shadow-xl transition-all duration-300"
                >
                  <h3 className="font-semibold mb-2 text-purple-300">
                    {item.title}
                  </h3>
                  <p className="text-sm text-gray-300 whitespace-pre-wrap">
                    {extractSection(item.key)}
                  </p>
                </div>
              ))}

            </div>

            {/* COPY */}
            <button
  onClick={downloadPDF}
  className="w-full py-3 bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl hover:scale-105 transition-all"
>
  📥 Download PDF Report
</button>
          </div>
        )}
      </div>
    </div>
  );
}





