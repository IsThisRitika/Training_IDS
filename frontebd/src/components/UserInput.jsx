import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

function UserInput() {
  const [name, setName] = useState("");
  const [submittedName, setSubmittedName] = useState("");

  useEffect(() => {
    document.title = name
      ? `Welcome, ${name}!`
      : "Hogwarts School of Magic";
  }, [name]);

  const handleSubmit = () => {
    setSubmittedName(name);
  };

  return (
    <div className="mt-8 rounded-xl border border-yellow-600 bg-purple-950 p-6">
      <h2 className="mb-4 text-2xl font-bold text-yellow-300">
        Wizard Registration 🪄
      </h2>

      <Input
        type="text"
        placeholder="Enter your wizard name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="mb-4 border-purple-700 bg-purple-900 text-white"
      />

      <Button
        onClick={handleSubmit}
        disabled={!name.trim()}
        className="bg-yellow-500 font-bold text-purple-950 hover:bg-yellow-400"
      >
        Submit
      </Button>

      {submittedName && (
        <p className="mt-5 text-lg text-yellow-300">
          Welcome to Hogwarts, {submittedName}! ✨
        </p>
      )}
    </div>
  );
}

export default UserInput;