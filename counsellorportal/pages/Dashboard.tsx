import React, { useState, useEffect } from 'react';
import { Users, Calendar, AlertTriangle, TrendingUp } from 'lucide-react';
import StatCard from '../components/StatCard';
import Card from '../components/Card';
import { mockApi } from '../services/mockApi';
import { Student, Appointment } from '../types';


const Dashboard: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      const [studentsData, appointmentsData] = await Promise.all([
        mockApi.getStudents(),
        mockApi.getAppointments()
      ]);
      setStudents(studentsData);
      setAppointments(appointmentsData);
    };
    fetchData();
  }, []);

  const highRiskStudents = students.filter(s => s.riskLevel === 'high');
  const todayAppointments = appointments.filter(a => a.date === new Date().toISOString().split('T')[0]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-1">Overview of appointments and student wellbeing trends.</p>
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1 mt-2 inline-block">
          Demo preview: displaying sample metrics until connected to live analytics.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Students"
          value={students.length}
          change={{ value: '+3 this week', type: 'increase' }}
          icon={Users}
          color="blue"
        />
        <StatCard
          title="Today's Appointments"
          value={todayAppointments.length}
          icon={Calendar}
          color="green"
        />
        <StatCard
          title="High-Risk Students"
          value={highRiskStudents.length}
          icon={AlertTriangle}
          color="red"
        />
        <StatCard
          title="Session Completion Rate"
          value="94%"
          change={{ value: '+2%', type: 'increase' }}
          icon={TrendingUp}
          color="green"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Appointments */}
        <Card>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Appointments</h2>
          <div className="space-y-3">
            {appointments.slice(0, 5).map((appointment) => (
              <div key={appointment.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className={`w-3 h-3 rounded-full ${
                    appointment.status === 'confirmed' ? 'bg-green-500' :
                    appointment.status === 'pending' ? 'bg-yellow-500' : 'bg-gray-500'
                  }`} />
                  <div>
                    <p className="font-medium text-gray-900">{appointment.studentName}</p>
                    <p className="text-sm text-gray-500">
                      {typeof appointment.date === "string" ? appointment.date : appointment.date.toDate().toLocaleDateString()} at {appointment.time}
                    </p>
                  </div>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  appointment.status === 'confirmed' ? 'bg-green-100 text-green-800' :
                  appointment.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {appointment.status}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* High-Risk Students Alert */}
        <Card>
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <AlertTriangle className="w-5 h-5 text-red-500 mr-2" />
            High-Risk Students
          </h2>
          <div className="space-y-3">
            {highRiskStudents.map((student) => (
              <div key={student.id} className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-200">
                <div>
                  <p className="font-medium text-gray-900">{student.name}</p>
                  <p className="text-sm text-gray-500">Last session: {student.lastSession || 'None'}</p>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">
                    High Risk
                  </span>
                  <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">
                    View Profile
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;