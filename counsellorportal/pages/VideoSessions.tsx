import React, { useState, useEffect } from 'react';
import { Video, Users, Clock, Calendar, Play, Square } from 'lucide-react';
import Card from '../components/Card';
import VideoCallComponent from '../components/VideoCallComponent';
import Modal from '../components/Modal';
import { mockApi } from '../services/mockApi';
import { Appointment, Student } from '../types';

const VideoSessions: React.FC = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [activeSession, setActiveSession] = useState<Appointment | null>(null);
  const [isSessionModalOpen, setIsSessionModalOpen] = useState(false);
  const [sessionHistory] = useState([
    { id: '1', studentName: 'Sarah Johnson', date: '2025-01-12', duration: '45 min', status: 'completed' },
    { id: '2', studentName: 'Michael Chen', date: '2025-01-11', duration: '50 min', status: 'completed' },
    { id: '3', studentName: 'Emma Rodriguez', date: '2025-01-10', duration: '30 min', status: 'completed' }
  ]);

  useEffect(() => {
    const fetchData = async () => {
      const [appointmentsData, studentsData] = await Promise.all([
        mockApi.getAppointments(),
        mockApi.getStudents()
      ]);
      
      // Only show confirmed appointments for today or future
      const today = new Date().toISOString().split('T')[0];
      const upcomingAppointments = appointmentsData.filter(apt => 
        apt.status === 'confirmed' && apt.date >= today
      );
      
      setAppointments(upcomingAppointments);
      setStudents(studentsData);
    };
    fetchData();
  }, []);

  const startVideoSession = (appointment: Appointment) => {
    setActiveSession(appointment);
    setIsSessionModalOpen(true);
  };

  const endVideoSession = () => {
    setActiveSession(null);
    setIsSessionModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Video Consultation Sessions</h1>
        <p className="text-gray-600 mt-1">Manage virtual counseling appointments and sessions</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Stats */}
        <div className="grid grid-cols-1 gap-4">
          <Card>
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="p-3 bg-green-100 rounded-full">
                  <Video className="w-6 h-6 text-green-600" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Active Sessions</p>
                <p className="text-2xl font-semibold text-gray-900">0</p>
              </div>
            </div>
          </Card>
          
          <Card>
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="p-3 bg-blue-100 rounded-full">
                  <Users className="w-6 h-6 text-blue-600" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Today's Sessions</p>
                <p className="text-2xl font-semibold text-gray-900">{appointments.length}</p>
              </div>
            </div>
          </Card>
          
          <Card>
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="p-3 bg-purple-100 rounded-full">
                  <Clock className="w-6 h-6 text-purple-600" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Total Hours This Week</p>
                <p className="text-2xl font-semibold text-gray-900">12.5</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Upcoming Sessions */}
        <div className="lg:col-span-2">
          <Card>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-gray-900">Upcoming Video Sessions</h2>
              <Calendar className="w-5 h-5 text-gray-400" />
            </div>
            
            <div className="space-y-4">
              {appointments.map((appointment) => (
                <div key={appointment.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                      <Video className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900">{appointment.studentName}</h3>
                      <div className="flex items-center space-x-4 text-sm text-gray-500">
                        <span>{typeof appointment.date === "string" ? appointment.date : appointment.date.toDate().toLocaleDateString()}</span>
                        <span>{appointment.time}</span>
                        <span>{appointment.duration} min</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => startVideoSession(appointment)}
                      className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
                    >
                      <Play className="w-4 h-4" />
                      <span>Start Session</span>
                    </button>
                  </div>
                </div>
              ))}
              
              {appointments.length === 0 && (
                <div className="text-center py-8">
                  <Video className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No upcoming video sessions scheduled</p>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Session History */}
      <Card>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900">Recent Session History</h2>
          <Square className="w-5 h-5 text-gray-400" />
        </div>
        
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Duration</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {sessionHistory.map((session) => (
                <tr key={session.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <Video className="w-4 h-4 text-blue-600" />
                      </div>
                      <div className="ml-3">
                        <div className="text-sm font-medium text-gray-900">{session.studentName}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{session.date}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{session.duration}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                      {session.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Video Session Modal */}
      <Modal
        isOpen={isSessionModalOpen}
        onClose={endVideoSession}
        title="Video Consultation Session"
        size="xl"
      >
        {activeSession && (
          <VideoCallComponent
            studentName={activeSession.studentName || activeSession.name || "Student"}
            sessionId={`session-${activeSession.id}-${Date.now()}`}
          />
        )}
      </Modal>
    </div>
  );
};

export default VideoSessions;