#include <iostream>
#include <vector>
#include <cmath>
using namespace std;

const int NMAX = 8;
const double INF = 1e30;

struct Punto {
    double x, y;
};

struct Carretera {
    int a, b, peaje;
};

const Carretera carreteras[] = {
    {0,1,1}, {0,2,2}, {0,3,12}, {1,3,1}, {2,3,2},
    {3,4,5}, {4,5,2}, {4,6,5}, {4,7,2}, {5,6,1}, {6,7,2}
};
const int CANT_CARRETERAS = sizeof(carreteras) / sizeof(carreteras[0]);

Punto mapa[NMAX];
double costo[NMAX][NMAX], dinero[NMAX][NMAX], peaje[NMAX][NMAX], kilometros[NMAX][NMAX];
int siguiente[NMAX][NMAX];

double distancia(Punto a, Punto b) {
    double dx = a.x - b.x, dy = a.y - b.y;
    return sqrt(dx * dx + dy * dy);
}

// modo 0: minimiza billetes (peaje + combustible). modo 1: minimiza kilómetros.
void construir_caminos(int modo, const vector<int>& propietario) {
    for (int i = 0; i < NMAX; i++) {
        for (int j = 0; j < NMAX; j++) {
            costo[i][j] = dinero[i][j] = peaje[i][j] = kilometros[i][j] = INF;
            siguiente[i][j] = -1;
            if (i == j) {
                costo[i][j] = dinero[i][j] = peaje[i][j] = kilometros[i][j] = 0;
                siguiente[i][j] = j;
            }
        }
    }
    for (int k = 0; k < CANT_CARRETERAS; k++) {
        int a = carreteras[k].a, b = carreteras[k].b;
        if (!propietario[a] || !propietario[b]) continue;
        double km = distancia(mapa[a], mapa[b]);
        int combustible = (int)(km / 100.0);
        if (combustible * 100.0 < km) combustible++;      // redondeo hacia arriba
        double billetes = carreteras[k].peaje + combustible;

        costo[a][b] = costo[b][a] = (modo == 0 ? billetes : km);
        dinero[a][b] = dinero[b][a] = billetes;
        peaje[a][b] = peaje[b][a] = carreteras[k].peaje;
        kilometros[a][b] = kilometros[b][a] = km;
        siguiente[a][b] = b;
        siguiente[b][a] = a;
    }
    // Floyd-Warshall: costo mínimo entre cada par de bases
    for (int k = 0; k < NMAX; k++) {
        if (!propietario[k]) continue;
        for (int i = 0; i < NMAX; i++) {
            if (costo[i][k] >= INF / 2) continue;
            for (int j = 0; j < NMAX; j++) {
                if (costo[k][j] >= INF / 2) continue;
                double candidato = costo[i][k] + costo[k][j];
                if (candidato + 1e-9 < costo[i][j]) {
                    costo[i][j] = candidato;
                    dinero[i][j] = dinero[i][k] + dinero[k][j];
                    peaje[i][j] = peaje[i][k] + peaje[k][j];
                    kilometros[i][j] = kilometros[i][k] + kilometros[k][j];
                    siguiente[i][j] = siguiente[i][k];
                }
            }
        }
    }
}

// Held-Karp: devuelve costo óptimo y llena 'ruta' con posiciones (0 ... 0)
bool tsp(const vector<int>& ids, int modo, const vector<int>& propietario,
         double& mejor, vector<int>& ruta) {
    int N = ids.size();
    construir_caminos(modo, propietario);
    for (int i = 0; i < N; i++)
        for (int j = 0; j < N; j++)
            if (costo[ids[i]][ids[j]] >= INF / 2) return false;

    int estados = 1 << N;
    vector<vector<double>> memo(estados, vector<double>(N, INF));
    vector<vector<int>> transicion(estados, vector<int>(N, -1));
    memo[1][0] = 0;

    for (int mask = 1; mask < estados; mask++) {
        if (!(mask & 1)) continue;
        for (int i = 0; i < N; i++) {
            if (memo[mask][i] >= INF / 2) continue;
            for (int j = 1; j < N; j++) {
                if (mask & (1 << j)) continue;
                int nuevo = mask | (1 << j);
                double candidato = memo[mask][i] + costo[ids[i]][ids[j]];
                if (candidato < memo[nuevo][j]) {
                    memo[nuevo][j] = candidato;
                    transicion[nuevo][j] = i;
                }
            }
        }
    }

    if (N == 1) {
        mejor = 0;
        ruta = {0, 0};
        return true;
    }

    int mask = estados - 1, ultimo = -1;
    mejor = INF;
    for (int i = 1; i < N; i++) {
        double candidato = memo[mask][i] + costo[ids[i]][ids[0]];
        if (candidato < mejor) { mejor = candidato; ultimo = i; }
    }
    if (ultimo < 0 || mejor >= INF / 2) return false;

    ruta.assign(N + 1, 0);
    for (int k = N - 1; k >= 1; k--) {
        ruta[k] = ultimo;
        int anterior = transicion[mask][ultimo];
        mask ^= 1 << ultimo;
        ultimo = anterior;
    }
    return true;
}

// Camino real por carreteras entre dos bases
bool tramo(int origen, int destino, int modo, const vector<int>& propietario,
           vector<int>& camino) {
    construir_caminos(modo, propietario);
    if (siguiente[origen][destino] < 0 || costo[origen][destino] >= INF / 2) return false;
    camino.clear();
    int actual = origen;
    camino.push_back(actual);
    while (actual != destino && (int)camino.size() <= NMAX) {
        actual = siguiente[actual][destino];
        if (actual < 0) return false;
        camino.push_back(actual);
    }
    return true;
}

int main() {
    // Coordenadas de las 8 bases
    for (int i = 0; i < NMAX; i++) cin >> mapa[i].x >> mapa[i].y;

    int modo, N;
    cin >> modo >> N;              // modo: 0 = billetes, 1 = kilómetros
    vector<int> ids(N);            // bases a visitar; ids[0] es el inicio
    for (int i = 0; i < N; i++) cin >> ids[i];

    vector<int> propietario(NMAX, 1);   // todas las bases disponibles
    propietario[0] = 1;

    double mejor;
    vector<int> ruta;
    if (!tsp(ids, modo, propietario, mejor, ruta)) {
        cout << "No hay ruta posible\n";
        return 1;
    }

    cout << "Costo optimo: " << mejor << "\nRuta: ";
    for (int pos : ruta) cout << ids[pos] << " ";
    cout << "\n";

    for (size_t i = 0; i + 1 < ruta.size(); i++) {
        vector<int> camino;
        int o = ids[ruta[i]], d = ids[ruta[i + 1]];
        if (tramo(o, d, modo, propietario, camino)) {
            cout << o << " -> " << d << ": ";
            for (int c : camino) cout << c << " ";
            cout << "\n";
        }
    }
    return 0;
}