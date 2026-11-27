JELAJAH TATA SURYA - ASTRONOVA
Project Python Flask + HTML + CSS + JavaScript + Three.js

STRUKTUR FOLDER
jelajah_tata_surya/
|-- app.py
|-- requirements.txt
|-- README.txt
|-- templates/
|   `-- index.html
`-- static/
    |-- style.css
    `-- script.js

CARA MENJALANKAN DI VS CODE (WINDOWS)
1. Instal Python jika belum tersedia.
2. Buka folder project ini di VS Code.
3. Pilih Terminal > New Terminal.
4. Jalankan:
   python -m venv venv

5. Aktifkan virtual environment:
   PowerShell:
   .\venv\Scripts\Activate.ps1

   Command Prompt:
   venv\Scripts\activate.bat

6. Instal Flask:
   pip install -r requirements.txt

7. Jalankan server:
   python app.py

8. Buka browser:
   http://127.0.0.1:5000

FUNGSI FILE
- app.py:
  Backend Python. Menyimpan data planet dan soal kuis serta menyediakan API JSON.
- templates/index.html:
  Struktur halaman website, navigasi, panel 3D, materi, dan kuis.
- static/style.css:
  Mengatur tema gelap modern, tata letak, warna, dan tampilan responsif.
- static/script.js:
  Mengambil data dari Flask, membuat scene 3D menggunakan Three.js, memilih planet,
  menampilkan informasi, dan menjalankan kuis.
- requirements.txt:
  Daftar paket Python yang diperlukan.

CATATAN PENTING
- Internet diperlukan untuk memuat Three.js dan Google Fonts dari CDN.
- Model 3D adalah ilustrasi edukasi. Jarak dan ukuran planet tidak berskala.
- Lapisan planet ditampilkan sebagai daftar skematis, bukan simulasi potongan 3D.
- Untuk menghentikan server, klik terminal lalu tekan Ctrl+C.
