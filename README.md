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
