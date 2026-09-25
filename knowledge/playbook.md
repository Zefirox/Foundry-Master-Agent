# Playbook — Recetas verificadas para FoundryVTT + módulos

> Este documento contiene instrucciones probadas y verificadas para realizar
> tareas comunes con FoundryVTT V13 y sus módulos. Cada receta incluye
> el patrón correcto, pitfalls conocidos, y ejemplos funcionales.
>
> **Propósito**: Que el agente (o cualquier usuario) sepa hacer estas cosas
> correctamente sin tener que descubrir los bugs por trial and error.

---

## 1. Importar monsters desde 5etools (Plutonium)

### Patrón correcto

```
foundry_execute("plutonium_import", {
  creatures: [
    { name: "Orc", source: "MM" },
    { name: "Priest", source: "XMM" }
  ]
})
```

### Sources válidas

| Source | Descripción |
|---|---|
| `MM` | Monster Manual (2014) |
| `XMM` | Monster Manual (2024) |
| `VGM` | Volo's Guide to Monsters |
| `MPMM` | Mordenkainen Presents |
| `ToB1-2023` | Tome of Beasts 1 |

### Resultado

```json
{
  "results": [{
    "name": "Orc",
    "source": "MM",
    "actorId": "qfseZg4ENR1ZrfXt",
    "items": ["Greataxe", "Javelin (Melee)", "Javelin (Ranged)", "Aggressive", "Hide Armor"],
    "success": true
  }]
}
```

### Notas
- Plutonium importa stats, acciones, traits, items y sprites completos
- Es **lento** (puede tardar 10-30s por creature) — el relay tiene timeout de 120s
- El `actorId` retornado se usa para `place_tokens` y `set_animation_effect`
- Preferir `plutonium_import` sobre `create_actors` para monsters canon

---

## 2. Colocar tokens en la escena

### Patrón correcto

```
foundry_execute("place_tokens", {
  tokens: [
    { actorId: "qfseZg4ENR1ZrfXt", x: 1000, y: 1000 },
    { actorId: "otroActorId", x: 1500, y: 1200 }
  ]
})
```

### Notas
- `x` e `y` son coordenadas en píxeles del canvas
- Si no se especifica `sceneId`, usa la escena activa
- Retorna `tokenIds` array y `sceneId`

---

## 3. Animaciones con Sequencer + JB2A

### ⚠️ Pitfalls críticos (aprendidos por trial and error)

1. **`.name()` debe llamarse ANTES de `.persist()`** — si no, el effect no tiene
   nombre y no puede ser detenido con `endEffects({ name })`

2. **`.attachTo(token)` para que siga al token** — `.atLocation(token)` deja la
   animación en posición fija

3. **`Sequencer.EffectManager.endEffects({ name })`** detiene por nombre —
   `endAllEffects()` detiene todo

### Patrón correcto: animación simple

```
foundry_execute("play_animation", {
  tokenId: "an3n71f6nNE9VGYc",
  file: "modules/JB2A_DnD5e/Library/Generic/Template/Circle/Aura/AuraLoop01_01_Regular_BluePurple_500x500.webm",
  tint: "#cc0000",
  scale: 2,
  persist: true,
  attachTo: true,
  name: "mi-animacion"
})
```

### Patrón correcto: detener animación

```
foundry_execute("play_animation", { stop: true })                    // detener todo
foundry_execute("play_animation", { stop: true, name: "mi-animacion" }) // detener por nombre
```

### JB2A: paths de assets comunes

| Tipo | Path | Uso |
|---|---|---|
| Aura loop | `Library/Generic/Template/Circle/Aura/AuraLoop01_01_Regular_BluePurple_500x500.webm` | Auras persistentes |
| Electricidad | `Library/Generic/Lightning/StaticElectricity_02_Regular_Blue_400x400.webm` | Efectos eléctricos |
| Lightning ball | `Library/Generic/Lightning/LightningBall_01_Regular_Blue_400x400.webm` | Orbes de relámpago |
| Electric arc | `Library/Generic/Lightning/ElectricArc01_01_Regular_Blue_1600x500.webm` | Arcos eléctricos |

> Los assets JB2A son azules por defecto — usar `tint` para cambiar el color.
> Ej: `tint: "#cc0000"` para rojo carmesí, `tint: "#ff3300"` para rojo brillante.

### Escala

| Scale | Radio aproximado | Nota |
|---|---|---|
| 1 | 5ft | Tamaño del asset original |
| 2 | 10ft | Doble del original |
| 3 | 15ft | Triple del original |

---

## 4. Animaciones controladas por Active Effects (toggle on/off)

### Concepto

Un Active Effect en el actor almacena la config de animación en sus flags.
Los hooks del pi-bridge detectan cuando el effect se activa/desactiva y
reproducen/detienen las animaciones automáticamente.

### Patrón correcto: múltiples animaciones en un solo effect

```
foundry_execute("set_animation_effect", {
  actorId: "qfseZg4ENR1ZrfXt",
  name: "Aura Carmesí Electrificada",
  animations: [
    {
      file: "modules/JB2A_DnD5e/Library/Generic/Template/Circle/Aura/AuraLoop01_01_Regular_BluePurple_500x500.webm",
      tint: "#cc0000",
      scale: 2,
      persist: true,
      attachTo: true
    },
    {
      file: "modules/JB2A_DnD5e/Library/Generic/Lightning/StaticElectricity_02_Regular_Blue_400x400.webm",
      tint: "#ff3300",
      scale: 1.5,
      persist: true,
      attachTo: true
    }
  ]
})
```

### Cómo funciona

1. El handler crea un Active Effect con `flags.pi-bridge.animations = [...]`
2. Hook `createActiveEffect` → reproduce todas las animaciones
3. Hook `updateActiveEffect` (toggle disabled) → reproduce o detiene
4. Hook `deleteActiveEffect` → detiene todas
5. Hook `createToken` → reproduce automáticamente si el actor tiene effects activos

### Ventajas

- **Toggle on/off** desde la UI de Foundry (ficha del actor → pestaña Effects)
- **Múltiples animaciones** controladas por un solo toggle
- **Auto-play** al colocar un token nuevo del actor
- **Auto-cleanup** al borrar el token (Sequencer + attachTo)
- La config viaja con el actor, no con el token

### Estructura interna de flags

```json
{
  "flags": {
    "pi-bridge": {
      "animations": [
        {
          "file": "modules/JB2A_DnD5e/...",
          "tint": "#cc0000",
          "scale": 2,
          "persist": true,
          "attachTo": true,
          "belowTokens": true,
          "name": "anim-<actorId>-<effectName>-0"
        }
      ]
    }
  }
}
```

---

## 5. GraphRAG — Cómo investigar módulos

### Dos tipos de búsqueda

| Tool | Tipo | Cuándo usar | Ejemplo |
|---|---|---|---|
| `foundry_search_docs` | Semántico | "Cómo usar X" | "Sequencer effect animation play" |
| `foundry_query_graph` | Estructural | "Qué llama a X" | "What calls rollDamage?" |

### Patrón: investigar antes de actuar

```
1. foundry_query_graph("What classes and methods does <module> have?")
   → entiende la estructura (call graph, jerarquía)

2. foundry_search_docs("<specific API usage>", { module: "<module>" })
   → encuentra la documentación de cada método

3. Combina: estructura del grafo + documentación del RAG
```

### Ejemplo real: entender Sequencer

```
foundry_query_graph("Sequencer EffectSection file tint scale attachTo play")
→ revela: EffectSection → HasFiles, HasTint, HasScale, HasLocation (mixins)

foundry_search_docs("attachTo token follow movement", { module: "sequencer" })
→ revela: "A smart method that can take a reference to an object to attach an effect to"
```

---

## 6. Añadir items a actors

### Patrón correcto

```
foundry_execute("add_items", {
  items: [
    {
      actorId: "qfseZg4ENR1ZrfXt",
      name: "Aura Carmesí",
      type: "feat",
      description: "Aura roja electrificada que daña a enemigos cercanos"
    }
  ]
})
```

### Types válidos

`weapon`, `feat`, `equipment`, `consumable`, `spell`, `tool`, `loot`, `class`, `background`, `race`, `subclass`

---

## 7. Crear entradas de diario

### Patrón correcto

```
foundry_execute("create_journal", {
  entries: [
    {
      name: "Encuentro: Orco Electrificado",
      content: "<h2>Orco</h2><p>Aura roja + electricidad persistente.</p>"
    }
  ]
})
```

---

## 8. Ejecutar múltiples comandos en batch

### Patrón correcto

```
foundry_execute("execute_batch", {
  commands: [
    { command: "plutonium_import", args: { creatures: [{ name: "Orc", source: "MM" }] } },
    { command: "create_journal", args: { entries: [{ name: "Encuentro", content: "..." }] } }
  ]
})
```

### Notas
- Los comandos se ejecutan en secuencia
- Útil para reducir round-trips cuando se crean múltiples cosas

---

## 9. Auto-learning de módulos nuevos

### Flujo

```
1. foundry_execute("sync_modules")
   → detecta módulos desconocidos o versiones distintas

2. foundry_execute("analyze_module", { moduleId: "nuevo-modulo" })
   → extrae: globals, hooks, classes, publicMethods, readme

3. Sintetizar conocimiento en markdown

4. foundry_execute("index_knowledge", { module: "nuevo-modulo", content: "<markdown>" })
   → persiste en RAG para futuras sesiones
```

---

## 10. Active Auras — Efectos por proximidad

### Configuración de un aura

Crear un Active Effect con estos flags:

```json
{
  "flags": {
    "ActiveAuras": {
      "isAura": true,
      "aura": "Enemies",
      "radius": 10,
      "alignment": "enemy"
    }
  }
}
```

### Flags

| Flag | Valores | Descripción |
|---|---|---|
| `isAura` | `true` | Marca el efecto como aura |
| `aura` | `"Allies"`, `"Enemies"`, `"All"` | Quién se ve afectado |
| `radius` | número (ft) | Radio del aura |
| `alignment` | `"friend"`, `"enemy"`, `"neutral"` | Alineación del afectado |

### Cadena interna (descubierta via Graphify)

```
Token se mueve
  → AAHooks.updateTokenHook()
    → CollateAuras()
      → AAMeasure → getDistance()
        → ActiveAuras.UpdateToken()
          → aplica/remueve Active Effect
```

---

## 11. DAE — Dynamic Active Effects

### Campos comunes

```
system.abilities.str.bonuses.check   +1d4    // Bonificador a checks de STR
system.attributes.ac.bonus            +1      // +1 a AC
system.bonuses.weapon.damage          +1d4    // +1d4 a weapon damage
```

### Llamar macros desde effects

```
@Call[macroName,1]    // Llamar macro al aplicar efecto
@Call[macroName,0]    // Llamar macro al remover efecto
```

---

## 12. MidiQOL — Saving throws y combate

### API útil

```js
MidiDAEEval.findNearby(token, range)        // tokens cercanos
MidiDAEEval.getDistance(token, target)       // distancia en grid
MidiDAEEval.hasCondition(actor, "poisoned")  // ¿tiene condición?
MidiQOL.addEffect({ actor, effectName: "Stunned" })  // aplicar condición
```

### Workflow hooks para saves

| Hook | Cuándo |
|---|---|
| `midi-qol.preCheckSaves` | Antes de salvaciones |
| `midi-qol.postCheckSaves` | Después de salvaciones |
| `midi-qol.postActiveEffects` | Después de aplicar efectos |

### Workflow object

```js
workflow.targets      // Set de tokens target
workflow.saves        // Set de targets que pasaron el save
workflow.failedSaves  // Set de targets que fallaron el save
workflow.hitTargets   // Set de targets acertados
```

---

## 13. Patrones completos: Encuentro con animación

### Receta: Orco con aura roja electrificada

```
Paso 1: Importar
  foundry_execute("plutonium_import", {
    creatures: [{ name: "Orc", source: "MM" }]
  })
  → actorId

Paso 2: Colocar token
  foundry_execute("place_tokens", {
    tokens: [{ actorId, x: 1000, y: 1000 }]
  })
  → tokenId

Paso 3: Crear effect con animaciones
  foundry_execute("set_animation_effect", {
    actorId,
    name: "Aura Carmesí Electrificada",
    animations: [
      { file: ".../AuraLoop01_..._500x500.webm", tint: "#cc0000", scale: 2, persist: true, attachTo: true },
      { file: ".../StaticElectricity_02_..._400x400.webm", tint: "#ff3300", scale: 1.5, persist: true, attachTo: true }
    ]
  })

Paso 4: Crear diario
  foundry_execute("create_journal", {
    entries: [{ name: "Encuentro", content: "..." }]
  })
```

### Resultado
- Token del Orco en la escena
- Aura roja + electricidad reproduciéndose
- Toggle on/off desde la ficha del actor
- Auto-play al colocar nuevos tokens del mismo actor

---

## 14. Lecciones aprendidas (pitfalls)

### Auras de área (v0.3)

| Pitfall | Síntoma | Solución |
|---|---|---|
| Aura no detecta tokens | Efecto no se aplica al entrar | Verificar `flags.ActiveAuras.isAura = true` y `radius` |
| Aura no afecta NPCs | Token enemigo no recibe el efecto | Disposición: Enemy = disposición opuesta. NPC hostil (-1) vs PJ friendly (+1). Usar `targets: "All"` para afectar a todos |
| Save no se tira | OverTime no procesa | `flags.midi-qol.OverTime` change con mode 5 (Custom/DAE) |
| Efecto no se remueve tras save | Save exitoso no quita aura | `saveCount=1remove` en el valor de OverTime |
| Daño no se aplica | Save falla pero sin daño | Incluir `damageRoll` y `damageType` en OverTime |

### Efectos on-hit (v0.3 — MidiQOL onUseMacros)

| Pitfall | Síntoma | Solución |
|---|---|---|
| `rollAbilitySave()` no existe | Macro falla silenciosamente, no hay save | dnd5e v5.x usa `actor.rollSavingThrow({ ability, target })` — devuelve array de D20Roll |
| `hitTargets` vacío (0) | Macro se ejecuta pero no procesa targets | Items creados con formato 3.x (`actionType` + `damage.parts`) no generan `hitTargets` en v5.x. Usar fallback: `targets.filter(t => damageList.some(dl => dl.targetUuid === t.uuid && dl.hpDamage > 0))` |
| Macro no se ejecuta | No aparece nada en chat | Verificar `flags.midi-qol.onUseMacroName = "[postActiveEffects]MacroName"` en el item. Confirmar con `game.macros.getName("MacroName")` |
| Daño adicional no se aplica | Save falla pero sin daño extra | Usar `await targetActor.applyDamage(dmgTotal, damageType)` — no `MidiQOL.applyTokenDamage()` |
| Condición no se aplica | Save falla pero sin condición | Crear ActiveEffect con `statuses: [conditionName]` y `flags.dae.specialDuration: ["turnEndSource"]` |
| PI extension no reconoce comando nuevo | Validation error "must be equal to constant" | Recompilar/recargar extensión PI, o usar `execute_batch` como wrapper mientras tanto |

### Sequencer

| Pitfall | Síntoma | Solución |
|---|---|---|
| No llamar `.name()` antes de `.persist()` | No se puede detener la animación por nombre | Siempre `.name(x)` antes de `.persist(true)` |
| Usar `.atLocation()` en vez de `.attachTo()` | La animación no sigue al token | Usar `.attachTo(token)` para seguimiento |
| `endEffects` vs `endEffect` | Error al detener | `endEffects({ name })` para filtrar por nombre |

### Active Effects en V13

| Pitfall | Síntoma | Solución |
|---|---|---|
| Hook `updateActiveEffect` no dispara | Toggle no funciona | Verificar que `changes.disabled !== undefined` |
| Effect creado pero animación no reproduce | Sin animación al crear | Hook `createActiveEffect` debe buscar tokens del actor en canvas |
| Token nuevo sin animación | Animación no auto-play | Hook `createToken` con `setTimeout(500)` para esperar canvas ready |

### Items a nivel mundo (v0.3)

| Pitfall | Síntoma | Solución |
|---|---|---|
| Items creados FUERA del folder | La opción `{folder}` de `createDocuments` se ignora en V13 | Asignar en los datos: `data.folder = folderId` (el raw ID), NO en las options |
| Upsert no detecta items existentes | `create_world_items` duplica items | En V13, `document.folder` es un lazy getter (objeto Folder), no el ID. Comparar `it._source.folder === folderId` (el source siempre tiene el ID plano) |
| Iconos rotos (imagen de error) | Item creado pero icono no carga | Verificar que el path exista en `foundry/resources/app/public/icons/`. Los nombres NO son intuitivos: no existe `gem-oval-purple.webp`, sí `gem-fragments-purple.webp`. Listar con `ls icons/commodities/gems/` antes de usar |
| Dos acciones de Ataque en un arma | Actividad manual + actividad del sistema duplicadas | NUNCA crear actividades manualmente (ID fijo `dnd5eactivity000`). Usar `item.createActivity("attack", { renderSheet: false })` — API oficial que rellena defaults, sort y midiProperties. El handler lo hace automáticamente para armas sin actividades |
| Actividad no se elimina con `null` | `activities: { id: null }` en update no borra | Las actividades requieren sintaxis de borrado de clave: `system.activities.-=${id}: null` (o API oficial `item.deleteActivity(id)`). El `-=` va EN LA CLAVE, no en el valor |
| Payload grande llega como string | "args must be object" en tool calls >~1000 chars | Dividir en upserts por etapas <600 chars (update de Foundry es merge: cada etapa añade su parte) |
| Folder no aparece | Items sueltos sin organización | `create_world_items` crea el folder automáticamente si no existe (busca por ID → nombre → crea) |

### Estructura de arma en dnd5e v5.x (formato nativo)

```javascript
systemData: {
  type: { value: "martialM", baseItem: "rapier" },  // categoría + arma base
  // Categorías: simpleM, simpleR, martialM, martialR, natural, improv, siege
  damage: { base: { number: 1, denomination: 8, types: ["piercing"] } },
  properties: ["fin"],  // SetField — array en create data
  rarity: "rare",
  attunement: "required",  // "" | "optional" | "required" (restricción de clase va en descripción)
  weight: { value: 2, units: "lb" },
  price: { value: 500, denomination: "gp" },
  description: { value: "<p>HTML</p>", chat: "" }
  // NO crear activities manualmente — el handler llama createActivity("attack")
}
```

### Keys DAE para bonos de conjuro (v5.x)

| Key | Efecto | Mode |
|---|---|---|
| `system.bonuses.msak.attack` | +1 ataque de conjuro cuerpo a cuerpo | 2 (Add) |
| `system.bonuses.rsak.attack` | +1 ataque de conjuro a distancia | 2 (Add) |
| `system.bonuses.spell.dc` | +1 CD de salvación de conjuros | 2 (Add) |

Estos van en un Active Effect embebido con `transfer: true` en el item — se aplica al actor cuando equipa/sintoniza el arma.

### Actividades cast (hechizos de compendio en items) — v0.3

| Pitfall | Síntoma | Solución |
|---|---|---|
| Usos no se descuentan | La actividad funciona pero el contador queda igual | El descuento requiere `consumption.targets: [{ type: "activityUses", value: "1" }]` — `uses.max` solo define el contador, el consumption target lo consume |
| Consume un slot de hechizo | El item gasta un slot del lanzador | `consumption.spellSlot: false` — el item lanza el hechizo, no el slot |
| CD del hechizo usa la del lanzador | La CD varía según quién lo lance | `spell.challenge: { save: 13, override: true }` fija la CD |
| No puedo resolver el UUID del hechizo estáticamente | Los packs LevelDB están comprimidos, `strings` no extrae los IDs | Resolver en runtime: `game.packs.get("dnd5e.spells24").index.find(i => i.name === "Entangle")` → construir `Compendium.dnd5e.spells24.Item.{_id}` |
| Actividad cast duplicada al re-ejecutar | El handler crea la actividad otra vez | El handler ahora ACTUALIZA la actividad existente (por nombre) via `item.updateActivity(id, castData)` en vez de saltarla |

### Períodos de recuperación válidos (uses.recovery)

| Valor | Significado |
|---|---|
| `"sr"` | Descanso corto (el largo también recarga) |
| `"lr"` | Solo descanso largo |
| `"recharge"` | Recarga con tirada (ej: d6 al inicio de turno) |

Formato: `recovery: [{ period: "sr", type: "recoverAll" }]`

### Patrón: castActivities en create_world_items

#### Qué construye el handler internamente

```javascript
// La actividad cast generada (API: item.createActivity("cast", castData)):
{
  name: "Abrazo de la Enredadera",
  type: "cast",
  spell: {
    uuid: "Compendium.dnd5e.spells24.Item.xxx",  // resuelto por nombre
    spellbook: false,
    challenge: { save: 13, override: true },   // CD fija
  },
  activation: { type: "action", cost: 1 },
  consumption: {
    spellSlot: false,                            // NO gasta slot del lanzador
    targets: [{ type: "activityUses", value: "1" }],  // DESCUENTA el uso
  },
  uses: {
    spent: 0, max: 1,
    recovery: [{ period: "sr", type: "recoverAll" }],
  }
}
```

#### APIs del sistema usadas (dnd5e v5.x)

| API | Uso |
|---|---|
| `item.createActivity("cast", data)` | Crea actividad con defaults correctos |
| `item.updateActivity(id, updates)` | Actualiza actividad existente (upsert) |
| `item.deleteActivity(id)` | Elimina (usa sintaxis `system.activities.-=${id}: null` en V13) |
| `pack.index.find(i => i.name === "...")` | Resuelve hechizo por nombre en runtime |

#### Foundry_execute ejemplo real (Flor de Espina)

```
foundry_execute("execute_batch", { commands: [{ command: "create_world_items",
  args: { folder: "Botín de la Guadaña", items: [{
    name: "Flor de Espina",
    type: "weapon",
    castActivities: [{
      name: "Abrazo de la Enredadera",
      spellName: "Entangle",
      saveDC: 13,
      uses: 1
    }]
  }]} }] })
```

Resultado: la Flor de Espina tiene 2 acciones — Ataque (auto-creada) y Abrazo de la Enredadera (cast de Entangle, 1 uso/descanso corto, CD 13 fija). Al usarse, MidiQOL despliega el template y tira FUE saves; el contador baja a 0.

```
foundry_execute("execute_batch", { commands: [{ command: "create_world_items",
  args: { folder: "...", items: [{
    name: "Arma con Hechizo",
    castActivities: [{
      name: "Nombre de la Acción",      // nombre visible de la actividad
      spellName: "Entangle",            // hechizo del compendio (se resuelve por nombre)
      saveDC: 13,                       // CD fija (opcional)
      level: 1,                         // nivel del hechizo (opcional)
      uses: 1,                          // usos por descanso (opcional)
      recovery: "sr"                   // "sr" | "lr" (default "sr")
    }]
  }]} }] })
```

El handler resuelve el UUID, crea la actividad cast con consumption target, y MidiQOL la procesa con su workflow completo (template, saves, concentración).

### Iconos core de Foundry (paths válidos)

Categorías disponibles en `icons/`:
- `icons/commodities/gems/` — gemas, perlas, fragmentos
- `icons/magic/unholy/` — orbes, rayos, proyectiles mágicos
- `icons/magic/perception/` — ojos, visión
- `icons/magic/symbols/` — símbolos y runas
- `icons/sundries/survival/` — cuerdas, trampas, antorchas
- `icons/sundries/scrolls/` — pergaminos
- `icons/equipment/` — armas, armaduras por zona del cuerpo
- `icons/weapons/` — armas específicas
- `icons/consumables/` — pociones, viales
- `icons/skills/` — habilidades (melee, ranged, social...)

**Verificar antes de usar:** `ls /root/foundry/resources/app/public/icons/<categoría>/`

### Plutonium

| Pitfall | Síntoma | Solución |
|---|---|---|
| Timeout en import | Error 504 | Relay timeout debe ser 120s+ |
| Source incorrecta | "Creature not found" | Verificar source válida (MM, XMM, VGM, etc.) |

---

## 16. Crear auras de área (v0.3 — ActiveAuras + MidiQOL)

### Patrón básico: aura que aplica efecto al entrar

```
foundry_execute("create_aura_effect", {
  actorId,           // actor fuente que proyecta el aura
  name: "Aura Temible",
  radius: 15,        // radio en ft
  targets: "Enemy",  // Enemy|Allies|All
  changes: [         // DAE changes que se aplican al entrar
    { key: "flags.midi-qol.grants.attack.disadvantage.all", value: "1", mode: 5 }
  ],
  ignoreSelf: true,
  wallsBlock: true
})
```

### Patrón completo: aura con save automático + daño

```
foundry_execute("create_aura_effect", {
  actorId,
  name: "Aura Mnémica",
  radius: 20,
  targets: "Enemy",
  saveAbility: "int",     // tira INT save cada turno
  saveDC: 16,
  damageRoll: "2d6",      // daño si falla el save
  damageType: "psychic",
  saveCount: 1,           // 1 save exitoso = remueve efecto
  turn: "start",          // save al inicio del turno
  changes: [
    { key: "flags.midi-qol.grants.attack.disadvantage.all", value: "1", mode: 5 }
  ],
  // Animación opcional del aura
  file: "modules/JB2A_DnD5e/Library/Generic/Template/Circle/Aura/AuraLoop01_01_Regular_BluePurple_500x500.webm",
  tint: "#4a0a6e",
  scale: 3,
  persist: true,
  attachTo: true
})
```

### Cómo funciona

1. **ActiveAuras** detecta cuando un token entra en el radio (hook `updateToken`)
2. ActiveAuras aplica los DAE `changes` al token (ej: desventaja en ataques)
3. Si `saveAbility` está seteado, **MidiQOL OverTime** tira el save cada turno
4. Si el save **falla**: aplica `damageRoll` de `damageType` y el efecto continúa
5. Si el save **success** (`saveCount` veces): remueve el efecto (escapó del aura)

### Flags de ActiveAuras

| Flag | Valores | Descripción |
|---|---|---|
| `isAura` | `true` | Marca el efecto como aura |
| `radius` | número (ft) | Radio del aura |
| `aura` | `Enemy`\|`Allies`\|`All` | A quién afecta |
| `ignoreSelf` | `boolean` | No afectarse a sí mismo |
| `wallsBlock` | `"system"`\|`"none"` | Walls bloquean el aura |

### Formato OverTime de MidiQOL

El change `flags.midi-qol.OverTime` usa formato CSV:
```
turn=start,saveAbility=int,saveDC=16,saveCount=1remove,damageRoll=2d6,damageType=psychic,label=Nombre
```

| Campo | Valores | Descripción |
|---|---|---|
| `turn` | `start`\|`end` | Cuándo tirar save |
| `saveAbility` | `int`\|`dex`\|`con`\|`str`\|`wis`\|`cha` | Ability de salvación |
| `saveDC` | número | CD de la salvación |
| `saveCount` | `Nremove` | N saves exitosos para remover |
| `damageRoll` | fórmula | Daño si falla el save |
| `damageType` | tipo | Tipo de daño |
| `saveDamage` | `nodamage`\|`halve` | Daño si save exitoso |

---

## 17. Efectos on-hit (v0.3 — MidiQOL onUseMacros)

### Patrón: save al acertar ataque

```
foundry_execute("add_on_hit_effect", {
  actorId,           // actor que posee el arma
  itemName: "Hoja Psicoquinética",
  saveAbility: "con",  // CON save
  saveDC: 14,
  condition: "poisoned", // si falla → envenenado
  durationRounds: 1,     // dura 1 round
  damageRoll: "1d6",     // daño adicional opcional si falla
  damageType: "poison"
})
```

### Cómo funciona

1. Crea una macro de Foundry con la lógica save + condición
2. Añade `flags.midi-qol.onUseMacroName = "[postActiveEffects]MacroName"` al item
3. Al usar el item → MidiQOL ejecuta la macro automáticamente tras aplicar efectos
4. La macro identifica targets dañados → tira save → aplica condición si falla

### Macro passes disponibles (item-level)

| Pass | Cuándo se ejecuta |
|---|---|
| `preAttackRoll` | Antes de tirar ataque |
| `postAttackRoll` | Después de tirar ataque |
| `preDamageRoll` | Antes de tirar daño |
| `postDamageRoll` | Después de tirar daño |
| `preActiveEffects` | Antes de aplicar efectos |
| `postActiveEffects` | Después de aplicar efectos (default) |

### Macro passes disponibles (target-level)

| Pass | Cuándo se ejecuta |
|---|---|
| `isHit` | Cuando un target es acertado |
| `isDamaged` | Cuando un target recibe daño |
| `isMissed` | Cuando un target no es acertado |
| `isAttacked` | Cuando un target es atacado |
| `isSaveSuccess` | Cuando un target supera un save |
| `isSaveFailure` | Cuando un target falla un save |

### API dnd5e v5.x para saves

```javascript
// CORRECTO — dnd5e v5.x
const saveRolls = await actor.rollSavingThrow({ ability: "con", target: 14 });
const saveTotal = saveRolls?.[0]?.total ?? 0;
const saved = saveTotal >= 14;

// INCORRECTO — dnd5e 3.x (no existe en v5.x)
const saveRoll = await actor.rollAbilitySave("con"); // ❌ TypeError
```

### Identificar targets dañados (fallback para items sin activities)

```javascript
// hitTargets puede estar vacío en items creados con formato 3.x
// Usar targets + damageList como fallback
const hitTargets = (macroData.hitTargets?.length > 0)
  ? macroData.hitTargets
  : macroData.targets?.filter(t => {
      const uuid = t?.uuid ?? t?.document?.uuid;
      return macroData.damageList?.some(dl =>
        dl.targetUuid === uuid && (dl.hpDamage > 0 || dl.tempDamage > 0)
      );
    }) ?? [];
```

### Aplicar condición on-hit

```javascript
const effectData = {
  name: "Poisoned",
  icon: "icons/svg/poison.svg",
  statuses: ["poisoned"],
  duration: { rounds: 1 },
  flags: {
    dae: { specialDuration: ["turnEndSource"] },
    "midi-qol": { isCondition: true }
  },
  origin: item.uuid
};
await targetActor.createEmbeddedDocuments("ActiveEffect", [effectData]);
```

### Aplicar daño adicional on-hit

```javascript
// dnd5e v5.x API
const dmgRoll = await new Roll("1d6").roll();
await targetActor.applyDamage(dmgRoll.total, "poison");
```

---

## 18. Crear armas mágicas a nivel mundo (v0.3 — patrón por etapas)

### Arquitectura

El handler `create_world_items` con upsert: primera llamada crea, siguientes actualizan (merge de Foundry). Los payloads de tool calls >~1000 chars fallan como string, así que las armas complejas se construyen en etapas <600 chars cada una.

### Etapa 1 — Estructura base (CRA)

```
foundry_execute("execute_batch", { commands: [{ command: "create_world_items",
  args: { folder: "Botín de la Guadaña", items: [{
    name: "Nombre del Arma",
    type: "weapon",
    img: "icons/weapons/swords/...",  // verificar que existe en public/icons/
    systemData: {
      type: { value: "martialM", baseItem: "rapier" },
      rarity: "rare", attunement: "required",
      properties: ["fin"]
    }
  }]} }] })
```

### Etapa 2 — Daño, peso, precio

```
systemData: {
  damage: { base: { number: 1, denomination: 8, types: ["piercing"] } },
  weight: { value: 2, units: "lb" },
  price: { value: 500, denomination: "gp" }
}
```

### Etapa 3 — Effects (transfer al equipar)

```
effects: [{
  name: "Nombre del Effect",
  transfer: true,
  changes: [
    { key: "system.bonuses.msak.attack", value: "1", mode: 2 },
    { key: "system.bonuses.spell.dc", value: "1", mode: 2 }
  ]
}]
```

### Etapa 4 — Descripción (compacta, <450 chars)

```
systemData: { description: { value: "<p><em>Rare (attunement: ...)</em></p><ul><li><b>Feature.</b> ...</li></ul>" } }
```

### Nota: NO crear actividades

El handler auto-crea la acción de Ataque para armas sin actividades via `item.createActivity("attack")` (API oficial del sistema). Nunca enviar `activities` en systemData salvo que sepa exactamente lo que se hace — causa duplicados.

### Para borrar una actividad (upsert)

```
systemData: { activities: { "-=ACTIVITY_ID": null } }  // el -= va EN LA CLAVE
```

---

## 15. Comandos disponibles (referencia rápida)

| Comando | Descripción | Args requeridos |
|---|---|---|
| `ping` | Test de conectividad | — |
| `list_active_modules` | Lista módulos activos | — |
| `create_actors` | Crea actors | `actors: [{ name, type }]` |
| `place_tokens` | Coloca tokens | `tokens: [{ actorId }]` |
| `create_journal` | Crea diario | `entries: [{ name }]` |
| `run_macro` | Ejecuta macro | `name` |
| `update_scene` | Actualiza escena | `data` |
| `execute_batch` | Batch de comandos | `commands: [{ command }]` |
| `add_items` | Añade items | `items: [{ actorId, name, type }]` |
| `plutonium_import` | Importa de 5etools | `creatures: [{ name }]` |
| `sync_modules` | Sincroniza módulos | — |
| `analyze_module` | Analiza un módulo | `moduleId` |
| `index_knowledge` | Persiste en RAG | `module, content` |
| `play_animation` | Reproduce animación | `tokenId, file` o `stop` |
| `set_animation_effect` | Crea effect de animación | `actorId, name, animations` o `file` |
| `create_aura_effect` | Crea aura de área (ActiveAuras + MidiQOL) | `actorId, name, radius` |
| `add_on_hit_effect` | Añade efecto on-hit con save (MidiQOL onUseMacros) | `actorId, itemName, saveAbility, saveDC, condition` |
| `create_world_items` | Crea items a nivel mundo (Items directory) | `items: [{ name, type }]`, `folder?` |

> Nota: los comandos nuevos deben ejecutarse via `execute_batch` hasta que PI se reinicie (la extensión cachea la lista de comandos al arrancar).
