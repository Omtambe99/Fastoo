import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiClient } from "../../app/apiClient";

export default function HomePage() {
  const [apiStatus, setApiStatus] = useState("checking...");

  useEffect(() => {
    apiClient
      .get("/health")
      .then((res) => setApiStatus(res.data?.message || "Connected"))
      .catch(() => setApiStatus("Backend unreachable (start server on port 5000)"));
  }, []);

  return (
    <div className="max-w-[1440px] mx-auto px-4 md:px-12 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 rounded-full bg-surface-container-low border border-outline-variant/40">
        <span className="text-xs font-semibold text-on-surface">
          Fastoo Storefront — Project Initialized (Phase 0 Scaffold)
        </span>
        <span className="text-xs font-mono text-primary font-semibold">
          API: {apiStatus}
        </span>
      </div>

      <section className="rounded-2xl bg-surface-container-low p-8 md:p-12 border border-outline-variant/40">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-primary">
          Flagship Hardware
        </span>
        <h1 className="font-display text-4xl md:text-5xl font-bold text-on-surface mt-2">
          Fastoo Precision Electronics
        </h1>
        <p className="text-secondary mt-3 max-w-2xl">
          Frontend (React + Vite + Tailwind + Axios) and Backend (Node + Express + Mongoose)
          scaffolds are initialized cleanly. Business logic and Stitch UI components will be
          implemented in upcoming phases.
        </p>
        <div className="flex flex-wrap gap-3 mt-6">
          <Link
            to="/catalog"
            className="px-6 py-3 rounded-full bg-primary-container text-on-primary text-xs font-semibold hover:bg-primary transition-colors"
          >
            Browse Catalog
          </Link>
          <Link
            to="/admin"
            className="px-6 py-3 rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface text-xs font-semibold hover:bg-surface-container transition-colors"
          >
            Open Admin Console
          </Link>
        </div>
      </section>
    </div>
  );
}
