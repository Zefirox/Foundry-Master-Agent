# Roadmap — PI-Foundry

## v0.1 — Bridge + RAG (liberada)

- ✅ Bridge: Relay (HTTP+WS), Foundry module (browser), PI extension (4 tools)
- ✅ RAG: LanceDB + Transformers.js local embeddings (384-dim)
- ✅ 14 handlers tipados (create_actors, plutonium_import, play_animation, etc.)
- ✅ Auto-learning: sync_modules, analyze_module, index_knowledge
- ✅ 12 knowledge files curados (MidiQOL, Sequencer, JB2A, DAE, etc.)
- ✅ Module analysis script (static analysis batch)
- ✅ Install scripts (Linux + Windows)
- ✅ Skill con Boot Protocol + Learning Protocol

---

## v0.2 — GraphRAG + Animation Effects (liberada)

- ✅ Graphify integration: 2,133 nodes, 5,264 edges, 138 communities (6 módulos)
- ✅ `foundry_query_graph` tool (5ª tool del agente)
- ✅ `set_animation_effect` handler — Active Effects controlando Sequencer
- ✅ Múltiples animaciones por efecto (array config, un toggle)
- ✅ Active Effect lifecycle hooks (create/update/delete + createToken auto-play)
- ✅ `play_animation` fixes: `.name()` antes de `.persist()`, `attachTo`, `stop`
- ✅ `knowledge/playbook.md` — 493 líneas, 15 secciones, indexado en RAG
- ✅ `scripts/build-graph.sh` + `scripts/watch-graph.sh`
- ✅ HTML interactivo del grafo (vis-network)
- ✅ Boot Protocol actualizado con Graphify query (step 4)

---

## v0.3 — Handlers de mundo + mecánicas de combate

### Objetivo

Expandir el vocabulario de comandos para cubrir creación de escenas,
mecánicas de combate automatizadas, y ejecución de macros programáticas.

### Handlers nuevos

| Handler | Descripción | Dependencias |
|---|---|---|
| `create_scene` | Crear escenas con dimensions, grid, background | core |
| `create_tile` | Colocar tiles con triggers | Monk's Active Tile Triggers |
| `tag_tokens` | Etiquetar tokens via Tagger para agrupación lógica | Tagger |
| `roll_attack` | Ejecutar ataque via MidiQOL workflow (roll + damage + effects) | MidiQOL |
| `apply_effect` | Aplicar Active Effect a actor (DAE + Active Auras) | DAE, ActiveAuras |
| `create_macro` | Crear macros de Foundry programáticamente | core |
| `play_sound` | Reproducir sonido via Sequencer o PSFX | Sequencer |
| `roll_save` | Forzar salvación de un actor (STR/DEX/CON/INT/WIS/CHA) | core |
| `teleport_token` | Teletransportar token a coordenadas o junto a otro token | core |

### Mecánica: Cosecha de Memoria (caso de uso)

La Guadaña Mnémica (NPC creado en v0.2) necesita una macro que:
1. Acierta con Hoja Psicoquinética → `roll_attack`
2. Target salva INT → `roll_save`
3. Si falla, aplica uno de 3 efectos → `apply_effect` (reflejos/conjuros/entrenamiento robados)
4. Guadaña gana 10 temp HP → `apply_effect` (temp HP)
5. Guadaña teletransporta erráticamente → `teleport_token` (1d6 dirección, 1d6×5 ft distancia)

Esto requiere `create_macro` para generar la macro y `run_macro` para ejecutarla.

### Mecánica: Saving throw en aura proximity

Investigado en v0.2 via GraphRAG. 3 enfoques identificados:

1. **Active Auras + DAE @Call macro** (recomendado)
   - Active Auras detecta token que entra en rango
   - DAE `@Call[macroName,1]` ejecuta macro que hace `roll_save`
   - Si falla, `apply_effect` aplica stun/damage

2. **Foundry hook + MidiQOL findNearby**
   - Hook `updateToken` → `MidiQOL.findNearby()` detecta tokens en rango
   - Macro ejecuta save + effect

3. **Active Auras + midi-qol save flags**
   - Configurar flags de midi-qol en el aura effect
   - MidiQOL maneja el save automáticamente

### Archivos nuevos/modificados

| Archivo | Acción |
|---|---|
| `module/scripts/handlers/create-scene.mjs` | Nuevo handler |
| `module/scripts/handlers/create-tile.mjs` | Nuevo handler |
| `module/scripts/handlers/tag-tokens.mjs` | Nuevo handler |
| `module/scripts/handlers/roll-attack.mjs` | Nuevo handler |
| `module/scripts/handlers/apply-effect.mjs` | Nuevo handler |
| `module/scripts/handlers/create-macro.mjs` | Nuevo handler |
| `module/scripts/handlers/play-sound.mjs` | Nuevo handler |
| `module/scripts/handlers/roll-save.mjs` | Nuevo handler |
| `module/scripts/handlers/teleport-token.mjs` | Nuevo handler |
| `extension/index.ts` | Registrar nuevos comandos en schemas |
| `knowledge/playbook.md` | Nuevas recetas |

---

## v0.4 — Multi-world & multi-GM

### Objetivo

Soportar múltiples mundos y múltiples GMs conectados simultáneamente,
con aislamiento de conocimiento por mundo.

### Componentes

- **Routing por worldId en relay**: el relay mantiene un mapa de conexiones WS activas, identificadas por `{ worldId, userId }`. Cada comando se enruta al GM correcto.
- **Multi-GM**: múltiples GMs pueden conectarse al mismo mundo. El relay hace broadcast a todos los GMs del mismo mundo para operaciones de lectura, y usa el primero disponible para operaciones de escritura.
- **Aislamiento de knowledge por world**: cada mundo tiene su propio namespace en LanceDB. El RAG indexa con `metadata.worldId` y filtra búsquedas por mundo.
- **World detection automático**: el módulo pi-bridge reporta su `worldId` en el handshake. El relay lo usa para enrutar.

### Archivos nuevos/modificados

| Archivo | Acción |
|---|---|
| `relay/server.mjs` | Routing por worldId, multi-GM broadcast |
| `rag/server.mjs` | Filtro por worldId en búsquedas |
| `module/scripts/bridge-client.mjs` | Reportar worldId en handshake |
| `config/relay-config.json` | Config multi-world |

---

## v0.5 — Re-indexing pipeline

### Objetivo

Mantener el RAG y el grafo Graphify actualizados automáticamente cuando
Foundry se actualiza o se instalan nuevos módulos.

### Componentes

- **Watcher sobre Foundry docs directory**: `chokidar` o `inotifywait` detecta cambios en `foundryuserdata/Data/modules/`
- **Version detection**: comparar versión de Foundry y de módulos con un manifest guardado. Re-indexar solo si cambió.
- **Auto-reingesta RAG**: cuando se detecta un módulo nuevo/actualizado, correr `analyze_module` + `index_knowledge` automáticamente.
- **Graphify --update incremental**: reconstruir solo los nodos del módulo cambiado, no el grafo completo.
- **Webhook opcional**: endpoint HTTP en el relay para triggerar re-index desde Foundry hooks (ej: `onModuleInstall`).

### Archivos nuevos/modificados

| Archivo | Acción |
|---|---|
| `scripts/watch-foundry.sh` | Watcher con inotifywait |
| `rag/reindex.mjs` | Pipeline de re-indexación |
| `scripts/build-graph.sh` | Modo `--update` incremental (ya soportado) |
| `module/scripts/hooks/on-module-install.mjs` | Hook de Foundry |

---

## v0.6 — Combat automation & encounter builder

### Objetivo

Automatizar combates completos: initiativa, turn management, reacciones,
y construcción de encuentros balanceados.

### Componentes

- **`roll_initiative`**: tirar iniciativa para todos los tokens en la escena
- **`next_turn` / `prev_turn`**: avanzar turnos con triggers (ej: aura effects al iniciar turno)
- **`balance_encounter`**: calcular dificultad de encuentro (CR vs party level) usando DMG rules
- **`spawn_encounter`**: spawn de monstruos desde una receta JSON (grupos, posiciones, escalado)
- **Combat tracker integration**: sincronizar con el combat tracker de Foundry
- **Reaction management**: trackear reacciones usadas por turno (para Cosecha de Memoria)

### Encuentros pregenerados

- `encounters/goblin-ambush.json` — 6 goblins + 1 hobgoblin, escalado a party level
- `encounters/mnemonic-scythe.json` — La Guadaña Mnémica + adds
- `encounters/dragon-lair.json` — dragon + lair actions + legendary actions

---

## v0.7 — Web dashboard & monitoring

### Objetivo

Dashboard web para monitorear y controlar el agente sin terminal.

### Componentes

- **Dashboard HTTP** (servido por el relay en `/dashboard`):
  - Estado de servicios (relay, RAG, Graphify)
  - Logs en vivo (audit log + RAG queries)
  - Estadísticas: comandos ejecutados, latencia, tokens consumidos
  - Grafo Graphify embebido (iframe al `graph.html`)
- **Control panel**:
  - Botón "Re-index RAG"
  - Botón "Rebuild graph"
  - Toggle modules on/off
  - Gestión de knowledge files
- **Auth**: misma HMAC que el relay, sesión con cookie

---

## Timeline estimado

| Versión | Estado | Enfoque |
|---|---|---|
| v0.1 | ✅ Liberada | Bridge + RAG + auto-learning |
| v0.2 | ✅ Liberada | GraphRAG + Animation Effects + Playbook |
| v0.3 | 🔜 Próxima | Handlers de mundo + mecánicas de combate |
| v0.4 | 📋 Planeada | Multi-world & multi-GM |
| v0.5 | 📋 Planeada | Re-indexing automático |
| v0.6 | 💡 Concepto | Combat automation & encounter builder |
| v0.7 | 💡 Concepto | Web dashboard & monitoring |
