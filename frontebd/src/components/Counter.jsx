

import { useState } from "react";
import { Button } from "@/components/ui/button";

function Counter() {
  const [count, setCount] = useState(0);

  return (
    <div className="mt-8 rounded-xl border border-yellow-600 bg-purple-950 p-6 text-center">

      <h2 className="mb-4 text-2xl font-bold text-yellow-300">
        Magic Counter 🪄
      </h2>

      <p className="mb-5 text-4xl font-bold text-white">
        {count}
      </p>

      <div className="flex justify-center gap-3">
        <Button onClick={() => setCount(count + 1)}>
          Increase +
        </Button>

        <Button variant="outline" onClick={() => setCount(count - 1)}>
          Decrease -
        </Button>

        <Button variant="destructive" onClick={() => setCount(0)}>
          Reset
        </Button>
      </div>

    </div>
  );
}

export default Counter;
