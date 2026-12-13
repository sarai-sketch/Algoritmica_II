# Solo para desarrolladores que quieran editar y regenerar el juego.
from pathlib import Path
import base64
p=Path(__file__).resolve().parent
html=(p/'interfaz/plantilla.html').read_text(encoding='utf8')
css=(p/'interfaz/styles.css').read_text(encoding='utf8')
js=(p/'interfaz/game.js').read_text(encoding='utf8')
wasm=base64.b64encode((p/'cpp/algoritmos.wasm').read_bytes()).decode('ascii')
html=html.replace('<link rel="stylesheet" href="styles.css" />','<style>\n'+css+'\n</style>')
html=html.replace('<script src="game.js"></script>','<script id="wasm-data" type="application/octet-stream">'+wasm+'</script>\n<script>\n'+js+'\n</script>')
(p/'index.html').write_text(html,encoding='utf8')
