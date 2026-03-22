import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Camera, CheckCircle2, Clock, AlertCircle, Users,
  MessageSquare, Utensils, ChevronRight, Loader2, ImagePlus,
  Check, Activity, Settings, LogOut, Sparkles,
  UserCircle, Shield, X, RotateCcw, Zap, Eye, EyeOff
} from 'lucide-react';

// ========================================
// 유틸리티
// ========================================
const today = () => new Date().toLocaleDateString('ko-KR');

function deriveStatus(member) {
  const todayMeals = (member.meals || []).filter(m => m.date === today());
  if (member.habitCompleted && todayMeals.length > 0) return { status: 'good', issue: '정상' };
  if (!member.habitCompleted && todayMeals.length === 0) return { status: 'danger', issue: '오늘 식단/습관 미제출' };
  if (member.habitCompleted) return { status: 'warning', issue: '식단 미제출' };
  return { status: 'warning', issue: '습관 미제출' };
}

// LocalStorage 헬퍼 (추후 Supabase로 교체 가능)
function loadLocal(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch { return fallback; }
}
function saveLocal(key, data) {
  try { localStorage.setItem(key, JSON.stringify(data)); } catch {}
}

// ========================================
// API 호출 (서버사이드 Gemini)
// ========================================
async function analyzeImage(base64, mimeType) {
  const res = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image: base64, mimeType })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || '분석 실패');
  return data;
}

async function analyzeText(foodName) {
  const res = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ foodName })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || '분석 실패');
  return data;
}

// ========================================
// 기본 데이터
// ========================================
const DEFAULT_MEMBERS = [
  { id: 'member-1', name: '김테스트', pin: '1234', role: 'member', habitCompleted: false, meals: [], adherence: 85 },
  { id: 'member-2', name: '박민수', pin: '1234', role: 'member', habitCompleted: true, meals: [{ id: 101, name: '아침 식사', calories: 420, protein: 28, carbs: 45, fat: 12, date: today(), feedback: '' }], adherence: 92 },
  { id: 'member-3', name: '이도현', pin: '1234', role: 'member', habitCompleted: false, meals: [], adherence: 45 },
  { id: 'member-4', name: '최유리', pin: '1234', role: 'member', habitCompleted: false, meals: [{ id: 102, name: '점심 식사', calories: 120, protein: 8, carbs: 15, fat: 3, date: today(), feedback: '' }], adherence: 60 },
];
const DEFAULT_COACHES = [
  { id: 'coach-1', name: '코치님', pin: '0000', role: 'coach' }
];

// ========================================
// App
// ========================================
export default function App() {
  const [user, setUser] = useState(() => loadLocal('gh-user', null));
  const [members, setMembers] = useState(() => loadLocal('gh-members', DEFAULT_MEMBERS));
  const [loading, setLoading] = useState(false);

  useEffect(() => { saveLocal('gh-members', members); }, [members]);
  useEffect(() => { saveLocal('gh-user', user); }, [user]);

  const updateMember = useCallback((id, updates) => {
    setMembers(prev => prev.map(m => {
      if (m.id !== id) return m;
      const updated = { ...m, ...updates };
      return { ...updated, ...deriveStatus(updated) };
    }));
  }, []);

  const handleLogout = () => { setUser(null); localStorage.removeItem('gh-user'); };
  const resetAll = () => { setMembers(DEFAULT_MEMBERS); setUser(null); localStorage.clear(); };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-16">
      {/* Nav */}
      <nav className="bg-emerald-600 text-white shadow-lg sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 py-3 flex justify-between items-center">
          <div className="flex items-center space-x-2.5">
            <div className="bg-white text-emerald-600 p-1.5 rounded-lg shadow-sm">
              <Utensils className="w-5 h-5" />
            </div>
            <h1 className="text-lg font-bold tracking-tight">좋은습관PT</h1>
            {user && (
              <span className="text-emerald-100 text-xs bg-emerald-700/50 px-2 py-0.5 rounded-full ml-1">{user.name}</span>
            )}
          </div>
          {user && (
            <button onClick={handleLogout} className="p-2 hover:bg-emerald-700/50 rounded-lg transition-colors" title="로그아웃">
              <LogOut className="w-5 h-5" />
            </button>
          )}
        </div>
      </nav>

      <main className="max-w-5xl mx-auto mt-5 px-4">
        {!user ? (
          <LoginScreen members={members} coaches={DEFAULT_COACHES} onLogin={setUser} />
        ) : user.role === 'member' ? (
          <MemberApp member={members.find(m => m.id === user.id)} onUpdate={(u) => updateMember(user.id, u)} />
        ) : (
          <CoachDashboard members={members} setMembers={setMembers} />
        )}
      </main>
    </div>
  );
}

// ========================================
// 로그인
// ========================================
function LoginScreen({ members, coaches, onLogin }) {
  const [tab, setTab] = useState('member');
  const [selectedId, setSelectedId] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const allUsers = tab === 'member' ? members : coaches;

  const handleSubmit = () => {
    const found = allUsers.find(u => u.id === selectedId);
    if (!found) { setError('계정을 선택해주세요'); return; }
    if (found.pin !== pin) { setError('PIN이 일치하지 않습니다'); return; }
    onLogin({ id: found.id, name: found.name, role: found.role });
  };

  return (
    <div className="max-w-sm mx-auto mt-8">
      <div className="text-center mb-8">
        <div className="inline-flex bg-emerald-100 text-emerald-600 p-4 rounded-2xl mb-4">
          <Utensils className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-bold text-slate-800 mb-1">좋은습관PT</h2>
        <p className="text-slate-500 text-sm">기록은 가볍게, 습관은 단단하게</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="flex border-b border-slate-100">
          {['member', 'coach'].map(t => (
            <button key={t} onClick={() => { setTab(t); setSelectedId(''); setPin(''); setError(''); }}
              className={`flex-1 py-3.5 text-sm font-semibold transition-colors ${tab === t ? 'text-emerald-700 border-b-2 border-emerald-600 bg-emerald-50/50' : 'text-slate-400'}`}>
              {t === 'member' ? <><UserCircle className="w-4 h-4 inline mr-1.5 -mt-0.5" />회원</> : <><Shield className="w-4 h-4 inline mr-1.5 -mt-0.5" />코치</>}
            </button>
          ))}
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wider">계정 선택</label>
            <div className="space-y-2">
              {allUsers.map(u => (
                <button key={u.id} onClick={() => { setSelectedId(u.id); setError(''); }}
                  className={`w-full text-left p-3 rounded-xl border-2 transition-all flex items-center space-x-3 ${selectedId === u.id ? 'border-emerald-500 bg-emerald-50' : 'border-slate-100 hover:border-slate-200'}`}>
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm ${selectedId === u.id ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                    {u.name.charAt(0)}
                  </div>
                  <span className={`font-semibold text-sm ${selectedId === u.id ? 'text-emerald-700' : 'text-slate-700'}`}>{u.name}</span>
                  {selectedId === u.id && <Check className="w-4 h-4 text-emerald-600 ml-auto" />}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wider">PIN 번호</label>
            <input type="password" maxLength={4} value={pin}
              onChange={e => { setPin(e.target.value.replace(/\D/g, '')); setError(''); }}
              onKeyDown={e => e.key === 'Enter' && handleSubmit()}
              placeholder="4자리 숫자"
              className="w-full px-4 py-3 border-2 border-slate-100 rounded-xl text-center text-lg tracking-[0.5em] font-bold focus:outline-none focus:border-emerald-500 transition-colors" />
          </div>

          {error && <p className="text-sm text-rose-600 bg-rose-50 px-3 py-2 rounded-lg font-medium">{error}</p>}

          <button onClick={handleSubmit} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3.5 rounded-xl transition-colors shadow-sm">
            로그인
          </button>
          <p className="text-center text-xs text-slate-400">
            데모 PIN: 회원 <span className="font-mono font-bold text-slate-500">1234</span> / 코치 <span className="font-mono font-bold text-slate-500">0000</span>
          </p>
        </div>
      </div>
    </div>
  );
}

// ========================================
// 회원 앱
// ========================================
function MemberApp({ member, onUpdate }) {
  const [uploadState, setUploadState] = useState('idle'); // idle | selected | analyzing | success
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [aiResult, setAiResult] = useState(null);
  const [error, setError] = useState('');
  const [customFood, setCustomFood] = useState('');
  const fileInputRef = useRef(null);

  if (!member) return <p className="text-center text-slate-500 mt-10">회원 정보를 찾을 수 없습니다.</p>;

  const todayMeals = member.meals.filter(m => m.date === today());

  // --- 사진 업로드 ---
  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (selectedImage) URL.revokeObjectURL(selectedImage);
      setSelectedImage(URL.createObjectURL(file));
      setSelectedFile(file);
      setUploadState('selected');
      setError('');
    }
  };

  // --- 사진 분석 (서버 Gemini) ---
  const handleAnalyzeImage = async () => {
    setUploadState('analyzing');
    setError('');
    try {
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(selectedFile);
      });
      const result = await analyzeImage(base64, selectedFile.type || 'image/jpeg');
      const meal = {
        id: Date.now(), name: result.name,
        calories: Math.round(result.calories), protein: Math.round(result.protein),
        carbs: Math.round(result.carbs), fat: Math.round(result.fat),
        feedback: result.feedback, date: today()
      };
      setAiResult(meal);
      setUploadState('success');
      onUpdate({ meals: [...member.meals, meal] });
    } catch (err) {
      setError(err.message || 'AI 분석에 실패했습니다.');
      setUploadState('selected');
    }
  };

  // --- 메뉴 이름 분석 (서버 Gemini) ---
  const handleAnalyzeText = async (foodName, emoji) => {
    setUploadState('analyzing');
    setSelectedImage(null);
    setError('');
    try {
      const result = await analyzeText(foodName);
      const meal = {
        id: Date.now(), name: result.name || foodName,
        calories: Math.round(result.calories), protein: Math.round(result.protein),
        carbs: Math.round(result.carbs), fat: Math.round(result.fat),
        feedback: result.feedback, date: today(), emoji
      };
      setAiResult(meal);
      setUploadState('success');
      onUpdate({ meals: [...member.meals, meal] });
    } catch (err) {
      setError(err.message || 'AI 분석에 실패했습니다.');
      setUploadState('idle');
    }
  };

  const toggleHabit = () => onUpdate({ habitCompleted: !member.habitCompleted });

  const resetUpload = () => {
    if (selectedImage) URL.revokeObjectURL(selectedImage);
    setUploadState('idle');
    setSelectedImage(null);
    setSelectedFile(null);
    setAiResult(null);
    setError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="max-w-md mx-auto space-y-5">
      {/* 인사말 */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <h2 className="text-2xl font-bold text-slate-800 mb-1">안녕하세요, {member.name}님!</h2>
        <p className="text-slate-500 text-sm">오늘도 기록은 가볍게, 습관은 단단하게.</p>
      </div>

      {/* 습관 체크인 */}
      <div className="bg-gradient-to-br from-emerald-50 to-teal-50 p-6 rounded-2xl border border-emerald-100 shadow-sm relative overflow-hidden">
        <div className="absolute -top-4 -right-4 opacity-10">
          <CheckCircle2 className="w-32 h-32 text-emerald-600" />
        </div>
        <div className="relative z-10">
          <span className="inline-block px-3 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-full mb-3">이번 주 미션</span>
          <h3 className="text-lg font-bold text-slate-800 mb-2">매 식사마다 손바닥 크기의 단백질 섭취</h3>
          <p className="text-sm text-slate-600 mb-5">오늘 하루, 이 습관을 지키셨나요?</p>

          {member.habitCompleted ? (
            <div className="bg-emerald-600 text-white rounded-xl p-4 flex items-center justify-between shadow-sm">
              <div className="flex items-center space-x-3">
                <div className="bg-white/20 p-1.5 rounded-full"><Check className="w-5 h-5" /></div>
                <span className="font-semibold">오늘의 습관 완료! (+1점)</span>
              </div>
              <button onClick={toggleHabit} className="text-emerald-100 hover:text-white text-sm underline">취소</button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <button onClick={toggleHabit} className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3.5 rounded-xl transition-colors shadow-sm">
                네, 실천했어요!
              </button>
              <button className="bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 font-semibold py-3.5 rounded-xl transition-colors">
                아직이요
              </button>
            </div>
          )}
        </div>
      </div>

      {/* AI 식단 분석 */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-800 flex items-center">
            <Camera className="w-5 h-5 mr-2 text-emerald-600" />AI 식단 기록
          </h3>
          <span className="text-xs font-medium text-slate-400 bg-slate-100 px-2 py-1 rounded flex items-center">
            <Sparkles className="w-3 h-3 mr-1" />Gemini AI
          </span>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-700 font-medium">{error}</div>
        )}

        {/* === IDLE: 업로드 + 메뉴 선택 === */}
        {uploadState === 'idle' && (
          <div className="space-y-4">
            {/* 사진 업로드 */}
            <label className="w-full border-2 border-dashed border-slate-300 rounded-xl p-8 flex flex-col items-center justify-center text-slate-500 hover:bg-slate-50 hover:border-emerald-400 hover:text-emerald-600 transition-all cursor-pointer block">
              <ImagePlus className="w-10 h-10 mb-3 text-slate-300" />
              <p className="font-semibold text-sm mb-0.5">식사 사진 촬영 / 업로드</p>
              <p className="text-xs text-slate-400">탭하여 카메라 또는 갤러리 열기</p>
              <input type="file" accept="image/*" capture="environment" className="hidden" ref={fileInputRef} onChange={handleImageSelect} />
            </label>

            {/* 메뉴 선택 */}
            <div>
              <p className="text-xs font-semibold text-slate-500 mb-2.5 flex items-center">
                <Zap className="w-3 h-3 mr-1 text-emerald-500" />또는 메뉴를 선택하세요
              </p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { name: '비빔밥', emoji: '🍚' }, { name: '닭가슴살 샐러드', emoji: '🥗' },
                  { name: '김치찌개 + 밥', emoji: '🍲' }, { name: '제육볶음 정식', emoji: '🥘' },
                  { name: '프로틴 쉐이크', emoji: '🥤' }, { name: '삼겹살 구이', emoji: '🥩' },
                ].map(food => (
                  <button key={food.name} onClick={() => handleAnalyzeText(food.name, food.emoji)}
                    className="flex items-center space-x-2.5 p-3 bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 rounded-xl transition-all text-left">
                    <span className="text-xl">{food.emoji}</span>
                    <span className="text-sm font-semibold text-slate-700">{food.name}</span>
                  </button>
                ))}
              </div>
              {/* 직접 입력 */}
              <div className="flex mt-3 gap-2">
                <input type="text" value={customFood}
                  onChange={e => setCustomFood(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && customFood.trim()) { handleAnalyzeText(customFood.trim(), '🍽️'); setCustomFood(''); } }}
                  placeholder="직접 입력 (예: 된장찌개)"
                  className="flex-1 px-3.5 py-2.5 border-2 border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-400 transition-colors" />
                <button onClick={() => { if (customFood.trim()) { handleAnalyzeText(customFood.trim(), '🍽️'); setCustomFood(''); } }}
                  disabled={!customFood.trim()}
                  className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white rounded-xl text-sm font-semibold transition-colors shrink-0">
                  분석
                </button>
              </div>
            </div>
          </div>
        )}

        {/* === SELECTED: 사진 미리보기 === */}
        {uploadState === 'selected' && selectedImage && (
          <div className="w-full rounded-xl overflow-hidden border border-slate-200">
            <div className="h-48 relative">
              <img src={selectedImage} alt="음식 사진" className="w-full h-full object-cover" />
              <button onClick={resetUpload} className="absolute top-3 right-3 bg-black/40 hover:bg-black/60 text-white p-1.5 rounded-lg backdrop-blur-sm">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-50">
              <button onClick={handleAnalyzeImage} className="w-full bg-slate-800 hover:bg-slate-900 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center">
                <Zap className="w-4 h-4 mr-2" />AI 분석 시작
              </button>
            </div>
          </div>
        )}

        {/* === ANALYZING === */}
        {uploadState === 'analyzing' && (
          <div className="w-full border border-emerald-100 bg-emerald-50/50 rounded-xl p-10 flex flex-col items-center justify-center text-emerald-700">
            <Loader2 className="w-10 h-10 mb-4 animate-spin" />
            <p className="font-semibold">AI가 영양소를 분석하고 있습니다...</p>
          </div>
        )}

        {/* === SUCCESS: 결과 === */}
        {uploadState === 'success' && aiResult && (
          <div className="w-full rounded-xl border border-slate-100 overflow-hidden shadow-sm">
            {selectedImage ? (
              <div className="h-40 relative">
                <img src={selectedImage} alt="분석 완료" className="w-full h-full object-cover" />
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4 pt-12">
                  <span className="text-white font-bold text-lg">{aiResult.name}</span>
                </div>
              </div>
            ) : (
              <div className="h-28 bg-gradient-to-br from-emerald-50 to-teal-50 flex items-center justify-center">
                <span className="text-4xl mr-3">{aiResult.emoji || '🍽️'}</span>
                <span className="font-bold text-xl text-slate-800">{aiResult.name}</span>
              </div>
            )}
            <div className="p-5 bg-white">
              <div className="grid grid-cols-4 gap-2 border-b border-slate-100 pb-4 mb-4">
                {[
                  { label: 'Kcal', val: aiResult.calories, color: 'text-slate-800' },
                  { label: '단백질', val: `${aiResult.protein}g`, color: 'text-blue-600' },
                  { label: '탄수화물', val: `${aiResult.carbs}g`, color: 'text-orange-500' },
                  { label: '지방', val: `${aiResult.fat}g`, color: 'text-red-500' },
                ].map(n => (
                  <div key={n.label} className="text-center">
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold mb-1">{n.label}</p>
                    <p className={`font-bold ${n.color}`}>{n.val}</p>
                  </div>
                ))}
              </div>
              {aiResult.feedback && (
                <div className="bg-emerald-50/80 p-4 rounded-xl flex items-start space-x-3 mb-4 border border-emerald-100/50">
                  <div className="mt-0.5 bg-emerald-100 text-emerald-600 p-1 rounded-full shrink-0"><CheckCircle2 className="w-4 h-4" /></div>
                  <p className="text-sm text-emerald-800 leading-relaxed font-medium">{aiResult.feedback}</p>
                </div>
              )}
              <button onClick={resetUpload} className="w-full border border-slate-200 text-slate-600 font-semibold py-2.5 rounded-xl hover:bg-slate-50 transition-colors text-sm">
                다른 식단 추가하기
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 오늘의 기록 */}
      {todayMeals.length > 0 && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center">
            <Activity className="w-4 h-4 mr-2 text-slate-400" />오늘의 기록 ({todayMeals.length}끼)
          </h3>
          <div className="space-y-2.5">
            {todayMeals.map((meal, idx) => (
              <div key={idx} className="flex justify-between items-center bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                <div>
                  <span className="text-sm font-semibold text-slate-700">
                    {meal.emoji && <span className="mr-1.5">{meal.emoji}</span>}{meal.name}
                  </span>
                  <div className="flex space-x-3 mt-1">
                    <span className="text-[11px] text-blue-600 font-medium">P {meal.protein}g</span>
                    <span className="text-[11px] text-orange-500 font-medium">C {meal.carbs}g</span>
                    <span className="text-[11px] text-red-400 font-medium">F {meal.fat}g</span>
                  </div>
                </div>
                <span className="text-sm font-bold text-slate-600">{meal.calories} kcal</span>
              </div>
            ))}
            <div className="flex justify-between items-center pt-2 border-t border-slate-100 mt-2">
              <span className="text-sm font-bold text-slate-500">합계</span>
              <span className="text-sm font-bold text-emerald-600">{todayMeals.reduce((s, m) => s + (m.calories || 0), 0)} kcal</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ========================================
// 코치 대시보드
// ========================================
function CoachDashboard({ members, setMembers }) {
  const [toast, setToast] = useState(null);
  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2500); };

  const enriched = members.map(m => ({ ...m, ...deriveStatus(m) }));
  const redFlags = enriched.filter(m => m.status === 'danger');
  const goodMembers = enriched.filter(m => m.status === 'good');

  const clearFlag = (id) => {
    setMembers(prev => prev.map(m => m.id === id ? { ...m, status: 'good', issue: '코치 확인 완료' } : m));
    showToast('확인 완료 처리됨');
  };

  return (
    <div className="space-y-5 pb-10 relative">
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-slate-800 text-white px-5 py-3 rounded-xl shadow-lg text-sm font-medium">{toast}</div>
      )}

      {/* 상단 지표 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center space-x-4">
          <div className="bg-blue-50 p-3.5 rounded-2xl text-blue-600"><Users className="w-6 h-6" /></div>
          <div>
            <p className="text-xs font-semibold text-slate-500 mb-0.5">총 관리 회원</p>
            <div className="flex items-baseline space-x-2">
              <p className="text-2xl font-bold text-slate-800">{members.length}명</p>
              <span className="text-xs text-emerald-500 font-medium">안정 {goodMembers.length}명</span>
            </div>
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-rose-100 flex items-center space-x-4 relative overflow-hidden">
          <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-rose-500"></div>
          <div className="bg-rose-50 p-3.5 rounded-2xl text-rose-600"><AlertCircle className="w-6 h-6" /></div>
          <div>
            <p className="text-xs font-semibold text-slate-500 mb-0.5">오늘 집중 케어</p>
            <div className="flex items-baseline space-x-2">
              <p className="text-2xl font-bold text-rose-600">{redFlags.length}명</p>
              <span className="text-xs text-slate-400 font-medium">나머지 AI 전담</span>
            </div>
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center space-x-4">
          <div className="bg-emerald-50 p-3.5 rounded-2xl text-emerald-600"><Clock className="w-6 h-6" /></div>
          <div>
            <p className="text-xs font-semibold text-slate-500 mb-0.5">이번 주 절감 시간</p>
            <p className="text-2xl font-bold text-slate-800">18.5<span className="text-base text-slate-500 font-medium ml-0.5">시간</span></p>
          </div>
        </div>
      </div>

      {/* 레드플래그 */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-col md:flex-row md:justify-between md:items-center bg-slate-50/50">
          <div>
            <h3 className="text-lg font-bold text-slate-800 flex items-center"><AlertCircle className="w-5 h-5 mr-2 text-rose-500" />일일 모니터링</h3>
            <p className="text-sm text-slate-500 mt-0.5">문제 감지 회원입니다. 1:1 메시지로 코칭해주세요.</p>
          </div>
          {redFlags.length > 0 && (
            <span className="mt-2 md:mt-0 inline-flex items-center px-3 py-1 bg-rose-100 text-rose-700 text-sm font-bold rounded-full">조치 필요 {redFlags.length}건</span>
          )}
        </div>
        <div className="divide-y divide-slate-100">
          {redFlags.length === 0 ? (
            <div className="p-10 text-center flex flex-col items-center">
              <div className="w-14 h-14 bg-emerald-50 rounded-full flex items-center justify-center mb-3"><CheckCircle2 className="w-7 h-7 text-emerald-500" /></div>
              <p className="font-bold text-slate-700 text-lg">모든 회원이 잘 하고 있습니다!</p>
              <p className="text-slate-500 mt-1 text-sm">오늘 추가 연락할 회원이 없습니다.</p>
            </div>
          ) : redFlags.map(m => (
            <div key={m.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between hover:bg-slate-50/50 transition-colors">
              <div className="flex items-start space-x-3 mb-3 md:mb-0">
                <div className="w-11 h-11 bg-rose-100 text-rose-700 rounded-full flex items-center justify-center font-bold text-base shrink-0">{m.name.charAt(0)}</div>
                <div>
                  <h4 className="font-bold text-slate-800 flex items-center flex-wrap gap-2">
                    {m.name} 회원
                    <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded font-medium">실천율 {m.adherence}%</span>
                  </h4>
                  <p className="text-sm text-rose-600 font-medium mt-1 bg-rose-50 inline-block px-2 py-0.5 rounded border border-rose-100">{m.issue}</p>
                </div>
              </div>
              <div className="flex space-x-2">
                <button onClick={() => clearFlag(m.id)} className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors shadow-sm">확인 완료</button>
                <button onClick={() => showToast(`${m.name} 회원에게 카톡 전송 (연동 예정)`)}
                  className="px-4 py-2 bg-slate-800 text-white rounded-xl text-sm font-semibold flex items-center hover:bg-slate-900 transition-colors shadow-sm">
                  <MessageSquare className="w-4 h-4 mr-1.5" />카톡
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 전체 회원 현황 */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
          <h3 className="text-lg font-bold text-slate-800">전체 회원 현황</h3>
          <button className="text-emerald-600 text-sm font-semibold flex items-center hover:text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg transition-colors">
            주간 리포트 <ChevronRight className="w-4 h-4 ml-0.5" />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-6 py-3.5">회원명</th>
                <th className="px-6 py-3.5">오늘 식단/습관</th>
                <th className="px-6 py-3.5">실천율</th>
                <th className="px-6 py-3.5">상태</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {enriched.map(m => {
                const tm = m.meals.filter(ml => ml.date === today());
                return (
                  <tr key={m.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-3.5 font-bold text-slate-800">{m.name}</td>
                    <td className="px-6 py-3.5">
                      <span className={`text-xs font-semibold block ${tm.length > 0 ? 'text-emerald-600' : 'text-slate-400'}`}>
                        식단: {tm.length > 0 ? `${tm.length}회 (${tm.reduce((s, ml) => s + ml.calories, 0)} kcal)` : '미기록'}
                      </span>
                      <span className={`text-xs font-semibold ${m.habitCompleted ? 'text-blue-600' : 'text-slate-400'}`}>
                        습관: {m.habitCompleted ? '완료' : '미완료'}
                      </span>
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="flex items-center">
                        <div className="w-14 h-2 bg-slate-100 rounded-full mr-2.5 overflow-hidden">
                          <div className={`h-full rounded-full ${m.adherence >= 80 ? 'bg-emerald-500' : m.adherence >= 50 ? 'bg-amber-400' : 'bg-rose-500'}`}
                            style={{ width: `${m.adherence}%` }} />
                        </div>
                        <span className="font-semibold text-slate-700 text-xs">{m.adherence}%</span>
                      </div>
                    </td>
                    <td className="px-6 py-3.5">
                      {m.status === 'good' && <span className="inline-flex items-center px-2.5 py-1 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-md border border-emerald-100">AI 전담</span>}
                      {m.status === 'warning' && <span className="inline-flex items-center px-2.5 py-1 bg-amber-50 text-amber-700 text-xs font-bold rounded-md border border-amber-100">관찰</span>}
                      {m.status === 'danger' && <span className="inline-flex items-center px-2.5 py-1 bg-rose-50 text-rose-700 text-xs font-bold rounded-md border border-rose-100">코치 개입</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
