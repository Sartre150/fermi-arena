"use client";

import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';

interface FermiProblem {
  id: number;
  question: string;
  answer: number;
  explanation: string;
  difficulty: string;
}

interface GameResult {
  scoreMsg: string;
  colorClass: string;
  realAnswer: number;
  diff: string;
  userMag: string;
  realMag: string;
  isWin: boolean;
}

interface LeaderboardEntry {
  username: string;
  max_streak: number;
}

export default function Home() {
  const [problem, setProblem] = useState<FermiProblem | null>(null);
  const [userAnswer, setUserAnswer] = useState('');
  const[result, setResult] = useState<GameResult | null>(null);
  const [loading, setLoading] = useState(true);
  
  const [timeLeft, setTimeLeft] = useState(60);
  const[streak, setStreak] = useState(0);
  const [finalStreak, setFinalStreak] = useState(0);
  const [playerName, setPlayerName] = useState('');
  const[leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  
  const timerId = useRef<NodeJS.Timeout | null>(null);

  const fetchLeaderboard = useCallback(async () => {
    const { data } = await supabase
      .from('leaderboard')
      .select('*')
      .order('max_streak', { ascending: false })
      .limit(5);
    if (data) setLeaderboard(data as LeaderboardEntry[]);
  },[]);

  const fetchRandomProblem = useCallback(async () => {
    setLoading(true);
    setResult(null);
    setUserAnswer('');
    setTimeLeft(60);
    setFinalStreak(0);

    const { data } = await supabase.from('fermi_problems').select('*');
    if (data && data.length > 0) {
      const randomProblem = data[Math.floor(Math.random() * data.length)];
      setProblem(randomProblem as FermiProblem);
    }
    setLoading(false);
  },[]);

  const finishGame = useCallback((scoreMsg: string, colorClass: string, diff: string, userMag: string, isWin: boolean) => {
    if (!problem) return;
    const realAnswer = Number(problem.answer);
    const realMag = Math.log10(realAnswer).toFixed(2);

    if (isWin) {
      setStreak(prev => prev + 1);
    } else {
      setStreak(currentStreak => {
        if (currentStreak > 0) setFinalStreak(currentStreak);
        return 0;
      });
    }
    setResult({ scoreMsg, colorClass, realAnswer, diff, userMag, realMag, isWin });
  }, [problem]);

  const handleTimeout = useCallback(() => {
    finishGame("¡TIEMPO AGOTADO! ⏰", "text-red-500 border-red-500", "N/A", "N/A", false);
  }, [finishGame]);

  useEffect(() => {
    fetchRandomProblem();
    fetchLeaderboard();
  }, [fetchRandomProblem, fetchLeaderboard]);

  useEffect(() => {
    if (!loading && !result && timeLeft > 0) {
      timerId.current = setTimeout(() => setTimeLeft((prev) => prev - 1), 1000);
    }
    return () => { if (timerId.current) clearTimeout(timerId.current); };
  }, [timeLeft, loading, result]);

  useEffect(() => {
    if (timeLeft === 0 && !result && !loading) handleTimeout();
  }, [timeLeft, result, loading, handleTimeout]);

  const handleSubmit = () => {
    if (!userAnswer || !problem) return;
    const numAnswer = parseFloat(userAnswer);
    if (isNaN(numAnswer) || numAnswer <= 0) {
      alert("Ingresa un número válido mayor a 0");
      return;
    }
    const realAnswer = Number(problem.answer);
    const userMag = Math.log10(numAnswer);
    const realMag = Math.log10(realAnswer);
    const diff = Math.abs(userMag - realMag);

    if (diff < 0.5) finishGame("¡PERFECTO! Mismo orden 🤯", "text-green-500 border-green-500", diff.toFixed(2), userMag.toFixed(2), true);
    else if (diff < 1.5) finishGame("¡MUY CERCA! Te desviaste por poco 🔥", "text-yellow-500 border-yellow-500", diff.toFixed(2), userMag.toFixed(2), true);
    else finishGame("LEJOS. Estás en otro universo 💀", "text-red-500 border-red-500", diff.toFixed(2), userMag.toFixed(2), false);
  };

  const saveScore = async () => {
    if (!playerName || playerName.length < 3) return alert("Mínimo 3 letras.");
    await supabase.from('leaderboard').insert([{ username: playerName, max_streak: finalStreak }]);
    setPlayerName('');
    fetchLeaderboard();
    fetchRandomProblem();
  };

  if (loading && !problem) return <div className="flex min-h-[100dvh] items-center justify-center bg-gray-950 text-green-500 font-mono">Cargando Arena...</div>;

  return (
    <main className="flex min-h-[100dvh] w-full flex-col lg:flex-row items-center justify-center p-3 sm:p-6 bg-gray-950 text-white font-mono gap-6 sm:gap-8 overflow-x-hidden">
      
      <div className="w-full max-w-3xl flex-1 flex flex-col relative">
        {/* HEADER RESPONSIVO */}
        <div className="flex flex-wrap justify-between items-center mb-4 sm:mb-6 gap-2">
          <h1 className="text-xl sm:text-3xl font-bold text-green-400">FermiArena.io <span className="text-xs text-gray-500 hidden sm:inline">MVP</span></h1>
          <div className="flex items-center gap-2 bg-gray-900 px-3 py-1.5 sm:px-4 sm:py-2 rounded-full border border-gray-700">
            <span className="text-xs sm:text-sm text-gray-400">RACHA:</span>
            <span className={`text-base sm:text-xl font-bold ${streak > 0 ? 'text-orange-500 animate-pulse' : 'text-gray-500'}`}>🔥 {streak}</span>
          </div>
        </div>
        
        <div className="w-full bg-gray-900 p-5 sm:p-10 rounded-2xl shadow-[0_0_20px_rgba(74,222,128,0.1)] border border-green-900/50 relative overflow-hidden">
          {!result && (
            <div className="absolute top-0 left-0 h-1 bg-gray-800 w-full">
              <div className={`h-full transition-all duration-1000 ease-linear ${timeLeft < 15 ? 'bg-red-500' : 'bg-green-500'}`} style={{ width: `${(timeLeft / 60) * 100}%` }}></div>
            </div>
          )}

          {problem && (
            <div className="space-y-4 sm:space-y-6 mt-2">
              <div className="flex justify-between items-start gap-2">
                <h3 className="text-xl sm:text-3xl font-semibold leading-tight text-gray-100 w-3/4 break-words">{problem.question}</h3>
                {!result && <div className={`text-2xl sm:text-4xl font-black ${timeLeft < 15 ? 'text-red-500 animate-pulse' : 'text-gray-600'}`}>00:{timeLeft < 10 ? `0${timeLeft}` : timeLeft}</div>}
              </div>

              {!result ? (
                // INPUT Y BOTON - APILADOS EN MÓVIL
                <div className="mt-6 sm:mt-8 pt-4 sm:pt-6 border-t border-gray-800">
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input 
                      type="text" value={userAnswer} onChange={(e) => setUserAnswer(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                      placeholder="Ej. 1000000 o 1e6" 
                      className="bg-gray-950 border border-gray-700 text-white px-4 py-3 sm:py-4 rounded-lg w-full focus:outline-none focus:border-green-500 text-lg sm:text-xl font-bold"
                    />
                    <button onClick={handleSubmit} className="bg-green-600 hover:bg-green-500 text-white font-bold py-3 sm:py-4 px-8 rounded-lg transition-all w-full sm:w-auto shadow-lg active:scale-95 text-lg">ATACAR</button>
                  </div>
                </div>
              ) : (
                <div className={`mt-6 sm:mt-8 pt-4 sm:pt-6 border-t-2 border-dashed ${result.colorClass}`}>
                  <h2 className={`text-xl sm:text-2xl font-bold mb-4 ${result.colorClass}`}>{result.scoreMsg}</h2>
                  
                  {finalStreak > 0 && !result.isWin ? (
                    <div className="bg-orange-900/30 border border-orange-500/50 p-4 sm:p-6 rounded-lg mb-6 text-center">
                      <p className="text-orange-400 font-bold mb-2">¡Perdiste una racha de {finalStreak}! 🔥</p>
                      <p className="text-xs sm:text-sm text-gray-300 mb-4">Inmortaliza tu nombre:</p>
                      <div className="flex flex-col sm:flex-row gap-2 justify-center">
                        <input type="text" maxLength={10} placeholder="Nickname" value={playerName} onChange={(e) => setPlayerName(e.target.value)} className="bg-gray-950 border border-gray-700 px-4 py-2 rounded text-white font-bold text-center w-full sm:w-40 uppercase" />
                        <button onClick={saveScore} className="bg-orange-600 hover:bg-orange-500 px-6 py-2 rounded font-bold text-white w-full sm:w-auto">GUARDAR</button>
                      </div>
                    </div>
                  ) : null}

                  <div className="bg-gray-800 p-4 rounded-lg mb-6">
                    <p className="text-sm text-green-400 font-bold mb-1">Explicación:</p>
                    <p className="text-xs sm:text-sm text-gray-300">{problem.explanation}</p>
                    <div className="mt-2 text-[10px] sm:text-xs text-gray-500 flex flex-col sm:flex-row sm:gap-4">
                        <span>Real: {result.realAnswer.toLocaleString()} (10^{result.realMag})</span>
                        {result.userMag !== "N/A" && <span>Tú: 10^{result.userMag}</span>}
                    </div>
                  </div>

                  {(!finalStreak || result.isWin) && (
                    <button onClick={fetchRandomProblem} className="w-full bg-gray-100 hover:bg-white text-gray-900 font-bold py-3 sm:py-4 px-8 rounded-lg transition-all shadow-lg">
                      SIGUIENTE ⚔️
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="w-full lg:w-80 bg-gray-900 p-5 sm:p-6 rounded-2xl border border-gray-800 lg:self-start">
        <h3 className="text-lg sm:text-xl font-bold text-gray-300 mb-4 flex items-center gap-2">🏆 TOP 5 MUNDIAL</h3>
        <div className="space-y-2 sm:space-y-3">
          {leaderboard.map((player, index) => (
            <div key={index} className={`flex justify-between items-center p-3 rounded-lg border ${index === 0 ? 'bg-yellow-900/20 border-yellow-500/30' : 'bg-gray-950 border-gray-800'}`}>
              <div className="flex items-center gap-3 overflow-hidden">
                <span className={`font-bold ${index === 0 ? 'text-yellow-500' : index === 1 ? 'text-gray-400' : index === 2 ? 'text-orange-700' : 'text-gray-600'}`}>#{index + 1}</span>
                <span className="font-bold text-gray-200 uppercase truncate max-w-[100px] sm:max-w-[120px]">{player.username}</span>
              </div>
              <span className="text-orange-500 font-bold">🔥 {player.max_streak}</span>
            </div>
          ))}
          {leaderboard.length === 0 && <p className="text-xs text-gray-500">Cargando...</p>}
        </div>
      </div>

    </main>
  );
}