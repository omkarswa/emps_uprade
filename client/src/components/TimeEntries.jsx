import React from "react";
import { useAuth } from "../contexts/AuthContext";

export const TimeEntries = () => {
  const { currentUser } = useAuth();
  const [loading, setLoading] = React.useState(false);
  const [timeEntries, setTimeEntries] = React.useState([]);

  // Mock data - replace with actual API call
  React.useEffect(() => {
    const fetchTimeEntries = async () => {
      setLoading(true);
      try {
        // Mock data
        setTimeout(() => {
          setTimeEntries([
            {
              id: "1",
              date: "2023-05-15",
              project: "Project Alpha",
              task: "Frontend Development",
              hours: 8,
              status: "approved",
            },
            {
              id: "2",
              date: "2023-05-14",
              project: "Project Beta",
              task: "API Integration",
              hours: 6.5,
              status: "pending",
            },
          ]);
          setLoading(false);
        }, 500);
      } catch (error) {
        console.error("Error fetching time entries:", error);
        setLoading(false);
      }
    };

    fetchTimeEntries();
  }, [currentUser?.id]);

  const totalHours = timeEntries.reduce((sum, entry) => sum + entry.hours, 0);

  const statusClasses = {
    approved: "bg-green-100 text-green-700 px-2 py-1 rounded text-sm",
    pending: "bg-yellow-100 text-yellow-700 px-2 py-1 rounded text-sm",
    rejected: "bg-red-100 text-red-700 px-2 py-1 rounded text-sm",
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">My Time Entries</h1>
        <p className="text-gray-600">View and manage your time entries</p>
      </div>

      {/* Stats + Filters */}
      <div className="bg-white shadow rounded-lg p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
          <div>
            <h2 className="text-gray-600 text-sm font-medium">
              Total Hours This Period
            </h2>
            <p className="text-indigo-600 text-2xl font-bold">{totalHours.toFixed(2)} hrs</p>
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-medium mb-2">
              Date Range
            </label>
            <div className="flex gap-2">
              <input
                type="date"
                className="border rounded px-3 py-2 text-gray-700 w-full"
              />
              <span className="self-center">→</span>
              <input
                type="date"
                className="border rounded px-3 py-2 text-gray-700 w-full"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg text-gray-700 font-medium"
            >
              🔄 Refresh
            </button>
            <button className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium">
              ➕ Add New Entry
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        {loading ? (
          <div className="p-6 text-center text-gray-500">Loading...</div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-100 text-gray-700 uppercase text-sm">
              <tr>
                <th className="p-3">Date</th>
                <th className="p-3">Project</th>
                <th className="p-3">Task</th>
                <th className="p-3 text-right">Hours</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {timeEntries.map((entry) => (
                <tr key={entry.id} className="border-t hover:bg-gray-50">
                  <td className="p-3">{entry.date}</td>
                  <td className="p-3">{entry.project}</td>
                  <td className="p-3">{entry.task}</td>
                  <td className="p-3 text-right">{entry.hours}</td>
                  <td className="p-3">
                    <span className={statusClasses[entry.status]}>
                      {entry.status.charAt(0).toUpperCase() +
                        entry.status.slice(1)}
                    </span>
                  </td>
                </tr>
              ))}
              {timeEntries.length === 0 && (
                <tr>
                  <td
                    colSpan="5"
                    className="p-6 text-center text-gray-500 italic"
                  >
                    No entries found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default TimeEntries;
