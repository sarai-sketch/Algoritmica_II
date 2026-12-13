#include "algoritmos.h"

// Held-Karp exacto (programacion dinamica por subconjuntos).
// La red de caminos incorpora peajes y combustible por carretera.
// modo 0: minimiza billetes. modo 1: minimiza distancia/tiempo.
namespace {
const double INF = 1e30;
double costo[NMAX][NMAX];
double dinero[NMAX][NMAX];
double peaje[NMAX][NMAX];
double kilometros[NMAX][NMAX];
int siguiente[NMAX][NMAX];
double memo[1 << NMAX][NMAX];
int transicion[1 << NMAX][NMAX];

struct Carretera { int a, b, peaje; };
const Carretera carreteras[] = {
    {0,1,1}, {0,2,2}, {0,3,12}, {1,3,1}, {2,3,2},
    {3,4,5}, {4,5,2}, {4,6,5}, {4,7,2}, {5,6,1}, {6,7,2}
};
const int CANT_CARRETERAS = sizeof(carreteras) / sizeof(carreteras[0]);

double distancia(Punto a, Punto b) {
    double dx = a.x - b.x, dy = a.y - b.y;
    return __builtin_sqrt(dx * dx + dy * dy);
}

void construir_caminos(int modo) {
    int propietario[NMAX];
    for (int i=0; i<NMAX; i++) propietario[i] = entrada[16+i];
    propietario[0] = 1;
    for (int i=0; i<NMAX; i++) {
        for (int j=0; j<NMAX; j++) {
            costo[i][j] = dinero[i][j] = peaje[i][j] = kilometros[i][j] = INF;
            siguiente[i][j] = -1;
            if (i == j) {
                costo[i][j] = dinero[i][j] = peaje[i][j] = kilometros[i][j] = 0;
                siguiente[i][j] = j;
            }
        }
    }
    for (int k=0; k<CANT_CARRETERAS; k++) {
        int a=carreteras[k].a, b=carreteras[k].b;
        if (!propietario[a] || !propietario[b]) continue;
        double km=distancia(mapa[a],mapa[b]);
        int combustible=(int)(km/100.0);
        if (combustible*100.0 < km) combustible++;
        double billetes=carreteras[k].peaje+combustible;
        costo[a][b]=costo[b][a]=(modo==0?billetes:km);
        dinero[a][b]=dinero[b][a]=billetes;
        peaje[a][b]=peaje[b][a]=carreteras[k].peaje;
        kilometros[a][b]=kilometros[b][a]=km;
        siguiente[a][b]=b; siguiente[b][a]=a;
    }
    // Floyd-Warshall solo prepara el costo de viajar entre dos bases por carreteras.
    // El orden optimo de visita lo resuelve Held-Karp (TSP) mas abajo.
    for (int k=0; k<NMAX; k++) {
        if (!propietario[k]) continue;
        for (int i=0; i<NMAX; i++) {
            if (costo[i][k]>=INF/2) continue;
            for (int j=0; j<NMAX; j++) {
                if (costo[k][j]>=INF/2) continue;
                double candidato=costo[i][k]+costo[k][j];
                if (candidato+1e-9<costo[i][j]) {
                    costo[i][j]=candidato;
                    dinero[i][j]=dinero[i][k]+dinero[k][j];
                    peaje[i][j]=peaje[i][k]+peaje[k][j];
                    kilometros[i][j]=kilometros[i][k]+kilometros[k][j];
                    siguiente[i][j]=siguiente[i][k];
                }
            }
        }
    }
}
}

extern "C" int tsp(int N) {
    if (N<1 || N>NMAX) return 0;
    int modo=entrada[8];
    if (modo!=0 && modo!=1) return 0;
    int ids[NMAX];
    for (int i=0; i<N; i++) {
        ids[i]=entrada[i];
        if (ids[i]<0 || ids[i]>=NMAX) return 0;
    }
    construir_caminos(modo);
    int estados=1<<N;
    for (int i=0; i<N; i++) for (int j=0; j<N; j++) {
        if (costo[ids[i]][ids[j]]>=INF/2) return 0;
    }
    for (int mask=0; mask<estados; mask++) for (int i=0; i<N; i++) {
        memo[mask][i]=INF; transicion[mask][i]=-1;
    }
    memo[1][0]=0;
    // Encabezado: costo optimo, largo de ruta, ruta de posiciones y trazas DP.
    cantidad=11;
    for (int mask=1; mask<estados; mask++) {
        if (!(mask&1)) continue;
        for (int i=0; i<N; i++) {
            if (memo[mask][i]>=INF/2) continue;
            for (int j=1; j<N; j++) {
                if (mask&(1<<j)) continue;
                int nuevo=mask|(1<<j);
                double candidato=memo[mask][i]+costo[ids[i]][ids[j]];
                bool mejora=candidato<memo[nuevo][j];
                emitir(nuevo); emitir(i); emitir(j); emitir(candidato); emitir(mejora);
                if (mejora) { memo[nuevo][j]=candidato; transicion[nuevo][j]=i; }
            }
        }
    }
    if (N==1) { salida[0]=0; salida[1]=2; salida[2]=0; salida[3]=0; return 1; }
    int mask=estados-1, ultimo=-1;
    double mejor=INF;
    for (int i=1; i<N; i++) {
        double candidato=memo[mask][i]+costo[ids[i]][ids[0]];
        if (candidato<mejor) { mejor=candidato; ultimo=i; }
    }
    if (ultimo<0 || mejor>=INF/2) return 0;
    salida[0]=mejor; salida[1]=N+1; salida[2]=0; salida[2+N]=0;
    for (int k=N-1; k>=1; k--) {
        salida[2+k]=ultimo;
        int anterior=transicion[mask][ultimo];
        mask^=1<<ultimo; ultimo=anterior;
    }
    return 1;
}

extern "C" int tramo(int origen, int destino, int modo) {
    if (origen<0 || origen>=NMAX || destino<0 || destino>=NMAX || (modo!=0 && modo!=1)) return 0;
    construir_caminos(modo);
    if (siguiente[origen][destino]<0 || costo[origen][destino]>=INF/2) return 0;
    int camino[NMAX+1], n=0, actual=origen;
    camino[n++]=actual;
    while (actual!=destino && n<=NMAX) {
        actual=siguiente[actual][destino];
        if (actual<0 || n>NMAX) return 0;
        camino[n++]=actual;
    }
    cantidad=5+n;
    salida[0]=costo[origen][destino];
    salida[1]=dinero[origen][destino];
    salida[2]=peaje[origen][destino];
    salida[3]=kilometros[origen][destino];
    salida[4]=n;
    for (int i=0; i<n; i++) salida[5+i]=camino[i];
    return 1;
}
