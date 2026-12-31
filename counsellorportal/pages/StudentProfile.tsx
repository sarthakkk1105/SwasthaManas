import React, { useState, useEffect } from 'react';
import { ArrowLeft, User, Mail, Phone, Calendar, FileText, Plus, Video } from 'lucide-react';
import Card from '../components/Card';
import Modal from '../components/Modal';
import VideoCallComponent from '../components/VideoCallComponent';
import { mockApi } from '../services/mockApi';
import { Student, ScreeningScore, CounselorNote } from '../types';

interface StudentProfileProps {
  studentId?: string;
  onBack?: () => void;
}

const StudentProfile: React.FC<StudentProfileProps> = ({ studentId, onBack }) => {
  const id = studentId ?? '1';
  const [student, setStudent] = useState<Student | null>(null);
  const [screeningScores, setScreeningScores] = useState<ScreeningScore[]>([]);
  const [notes, setNotes] = useState<CounselorNote[]>([]);
  const [isAddNoteModalOpen, setIsAddNoteModalOpen] = useState(false);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [newNote, setNewNote] = useState({ content: '', sessionType: 'individual' as const });

  useEffect(() => {
    const fetchStudentData = async () => {
      if (!id) return;
      
      const [studentData, scoresData, notesData] = await Promise.all([
        mockApi.getStudent(id),
        mockApi.getScreeningScores(id),
        mockApi.getNotes(id)
      ]);
      
      setStudent(studentData);
      setScreeningScores(scoresData);
      setNotes(notesData);
    };

    fetchStudentData();
  }, [id]);

  const handleAddNote = async () => {
    if (!student || !newNote.content.trim()) return;

    try {
      const note = await mockApi.addNote({
        studentId: student.id,
        date: new Date().toISOString().split('T')[0],
        content: newNote.content,
        isConfidential: true,
        sessionType: newNote.sessionType
      });
      
      setNotes(prev => [note, ...prev]);
      setNewNote({ content: '', sessionType: 'individual' });
      setIsAddNoteModalOpen(false);
    } catch (error) {
      console.error('Failed to add note:', error);
    }
  };

  const getSeverityColor = (severity: string) => {
    const colors = {
      minimal: 'bg-green-100 text-green-800',
      mild: 'bg-yellow-100 text-yellow-800',
      moderate: 'bg-orange-100 text-orange-800',
      severe: 'bg-red-100 text-red-800'
    };
    return colors[severity as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  if (!student) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-500 mt-2">Loading student profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to students list"
            className="text-slate-500 hover:text-slate-900 p-1 rounded-lg"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{student.name}</h1>
            <p className="text-gray-600">{student.major} • {student.year}</p>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setIsVideoModalOpen(true)}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
          >
            <Video className="w-4 h-4" />
            <span>Start Video Session</span>
          </button>
          <button
            onClick={() => setIsAddNoteModalOpen(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
          >
            <Plus className="w-4 h-4" />
            <span>Add Note</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Student Information */}
        <div className="space-y-6">
          <Card>
            <div className="text-center">
              <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <User className="w-10 h-10 text-blue-600" />
              </div>
              <h2 className="text-lg font-semibold text-gray-900">{student.name}</h2>
              <p className="text-gray-500">{student.major}</p>
            </div>
            
            <div className="mt-6 space-y-3">
              <div className="flex items-center text-sm">
                <Mail className="w-4 h-4 text-gray-400 mr-3" />
                <span className="text-gray-600">{student.email}</span>
              </div>
              <div className="flex items-center text-sm">
                <Phone className="w-4 h-4 text-gray-400 mr-3" />
                <span className="text-gray-600">{student.phone}</span>
              </div>
              <div className="flex items-center text-sm">
                <Calendar className="w-4 h-4 text-gray-400 mr-3" />
                <span className="text-gray-600">{student.dateOfBirth}</span>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-gray-700">Risk Level</span>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  student.riskLevel === 'high' ? 'bg-red-100 text-red-800' :
                  student.riskLevel === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-green-100 text-green-800'
                }`}>
                  {student.riskLevel}
                </span>
              </div>
              <div className="text-sm text-gray-600">
                <p>Total Sessions: {student.totalSessions}</p>
                <p>Last Session: {student.lastSession || 'None'}</p>
                <p>Emergency Contact: {student.emergencyContact}</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Screening Scores */}
          <Card>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Screening Scores</h3>
            <div className="space-y-4">
              {screeningScores.map((score) => (
                <div key={score.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <div className="flex items-center space-x-3">
                      <span className="font-medium text-gray-900">{score.testType}</span>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getSeverityColor(score.severity)}`}>
                        {score.severity}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 mt-1">Date: {score.dateTaken}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-gray-900">{score.score}</div>
                    <p className="text-xs text-gray-500">
                      {score.testType === 'PHQ-9' ? '/27' : '/21'}
                    </p>
                  </div>
                </div>
              ))}
              
              {screeningScores.length === 0 && (
                <p className="text-gray-500 text-center py-4">No screening scores available</p>
              )}
            </div>
          </Card>

          {/* Counselor Notes */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Counselor Notes</h3>
              <FileText className="w-5 h-5 text-gray-400" />
            </div>
            <div className="space-y-4">
              {notes.map((note) => (
                <div key={note.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">{note.date}</span>
                    <div className="flex items-center space-x-2">
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">
                        {note.sessionType}
                      </span>
                      {note.isConfidential && (
                        <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs">
                          Confidential
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-gray-700 text-sm leading-relaxed">{note.content}</p>
                </div>
              ))}
              
              {notes.length === 0 && (
                <p className="text-gray-500 text-center py-8">No notes available for this student</p>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Add Note Modal */}
      <Modal
        isOpen={isAddNoteModalOpen}
        onClose={() => setIsAddNoteModalOpen(false)}
        title="Add Counselor Note"
        size="lg"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Session Type
            </label>
            <select
              value={newNote.sessionType}
              onChange={(e) => setNewNote(prev => ({ ...prev, sessionType: e.target.value as any }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="individual">Individual</option>
              <option value="group">Group</option>
              <option value="consultation">Consultation</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Note Content
            </label>
            <textarea
              value={newNote.content}
              onChange={(e) => setNewNote(prev => ({ ...prev, content: e.target.value }))}
              rows={6}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter your confidential notes about the session..."
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button
              onClick={() => setIsAddNoteModalOpen(false)}
              className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleAddNote}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Add Note
            </button>
          </div>
        </div>
      </Modal>

      {/* Video Session Modal */}
      <Modal
        isOpen={isVideoModalOpen}
        onClose={() => setIsVideoModalOpen(false)}
        title="Video Consultation Session"
        size="xl"
      >
        <VideoCallComponent 
          studentName={student.name}
          sessionId={`session-${student.id}-${Date.now()}`}
        />
      </Modal>
    </div>
  );
};

export default StudentProfile;