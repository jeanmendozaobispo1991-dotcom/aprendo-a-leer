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
- Sonido de celebración al acertar: compuesto con [ZzFX](https://github.com/KilledByAPixel/ZzFX) de Frank Force (MIT); el script está en `scripts/sonido-celebracion.mjs`.
- Niños celebrando ("Kids Yay Cheer"): [Sonilo](https://sonilo.com/royalty-free-sound-effects/crowds/kids-yay-cheer), libre para uso comercial sin atribución; recortado y con desvanecimiento.
