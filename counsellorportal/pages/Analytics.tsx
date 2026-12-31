import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, Users, Calendar, AlertTriangle, BarChart3 } from 'lucide-react';
import Card from '../components/Card';
import StatCard from '../components/StatCard';
import { mockApi } from '../services/mockApi';
import { Student, ScreeningScore } from '../types';

const Analytics: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [screeningScores, setScreeningScores] = useState<ScreeningScore[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      const studentsData = await mockApi.getStudents();
      setStudents(studentsData);
      
      // Fetch screening scores for all students
      const allScores = await Promise.all(
        studentsData.map(student => mockApi.getScreeningScores(student.id))
      );
      setScreeningScores(allScores.flat());
    };
    fetchData();
  }, []);

  // Sample data for charts
  const monthlySessionsData = [
    { month: 'Aug', sessions: 45 },
    { month: 'Sep', sessions: 52 },
    { month: 'Oct', sessions: 48 },
    { month: 'Nov', sessions: 61 },
    { month: 'Dec', sessions: 55 },
    { month: 'Jan', sessions: 67 }
  ];

  const wellbeingTrendData = [
    { month: 'Aug', avgPHQ9: 8.2, avgGAD7: 7.1 },
    { month: 'Sep', avgPHQ9: 7.8, avgGAD7: 6.9 },
    { month: 'Oct', avgPHQ9: 7.5, avgGAD7: 6.7 },
    { month: 'Nov', avgPHQ9: 7.1, avgGAD7: 6.3 },
    { month: 'Dec', avgPHQ9: 6.8, avgGAD7: 6.1 },
    { month: 'Jan', avgPHQ9: 6.5, avgGAD7: 5.8 }
  ];

  const riskDistributionData = [
    { name: 'Low Risk', value: students.filter(s => s.riskLevel === 'low').length, color: '#10B981' },
    { name: 'Medium Risk', value: students.filter(s => s.riskLevel === 'medium').length, color: '#F59E0B' },
    { name: 'High Risk', value: students.filter(s => s.riskLevel === 'high').length, color: '#EF4444' }
  ];

  const issueCategories = [
    { category: 'Anxiety', count: 24 },
    { category: 'Depression', count: 18 },
    { category: 'Stress', count: 32 },
    { category: 'Sleep Issues', count: 15 },
    { category: 'Academic Pressure', count: 28 },
    { category: 'Relationships', count: 12 }
  ];

  const averagePHQ9 = screeningScores
    .filter(s => s.testType === 'PHQ-9')
    .reduce((acc, curr) => acc + curr.score, 0) / screeningScores.filter(s => s.testType === 'PHQ-9').length || 0;

  const averageGAD7 = screeningScores
    .filter(s => s.testType === 'GAD-7')
    .reduce((acc, curr) => acc + curr.score, 0) / screeningScores.filter(s => s.testType === 'GAD-7').length || 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Analytics Dashboard</h1>
        <p className="text-gray-600 mt-1">Insights into student mental health trends and service effectiveness</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Average PHQ-9 Score"
          value={averagePHQ9.toFixed(1)}
          change={{ value: '-0.3 this month', type: 'decrease' }}
          icon={TrendingUp}
          color="blue"
        />
        <StatCard
          title="Average GAD-7 Score"
          value={averageGAD7.toFixed(1)}
          change={{ value: '-0.2 this month', type: 'decrease' }}
          icon={BarChart3}
          color="green"
        />
        <StatCard
          title="Active Students"
          value={students.length}
          change={{ value: '+5 this month', type: 'increase' }}
          icon={Users}
          color="blue"
        />
        <StatCard
          title="Sessions This Month"
          value="67"
          change={{ value: '+12%', type: 'increase' }}
          icon={Calendar}
          color="green"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Sessions Trend */}
        <Card>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Monthly Sessions</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySessionsData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="sessions" fill="#3B82F6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Risk Level Distribution */}
        <Card>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Student Risk Distribution</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={riskDistributionData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {riskDistributionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Well-being Trends */}
      <Card>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Average Well-being Scores Over Time</h2>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={wellbeingTrendData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Line 
                type="monotone" 
                dataKey="avgPHQ9" 
                stroke="#EF4444" 
                strokeWidth={2}
                name="Average PHQ-9"
              />
              <Line 
                type="monotone" 
                dataKey="avgGAD7" 
                stroke="#F59E0B" 
                strokeWidth={2}
                name="Average GAD-7"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-4 flex items-center justify-center space-x-6 text-sm">
          <div className="flex items-center">
            <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
            <span>PHQ-9 Depression Scale</span>
          </div>
          <div className="flex items-center">
            <div className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></div>
            <span>GAD-7 Anxiety Scale</span>
          </div>
        </div>
      </Card>

      {/* Issue Categories */}
      <Card>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Common Issues Addressed</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {issueCategories.map((issue, index) => (
            <div key={issue.category} className="bg-gray-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <span className="font-medium text-gray-900">{issue.category}</span>
                <span className="text-2xl font-bold text-blue-600">{issue.count}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full"
                  style={{ width: `${(issue.count / 40) * 100}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Insights Panel */}
      <Card>
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <AlertTriangle className="w-5 h-5 text-yellow-500 mr-2" />
          Key Insights & Recommendations
        </h2>
        <div className="space-y-4">
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
            <h3 className="font-medium text-green-900">Positive Trend</h3>
            <p className="text-green-800 text-sm mt-1">
              Average depression and anxiety scores have decreased by 12% over the past 6 months, 
              indicating improved student mental health outcomes.
            </p>
          </div>
          
          <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <h3 className="font-medium text-yellow-900">Area for Attention</h3>
            <p className="text-yellow-800 text-sm mt-1">
              Academic stress remains the most reported concern. Consider implementing additional 
              stress management workshops during exam periods.
            </p>
          </div>
          
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h3 className="font-medium text-blue-900">Service Utilization</h3>
            <p className="text-blue-800 text-sm mt-1">
              Video session adoption has increased by 45% this semester, with 94% satisfaction rates. 
              Consider expanding virtual service offerings.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default Analytics;