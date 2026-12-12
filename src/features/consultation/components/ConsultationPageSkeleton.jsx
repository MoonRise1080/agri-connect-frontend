import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

// Grey placeholder block
function Bone({ className = "" }) {
  return <div className={`rounded-md bg-gray-200 ${className}`} />;
}

/**
 * Placeholder of ConsultationPage, shown to guests behind the login dialog
 * (AuthGate). Same layout as the real page, no data.
 */
export default function ConsultationPageSkeleton() {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />

      <main
        className="flex-1 max-w-6xl mx-auto w-full px-4 py-8 animate-pulse motion-reduce:animate-none"
        aria-hidden="true"
      >
        {/* Page header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div className="space-y-2">
            <Bone className="h-7 w-72" />
            <Bone className="h-4 w-96 max-w-full" />
          </div>
          <Bone className="h-10 w-44 rounded-xl" />
        </div>

        {/* Feature cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-xl border border-gray-200 bg-surface p-5 space-y-3">
              <Bone className="h-10 w-10 rounded-lg" />
              <Bone className="h-5 w-32" />
              <Bone className="h-3 w-full" />
              <Bone className="h-3 w-4/5" />
            </div>
          ))}
        </div>

        {/* Consultation list header */}
        <div className="flex items-center justify-between mb-4">
          <Bone className="h-6 w-48" />
          <Bone className="h-8 w-52 rounded-lg" />
        </div>

        {/* Consultation cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="rounded-xl border border-gray-200 bg-surface p-5 space-y-3">
              <div className="flex items-center justify-between">
                <Bone className="h-5 w-24 rounded-full" />
                <Bone className="h-4 w-16" />
              </div>
              <Bone className="h-5 w-3/4" />
              <Bone className="h-3 w-full" />
              <Bone className="h-3 w-5/6" />
              <Bone className="h-3 w-2/3" />
            </div>
          ))}
        </div>
      </main>

      <Footer />
    </div>
  );
}
