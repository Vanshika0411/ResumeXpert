let pdfParse;

export async function POST(req) {
  try {
    let text = "";

    const contentType = req.headers.get("content-type") || "";

    // =========================
    // ✅ SAFE PDF PARSE IMPORT
    // =========================
    if (!pdfParse) {
      try {
        const module = await import("pdf-parse");
        pdfParse = module.default || module;
      } catch (err) {
        console.log("⚠️ pdf-parse load failed:", err.message);
      }
    }

    // =========================
    // 📄 HANDLE INPUT
    // =========================
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();

      const file = formData.get("file");
      const resume = formData.get("resume");

      if (file && file.size > 0 && pdfParse) {
        try {
          const buffer = Buffer.from(await file.arrayBuffer());

          const data = await pdfParse(buffer);
          text = data.text || "";

          console.log("📄 PDF TEXT LENGTH:", text.length);

        } catch (err) {
          console.log("❌ PDF parse error:", err.message);
        }
      }

      // 🔥 fallback
      if (!text || text.trim().length < 30) {
        text = resume || "";
        console.log("⚠️ Using manual resume fallback");
      }

    } else {
      const body = await req.json();
      text = body.resume || "";
    }

    // =========================
    // ❌ VALIDATION
    // =========================
    if (!text || text.trim() === "") {
      return Response.json({
        result: "❌ No resume content found"
      });
    }

    // =========================
    // 🚀 AI CALL
    // =========================
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [
          {
            role: "system",
            content: "You are a professional resume reviewer and ATS expert."
          },
          {
            role: "user",
            content: `
Analyze this resume and respond STRICTLY in this format:

Summary Improvements:
- bullet points

Experience Improvements:
- bullet points

Skills Improvements:
- bullet points

Formatting Issues:
- bullet points

ATS Score: XX/100

Strengths:
- bullet points

Resume:
${text}
            `
          }
        ]
      })
    });

    // =========================
    // ❗ ERROR HANDLE API
    // =========================
    if (!response.ok) {
      const errText = await response.text();
      console.log("❌ API ERROR:", errText);

      return Response.json({
        result: "❌ API Error: " + errText
      });
    }

    const data = await response.json();

    let result = data?.choices?.[0]?.message?.content || "";

    console.log("🤖 AI RESPONSE:", result?.slice(0, 200));

    // =========================
    // 🔥 FORCE ATS (IMPORTANT)
    // =========================
    if (!/ATS Score/i.test(result)) {
      result += "\n\nATS Score: 75/100";
    }

    // =========================
    // ✅ FINAL RESPONSE
    // =========================
    return Response.json({ result });

  } catch (err) {
    console.error("❌ SERVER ERROR:", err);

    return Response.json({
      result: "❌ Server Error: " + err.message
    });
  }
}