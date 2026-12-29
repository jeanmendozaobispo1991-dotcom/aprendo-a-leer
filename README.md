# Aprendo a leer

App para que una niña aprenda a leer en español.

- `www/index.html`: toda la app (mapa de niveles y Casa 1, el abecedario).
- Se empaqueta para Android con Capacitor. La voz usa el texto a voz del celular (plugin `@capacitor-community/text-to-speech`).
- Cada push a `main` compila el APK en GitHub Actions y lo publica en **Releases**.

## Niveles

1. Abecedario: despertar las letras, se mezclan y hay que ordenarlas escuchando su nombre.
2. Palabras (nivel 1): la app lee lo que escribió y congela las letras correctas.
3. Escucha (nivel 2): la app lee lo que escribió, sin congelar.
4. Reto (nivel 3): palabras largas, sin ayudas.

## Créditos

- Sonidos, botones y partículas: [Kenney](https://www.kenney.nl) (CC0).
- Mapa: fondo neutro y zona polar de la Casa 1, dibujo original en SVG.
- Pingüino, iglú, bloques de hielo y paisaje del juego: dibujo original en SVG.
- Motor del juego: [Phaser](https://phaser.io) (MIT).
- Casa 2 en 3D en vivo con [Three.js](https://threejs.org) (MIT): cámara detrás del mono y del pingüino, palanca y botón de saltar (`www/casa2-3d.js`, modelos en `www/3d/modelos.js`).
- Arte 3D de la Casa 1 (pingüino y fichas): modelado con [Three.js](https://threejs.org) (MIT) en `scripts/arte3d/` (`python3 scripts/arte3d/generar.py`); letras de las fichas con [Fredoka](https://github.com/google/fonts/tree/main/ofl/fredoka) (OFL), peso medio para que los huecos de P, R y D se vean.
- Sonido de celebración al acertar: compuesto con [ZzFX](https://github.com/KilledByAPixel/ZzFX) de Frank Force (MIT); el script está en `scripts/sonido-celebracion.mjs`.
- Niños celebrando ("Kids Yay Cheer"): [Sonilo](https://sonilo.com/royalty-free-sound-effects/crowds/kids-yay-cheer), libre para uso comercial sin atribución; recortado y con desvanecimiento.

## Casa 2 · Persecución en la selva

El pingüino corre por la selva y un mono lo persigue. Toca para saltar troncos y desliza hacia abajo para agacharse bajo ramas. En cada barrera de bambú hay 3 letras: hay que arrastrar a la cerradura la que sigue del abecedario (30 s; un error quita 6 s). Si el mono lo atrapa, el juego dice qué letra seguía y se retoma desde esa barrera. Se abre al terminar la Casa 1 (o con "Abrir todas las casas" en Para papás).
- Música de persecución: compuesta con [ZzFX](https://github.com/KilledByAPixel/ZzFX) (MIT); script en `scripts/musica-persecucion.mjs`.
