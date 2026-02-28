"use client";

import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';

export default function Home() {
  const [problem, setProblem] = useState<any>(null);
  const [userAnswer, setUserAnswer] = useState('');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  const[timeLeft, setTimeLeft] = useState(60);
  const [streak, setStreak] = useState(0);
  const [finalStreak, setFinalStreak] = useState(0); // Para guardar cuando pierdes
  const[playerName, setPlayerName] = useState('');
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const fetchLeaderboard = async () => {
    const { data } = await supabase
      .from('leaderboard')
      .select('*')
      .order('max_streak', { ascending: false })
      .limit(5);
    if (data) setLeaderboard(data);
  };

  const fetchRandomProblem = async () => {
    setLoading(true);
    setResult(null);
    setUserAnswer('');
    setTimeLeft(60);
    setFinalStreak(0); // Reiniciar el estado de derrota

    const { data, error } = await supabase.from('fermi_problems').select('*');
    if (data && data.length > 0) {
      const randomProblem = data[Math.floor(Math.random() * data.length)];
      setProblem(randomProblem);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchRandomProblem();
    fetchLeaderboard();
  },[]);

  useEffect(() => {
    if (!loading && !result && timeLeft > 0) {
      timerRef.current = setTimeout(() => setTimeLeft(prev => prev - 1), 1000);
    } else if (timeLeft === 0 && !result) {
      handleTimeout();
    }
    return () => clearTimeout(timerRef.current as NodeJS.Timeout);
  }, [timeLeft, loading, result]);

  const handleTimeout = () => {
    finishGame("¡TIEMPO AGOTADO! ⏰", "text-red-500 border-red-500", "N/A", "N/A", false);
  };

  const handleSubmit = () => {
    if (!userAnswer) return;
    const numAnswer = parseFloat(userAnswer);
    
    if (isNaN(numAnswer) || numAnswer <= 0) {
      alert("Ingresa un número válido mayor a 0");
      return;
    }

    const realAnswer = Number(problem.answer);
    const userMag = Math.log10(numAnswer);
    const realMag = Math.log10(realAnswer);
    const diff = Math.abs(userMag - realMag);

    if (diff < 0.5) {
      finishGame("¡PERFECTO! Mismo orden de magnitud 🤯", "text-green-500 border-green-500", diff.toFixed(2), userMag.toFixed(2), true);
    } else if (diff < 1.5) {
      finishGame("¡MUY CERCA! Te desviaste por poco 🔥", "text-yellow-500 border-yellow-500", diff.toFixed(2), userMag.toFixed(2), true);
    } else {
      finishGame("LEJOS. Estás en otro universo 💀", "text-red-500 border-red-500", diff.toFixed(2), userMag.toFixed(2), false);
    }
  };

  const finishGame = (scoreMsg: string, colorClass: string, diff: string, userMag: string, isWin: boolean) => {
    const realAnswer = Number(problem.answer);
    const realMag = Math.log10(realAnswer).toFixed(2);

    if (isWin) {
      setStreak(prev => prev + 1);
    } else {
      if (streak > 0) setFinalStreak(streak); // Guardamos la racha para el Leaderboard
      setStreak(0);
    }

    setResult({ scoreMsg, colorClass, realAnswer, diff, userMag, realMag, isWin });
  };

  const saveScore = async () => {
    if (!playerName || playerName.length < 3) {
      alert("Ingresa un nombre de al menos 3 letras.");
      return;
    }
    await supabase.from('leaderboard').insert([{ username: playerName, max_streak: finalStreak }]);
    setPlayerName('');
    fetchLeaderboard();
    fetchRandomProblem(); // Reiniciamos para seguir jugando
  };

  if (loading && !problem) return <div className="flex min-h-screen items-center justify-center bg-gray-950 text-green-500 font-mono">Generando Arena...</div>;

  return (
    <main className="flex min-h-screen flex-col lg:flex-row items-center justify-center p-6 bg-gray-950 text-white font-mono gap-8">
      
      {/* SECCIÓN IZQUIERDA: EL JUEGO */}
      <div className="w-full max-w-3xl flex-1 flex flex-col relative">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-green-400">FermiArena.io <span className="text-xs text-gray-500">MVP</span></h1>
          <div className="flex items-center gap-2 bg-gray-900 px-4 py-2 rounded-full border border-gray-700">
            <span className="text-sm text-gray-400">RACHA ACTUAL:</span>
            <span className={`text-xl font-bold ${streak > 0 ? 'text-orange-500 animate-pulse' : 'text-gray-500'}`}>🔥 {streak}</span>
          </div>
        </div>
        
        <div className="bg-gray-900 p-8 rounded-2xl shadow-[0_0_20px_rgba(74,222,128,0.1)] border border-green-900/50 relative overflow-hidden">
          {!result && (
            <div className="absolute top-0 left-0 h-1 bg-gray-800 w-full">
              <div className={`h-full transition-all duration-1000 ease-linear ${timeLeft < 15 ? 'bg-red-500' : 'bg-green-500'}`} style={{ width: `${(timeLeft / 60) * 100}%` }}></div>
            </div>
          )}

          {problem && (
            <div className="space-y-6 mt-2">
              <div className="flex justify-between items-start">
                <h3 className="text-3xl font-semibold leading-tight text-gray-100 w-3/4">{problem.question}</h3>
                {!result && <div className={`text-4xl font-black ${timeLeft < 15 ? 'text-red-500 animate-pulse' : 'text-gray-600'}`}>00:{timeLeft < 10 ? `0${timeLeft}` : timeLeft}</div>}
              </div>

              {!result ? (
                <div className="mt-8 pt-6 border-t border-gray-800">
                  <div className="flex gap-4">
                    <input 
                      type="text" value={userAnswer} onChange={(e) => setUserAnswer(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                      placeholder="Ej. 1000000 o 1e6" autoFocus
                      className="bg-gray-950 border border-gray-700 text-white px-4 py-4 rounded-lg flex-1 focus:outline-none focus:border-green-500 text-xl font-bold"
                    />
                    <button onClick={handleSubmit} className="bg-green-600 hover:bg-green-500 text-white font-bold py-4 px-8 rounded-lg transition-all">ATACAR</button>
                  </div>
                </div>
              ) : (
                <div className={`mt-8 pt-6 border-t-2 border-dashed ${result.colorClass}`}>
                  <h2 className={`text-2xl font-bold mb-4 ${result.colorClass}`}>{result.scoreMsg}</h2>
                  
                  {/* SI PIERDES Y TIENES RACHA > 0: MOSTRAR FORMULARIO DE LEADERBOARD */}
                  {finalStreak > 0 && !result.isWin ? (
                    <div className="bg-orange-900/30 border border-orange-500/50 p-6 rounded-lg mb-6 text-center">
                      <p className="text-orange-400 font-bold mb-2">¡Perdiste una racha de {finalStreak}! 🔥</p>
                      <p className="text-sm text-gray-300 mb-4">Inmortaliza tu nombre en el Salón de la Fama:</p>
                      <div className="flex gap-2 justify-center">
                        <input type="text" maxLength={10} placeholder="Tu Nickname" value={playerName} onChange={(e) => setPlayerName(e.target.value)} className="bg-gray-950 border border-gray-700 px-4 py-2 rounded text-white font-bold text-center w-40 uppercase" />
                        <button onClick={saveScore} className="bg-orange-600 hover:bg-orange-500 px-6 py-2 rounded font-bold text-white">GUARDAR</button>
                      </div>
                    </div>
                  ) : null}

                  <div className="bg-gray-800 p-4 rounded-lg mb-6">
                    <p className="text-sm text-green-400 font-bold mb-1">Explicación:</p>
                    <p className="text-sm text-gray-300">{problem.explanation}</p>
                  </div>

                  {/* Si ganó o si ya no tiene racha, botón normal de Siguiente */}
                  {(!finalStreak || result.isWin) && (
                    <button onClick={fetchRandomProblem} className="w-full bg-gray-100 hover:bg-white text-gray-900 font-bold py-4 px-8 rounded-lg transition-all shadow-lg">
                      SIGUIENTE BATALLA ⚔️
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* SECCIÓN DERECHA: LEADERBOARD GLOBAL */}
      <div className="w-full lg:w-80 bg-gray-900 p-6 rounded-2xl border border-gray-800 self-start">
        <h3 className="text-xl font-bold text-gray-300 mb-4 flex items-center gap-2">
          🏆 TOP 5 MUNDIAL
        </h3>
        <div className="space-y-3">
          {leaderboard.map((player, index) => (
            <div key={index} className={`flex justify-between items-center p-3 rounded-lg border ${index === 0 ? 'bg-yellow-900/20 border-yellow-500/30' : 'bg-gray-950 border-gray-800'}`}>
              <div className="flex items-center gap-3">
                <span className={`font-bold ${index === 0 ? 'text-yellow-500' : index === 1 ? 'text-gray-400' : index === 2 ? 'text-orange-700' : 'text-gray-600'}`}>#{index + 1}</span>
                <span className="font-bold text-gray-200 uppercase">{player.username}</span>
              </div>
              <span className="text-orange-500 font-bold">🔥 {player.max_streak}</span>
            </div>
          ))}
          {leaderboard.length === 0 && <p className="text-xs text-gray-500">Cargando leyendas...</p>}
        </div>
      </div>

    </main>
  );
}