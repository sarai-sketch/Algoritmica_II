# FRONTIERS — Edición web autónoma (C++17 / WebAssembly)

## Jugar (Windows, Firefox)
1. Extrae el ZIP.
2. Abre `index.html` de la carpeta FRONTIERS_FIREFOX con Firefox (doble clic o clic derecho > Abrir con Firefox).
3. Juega. No necesitas instalar C++, Python, Node, iniciar un servidor, ejecutar BAT/Bash ni tener Internet. No abras `interfaz/plantilla.html`: es solo la plantilla editable.

El navegador ejecuta un módulo WebAssembly previamente compilado desde los archivos C++17. El HTML contiene los bytes del módulo, CSS y JavaScript; no usa fetch, importaciones ni un servidor HTTP. Firefox no compila los archivos .cpp directamente: ejecuta el WASM ya generado. Debes tener JavaScript y WebAssembly habilitados.

## Cómo jugar
- Para atacar, haz clic primero en una base azul: será el origen. Después elige una base roja resaltada como objetivo. No se selecciona el origen automáticamente.
- Las dos capitales tienen un aro dorado y la etiqueta `CAPITAL`: Aster (azul) e Ironhold (roja).
- Reforzar: selecciona una base azul y pulsa Reforzar.
- Provisiones: abre Planificar reparto, marca las bases amigas que quieras abastecer y compara las dos rutas que calcula TSP en C++17.
- Ruta económica: Held-Karp minimiza combustible + peajes. Ruta rápida: Held-Karp minimiza distancia. El costo real de ambas incluye peajes y combustible.
- Los peajes se muestran en las carreteras como billetes. El panel de rutas muestra el total, el peaje por tramo y el combustible.
- Siguiente turno: el Dominio Rojo ataca y refuerza su frente. Puede conquistar Stonegate y avanzar hasta Aster si no defiendes tus posiciones.
- Ganas al conquistar Ironhold. Pierdes si cae Aster.

## Economía y carreteras
Los billetes son el presupuesto de operaciones. Atacar cuesta 8, reforzar cuesta 7 y cada convoy paga el combustible y los peajes de su recorrido. Al comenzar cada turno azul recibes 18 billetes; el Dominio Rojo también recibe presupuesto para sostener su ofensiva y puede reforzar sus bases avanzadas. Las rutas terrestres solo atraviesan bases controladas por Azul. El mapa usa un conjunto fijo de carreteras y peajes ficticios para que la comparación de rutas sea reproducible. El convoy no atraviesa bases controladas por el enemigo. El TSP recibe los costos de los caminos disponibles; un preprocesamiento auxiliar de caminos mínimos en C++ prepara los costos entre cada par de bases, y Held-Karp decide el orden global de visita.

## Archivos
- `index.html`: juego listo para abrir y completamente autónomo.
- `cpp/segment_tree.cpp`: suma y mínimo, consultas, actualización y trazas.
- `cpp/tsp.cpp`: Held-Karp exacto, memo por subconjuntos, reconstrucción y costos de rutas con peajes.
- `cpp/convex_hull.cpp`: orientación, Monotonic Chain y área.
- `cpp/algoritmos.h`, `cpp/puente.cpp`: interfaz de memoria y coordenadas.
- `cpp/algoritmos.wasm`: módulo compilado que ejecuta el juego.
- `interfaz/`: HTML, CSS y JavaScript editables. JS gestiona reglas, datos de la interfaz y animaciones; no resuelve los tres algoritmos.
- `generar_html.py`: herramienta opcional para reincrustar recursos después de editar.
- `tests/pruebas_wasm.js`: prueba opcional con Node.

## Para modificar el C++ (solo desarrollo; NO necesario para jugar)
Con Clang 17 y wasm-ld instalados, desde esta carpeta, ejecutar:

```sh
clang++ --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-exceptions -fno-rtti -nostdlib cpp/puente.cpp cpp/segment_tree.cpp cpp/tsp.cpp cpp/convex_hull.cpp -Wl,--no-entry -Wl,--export-memory -Wl,--export=obtener_entrada -Wl,--export=obtener_salida -Wl,--export=obtener_cantidad -Wl,--export=inicializar -Wl,--export=consultar -Wl,--export=actualizar_base -Wl,--export=nodos -Wl,--export=tsp -Wl,--export=tramo -Wl,--export=convex_hull -o cpp/algoritmos.wasm
python generar_html.py
node tests/pruebas_wasm.js
```

## Relación con el docente
Repositorio: https://github.com/rodo-code/Algoritmica-2-2026
- `Tema-01-Estructuras-Datos/Clase-04-Queries-En-Rangos/segment_tree.cpp` y `segment_tree_min.cpp`: base conceptual y estructura de recursión (nodo*2, nodo*2+1, [izq,der]). En clase quedaron pendientes las actualizaciones; se completaron aquí.
- `Tema-05-GeometriaComputacional/Intro-Geo.cpp` y `Poligono.cpp`: producto cruzado, orientación y área. La envolvente Monotonic Chain se agregó en este proyecto.
- `Tema-03-Programacion-Dinamica/Spiderman.cpp`: referencia de memoización y reconstrucción. Held-Karp es una implementación nueva, no se encontró TSP en el repositorio consultado.
- Se usaron arreglos fijos de 8 posiciones en el motor para compilar a WASM sin biblioteca estándar ni dependencias. El estilo conserva nombres, operaciones, ciclos y recursión del docente. No se afirma que TSP o Hull aparezcan completos en su repositorio.

## Complejidades
- Segment Tree: construir O(n), consultar y actualizar O(log n), espacio O(n). La suma y el mínimo se calculan juntos.
- TSP: O(n² 2^n) tiempo y O(n 2^n) espacio de DP; la traza guardada añade hasta O(n² 2^n) espacio. n máximo 8 bases, incluyendo depósito.
- Convex Hull: ordenación por mezcla O(n log n), dos barridos O(n), memoria O(n). Área O(h) para h vértices. El perímetro es una envolvente estratégica, no una frontera política exacta.
- El TSP minimiza el costo de la vuelta entre depósito y bases seleccionadas. El costo de cada tramo se prepara con las carreteras disponibles, sus peajes y combustible; los caminos enemigos quedan bloqueados. La preparación auxiliar de caminos mínimos tiene O(V³), y Held-Karp O(n² 2ⁿ).

## Validación
El módulo WASM se compiló desde C++17 y pasó las pruebas automatizadas de Segment Tree, Convex Hull, TSP económico y TSP rápido. Se compararon 510 casos TSP contra fuerza bruta, se comprobaron los peajes, la selección de caminos disponibles y la integración del HTML autónomo. En Chromium se verificaron la selección manual de origen y objetivo, la conquista, las dos alternativas de ruta, los 11 peajes y la entrega del convoy. También se probó que el Dominio Rojo puede ganar si no se actúa y que el jugador puede conquistar Ironhold con una secuencia de ataque, refuerzo y abastecimiento. No se pudo ejecutar Firefox directamente en este entorno; la apertura local en Firefox/Windows debe verificarse en tu computadora. No requiere servidor por diseño.
