import { useEffect, useState } from 'react';
import { Globe, Lock, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { fetchMe, updateProfile } from '../../api/auth';

export default function Profile() {
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.accessToken);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!token) return;
    (async () => {
      try {
        const data = await fetchMe(token);
        const p = data.profile;
        setDisplayName(p.display_name ?? '');
        setBio(p.bio ?? '');
        setHeightCm(p.height_cm != null ? String(p.height_cm) : '');
        setWeightKg(p.weight_kg != null ? String(p.weight_kg) : '');
        setDob(p.date_of_birth ?? '');
        setGender(p.gender ?? '');
        setIsPublic(p.is_public ?? true);
      } catch {
        // silently fail — fields stay empty
      }
    })();
  }, []);

  async function handleSave() {
    setError('');
    setSuccess(false);
    setSaving(true);
    try {
      await updateProfile(token!, {
        display_name: displayName,
        bio,
        height_cm: heightCm !== '' ? Number(heightCm) : null,
        weight_kg: weightKg !== '' ? Number(weightKg) : null,
        date_of_birth: dob || null,
        gender: gender || null,
        is_public: isPublic,
      });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err.detail ?? 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  }

  const getAvatar = (seed:string|undefined): string =>{
    return `https://api.dicebear.com/10.x/avataaars/svg?accessoriesVariant=eyepatch,prescription01&clothesGraphicVariant=&eyebrowsVariant=angryNatural,default,defaultNatural,flatNatural&eyesVariant=squint,surprised,winkWacky&mouthVariant=default,grimace,serious,smile,twinkle&noseProbability=100&topVariant=dreads01,dreads02,shortCurly,shortFlat,shortRound,shortWaved,theCaesar,theCaesarAndSidePart&accessoriesColor=262e33,65c9ff,5199e4,25557c,929598,3c4f5c,b1e2ff,a7ffc4,ffdeb5,ffafb9,ffffb1,ff488e,ff5c5c,ffffff&skinColor=d08b5b,edb98a,ffdbb4,fd9841,f8d25c&seed=${seed}`
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <h1 className="text-white font-bold text-2xl">Profile</h1>

      {/* Avatar + identity */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 flex items-center gap-5">
        <div className="shrink-0">
          <div className="w-16 h-16 rounded-full overflow-hidden bg-zinc-800">
            <img src={getAvatar(user?.username)} alt="avatar" className="w-full h-full object-cover" />
          </div>
        </div>
        <div className="min-w-0">
          <p className="text-white font-semibold text-lg truncate">{user?.username}</p>
          <p className="text-zinc-500 text-sm truncate">{user?.email}</p>
        </div>
      </div>

      {/* Personal information */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl divide-y divide-zinc-800">
        <div className="px-6 py-4">
          <h2 className="text-white font-semibold text-sm">Personal information</h2>
        </div>

        <div className="px-6 py-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Display name</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="How you appear to others"
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:border-red-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Bio</label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell others about yourself..."
              rows={3}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:border-red-500 transition-colors resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Height (cm)</label>
              <input
                type="number"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                placeholder="e.g. 178"
                min={0}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:border-red-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Weight (kg)</label>
              <input
                type="number"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="e.g. 75"
                min={0}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:border-red-500 transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Date of birth</label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-red-500 transition-colors [color-scheme:dark]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-red-500 transition-colors"
              >
                <option value="" disabled>Select…</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Privacy */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl divide-y divide-zinc-800">
        <div className="px-6 py-4">
          <h2 className="text-white font-semibold text-sm">Privacy</h2>
        </div>
        <div className="px-6 py-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {isPublic
                ? <Globe size={18} className="text-zinc-400 shrink-0" />
                : <Lock size={18} className="text-zinc-400 shrink-0" />}
              <div>
                <p className="text-white text-sm font-medium">
                  {isPublic ? 'Public profile' : 'Private profile'}
                </p>
                <p className="text-zinc-500 text-xs mt-0.5">
                  {isPublic
                    ? 'Anyone can view your profile and workouts'
                    : 'Only you can see your profile'}
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsPublic((v) => !v)}
              aria-label="Toggle profile visibility"
              className={`relative shrink-0 w-11 h-6 rounded-full transition-colors ${isPublic ? 'bg-red-500' : 'bg-zinc-700'}`}
            >
              <span
                className={`absolute top-1 left-0 w-4 h-4 bg-white rounded-full shadow transition-transform ${isPublic ? 'translate-x-6' : 'translate-x-1'}`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Save */}
      <div className="flex items-center justify-end gap-4">
        {error && <p className="text-red-400 text-sm">{error}</p>}
        {success && <p className="text-emerald-400 text-sm">Saved!</p>}
        <button
          onClick={handleSave}
          disabled={saving}
          className="bg-red-500 hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-lg px-6 py-2.5 text-sm transition-colors"
        >
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>

      {/* Sign out — visible on mobile where sidebar is hidden */}
      <div className="lg:hidden bg-zinc-900 border border-zinc-800 rounded-xl">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-6 py-4 text-sm font-medium text-red-400 hover:bg-zinc-800 rounded-xl transition-colors"
        >
          <LogOut size={16} />
          Sign out
        </button>
      </div>
    </div>
  );
}
