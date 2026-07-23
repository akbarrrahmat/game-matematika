const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const db = new sqlite3.Database('./game_database.db', (err) => {
  if (err) console.error("Database error:", err.message);
  else console.log("Database SQLite terhubung.");
});

// Buat Tabel Rooms & Players
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS rooms (
    room_code TEXT PRIMARY KEY,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS players (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    room_code TEXT,
    nama TEXT NOT NULL,
    kelas TEXT NOT NULL,
    level TEXT,
    benar INTEGER DEFAULT 0,
    salah INTEGER DEFAULT 0,
    skor INTEGER DEFAULT 0,
    status TEXT DEFAULT 'active'
  )`);
});

// 1. API ADMIN: Buat Room Baru
app.post('/api/admin/create-room', (req, res) => {
  console.log("-> Ada request buat room baru...");
  const roomCode = Math.floor(100000 + Math.random() * 900000).toString();
  
  db.run(`INSERT INTO rooms (room_code) VALUES (?)`, [roomCode], (err) => {
    if (err) {
      console.error("Gagal insert room:", err.message);
      return res.status(500).json({ error: err.message });
    }
    console.log("✅ Room berhasil dibuat:", roomCode);
    res.json({ roomCode });
  });
});

// 2. API SISWA: Join Room & Login Game
app.post('/api/login', (req, res) => {
  const { nama, kelas, level, roomCode } = req.body;

  db.get(`SELECT * FROM rooms WHERE room_code = ?`, [roomCode], (err, room) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!room) {
      return res.status(404).json({ error: "Kode Room tidak ditemukan! Minta kode dari Guru/Admin." });
    }

    db.get(`SELECT * FROM players WHERE nama = ? AND kelas = ? AND room_code = ?`, [nama, kelas, roomCode], (err, player) => {
      if (err) return res.status(500).json({ error: err.message });

      if (player) {
        if (player.status === 'kicked') {
          return res.status(403).json({ error: "Kamu telah dikeluarkan oleh Admin dari room ini!" });
        }
        db.run(`UPDATE players SET status = 'active', level = ? WHERE id = ?`, [level, player.id], () => {
          res.json({ message: "Login berhasil", player: { ...player, status: 'active', level } });
        });
      } else {
        db.run(`INSERT INTO players (room_code, nama, kelas, level, status) VALUES (?, ?, ?, ?, 'active')`, 
          [roomCode, nama, kelas, level], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ 
              message: "Berhasil masuk room", 
              player: { id: this.lastID, room_code: roomCode, nama, kelas, level, skor: 0, benar: 0, salah: 0, status: 'active' } 
            });
        });
      }
    });
  });
});

// 3. API LOGOUT SISWA
app.post('/api/logout', (req, res) => {
  const { id } = req.body;
  db.run(`UPDATE players SET status = 'logged_out' WHERE id = ?`, [id], () => {
    res.json({ success: true });
  });
});

// 4. API UPDATE SKOR
app.post('/api/update-score', (req, res) => {
  const { id, benar, salah, skor, level } = req.body;
  db.get(`SELECT status FROM players WHERE id = ?`, [id], (err, player) => {
    if (player && player.status === 'kicked') {
      return res.status(403).json({ error: "Kamu telah dikeluarkan dari room!" });
    }
    db.run(`UPDATE players SET benar = ?, salah = ?, skor = ?, level = ? WHERE id = ?`, [benar, salah, skor, level, id], (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true });
    });
  });
});

// 5. API ADMIN: Daftar siswa per room
app.get('/api/admin/players/:roomCode', (req, res) => {
  const { roomCode } = req.params;
  db.all(`SELECT * FROM players WHERE room_code = ? AND status = 'active' ORDER BY skor DESC`, [roomCode], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// 6. API ADMIN: Kick Siswa
app.post('/api/admin/kick', (req, res) => {
  const { id } = req.body;
  db.run(`UPDATE players SET status = 'kicked' WHERE id = ?`, [id], () => {
    res.json({ message: "Siswa berhasil dikeluarkan!" });
  });
});

app.listen(5000, () => console.log('Server Backend berjalan di http://localhost:5000'));