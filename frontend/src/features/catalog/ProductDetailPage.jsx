import { useParams } from "react-router-dom";

export default function ProductDetailPage() {
  const { slug } = useParams();

  return (
    <div className="max-w-[1440px] mx-auto px-4 md:px-12 py-10">
      <h1 className="font-display text-2xl font-bold text-on-surface">
        Product Detail Page (PDP)
      </h1>
      <p className="text-sm text-secondary mt-2">
        Route parameter: <code className="font-mono text-primary">{slug}</code>
      </p>
    </div>
  );
}
