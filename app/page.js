"use client";

import React, { useState, useEffect } from 'react';
import { Search, Users, UserPlus, CheckCircle, XCircle, Clock, LogOut, ChevronRight, Loader2, ArrowLeft, Edit2, Save, LayoutDashboard, History, Settings, HelpCircle, ChevronLeft, Home, ChevronUp, ChevronDown, X, Filter, Plus, Calendar } from 'lucide-react';

// Fake data generator
const generateFakeAttendees = (webinarId) => {
  const firstNames = ['Sarah', 'Michael', 'Jennifer', 'David', 'Emily', 'James', 'Amanda', 'Robert', 'Lisa', 'William', 'Maria', 'Thomas'];
  const lastNames = ['Johnson', 'Smith', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Martinez', 'Anderson', 'Taylor', 'Wilson'];
  const professions = ['Nurse', 'Pharmacist', 'Physician Assistant', 'Nurse Practitioner', 'Clinical Pharmacist', 'Oncology Nurse'];
  const organizations = ['Dana-Farber', 'Mass General Hospital', 'Boston Medical Center', 'Beth Israel', 'Dana-Farber', 'Brigham & Women\'s'];
  const sites = ['Dana-Farber Pharmacy', 'Learning at Dana-Farber'];
  
  const seed = parseInt(webinarId) || 12345;
  const numAttendees = 8 + (seed % 5);
  
  return Array.from({ length: numAttendees }, (_, i) => {
    const isInLMS = (seed + i) % 3 !== 0;
    const org = organizations[(seed + i) % organizations.length];
    const timeSpentMinutes = 30 + ((seed * (i + 1)) % 60);
    const totalDuration = 90;
    
    return {
      id: `att-${webinarId}-${i}`,
      firstName: firstNames[(seed + i) % firstNames.length],
      lastName: lastNames[(seed + i * 2) % lastNames.length],
      email: `${firstNames[(seed + i) % firstNames.length].toLowerCase()}.${lastNames[(seed + i * 2) % lastNames.length].toLowerCase()}@${org.toLowerCase().replace(/[^a-z]/g, '')}.org`,
      professionType: professions[(seed + i) % professions.length],
      organization: org,
      timeSpentMinutes,
      totalDuration,
      participationPct: Math.round((timeSpentMinutes / totalDuration) * 100),
      inLMS: isInLMS,
      dialogEduUserId: isInLMS ? `${10000 + (seed + i) * 7}` : null,
      siteMemberships: isInLMS ? [org === 'Dana-Farber' ? sites[0] : sites[1]] : [],
      enrollmentStatus: null,
      selected: false,
      isEditing: false
    };
  });
};

const getWebinarInfo = (webinarId) => {
  const seed = parseInt(webinarId) || 12345;
  const topics = [
    'Oncology Pharmacotherapy Updates 2024',
    'Advanced Cancer Treatment Protocols',
    'Immunotherapy Best Practices',
    'Palliative Care in Oncology',
    'Clinical Trials Overview'
  ];
  return {
    id: webinarId,
    title: topics[seed % topics.length],
    date: new Date(2024, (seed % 12), (seed % 28) + 1).toLocaleDateString(),
    duration: 90
  };
};

// Helper function to format minutes to hh:mm:ss
const formatDuration = (minutes) => {
  const hrs = Math.floor(minutes / 60);
  const mins = Math.floor(minutes % 60);
  const secs = Math.floor((minutes * 60) % 60);
  return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

// Helper function to format minutes to hh:mm:ss for average
const formatAverageDuration = (minutes) => {
  const hrs = Math.floor(minutes / 60);
  const mins = Math.floor(minutes % 60);
  const secs = Math.floor((minutes * 60) % 60);
  return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

// Generate initial fake history
const generateInitialHistory = () => {
  const webinarIds = ['98765', '87654', '76543', '65432', '54321'];
  const topics = [
    'Introduction to Clinical Pharmacy Practice',
    'Cancer Immunotherapy Fundamentals',
    'Medication Safety in Oncology',
    'Pain Management Strategies',
    'Hematology Updates 2024'
  ];
  
  return webinarIds.map((id, idx) => {
    const seed = parseInt(id);
    const attendees = generateFakeAttendees(id);
    const avgDuration = attendees.reduce((sum, a) => sum + a.timeSpentMinutes, 0) / attendees.length;
    const daysAgo = (idx + 1) * 3;
    const fetchDate = new Date();
    fetchDate.setDate(fetchDate.getDate() - daysAgo);
    
    return {
      id,
      title: topics[idx],
      date: new Date(2024, 10 - idx, 15 - idx).toLocaleDateString(),
      duration: 90,
      fetchedAt: fetchDate.toLocaleString(),
      lastEdited: fetchDate.toLocaleString(),
      attendeeCount: attendees.length,
      averageDuration: avgDuration
    };
  });
};

export default function WebinarLMSPrototype() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [currentView, setCurrentView] = useState('dashboard');
  const [webinarId, setWebinarId] = useState('');
  const [savedWebinars, setSavedWebinars] = useState(generateInitialHistory());
  const [currentWebinar, setCurrentWebinar] = useState(null);
  const [attendees, setAttendees] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [enrollmentProgress, setEnrollmentProgress] = useState(null);
  const [courseIds, setCourseIds] = useState({ danaFarber: '', external: '' });
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [enrollmentType, setEnrollmentType] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState('inLMS');
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [editingUserId, setEditingUserId] = useState(null);
  const [editFormData, setEditFormData] = useState({});
  
  // Filter states
  const [filters, setFilters] = useState({
    profession: '',
    organization: '',
    siteMembership: ''
  });
  const [showFilters, setShowFilters] = useState(false);
  
  // Custom options lists (user can add to these)
  const [professionOptions, setProfessionOptions] = useState(['Nurse', 'Pharmacist', 'Physician Assistant', 'Nurse Practitioner', 'Clinical Pharmacist', 'Oncology Nurse']);
  const [organizationOptions, setOrganizationOptions] = useState(['Dana-Farber', 'Mass General Hospital', 'Boston Medical Center', 'Beth Israel', 'Brigham & Women\'s']);
  
  // History search/filter states
  const [historySearch, setHistorySearch] = useState('');
  const [historyDateFrom, setHistoryDateFrom] = useState('');
  const [historyDateTo, setHistoryDateTo] = useState('');

  const inLMSUsers = attendees.filter(a => a.inLMS);
  const notInLMSUsers = attendees.filter(a => !a.inLMS);

  // Get unique site memberships from current attendees
  const uniqueSiteMemberships = [...new Set(attendees.flatMap(a => a.siteMemberships))];

  const handleSendMagicLink = () => {
    if (loginEmail.includes('@')) {
      setMagicLinkSent(true);
      setTimeout(() => setIsLoggedIn(true), 1500);
    }
  };

  const handleFetchWebinar = async () => {
    if (!webinarId.trim()) return;
    
    setIsLoading(true);
    await new Promise(r => setTimeout(r, 1500));
    
    const webinarInfo = getWebinarInfo(webinarId);
    const newAttendees = generateFakeAttendees(webinarId);
    const avgDuration = newAttendees.reduce((sum, a) => sum + a.timeSpentMinutes, 0) / newAttendees.length;
    
    setCurrentWebinar(webinarInfo);
    setAttendees(newAttendees);
    setCurrentView('webinar-detail');
    setCourseIds({ danaFarber: '', external: '' });
    setActiveTab('inLMS');
    setSortConfig({ key: null, direction: 'asc' });
    setFilters({ profession: '', organization: '', siteMembership: '' });
    setEditingUserId(null);
    
    if (!savedWebinars.find(w => w.id === webinarId)) {
      setSavedWebinars(prev => [{
        ...webinarInfo,
        fetchedAt: new Date().toLocaleString(),
        lastEdited: new Date().toLocaleString(),
        attendeeCount: newAttendees.length,
        averageDuration: avgDuration
      }, ...prev]);
    }
    
    setIsLoading(false);
    setWebinarId('');
  };

  const handleLoadSavedWebinar = (webinar) => {
    const webinarInfo = getWebinarInfo(webinar.id);
    const loadedAttendees = generateFakeAttendees(webinar.id);
    setCurrentWebinar(webinarInfo);
    setAttendees(loadedAttendees);
    setCurrentView('webinar-detail');
    setCourseIds({ danaFarber: '', external: '' });
    setActiveTab('inLMS');
    setSortConfig({ key: null, direction: 'asc' });
    setFilters({ profession: '', organization: '', siteMembership: '' });
    setEditingUserId(null);
  };

  const toggleSelectAll = (inLMS) => {
    const filteredUsers = applyFilters(inLMS ? inLMSUsers : notInLMSUsers);
    const allCurrentlySelected = filteredUsers.filter(u => u.enrollmentStatus !== 'success').every(u => u.selected);
    
    setAttendees(prev => prev.map(a => {
      const isInFilteredList = filteredUsers.some(f => f.id === a.id);
      if (isInFilteredList && a.enrollmentStatus !== 'success') {
        return { ...a, selected: !allCurrentlySelected };
      }
      return a;
    }));
  };

  const toggleSelect = (id) => {
    setAttendees(prev => prev.map(a => 
      a.id === id ? { ...a, selected: !a.selected } : a
    ));
  };

  const handleStartEnrollment = (type) => {
    const users = type === 'inLMS' ? inLMSUsers : notInLMSUsers;
    const selectedUsers = users.filter(u => u.selected && u.enrollmentStatus !== 'success');
    if (selectedUsers.length === 0) return;
    
    setEnrollmentType(type);
    setShowCourseModal(true);
  };

  const handleProcessEnrollment = async () => {
    if (!courseIds.danaFarber || !courseIds.external) return;
    
    setShowCourseModal(false);
    const usersToProcess = attendees.filter(a => 
      (enrollmentType === 'inLMS' ? a.inLMS : !a.inLMS) && 
      a.selected && 
      a.enrollmentStatus !== 'success'
    );
    
    setEnrollmentProgress({ current: 0, total: usersToProcess.length, type: enrollmentType });
    
    for (let i = 0; i < usersToProcess.length; i++) {
      await new Promise(r => setTimeout(r, 800));
      
      const success = Math.random() > 0.1;
      const user = usersToProcess[i];
      const targetSite = user.organization === 'Dana-Farber' ? 'Dana-Farber Pharmacy' : 'Learning at Dana-Farber';
      const courseId = user.organization === 'Dana-Farber' ? courseIds.danaFarber : courseIds.external;
      
      setAttendees(prev => prev.map(a => 
        a.id === user.id 
          ? { 
              ...a, 
              enrollmentStatus: success ? 'success' : 'failed',
              enrollmentMessage: success 
                ? `Enrolled in Course ${courseId} at ${targetSite}`
                : 'API Error: Connection timeout',
              selected: false,
              inLMS: true,
              dialogEduUserId: a.dialogEduUserId || `${10000 + Math.floor(Math.random() * 9999)}`
            }
          : a
      ));
      
      setEnrollmentProgress(prev => ({ ...prev, current: i + 1 }));
    }
    
    setSavedWebinars(prev => prev.map(w => 
      w.id === currentWebinar.id 
        ? { ...w, lastEdited: new Date().toLocaleString() }
        : w
    ));
    
    setTimeout(() => setEnrollmentProgress(null), 1000);
  };

  // Start editing a user
  const startEditing = (user) => {
    setEditingUserId(user.id);
    setEditFormData({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      professionType: user.professionType,
      organization: user.organization,
      newProfession: '',
      newOrganization: ''
    });
  };

  // Cancel editing
  const cancelEditing = () => {
    setEditingUserId(null);
    setEditFormData({});
  };

  // Save editing
  const saveEditing = () => {
    // Add new profession if entered
    if (editFormData.newProfession && !professionOptions.includes(editFormData.newProfession)) {
      setProfessionOptions(prev => [...prev, editFormData.newProfession]);
      editFormData.professionType = editFormData.newProfession;
    }
    
    // Add new organization if entered
    if (editFormData.newOrganization && !organizationOptions.includes(editFormData.newOrganization)) {
      setOrganizationOptions(prev => [...prev, editFormData.newOrganization]);
      editFormData.organization = editFormData.newOrganization;
    }
    
    setAttendees(prev => prev.map(a => 
      a.id === editingUserId 
        ? { 
            ...a, 
            firstName: editFormData.firstName,
            lastName: editFormData.lastName,
            email: editFormData.email,
            professionType: editFormData.newProfession || editFormData.professionType,
            organization: editFormData.newOrganization || editFormData.organization
          }
        : a
    ));
    
    setEditingUserId(null);
    setEditFormData({});
  };

  // Update edit form field
  const updateEditForm = (field, value) => {
    setEditFormData(prev => ({ ...prev, [field]: value }));
  };

  // Sorting function
  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const sortUsers = (users) => {
    if (!sortConfig.key) return users;
    
    return [...users].sort((a, b) => {
      let aVal = a[sortConfig.key];
      let bVal = b[sortConfig.key];
      
      // Handle nested name sorting
      if (sortConfig.key === 'name') {
        aVal = `${a.firstName} ${a.lastName}`.toLowerCase();
        bVal = `${b.firstName} ${b.lastName}`.toLowerCase();
      }
      
      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = bVal.toLowerCase();
      }
      
      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  };

  // Apply filters to users
  const applyFilters = (users) => {
    return users.filter(user => {
      if (filters.profession && user.professionType !== filters.profession) return false;
      if (filters.organization && user.organization !== filters.organization) return false;
      if (filters.siteMembership && !user.siteMemberships.includes(filters.siteMembership)) return false;
      return true;
    });
  };

  // Filter history
  const filterHistory = () => {
    return savedWebinars.filter(webinar => {
      // Search by webinar ID
      if (historySearch && !webinar.id.includes(historySearch)) return false;
      
      // Date range filter
      if (historyDateFrom || historyDateTo) {
        const webinarDate = new Date(webinar.date);
        if (historyDateFrom) {
          const fromDate = new Date(historyDateFrom);
          if (webinarDate < fromDate) return false;
        }
        if (historyDateTo) {
          const toDate = new Date(historyDateTo);
          if (webinarDate > toDate) return false;
        }
      }
      
      return true;
    });
  };

  const SortHeader = ({ label, sortKey }) => (
    <th 
      className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none"
      onClick={() => handleSort(sortKey)}
    >
      <div className="flex items-center gap-1">
        {label}
        <span className="flex flex-col">
          <ChevronUp className={`w-3 h-3 -mb-1 ${sortConfig.key === sortKey && sortConfig.direction === 'asc' ? 'text-orange-500' : 'text-gray-300'}`} />
          <ChevronDown className={`w-3 h-3 ${sortConfig.key === sortKey && sortConfig.direction === 'desc' ? 'text-orange-500' : 'text-gray-300'}`} />
        </span>
      </div>
    </th>
  );

  // Login Screen
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-lg p-8 w-full max-w-md border border-gray-200">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-2 mb-4">
<img src="/logo.jpg" alt="dialogedu" className="h-10" />
            </div>
            <p className="text-gray-500">Enrollment Management Portal</p>
          </div>
          
          {!magicLinkSent ? (
            <>
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-600 mb-2">Email Address</label>
                <input
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="admin@dana-farber.org"
                  className="w-full px-4 py-3 border border-gray-300 rounded focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                />
              </div>
              <button
                onClick={handleSendMagicLink}
                className="w-full bg-orange-500 text-white py-3 rounded font-medium hover:bg-orange-600 transition-colors"
              >
                Send Magic Link
              </button>
              <p className="text-center text-sm text-gray-500 mt-4">
                We'll send a secure login link to your email
              </p>
            </>
          ) : (
            <div className="text-center py-8">
              <Loader2 className="w-12 h-12 text-orange-500 animate-spin mx-auto mb-4" />
              <p className="text-gray-600">Magic link sent! Logging you in...</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Course ID Modal
  const CourseModal = () => {
    const [localDanaFarber, setLocalDanaFarber] = useState(courseIds.danaFarber);
    const [localExternal, setLocalExternal] = useState(courseIds.external);

    const handleSubmit = () => {
      if (localDanaFarber && localExternal) {
        setCourseIds({ danaFarber: localDanaFarber, external: localExternal });
        setShowCourseModal(false);
        setTimeout(() => {
          setEnrollmentProgress({ current: 0, total: 0, type: enrollmentType });
          handleProcessEnrollmentWithIds(localDanaFarber, localExternal);
        }, 0);
      }
    };

    const handleProcessEnrollmentWithIds = async (danaFarberId, externalId) => {
      const usersToProcess = attendees.filter(a => 
        (enrollmentType === 'inLMS' ? a.inLMS : !a.inLMS) && 
        a.selected && 
        a.enrollmentStatus !== 'success'
      );
      
      setEnrollmentProgress({ current: 0, total: usersToProcess.length, type: enrollmentType });
      
      for (let i = 0; i < usersToProcess.length; i++) {
        await new Promise(r => setTimeout(r, 800));
        
        const success = Math.random() > 0.1;
        const user = usersToProcess[i];
        const targetSite = user.organization === 'Dana-Farber' ? 'Dana-Farber Pharmacy' : 'Learning at Dana-Farber';
        const courseId = user.organization === 'Dana-Farber' ? danaFarberId : externalId;
        
        setAttendees(prev => prev.map(a => 
          a.id === user.id 
            ? { 
                ...a, 
                enrollmentStatus: success ? 'success' : 'failed',
                enrollmentMessage: success 
                  ? `Enrolled in Course ${courseId} at ${targetSite}`
                  : 'API Error: Connection timeout',
                selected: false,
                inLMS: true,
                dialogEduUserId: a.dialogEduUserId || `${10000 + Math.floor(Math.random() * 9999)}`
              }
            : a
        ));
        
        setEnrollmentProgress(prev => ({ ...prev, current: i + 1 }));
      }
      
      setSavedWebinars(prev => prev.map(w => 
        w.id === currentWebinar?.id 
          ? { ...w, lastEdited: new Date().toLocaleString() }
          : w
      ));
      
      setTimeout(() => setEnrollmentProgress(null), 1000);
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md border border-gray-200">
          <h3 className="text-xl font-semibold text-gray-800 mb-2">
            {enrollmentType === 'inLMS' ? 'Enroll Users' : 'Create & Enroll Users'}
          </h3>
          <p className="text-gray-500 text-sm mb-6">
            Enter the Course ID for each site. Users will be routed based on their organization.
          </p>
          
          <div className="space-y-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">
                Dana-Farber Pharmacy Site - Course ID
              </label>
              <input
                type="text"
                defaultValue={localDanaFarber}
                onChange={(e) => setLocalDanaFarber(e.target.value)}
                placeholder="e.g., 1234"
                className="w-full px-4 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                autoFocus
              />
              <p className="text-xs text-gray-400 mt-1">For Dana-Farber employees</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">
                Learning at Dana-Farber Site - Course ID
              </label>
              <input
                type="text"
                defaultValue={localExternal}
                onChange={(e) => setLocalExternal(e.target.value)}
                placeholder="e.g., 5678"
                className="w-full px-4 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
              />
              <p className="text-xs text-gray-400 mt-1">For external organizations</p>
            </div>
          </div>
          
          <div className="flex gap-3">
            <button
              onClick={() => setShowCourseModal(false)}
              className="flex-1 px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 font-medium"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={!localDanaFarber || !localExternal}
              className="flex-1 px-4 py-2 bg-orange-500 text-white rounded hover:bg-orange-600 disabled:bg-gray-300 disabled:cursor-not-allowed font-medium"
            >
              {enrollmentType === 'inLMS' ? 'Enroll' : 'Create & Enroll'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  // Progress Overlay
  const ProgressOverlay = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-sm text-center border border-gray-200">
        <Loader2 className="w-12 h-12 text-orange-500 animate-spin mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-800 mb-2">
          {enrollmentProgress.type === 'inLMS' ? 'Enrolling Users...' : 'Creating & Enrolling Users...'}
        </h3>
        <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
          <div 
            className="bg-orange-500 h-2 rounded-full transition-all duration-300"
            style={{ width: `${enrollmentProgress.total > 0 ? (enrollmentProgress.current / enrollmentProgress.total) * 100 : 0}%` }}
          />
        </div>
        <p className="text-gray-500 text-sm">
          {enrollmentProgress.current} of {enrollmentProgress.total} completed
        </p>
      </div>
    </div>
  );

  // Sidebar Navigation
  const Sidebar = () => (
    <div className={`bg-gray-700 text-white flex flex-col transition-all duration-300 ${sidebarCollapsed ? 'w-16' : 'w-56'}`}>
      {/* Logo */}
      <div className="p-4 border-b border-gray-600">
        <div className="flex items-center gap-2">

{sidebarCollapsed 
  ? <img src="/logo.jpg" alt="dialogedu" className="h-8 w-8 object-contain" />
  : <img src="/logo.jpg" alt="dialogedu" className="h-8" />
}

        </div>
      </div>
      
      {/* Nav Items */}
      <nav className="flex-1 py-4">
        <button
          onClick={() => setCurrentView('dashboard')}
          className={`w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-600 transition-colors ${currentView === 'dashboard' ? 'bg-gray-600 border-l-4 border-orange-500' : ''}`}
        >
          <LayoutDashboard className="w-5 h-5 flex-shrink-0" />
          {!sidebarCollapsed && <span>Dashboard</span>}
        </button>
        <button
          onClick={() => setCurrentView('history')}
          className={`w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-600 transition-colors ${currentView === 'history' ? 'bg-gray-600 border-l-4 border-orange-500' : ''}`}
        >
          <History className="w-5 h-5 flex-shrink-0" />
          {!sidebarCollapsed && <span>History</span>}
        </button>
        <div className="border-t border-gray-600 my-4"></div>
        <button className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-600 transition-colors text-gray-400">
          <HelpCircle className="w-5 h-5 flex-shrink-0" />
          {!sidebarCollapsed && <span>Support</span>}
        </button>
        <button className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-600 transition-colors text-gray-400">
          <Settings className="w-5 h-5 flex-shrink-0" />
          {!sidebarCollapsed && <span>Settings</span>}
        </button>
      </nav>
      
      {/* Collapse Button */}
      <button
        onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
        className="p-4 border-t border-gray-600 hover:bg-gray-600 transition-colors"
      >
        {sidebarCollapsed ? <ChevronRight className="w-5 h-5 mx-auto" /> : <ChevronLeft className="w-5 h-5" />}
      </button>
    </div>
  );

  // Edit Row Component - Separate component for focus management
  const EditableRow = ({ user, isInLMS }) => {
    const [localData, setLocalData] = useState({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      professionType: user.professionType,
      organization: user.organization,
      newProfession: '',
      newOrganization: ''
    });
    const [showAddProfession, setShowAddProfession] = useState(false);
    const [showAddOrganization, setShowAddOrganization] = useState(false);

    const handleSave = () => {
      // Add new profession if entered
      if (localData.newProfession && !professionOptions.includes(localData.newProfession)) {
        setProfessionOptions(prev => [...prev, localData.newProfession]);
      }
      
      // Add new organization if entered
      if (localData.newOrganization && !organizationOptions.includes(localData.newOrganization)) {
        setOrganizationOptions(prev => [...prev, localData.newOrganization]);
      }
      
      setAttendees(prev => prev.map(a => 
        a.id === user.id 
          ? { 
              ...a, 
              firstName: localData.firstName,
              lastName: localData.lastName,
              email: localData.email,
              professionType: localData.newProfession || localData.professionType,
              organization: localData.newOrganization || localData.organization
            }
          : a
      ));
      
      setEditingUserId(null);
    };

    return (
      <tr className="bg-orange-50">
        <td className="px-4 py-3">
          <input
            type="checkbox"
            checked={user.selected}
            onChange={() => toggleSelect(user.id)}
            disabled={user.enrollmentStatus === 'success'}
            className="rounded border-gray-300 text-orange-500 focus:ring-orange-500"
          />
        </td>
        <td className="px-4 py-3">
          <div className="flex gap-1">
            <input
              type="text"
              defaultValue={localData.firstName}
              onChange={(e) => setLocalData(prev => ({ ...prev, firstName: e.target.value }))}
              className="w-20 px-2 py-1 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-orange-500 focus:border-orange-500 outline-none"
              placeholder="First Name"
            />
            <input
              type="text"
              defaultValue={localData.lastName}
              onChange={(e) => setLocalData(prev => ({ ...prev, lastName: e.target.value }))}
              className="w-20 px-2 py-1 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-orange-500 focus:border-orange-500 outline-none"
              placeholder="Last Name"
            />
          </div>
        </td>
        <td className="px-4 py-3">
          <input
            type="email"
            defaultValue={localData.email}
            onChange={(e) => setLocalData(prev => ({ ...prev, email: e.target.value }))}
            className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-orange-500 focus:border-orange-500 outline-none"
            placeholder="Email"
          />
        </td>
        <td className="px-4 py-3">
          <div className="space-y-1">
            <select
              defaultValue={localData.professionType}
              onChange={(e) => {
                if (e.target.value === '__add_new__') {
                  setShowAddProfession(true);
                } else {
                  setLocalData(prev => ({ ...prev, professionType: e.target.value, newProfession: '' }));
                  setShowAddProfession(false);
                }
              }}
              className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-orange-500 focus:border-orange-500 outline-none"
            >
              {professionOptions.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
              <option value="__add_new__">+ Add New...</option>
            </select>
            {showAddProfession && (
              <input
                type="text"
                defaultValue={localData.newProfession}
                onChange={(e) => setLocalData(prev => ({ ...prev, newProfession: e.target.value }))}
                className="w-full px-2 py-1 border border-orange-300 rounded text-sm focus:ring-1 focus:ring-orange-500 focus:border-orange-500 outline-none"
                placeholder="Enter new profession"
              />
            )}
          </div>
        </td>
        <td className="px-4 py-3">
          <div className="space-y-1">
            <select
              defaultValue={localData.organization}
              onChange={(e) => {
                if (e.target.value === '__add_new__') {
                  setShowAddOrganization(true);
                } else {
                  setLocalData(prev => ({ ...prev, organization: e.target.value, newOrganization: '' }));
                  setShowAddOrganization(false);
                }
              }}
              className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-orange-500 focus:border-orange-500 outline-none"
            >
              {organizationOptions.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
              <option value="__add_new__">+ Add New...</option>
            </select>
            {showAddOrganization && (
              <input
                type="text"
                defaultValue={localData.newOrganization}
                onChange={(e) => setLocalData(prev => ({ ...prev, newOrganization: e.target.value }))}
                className="w-full px-2 py-1 border border-orange-300 rounded text-sm focus:ring-1 focus:ring-orange-500 focus:border-orange-500 outline-none"
                placeholder="Enter new organization"
              />
            )}
          </div>
        </td>
        <td className="px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="w-20 bg-gray-200 rounded-full h-1.5">
              <div 
                className={`h-1.5 rounded-full ${user.participationPct >= 80 ? 'bg-green-500' : user.participationPct >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                style={{ width: `${user.participationPct}%` }}
              />
            </div>
            <span className="text-sm text-gray-600 w-10">{user.participationPct}%</span>
          </div>
        </td>
        <td className="px-4 py-3 text-sm text-gray-600 font-mono">
          {formatDuration(user.timeSpentMinutes)}
        </td>
        {isInLMS && <td className="px-4 py-3 text-sm text-gray-500 font-mono">{user.dialogEduUserId}</td>}
        {isInLMS && (
          <td className="px-4 py-3">
            {user.siteMemberships.map(site => (
              <span key={site} className="inline-block bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded">
                {site}
              </span>
            ))}
          </td>
        )}
        <td className="px-4 py-3">
          <div className="flex items-center gap-2">
            <button
              onClick={handleSave}
              className="text-green-600 hover:text-green-700 p-1"
              title="Save"
            >
              <Save className="w-4 h-4" />
            </button>
            <button
              onClick={() => setEditingUserId(null)}
              className="text-gray-400 hover:text-gray-600 p-1"
              title="Cancel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </td>
      </tr>
    );
  };

  // Regular Row Component
  const RegularRow = ({ user, isInLMS }) => (
    <tr className={`${user.selected ? 'bg-orange-50' : 'hover:bg-gray-50'} transition-colors`}>
      <td className="px-4 py-3">
        <input
          type="checkbox"
          checked={user.selected}
          onChange={() => toggleSelect(user.id)}
          disabled={user.enrollmentStatus === 'success'}
          className="rounded border-gray-300 text-orange-500 focus:ring-orange-500"
        />
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="font-medium text-gray-800">{user.firstName} {user.lastName}</span>
          {user.enrollmentStatus !== 'success' && (
            <button onClick={() => setEditingUserId(user.id)} className="text-gray-400 hover:text-orange-500">
              <Edit2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </td>
      <td className="px-4 py-3 text-gray-600 text-sm">{user.email}</td>
      <td className="px-4 py-3 text-gray-600 text-sm">{user.professionType}</td>
      <td className="px-4 py-3">
        <span className={`inline-flex px-2 py-1 rounded text-xs font-medium ${
          user.organization === 'Dana-Farber' 
            ? 'bg-orange-100 text-orange-700' 
            : 'bg-gray-100 text-gray-600'
        }`}>
          {user.organization}
        </span>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="w-20 bg-gray-200 rounded-full h-1.5">
            <div 
              className={`h-1.5 rounded-full ${user.participationPct >= 80 ? 'bg-green-500' : user.participationPct >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
              style={{ width: `${user.participationPct}%` }}
            />
          </div>
          <span className="text-sm text-gray-600 w-10">{user.participationPct}%</span>
        </div>
      </td>
      <td className="px-4 py-3 text-sm text-gray-600 font-mono">
        {formatDuration(user.timeSpentMinutes)}
      </td>
      {isInLMS && <td className="px-4 py-3 text-sm text-gray-500 font-mono">{user.dialogEduUserId}</td>}
      {isInLMS && (
        <td className="px-4 py-3">
          {user.siteMemberships.map(site => (
            <span key={site} className="inline-block bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded">
              {site}
            </span>
          ))}
        </td>
      )}
      <td className="px-4 py-3">
        {user.enrollmentStatus === 'success' && (
          <div className="flex items-center gap-1 text-green-600">
            <CheckCircle className="w-4 h-4" />
            <span className="text-xs">Enrolled</span>
          </div>
        )}
        {user.enrollmentStatus === 'failed' && (
          <div className="flex items-center gap-1 text-red-600">
            <XCircle className="w-4 h-4" />
            <span className="text-xs">Failed</span>
          </div>
        )}
        {!user.enrollmentStatus && (
          <span className="text-gray-400 text-xs">Pending</span>
        )}
      </td>
    </tr>
  );

  // Attendee Table Component
  const AttendeeTable = ({ users, isInLMS }) => {
    const filteredUsers = applyFilters(users);
    const sortedUsers = sortUsers(filteredUsers);
    const selectedCount = filteredUsers.filter(u => u.selected && u.enrollmentStatus !== 'success').length;
    const allSelected = filteredUsers.filter(u => u.enrollmentStatus !== 'success').length > 0 && 
                        filteredUsers.filter(u => u.enrollmentStatus !== 'success').every(u => u.selected);
    
    // Get unique values for filter dropdowns from all users (not just filtered)
    const allProfessions = [...new Set(users.map(u => u.professionType))];
    const allOrganizations = [...new Set(users.map(u => u.organization))];
    const allSites = [...new Set(users.flatMap(u => u.siteMemberships))];
    
    return (
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        {/* Filter Bar */}
        <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 text-sm text-gray-600">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={() => toggleSelectAll(isInLMS)}
                  className="rounded border-gray-300 text-orange-500 focus:ring-orange-500"
                />
                Select All
              </label>
              {selectedCount > 0 && (
                <span className="text-sm text-gray-500">{selectedCount} selected</span>
              )}
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center gap-1 text-sm px-3 py-1 rounded border ${showFilters ? 'bg-orange-50 border-orange-300 text-orange-600' : 'border-gray-300 text-gray-600 hover:bg-gray-50'}`}
              >
                <Filter className="w-4 h-4" />
                Filters
                {(filters.profession || filters.organization || filters.siteMembership) && (
                  <span className="bg-orange-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {[filters.profession, filters.organization, filters.siteMembership].filter(Boolean).length}
                  </span>
                )}
              </button>
            </div>
            <button
              onClick={() => handleStartEnrollment(isInLMS ? 'inLMS' : 'notInLMS')}
              disabled={selectedCount === 0}
              className="px-4 py-2 bg-orange-500 text-white rounded font-medium hover:bg-orange-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-sm flex items-center gap-2"
            >
              {isInLMS ? 'Enroll Selected' : 'Create & Enroll Selected'}
            </button>
          </div>
          
          {/* Filter Options */}
          {showFilters && (
            <div className="flex items-center gap-4 pt-3 border-t border-gray-200">
              <div className="flex items-center gap-2">
                <label className="text-xs text-gray-500">Profession:</label>
                <select
                  value={filters.profession}
                  onChange={(e) => setFilters(prev => ({ ...prev, profession: e.target.value }))}
                  className="text-sm border border-gray-300 rounded px-2 py-1 focus:ring-1 focus:ring-orange-500 focus:border-orange-500 outline-none"
                >
                  <option value="">All</option>
                  {allProfessions.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs text-gray-500">Organization:</label>
                <select
                  value={filters.organization}
                  onChange={(e) => setFilters(prev => ({ ...prev, organization: e.target.value }))}
                  className="text-sm border border-gray-300 rounded px-2 py-1 focus:ring-1 focus:ring-orange-500 focus:border-orange-500 outline-none"
                >
                  <option value="">All</option>
                  {allOrganizations.map(o => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </div>
              {isInLMS && allSites.length > 0 && (
                <div className="flex items-center gap-2">
                  <label className="text-xs text-gray-500">Site:</label>
                  <select
                    value={filters.siteMembership}
                    onChange={(e) => setFilters(prev => ({ ...prev, siteMembership: e.target.value }))}
                    className="text-sm border border-gray-300 rounded px-2 py-1 focus:ring-1 focus:ring-orange-500 focus:border-orange-500 outline-none"
                  >
                    <option value="">All</option>
                    {allSites.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              )}
              {(filters.profession || filters.organization || filters.siteMembership) && (
                <button
                  onClick={() => setFilters({ profession: '', organization: '', siteMembership: '' })}
                  className="text-xs text-orange-600 hover:text-orange-700"
                >
                  Clear Filters
                </button>
              )}
            </div>
          )}
        </div>
        
        {/* Results count */}
        {(filters.profession || filters.organization || filters.siteMembership) && (
          <div className="px-4 py-2 bg-orange-50 text-sm text-orange-700 border-b border-orange-100">
            Showing {filteredUsers.length} of {users.length} users
          </div>
        )}
        
        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 py-3 text-left w-10"></th>
                <SortHeader label="Name" sortKey="name" />
                <SortHeader label="Email" sortKey="email" />
                <SortHeader label="Profession" sortKey="professionType" />
                <SortHeader label="Organization" sortKey="organization" />
                <SortHeader label="Participation" sortKey="participationPct" />
                <SortHeader label="Duration" sortKey="timeSpentMinutes" />
                {isInLMS && <SortHeader label="LMS User ID" sortKey="dialogEduUserId" />}
                {isInLMS && <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Site Memberships</th>}
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sortedUsers.map(user => (
                editingUserId === user.id 
                  ? <EditableRow key={user.id} user={user} isInLMS={isInLMS} />
                  : <RegularRow key={user.id} user={user} isInLMS={isInLMS} />
              ))}
            </tbody>
          </table>
        </div>
        
        {sortedUsers.length === 0 && (
          <div className="px-4 py-8 text-center text-gray-500">
            No users match the current filters
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-100 flex">
      {showCourseModal && <CourseModal />}
      {enrollmentProgress && <ProgressOverlay />}
      
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Home className="w-4 h-4" />
            <ChevronRight className="w-4 h-4" />
            <span>{currentView === 'dashboard' ? 'Dashboard' : currentView === 'history' ? 'History' : 'Webinar Details'}</span>
            {currentWebinar && currentView === 'webinar-detail' && (
              <>
                <ChevronRight className="w-4 h-4" />
                <span className="text-gray-700">{currentWebinar.id}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">admin@dana-farber.org</span>
            <button 
              onClick={() => { setIsLoggedIn(false); setMagicLinkSent(false); setLoginEmail(''); }}
              className="text-gray-500 hover:text-gray-700"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-6 overflow-auto">
          {/* Dashboard View */}
          {currentView === 'dashboard' && (
            <>
              <h1 className="text-2xl font-light text-gray-700 mb-6">Fetch Webinar Data</h1>
              
              <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
                <div className="flex gap-4">
                  <div className="flex-1 relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="text"
                      value={webinarId}
                      onChange={(e) => setWebinarId(e.target.value)}
                      placeholder="Enter Zoom Webinar ID (e.g., 12345)"
                      className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                      onKeyDown={(e) => e.key === 'Enter' && handleFetchWebinar()}
                    />
                  </div>
                  <button
                    onClick={handleFetchWebinar}
                    disabled={isLoading || !webinarId.trim()}
                    className="px-6 py-3 bg-orange-500 text-white rounded font-medium hover:bg-orange-600 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
                    Fetch Data
                  </button>
                </div>
                <p className="text-sm text-gray-400 mt-3">
                  Try different IDs like 12345, 67890, 11111 to see different attendee lists
                </p>
              </div>

              {/* Recent Webinars */}
              {savedWebinars.length > 0 && (
                <>
                  <h2 className="text-lg font-medium text-gray-700 mb-4">Recent Webinars</h2>
                  <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                    {savedWebinars.slice(0, 5).map((webinar, idx) => (
                      <div
                        key={webinar.id}
                        onClick={() => handleLoadSavedWebinar(webinar)}
                        className={`px-4 py-3 hover:bg-gray-50 cursor-pointer flex items-center justify-between ${idx !== Math.min(savedWebinars.length, 5) - 1 ? 'border-b border-gray-100' : ''}`}
                      >
                        <div>
                          <p className="font-medium text-gray-800">{webinar.title}</p>
                          <p className="text-sm text-gray-500">ID: {webinar.id} • {webinar.attendeeCount} attendees</p>
                        </div>
                        <ChevronRight className="w-5 h-5 text-gray-400" />
                      </div>
                    ))}
                  </div>
                </>
              )}
            </>
          )}

          {/* History View */}
          {currentView === 'history' && (
            <>
              <h1 className="text-2xl font-light text-gray-700 mb-6">Webinar History</h1>
              
              {/* Search and Date Filter */}
              <div className="bg-white border border-gray-200 rounded-lg p-4 mb-6">
                <div className="flex flex-wrap items-end gap-4">
                  <div className="flex-1 min-w-48">
                    <label className="block text-xs text-gray-500 mb-1">Search by Webinar ID</label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        value={historySearch}
                        onChange={(e) => setHistorySearch(e.target.value)}
                        placeholder="Enter Webinar ID..."
                        className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Date From</label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="date"
                        value={historyDateFrom}
                        onChange={(e) => setHistoryDateFrom(e.target.value)}
                        className="pl-9 pr-4 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Date To</label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="date"
                        value={historyDateTo}
                        onChange={(e) => setHistoryDateTo(e.target.value)}
                        className="pl-9 pr-4 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sm"
                      />
                    </div>
                  </div>
                  {(historySearch || historyDateFrom || historyDateTo) && (
                    <button
                      onClick={() => {
                        setHistorySearch('');
                        setHistoryDateFrom('');
                        setHistoryDateTo('');
                      }}
                      className="px-4 py-2 text-sm text-orange-600 hover:text-orange-700 border border-orange-300 rounded hover:bg-orange-50"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
              
              {savedWebinars.length === 0 ? (
                <div className="bg-white border border-gray-200 rounded-lg p-12 text-center">
                  <Clock className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p className="text-gray-500">No webinars fetched yet</p>
                  <p className="text-sm text-gray-400">Go to Dashboard to fetch your first webinar</p>
                </div>
              ) : (
                <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-200">
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Webinar</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Webinar ID</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Date</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Attendees</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Avg Duration</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Last Edited</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filterHistory().map(webinar => (
                        <tr key={webinar.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 font-medium text-gray-800">{webinar.title}</td>
                          <td className="px-4 py-3 text-gray-600 font-mono text-sm">{webinar.id}</td>
                          <td className="px-4 py-3 text-gray-600 text-sm">{webinar.date}</td>
                          <td className="px-4 py-3 text-gray-600 text-sm">{webinar.attendeeCount}</td>
                          <td className="px-4 py-3 text-gray-600 text-sm font-mono">{formatAverageDuration(webinar.averageDuration)}</td>
                          <td className="px-4 py-3 text-gray-500 text-sm">{webinar.lastEdited}</td>
                          <td className="px-4 py-3">
                            <button
                              onClick={() => handleLoadSavedWebinar(webinar)}
                              className="text-orange-500 hover:text-orange-600 text-sm font-medium"
                            >
                              View
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {filterHistory().length === 0 && (
                    <div className="px-4 py-8 text-center text-gray-500">
                      No webinars match your search criteria
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* Webinar Detail View */}
          {currentView === 'webinar-detail' && currentWebinar && (
            <>
              {/* Page Title */}
              <div className="flex items-center justify-between mb-6">
                <div>
                  <button
                    onClick={() => setCurrentView('dashboard')}
                    className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-2"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back
                  </button>
                  <h1 className="text-2xl font-light text-gray-700">{currentWebinar.title}</h1>
                  <p className="text-sm text-gray-500 mt-1">
                    Webinar ID: {currentWebinar.id} • Date: {currentWebinar.date} • Duration: {currentWebinar.duration} min
                  </p>
                </div>
                <div className="flex gap-4">
                  <div className="text-center px-4 py-2 bg-white border border-gray-200 rounded">
                    <p className="text-2xl font-semibold text-green-600">{inLMSUsers.length}</p>
                    <p className="text-xs text-gray-500">In LMS</p>
                  </div>
                  <div className="text-center px-4 py-2 bg-white border border-gray-200 rounded">
                    <p className="text-2xl font-semibold text-orange-500">{notInLMSUsers.length}</p>
                    <p className="text-xs text-gray-500">Not in LMS</p>
                  </div>
                </div>
              </div>

              {/* Tabs */}
              <div className="flex border-b border-gray-200 mb-6">
                <button
                  onClick={() => { setActiveTab('inLMS'); setEditingUserId(null); }}
                  className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === 'inLMS' 
                      ? 'border-orange-500 text-orange-600' 
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" />
                    In LMS ({inLMSUsers.length})
                  </span>
                </button>
                <button
                  onClick={() => { setActiveTab('notInLMS'); setEditingUserId(null); }}
                  className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === 'notInLMS' 
                      ? 'border-orange-500 text-orange-600' 
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <UserPlus className="w-4 h-4" />
                    Not in LMS ({notInLMSUsers.length})
                  </span>
                </button>
              </div>

              {/* Active Table */}
              {activeTab === 'inLMS' && <AttendeeTable users={inLMSUsers} isInLMS={true} />}
              {activeTab === 'notInLMS' && <AttendeeTable users={notInLMSUsers} isInLMS={false} />}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
