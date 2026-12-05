# Asteroids

Clon del clásico arcade **Asteroids** implementado en canvas HTML5 puro, sin dependencias ni bundler.

## Descripción

Nave espacial en un campo de asteroides con envolvimiento de bordes (el espacio es toroidal). Destruye asteroides para sumar puntos: los grandes se parten en medianos, los medianos en pequeños. Algunos asteroides sueltan power-ups de velocidad, triple disparo o escudo. De vez en cuando aparece una estrella fugaz que cruza la pantalla más rápido y desaparece tras unos segundos.

## Tecnologías

- **HTML5 Canvas** — renderizado 2D
- **JavaScript (ES6+)** — lógica del juego en un solo archivo `game.js`
- Sin frameworks, sin bundler, sin dependencias

## Cómo correr

Abre `index.html` directamente en el navegador (doble clic), o usa un servidor local:

```bash
npx serve .
```

Luego visita `http://localhost:3000`.

## Controles

| Tecla     | Acción     |
| --------- | ---------- |
| `←` `→`   | Rotar nave |
| `↑`       | Propulsar  |
| `Espacio` | Disparar   |
| `S`       | Cambiar skin de la nave |

## Puntuación

| Objetivo        | Puntos |
| --------------- | ------ |
| Asteroide grande | 20     |
| Asteroide mediano | 50    |
| Asteroide pequeño | 100   |
| Estrella fugaz  | 150    |

## Características

- 3 vidas con invencibilidad temporal al reaparecer (parpadeo)
- Asteroides se parten en fragmentos más pequeños al ser destruidos
- Partículas de explosión al destruir asteroides
- Power-up **Velocidad** (cian): al recogerlo, la nave se mueve al doble durante 5 segundos; una barra cian en el HUD muestra el tiempo restante.
- Power-up **Triple disparo** (ámbar): durante 5 segundos cada disparo lanza 3 balas en abanico; una barra ámbar en el HUD muestra el tiempo restante.
- Power-up **Escudo** (verde): otorga 3 cargas que absorben impactos de asteroides y de la estrella fugaz. Cada impacto destruye la amenaza y gasta una carga; la nave queda protegida con un anillo verde alrededor y el HUD muestra las cargas restantes. Recogerlo de nuevo recarga el escudo.
- Los power-ups aparecen al destruir asteroides y expiran si no se recogen.
- Estrella fugaz: aparece ocasionalmente desde un borde, se mueve más rápido que los asteroides, otorga puntos extra al destruirla y desaparece sola tras unos segundos.
- Sistema de skins: pulsa `S` para cambiar la apariencia de la nave entre Clásica, Neón, Carmesí y Dorada. La elección se guarda en el navegador (`localStorage`) y también se refleja en los iconos de vidas del HUD.
