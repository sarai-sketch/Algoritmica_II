#include <iostream>
#include <vector>
#include <algorithm>
#include <cmath>
using namespace std;

struct Punto {
    double x, y;
    int id;
};

// Producto cruz de (B-A) x (C-A): >0 giro antihorario, <0 horario, 0 colineal
double cruz(const Punto& A, const Punto& B, const Punto& C) {
    return (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x);
}

bool menor(const Punto& a, const Punto& b) {
    return a.x < b.x || (a.x == b.x && a.y < b.y);
}

// Construye la cadena inferior (o superior si se recorre al revés)
vector<Punto> cadena(const vector<Punto>& p, bool superior) {
    int N = p.size();
    vector<Punto> h;
    for (int k = 0; k < N; k++) {
        Punto actual = superior ? p[N - 1 - k] : p[k];
        while (h.size() >= 2 && cruz(h[h.size() - 2], h[h.size() - 1], actual) <= 0)
            h.pop_back();
        h.push_back(actual);
    }
    return h;
}

int main() {
    int N;
    cin >> N;
    vector<Punto> p(N);
    for (int i = 0; i < N; i++) {
        cin >> p[i].x >> p[i].y;
        p[i].id = i;
    }

    sort(p.begin(), p.end(), menor);
    // quitar duplicados
    p.erase(unique(p.begin(), p.end(),
            [](const Punto& a, const Punto& b) { return a.x == b.x && a.y == b.y; }),
            p.end());

    vector<Punto> h;
    if (p.size() == 1) {
        h.push_back(p[0]);
    } else if (p.size() >= 2) {
        vector<Punto> inf = cadena(p, false);
        vector<Punto> sup = cadena(p, true);
        for (size_t i = 0; i + 1 < inf.size(); i++) h.push_back(inf[i]);
        for (size_t i = 0; i + 1 < sup.size(); i++) h.push_back(sup[i]);
    }

    // Área con la fórmula del zapato (producto cruz respecto al origen)
    double area = 0;
    int m = h.size();
    for (int i = 0; i < m; i++) {
        Punto a = h[i], b = h[(i + 1) % m];
        area += a.x * b.y - a.y * b.x;
    }
    area = fabs(area) / 2;

    cout << "Area: " << area << "\n";
    cout << "Vertices (" << m << "): ";
    for (auto& v : h) cout << v.id << " ";
    cout << "\n";
    return 0;
}