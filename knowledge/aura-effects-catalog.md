# Catálogo de Efectos de Aura — `create_aura_effect`

Catálogo completo de efectos activables mediante auras de área (ActiveAuras + MidiQOL + DAE).
Todos los ejemplos usan `create_aura_effect` como handler.

## Estructura de un cambio DAE

```json
{
  "key": "ruta.de.la.flag",
  "value": "valor",
  "mode": 5,
  "priority": 20
}
```

**Modes**: 1=Custom, 2=Multiply, 3=Add, 4=Downgrade, 5=Override/Custom (DAE)

---

## 1. Condiciones estándar de D&D 5e

Aplica una condición del SRD directamente. El token afectado recibe el icono y todos los efectos de la condición.

| Condición | Key | Value |
|---|---|---|
| Blinded | `system.traits.ci.value` | (usar status effect) |
| Charmed | `statuses` | `["charmed"]` |
| Deafened | `statuses` | `["deafened"]` |
| Frightened | `statuses` | `["frightened"]` |
| Grappled | `statuses` | `["grappled"]` |
| Incapacitated | `statuses` | `["incapacitated"]` |
| Invisible | `statuses` | `["invisible"]` |
| Paralyzed | `statuses` | `["paralyzed"]` |
| Petrified | `statuses` | `["petrified"]` |
| Poisoned | `statuses` | `["poisoned"]` |
| Prone | `statuses` | `["prone"]` |
| Restrained | `statuses` | `["restrained"]` |
| Stunned | `statuses` | `["stunned"]` |
| Unconscious | `statuses` | `["unconscious"]` |

**Ejemplo — Aura de Terror (Frightened):**
```json
{
  "actorId": "dragonId",
  "name": "Presencia Aterradora",
  "radius": 30,
  "targets": "Enemy",
  "saveAbility": "wis",
  "saveDC": 16,
  "saveCount": 1,
  "changes": [
    { "key": "statuses", "value": "frightened", "mode": 5, "priority": 20 }
  ]
}
```

---

## 2. Penalizaciones de combate (MidiQOL grants)

El namespace `flags.midi-qol.grants.*` controla ventajas/desventajas concedidas a los targets.

| Efecto | Key | Value |
|---|---|---|
| Desventaja en todos los ataques | `flags.midi-qol.grants.attack.disadvantage.all` | `1` |
| Desventaja en ataques cuerpo a cuerpo | `flags.midi-qol.grants.attack.disadvantage.mwak` | `1` |
| Desventaja en ataques a distancia | `flags.midi-qol.grants.attack.disadvantage.rsak` | `1` |
| Desventaja en ataques mágicos | `flags.midi-qol.grants.attack.disadvantage.msak` | `1` |
| Ventaja en ataques contra el target | `flags.midi-qol.grants.attack.advantage.all` | `1` |
| Ventaja en saves del target | `flags.midi-qol.grants.save.advantage.all` | `1` |
| Desventaja en saves del target | `flags.midi-qol.grants.save.disadvantage.all` | `1` |
| Desventaja en ability checks | `flags.midi-qol.grants.check.disadvantage.all` | `1` |
| Sin reacciones | `flags.midi-qol.noReactions` | `1` |
| Sin acciones bonus | `flags.midi-qol.noBonusActions` | `1` |

**Ejemplo — Aura de Debilitación (desventaja + sin reacciones):**
```json
{
  "actorId": "lichId",
  "name": "Campo de Debilitación",
  "radius": 15,
  "targets": "Enemy",
  "changes": [
    { "key": "flags.midi-qol.grants.attack.disadvantage.all", "value": "1", "mode": 5 },
    { "key": "flags.midi-qol.noReactions", "value": "1", "mode": 5 }
  ]
}
```

---

## 3. Modificaciones de ability scores

Modifica STR/DES/CON/INT/SAB/CAR directamente.

| Efecto | Key | Value | Mode |
|---|---|---|---|
| -4 STR | `system.abilities.str.value` | `-4` | 2 (Multiply) |
| -4 DEX | `system.abilities.dex.value` | `-4` | 2 |
| -4 INT | `system.abilities.int.value` | `-4` | 2 |
| +2 CON | `system.abilities.con.bonuses.value` | `2` | 3 (Add) |
| Desventaja en checks de STR | `flags.midi-qol.disadvantage.ability.check.str` | `1` | 5 |

**Ejemplo — Aura de Debilidad Mental (-4 INT):**
```json
{
  "actorId": "aberrationId",
  "name": "Niebla Mental",
  "radius": 20,
  "targets": "Enemy",
  "saveAbility": "int",
  "saveDC": 15,
  "saveCount": 1,
  "changes": [
    { "key": "system.abilities.int.value", "value": "-4", "mode": 2, "priority": 15 }
  ]
}
```

---

## 4. Modificaciones de AC

| Efecto | Key | Value | Mode |
|---|---|---|---|
| -2 AC | `system.attributes.ac.bonus` | `-2` | 3 (Add) |
| AC = 10 | `system.attributes.ac.value` | `10` | 5 (Override) |
| +1 AC (magical) | `system.attributes.ac.magicalBonus` | `1` | 3 |

**Ejemplo — Aura de Vulnerabilidad (-2 AC):**
```json
{
  "actorId": "wardenId",
  "name": "Grieta de Defensa",
  "radius": 10,
  "targets": "Enemy",
  "changes": [
    { "key": "system.attributes.ac.bonus", "value": "-2", "mode": 3, "priority": 10 }
  ]
}
```

---

## 5. Modificaciones de velocidad

| Efecto | Key | Value | Mode |
|---|---|---|---|
| -10 ft velocidad | `system.attributes.movement.bonus` | `-10` | 3 |
| Velocidad = 0 (inmovilizado) | `system.attributes.movement.all` | `0` | 5 |
| Sin vuelo | `system.attributes.movement.fly` | `0` | 5 |

**Ejemplo — Aura de Raíces (inmovilización):**
```json
{
  "actorId": "treantId",
  "name": "Raíces Atrapantes",
  "radius": 15,
  "targets": "Enemy",
  "saveAbility": "str",
  "saveDC": 14,
  "saveCount": 1,
  "changes": [
    { "key": "system.attributes.movement.all", "value": "0", "mode": 5, "priority": 30 }
  ]
}
```

---

## 6. Reducción de daño (Damage Reduction — DR)

MidiQOL soporta reducción de daño por tipo vía `flags.midi-qol.DR.*`.

| Efecto | Key | Value |
|---|---|---|
| Reduce 5 daño de todo | `flags.midi-qol.DR.all` | `5` |
| Reduce 10 daño no-mágico | `flags.midi-qol.DR.non-magical` | `10` |
| Reduce 3 daño físico | `flags.midi-qol.DR.non-physical` | `3` |
| Reduce 5 daño no-adamant | `flags.midi-qol.DR.non-adamant` | `5` |
| Reduce 5 daño no-plata | `flags.midi-qol.DR.non-silver` | `5` |

**Ejemplo — Aura de Protección (DR 5/all):**
```json
{
  "actorId": "paladinId",
  "name": "Aura de Protección",
  "radius": 10,
  "targets": "Allies",
  "changes": [
    { "key": "flags.midi-qol.DR.all", "value": "5", "mode": 5, "priority": 10 }
  ]
}
```

---

## 7. Restricciones de hechizos

| Efecto | Key | Value | Mode |
|---|---|---|---|
| No puede concentrarse | `flags.midi-qol.noConcentration` | `1` | 5 |
| Desventaja en concentration checks | `flags.midi-qol.concentration.disadvantage` | `1` | 5 |
| No puede lanzar hechizos | `flags.midi-qol.noActions` | `1` | 5 |

**Ejemplo — Aura de Silencio Arcano:**
```json
{
  "actorId": "mageId",
  "name": "Campo Anti-Mágico",
  "radius": 15,
  "targets": "Enemy",
  "changes": [
    { "key": "flags.midi-qol.noConcentration", "value": "1", "mode": 5 },
    { "key": "flags.midi-qol.grants.attack.disadvantage.all", "value": "1", "mode": 5 }
  ]
}
```

---

## 8. Ventajas/Desventajas en salvaciones

| Efecto | Key | Value |
|---|---|---|
| Ventaja en todos los saves | `flags.midi-qol.advantage.all` | `1` |
| Desventaja en todos los saves | `flags.midi-qol.disadvantage.all` | `1` |
| Ventaja en saves de SAB | `flags.midi-qol.advantage.save.wis` | `1` |
| Desventaja en saves de INT | `flags.midi-qol.disadvantage.save.int` | `1` |
| Sin desventaja (inmunidad) | `flags.midi-qol.noDisadvantage.all` | `1` |

**Ejemplo — Aura de Protección Divina (ventaja en saves):**
```json
{
  "actorId": "clericId",
  "name": "Aura de Devoción",
  "radius": 10,
  "targets": "Allies",
  "changes": [
    { "key": "flags.midi-qol.advantage.all", "value": "1", "mode": 5, "priority": 15 }
  ]
}
```

---

## 9. OverTime — Saves automáticos con daño

El flag `flags.midi-qol.OverTime` procesa saves automáticos cada turno.

### Formato del valor

```
turn=start,saveAbility=int,saveDC=16,saveCount=1remove,damageRoll=2d6,damageType=psychic,label=Nombre
```

### Campos

| Campo | Valores | Descripción |
|---|---|---|
| `turn` | `start`\|`end` | Cuándo tirar save |
| `saveAbility` | `str`\|`dex`\|`con`\|`int`\|`wis`\|`cha` | Ability de salvación |
| `saveDC` | número o @field | CD de la salvación |
| `saveCount` | `Nremove` | N saves exitosos para remover efecto |
| `failCount` | `Npermanent` | N fails para hacer permanente |
| `damageRoll` | fórmula (ej. `2d6`) | Daño si falla el save |
| `damageType` | tipo (ej. `psychic`) | Tipo de daño |
| `saveDamage` | `nodamage`\|`halve`\|`fulldamage` | Daño si save exitoso |
| `damageBeforeSave` | `true`\|`false` | Daño antes del save |
| `label` | string | Nombre mostrado en chat |
| `actionSave` | `dialog`\|`roll` | Cómo presentar el save |

### Ejemplos

**Aura de Fuego (DEX save, 1d6 fire damage cada turno):**
```json
{
  "actorId": "elementalId",
  "name": "Aura de Fuego",
  "radius": 10,
  "targets": "Enemy",
  "saveAbility": "dex",
  "saveDC": 13,
  "damageRoll": "1d6",
  "damageType": "fire",
  "saveCount": 1
}
```

**Aura de Veneno (CON save, 3d6 poison, save = half damage):**
```json
{
  "actorId": "dragonId",
  "name": "Nube Tóxica",
  "radius": 20,
  "targets": "Enemy",
  "saveAbility": "con",
  "saveDC": 18,
  "damageRoll": "3d6",
  "damageType": "poison",
  "saveCount": 1,
  "changes": [
    { "key": "flags.midi-qol.OverTime", "value": "turn=end,saveAbility=con,saveDC=18,saveCount=1remove,damageRoll=3d6,damageType=poison,saveDamage=halve,label=Nube Tóxica", "mode": 5, "priority": 20 }
  ]
}
```

---

## 10. Reacciones e iniciativa

| Efecto | Key | Value |
|---|---|---|
| Sin reacciones | `flags.midi-qol.noReactions` | `1` |
| Sin bonus actions | `flags.midi-qol.noBonusActions` | `1` |
| Desventaja en iniciativa | `flags.midi-qol.disadvantage.initiative` | `1` |
| Sin desventaja en iniciativa | `flags.midi-qol.noDisadvantage.initiative` | `1` |
| Bonus a iniciativa | `system.attributes.init.bonus` | `+2` |

---

## 11. Animaciones del aura

El handler acepta animaciones JB2A vía Sequencer directamente.

### Assets comunes

| Tipo | Path JB2A |
|---|---|
| Aura púrpura | `modules/JB2A_DnD5e/Library/Generic/Template/Circle/Aura/AuraLoop01_01_Regular_BluePurple_500x500.webm` |
| Aura azul | `modules/JB2A_DnD5e/Library/Generic/Template/Circle/Aura/AuraLoop01_01_Regular_Blue_500x500.webm` |
| Aura verde | `modules/JB2A_DnD5e/Library/Generic/Template/Circle/Aura/AuraLoop01_01_Regular_Green_500x500.webm` |
| Aura roja | `modules/JB2A_DnD5e/Library/Generic/Template/Circle/Aura/AuraLoop01_01_Regular_Red_500x500.webm` |
| Humo | `modules/JB2A_DnD5e/Library/Generic/Template/Circle/Smoke/Smoke001/001/SmokeCircleLoop001_001_GreenPurple_05ft_400x400.webm` |
| Electricidad | `modules/JB2A_DnD5e/Library/Generic/Lightning/StaticElectricity_02_Regular_Blue_400x400.webm` |

### Parámetros de animación

| Parámetro | Tipo | Default | Descripción |
|---|---|---|---|
| `file` | string | — | Path al asset JB2A |
| `tint` | string | null | Color hex (ej. `#4a0a6e`) |
| `scale` | number | 1 | Escala del efecto |
| `persist` | boolean | true | Persiste hasta detenerse |
| `attachTo` | boolean | true | Sigue al token al moverse |
| `belowTokens` | boolean | false | Renderiza debajo de tokens |

---

## 12. Recetas completas

### Aura de Terror de Dragón
```json
{
  "actorId": "dragonId",
  "name": "Presencia Aterradora",
  "radius": 30,
  "targets": "Enemy",
  "saveAbility": "wis",
  "saveDC": 17,
  "saveCount": 1,
  "changes": [
    { "key": "statuses", "value": "frightened", "mode": 5, "priority": 25 }
  ],
  "file": "modules/JB2A_DnD5e/Library/Generic/Template/Circle/Aura/AuraLoop01_01_Regular_Red_500x500.webm",
  "tint": "#8b0000",
  "scale": 4,
  "persist": true,
  "attachTo": true
}
```

### Aura Mnémica (La Guadaña)
```json
{
  "actorId": "guadanaId",
  "name": "Aura Mnémica",
  "radius": 20,
  "targets": "Enemy",
  "saveAbility": "int",
  "saveDC": 16,
  "damageRoll": "2d6",
  "damageType": "psychic",
  "saveCount": 1,
  "changes": [
    { "key": "flags.midi-qol.grants.attack.disadvantage.all", "value": "1", "mode": 5, "priority": 20 }
  ],
  "file": "modules/JB2A_DnD5e/Library/Generic/Template/Circle/Aura/AuraLoop01_01_Regular_BluePurple_500x500.webm",
  "tint": "#4a0a6e",
  "scale": 3,
  "persist": true,
  "attachTo": true
}
```

### Aura de Sanación (Allies, OverTime heal)
```json
{
  "actorId": "clericId",
  "name": "Aura de Sanación",
  "radius": 10,
  "targets": "Allies",
  "saveAbility": "con",
  "saveDC": 13,
  "damageRoll": "-1d4",
  "damageType": "healing",
  "saveCount": 99,
  "changes": [
    { "key": "flags.midi-qol.advantage.all", "value": "1", "mode": 5, "priority": 15 }
  ]
}
```

### Aura de Ralentización (speed reduction + disadvantage)
```json
{
  "actorId": "wizardId",
  "name": "Campo de Ralentización",
  "radius": 20,
  "targets": "Enemy",
  "saveAbility": "wis",
  "saveDC": 15,
  "saveCount": 1,
  "changes": [
    { "key": "system.attributes.movement.bonus", "value": "-15", "mode": 3, "priority": 25 },
    { "key": "flags.midi-qol.grants.attack.disadvantage.all", "value": "1", "mode": 5 },
    { "key": "flags.midi-qol.noReactions", "value": "1", "mode": 5 }
  ]
}
```

---

## Resumen de flags por categoría

| Categoría | Namespace | Ejemplo |
|---|---|---|
| Condiciones | `statuses` | `["stunned"]` |
| Ataque | `flags.midi-qol.grants.attack.*` | `disadvantage.all = 1` |
| Saves | `flags.midi-qol.advantage.*` / `disadvantage.*` | `save.wis = 1` |
| Ability scores | `system.abilities.*.value` | `int.value = -4` |
| AC | `system.attributes.ac.*` | `ac.bonus = -2` |
| Velocidad | `system.attributes.movement.*` | `movement.all = 0` |
| Damage reduction | `flags.midi-qol.DR.*` | `DR.all = 5` |
| Restricciones | `flags.midi-qol.no*` | `noReactions = 1` |
| OverTime | `flags.midi-qol.OverTime` | CSV format |
| Iniciativa | `flags.midi-qol.*.initiative` | `disadvantage.initiative = 1` |
