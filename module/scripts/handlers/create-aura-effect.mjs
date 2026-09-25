/**
 * create_aura_effect — Crea un Active Effect que funciona como aura de área.
 *
 * Combina ActiveAuras (detección de proximidad) + MidiQOL OverTime (saves automáticos)
 * + DAE changes (efectos inmediatos) para crear auras que:
 *   - Detectan cuando un token entra en el radio
 *   - Aplican efectos automáticamente (desventaja, -AC, condiciones, etc.)
 *   - Tirán salvaciones automáticas cada turno
 *   - Aplican daño si la salvación falla
 *   - Remueven el efecto si la salvación succeeds (escapó del aura)
 *
 * args: {
 *   actorId: string,          // Actor fuente que proyecta el aura
 *   name: string,             // Nombre del efecto
 *   radius: number,           // Radio del aura en ft
 *   targets: "Enemy"|"Allies"|"All",  // A quién afecta
 *   saveAbility?: string,     // "int"|"dex"|"con"|"str"|"wis"|"cha" — si se setea, tira save cada turno
 *   saveDC?: number,          // CD de la salvación
 *   damageRoll?: string,      // Fórmula de daño ej. "2d6" (si saveAbility está seteado)
 *   damageType?: string,      // Tipo de daño ej. "psychic"
 *   saveCount?: number,       // Saves exitosos para remover efecto (default 1)
 *   turn?: "start"|"end",     // Cuándo tirar save (default "start")
 *   changes?: Array,          // DAE changes adicionales [{key, value, mode}]
 *   ignoreSelf?: boolean,     // No afectarse a sí mismo (default true)
 *   wallsBlock?: boolean,     // Walls bloquean el aura (default true)
 *   description?: string,     // Descripción del efecto
 *   icon?: string,            // Icono del efecto
 *   animation?: object,       // Config de animación { file, tint, scale, ... }
 * }
 */

export async function createAuraEffect({
  actorId,
  name,
  radius,
  targets = "Enemy",
  saveAbility,
  saveDC,
  damageRoll,
  damageType,
  saveCount = 1,
  turn = "start",
  changes = [],
  ignoreSelf = true,
  wallsBlock = true,
  description = "",
  icon,
  animation,
}) {
  if (!actorId || !name || !radius) {
    throw new Error("Se requieren 'actorId', 'name' y 'radius'.");
  }

  const actor = game.actors.get(actorId);
  if (!actor) {
    throw new Error(`Actor no encontrado: ${actorId}`);
  }

  // Construir los changes del efecto
  const effectChanges = [...changes];

  // Si se especifica saveAbility, añadir un change de OverTime de MidiQOL
  if (saveAbility && saveDC) {
    const overtimeParts = [
      `turn=${turn}`,
      `saveAbility=${saveAbility}`,
      `saveDC=${saveDC}`,
      `saveCount=${saveCount}remove`,
    ];
    if (damageRoll) {
      overtimeParts.push(`damageRoll=${damageRoll}`);
      overtimeParts.push(`damageType=${damageType || "psychic"}`);
      overtimeParts.push(`saveDamage=nodamage`);
    }
    if (name) overtimeParts.push(`label=${name}`);

    effectChanges.push({
      key: "flags.midi-qol.OverTime",
      value: overtimeParts.join(","),
      mode: 5, // Custom (DAE)
      priority: 20,
    });
  }

  // Construir las flags de ActiveAuras
  const auraFlags = {
    isAura: true,
    radius: String(radius),
    aura: targets,
    ignoreSelf,
    wallsBlock: wallsBlock ? "system" : "none",
    applied: false,
    hidden: false,
    displayTemp: false,
    isMacro: false,
    height: false,
  };

  // Construir el efecto
  const effectData = {
    name,
    icon: icon || "icons/magic/air/air-wave-swirl-purple.webp",
    changes: effectChanges,
    disabled: false,
    transfer: false,
    flags: {
      ActiveAuras: auraFlags,
    },
    description,
  };

  // Añadir animación si se especifica
  if (animation) {
    const anims = Array.isArray(animation) ? animation : [animation];
    effectData.flags["pi-bridge"] = {
      animations: anims.map((a, i) => ({
        file: a.file,
        tint: a.tint,
        scale: a.scale || 1,
        persist: a.persist !== false,
        attachTo: a.attachTo !== false,
        belowTokens: a.belowTokens || false,
        name: `anim-${actorId}-${name}-${i}`,
      })),
    };
  }

  // Crear el Active Effect en el actor
  const created = await actor.createEmbeddedDocuments("ActiveEffect", [effectData]);
  const effect = created[0];

  console.log(`[pi-bridge] ✓ Aura effect "${name}" created on ${actor.name} (radius ${radius}ft, targets ${targets})`);

  return {
    ok: true,
    actorId,
    effectId: effect.id,
    effectName: effect.name,
    radius,
    targets,
    saveAbility: saveAbility || null,
    saveDC: saveDC || null,
    changesCount: effectChanges.length,
  };
}
