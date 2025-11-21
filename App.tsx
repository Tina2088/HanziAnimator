import React, { useState, useRef, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { PenTool, Play, RefreshCw, BookOpen, AlertCircle, CheckCircle2, Volume2, Loader2 } from 'lucide-react';
import HanziCanvas, { HanziCanvasRef } from './components/HanziCanvas';
import { fetchHanziDetails, playCharacterAudio, playSentenceAudio, playEnglishSentenceAudio } from './services/geminiService';
import { HanziData, PracticeMode } from './types';

const App: React.FC = () => {
  const [inputText, setInputText] = useState<string>('猫');
  const [currentCharacter, setCurrentCharacter] = useState<string>('猫');
  const [hanziData, setHanziData] = useState<HanziData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [audioPlaying, setAudioPlaying] = useState<boolean>(false);
  const [sentenceAudioPlaying, setSentenceAudioPlaying] = useState<boolean>(false);
  const [sentenceEnAudioPlaying, setSentenceEnAudioPlaying] = useState<boolean>(false);
  const [definitionAudioPlaying, setDefinitionAudioPlaying] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string>('点击 "开始描红" 练习');
  const [mode, setMode] = useState<PracticeMode>(PracticeMode.VIEW);
  const [mistakes, setMistakes] = useState<number>(0);
  
  const hanziRef = useRef<HanziCanvasRef>(null);

  // Initial Load
  useEffect(() => {
    handleGenerate(currentCharacter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGenerate = async (char: string) => {
    if (!char) return;
    setLoading(true);
    setFeedback('加载中...');
    setMode(PracticeMode.VIEW);
    setMistakes(0);
    
    try {
      const data = await fetchHanziDetails(char);
      setHanziData(data);
      setFeedback('准备就绪！选择模式开始。');
      hanziRef.current?.reset();
    } catch (error) {
      console.error(error);
      setFeedback('加载详情失败，但仍可练习笔画。');
    } finally {
      setLoading(false);
    }
  };

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Allow full input during composition (fixing IME issues)
    setInputText(e.target.value);
  };

  const handleBlur = () => {
    // When focus is lost, automatically trim to the first character if needed
    if (inputText.length > 1) {
        setInputText(inputText.trim().charAt(0));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (trimmed.length > 0) {
      // Always take the first character
      const char = trimmed.charAt(0);
      // Update input visual to show only the character being generated
      setInputText(char);
      setCurrentCharacter(char);
      handleGenerate(char);
    }
  };

  const handlePlayAudio = async () => {
    if (audioPlaying || !hanziData) return;
    setAudioPlaying(true);
    try {
        await playCharacterAudio(hanziData.character);
    } catch (e) {
        console.error("Audio playback error", e);
    } finally {
        // Small delay to ensure user sees the feedback even if audio is instant
        setTimeout(() => setAudioPlaying(false), 500);
    }
  };

  const handlePlaySentenceAudio = async () => {
    if (sentenceAudioPlaying || !hanziData?.exampleSentence) return;
    setSentenceAudioPlaying(true);
    try {
        await playSentenceAudio(hanziData.exampleSentence);
    } catch (e) {
        console.error("Sentence playback error", e);
    } finally {
        setTimeout(() => setSentenceAudioPlaying(false), 500);
    }
  };

  const handlePlaySentenceEnAudio = async () => {
    if (sentenceEnAudioPlaying || !hanziData?.exampleSentenceEn) return;
    setSentenceEnAudioPlaying(true);
    try {
        await playEnglishSentenceAudio(hanziData.exampleSentenceEn);
    } catch (e) {
        console.error("Sentence En playback error", e);
    } finally {
        setTimeout(() => setSentenceEnAudioPlaying(false), 500);
    }
  };

  const handlePlayDefinitionAudio = async () => {
    if (definitionAudioPlaying || !hanziData?.definition) return;
    setDefinitionAudioPlaying(true);
    try {
        await playEnglishSentenceAudio(hanziData.definition);
    } catch (e) {
        console.error("Definition playback error", e);
    } finally {
        setTimeout(() => setDefinitionAudioPlaying(false), 500);
    }
  };

  const handleAnimate = () => {
    setMode(PracticeMode.ANIMATE);
    setFeedback('正在演示笔画顺序...');
    hanziRef.current?.animate();
  };

  const handleQuiz = () => {
    setMode(PracticeMode.QUIZ);
    setMistakes(0);
    setFeedback('请在田字格中描红书写');
    hanziRef.current?.startQuiz();
  };

  // Quiz Callbacks
  const handleCorrectStroke = (data: { strokeNum: number; mistakesOnStroke: number }) => {
    const praises = ['很棒！', '优秀！', '继续！', '好样的！'];
    const randomPraise = praises[Math.floor(Math.random() * praises.length)];
    setFeedback(`${randomPraise} 继续下一笔。`);
  };

  const handleMistake = (data: { strokeNum: number; mistakesOnStroke: number }) => {
    setMistakes(prev => prev + 1);
    setFeedback('哎呀，偏了一点点，重试一下！');
  };

  const handleQuizComplete = (summary: { totalMistakes: number }) => {
    setFeedback(`完成！总共失误 ${summary.totalMistakes} 次。再试一次？`);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center py-8 px-4 sm:py-10">
      {/* Header */}
      <header className="mb-8 text-center">
        <h1 className="text-3xl md:text-4xl font-bold text-slate-800 flex items-center justify-center gap-3">
          <span>✍️</span> Tina汉字笔画学习器
        </h1>
        <p className="text-slate-500 mt-2 text-sm md:text-base">
          Interactive Stroke Order Practice Board
        </p>
      </header>

      {/* Input Section */}
      <div className="w-full max-w-md bg-white p-4 rounded-xl shadow-md mb-8 border border-slate-200">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={inputText}
            onChange={onInputChange}
            onBlur={handleBlur}
            className="w-full sm:flex-1 text-2xl p-3 border-2 border-slate-200 rounded-lg focus:outline-none focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all text-center font-serif"
            placeholder="输入汉字"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck="false"
          />
          <button
            type="submit"
            disabled={loading || !inputText}
            className="w-full sm:w-auto justify-center bg-green-600 hover:bg-green-700 text-white px-6 py-3 sm:py-2 rounded-lg font-semibold shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {loading ? (
                <RefreshCw className="w-5 h-5 animate-spin" />
            ) : (
                <PenTool className="w-5 h-5" />
            )}
            生成笔画
          </button>
        </form>
      </div>

      {/* Main Display Area */}
      <div className="flex flex-col md:flex-row gap-8 items-start w-full max-w-4xl">
        
        {/* Left: Hanzi Canvas */}
        <div className="flex-1 w-full flex flex-col items-center">
          <div className="relative max-w-full">
             {/* Status Badge */}
             <div className={`absolute -top-4 left-1/2 transform -translate-x-1/2 px-4 py-1 rounded-full text-sm font-bold shadow-sm z-20 transition-colors whitespace-nowrap ${
                 mode === PracticeMode.QUIZ ? 'bg-blue-100 text-blue-700' : 
                 mode === PracticeMode.ANIMATE ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'
             }`}>
                 {mode === PracticeMode.QUIZ ? '描红模式' : mode === PracticeMode.ANIMATE ? '演示模式' : '预览模式'}
             </div>

            <HanziCanvas 
                ref={hanziRef} 
                character={currentCharacter} 
                onCorrectStroke={handleCorrectStroke}
                onMistake={handleMistake}
                onQuizComplete={handleQuizComplete}
            />
            
            {/* Feedback Text */}
            <div className={`mt-4 text-center font-medium text-lg h-8 transition-colors px-2 ${
                feedback.includes('哎呀') ? 'text-red-500' : 
                feedback.includes('很棒') || feedback.includes('完成') ? 'text-green-600' : 'text-slate-600'
            }`}>
                {feedback}
            </div>

            {/* Controls */}
            <div className="flex flex-wrap justify-center gap-3 mt-6 w-full px-2 sm:px-0">
                <button 
                    onClick={handleAnimate}
                    className="flex-1 sm:flex-none justify-center min-w-[130px] flex items-center gap-2 px-5 py-3 sm:py-2.5 bg-blue-500 text-white rounded-full hover:bg-blue-600 shadow-md transition-all transform active:scale-95"
                >
                    <Play className="w-4 h-4" />
                    演示笔画
                </button>
                <button 
                    onClick={handleQuiz}
                    className="flex-1 sm:flex-none justify-center min-w-[130px] flex items-center gap-2 px-5 py-3 sm:py-2.5 bg-slate-800 text-white rounded-full hover:bg-slate-900 shadow-md transition-all transform active:scale-95"
                >
                    <PenTool className="w-4 h-4" />
                    开始描红
                </button>
            </div>
          </div>
        </div>

        {/* Right: Information Card */}
        <div className="w-full md:w-80 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="bg-green-50 p-4 border-b border-green-100 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-green-700" />
                <h2 className="font-bold text-green-800">汉字详情</h2>
            </div>
            
            <div className="p-5 space-y-4">
                {loading ? (
                    <div className="animate-pulse space-y-3">
                        <div className="h-4 bg-slate-100 rounded w-3/4"></div>
                        <div className="h-4 bg-slate-100 rounded w-1/2"></div>
                        <div className="h-16 bg-slate-100 rounded w-full"></div>
                    </div>
                ) : hanziData ? (
                    <>
                        <div className="flex items-baseline justify-between border-b border-slate-100 pb-3">
                            <span className="text-slate-500 text-sm">拼音</span>
                            <div className="flex items-center gap-2">
                                <span className="text-2xl font-bold text-slate-800 font-mono">{hanziData.pinyin}</span>
                                <button 
                                    onClick={handlePlayAudio}
                                    disabled={audioPlaying}
                                    className="p-1.5 text-slate-400 hover:text-green-600 hover:bg-green-50 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-green-200"
                                    title="播放读音"
                                    aria-label="播放拼音读音"
                                >
                                    {audioPlaying ? (
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                    ) : (
                                        <Volume2 className="w-5 h-5" />
                                    )}
                                </button>
                            </div>
                        </div>
                        
                        <div className="space-y-1">
                             <div className="flex items-center justify-between">
                                <span className="text-slate-500 text-xs uppercase tracking-wider font-semibold">释义</span>
                                <button 
                                    onClick={handlePlayDefinitionAudio}
                                    disabled={definitionAudioPlaying}
                                    className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-colors focus:outline-none"
                                    title="朗读释义 (英文)"
                                    aria-label="朗读英文释义"
                                >
                                    {definitionAudioPlaying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Volume2 className="w-4 h-4" />}
                                </button>
                             </div>
                             <p className="text-slate-700 leading-relaxed text-sm">
                                {hanziData.definition}
                             </p>
                        </div>

                        <div className="bg-yellow-50 p-3 rounded-lg border border-yellow-100">
                             <div className="flex justify-between items-start mb-2">
                                <span className="flex items-center gap-1 text-yellow-700 text-xs font-bold mt-1">
                                    <CheckCircle2 className="w-3 h-3" /> 例句
                                </span>
                                <button 
                                    onClick={handlePlaySentenceAudio}
                                    disabled={sentenceAudioPlaying}
                                    className="p-1 text-yellow-600/70 hover:text-yellow-700 hover:bg-yellow-100 rounded-full transition-colors"
                                    title="朗读例句"
                                    aria-label="朗读例句"
                                >
                                     {sentenceAudioPlaying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Volume2 className="w-4 h-4" />}
                                </button>
                             </div>
                             <p className="text-slate-700 text-sm italic mb-1">
                                "{hanziData.exampleSentence}"
                             </p>
                             
                             <div className="flex items-start justify-between gap-2 mt-1 pl-1">
                                <p className="text-slate-500 text-xs">
                                    {hanziData.exampleSentenceEn}
                                </p>
                                <button 
                                    onClick={handlePlaySentenceEnAudio}
                                    disabled={sentenceEnAudioPlaying}
                                    className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-colors shrink-0"
                                    title="朗读英文"
                                    aria-label="朗读英文翻译"
                                >
                                    {sentenceEnAudioPlaying ? <Loader2 className="w-3 h-3 animate-spin" /> : <Volume2 className="w-3 h-3" />}
                                </button>
                             </div>
                        </div>
                    </>
                ) : (
                    <div className="flex flex-col items-center text-slate-400 py-8">
                        <AlertCircle className="w-10 h-10 mb-2 opacity-20" />
                        <p>暂无数据</p>
                    </div>
                )}
            </div>
        </div>
      </div>

        <footer className="mt-12 text-slate-400 text-sm text-center">
            <p>© 2025 由 Tina 制作</p>
        </footer>
    </div>
  );
};

export default App;