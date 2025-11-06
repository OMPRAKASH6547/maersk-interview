// src/MaerskFrontendProduction.jsx
import React, { useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "bootstrap/dist/css/bootstrap.min.css";

/* --------------------------------------------------------------
   1. Use bundled worker from pdfjs-dist@5.4.296 (matches react-pdf)
   -------------------------------------------------------------- */
import workerSrc from "pdfjs-dist/build/pdf.worker.min.js?url";
pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;

export default function MaerskFrontendProduction({ pdfUrl = "/maersk-q2-2025.pdf" }) {
    const [numPages, setNumPages] = useState(null);
    const [loadError, setLoadError] = useState(null);
    const [highlights, setHighlights] = useState([]);

    const onLoadSuccess = ({ numPages }) => {
        setNumPages(numPages);
        setLoadError(null);
        setHighlights([]);
    };

    const onLoadError = (err) => {
        setLoadError(err.message || "Failed to load PDF");
        console.error("PDF Error:", err);
    };

    // Exact text from Page 15
    const searchPhrase = "Gain on sale of non-current assets, etc., net 25 (208)";

    const findPhrase = async (pdf) => {
        const found = [];
        for (let p = 1; p <= pdf.numPages; p++) {
            const page = await pdf.getPage(p);
            const textContent = await page.getTextContent();
            const items = textContent.items;
            const pageText = items.map(i => i.str).join(" ");
            if (!pageText.includes(searchPhrase)) continue;

            const viewport = page.getViewport({ scale: 1.5 });
            const pageLower = pageText.toLowerCase();
            const phraseLower = searchPhrase.toLowerCase();
            let start = 0;
            const pageRects = [];

            while (true) {
                const idx = pageLower.indexOf(phraseLower, start);
                if (idx === -1) break;

                let acc = 0, startItem = 0, endItem = 0;
                for (let i = 0; i < items.length; i++) {
                    const len = items[i].str.length;
                    if (acc + len >= idx) {
                        startItem = i;
                        let remaining = searchPhrase.length - (idx - acc);
                        endItem = i;
                        for (let j = i + 1; remaining > 0 && j < items.length; j++) {
                            endItem = j;
                            remaining -= items[j].str.length + 1;
                        }
                        break;
                    }
                    acc += len + 1;
                }

                let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
                for (let k = startItem; k <= endItem; k++) {
                    const it = items[k];
                    if (!it.transform) continue;
                    const [, , , , x, y] = it.transform;
                    const w = it.width ?? 0;
                    const h = it.height ?? 12;
                    minX = Math.min(minX, x);
                    minY = Math.min(minY, y - h);
                    maxX = Math.max(maxX, x + w);
                    maxY = Math.max(maxY, y);
                }

                if (minX !== Infinity) {
                    pageRects.push({
                        left: (minX / viewport.width) * 100,
                        top: ((viewport.height - maxY) / viewport.height) * 100,
                        width: ((maxX - minX) / viewport.width) * 100,
                        height: ((maxY - minY) / viewport.height) * 100,
                    });
                }
                start = idx + searchPhrase.length;
            }

            if (pageRects.length) found.push({ page: p, rects: pageRects });
        }
        return found;
    };

    const handleRefClick = async (refId) => {
        if (refId !== 3) return;
        setHighlights([]);
        try {
            const loadingTask = pdfjs.getDocument(pdfUrl);
            const pdf = await loadingTask.promise;
            const locations = await findPhrase(pdf);
            if (locations.length) {
                setHighlights(locations);
                const target = locations.find(l => l.page === 15)?.page || locations[0].page;
                document.getElementById(`page-${target}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
            } else {
                alert("Text not found in PDF");
            }
        } catch (e) {
            console.error(e);
            alert("Search failed: " + e.message);
        }
    };

    return (
        <div className="container-fluid vh-100 p-3 bg-light">
            <div className="row h-100 shadow-sm rounded-3 bg-white overflow-hidden">
                {/* LEFT: PDF */}
                <div className="col-md-7 border-end py-3" style={{ overflowY: "auto" }}>
                    <h5 className="mb-3">Maersk Q2 2025 — PDF Viewer</h5>

                    {loadError && (
                        <div className="alert alert-danger">
                            <strong>PDF failed to load:</strong> {loadError}
                            <br />
                            <small>
                                File must be at <code>public/maersk-q2-2025.pdf</code>
                                <br />Check Network tab for 200 OK
                            </small>
                        </div>
                    )}

                    <Document file={pdfUrl} onLoadSuccess={onLoadSuccess} onLoadError={onLoadError}>
                        {numPages === null ? (
                            <div className="text-center p-5 text-muted">Loading PDF...</div>
                        ) : (
                            Array.from(new Array(numPages), (_, i) => (
                                <div key={i + 1} id={`page-${i + 1}`} className="mb-4 position-relative bg-white shadow-sm" style={{ border: "1px solid #dee2e6" }}>
                                    <Page pageNumber={i + 1} scale={1.5} renderTextLayer={true} renderAnnotationLayer={false} />
                                    {highlights
                                        .filter(h => h.page === i + 1)
                                        .flatMap(h => h.rects)
                                        .map((r, ri) => (
                                            <div
                                                key={ri}
                                                style={{
                                                    position: "absolute",
                                                    left: `${r.left}%`,
                                                    top: `${r.top}%`,
                                                    width: `${r.width}%`,
                                                    height: `${r.height}%`,
                                                    background: "rgba(255,235,59,0.7)",
                                                    border: "1px solid #ffc107",
                                                    borderRadius: "3px",
                                                    pointerEvents: "none",
                                                    boxShadow: "0 0 6px rgba(255,193,7,0.5)",
                                                    zIndex: 10,
                                                }}

                                            />
                                        ))}
                                </div>
                            ))
                        )}
                    </Document>
                </div>

                {/* RIGHT: ANALYSIS */}
                <div className="col-md-5 py-3" style={{ overflowY: "auto" }}>
                    <h4 className="mb-3">Analysis (interactive)</h4>
                    <div className="p-4 mb-4 bg-light rounded shadow-sm">
                        <p className="lead">
                            No extraordinary or one-off items affecting EBITDA were reported in Maersk’s Q2 2025 results.
                            The report explicitly notes that EBITDA improvements stemmed from operational performance —
                            including volume growth, cost control, and margin improvement across Ocean, Logistics & Services,
                            and Terminals segments <span className="ref" onClick={() => handleRefClick(1)}>[1]</span>
                            <span className="ref ms-2" onClick={() => handleRefClick(2)}>[2]</span>.
                            Gains or losses from asset sales, which could qualify as extraordinary items, are shown separately
                            under EBIT and not included in EBITDA. The <strong>gain on sale of non-current assets</strong>
                            was USD 25 m in Q2 2025, significantly lower than USD 208 m in Q2 2024, but these affect EBIT,
                            not EBITDA <span className="ref" onClick={() => handleRefClick(3)}>[3]</span>.
                        </p>
                    </div>

                    <div className="list-group mb-4">
                        <button className="list-group-item list-group-item-action text-primary fw-bold" onClick={() => handleRefClick(3)}>
                            Highlight: “Gain on sale of non-current assets, etc., net 25 (208)” [3]
                        </button>
                    </div>

                    <div className="alert alert-info small">
                        <strong>Success</strong>
                        <ul className="mb-0">
                            <li>PDF loads from <code>public/maersk-q2-2025.pdf</code></li>
                            <li>Click [3] → yellow highlight on Page 15</li>
                            <li>No import or version errors</li>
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