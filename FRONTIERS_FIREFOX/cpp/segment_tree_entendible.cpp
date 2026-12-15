#include <iostream>
#include <vector>
#include <climits>
using namespace std;

const int INF = INT_MAX;

int N;
vector<int> v, st, st_min;

void unir(int nodo) {
    st[nodo] = st[nodo * 2] + st[nodo * 2 + 1];
    st_min[nodo] = min(st_min[nodo * 2], st_min[nodo * 2 + 1]);
}

void crear(int nodo, int izq, int der) {
    if (izq == der) {
        st[nodo] = st_min[nodo] = v[izq];
        return;
    }
    int medio = (izq + der) / 2;
    crear(nodo * 2, izq, medio);
    crear(nodo * 2 + 1, medio + 1, der);
    unir(nodo);
}

struct Resultado {
    int suma, minimo;
};

Resultado consulta(int a, int b, int nodo, int izq, int der) {
    if (der < a || b < izq) return {0, INF};               // fuera del rango
    if (a <= izq && der <= b) return {st[nodo], st_min[nodo]}; // totalmente dentro
    int medio = (izq + der) / 2;
    Resultado l = consulta(a, b, nodo * 2, izq, medio);
    Resultado r = consulta(a, b, nodo * 2 + 1, medio + 1, der);
    return {l.suma + r.suma, min(l.minimo, r.minimo)};
}

void actualizar(int pos, int valor, int nodo, int izq, int der) {
    if (izq == der) {
        v[pos] = st[nodo] = st_min[nodo] = valor;
        return;
    }
    int medio = (izq + der) / 2;
    if (pos <= medio) actualizar(pos, valor, nodo * 2, izq, medio);
    else actualizar(pos, valor, nodo * 2 + 1, medio + 1, der);
    unir(nodo);
}

int main() {
    cin >> N;
    v.resize(N);
    st.assign(4 * N, 0);
    st_min.assign(4 * N, INF);
    for (int i = 0; i < N; i++) cin >> v[i];
    crear(1, 0, N - 1);

    int q;
    cin >> q;
    while (q--) {
        string op;
        cin >> op;
        if (op == "consulta") {            // consulta a b
            int a, b;
            cin >> a >> b;
            Resultado r = consulta(a, b, 1, 0, N - 1);
            cout << "suma=" << r.suma << " min=" << r.minimo << "\n";
        } else if (op == "actualizar") {   // actualizar pos valor
            int pos, valor;
            cin >> pos >> valor;
            actualizar(pos, valor, 1, 0, N - 1);
        }
    }
    return 0;
}