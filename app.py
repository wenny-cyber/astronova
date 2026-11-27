# ============================================================
# JELAJAH TATA SURYA
# Backend Python menggunakan Flask
# ============================================================

import os
import json
import secrets
import hmac

from functools import wraps
from flask import (
    Flask,
    render_template,
    jsonify,
    request,
    redirect,
    url_for,
    flash,
    session
)
from werkzeug.security import check_password_hash

app = Flask(__name__)

# Kunci keamanan sesi login
app.config["SECRET_KEY"] = os.environ.get(
    "SECRET_KEY",
    "development-key-change-before-deployment"
)

# Daftar akun yang diizinkan masuk
app.config["ALLOWED_USERS"] = json.loads(
    os.environ.get("ASTRONOVA_USERS", "{}")
)

def login_required(route_function):
    @wraps(route_function)
    def wrapper(*args, **kwargs):
        if not session.get("logged_in"):
            return redirect(url_for("login"))

        return route_function(*args, **kwargs)

    return wrapper

# Data ini dikirim ke JavaScript melalui alamat /api/planets.
# Informasi planet disederhanakan untuk kebutuhan pembelajaran.
PLANETS = [
    {
        "id": "mercury", "name": "Merkurius", "english": "Mercury",
        "color": "#a9a9a9", "size": 0.38, "orbit": 5.5,
        "diameter": "4.879 km", "distance": "57,9 juta km",
        "rotation": "58,6 hari", "revolution": "88 hari",
        "kind": "Planet kebumian",
        "intro": "Merkurius adalah planet terkecil dan planet yang paling dekat dengan Matahari.",
        "composition": "Merkurius tersusun terutama dari batuan silikat dan logam. Planet ini memiliki inti besi yang sangat besar dibandingkan ukuran planetnya.",
        "layers": ["Kerak silikat", "Mantel silikat", "Inti luar logam", "Inti dalam besi padat"],
        "history": "Merkurius telah dikenal sejak zaman kuno karena dapat terlihat di langit dekat Matahari. Namanya berasal dari dewa pembawa pesan dalam mitologi Romawi.",
        "facts": ["Tidak memiliki satelit alami.", "Memiliki kawah-kawah akibat tumbukan.", "Perbedaan suhu siang dan malamnya sangat besar."]
    },
    {
        "id": "venus", "name": "Venus", "english": "Venus",
        "color": "#e5b66b", "size": 0.62, "orbit": 7.2,
        "diameter": "12.104 km", "distance": "108,2 juta km",
        "rotation": "243 hari", "revolution": "225 hari",
        "kind": "Planet kebumian",
        "intro": "Venus adalah planet kedua dari Matahari dan memiliki suhu permukaan rata-rata paling tinggi di antara planet.",
        "composition": "Venus memiliki inti logam dan mantel batuan. Atmosfernya sangat tebal dan didominasi karbon dioksida, dengan awan yang mengandung asam sulfat.",
        "layers": ["Atmosfer tebal", "Kerak batuan", "Mantel silikat", "Inti logam"],
        "history": "Venus telah diamati sejak zaman kuno. Pada 1610, Galileo mengamati fase-fase Venus menggunakan teleskop, yang membantu mendukung model tata surya berpusat pada Matahari.",
        "facts": ["Rotasinya berlawanan arah dengan sebagian besar planet.", "Awan tebalnya memerangkap panas melalui efek rumah kaca.", "Venus tidak memiliki satelit alami."]
    },
    {
        "id": "earth", "name": "Bumi", "english": "Earth",
        "color": "#3687df", "size": 0.66, "orbit": 9.0,
        "diameter": "12.742 km", "distance": "149,6 juta km",
        "rotation": "23 jam 56 menit", "revolution": "365,25 hari",
        "kind": "Planet kebumian",
        "intro": "Bumi adalah tempat tinggal manusia dan satu-satunya planet yang diketahui memiliki kehidupan.",
        "composition": "Bumi tersusun dari batuan silikat, logam, air, dan atmosfer. Atmosfernya terutama mengandung nitrogen dan oksigen.",
        "layers": ["Kerak", "Mantel", "Inti luar cair", "Inti dalam padat"],
        "history": "Bumi terbentuk sekitar 4,5 miliar tahun lalu dari materi yang mengelilingi Matahari muda. Kehidupan berkembang selama miliaran tahun berikutnya.",
        "facts": ["Sekitar 71% permukaannya tertutup air.", "Memiliki satu satelit alami, yaitu Bulan.", "Medan magnet Bumi membantu melindungi kehidupan dari partikel bermuatan dari Matahari."]
    },
    {
        "id": "mars", "name": "Mars", "english": "Mars",
        "color": "#d66b4d", "size": 0.49, "orbit": 10.9,
        "diameter": "6.779 km", "distance": "227,9 juta km",
        "rotation": "24 jam 37 menit", "revolution": "687 hari",
        "kind": "Planet kebumian",
        "intro": "Mars dikenal sebagai Planet Merah karena permukaannya mengandung banyak mineral besi yang teroksidasi.",
        "composition": "Mars merupakan planet batuan dengan inti logam, mantel, dan kerak. Atmosfernya tipis serta didominasi karbon dioksida.",
        "layers": ["Atmosfer tipis", "Kerak", "Mantel", "Inti logam"],
        "history": "Mars telah dikenal sejak zaman kuno. Sejak abad ke-20, berbagai wahana antariksa dikirim untuk mempelajari permukaan, atmosfer, dan kemungkinan adanya air pada masa lampau.",
        "facts": ["Memiliki gunung berapi Olympus Mons yang sangat besar.", "Mempunyai dua satelit kecil, Phobos dan Deimos.", "Jejak aliran air purba ditemukan pada permukaannya."]
    },
    {
        "id": "jupiter", "name": "Jupiter", "english": "Jupiter",
        "color": "#d7a77d", "size": 1.25, "orbit": 14.0,
        "diameter": "139.820 km", "distance": "778,6 juta km",
        "rotation": "9 jam 56 menit", "revolution": "11,86 tahun",
        "kind": "Raksasa gas",
        "intro": "Jupiter adalah planet terbesar di Tata Surya dan termasuk kelompok raksasa gas.",
        "composition": "Jupiter terutama terdiri dari hidrogen dan helium. Tekanan yang sangat tinggi membuat hidrogen di bagian dalam memiliki sifat seperti logam cair.",
        "layers": ["Atmosfer awan", "Hidrogen molekuler", "Hidrogen metalik", "Inti padat atau bauran unsur berat"],
        "history": "Jupiter dikenal sejak zaman kuno dan menjadi salah satu objek pertama yang diamati Galileo dengan teleskop pada 1610. Ia menemukan empat satelit besar Jupiter.",
        "facts": ["Memiliki Bintik Merah Besar, yaitu badai raksasa.", "Memiliki banyak satelit alami.", "Rotasinya sangat cepat, kurang dari 10 jam."]
    },
    {
        "id": "saturn", "name": "Saturnus", "english": "Saturn",
        "color": "#e3ca8d", "size": 1.08, "orbit": 17.2,
        "diameter": "116.460 km", "distance": "1,43 miliar km",
        "rotation": "sekitar 10,7 jam", "revolution": "29,4 tahun",
        "kind": "Raksasa gas",
        "intro": "Saturnus adalah planet keenam dari Matahari yang terkenal karena sistem cincinnya yang luas.",
        "composition": "Saturnus terutama tersusun dari hidrogen dan helium. Bagian dalamnya diperkirakan memiliki inti yang kaya unsur berat.",
        "layers": ["Atmosfer awan", "Hidrogen molekuler", "Hidrogen metalik", "Bagian inti kaya unsur berat"],
        "history": "Saturnus telah dikenal sejak zaman kuno. Galileo mengamati bentuk aneh di sekelilingnya pada 1610, sedangkan Christiaan Huygens menjelaskan bahwa struktur itu adalah cincin pada 1655.",
        "facts": ["Cincinnya tersusun dari partikel es dan batuan.", "Memiliki satelit besar bernama Titan.", "Kerapatan rata-ratanya lebih rendah daripada air."]
    },
    {
        "id": "uranus", "name": "Uranus", "english": "Uranus",
        "color": "#80d5dc", "size": 0.86, "orbit": 20.4,
        "diameter": "50.724 km", "distance": "2,87 miliar km",
        "rotation": "17 jam 14 menit", "revolution": "84 tahun",
        "kind": "Raksasa es",
        "intro": "Uranus adalah raksasa es berwarna biru kehijauan akibat metana di atmosfernya.",
        "composition": "Atmosfer Uranus mengandung hidrogen, helium, dan metana. Bagian dalamnya kaya materi seperti air, amonia, dan metana dalam kondisi bertekanan tinggi.",
        "layers": ["Atmosfer hidrogen, helium, dan metana", "Selubung kaya air, amonia, dan metana", "Inti batuan"],
        "history": "Uranus ditemukan oleh William Herschel pada 1781. Penemuan ini memperluas batas Tata Surya yang diketahui pada masa itu.",
        "facts": ["Sumbu rotasinya sangat miring, sekitar 98 derajat.", "Memiliki sistem cincin yang tipis.", "Termasuk kelompok raksasa es."]
    },
    {
        "id": "neptune", "name": "Neptunus", "english": "Neptune",
        "color": "#4777d8", "size": 0.84, "orbit": 23.5,
        "diameter": "49.244 km", "distance": "4,5 miliar km",
        "rotation": "16 jam 6 menit", "revolution": "165 tahun",
        "kind": "Raksasa es",
        "intro": "Neptunus adalah planet kedelapan dari Matahari dan termasuk kelompok raksasa es.",
        "composition": "Atmosfer Neptunus mengandung hidrogen, helium, dan metana. Bagian dalamnya kaya air, amonia, dan metana dalam kondisi bertekanan tinggi.",
        "layers": ["Atmosfer", "Selubung kaya air, amonia, dan metana", "Inti batuan"],
        "history": "Keberadaan Neptunus diprediksi melalui perhitungan matematika berdasarkan gangguan orbit Uranus. Planet ini kemudian diamati pada 1846.",
        "facts": ["Memiliki angin yang sangat kencang.", "Memiliki satelit besar bernama Triton.", "Membutuhkan sekitar 165 tahun Bumi untuk mengelilingi Matahari."]
    }
]

QUIZ = [
    {
        "question": "Planet apakah yang paling dekat dengan Matahari?",
        "options": ["Venus", "Merkurius", "Mars", "Bumi"],
        "answer": 1,
        "explanation": "Merkurius adalah planet pertama dari Matahari."
    },
    {
        "question": "Planet terbesar di Tata Surya adalah ...",
        "options": ["Saturnus", "Neptunus", "Jupiter", "Uranus"],
        "answer": 2,
        "explanation": "Jupiter merupakan planet terbesar di Tata Surya."
    },
    {
        "question": "Planet yang dikenal sebagai Planet Merah adalah ...",
        "options": ["Mars", "Venus", "Merkurius", "Bumi"],
        "answer": 0,
        "explanation": "Mars tampak kemerahan karena mineral besi teroksidasi di permukaannya."
    },
    {
        "question": "Satelit alami Bumi bernama ...",
        "options": ["Titan", "Bulan", "Phobos", "Europa"],
        "answer": 1,
        "explanation": "Bulan adalah satu-satunya satelit alami Bumi."
    },
    {
        "question": "Planet yang terkenal dengan cincin yang jelas terlihat adalah ...",
        "options": ["Mars", "Venus", "Saturnus", "Merkurius"],
        "answer": 2,
        "explanation": "Saturnus terkenal karena sistem cincinnya yang luas."
    }
]


@app.route("/login", methods=["GET", "POST"])
def login():
    if session.get("logged_in"):
        return redirect(url_for("beranda"))

    if request.method == "POST":
        username = request.form.get("username", "").strip()
        password = request.form.get("password", "")

        users = app.config["ALLOWED_USERS"]
        password_hash = users.get(username)

        if (
            password_hash
            and check_password_hash(password_hash, password)
        ):
            session.clear()
            session["logged_in"] = True
            session["username"] = username

            return redirect(url_for("beranda"))

        flash("Username atau password tidak sesuai.")

    return render_template("login.html")


@app.route("/logout")
def logout():
    session.clear()
    return redirect(url_for("login"))


@app.route("/")
@login_required
def beranda():
    return render_template("index.html")


@app.route("/api/planets")
@login_required
def api_planets():
    return jsonify(PLANETS)


@app.route("/api/quiz")
@login_required
def api_quiz():
    return jsonify(QUIZ)

from werkzeug.security import generate_password_hash

app.config["ALLOWED_USERS"] = {
    "difa_admin": generate_password_hash("najla_astronomi_baru")
}

if __name__ == "__main__":
    app.run(debug=True)

