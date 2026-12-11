
import { useEffect, useState } from "react";
import api from "../lib/api";

function StudentDirectory() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/users");

        setStudents(response.data);
      } catch (err) {
        setError(err.message || "Unable to fetch students.");
      } finally {
        setLoading(false);
      }
    };

    fetchStudents();
  }, []);

  if (loading) {
    return (
      <p className="text-purple-200">
        Loading student records...
      </p>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-500 bg-purple-950 p-5">
        <p className="font-semibold text-red-400">
          Error fetching student records
        </p>
        <p className="mt-2 text-purple-200">
          {error}
        </p>
      </div>
    );
  }

  return (
    <section className="space-y-5">

      <div>
        <h2 className="text-2xl font-bold text-yellow-300">
          Student Directory 🎓
        </h2>

        <p className="mt-2 text-purple-200">
          Student records retrieved through an approved API domain.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

        {students.map((student) => (
          <div
            key={student.id}
            className="rounded-xl border border-yellow-600 bg-purple-950 p-5"
          >
            <h3 className="text-lg font-bold text-yellow-300">
              {student.name}
            </h3>

            <p className="mt-2 text-purple-200">
              {student.email}
            </p>

            <p className="mt-2 text-sm text-purple-300">
              Company: {student.company.name}
            </p>

            <p className="mt-1 text-sm text-purple-300">
              City: {student.address.city}
            </p>
          </div>
        ))}

      </div>

      <p className="text-sm text-purple-300">
        Total records fetched: {students.length}
      </p>

    </section>
  );
}

export default StudentDirectory;
