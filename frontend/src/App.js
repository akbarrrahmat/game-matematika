import React, { useState, useEffect, useCallback } from 'react';
import './App.css';

const API_URL = 'http://192.168.100.242:5000/api';

// Generator Soal Otomatis Beragam & Logis
const generateQuestion = (level) => {
  const isStory = Math.random() < 0.35; // 35% soal cerita logis, 65% soal langsung
  
  if (!isStory) {
    // SOAL LANGSUNG OPERASI BILANGAN BULAT
    const ops = ['+', '-', 'x', ':'];
    const op = ops[Math.floor(Math.random() * ops.length)];
    let a, b, answer, questionText;

    if (level === 'rendah') {
      a = Math.floor(Math.random() * 30) - 15; // -15 s/d 15
      b = Math.floor(Math.random() * 20) - 10;
      if (op === ':') {
        b = b === 0 ? 2 : b;
        answer = Math.floor(Math.random() * 10) - 5;
        a = answer * b;
      }
    } else if (level === 'sedang') {
      a = Math.floor(Math.random() * 60) - 30;
      b = Math.floor(Math.random() * 40) - 20;
      if (op === ':') {
        b = b === 0 ? 3 : b;
        answer = Math.floor(Math.random() * 15) - 7;
        a = answer * b;
      }
    } else {
      a = Math.floor(Math.random() * 100) - 50;
      b = Math.floor(Math.random() * 60) - 30;
      if (op === ':') {
        b = b === 0 ? 4 : b;
        answer = Math.floor(Math.random() * 20) - 10;
        a = answer * b;
      }
    }

    if (op === '+') answer = a + b;
    if (op === '-') answer = a - b;
    if (op === 'x') answer = a * b;

    const strA = a < 0 ? `(${a})` : `${a}`;
    const strB = b < 0 ? `(${b})` : `${b}`;
    const symbol = op === 'x' ? '×' : op === ':' ? '÷' : op;
    questionText = `Hasil dari ${strA} ${symbol} ${strB} adalah ...`;

    return buildChoices(questionText, answer);
  } else {
    // SOAL CERITA YANG LOGIS & REALISTIS
    const storyTypes = ['suhu', 'lift', 'kapal_selam', 'tabungan'];
    const type = storyTypes[Math.floor(Math.random() * storyTypes.length)];
    let questionText = '';
    let answer = 0;

    if (type === 'suhu') {
      const awal = Math.floor(Math.random() * 10) - 5; // -5 s/d 5
      const ubah = Math.floor(Math.random() * 15) + 5;
      const turun = Math.random() < 0.5;
      if (turun) {
        answer = awal - ubah;
        questionText = `Suhu awal freezer adalah ${awal}°C. Jika suhu turun sebesar ${ubah}°C, berapa suhu freezer sekarang?`;
      } else {
        answer = awal + ubah;
        questionText = `Suhu udara di kota A mula-mula ${awal}°C. Saat siang hari suhu naik ${ubah}°C. Berapa suhu sekarang?`;
      }
    } else if (type === 'lift') {
      const lantaiAwal = Math.floor(Math.random() * 10) + 1; // 1 s/d 10
      const turun = Math.floor(Math.random() * 3) + 1;
      const naik = Math.floor(Math.random() * 5) + 2;
      answer = lantaiAwal - turun + naik;
      questionText = `Ahmad berada di lantai ${lantaiAwal}. Lift turun ${turun} lantai lalu naik ${naik} lantai. Di lantai berapa Ahmad sekarang?`;
    } else if (type === 'kapal_selam') {
      const dalam = Math.floor(Math.random() * 30) + 20; // 20 s/d 50
      const selam = Math.floor(Math.random() * 20) + 10;
      answer = -(dalam + selam);
      questionText = `Kapal selam berada ${dalam} m di bawah permukaan laut (-${dalam} m). Jika menyelam lagi sejauh ${selam} m, di kedalaman berapa posisi kapal?`;
    } else {
      const tabunganAwal = (Math.floor(Math.random() * 10) + 5) * 5000; // 25rb - 75rb
      const minggu = Math.floor(Math.random() * 4) + 2;
      const simpanPerMinggu = (Math.floor(Math.random() * 5) + 1) * 2000;
      answer = tabunganAwal + (minggu * simpanPerMinggu);
      questionText = `Budi memiliki uang simpanan Rp${tabunganAwal.toLocaleString('id-ID')}. Jika selama ${minggu} minggu ia rutin menabung Rp${simpanPerMinggu.toLocaleString('id-ID')}/minggu, berapa total uang Budi?`;
    }

    return buildChoices(questionText, answer);
  }
};

const buildChoices = (text, correctAnswer) => {
  const choicesSet = new Set();
  choicesSet.add(correctAnswer);

  while (choicesSet.size < 4) {
    const offset = (Math.floor(Math.random() * 5) + 1) * (Math.random() < 0.5 ? 1 : -1);
    choicesSet.add(correctAnswer + offset);
  }

  const choices = Array.from(choicesSet).sort(() => Math.random() - 0.5);
  return { text, choices, correctAnswer };
};

function App() {
  const [view, setView] = useState('login'); // 'login', 'game', 'admin'
  const [user, setUser] = useState(null);

  // Form Join
  const [roomCode, setRoomCode] = useState('');
  const [nama, setNama] = useState('');
  const [kelas, setKelas] = useState('');
  const [level, setLevel] = useState('rendah');

  // Game State
  const [currentQ, setCurrentQ] = useState(null);
  const [benar, setBenar] = useState(0);
  const [salah, setSalah] = useState(0);
  const [skor, setSkor] = useState(0);
  const [timer, setTimer] = useState(3600); // 60 menit
  const [leaderboard, setLeaderboard] = useState([]);
  const [showLeaderboard, setShowLeaderboard] = useState(true);

  // Sync Skor ke Server
  const syncScore = useCallback(async (newBenar, newSalah, newSkor) => {
    if (!user) return;
    try {
      const res = await fetch(`${API_URL}/update-score`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: user.id, benar: newBenar, salah: newSalah, skor: newSkor, level })
      });
      if (res.status === 403) {
        alert("Kamu telah dikeluarkan dari room ini oleh Admin!");
        setView('login');
      }
    } catch (e) {
      console.error(e);
    }
  }, [user, level]);

  // Fetch Leaderboard
  const fetchLeaderboard = useCallback(async () => {
    if (!user || !user.room_code) return;
    try {
      const res = await fetch(`${API_URL}/admin/players/${user.room_code}`);
      const data = await res.json();
      if (Array.isArray(data)) setLeaderboard(data);
    } catch (e) {
      console.error(e);
    }
  }, [user]);

  useEffect(() => {
    if (view === 'game') {
      const interval = setInterval(() => {
        setTimer((t) => (t > 0 ? t - 1 : 0));
        fetchLeaderboard();
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [view, fetchLeaderboard]);

  const handleJoin = async (e) => {
    e.preventDefault();
    if (!roomCode || !nama || !kelas) return alert("Mohon lengkapi seluruh data!");

    try {
      const res = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomCode, nama, kelas, level })
      });
      const data = await res.json();

      if (!res.ok) {
        return alert(data.error || "Gagal masuk room!");
      }

      setUser(data.player);
      setCurrentQ(generateQuestion(level));
      setView('game');
    } catch (err) {
      alert("Gagal terhubung ke Server!");
    }
  };

  const handleAnswer = (selectedChoice) => {
    let newBenar = benar;
    let newSalah = salah;
    let newSkor = skor;

    if (selectedChoice === currentQ.correctAnswer) {
      newBenar += 1;
      newSkor += 10;
    } else {
      newSalah += 1;
      newSkor = Math.max(0, newSkor - 5);
    }

    setBenar(newBenar);
    setSalah(newSalah);
    setSkor(newSkor);

    syncScore(newBenar, newSalah, newSkor);
    setCurrentQ(generateQuestion(level));
  };

  const handleLogout = async () => {
    if (user) {
      await fetch(`${API_URL}/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: user.id })
      });
    }
    setView('login');
    setUser(null);
    setBenar(0);
    setSalah(0);
    setSkor(0);
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="app-container">
      {view === 'login' && (
        <div className="card login-card">
          <h2 className="title">⚡ MATH QUIZIZZ</h2>
          <form onSubmit={handleJoin}>
            <div className="input-group">
              <label>KODE ROOM (PIN)</label>
              <input type="text" placeholder="Masukkan 6 Digit PIN" value={roomCode} onChange={(e) => setRoomCode(e.target.value)} />
            </div>

            <div className="input-group">
              <label>NAMA LENGKAP</label>
              <input type="text" placeholder="Masukkan nama kamu..." value={nama} onChange={(e) => setNama(e.target.value)} />
            </div>

            <div className="input-group">
              <label>KELAS</label>
              <input type="text" placeholder="Contoh: XII SIJA" value={kelas} onChange={(e) => setKelas(e.target.value)} />
            </div>

            <div className="input-group">
              <label>TINGKAT KESULITAN</label>
              <select value={level} onChange={(e) => setLevel(e.target.value)}>
                <option value="rendah">Rendah (Mudah)</option>
                <option value="sedang">Sedang (Menengah)</option>
                <option value="tinggi">Tinggi (SULIT)</option>
              </select>
            </div>

            <button type="submit" className="btn-primary">JOIN ROOM & MAIN ▶</button>
          </form>

          <p className="admin-link" onClick={() => setView('admin')}>Mode Guru / Host Admin</p>
        </div>
      )}

      {view === 'game' && currentQ && (
        <div className="game-layout">
          {/* Header Info */}
          <div className="game-header">
            <div className="user-info">
              <span>{user?.kelas}</span> • <span className="highlight">ROOM: {user?.room_code}</span>
            </div>
            <button className="btn-logout" onClick={handleLogout}>🚪 Keluar</button>
          </div>

          <div className="timer-box">
            ⏱️ SISA WAKTU: <strong>{formatTime(timer)}</strong>
          </div>

          {/* Stat Board */}
          <div className="stats-row">
            <div className="stat-card green">
              <span className="stat-label">BENAR</span>
              <span className="stat-val">{benar}</span>
            </div>
            <div className="stat-card red">
              <span className="stat-label">SALAH</span>
              <span className="stat-val">{salah}</span>
            </div>
            <div className="stat-card gold">
              <span className="stat-label">SKOR</span>
              <span className="stat-val">{skor}</span>
            </div>
          </div>

          {/* Question Box */}
          <div className="question-card">
            <p className="question-text">{currentQ.text}</p>
            <div className="choices-grid">
              {currentQ.choices.map((c, i) => (
                <button key={i} className={`btn-choice choice-${i}`} onClick={() => handleAnswer(c)}>
                  {typeof c === 'number' && c > 0 ? `${c}` : c}
                </button>
              ))}
            </div>
          </div>

          {/* Leaderboard Toggle */}
          <button className="btn-toggle-lb" onClick={() => setShowLeaderboard(!showLeaderboard)}>
            🏆 {showLeaderboard ? 'SEMBUNYIKAN PERINGKAT' : 'LIHAT PERINGKAT'}
          </button>

          {showLeaderboard && (
            <div className="leaderboard-card">
              <h3>🏆 LEADERBOARD ROOM</h3>
              <table className="lb-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>NAMA</th>
                    <th>KELAS</th>
                    <th>SKOR</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.map((p, index) => (
                    <tr key={p.id} className={p.id === user?.id ? 'my-row' : ''}>
                      <td>{index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : index + 1}</td>
                      <td>{p.nama}</td>
                      <td>{p.kelas}</td>
                      <td className="score-cell">{p.skor}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {view === 'admin' && <AdminRoomHost setView={setView} />}
    </div>
  );
}

// Komponen Admin Host
function AdminRoomHost({ setView }) {
  const [activeRoom, setActiveRoom] = useState(null);
  const [players, setPlayers] = useState([]);

  const createRoom = async () => {
    try {
      const res = await fetch(`${API_URL}/admin/create-room`, { method: 'POST' });
      const data = await res.json();
      if (data.roomCode) {
        setActiveRoom(data.roomCode);
      }
    } catch (e) {
      alert("Gagal membuat Room!");
    }
  };

  const fetchRoomPlayers = useCallback(async () => {
    if (!activeRoom) return;
    try {
      const res = await fetch(`${API_URL}/admin/players/${activeRoom}`);
      const data = await res.json();
      if (Array.isArray(data)) setPlayers(data);
      else setPlayers([]);
    } catch (e) {
      setPlayers([]);
    }
  }, [activeRoom]);

  useEffect(() => {
    if (activeRoom) {
      fetchRoomPlayers();
      const interval = setInterval(fetchRoomPlayers, 3000);
      return () => clearInterval(interval);
    }
  }, [activeRoom, fetchRoomPlayers]);

  const handleKick = async (id) => {
    if (!window.confirm("Keluarkan siswa ini?")) return;
    try {
      await fetch(`${API_URL}/admin/kick`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      fetchRoomPlayers();
    } catch (e) {
      alert("Gagal mengeluarkan siswa!");
    }
  };

  return (
    <div className="card admin-card">
      <div className="admin-header">
        <h3>👑 DASHBOARD HOST GURU</h3>
        <button className="btn-back" onClick={() => setView('login')}>← Ke Halaman Siswa</button>
      </div>

      {!activeRoom ? (
        <div className="create-room-box">
          <p>Klik tombol di bawah untuk membuat Room Game baru untuk siswa:</p>
          <button className="btn-primary" onClick={createRoom}>+ BUAT ROOM GAME BARU</button>
        </div>
      ) : (
        <div>
          <div className="room-display">
            <span>KODE ROOM GAME (PIN)</span>
            <h2>{activeRoom}</h2>
            <p>● Berikan kode 6 digit ini kepada siswa untuk bergabung</p>
          </div>

          <h4>Siswa Bergabung ({players.length}):</h4>
          <div className="table-responsive">
            <table className="lb-table">
              <thead>
                <tr>
                  <th>NAMA</th>
                  <th>KELAS</th>
                  <th>SKOR</th>
                  <th>AKSI</th>
                </tr>
              </thead>
              <tbody>
                {players.length === 0 ? (
                  <tr><td colSpan="4" style={{ textAlign: 'center' }}>Belum ada siswa yang bergabung...</td></tr>
                ) : (
                  players.map((p) => (
                    <tr key={p.id}>
                      <td>{p.nama}</td>
                      <td>{p.kelas}</td>
                      <td className="score-cell">{p.skor}</td>
                      <td>
                        <button className="btn-kick" onClick={() => handleKick(p.id)}>Kick</button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;