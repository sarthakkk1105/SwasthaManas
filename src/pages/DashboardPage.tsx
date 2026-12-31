import React from 'react';
import { BarChart3, PieChart, TrendingUp, Users, MessageCircle, Calendar, Shield } from 'lucide-react';

interface DashboardPageProps {
  language: 'en' | 'hi';
}

export default function DashboardPage({ language }: DashboardPageProps) {
  const getText = (en: string, hi: string) => language === 'en' ? en : hi;

  const phqData = [
    { level: getText('Minimal', 'न्यूनतम'), value: 45, color: 'bg-green-500' },
    { level: getText('Mild', 'हल्का'), value: 30, color: 'bg-yellow-500' },
    { level: getText('Moderate', 'मध्यम'), value: 20, color: 'bg-orange-500' },
    { level: getText('Severe', 'गंभीर'), value: 5, color: 'bg-red-500' }
  ];

  const bookingData = [
    { type: getText('Counselling', 'परामर्श'), percentage: 65, color: 'bg-blue-500' },
    { type: getText('Helpline', 'हेल्पलाइन'), percentage: 25, color: 'bg-green-500' },
    { type: getText('Tele-Consult', 'टेली-परामर्श'), percentage: 10, color: 'bg-purple-500' }
  ];

  const usageData = [
    { month: getText('Jan', 'जन'), value: 120 },
    { month: getText('Feb', 'फरव'), value: 180 },
    { month: getText('Mar', 'मार्च'), value: 240 },
    { month: getText('Apr', 'अप्रैल'), value: 300 },
    { month: getText('May', 'मई'), value: 380 },
    { month: getText('Jun', 'जून'), value: 450 }
  ];

  const maxUsage = Math.max(...usageData.map(d => d.value));

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-800 mb-4">
            {getText('Platform Analytics', 'प्लेटफ़ॉर्म एनालिटिक्स')}
          </h1>
          <p className="text-xl text-gray-600 mb-4">
            {getText(
              'Anonymized insights to improve mental health support',
              'मानसिक स्वास्थ्य सहायता में सुधार के लिए अज्ञात अंतर्दृष्टि'
            )}
          </p>
          <div className="flex items-center justify-center space-x-2 text-green-600">
            <Shield className="w-5 h-5" />
            <span className="font-medium">
              {getText('Data is Anonymous – No Individual Tracking', 'डेटा अज्ञात है – कोई व्यक्तिगत ट्रैकिंग नहीं')}
            </span>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-lg">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">{getText('Total Users', 'कुल उपयोगकर्ता')}</p>
                <p className="text-2xl font-bold text-gray-800">2,847</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl p-6 shadow-lg">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <MessageCircle className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">{getText('Chat Sessions', 'चैट सत्र')}</p>
                <p className="text-2xl font-bold text-gray-800">5,291</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl p-6 shadow-lg">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <Calendar className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">{getText('Bookings', 'बुकिंग')}</p>
                <p className="text-2xl font-bold text-gray-800">1,473</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl p-6 shadow-lg">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">{getText('Growth Rate', 'विकास दर')}</p>
                <p className="text-2xl font-bold text-gray-800">+23%</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* PHQ-9 Levels Chart */}
          <div className="bg-white rounded-xl p-6 shadow-lg">
            <div className="flex items-center space-x-2 mb-6">
              <BarChart3 className="w-6 h-6 text-blue-600" />
              <h2 className="text-xl font-semibold text-gray-800">
                {getText('Mental Health Levels (PHQ-9)', 'मानसिक स्वास्थ्य स्तर (PHQ-9)')}
              </h2>
            </div>
            
            <div className="space-y-4">
              {phqData.map((item, index) => (
                <div key={index} className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-700">{item.level}</span>
                    <span className="text-sm text-gray-600">{item.value}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div 
                      className={`h-3 rounded-full ${item.color}`}
                      style={{ width: `${item.value}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="mt-6 p-4 bg-green-50 rounded-lg">
              <p className="text-sm text-green-800">
                <strong>{getText('Good News:', 'अच्छी खबर:')}</strong>{' '}
                {getText(
                  '75% of users show minimal to mild symptoms, indicating effective early intervention.',
                  '75% उपयोगकर्ता न्यूनतम से हल्के लक्षण दिखाते हैं, जो प्रभावी प्रारंभिक हस्तक्षेप का संकेत देता है।'
                )}
              </p>
            </div>
          </div>

          {/* Booking Distribution */}
          <div className="bg-white rounded-xl p-6 shadow-lg">
            <div className="flex items-center space-x-2 mb-6">
              <PieChart className="w-6 h-6 text-purple-600" />
              <h2 className="text-xl font-semibold text-gray-800">
                {getText('Service Bookings Distribution', 'सेवा बुकिंग वितरण')}
              </h2>
            </div>
            
            <div className="space-y-4">
              {bookingData.map((item, index) => (
                <div key={index} className="flex items-center space-x-4">
                  <div className={`w-4 h-4 rounded-full ${item.color}`}></div>
                  <div className="flex-1">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-sm font-medium text-gray-700">{item.type}</span>
                      <span className="text-sm text-gray-600">{item.percentage}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full ${item.color}`}
                        style={{ width: `${item.percentage}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="mt-6 p-4 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-800">
                {getText(
                  'Professional counselling remains the most sought-after service, showing students prefer human connection.',
                  'व्यावसायिक परामर्श सबसे अधिक मांगी जाने वाली सेवा है, जो दिखाता है कि छात्र मानवीय संपर्क को प्राथमिकता देते हैं।'
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Resource Usage Trend */}
        <div className="bg-white rounded-xl p-6 shadow-lg mt-8">
          <div className="flex items-center space-x-2 mb-6">
            <TrendingUp className="w-6 h-6 text-green-600" />
            <h2 className="text-xl font-semibold text-gray-800">
              {getText('Platform Usage Trend', 'प्लेटफ़ॉर्म उपयोग की प्रवृत्ति')}
            </h2>
          </div>
          
          <div className="flex items-end space-x-4 h-64">
            {usageData.map((data, index) => (
              <div key={index} className="flex-1 flex flex-col items-center">
                <div 
                  className="w-full bg-gradient-to-t from-blue-500 to-blue-300 rounded-t-lg mb-2 transition-all hover:from-blue-600 hover:to-blue-400"
                  style={{ 
                    height: `${(data.value / maxUsage) * 200}px`,
                    minHeight: '20px'
                  }}
                ></div>
                <div className="text-center">
                  <p className="text-xs text-gray-600 mb-1">{data.month}</p>
                  <p className="text-sm font-semibold text-gray-800">{data.value}</p>
                </div>
              </div>
            ))}
          </div>
          
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-green-50 rounded-lg p-4">
              <h4 className="font-semibold text-green-800 mb-2">
                {getText('Peak Usage', 'चरम उपयोग')}
              </h4>
              <p className="text-sm text-green-700">
                {getText(
                  'May-June shows highest usage, coinciding with exam season.',
                  'मई-जून में सबसे अधिक उपयोग दिखता है, जो परीक्षा के मौसम के साथ मेल खाता है।'
                )}
              </p>
            </div>
            
            <div className="bg-blue-50 rounded-lg p-4">
              <h4 className="font-semibold text-blue-800 mb-2">
                {getText('Growth Pattern', 'विकास पैटर्न')}
              </h4>
              <p className="text-sm text-blue-700">
                {getText(
                  'Steady 25% monthly growth shows increasing awareness and trust.',
                  'स्थिर 25% मासिक वृद्धि बढ़ती जागरूकता और विश्वास दिखाती है।'
                )}
              </p>
            </div>
            
            <div className="bg-purple-50 rounded-lg p-4">
              <h4 className="font-semibold text-purple-800 mb-2">
                {getText('User Retention', 'उपयोगकर्ता प्रतिधारण')}
              </h4>
              <p className="text-sm text-purple-700">
                {getText(
                  '68% of users return within 30 days, indicating positive experience.',
                  '68% उपयोगकर्ता 30 दिनों के भीतर वापस आते हैं, जो सकारात्मक अनुभव का संकेत देता है।'
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Privacy Notice */}
        <div className="bg-gray-800 text-white rounded-xl p-6 mt-8">
          <div className="flex items-center space-x-2 mb-4">
            <Shield className="w-6 h-6 text-green-400" />
            <h3 className="text-lg font-semibold">
              {getText('Privacy & Data Protection', 'गोपनीयता और डेटा सुरक्षा')}
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium text-gray-200 mb-2">
                {getText('What We Track:', 'हम क्या ट्रैक करते हैं:')}
              </h4>
              <ul className="text-gray-300 text-sm space-y-1">
                <li>• {getText('Anonymous usage patterns', 'अज्ञात उपयोग पैटर्न')}</li>
                <li>• {getText('Aggregated mental health trends', 'समग्र मानसिक स्वास्थ्य रुझान')}</li>
                <li>• {getText('Service effectiveness metrics', 'सेवा प्रभावशीलता मेट्रिक्स')}</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-gray-200 mb-2">
                {getText('What We DON\'T Track:', 'हम क्या ट्रैक नहीं करते:')}
              </h4>
              <ul className="text-gray-300 text-sm space-y-1">
                <li>• {getText('Individual user identities', 'व्यक्तिगत उपयोगकर्ता की पहचान')}</li>
                <li>• {getText('Personal conversation content', 'व्यक्तिगत बातचीत की सामग्री')}</li>
                <li>• {getText('Specific mental health conditions', 'विशिष्ट मानसिक स्वास्थ्य स्थितियां')}</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}