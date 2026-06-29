'use client';

import { useEffect } from 'react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Halaman error:', error);
  }, [error]);

  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="text-center space-y-4 max-w-sm">
        <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mx-auto">
          <span className="text-xl">⚠</span>
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Terjadi Kesalahan</h2>
          <p className="text-sm text-gray-500 mt-1">
            Maaf, terjadi kesalahan saat memuat halaman ini.
          </p>
        </div>
        <button
          onClick={reset}
          className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          Coba Lagi
        </button>
      </div>
    </div>
  );
}
