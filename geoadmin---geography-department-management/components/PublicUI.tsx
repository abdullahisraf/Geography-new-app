
import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabaseClient';
import { Teacher, Notice, Student, Routine, GalleryItem, Profile } from '../types';

const PublicUI: React.FC<{ onOpenLogin: () => void }> = ({ onOpenLogin }) => {
  const [activeTab, setActiveTab] = useState('home');
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [admins, setAdmins] = useState<Profile[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [studentCount, setStudentCount] = useState(0);
  const [displayCount, setDisplayCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedPerson, setSelectedPerson] = useState<{ data: any, type: 'teacher' | 'student' | 'admin' } | null>(null);
  
  const [studentSearchRoll, setStudentSearchRoll] = useState('');
  const [searchingStudent, setSearchingStudent] = useState(false);
  const [searchRoll, setSearchRoll] = useState('');
  const [searchResultData, setSearchResultData] = useState<any>(null);
  const [searching, setSearching] = useState(false);

  // Looping Typing Animation State for Header
  const [typedHeader, setTypedHeader] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const headerFullText = "Geography & Environment";

  useEffect(() => {
    let timeout: any;
    
    const handleTyping = () => {
      if (!isDeleting && typedHeader.length < headerFullText.length) {
        // Typing phase
        timeout = setTimeout(() => {
          setTypedHeader(headerFullText.slice(0, typedHeader.length + 1));
        }, 150);
      } else if (!isDeleting && typedHeader.length === headerFullText.length) {
        // Pause at the end of typing
        timeout = setTimeout(() => setIsDeleting(true), 3000);
      } else if (isDeleting && typedHeader.length > 0) {
        // Deleting phase
        timeout = setTimeout(() => {
          setTypedHeader(headerFullText.slice(0, typedHeader.length - 1));
        }, 75);
      } else if (isDeleting && typedHeader.length === 0) {
        // Reset to start typing again after a small pause
        timeout = setTimeout(() => setIsDeleting(false), 500);
      }
    };

    handleTyping();
    return () => clearTimeout(timeout);
  }, [typedHeader, isDeleting]);

  const navigateTo = useCallback((tab: string) => {
    setActiveTab(tab);
    setSearchResultData(null);
    setSelectedPerson(null);
    setStudentSearchRoll('');
    setSearchRoll('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (!loading && studentCount > 0) {
      let start = 0;
      const end = studentCount;
      const duration = 1500;
      const increment = end / (duration / 16);
      const timer = setInterval(() => {
        start += increment;
        if (start >= end) {
          setDisplayCount(end);
          clearInterval(timer);
        } else {
          setDisplayCount(Math.floor(start));
        }
      }, 16);
      return () => clearInterval(timer);
    }
  }, [loading, studentCount]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [tData, aData, nData, gData, rData, sCount] = await Promise.all([
        supabase.from('teachers').select('*').order('name'),
        supabase.from('profiles').select('*').eq('role', 'admin').order('full_name'),
        supabase.from('notices').select('*').eq('is_published', true).order('created_at', { ascending: false }),
        supabase.from('gallery').select('*').order('created_at', { ascending: false }),
        supabase.from('routines').select('*, teachers(name)').order('start_time', { ascending: true }),
        supabase.from('students').select('*', { count: 'exact', head: true })
      ]);

      if (tData.data) setTeachers(tData.data);
      if (aData.data) setAdmins(aData.data);
      if (nData.data) setNotices(nData.data);
      if (gData.data) setGallery(gData.data);
      if (rData.data) setRoutines(rData.data);
      if (sCount.count !== null) setStudentCount(sCount.count);
    } catch (err) {
      console.error("Fetch Error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleStudentSearch = async () => {
    if (!studentSearchRoll) return;
    setSearchingStudent(true);
    try {
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .eq('roll_number', studentSearchRoll)
        .single();
      
      if (error || !data) alert("Student not found.");
      else setSelectedPerson({ data, type: 'student' });
    } catch (err) {
      alert("Error searching student.");
    } finally {
      setSearchingStudent(false);
    }
  };

  const handleResultSearch = async () => {
    if (!searchRoll) return;
    setSearching(true);
    try {
      const { data } = await supabase.from('results').select('*').eq('student_roll', searchRoll);
      setSearchResultData(Array.isArray(data) && data.length > 0 ? data : 'empty');
    } catch (err) {
      console.error("Search Error:", err);
    } finally {
      setSearching(false);
    }
  };

  const ProfileModal = ({ person, onClose }: { person: { data: any, type: 'teacher' | 'student' | 'admin' }, onClose: () => void }) => {
    const isTeacher = person.type === 'teacher';
    const isAdmin = person.type === 'admin';
    const d = person.data;
    const name = isAdmin ? d.full_name : d.name;
    const subtitle = isAdmin ? 'System Authority' : (isTeacher ? d.designation : 'Verified Student');
    const colorClass = isAdmin ? 'bg-slate-900' : (isTeacher ? 'bg-emerald-600' : 'bg-indigo-600');
    const iconColor = isAdmin ? 'text-slate-900' : (isTeacher ? 'text-emerald-600' : 'text-indigo-600');

    return (
      <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xl animate-in fade-in duration-300">
        <div className="bg-white rounded-[2.5rem] w-full max-w-sm overflow-hidden shadow-2xl animate-in zoom-in duration-300 relative">
          <div className={`h-24 ${colorClass} relative`}>
            <button onClick={onClose} className="absolute top-4 right-4 w-8 h-8 bg-white/20 text-white rounded-full flex items-center justify-center border border-white/20 active:scale-90 transition-all">
              <i className="fas fa-times text-xs"></i>
            </button>
            <div className="absolute -bottom-12 left-1/2 -translate-x-1/2">
              <img src={d.photo_url || `https://ui-avatars.com/api/?name=${name}&background=${isAdmin ? '0f172a' : (isTeacher ? '10b981' : '4f46e5')}&color=fff&size=512`} className="w-24 h-24 rounded-2xl object-cover border-[6px] border-white shadow-xl" />
            </div>
          </div>
          <div className="pt-14 pb-8 px-8 text-center">
            <h4 className="text-xl font-black text-slate-900 mb-1 uppercase tracking-tight">{name}</h4>
            <span className={`text-[8px] font-black ${iconColor} uppercase tracking-[0.2em] mb-6 block`}>
              {subtitle}
            </span>
            <div className="space-y-2 text-left">
              {[
                { label: isTeacher ? 'Qualification' : (isAdmin ? 'Access Level' : 'Roll Identity'), value: isTeacher ? d.degree : (isAdmin ? 'Full Administrative Access' : d.roll_number), icon: isAdmin ? 'fa-shield-halved' : (isTeacher ? 'fa-graduation-cap' : 'fa-id-card') },
                { label: 'Platform Contact', value: isAdmin ? d.email : (d.phone || 'N/A'), icon: isAdmin ? 'fa-envelope' : 'fa-phone-alt' },
                { label: isTeacher ? 'Official Email' : (isAdmin ? 'Joined' : 'Academic Session'), value: isTeacher ? d.email : (isAdmin ? new Date(d.created_at).toLocaleDateString() : d.session), icon: isTeacher ? 'fa-envelope' : 'fa-clock' }
              ].map((item, idx) => (
                <div key={idx} className="bg-slate-50 p-3 rounded-xl flex items-center gap-3 border border-slate-100/50">
                  <div className={`w-8 h-8 bg-white rounded-lg flex items-center justify-center ${iconColor} shadow-sm border border-slate-100`}>
                    <i className={`fas ${item.icon} text-[9px]`}></i>
                  </div>
                  <div>
                    <p className="text-[6px] font-black text-slate-400 uppercase tracking-widest mb-0.5">{item.label}</p>
                    <p className="text-[10px] font-bold text-slate-700 uppercase leading-none truncate max-w-[150px]">{item.value}</p>
                  </div>
                </div>
              ))}
            </div>
            <button onClick={onClose} className="mt-6 w-full bg-slate-900 text-white font-black py-3 rounded-xl uppercase text-[9px] tracking-widest shadow-lg active:scale-95 transition-all">Dismiss</button>
          </div>
        </div>
      </div>
    );
  };

  const latestNoticeTitle = notices.length > 0 ? notices[0].title : 'Welcome to the Geography & Environment Department Portal.';

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col font-sans selection:bg-emerald-100 pb-24 md:pb-0 relative overflow-x-hidden">
      {/* Topographic Background Pattern */}
      <div className="fixed inset-0 pointer-events-none opacity-[0.05] z-0" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg width='400' height='400' viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 400c100-20 150-80 200-80s100 60 200 80M0 320c100-20 150-80 200-80s100 60 200 80M0 240c100-20 150-80 200-80s100 60 200 80M0 160c100-20 150-80 200-80s100 60 200 80M0 80c100-20 150-80 200-80s100 60 200 80' stroke='%23000' fill='none' fill-rule='evenodd'/%3E%3C/svg%3E")` }}></div>
      
      {/* Mesh Gradients */}
      <div className="fixed top-0 left-0 w-full h-full pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-emerald-500/5 blur-[120px] rounded-full"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-blue-500/5 blur-[120px] rounded-full"></div>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-[100] bg-white border-b border-slate-100 px-6 py-4 shadow-sm">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-4">
            {/* Looping Typing Header Text with Blinking Cursor */}
            <div className="px-5 py-2.5 bg-slate-900 rounded-2xl flex items-center justify-center text-white text-[10px] font-black uppercase tracking-[0.2em] shadow-xl min-w-[220px] min-h-[40px]">
               {typedHeader}
               <span className="ml-1.5 w-1 h-3.5 bg-emerald-500 animate-pulse inline-block"></span>
            </div>
            <div className="hidden sm:block">
              <h1 className="text-[12px] font-black text-slate-900 uppercase">GeoPortal</h1>
              <p className="text-[8px] font-bold text-emerald-600 uppercase tracking-[0.2em]">Bhola Govt College</p>
            </div>
          </div>
          
          <button onClick={onOpenLogin} className="w-10 h-10 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-white border border-slate-100 transition-all shadow-sm">
            <i className="fas fa-user-lock text-xs"></i>
          </button>
        </div>
      </header>

      {/* Latest Notice Marquee */}
      <div className="bg-slate-900 text-white py-2.5 overflow-hidden border-b border-slate-800 relative z-[90]">
        <div className="max-w-4xl mx-auto flex items-center px-4">
          <div className="bg-rose-600 text-[8px] font-black px-3.5 py-1.5 rounded-xl mr-5 uppercase tracking-[0.2em] shadow-lg animate-pulse whitespace-nowrap z-10 flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-white rounded-full"></span> Latest
          </div>
          <div className="flex-1 marquee-container overflow-hidden">
            <div className="animate-marquee whitespace-nowrap text-[11px] font-black uppercase tracking-[0.15em] text-white/90">
              <span className="text-emerald-400">ANNOUNCEMENT:</span> {latestNoticeTitle} 
              <span className="mx-24 text-slate-600">✦</span>
              <span className="text-emerald-400">ANNOUNCEMENT:</span> {latestNoticeTitle}
            </div>
          </div>
        </div>
      </div>

      {/* Counter Box */}
      <div className="py-8 px-4">
        <div className="max-w-4xl mx-auto flex justify-center">
          <div className="bg-white/90 backdrop-blur-xl px-7 py-4 rounded-[2.5rem] border border-slate-100 flex items-center gap-6 shadow-xl shadow-slate-200/50 animate-in fade-in slide-in-from-top-4 duration-1000">
            <div className="w-11 h-11 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 shadow-inner">
              <i className="fas fa-users-viewfinder text-sm"></i>
            </div>
            <div className="flex items-center gap-2.5 leading-none">
              <span className="text-4xl font-black text-slate-900 tabular-nums tracking-tighter">{displayCount}</span>
              <span className="text-emerald-500 font-black text-2xl">+</span>
            </div>
            <div className="w-px h-8 bg-slate-100 mx-1"></div>
            <div className="text-left">
              <span className="text-[8px] font-black text-slate-400 uppercase tracking-[0.4em] block mb-1">Authenticated</span>
              <span className="text-[10px] font-black text-slate-900 uppercase tracking-widest">Student Profiles</span>
            </div>
          </div>
        </div>
      </div>

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-4 relative z-10">
        {loading ? (
          <div className="py-48 flex flex-col items-center justify-center">
            <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-6"></div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.5em] animate-pulse">Establishing Connection...</p>
          </div>
        ) : (
          <div className="animate-in fade-in duration-700">
            {activeTab === 'home' && (
              <div className="flex flex-col items-center gap-2">
                {/* Hero Banner */}
                <div className="relative w-full h-[240px] md:h-[480px] rounded-[4rem] overflow-hidden mb-10 shadow-3xl border-[8px] border-white group">
                  <img src="https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?auto=format&fit=crop&q=80&w=2000" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-[4s] ease-out" />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-900/10 to-transparent"></div>
                  <div className="absolute bottom-16 left-1/2 -translate-x-1/2 w-full text-center text-white px-6">
                    <h2 className="text-4xl md:text-8xl font-black uppercase tracking-tighter leading-none mb-4 drop-shadow-2xl">Geography</h2>
                    <p className="text-[10px] md:text-base font-bold uppercase tracking-[0.6em] text-emerald-400 opacity-90">Bhola Government College</p>
                  </div>
                </div>

                {/* Main Menu Grid */}
                <div className="w-full max-w-md flex flex-col gap-2.5 mb-14">
                  {[
                    { id: 'notices', label: 'Department Notice Board', icon: 'fa-bullhorn', color: 'bg-orange-500' },
                    { id: 'routine', label: 'Academic Routines', icon: 'fa-calendar-day', color: 'bg-blue-600' },
                    { id: 'faculty', label: 'Faculty Profiles', icon: 'fa-chalkboard-teacher', color: 'bg-emerald-600' },
                    { id: 'authority', label: 'System Authority', icon: 'fa-shield-halved', color: 'bg-slate-900' },
                    { id: 'students-info', label: 'Identity Search', icon: 'fa-id-card', color: 'bg-indigo-600' },
                    { id: 'results', label: 'Results & Transcripts', icon: 'fa-poll', color: 'bg-rose-600' },
                    { id: 'gallery', label: 'Memory Archive', icon: 'fa-images', color: 'bg-violet-600' }
                  ].map(item => (
                    <button key={item.id} onClick={() => navigateTo(item.id)} className="bg-white/90 backdrop-blur-md p-5 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-2xl hover:translate-x-2 transition-all flex items-center justify-between group active:scale-[0.98]">
                      <div className="flex items-center gap-5">
                        <div className={`w-12 h-12 ${item.color} rounded-[1.2rem] flex items-center justify-center text-white shadow-xl group-hover:rotate-6 transition-all`}>
                          <i className={`fas ${item.icon} text-lg`}></i>
                        </div>
                        <h4 className="text-[15px] font-black text-slate-800 uppercase tracking-tight">{item.label}</h4>
                      </div>
                      <i className="fas fa-arrow-right-long text-[12px] text-slate-200 mr-2 group-hover:text-emerald-500 group-hover:translate-x-1 transition-all"></i>
                    </button>
                  ))}
                </div>

                {/* Architect Section */}
                <div className="w-full max-w-[320px] bg-white p-8 rounded-[3rem] shadow-2xl border border-slate-100 flex flex-col items-center text-center relative overflow-hidden group mb-10">
                    <div className="absolute top-0 left-0 w-full h-2 bg-emerald-500 group-hover:h-full group-hover:opacity-[0.03] transition-all duration-700"></div>
                    <p className="text-[9px] font-black text-slate-300 uppercase tracking-[0.5em] mb-3">Core Developer</p>
                    <h5 className="text-[18px] font-black text-slate-900 tracking-tight uppercase mb-6">Abdullah Al Israf</h5>
                    <div className="flex items-center gap-6">
                       <a href="https://www.facebook.com/abdullahal.israf.9" target="_blank" rel="noopener noreferrer" className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center hover:bg-blue-600 hover:text-white hover:scale-110 transition-all shadow-sm">
                          <i className="fab fa-facebook-f text-xl"></i>
                       </a>
                       <div className="w-px h-8 bg-slate-100"></div>
                       <div className="w-12 h-12 bg-slate-900 text-white rounded-2xl flex items-center justify-center hover:bg-emerald-600 hover:scale-110 transition-all shadow-xl">
                          <i className="fas fa-code-branch text-sm"></i>
                       </div>
                    </div>
                </div>
              </div>
            )}

            {/* View Portals (Centered) */}
            <div className="flex flex-col items-center">
              {activeTab === 'notices' && (
                <div className="w-full max-w-2xl space-y-6 py-6">
                  <div className="flex items-center gap-4 mb-10">
                    <button onClick={() => navigateTo('home')} className="w-12 h-12 bg-white rounded-2xl border border-slate-100 flex items-center justify-center text-slate-400 shadow-md hover:text-slate-900 transition-all"><i className="fas fa-arrow-left-long"></i></button>
                    <h3 className="text-3xl font-black text-slate-900 uppercase tracking-tighter">Bulletin Board</h3>
                  </div>
                  {notices.map(n => (
                    <div key={n.id} className="bg-white/95 backdrop-blur-md p-10 rounded-[3.5rem] border border-slate-100 shadow-lg hover:shadow-2xl transition-all">
                      <span className="text-[9px] font-black text-emerald-600 mb-5 block uppercase bg-emerald-50 px-5 py-2.5 rounded-full w-max tracking-widest">{new Date(n.created_at).toLocaleDateString(undefined, { dateStyle: 'full' })}</span>
                      <h4 className="text-[22px] font-black text-slate-900 mb-5 leading-tight tracking-tight">{n.title}</h4>
                      <p className="text-slate-500 text-[16px] leading-relaxed mb-10 whitespace-pre-wrap">{n.content}</p>
                      {n.attachment_url && <a href={n.attachment_url} target="_blank" className="bg-slate-900 text-white px-10 py-4 rounded-2xl text-[12px] font-black uppercase tracking-widest hover:bg-emerald-600 transition-all shadow-2xl inline-block">Download Full Circular</a>}
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'faculty' && (
                <div className="w-full py-6">
                   <div className="flex items-center gap-4 mb-14">
                    <button onClick={() => navigateTo('home')} className="w-12 h-12 bg-white rounded-2xl border border-slate-100 flex items-center justify-center text-slate-400 shadow-md"><i className="fas fa-arrow-left-long"></i></button>
                    <h3 className="text-3xl font-black text-slate-900 uppercase tracking-tighter">Academic Faculty</h3>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 justify-center">
                    {teachers.map(t => (
                      <button key={t.id} onClick={() => setSelectedPerson({ data: t, type: 'teacher' })} className="bg-white/90 backdrop-blur-md p-7 rounded-[3rem] border border-slate-100 text-center shadow-md hover:shadow-3xl transition-all flex flex-col items-center group active:scale-95 mx-auto w-full relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-2 bg-emerald-500 opacity-0 group-hover:opacity-100 transition-all"></div>
                        <img src={t.photo_url || `https://ui-avatars.com/api/?name=${t.name}&background=10b981&color=fff`} className="w-24 h-24 rounded-[2.5rem] object-cover mb-6 shadow-2xl border-4 border-slate-50 group-hover:scale-110 transition-transform duration-700" />
                        <h4 className="text-[15px] font-black text-slate-900 leading-tight uppercase mb-1.5">{t.name}</h4>
                        <p className="text-[10px] text-emerald-600 font-black uppercase tracking-[0.2em]">{t.designation}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'authority' && (
                <div className="w-full py-6">
                   <div className="flex items-center gap-4 mb-14">
                    <button onClick={() => navigateTo('home')} className="w-12 h-12 bg-white rounded-2xl border border-slate-100 flex items-center justify-center text-slate-400 shadow-md"><i className="fas fa-arrow-left-long"></i></button>
                    <h3 className="text-3xl font-black text-slate-900 uppercase tracking-tighter">Portal Admin</h3>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 justify-center">
                    {admins.map(p => (
                      <button key={p.id} onClick={() => setSelectedPerson({ data: p, type: 'admin' })} className="bg-white/90 backdrop-blur-md p-7 rounded-[3rem] border border-slate-100 text-center shadow-md hover:shadow-3xl transition-all flex flex-col items-center group active:scale-95 mx-auto w-full relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-2 bg-slate-900 opacity-0 group-hover:opacity-100 transition-all"></div>
                        <img src={p.photo_url || `https://ui-avatars.com/api/?name=${p.full_name}&background=0f172a&color=fff`} className="w-24 h-24 rounded-[2.5rem] object-cover mb-6 shadow-2xl border-4 border-slate-50 group-hover:scale-110 transition-transform duration-700" />
                        <h4 className="text-[15px] font-black text-slate-900 leading-tight uppercase mb-1.5">{p.full_name}</h4>
                        <p className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em]">Authority</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'students-info' && (
                <div className="w-full max-w-sm py-16">
                  <div className="flex items-center gap-4 mb-12">
                    <button onClick={() => navigateTo('home')} className="w-12 h-12 bg-white rounded-2xl border border-slate-100 flex items-center justify-center text-slate-400 shadow-md hover:text-slate-900 transition-all"><i className="fas fa-arrow-left-long"></i></button>
                    <h3 className="text-3xl font-black text-slate-900 uppercase tracking-tighter">Student Find</h3>
                  </div>
                  <div className="bg-white p-12 rounded-[4rem] shadow-3xl border border-slate-100 text-center space-y-12 relative overflow-hidden">
                    <div className="absolute top-[-20px] right-[-20px] p-8 opacity-5 rotate-12"><i className="fas fa-fingerprint text-8xl"></i></div>
                    <div className="w-20 h-20 bg-indigo-50 rounded-3xl flex items-center justify-center text-indigo-600 mx-auto border border-indigo-100 shadow-inner">
                      <i className="fas fa-magnifying-glass text-3xl"></i>
                    </div>
                    <div className="flex flex-col gap-6">
                      <input type="text" placeholder="STUDENT ROLL ID" className="w-full bg-slate-50 border border-slate-100 rounded-[2rem] p-7 font-black text-center outline-none focus:border-indigo-500 transition-all text-3xl tracking-tighter shadow-inner" value={studentSearchRoll} onChange={e => setStudentSearchRoll(e.target.value)} />
                      <button onClick={handleStudentSearch} disabled={searchingStudent} className="w-full bg-slate-900 text-white font-black py-7 rounded-[2rem] uppercase text-[12px] tracking-[0.4em] shadow-3xl hover:bg-emerald-600 transition-all active:scale-95">
                        {searchingStudent ? 'PROCESSING...' : 'Fetch Identity'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'results' && (
                <div className="w-full max-w-sm py-16">
                   <div className="flex items-center gap-4 mb-12">
                    <button onClick={() => navigateTo('home')} className="w-12 h-12 bg-white rounded-2xl border border-slate-100 flex items-center justify-center text-slate-400 shadow-md hover:text-slate-900 transition-all"><i className="fas fa-arrow-left-long"></i></button>
                    <h3 className="text-3xl font-black text-slate-900 uppercase tracking-tighter">Examination</h3>
                  </div>
                  <div className="bg-white p-12 rounded-[4rem] shadow-3xl border border-slate-100 text-center space-y-12 relative overflow-hidden">
                    <div className="w-20 h-20 bg-rose-50 rounded-3xl flex items-center justify-center text-rose-500 mx-auto border border-rose-100 shadow-inner">
                      <i className="fas fa-graduation-cap text-3xl"></i>
                    </div>
                    <div className="flex flex-col gap-6">
                      <input type="text" placeholder="ENTER ROLL" className="w-full bg-slate-50 border border-slate-100 rounded-[2rem] p-7 font-black text-center outline-none focus:border-rose-500 transition-all text-3xl tracking-tighter shadow-inner" value={searchRoll} onChange={e => setSearchRoll(e.target.value)} />
                      <button onClick={handleResultSearch} disabled={searching} className="w-full bg-slate-900 text-white font-black py-7 rounded-[2rem] uppercase text-[12px] tracking-[0.4em] shadow-3xl hover:bg-emerald-600 transition-all active:scale-95">
                        {searching ? 'SEARCHING...' : 'Get Transcript'}
                      </button>
                    </div>
                  </div>

                  {searchResultData && searchResultData !== 'empty' && Array.isArray(searchResultData) && (
                    <div className="mt-14 bg-white rounded-[4rem] border border-slate-100 shadow-3xl overflow-hidden animate-in slide-in-from-top-12 w-full">
                      <div className="bg-slate-950 p-12 text-center text-white">
                        <h4 className="text-3xl font-black uppercase tracking-tight mb-2">{searchResultData[0].student_name}</h4>
                        <p className="text-emerald-400 text-[12px] font-black uppercase tracking-[0.5em]">{searchResultData[0].semester}</p>
                      </div>
                      <div className="p-10 space-y-5">
                        {searchResultData.map((res: any) => (
                          <div key={res.id} className="p-6 flex justify-between items-center bg-slate-50 rounded-[2.5rem] border border-slate-100/50 group hover:bg-white transition-all">
                            <div>
                                <p className="text-[14px] font-black text-slate-800 uppercase leading-none mb-2.5">{res.subject_name}</p>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{res.subject_code}</p>
                            </div>
                            <span className="text-3xl font-black text-slate-900 tabular-nums">{res.marks}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'routine' && (
                <div className="w-full max-w-4xl py-6">
                   <div className="flex items-center gap-4 mb-14">
                    <button onClick={() => navigateTo('home')} className="w-12 h-12 bg-white rounded-2xl border border-slate-100 flex items-center justify-center text-slate-400 shadow-md hover:text-slate-900 transition-all"><i className="fas fa-arrow-left-long"></i></button>
                    <h3 className="text-3xl font-black text-slate-900 uppercase tracking-tighter">Class Schedules</h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'].map(day => {
                      const dayRoutines = routines.filter(r => r.day === day);
                      if (dayRoutines.length === 0) return null;
                      return (
                        <div key={day} className="bg-white/95 backdrop-blur-md p-10 rounded-[3.5rem] border border-slate-100 shadow-md hover:shadow-2xl transition-all">
                          <h4 className="text-[15px] font-black text-emerald-600 uppercase tracking-[0.5em] mb-10 flex justify-between items-center">
                            {day} <i className="fas fa-hourglass-half text-[14px] opacity-20"></i>
                          </h4>
                          <div className="space-y-5">
                            {dayRoutines.map(r => (
                              <div key={r.id} className="p-6 bg-slate-50 rounded-[2.2rem] border border-slate-100 flex justify-between items-center group hover:bg-white hover:border-emerald-200 transition-all">
                                <div>
                                  <p className="text-[15px] font-black text-slate-900 uppercase leading-none mb-2.5">{r.subject}</p>
                                  <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">{r.teachers?.name}</p>
                                </div>
                                <span className="text-[12px] font-black text-emerald-600 bg-white px-5 py-2.5 rounded-2xl border border-slate-100 shadow-sm">{r.start_time.slice(0, 5)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'gallery' && (
                <div className="w-full py-6">
                   <div className="flex items-center gap-4 mb-14">
                    <button onClick={() => navigateTo('home')} className="w-12 h-12 bg-white rounded-2xl border border-slate-100 flex items-center justify-center text-slate-400 shadow-md"><i className="fas fa-arrow-left-long"></i></button>
                    <h3 className="text-3xl font-black text-slate-900 uppercase tracking-tighter">Digital Memories</h3>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                    {gallery.map(item => (
                      <div key={item.id} className="aspect-square bg-white rounded-[3rem] overflow-hidden border border-slate-100 shadow-md group relative">
                        <img src={item.media_url} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-[1.5s] ease-in-out" />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-500 flex items-end p-8">
                          <p className="text-white text-[11px] font-black uppercase tracking-[0.5em]">{item.title || 'ARCHIVE'}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Profile Modal */}
      {selectedPerson && <ProfileModal person={selectedPerson} onClose={() => setSelectedPerson(null)} />}

      {/* Footer */}
      <footer className="mt-28 bg-white py-24 px-6 border-t border-slate-100 flex flex-col items-center justify-center text-center relative z-10">
          <div className="w-20 h-1.5 bg-emerald-500 rounded-full mb-10 opacity-10"></div>
          <h4 className="text-[17px] font-black text-slate-900 uppercase tracking-[0.7em] leading-none mb-4">Geography & Environment</h4>
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.5em]">Bhola Govt College, Bangladesh</p>
          <div className="mt-10 flex gap-4 text-[10px] font-black text-slate-300 uppercase tracking-widest">
            <span>Academic</span>
            <span>•</span>
            <span>Professional</span>
            <span>•</span>
            <span>Digital</span>
          </div>
      </footer>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-3xl border-t border-slate-100 px-10 py-7 flex justify-between items-center z-[150] shadow-[0_-20px_60px_rgba(0,0,0,0.08)] md:hidden rounded-t-[2.5rem]">
        {[
          { id: 'home', icon: 'fa-house' },
          { id: 'faculty', icon: 'fa-chalkboard-teacher' },
          { id: 'notices', icon: 'fa-bullhorn' },
          { id: 'routine', icon: 'fa-calendar-day' },
          { id: 'gallery', icon: 'fa-images' }
        ].map(item => (
          <button key={item.id} onClick={() => navigateTo(item.id)} className={`relative flex flex-col items-center transition-all duration-500 ${activeTab === item.id ? 'text-emerald-600 scale-125 -translate-y-2' : 'text-slate-400 hover:text-slate-600'}`}>
            <i className={`fas ${item.icon} text-2xl`}></i>
            {activeTab === item.id && <div className="absolute -bottom-3.5 w-2.5 h-2.5 bg-emerald-600 rounded-full shadow-2xl shadow-emerald-500"></div>}
          </button>
        ))}
      </nav>
    </div>
  );
};

export default PublicUI;
