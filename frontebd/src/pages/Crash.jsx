
import { useState } from "react";

function Crash() {
  const [shouldCrash, setShouldCrash] = useState(false);

  if (shouldCrash) {
    throw new Error(
      "This is a deliberate test error from Crash.jsx"
    );
  }

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">

      <div className="w-full max-w-lg rounded-2xl border border-yellow-600 bg-purple-950 p-8 text-center">

        <div className="mb-5 text-6xl">
          🧪
        </div>

        <h1 className="mb-4 text-3xl font-bold text-yellow-300">
          Error Boundary Test
        </h1>

        <p className="mb-6 text-purple-200">
          This page is used to test whether the application's
          ErrorBoundary can catch unexpected rendering errors.
        </p>

        <button
          onClick={() => setShouldCrash(true)}
          className="rounded-lg bg-red-500 px-6 py-3 font-bold text-white transition hover:bg-red-600"
        >
          Simulate Application Crash
        </button>

      </div>

    </div>
  );
}

export default Crash;
