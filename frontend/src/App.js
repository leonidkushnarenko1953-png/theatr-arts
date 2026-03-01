import { useState, useEffect, createContext, useContext } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { Toaster, toast } from "sonner";
import { Music, BookOpen, Globe, Clapperboard, Palette, LogOut, Plus, Sparkles, ArrowLeft, Trash2, Save, Loader2, Mic, Wand, Volume2 } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Auth Context
const AuthContext = createContext(null);

const useAuth = () => useContext(AuthContext);

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;
      fetchUser();
    } else {
      setLoading(false);
    }
  }, [token]);

  const fetchUser = async () => {
    try {
      const res = await axios.get(`${API}/auth/me`);
      setUser(res.data);
    } catch (e) {
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    const res = await axios.post(`${API}/auth/login`, { email, password });
    localStorage.setItem("token", res.data.token);
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data;
  };

  const register = async (email, password, name) => {
    const res = await axios.post(`${API}/auth/register`, { email, password, name });
    localStorage.setItem("token", res.data.token);
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
    delete axios.defaults.headers.common["Authorization"];
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

// Protected Route
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/auth" replace />;
  return children;
};

// Loading Screen
const LoadingScreen = () => (
  <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
    <Loader2 className="w-8 h-8 text-[#D4AF37] animate-spin" />
  </div>
);

// Category Icons
const categoryIcons = {
  music: Music,
  literature: BookOpen,
  mythology: Globe,
  directing: Clapperboard,
  costumes: Palette,
  vocal: Mic,
  conducting: Wand,
  acoustics: Volume2,
};

const categoryImages = {
  music: "https://images.unsplash.com/photo-1680594517393-45fc17e31743?w=800&q=80",
  literature: "https://images.unsplash.com/photo-1735893066935-2b7995bab10d?w=800&q=80",
  mythology: "https://images.unsplash.com/photo-1718587681557-08ebcdac0efe?w=800&q=80",
  directing: "https://images.unsplash.com/photo-1744966912086-b9eb89afbf79?w=800&q=80",
  costumes: "https://images.unsplash.com/photo-1700547949736-024ad8cb56cd?w=800&q=80",
  vocal: "https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=800&q=80",
  conducting: "https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=800&q=80",
  acoustics: "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=800&q=80",
};

// Auth Page
const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await register(email, password, name);
      }
      toast.success(isLogin ? "Добро пожаловать!" : "Регистрация успешна!");
      navigate("/");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Ошибка");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex" data-testid="auth-page">
      {/* Left side - Image */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1524629802380-04f8ec63f471?w=1200&q=80"
          alt="Theater"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0a] via-transparent to-transparent" />
        <div className="absolute inset-0 bg-[#D4AF37]/10" />
        <div className="relative z-10 flex flex-col justify-end p-16">
          <h1 className="text-5xl font-bold text-white mb-4" style={{ fontFamily: 'Playfair Display, serif' }}>
            Theatrum<br />Laboratorium
          </h1>
          <p className="text-white/70 text-lg max-w-md">
            Экспериментальная лаборатория театрального искусства
          </p>
        </div>
      </div>

      {/* Right side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-[#0a0a0a]">
        <div className="w-full max-w-md animate-fade-in-up">
          <div className="lg:hidden mb-12">
            <h1 className="text-3xl font-bold text-white mb-2" style={{ fontFamily: 'Playfair Display, serif' }}>
              Theatrum Laboratorium
            </h1>
            <p className="text-[#a1a1aa]">Экспериментальная лаборатория</p>
          </div>

          <h2 className="text-2xl font-bold text-white mb-8" style={{ fontFamily: 'Playfair Display, serif' }}>
            {isLogin ? "Вход" : "Регистрация"}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-6">
            {!isLogin && (
              <div>
                <label className="block text-sm text-[#a1a1aa] mb-2 uppercase tracking-wider">Имя</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full input-dark"
                  placeholder="Ваше имя"
                  required={!isLogin}
                  data-testid="auth-name-input"
                />
              </div>
            )}

            <div>
              <label className="block text-sm text-[#a1a1aa] mb-2 uppercase tracking-wider">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full input-dark"
                placeholder="email@example.com"
                required
                data-testid="auth-email-input"
              />
            </div>

            <div>
              <label className="block text-sm text-[#a1a1aa] mb-2 uppercase tracking-wider">Пароль</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full input-dark"
                placeholder="••••••••"
                required
                data-testid="auth-password-input"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary flex items-center justify-center gap-2"
              data-testid="auth-submit-btn"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {isLogin ? "Войти" : "Зарегистрироваться"}
            </button>
          </form>

          <p className="mt-8 text-center text-[#a1a1aa]">
            {isLogin ? "Нет аккаунта?" : "Уже есть аккаунт?"}{" "}
            <button
              onClick={() => setIsLogin(!isLogin)}
              className="text-[#D4AF37] hover:underline"
              data-testid="auth-toggle-btn"
            >
              {isLogin ? "Зарегистрироваться" : "Войти"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

// Dashboard
const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [questionCounts, setQuestionCounts] = useState({});

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [catRes, qRes] = await Promise.all([
        axios.get(`${API}/categories`),
        axios.get(`${API}/questions`)
      ]);
      setCategories(catRes.data);
      
      const counts = {};
      qRes.data.forEach(q => {
        counts[q.category] = (counts[q.category] || 0) + 1;
      });
      setQuestionCounts(counts);
    } catch (e) {
      toast.error("Ошибка загрузки данных");
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a]" data-testid="dashboard">
      {/* Header */}
      <header className="border-b border-white/10 bg-[#0a0a0a]/90 backdrop-blur-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-8 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-white" style={{ fontFamily: 'Playfair Display, serif' }}>
            Theatrum Laboratorium
          </h1>
          <div className="flex items-center gap-6">
            <span className="text-[#a1a1aa]">{user?.name}</span>
            <button
              onClick={logout}
              className="text-[#a1a1aa] hover:text-white flex items-center gap-2 transition-colors"
              data-testid="logout-btn"
            >
              <LogOut className="w-4 h-4" />
              Выход
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-8 py-12">
        <div className="mb-12 animate-fade-in-up">
          <h2 className="text-4xl font-bold text-white mb-4" style={{ fontFamily: 'Playfair Display, serif' }}>
            Концептуальные вопросы
          </h2>
          <p className="text-[#a1a1aa] text-lg max-w-2xl">
            Исследуйте и развивайте идеи в пяти ключевых направлениях театрального искусства
          </p>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat, index) => {
            const Icon = categoryIcons[cat.id] || Globe;
            const isLarge = cat.id === "directing" || cat.id === "music";
            
            return (
              <div
                key={cat.id}
                onClick={() => navigate(`/category/${cat.id}`)}
                className={`
                  relative overflow-hidden cursor-pointer group
                  bg-[#121212] border border-white/10
                  card-hover
                  animate-fade-in-up
                  ${isLarge ? "lg:col-span-2 lg:row-span-1" : ""}
                `}
                style={{ animationDelay: `${index * 0.1}s` }}
                data-testid={`category-card-${cat.id}`}
              >
                {/* Background Image */}
                <div className="absolute inset-0">
                  <img
                    src={categoryImages[cat.id]}
                    alt={cat.name}
                    className="w-full h-full object-cover opacity-30 group-hover:opacity-40 group-hover:scale-105 transition-all duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/60 to-transparent" />
                </div>

                {/* Content */}
                <div className="relative z-10 p-8 h-full min-h-[240px] flex flex-col justify-end">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-[#D4AF37]/10 border border-[#D4AF37]/20">
                      <Icon className="w-5 h-5 text-[#D4AF37]" />
                    </div>
                    <span className="text-xs text-[#a1a1aa] uppercase tracking-wider">
                      {questionCounts[cat.id] || 0} вопросов
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-2" style={{ fontFamily: 'Playfair Display, serif' }}>
                    {cat.name}
                  </h3>
                  <p className="text-[#a1a1aa]">{cat.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
};

// Category Page
const CategoryPage = () => {
  const { categoryId } = useParams();
  const navigate = useNavigate();
  const [category, setCategory] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [categoryId]);

  const fetchData = async () => {
    try {
      const [catRes, qRes] = await Promise.all([
        axios.get(`${API}/categories/${categoryId}`),
        axios.get(`${API}/questions?category=${categoryId}`)
      ]);
      setCategory(catRes.data);
      setQuestions(qRes.data);
    } catch (e) {
      toast.error("Категория не найдена");
      navigate("/");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingScreen />;

  const Icon = categoryIcons[categoryId] || Globe;

  return (
    <div className="min-h-screen bg-[#0a0a0a]" data-testid="category-page">
      {/* Hero Header */}
      <div className="relative h-64 overflow-hidden">
        <img
          src={categoryImages[categoryId]}
          alt={category?.name}
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/60 to-transparent" />
        
        <div className="relative z-10 max-w-7xl mx-auto px-8 h-full flex flex-col justify-end pb-8">
          <button
            onClick={() => navigate("/")}
            className="absolute top-8 left-8 flex items-center gap-2 text-[#a1a1aa] hover:text-white transition-colors"
            data-testid="back-btn"
          >
            <ArrowLeft className="w-4 h-4" />
            Назад
          </button>
          
          <div className="flex items-center gap-4 mb-4 animate-fade-in-up">
            <div className="p-3 bg-[#D4AF37]/10 border border-[#D4AF37]/20">
              <Icon className="w-6 h-6 text-[#D4AF37]" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-white animate-fade-in-up" style={{ fontFamily: 'Playfair Display, serif', animationDelay: '0.1s' }}>
            {category?.name}
          </h1>
          <p className="text-[#a1a1aa] mt-2 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
            {category?.description}
          </p>
        </div>
      </div>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-8 py-12">
        <div className="flex items-center justify-between mb-8">
          <span className="text-[#a1a1aa]">{questions.length} вопросов</span>
          <button
            onClick={() => navigate(`/category/${categoryId}/new`)}
            className="btn-primary flex items-center gap-2"
            data-testid="new-question-btn"
          >
            <Plus className="w-4 h-4" />
            Новый вопрос
          </button>
        </div>

        {questions.length === 0 ? (
          <div className="text-center py-16 border border-white/10 bg-[#121212] animate-fade-in-up">
            <p className="text-[#a1a1aa] mb-4">Пока нет вопросов в этой категории</p>
            <button
              onClick={() => navigate(`/category/${categoryId}/new`)}
              className="btn-outline"
              data-testid="empty-new-question-btn"
            >
              Создать первый вопрос
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {questions.map((q, index) => (
              <div
                key={q.id}
                onClick={() => navigate(`/category/${categoryId}/question/${q.id}`)}
                className="p-6 bg-[#121212] border border-white/10 cursor-pointer card-hover animate-fade-in-up"
                style={{ animationDelay: `${index * 0.05}s` }}
                data-testid={`question-item-${q.id}`}
              >
                <h3 className="text-lg font-semibold text-white mb-2" style={{ fontFamily: 'Playfair Display, serif' }}>
                  {q.title}
                </h3>
                <p className="text-[#a1a1aa] line-clamp-2">{q.content}</p>
                <p className="text-xs text-[#a1a1aa]/50 mt-4">
                  {new Date(q.updated_at).toLocaleDateString("ru-RU")}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

// Question Editor
const QuestionEditor = () => {
  const { categoryId, questionId } = useParams();
  const navigate = useNavigate();
  const isNew = !questionId;
  
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [aiIdeas, setAiIdeas] = useState("");
  const [category, setCategory] = useState(null);

  useEffect(() => {
    fetchData();
  }, [categoryId, questionId]);

  const fetchData = async () => {
    try {
      const catRes = await axios.get(`${API}/categories/${categoryId}`);
      setCategory(catRes.data);
      
      if (!isNew) {
        const qRes = await axios.get(`${API}/questions/${questionId}`);
        setTitle(qRes.data.title);
        setContent(qRes.data.content);
      }
    } catch (e) {
      toast.error("Ошибка загрузки");
      navigate(`/category/${categoryId}`);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      toast.error("Введите заголовок");
      return;
    }
    
    setSaving(true);
    try {
      if (isNew) {
        await axios.post(`${API}/questions`, { title, content, category: categoryId });
        toast.success("Вопрос создан");
      } else {
        await axios.put(`${API}/questions/${questionId}`, { title, content });
        toast.success("Сохранено");
      }
      navigate(`/category/${categoryId}`);
    } catch (e) {
      toast.error("Ошибка сохранения");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Удалить этот вопрос?")) return;
    
    setDeleting(true);
    try {
      await axios.delete(`${API}/questions/${questionId}`);
      toast.success("Вопрос удалён");
      navigate(`/category/${categoryId}`);
    } catch (e) {
      toast.error("Ошибка удаления");
    } finally {
      setDeleting(false);
    }
  };

  const handleGenerate = async () => {
    if (!content.trim()) {
      toast.error("Введите контекст для генерации идей");
      return;
    }
    
    setGenerating(true);
    setAiIdeas("");
    try {
      const res = await axios.post(`${API}/generate-ideas`, {
        category: categoryId,
        context: content
      });
      setAiIdeas(res.data.ideas);
      toast.success("Идеи сгенерированы!");
    } catch (e) {
      toast.error("Ошибка генерации идей");
    } finally {
      setGenerating(false);
    }
  };

  const Icon = categoryIcons[categoryId] || Globe;

  return (
    <div className="min-h-screen bg-[#0a0a0a]" data-testid="question-editor">
      {/* Header */}
      <header className="border-b border-white/10 bg-[#0a0a0a]/90 backdrop-blur-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-8 py-4 flex items-center justify-between">
          <button
            onClick={() => navigate(`/category/${categoryId}`)}
            className="flex items-center gap-2 text-[#a1a1aa] hover:text-white transition-colors"
            data-testid="editor-back-btn"
          >
            <ArrowLeft className="w-4 h-4" />
            {category?.name}
          </button>
          
          <div className="flex items-center gap-4">
            {!isNew && (
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="btn-outline flex items-center gap-2 text-red-400 border-red-400/30 hover:bg-red-400/10"
                data-testid="delete-question-btn"
              >
                {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                Удалить
              </button>
            )}
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn-primary flex items-center gap-2"
              data-testid="save-question-btn"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Сохранить
            </button>
          </div>
        </div>
      </header>

      {/* Editor */}
      <div className="max-w-7xl mx-auto px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left: Editor */}
          <div className="space-y-6 animate-fade-in-up">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-[#D4AF37]/10 border border-[#D4AF37]/20">
                <Icon className="w-5 h-5 text-[#D4AF37]" />
              </div>
              <span className="text-xs text-[#a1a1aa] uppercase tracking-wider">
                {isNew ? "Новый вопрос" : "Редактирование"}
              </span>
            </div>

            <div>
              <label className="block text-sm text-[#a1a1aa] mb-2 uppercase tracking-wider">
                Заголовок
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full input-dark text-xl"
                placeholder="Название концепта"
                style={{ fontFamily: 'Playfair Display, serif' }}
                data-testid="question-title-input"
              />
            </div>

            <div>
              <label className="block text-sm text-[#a1a1aa] mb-2 uppercase tracking-wider">
                Содержание
              </label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full input-dark min-h-[300px]"
                placeholder="Опишите вашу идею или концепцию..."
                data-testid="question-content-input"
              />
            </div>
          </div>

          {/* Right: AI Generator */}
          <div className="space-y-6 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
            <div className="p-6 bg-[#121212] border border-[#7B61FF]/20">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-[#7B61FF]/10 border border-[#7B61FF]/20">
                  <Sparkles className="w-5 h-5 text-[#7B61FF]" />
                </div>
                <span className="text-xs text-[#a1a1aa] uppercase tracking-wider">
                  AI-генерация идей
                </span>
              </div>

              <p className="text-[#a1a1aa] mb-6">
                Получите творческие идеи для развития вашей концепции в контексте категории "{category?.name}"
              </p>

              <button
                onClick={handleGenerate}
                disabled={generating || !content.trim()}
                className="w-full btn-secondary flex items-center justify-center gap-2"
                data-testid="generate-ideas-btn"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Генерация...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Сгенерировать идеи
                  </>
                )}
              </button>

              {aiIdeas && (
                <div className="mt-6 p-4 bg-[#0a0a0a] border border-[#7B61FF]/10" data-testid="ai-ideas-result">
                  <h4 className="text-sm text-[#7B61FF] uppercase tracking-wider mb-4">
                    Сгенерированные идеи
                  </h4>
                  <div className="text-[#ededed] whitespace-pre-wrap leading-relaxed">
                    {aiIdeas}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// App
function App() {
  return (
    <AuthProvider>
      <Toaster 
        position="top-right" 
        toastOptions={{
          style: {
            background: '#121212',
            color: '#ededed',
            border: '1px solid rgba(255,255,255,0.1)'
          }
        }}
      />
      <BrowserRouter>
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/category/:categoryId" element={<ProtectedRoute><CategoryPage /></ProtectedRoute>} />
          <Route path="/category/:categoryId/new" element={<ProtectedRoute><QuestionEditor /></ProtectedRoute>} />
          <Route path="/category/:categoryId/question/:questionId" element={<ProtectedRoute><QuestionEditor /></ProtectedRoute>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
