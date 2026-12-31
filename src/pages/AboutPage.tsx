import React from 'react';
import { Heart, Users, Award, Phone, Mail, MapPin, Shield } from 'lucide-react';

interface AboutPageProps {
  language: 'en' | 'hi';
}

export default function AboutPage({ language }: AboutPageProps) {
  const getText = (en: string, hi: string) => language === 'en' ? en : hi;

  const partners = [
    {
      name: getText('Higher Education Department', 'उच्च शिक्षा विभाग'),
      description: getText('Government of Jammu & Kashmir', 'जम्मू और कश्मीर सरकार'),
      role: getText('Lead Initiative', 'मुख्य पहल')
    },
    {
      name: getText('Student Welfare Department', 'छात्र कल्याण विभाग'),
      description: getText('Student support services coordination', 'छात्र सहायता सेवा समन्वय'),
      role: getText('Support Services', 'सहायता सेवाएं')
    },
    {
      name: getText('Department of Psychology', 'मनोविज्ञान विभाग'),
      description: getText('Professional counselling expertise', 'पेशेवर परामर्श विशेषज्ञता'),
      role: getText('Clinical Support', 'चिकित्सा सहायता')
    },
    {
      name: getText('IQAC (Internal Quality Assurance Cell)', 'IQAC (आंतरिक गुणवत्ता आश्वासन कक्ष)'),
      description: getText('Quality assurance and monitoring', 'गुणवत्ता आश्वासन और निगरानी'),
      role: getText('Quality Assurance', 'गुणवत्ता आश्वासन')
    }
  ];

  const supportingOrganizations = [
    {
      name: getText('Tele-MANAS', 'टेली-मानस'),
      contact: '14416',
      description: getText('National mental health helpline', 'राष्ट्रीय मानसिक स्वास्थ्य हेल्पलाइन')
    },
    {
      name: getText('National Helpline', 'राष्ट्रीय हेल्पलाइन'),
      contact: '1800-599-0019',
      description: getText('24/7 mental health crisis support', '24/7 मानसिक स्वास्थ्य संकट सहायता')
    },
    {
      name: getText('Kashmir Mental Health Foundation', 'कश्मीर मानसिक स्वास्थ्य फाउंडेशन'),
      contact: getText('Local NGO Partner', 'स्थानीय NGO साझीदार'),
      description: getText('Community mental health programs', 'समुदायिक मानसिक स्वास्थ्य कार्यक्रम')
    }
  ];

  const teamMembers = [
    {
      name: getText('Dr. Sarah Ahmed', 'डॉ. सारा अहमद'),
      role: getText('Chief Psychiatrist', 'मुख्य मनोचिकित्सक'),
      qualification: getText('MD Psychiatry, 15+ years experience', 'MD मनोचिकित्सा, 15+ वर्ष का अनुभव')
    },
    {
      name: getText('Prof. Rajesh Kumar', 'प्रो. राजेश कुमार'),
      role: getText('Clinical Psychologist', 'नैदानिक मनोवैज्ञानिक'),
      qualification: getText('PhD Psychology, Trauma Specialist', 'PhD मनोविज्ञान, आघात विशेषज्ञ')
    },
    {
      name: getText('Ms. Fatima Khan', 'सुश्री फातिमा खान'),
      role: getText('Counselling Coordinator', 'परामर्श समन्वयक'),
      qualification: getText('MA Psychology, Student Counselling Expert', 'MA मनोविज्ञान, छात्र परामर्श विशेषज्ञ')
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-800 mb-4">
            {getText('About Swastha Manas', 'Swastha Manas के बारे में')}
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            {getText(
              'A comprehensive digital mental health platform supporting students in higher education across Jammu & Kashmir',
              'जम्मू और कश्मीर भर में उच्च शिक्षा के छात्रों का समर्थन करने वाला एक व्यापक डिजिटल मानसिक स्वास्थ्य प्लेटफॉर्म'
            )}
          </p>
        </div>

        {/* Mission & Vision */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          <div className="bg-white rounded-xl p-8 shadow-lg">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Heart className="w-6 h-6 text-blue-600" />
              </div>
              <h2 className="text-2xl font-semibold text-gray-800">
                {getText('Our Mission', 'हमारा मिशन')}
              </h2>
            </div>
            <p className="text-gray-600 leading-relaxed">
              {getText(
                'To provide accessible, confidential, and comprehensive mental health support to students in higher education, breaking down barriers and stigma while promoting psychological wellbeing and academic success.',
                'उच्च शिक्षा में छात्रों को सुलभ, गोपनीय और व्यापक मानसिक स्वास्थ्य सहायता प्रदान करना, बाधाओं और कलंक को तोड़ते हुए मनोवैज्ञानिक कल्याण और शैक्षणिक सफलता को बढ़ावा देना।'
              )}
            </p>
          </div>
          
          <div className="bg-white rounded-xl p-8 shadow-lg">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <Users className="w-6 h-6 text-green-600" />
              </div>
              <h2 className="text-2xl font-semibold text-gray-800">
                {getText('Our Vision', 'हमारा दृष्टिकोण')}
              </h2>
            </div>
            <p className="text-gray-600 leading-relaxed">
              {getText(
                'To create a stigma-free environment where every student feels empowered to seek mental health support, fostering a generation of mentally healthy graduates who can contribute positively to society.',
                'एक कलंक-मुक्त वातावरण बनाना जहाँ हर छात्र मानसिक स्वास्थ्य सहायता लेने के लिए सशक्त महसूस करे, मानसिक रूप से स्वस्थ स्नातकों की एक पीढ़ी को बढ़ावा देना जो समाज में सकारात्मक योगदान दे सके।'
              )}
            </p>
          </div>
        </div>

        {/* Key Features */}
        <div className="bg-gradient-to-r from-blue-500 to-green-500 rounded-xl p-8 text-white mb-12">
          <h2 className="text-2xl font-bold text-center mb-8">
            {getText('Why We\'re Different', 'हम क्यों अलग हैं')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <Shield className="w-12 h-12 mx-auto mb-4 opacity-90" />
              <h3 className="text-lg font-semibold mb-2">
                {getText('Privacy First', 'गोपनीयता पहले')}
              </h3>
              <p className="text-blue-100 text-sm">
                {getText(
                  'End-to-end encryption and anonymous options ensure complete confidentiality',
                  'एंड-टू-एंड एन्क्रिप्शन और अज्ञात विकल्प पूर्ण गोपनीयता सुनिश्चित करते हैं'
                )}
              </p>
            </div>
            <div className="text-center">
              <Users className="w-12 h-12 mx-auto mb-4 opacity-90" />
              <h3 className="text-lg font-semibold mb-2">
                {getText('Student-Centric', 'छात्र-केंद्रित')}
              </h3>
              <p className="text-blue-100 text-sm">
                {getText(
                  'Designed specifically for the unique challenges faced by students in higher education',
                  'उच्च शिक्षा में छात्रों के सामने आने वाली अनूठी चुनौतियों के लिए विशेष रूप से डिज़ाइन किया गया'
                )}
              </p>
            </div>
            <div className="text-center">
              <Award className="w-12 h-12 mx-auto mb-4 opacity-90" />
              <h3 className="text-lg font-semibold mb-2">
                {getText('Professional Quality', 'पेशेवर गुणवत्ता')}
              </h3>
              <p className="text-blue-100 text-sm">
                {getText(
                  'Licensed professionals and evidence-based practices ensure quality care',
                  'लाइसेंस प्राप्त पेशेवर और साक्ष्य-आधारित प्रथाएं गुणवत्तापूर्ण देखभाल सुनिश्चित करती हैं'
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Government Partners */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-gray-800 text-center mb-8">
            {getText('Government Partners & Departments', 'सरकारी साझीदार और विभाग')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {partners.map((partner, index) => (
              <div key={index} className="bg-white rounded-xl p-6 shadow-lg border-l-4 border-blue-500">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-lg font-semibold text-gray-800">{partner.name}</h3>
                  <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                    {partner.role}
                  </span>
                </div>
                <p className="text-gray-600">{partner.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Supporting Organizations */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-gray-800 text-center mb-8">
            {getText('Supporting Organizations & Helplines', 'सहायक संगठन और हेल्पलाइन')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {supportingOrganizations.map((org, index) => (
              <div key={index} className="bg-white rounded-xl p-6 shadow-lg text-center">
                <Phone className="w-10 h-10 text-green-600 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-800 mb-2">{org.name}</h3>
                <p className="text-2xl font-bold text-green-600 mb-2">{org.contact}</p>
                <p className="text-sm text-gray-600">{org.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Team */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-gray-800 text-center mb-8">
            {getText('Our Professional Team', 'हमारी पेशेवर टीम')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {teamMembers.map((member, index) => (
              <div key={index} className="bg-white rounded-xl p-6 shadow-lg text-center">
                <div className="w-16 h-16 bg-gradient-to-r from-purple-400 to-blue-400 rounded-full mx-auto mb-4 flex items-center justify-center">
                  <span className="text-white font-bold text-lg">
                    {member.name.split(' ').map(n => n.charAt(0)).join('')}
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-gray-800 mb-1">{member.name}</h3>
                <p className="text-blue-600 font-medium mb-2">{member.role}</p>
                <p className="text-sm text-gray-600">{member.qualification}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Contact Information */}
        <div className="bg-gray-800 text-white rounded-xl p-8">
          <h2 className="text-2xl font-bold text-center mb-8">
            {getText('Get In Touch', 'संपर्क में रहें')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
            <div>
              <Mail className="w-8 h-8 mx-auto mb-4 text-blue-400" />
              <h3 className="font-semibold mb-2">
                {getText('Email Us', 'हमें ईमेल करें')}
              </h3>
              <p className="text-gray-300">mindcare@education.jk.gov.in</p>
            </div>
            <div>
              <Phone className="w-8 h-8 mx-auto mb-4 text-green-400" />
              <h3 className="font-semibold mb-2">
                {getText('Call Us', 'हमें कॉल करें')}
              </h3>
              <p className="text-gray-300">+91-194-XXX-XXXX</p>
            </div>
            <div>
              <MapPin className="w-8 h-8 mx-auto mb-4 text-red-400" />
              <h3 className="font-semibold mb-2">
                {getText('Visit Us', 'हमसे मिलें')}
              </h3>
              <p className="text-gray-300">
                {getText(
                  'Higher Education Dept., Civil Secretariat, Srinagar',
                  'उच्च शिक्षा विभाग, सिविल सचिवालय, श्रीनगर'
                )}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}