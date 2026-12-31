// counsellorportal/pages/Appointments.tsx
import React, { useState, useEffect } from "react";
import { Calendar, Clock, User, Filter } from "lucide-react";
import Card from "../components/Card";
import Modal from "../components/Modal";
import { Appointment } from "../types";
import {
  collection,
  onSnapshot,
  query,
  orderBy,
  doc,
  updateDoc,
} from "firebase/firestore";
import { db } from "@student/firebase";

// 👇 video call components
import VideoCallJoin from "@student/components/VideoCallJoin";
// import VideoCallCreate from "@student/components/VideoCallCreate"; // optional if counsellor should be caller

const Appointments: React.FC = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [selectedAppointment, setSelectedAppointment] =
    useState<Appointment | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const formatDate = (dateValue: Appointment["date"]) => {
    if (typeof dateValue === "string") return dateValue;
    if (dateValue && typeof dateValue.toDate === "function") {
      return dateValue.toDate().toLocaleDateString();
    }
    return "—";
  };

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // 🔥 Real-time listener
  useEffect(() => {
    const q = query(
      collection(db, "booking_slot"),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const data = snapshot.docs.map(
          (docSnap) =>
            ({
              id: docSnap.id,
              ...docSnap.data(),
            } as Appointment)
        );
        setAppointments(data);
        setLoading(false);
      },
      () => {
        setError("Unable to load appointments. Check your counsellor permissions.");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // ✅ Update status in Firestore
  const handleStatusUpdate = async (
    appointmentId: string,
    newStatus: Appointment["status"]
  ) => {
    try {
      await updateDoc(doc(db, "booking_slot", appointmentId), {
        status: newStatus,
      });
      setIsModalOpen(false);
    } catch (error) {
      console.error("Failed to update appointment status:", error);
    }
  };

  const filteredAppointments = appointments.filter(
    (apt) => statusFilter === "all" || apt.status === statusFilter
  );

  const getStatusColor = (status: Appointment["status"]) => {
    const colors = {
      pending: "bg-yellow-100 text-yellow-800",
      confirmed: "bg-green-100 text-green-800",
      completed: "bg-blue-100 text-blue-800",
      cancelled: "bg-red-100 text-red-800",
      rescheduled: "bg-purple-100 text-purple-800",
    };
    return colors[status] || "bg-gray-100 text-gray-800";
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Appointments</h1>
          <p className="text-gray-600 mt-1">
            Manage student counseling appointments
          </p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-gray-500" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-1 text-sm"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="rescheduled">Rescheduled</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* TABLE */}
      <Card>
        {loading ? (
          <div className="space-y-3 animate-pulse p-4">
            <div className="h-10 bg-slate-200 rounded" />
            <div className="h-10 bg-slate-200 rounded" />
            <div className="h-10 bg-slate-200 rounded" />
          </div>
        ) : filteredAppointments.length === 0 ? (
          <p className="text-center text-sm text-slate-500 py-10">
            No appointments found for this filter.
          </p>
        ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Student
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date & Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredAppointments.map((appointment) => (
                <tr key={appointment.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <User className="w-8 h-8 text-gray-400" />
                      <div className="ml-3">
                        <div className="text-sm font-medium text-gray-900">
                          {appointment.name || appointment.studentName || "Anonymous"}
                        </div>
                        <div className="text-sm text-gray-500">
                          {appointment.duration || "45"} minutes
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm text-gray-900">
                      <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                      {formatDate(appointment.date)}
                    </div>
                    <div className="flex items-center text-sm text-gray-500 mt-1">
                      <Clock className="w-4 h-4 mr-2" />
                      {appointment.time}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                      {appointment.serviceType || appointment.type || "counsellor"}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(
                        appointment.status || "pending"
                      )}`}
                    >
                      {appointment.status || "pending"}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => {
                        setSelectedAppointment(appointment);
                        setIsModalOpen(true);
                      }}
                      className="text-blue-600 hover:text-blue-900 mr-3"
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
      </Card>

      {/* MODAL */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Manage Appointment"
        size="lg"
      >
        {selectedAppointment && (
          <div className="space-y-6">
            {/* Details */}
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium text-gray-700">Student:</span>
                <p className="mt-1">{selectedAppointment.name || selectedAppointment.studentName || "Anonymous"}</p>
              </div>
              <div>
                <span className="font-medium text-gray-700">Date & Time:</span>
                <p className="mt-1">
                  {formatDate(selectedAppointment.date)} at {selectedAppointment.time}
                </p>
              </div>
              <div>
                <span className="font-medium text-gray-700">Type:</span>
                <p className="mt-1">{selectedAppointment.serviceType || selectedAppointment.type || "counsellor"}</p>
              </div>
              <div>
                <span className="font-medium text-gray-700">
                  Current Status:
                </span>
                <p className="mt-1">
                  <span
                    className={`px-2 py-1 rounded-full text-xs ${getStatusColor(
                      selectedAppointment.status || "pending"
                    )}`}
                  >
                    {selectedAppointment.status || "pending"}
                  </span>
                </p>
              </div>
            </div>

            {/* Update Buttons */}
            <div>
              <h4 className="font-medium text-gray-700 mb-2">Update Status:</h4>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() =>
                    handleStatusUpdate(selectedAppointment.id, "confirmed")
                  }
                  className="px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                >
                  Confirm
                </button>
                <button
                  onClick={() =>
                    handleStatusUpdate(selectedAppointment.id, "rescheduled")
                  }
                  className="px-3 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm"
                >
                  Reschedule
                </button>
                <button
                  onClick={() =>
                    handleStatusUpdate(selectedAppointment.id, "completed")
                  }
                  className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                >
                  Mark Complete
                </button>
                <button
                  onClick={() =>
                    handleStatusUpdate(selectedAppointment.id, "cancelled")
                  }
                  className="px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
                >
                  Cancel
                </button>
              </div>
            </div>

            {/* Video Call Section */}
            <div>
              <h4 className="font-medium text-gray-700 mb-2">Video Call</h4>
              <p className="text-xs text-gray-500 mb-2">
                Join the live session with the student.
              </p>
              {/* counsellor joins with roomId = appointment.id */}
              <VideoCallJoin roomId={selectedAppointment.id} />
              {/* Or if counsellor should start the call: */}
              {/* <VideoCallCreate roomId={selectedAppointment.id} appointment={selectedAppointment} /> */}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Appointments;
