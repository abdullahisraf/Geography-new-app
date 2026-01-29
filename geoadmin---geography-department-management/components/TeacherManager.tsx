
import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { Teacher } from '../types';

interface TeacherManagerProps {
  role: string;
  setActiveTab: (tab: string) => void;
}

const TeacherManager: React.FC<TeacherManagerProps> = ({ role, setActiveTab }) => {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    designation: '',
    department: 'Geography and Environment',
    degree: '',
    email: '',
    phone: '',
    bio: '',
    photo: null as File | null
  });

  const fetchTeachers = async () => {
    try {
      const { data, error } = await supabase.from('teachers').select('*').order('name');
      if (error) throw error;
      setTeachers(data || []);
    } catch (err: any) {
      console.error("Fetch Teachers Error:", err.message);
    }
  };

  useEffect(() => { fetchTeachers(); }, []);

  const handleUpload = async (file: File) => {
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `teachers/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const { error: uploadError } = await supabase.storage.from('department-assets').upload(fileName, file);
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from('department-assets').getPublicUrl(fileName);
      return data.publicUrl;
    } catch (err: any) {
      console.error("Upload Error:", err);
      return null;
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setFormData({
      name: '',
      designation: '',
      department: 'Geography and Environment',
      degree: '',
      email: '',
      phone: '',
      bio: '',
      photo: null
    });
  };

  const openEditModal = (teacher: Teacher) => {
    setEditingId(teacher.id);
    setFormData({
      name: teacher.name,
      designation: teacher.designation,
      department: teacher.department,
      degree: teacher.degree || '',
      email: teacher.email || '',
      phone: teacher.phone || '',
      bio: teacher.bio || '',
      photo: null
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.designation) {
      alert("নাম এবং পদবী অবশ্যই দিতে হবে।");
      return;
    }
    
    setLoading(true);
    try {
      let photo_url = '';
      if (formData.photo) {
        const uploadedUrl = await handleUpload(formData.photo);
        if (uploadedUrl) photo_url = uploadedUrl;
      }

      const payload: any = {
        name: formData.name.trim(),
        designation: formData.designation.trim(),
        department: formData.department.trim(),
        degree: formData.degree.trim() || null,
        email: formData.email.trim() || null,
        phone: formData.phone.trim() || null,
        bio: formData.bio.trim() || null,
      };

      if (photo_url) payload.photo_url = photo_url;

      if (editingId) {
        const { error } = await supabase.from('teachers').update(payload).eq('id', editingId);
        if (error) throw error;
        alert("টিচারের তথ্য সফলভাবে আপডেট হয়েছে!");
      } else {
        const { error } = await supabase.from('teachers').insert([payload]);
        if (error) throw error;
        alert("নতুন টিচার সফলভাবে যোগ করা হয়েছে!");
      }

      handleCloseModal();
      await fetchTeachers();
    } catch (error: any) {
      console.error("Database Submit Error:", error);
      if (error.code === 'PGRST204') {
        alert("ত্রুটি: ডাটাবেসে কলাম (Column) খুঁজে পাওয়া যাচ্ছে না। অনুগ্রহ করে আমি যে SQL কোডটি দিয়েছি তা সুপাবেজ SQL Editor এ রান করুন।");
      } else {
        alert("সেভ করতে সমস্যা হয়েছে: " + (error.message || "Unknown error"));
      }
    } finally {
      setLoading(false);
    }
  };

  const deleteTeacher = async (id: string) => {
    if (!confirm('আপনি কি এই টিচার প্রোফাইলটি ডিলিট করতে চান?')) return;
    try {
      const { error } = await supabase.from('teachers').delete().eq('id', id);
      if (error) throw error;
      await fetchTeachers();
    } catch (err: any) {
      alert("ডিলিট করতে সমস্যা হয়েছে: " + err.message);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex justify-between items-center bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm">
        <div>
          <h3 className="text-xl font-black text-slate-800 tracking-tight">Faculty Profiles</h3>
          <p className="text-[10px] text-emerald-600 font-bold uppercase tracking-widest mt-1">Teaching Staff Management</p>
        </div>
        <div className="flex gap-4">
          <button onClick={() => setIsModalOpen(true)} className="bg-slate-900 text-white px-5 py-2.5 rounded-xl font-bold shadow-lg flex items-center gap-2 hover:bg-emerald-600 transition-all">
            <i className="fas fa-plus"></i> Add Teacher
          </button>
          <button 
            onClick={() => setActiveTab('dashboard')} 
            className="w-12 h-12 bg-white border-2 border-red-100 rounded-2xl flex items-center justify-center text-red-500 hover:bg-red-500 hover:text-white transition-all shadow-sm"
          >
            <i className="fas fa-times text-xl"></i>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {teachers.map(t => (
          <div key={t.id} className="bg-white rounded-[2.5rem] border border-slate-100 p-8 text-center shadow-sm relative group hover:shadow-xl transition-all">
            <img 
              src={t.photo_url || `https://ui-avatars.com/api/?name=${t.name}&background=10b981&color=fff`} 
              className="w-24 h-24 rounded-[2rem] object-cover mx-auto mb-4 shadow-md border-2 border-slate-50" 
              alt={t.name}
            />
            <h4 className="font-black text-lg text-slate-900 leading-tight">{t.name}</h4>
            <p className="text-[10px] text-emerald-600 font-black uppercase tracking-widest mt-1">{t.designation}</p>
            <div className="mt-4 pt-4 border-t border-slate-50 space-y-1">
              <p className="text-xs font-bold text-slate-500">{t.degree || 'Faculty Member'}</p>
              {t.email && <p className="text-[10px] text-slate-400 font-medium">{t.email}</p>}
              {t.phone && <p className="text-[10px] text-slate-400 font-bold">{t.phone}</p>}
            </div>
            {(role === 'admin' || role === 'cr') && (
              <div className="absolute top-6 right-6 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-all">
                <button onClick={() => openEditModal(t)} className="w-8 h-8 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center hover:bg-emerald-600 hover:text-white transition-all shadow-sm">
                  <i className="fas fa-pencil-alt text-xs"></i>
                </button>
                <button onClick={() => deleteTeacher(t.id)} className="w-8 h-8 bg-red-50 text-red-500 rounded-full flex items-center justify-center hover:bg-red-500 hover:text-white transition-all shadow-sm">
                  <i className="fas fa-trash text-xs"></i>
                </button>
              </div>
            )}
          </div>
        ))}
        {teachers.length === 0 && (
          <div className="col-span-full py-20 text-center bg-white rounded-[3rem] border border-dashed border-slate-200">
             <i className="fas fa-user-tie text-5xl text-slate-200 mb-4"></i>
             <p className="text-slate-400 font-bold">কোন টিচারের তথ্য পাওয়া যায়নি।</p>
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/95 backdrop-blur-xl flex items-center justify-center p-4 z-[100] overflow-y-auto">
          {/* এই ক্রস বাটনটি এখন অনেক বড় এবং উপরে স্পষ্ট দেখা যাবে */}
          <button 
            onClick={handleCloseModal} 
            className="fixed top-6 right-6 w-14 h-14 bg-red-600 text-white rounded-full flex items-center justify-center shadow-2xl border-4 border-white z-[110] hover:scale-110 active:scale-90 transition-all"
            title="বন্ধ করুন"
          >
            <i className="fas fa-times text-2xl"></i>
          </button>

          <div className="bg-white rounded-[3rem] w-full max-w-xl p-10 shadow-2xl my-8 relative animate-in zoom-in duration-300">
            <h3 className="text-2xl font-black mb-8 text-slate-900 tracking-tight">{editingId ? 'Update Faculty Info' : 'Add New Teacher'}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase ml-2">Full Name *</label>
                <input required placeholder="Teacher's Name" className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 font-bold outline-none focus:border-emerald-500" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase ml-2">Designation *</label>
                  <input required placeholder="e.g. Professor" className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 font-bold outline-none focus:border-emerald-500" value={formData.designation} onChange={e => setFormData({...formData, designation: e.target.value})} />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase ml-2">Degree</label>
                  <input placeholder="e.g. PhD, MSc" className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 font-bold outline-none focus:border-emerald-500" value={formData.degree} onChange={e => setFormData({...formData, degree: e.target.value})} />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase ml-2">Department</label>
                <input required placeholder="Department Name" className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 font-bold outline-none focus:border-emerald-500" value={formData.department} onChange={e => setFormData({...formData, department: e.target.value})} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase ml-2">Email</label>
                  <input type="email" placeholder="Email Address" className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 font-bold outline-none focus:border-emerald-500" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase ml-2">Phone</label>
                  <input placeholder="Phone Number" className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 font-bold outline-none focus:border-emerald-500" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
                </div>
              </div>
              <div className="bg-slate-50 p-6 rounded-2xl border border-dashed border-slate-200">
                <label className="text-[10px] font-black uppercase text-slate-400 block mb-2">Teacher Photo</label>
                <input type="file" accept="image/*" onChange={e => setFormData({...formData, photo: e.target.files?.[0] || null})} className="text-xs" />
              </div>
              <button disabled={loading} className="w-full bg-emerald-600 text-white font-black py-5 rounded-[1.5rem] shadow-xl active:scale-95 transition-all uppercase tracking-widest text-sm">
                {loading ? 'Processing...' : (editingId ? 'Update Profile' : 'Confirm & Save Teacher')}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherManager;
