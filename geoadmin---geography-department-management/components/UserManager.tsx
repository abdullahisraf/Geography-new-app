
import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { Profile } from '../types';

interface UserManagerProps {
  setActiveTab: (tab: string) => void;
}

const UserManager: React.FC<UserManagerProps> = ({ setActiveTab }) => {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [resetModalUser, setResetModalUser] = useState<Profile | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetting, setResetting] = useState(false);

  const fetchProfiles = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('role', { ascending: true }) // রোল অনুযায়ী সাজানো যাতে পেন্ডিং গুলো আগে থাকে
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      if (data) setProfiles(data);
    } catch (err: any) {
      console.error("Fetch error:", err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchProfiles(); }, []);

  const updateRole = async (userId: string, newRole: string) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ role: newRole })
        .eq('id', userId);
      
      if (error) throw error;
      
      alert(newRole === 'pending' ? "ইউজারকে সফলভাবে স্থগিত (Suspend) করা হয়েছে।" : `সফলভাবে ${newRole} স্ট্যাটাস আপডেট হয়েছে!`);
      fetchProfiles();
    } catch (err: any) {
      alert("আপডেট করা যায়নি: " + err.message);
    }
  };

  const deleteUser = async (userId: string) => {
    if (!confirm('আপনি কি নিশ্চিত যে এই প্রোফাইলটি মুছে ফেলতে চান? এটি মুছে ফেললে ওই ইউজার আর ড্যাশবোর্ড ব্যবহার করতে পারবেন না।')) return;
    
    setLoading(true);
    try {
      // শুধু প্রোফাইল ডিলিট করলেই সে ব্লক হয়ে যাবে (App.tsx এর নতুন লজিক অনুযায়ী)
      const { error } = await supabase
        .from('profiles')
        .delete()
        .eq('id', userId);
      
      if (error) throw error;
      
      alert("ইউজার প্রোফাইল সফলভাবে মুছে ফেলা হয়েছে!");
      await fetchProfiles();
    } catch (err: any) {
      alert("ডিলিট করতে সমস্যা হয়েছে: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetModalUser || !newPassword) return;
    setResetting(true);

    try {
      const { error } = await supabase.auth.admin.updateUserById(
        resetModalUser.id,
        { password: newPassword }
      );

      if (error) throw error;

      alert(`Password has been updated!`);
      setResetModalUser(null);
      setNewPassword('');
    } catch (err: any) {
      alert("ত্রুটি: " + err.message + "\n\nসুপাবেজ ড্যাশবোর্ড থেকে ট্রাই করুন।");
    } finally {
      setResetting(false);
    }
  };

  if (loading && profiles.length === 0) return (
    <div className="flex flex-col items-center justify-center p-20 space-y-4">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-600"></div>
      <p className="text-slate-500 font-bold animate-pulse">লোড হচ্ছে...</p>
    </div>
  );

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden relative">
      <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
        <div>
          <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">User Management</h3>
          <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-1">Pending CR & Admin Controls</p>
        </div>
        <div className="flex items-center gap-4">
          <button onClick={fetchProfiles} className="w-12 h-12 bg-white border border-slate-200 rounded-2xl flex items-center justify-center text-slate-400 hover:text-emerald-600 transition-all shadow-sm">
            <i className="fas fa-sync-alt"></i>
          </button>
          <button 
            onClick={() => setActiveTab('dashboard')} 
            className="w-12 h-12 bg-white border border-slate-200 rounded-2xl flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 hover:border-red-100 transition-all shadow-sm"
          >
            <i className="fas fa-times text-xl"></i>
          </button>
        </div>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-slate-50 text-slate-400 text-[10px] uppercase tracking-widest font-black">
            <tr>
              <th className="px-8 py-5">User Info</th>
              <th className="px-8 py-5">Role</th>
              <th className="px-8 py-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {profiles.map(p => (
              <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                <td className="px-8 py-5">
                  <div className="font-black text-slate-900">{p.full_name || 'Anonymous'}</div>
                  <div className="text-xs font-bold text-slate-500">{p.email}</div>
                </td>
                <td className="px-8 py-5">
                  <span className={`px-4 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest ${
                    p.role === 'admin' ? 'bg-purple-100 text-purple-700' :
                    p.role === 'cr' ? 'bg-emerald-100 text-emerald-700' :
                    'bg-amber-100 text-amber-700'
                  }`}>
                    {p.role}
                  </span>
                </td>
                <td className="px-8 py-5 text-right space-x-2">
                  <button onClick={() => setResetModalUser(p)} className="text-amber-600 hover:text-amber-700 p-2 font-black uppercase text-[10px] tracking-widest">
                    <i className="fas fa-key mr-1"></i> Pass
                  </button>
                  
                  {/* Approve/Role Change Logic */}
                  {p.role === 'pending' && (
                    <button onClick={() => updateRole(p.id, 'cr')} className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-[10px] font-black hover:bg-emerald-700 uppercase transition-all shadow-sm">Approve CR</button>
                  )}
                  {p.role !== 'admin' && (
                    <button onClick={() => updateRole(p.id, 'admin')} className="bg-slate-900 text-white px-4 py-2 rounded-xl text-[10px] font-black hover:bg-slate-800 uppercase transition-all shadow-sm">Make Admin</button>
                  )}
                  {p.role !== 'pending' && p.email !== 'abdullahisraf0@gmail.com' && (
                    <button onClick={() => updateRole(p.id, 'pending')} className="bg-red-50 text-red-600 border border-red-100 px-4 py-2 rounded-xl text-[10px] font-black hover:bg-red-100 uppercase transition-all shadow-sm" title="Suspend Access">
                      Suspend
                    </button>
                  )}

                  {/* Absolute Delete */}
                  {p.email !== 'abdullahisraf0@gmail.com' && (
                    <button onClick={() => deleteUser(p.id)} className="text-red-300 hover:text-red-500 p-2 transition-colors" title="Remove Profile Permanently">
                      <i className="fas fa-trash-alt"></i>
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {resetModalUser && (
        <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-xl flex items-center justify-center p-4 z-[100]">
          <div className="bg-white rounded-[3rem] w-full max-w-sm shadow-2xl overflow-hidden border border-white/20 animate-in fade-in zoom-in duration-300 relative">
            <button 
              onClick={() => setResetModalUser(null)} 
              className="absolute top-8 right-8 text-slate-400 hover:text-red-500 transition-colors"
            >
              <i className="fas fa-times text-2xl"></i>
            </button>
            <div className="p-8 border-b border-slate-50 bg-slate-50/50">
              <h3 className="text-xl font-black text-slate-900 tracking-tight">Security Update</h3>
            </div>
            <form onSubmit={handleResetPassword} className="p-8 space-y-6">
              <div className="bg-slate-50 p-4 rounded-2xl">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Target User</p>
                <p className="text-sm font-black text-slate-900">{resetModalUser.full_name}</p>
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-2">New Password</label>
                <input 
                  type="text" 
                  required 
                  placeholder="Min 6 characters" 
                  className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 outline-none focus:border-emerald-500 font-bold"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                />
              </div>
              <button disabled={resetting} className="w-full bg-slate-900 text-white font-black py-4 rounded-2xl hover:bg-slate-800 transition-all shadow-xl active:scale-95">
                {resetting ? 'Updating...' : 'Set New Password'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManager;
