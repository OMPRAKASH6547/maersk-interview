

// import React, { useState } from "react";
// import { Document, Page, pdfjs } from "react-pdf";
// import "bootstrap/dist/css/bootstrap.min.css";


// pdfjs.GlobalWorkerOptions.workerSrc = new URL(
//   "pdfjs-dist/build/pdf.worker.min.mjs",
//   import.meta.url
// ).toString();

// export default function MaerskFrontendProduction({
//   pdfUrl = "/maersk-q2-2025.pdf",
// }) {
//   const [numPages, setNumPages] = useState(null);
//   const [loadError, setLoadError] = useState(null);
//   const [highlights, setHighlights] = useState([]);

//   const onLoadSuccess = ({ numPages }) => {
//     setNumPages(numPages);
//     setLoadError(null);
//   };

//   const onLoadError = (err) => {
//     console.error("PDF load error:", err);
//     setLoadError(err.message || "Failed to load PDF");
//   };

//   /* ---------------------------------------------
//      Phrase we want to find & highlight
//      --------------------------------------------- */
//   const searchPhrase = "Gain on sale of non-current assets";

//   /* ---------------------------------------------
//      Normalize text to ignore extra spaces & cases
//      --------------------------------------------- */
//   const normalizeText = (txt) =>
//     txt.replace(/\s+/g, " ").trim().toLowerCase();

//   /* ---------------------------------------------
//      Find and mark the target phrase across pages
//      --------------------------------------------- */
//   const findPhrase = async (pdf) => {
//     const found = [];
//     const normalizedSearch = normalizeText(searchPhrase);

//     for (let p = 1; p <= pdf.numPages; p++) {
//       const page = await pdf.getPage(p);
//       const textContent = await page.getTextContent();
//       const items = textContent.items;
//       const joined = items.map((i) => i.str).join(" ");
//       const normalizedPageText = normalizeText(joined);

//       if (!normalizedPageText.includes(normalizedSearch)) continue;

//       const viewport = page.getViewport({ scale: 1.5 });

//       // More flexible fuzzy search (allow spaces/punctuation differences)
//       const regex = new RegExp(searchPhrase.split(" ").join("\\s*"), "i");
//       const match = normalizedPageText.match(regex);

//       if (!match) continue;

//       // Try to locate bounding boxes for matched words
//       const matchWords = searchPhrase.toLowerCase().split(" ");
//       let wordIndex = 0;
//       const rects = [];
//       let minX = Infinity,
//         minY = Infinity,
//         maxX = -Infinity,
//         maxY = -Infinity;

//       for (const it of items) {
//         const text = normalizeText(it.str);
//         if (!text) continue;

//         if (matchWords[wordIndex] && text.includes(matchWords[wordIndex])) {
//           if (it.transform) {
//             const [, , , , x, y] = it.transform;
//             const w = it.width ?? 0;
//             const h = it.height ?? 12;
//             minX = Math.min(minX, x);
//             minY = Math.min(minY, y - h);
//             maxX = Math.max(maxX, x + w);
//             maxY = Math.max(maxY, y);
//           }
//           wordIndex++;
//           if (wordIndex >= matchWords.length) break;
//         }
//       }

//       if (minX !== Infinity) {
//         rects.push({
//           left: (minX / viewport.width) * 100,
//           top: ((viewport.height - maxY) / viewport.height) * 100,
//           width: ((maxX - minX) / viewport.width) * 100,
//           height: ((maxY - minY) / viewport.height) * 100,
//         });
//         found.push({ page: p, rects });
//       }
//     }
//     return found;
//   };

//   /* ---------------------------------------------
//      Click handler for references [3]
//      --------------------------------------------- */
//   const handleRefClick = async (refId) => {
//     if (refId !== 3) return;
//     setHighlights([]);

//     try {
//       const loadingTask = pdfjs.getDocument(pdfUrl);
//       const pdf = await loadingTask.promise;
//       const locations = await findPhrase(pdf);

//       if (locations.length) {
//         setHighlights(locations);
//         const targetPage = locations[0].page;
//         document
//           .getElementById(`page-${targetPage}`)
//           ?.scrollIntoView({ behavior: "smooth", block: "center" });
//       } else {
//         alert(`"${searchPhrase}" not found in PDF.`);
//       }
//     } catch (err) {
//       console.error("Search failed:", err);
//       alert("Search failed: " + err.message);
//     }
//   };

//   /* ---------------------------------------------
//      Render UI
//      --------------------------------------------- */
//   return (
//     <div className="container-fluid vh-100 p-3 bg-light">
//       <div className="row h-100 shadow-sm rounded-3 bg-white overflow-hidden">
//         {/* LEFT: PDF VIEWER */}
//         <div
//           className="col-md-7 border-end py-3"
//           style={{ overflowY: "auto", height: "100%" }}
//         >
//           <h5 className="mb-3">Maersk Q2 2025 — PDF Viewer</h5>

//           {loadError && (
//             <div className="alert alert-danger">
//               <strong>PDF failed to load:</strong> {loadError}
//               <br />
//               <small>
//                 Ensure file exists at{" "}
//                 <code>public/maersk-q2-2025.pdf</code> and reload.
//               </small>
//             </div>
//           )}

//           <Document
//             file={pdfUrl}
//             onLoadSuccess={onLoadSuccess}
//             onLoadError={onLoadError}
//             loading={
//               <div className="text-center p-5 text-muted">Loading PDF...</div>
//             }
//           >
//             {numPages &&
//               Array.from(new Array(numPages), (_, i) => (
//                 <div
//                   key={i + 1}
//                   id={`page-${i + 1}`}
//                   className="mb-4 position-relative bg-white shadow-sm"
//                   style={{ border: "1px solid #dee2e6" }}
//                 >
//                   <Page
//                     pageNumber={i + 1}
//                     scale={1.5}
//                     renderTextLayer={true}
//                     renderAnnotationLayer={false}
//                   />
//                   {highlights
//                     .filter((h) => h.page === i + 1)
//                     .flatMap((h) => h.rects)
//                     .map((r, ri) => (
//                       <div
//                         key={ri}
//                         style={{
//                           position: "absolute",
//                           left: `${r.left}%`,
//                           top: `${r.top}%`,
//                           width: `${r.width}%`,
//                           height: `${r.height}%`,
//                           background: "rgba(255,235,59,0.6)",
//                           border: "1px solid #ffc107",
//                           borderRadius: "3px",
//                           pointerEvents: "none",
//                           zIndex: 10,
//                         }}
//                       />
//                     ))}
//                 </div>
//               ))}
//           </Document>
//         </div>

//         {/* RIGHT: ANALYSIS PANEL */}
//         <div
//           className="col-md-5 py-3"
//           style={{ overflowY: "auto", height: "100%" }}
//         >
//           <h4 className="mb-3">Analysis (interactive)</h4>
//           <div className="p-4 mb-4 bg-light rounded shadow-sm">
//             <p className="lead">
//               No extraordinary or one-off items affecting EBITDA were reported in
//               Maersk’s Q2 2025 results. Gains or losses from asset sales, which could
//               qualify as extraordinary items, are shown separately under EBIT and not
//               included in EBITDA. The{" "}
//               <strong>gain on sale of non-current assets</strong> was USD 25 m in Q2
//               2025, significantly lower than USD 208 m in Q2 2024, but these affect
//               EBIT, not EBITDA{" "}
//               <span className="ref" onClick={() => handleRefClick(3)}>
//                 [3]
//               </span>
//               .
//             </p>
//           </div>

//           <div className="list-group mb-4">
//             <button
//               className="list-group-item list-group-item-action text-primary fw-bold"
//               onClick={() => handleRefClick(3)}
//             >
//               Highlight “Gain on sale of non-current assets” [3]
//             </button>
//           </div>

//           <div className="alert alert-info small">
//             <strong>Tips</strong>
//             <ul className="mb-0">
//               <li>Keep the PDF in <code>public/</code></li>
//               <li>Click [3] to highlight text</li>
//               <li>Scrolls smoothly to matched page</li>
//               <li>Uses react-pdf with correct worker</li>
//             </ul>
//           </div>
//         </div>
//       </div>

//       <style jsx>{`
//         .ref {
//           color: #0d6efd;
//           cursor: pointer;
//           font-weight: 600;
//           padding: 0 3px;
//           border-bottom: 1px dashed #0d6efd;
//         }
//         .ref:hover {
//           background: #e7f0ff;
//           border-radius: 3px;
//         }
//       `}</style>
//     </div>
//   );
// }


import React, { useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "bootstrap/dist/css/bootstrap.min.css";

// ✅ Set correct PDF worker path
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString();

export default function MaerskFrontendProduction({
  pdfUrl = "/maersk-q2-2025.pdf",
}) {
  const [numPages, setNumPages] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [highlights, setHighlights] = useState([]);

  const onLoadSuccess = ({ numPages }) => {
    setNumPages(numPages);
    setLoadError(null);
  };

  const onLoadError = (err) => {
    console.error("PDF load error:", err);
    setLoadError(err.message || "Failed to load PDF");
  };

  const searchPhrase = "Gain on sale of non-current assets";

  const normalizeText = (txt) =>
    txt.replace(/\s+/g, " ").trim().toLowerCase();

  // 🔍 Search and find phrase coordinates
  const findPhrase = async (pdf) => {
    const found = [];
    const normalizedSearch = normalizeText(searchPhrase);

    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      const textContent = await page.getTextContent();
      const items = textContent.items;
      const joined = items.map((i) => i.str).join(" ");
      const normalizedPageText = normalizeText(joined);

      if (!normalizedPageText.includes(normalizedSearch)) continue;

      const viewport = page.getViewport({ scale: 1.5 });
      const regex = new RegExp(searchPhrase.split(" ").join("\\s*"), "i");
      const match = normalizedPageText.match(regex);
      if (!match) continue;

      const matchWords = searchPhrase.toLowerCase().split(" ");
      let wordIndex = 0;
      let minX = Infinity,
        minY = Infinity,
        maxX = -Infinity,
        maxY = -Infinity;

      for (const it of items) {
        const text = normalizeText(it.str);
        if (!text) continue;

        if (matchWords[wordIndex] && text.includes(matchWords[wordIndex])) {
          if (it.transform) {
            const [, , , , x, y] = it.transform;
            const w = it.width ?? 0;
            const h = it.height ?? 12;
            minX = Math.min(minX, x);
            minY = Math.min(minY, y - h);
            maxX = Math.max(maxX, x + w);
            maxY = Math.max(maxY, y);
          }
          wordIndex++;
          if (wordIndex >= matchWords.length) break;
        }
      }

      if (minX !== Infinity) {
        found.push({
          page: p,
          rects: [
            {
              left: (minX / viewport.width) * 100,
              top: ((viewport.height - maxY) / viewport.height) * 100,
              width: ((maxX - minX) / viewport.width) * 100,
              height: ((maxY - minY) / viewport.height) * 100,
            },
          ],
        });
      }
    }
    return found;
  };

  // 🔗 Reference click handler
  const handleRefClick = async (refId) => {
    if (refId !== 3) return;
    setHighlights([]);
    try {
      const loadingTask = pdfjs.getDocument(pdfUrl);
      const pdf = await loadingTask.promise;
      const locations = await findPhrase(pdf);

      if (locations.length) {
        setHighlights(locations);
        const targetPage = locations[0].page;
        document
          .getElementById(`page-${targetPage}`)
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      } else {
        alert(`"${searchPhrase}" not found in PDF.`);
      }
    } catch (err) {
      console.error("Search failed:", err);
      alert("Search failed: " + err.message);
    }
  };

  return (
    <div className="container-fluid vh-100 p-3 bg-light">
      <div className="row h-100 shadow-sm rounded-3 bg-white overflow-hidden">
        {/* LEFT: PDF VIEWER */}
        <div
          className="col-md-7 border-end py-3"
          style={{ overflowY: "auto", height: "100%" }}
        >
          <h5 className="mb-3">Maersk Q2 2025 — PDF Viewer</h5>

          {loadError && (
            <div className="alert alert-danger">
              <strong>PDF failed to load:</strong> {loadError}
              <br />
              <small>
                Ensure file exists at{" "}
                <code>public/maersk-q2-2025.pdf</code> and reload.
              </small>
            </div>
          )}

          <Document
            file={pdfUrl}
            onLoadSuccess={onLoadSuccess}
            onLoadError={onLoadError}
            loading={<div className="text-center p-5 text-muted">Loading PDF...</div>}
          >
            {numPages &&
              Array.from({ length: numPages }, (_, i) => (
                <div
                  key={i + 1}
                  id={`page-${i + 1}`}
                  className="mb-4 position-relative bg-white shadow-sm"
                  style={{ border: "1px solid #dee2e6" }}
                >
                  {/* ✅ Render only canvas to preserve tables and layout */}
                  <Page
                    pageNumber={i + 1}
                    scale={1.5}
                    renderTextLayer={false}
                    renderAnnotationLayer={false}
                  />

                  {/* Highlight overlays */}
                  {highlights
                    .filter((h) => h.page === i + 1)
                    .flatMap((h) => h.rects)
                    .map((r, ri) => (
                      <div
                        key={ri}
                        style={{
                          position: "absolute",
                          left: `${r.left}%`,
                          top: `${r.top}%`,
                          width: `${r.width}%`,
                          height: `${r.height}%`,
                          background: "rgba(255,235,59,0.6)",
                          border: "1px solid #ffc107",
                          borderRadius: "3px",
                          pointerEvents: "none",
                          zIndex: 10,
                        }}
                      />
                    ))}
                </div>
              ))}
          </Document>
        </div>

        {/* RIGHT: INFO PANEL */}
        <div
          className="col-md-5 py-3"
          style={{ overflowY: "auto", height: "100%" }}
        >
          <h4 className="mb-3">Analysis (interactive)</h4>
          <div className="p-4 mb-4 bg-light rounded shadow-sm">
            <p className="lead">
              No extraordinary or one-off items affecting EBITDA were reported in
              Maersk’s Q2 2025 results. Gains or losses from asset sales, which could
              qualify as extraordinary items, are shown separately under EBIT and not
              included in EBITDA. The{" "}
              <strong>gain on sale of non-current assets</strong> was USD 25 m in Q2
              2025, significantly lower than USD 208 m in Q2 2024, but these affect
              EBIT, not EBITDA{" "}
              <span className="ref" onClick={() => handleRefClick(2)}>
                [2]
              </span>
              <span className="ref" onClick={() => handleRefClick(3)}>
                [3]
              </span>

              .
            </p>
          </div>

          <div className="list-group mb-4">
            <button
              className="list-group-item list-group-item-action text-primary fw-bold"
              onClick={() => handleRefClick(3)}
            >
              Highlight “Gain on sale of non-current assets” [3]
            </button>
          </div>

          <div className="alert alert-info small">
            <strong>Tips</strong>
            <ul className="mb-0">
              <li>Keep the PDF in <code>public/</code></li>
              <li>Tables and charts render correctly via canvas mode</li>
              <li>Click [3] to highlight text</li>
              <li>Uses react-pdf with correct worker</li>
            </ul>
          </div>
        </div>
      </div>

      <style jsx>{`
        .ref {
          color: #0d6efd;
          cursor: pointer;
          font-weight: 600;
          padding: 0 3px;
          border-bottom: 1px dashed #0d6efd;
        }
        .ref:hover {
          background: #e7f0ff;
          border-radius: 3px;
        }
      `}</style>
    </div>
  );
}
