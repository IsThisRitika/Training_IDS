
import { useEffect, useState } from "react";
import { Button } from "./ui/button";

const weeklySchedule = {
  Monday: [
    { id: "mon1", subject: "Charms", time: "09:00 - 10:00", room: "Classroom 2E", professor: "Filius Flitwick", icon: "✨" },
    { id: "mon2", subject: "Potions", time: "10:30 - 11:30", room: "Dungeon 5", professor: "Severus Snape", icon: "⚗️" },
    { id: "mon3", subject: "Herbology", time: "13:00 - 14:00", room: "Greenhouse 3", professor: "Pomona Sprout", icon: "🌿" },
    { id: "mon4", subject: "Defence Against Dark Arts", time: "14:30 - 15:30", room: "Classroom 3C", professor: "Remus Lupin", icon: "🪄" },
  ],

  Tuesday: [
    { id: "tue1", subject: "Transfiguration", time: "09:00 - 10:00", room: "Classroom 1A", professor: "Minerva McGonagall", icon: "🦉" },
    { id: "tue2", subject: "History of Magic", time: "10:30 - 11:30", room: "Classroom 4B", professor: "Cuthbert Binns", icon: "📜" },
    { id: "tue3", subject: "Astronomy", time: "20:00 - 21:00", room: "Astronomy Tower", professor: "Aurora Sinistra", icon: "🌙" },
  ],

  Wednesday: [
    { id: "wed1", subject: "Potions", time: "09:00 - 10:00", room: "Dungeon 5", professor: "Severus Snape", icon: "⚗️" },
    { id: "wed2", subject: "Charms", time: "10:30 - 11:30", room: "Classroom 2E", professor: "Filius Flitwick", icon: "✨" },
    { id: "wed3", subject: "Care of Magical Creatures", time: "13:00 - 14:00", room: "Creature Grounds", professor: "Rubeus Hagrid", icon: "🐉" },
  ],

  Thursday: [
    { id: "thu1", subject: "Herbology", time: "09:00 - 10:00", room: "Greenhouse 3", professor: "Pomona Sprout", icon: "🌿" },
    { id: "thu2", subject: "Transfiguration", time: "10:30 - 11:30", room: "Classroom 1A", professor: "Minerva McGonagall", icon: "🦉" },
    { id: "thu3", subject: "Defence Against Dark Arts", time: "13:00 - 14:00", room: "Classroom 3C", professor: "Remus Lupin", icon: "🪄" },
  ],

  Friday: [
    { id: "fri1", subject: "History of Magic", time: "09:00 - 10:00", room: "Classroom 4B", professor: "Cuthbert Binns", icon: "📜" },
    { id: "fri2", subject: "Potions", time: "10:30 - 11:30", room: "Dungeon 5", professor: "Severus Snape", icon: "⚗️" },
    { id: "fri3", subject: "Astronomy", time: "20:00 - 21:00", room: "Astronomy Tower", professor: "Aurora Sinistra", icon: "🌙" },
  ],
};

const days = Object.keys(weeklySchedule);

function AcademicSchedule({ studentEmail }) {
  const storageKey = `hogwartsSchedule_${studentEmail}`;

  const [selectedDay, setSelectedDay] = useState(() => {
    const today = new Intl.DateTimeFormat("en-US", {
      weekday: "long",
    }).format(new Date());

    return days.includes(today) ? today : "Monday";
  });

  const [completed, setCompleted] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey)) || [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(completed));
  }, [completed, storageKey]);

  const allClasses = Object.values(weeklySchedule).flat();

  const completedCount = allClasses.filter(
    (item) => completed.includes(item.id)
  ).length;

  const progress = Math.round(
    (completedCount / allClasses.length) * 100
  );

  const toggleComplete = (id) => {
    setCompleted((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  };

  const resetProgress = () => {
    setCompleted([]);
  };

  return (
    <div className="space-y-7">

      <div>
        <h1 className="text-3xl font-bold text-yellow-300">
          Academic Schedule 📚
        </h1>

        <p className="mt-2 text-purple-200">
          Your weekly journey through magical education.
        </p>
      </div>

      {/* Weekly progress */}

      <div className="rounded-xl border border-yellow-600 bg-purple-950 p-6">

        <div className="flex flex-wrap justify-between gap-3">

          <div>
            <h2 className="text-xl font-bold text-yellow-300">
              Weekly Progress
            </h2>

            <p className="mt-1 text-sm text-purple-200">
              Classes completed: {completedCount} / {allClasses.length}
            </p>
          </div>

          <span className="text-3xl font-bold text-yellow-300">
            {progress}%
          </span>

        </div>

        <div className="mt-5 h-3 overflow-hidden rounded-full bg-purple-900">

          <div
            className="h-full rounded-full bg-yellow-400 transition-all"
            style={{ width: `${progress}%` }}
          />

        </div>

      </div>

      {/* Day selector */}

      <div className="flex flex-wrap gap-2">

        {days.map((day) => (
          <Button
            key={day}
            onClick={() => setSelectedDay(day)}
            variant={selectedDay === day ? "default" : "outline"}
            className={
              selectedDay === day
                ? "bg-yellow-500 text-purple-950 hover:bg-yellow-400"
                : "border-purple-500 text-purple-200"
            }
          >
            {day}
          </Button>
        ))}

      </div>

      {/* Classes */}

      <div className="space-y-4">

        <h2 className="text-2xl font-bold text-yellow-300">
          {selectedDay}'s Classes
        </h2>

        {weeklySchedule[selectedDay].map((item) => {

          const isCompleted = completed.includes(item.id);

          return (
            <div
              key={item.id}
              className={`rounded-xl border p-5 transition ${
                isCompleted
                  ? "border-green-600 bg-green-950/30"
                  : "border-yellow-600 bg-purple-950"
              }`}
            >

              <div className="flex flex-wrap items-start justify-between gap-4">

                <div className="flex gap-4">

                  <div className="text-3xl">
                    {item.icon}
                  </div>

                  <div>

                    <h3 className={`text-lg font-bold ${
                      isCompleted
                        ? "text-green-300"
                        : "text-yellow-300"
                    }`}>
                      {item.subject}
                    </h3>

                    <p className="mt-1 text-sm text-purple-200">
                      {item.time}
                    </p>

                    <p className="mt-1 text-sm text-purple-300">
                      📍 {item.room}
                    </p>

                    <p className="mt-1 text-sm text-purple-300">
                      Professor: {item.professor}
                    </p>

                  </div>

                </div>

                <Button
                  onClick={() => toggleComplete(item.id)}
                  variant={isCompleted ? "outline" : "default"}
                  className={
                    isCompleted
                      ? "border-green-500 text-green-300"
                      : "bg-yellow-500 text-purple-950 hover:bg-yellow-400"
                  }
                >
                  {isCompleted ? "✓ Completed" : "Mark Complete"}
                </Button>

              </div>

            </div>
          );
        })}

      </div>

      <Button
        variant="outline"
        onClick={resetProgress}
        className="border-red-500 text-red-300"
      >
        Reset Weekly Progress
      </Button>

    </div>
  );
}

export default AcademicSchedule;
