/**
 * create_world_items — Crea items a nivel mundo (Items directory), sin actor.
 *
 * Los items creados aparecen en el sidebar de Items de Foundry y pueden:
 *   - Ser arrastrados a actores
 *   - Ser añadidos a actores via add_items o drag&drop
 *   - Ser referenciados en macros (via game.items)
 *
 * args: {
 *   items: Array<{
 *     name: string,          // nombre del item
 *     type: string,          // "weapon"|"equipment"|"consumable"|"tool"|"backpack"|"feat"|"spell"|"loot"
 *     systemData?: object,   // datos del system (dnd5e)
 *     description?: string,  // descripción (HTML)
 *     img?: string,          // icono del item
 *     quantity?: number,     // cantidad (default 1)
 *     weight?: number,       // peso
 *     price?: number,        // precio
 *     rarity?: string,       // "common"|"uncommon"|"rare"|"veryRare"|"legendary"
 *   }>,
 *   folder?: string,         // nombre o ID del folder (se crea si no existe)
 * }
 *
 * Returns: { results: Array<{ itemId, name, type, folder }> }
 */

const VALID_RARITIES = ["common", "uncommon", "rare", "veryRare", "legendary", "artifact"];

/**
 * Procesa castActivities: crea actividades de tipo "cast" que invocan hechizos
 * reales del compendio (MidiQOL los procesa con su workflow completo).
 * Resuelve el UUID del hechizo por nombre en runtime (el índice del pack se
 * carga en el cliente, no puede hacerse estáticamente).
 */
async function processCastActivities(worldItem, castActivities) {
  if (!castActivities || !Array.isArray(castActivities) || castActivities.length === 0) return;

  for (const ca of castActivities) {
    if (!ca.spellName || !ca.name) {
      throw new Error("castActivities requiere 'name' y 'spellName'.");
    }

    // Evitar duplicados: actualizar la actividad si ya existe con ese nombre
    const existingActivity = worldItem.system.activities?.find(a => a.name === ca.name);

    // Resolver el hechizo por nombre en los compendios (2024 primero, luego 2014)
    let spellUuid = null;
    for (const packId of ["dnd5e.spells24", "dnd5e.spells"]) {
      const pack = game.packs.get(packId);
      if (!pack) continue;
      if (pack.index.size === 0) await pack.getIndex();
      const entry = pack.index.find(i => i.name === ca.spellName);
      if (entry) {
        spellUuid = `Compendium.${packId}.Item.${entry._id}`;
        break;
      }
    }
    if (!spellUuid) {
      throw new Error(`Hechizo no encontrado en compendios: "${ca.spellName}"`);
    }

    // Construir los datos de la actividad cast
    const castData = {
      name: ca.name,
      spell: {
        uuid: spellUuid,
        spellbook: false,
      },
      activation: { type: "action", cost: 1, condition: "" },
      // El descuento de usos requiere un consumption target de tipo activityUses.
      // spellSlot: false — el item lanza el hechizo, NO consume un slot del lanzador.
      consumption: {
        spellSlot: false,
        targets: [{
          type: "activityUses",
          value: "1",
          scaling: { mode: "", formula: "" },
        }],
      },
    };

    // Override de la CD de salvación (challenge.save + override)
    if (ca.saveDC) {
      castData.spell.challenge = { save: ca.saveDC, override: true };
    }

    // Nivel de hechizo opcional
    if (ca.level) {
      castData.spell.level = ca.level;
    }

    // Usos por descanso (default: 1/descanso corto)
    if (ca.uses) {
      castData.uses = {
        spent: 0,
        max: ca.uses,
        recovery: [{ period: ca.recovery || "sr", type: "recoverAll" }],
      };
    }

    if (existingActivity) {
      // Actualizar la actividad existente (añade consumption, corrige uses)
      await worldItem.updateActivity(existingActivity._id, castData);
      console.log(`[pi-bridge] ✓ Actividad "${ca.name}" actualizada en ${worldItem.name}`);
    } else {
      await worldItem.createActivity("cast", castData, { renderSheet: false });
      console.log(`[pi-bridge] ✓ Actividad "${ca.name}" (cast: ${ca.spellName}) creada en ${worldItem.name}`);
    }
  }
}

export async function createWorldItems({ items, folder }) {
  if (!items || !Array.isArray(items) || items.length === 0) {
    throw new Error("Se requiere un array 'items' no vacío.");
  }

  // Resolver folder por nombre si no es un ID válido
  let folderId = null;
  if (folder) {
    // Buscar por ID primero
    const existingById = game.folders.get(folder);
    if (existingById) {
      folderId = existingById.id;
    } else {
      // Buscar por nombre
      const existingByName = game.folders.find(
        (f) => f.type === "Item" && f.name === folder
      );
      if (existingByName) {
        folderId = existingByName.id;
      } else {
        // Crear el folder
        const createdFolder = await Folder.create({
          name: folder,
          type: "Item",
          sorting: "a",
        });
        folderId = createdFolder.id;
        console.log(`[pi-bridge] ✓ Folder "${folder}" creado (ID: ${folderId})`);
      }
    }
  }

  const createData = items.map((item) => {
    if (!item.name || !item.type) {
      throw new Error(`Cada item requiere 'name' y 'type'. Item inválido: ${JSON.stringify(item)}`);
    }

    const data = {
      name: item.name,
      type: item.type,
      system: item.systemData ?? {},
    };

    // Description
    if (item.description) {
      data.system.description = { value: item.description, chat: "" };
    }

    // Icon
    if (item.img) data.img = item.img;

    // Active Effects embebidos (se transfieren al actor cuando se equipa el item)
    if (item.effects && Array.isArray(item.effects)) {
      data.effects = item.effects.map((e) => ({
        name: e.name,
        icon: e.icon || data.img,
        changes: e.changes,
        transfer: e.transfer !== false,
        disabled: false,
      }));
    }

    // Common physical item properties
    if (item.quantity !== undefined) data.system.quantity = item.quantity;
    if (item.weight !== undefined) data.system.weight = item.weight;
    if (item.price !== undefined) {
      data.system.price = { value: item.price, denomination: "gp" };
    }
    if (item.rarity) {
      if (!VALID_RARITIES.includes(item.rarity)) {
        throw new Error(`Rarity inválida: "${item.rarity}". Valores: ${VALID_RARITIES.join(", ")}`);
      }
      data.system.rarity = item.rarity;
    }

    return data;
  });

  // Upsert: actualizar items existentes con el mismo nombre en el mismo folder
  const results = [];
  const toCreate = [];
  const createdOrder = [];
  const specByName = new Map(items.map(it => [it.name, it]));

  for (const data of createData) {
    // En V13 el folder va en los datos, no en las options de createDocuments
    if (folderId) data.folder = folderId;
    else data.folder = null;

    const existing = folderId
      ? game.items.find((it) => it.name === data.name && it.type === data.type && it._source?.folder === folderId)
      : game.items.find((it) => it.name === data.name && it.type === data.type && !it._source?.folder);

    if (existing) {
      // Update existing item
      const updateData = {};
      if (data.img) updateData.img = data.img;
      if (data.system) updateData.system = data.system;
      await existing.update(updateData);
      // Replace embedded effects if provided
      if (data.effects && data.effects.length > 0) {
        await existing.deleteEmbeddedDocuments("ActiveEffect", existing.effects.map(e => e.id));
        await existing.createEmbeddedDocuments("ActiveEffect", data.effects);
      }
      // Cast activities (hechizos del compendio via actividad cast)
      await processCastActivities(existing, specByName.get(data.name)?.castActivities);
      results.push({
        itemId: existing.id,
        name: existing.name,
        type: existing.type,
        folder: folderId ? game.folders.get(folderId)?.name : null,
        quantity: existing.system.quantity ?? 1,
        updated: true,
      });
    } else {
      toCreate.push(data);
      createdOrder.push(data);
    }
  }

  // Crear los items nuevos a nivel mundo
  if (toCreate.length > 0) {
    const created = await Item.createDocuments(toCreate, {
      renderSheet: false,
    });
    for (const item of created) {
      // Garantizar que toda arma tenga una acción de Ataque (API oficial del sistema:
      // item.createActivity rellena todos los defaults correctamente)
      if (item.type === "weapon" && (item.system.activities?.size ?? 0) === 0) {
        await item.createActivity("attack", { renderSheet: false });
      }
      // Cast activities también en items recién creados
      await processCastActivities(item, specByName.get(item.name)?.castActivities);
      const src = createdOrder.find((d) => d.name === item.name);
      results.push({
        itemId: item.id,
        name: item.name,
        type: item.type,
        folder: folderId ? game.folders.get(folderId)?.name : null,
        quantity: src?.system?.quantity ?? 1,
        updated: false,
      });
    }
  }

  console.log(`[pi-bridge] ✓ ${results.length} items procesados a nivel mundo${folderId ? ` en folder "${folder}"` : ""} (${toCreate.length} nuevos, ${results.length - toCreate.length} actualizados)`);

  return {
    results,
    folderId,
    count: results.length,
    created: toCreate.length,
    updated: results.length - toCreate.length,
  };
}
