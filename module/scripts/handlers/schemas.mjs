/**
 * Schemas de validación para cada comando.
 * Subconjunto de JSON Schema soportado por el mini validador en command-router.mjs
 */

export const SCHEMAS = {
  // ─── Ping (test) ─────────────────────────────────────────────
  ping: {
    type: "object",
    properties: {},
  },

  // ─── Listar módulos activos ──────────────────────────────────
  list_active_modules: {
    type: "object",
    properties: {},
  },

  // ─── Crear actors ────────────────────────────────────────────
  create_actors: {
    type: "object",
    required: ["actors"],
    properties: {
      actors: {
        type: "array",
        items: {
          type: "object",
          required: ["name", "type"],
          properties: {
            name: { type: "string" },
            type: { type: "string", enum: ["character", "npc"] },
            systemData: { type: "object" },
            img: { type: "string" },
          },
        },
      },
      folder: { type: "string" },
    },
  },

  // ─── Colocar tokens en la escena ─────────────────────────────
  place_tokens: {
    type: "object",
    required: ["tokens"],
    properties: {
      tokens: {
        type: "array",
        items: {
          type: "object",
          required: ["actorId"],
          properties: {
            actorId: { type: "string" },
            x: { type: "number" },
            y: { type: "number" },
            sceneId: { type: "string" },
            name: { type: "string" },
          },
        },
      },
    },
  },

  // ─── Crear entrada de diario ─────────────────────────────────
  create_journal: {
    type: "object",
    required: ["entries"],
    properties: {
      entries: {
        type: "array",
        items: {
          type: "object",
          required: ["name"],
          properties: {
            name: { type: "string" },
            content: { type: "string" },
            type: { type: "string", enum: ["base", "image", "pdf"] },
            folder: { type: "string" },
          },
        },
      },
    },
  },

  // ─── Ejecutar macro existente ────────────────────────────────
  run_macro: {
    type: "object",
    required: ["name"],
    properties: {
      name: { type: "string" },
      args: { type: "object" },
    },
  },

  // ─── Ejecutar batch de comandos (transacción) ────────────────
  execute_batch: {
    type: "object",
    required: ["commands"],
    properties: {
      commands: {
        type: "array",
        items: {
          type: "object",
          required: ["command"],
          properties: {
            command: { type: "string" },
            args: { type: "object" },
          },
        },
      },
    },
  },

  // ─── Actualizar scene ────────────────────────────────────────
  update_scene: {
    type: "object",
    properties: {
      sceneId: { type: "string" },
      data: { type: "object" },
    },
  },

  // ─── Importar desde Plutonium/5etools ──────────────────────
  plutonium_import: {
    type: "object",
    required: ["creatures"],
    properties: {
      creatures: {
        type: "array",
        items: {
          type: "object",
          required: ["name"],
          properties: {
            name: { type: "string" },
            source: { type: "string" },
          },
        },
      },
    },
  },

  // ─── Añadir items a actors ────────────────────────────────
  add_items: {
    type: "object",
    required: ["items"],
    properties: {
      items: {
        type: "array",
        items: {
          type: "object",
          required: ["actorId", "name", "type"],
          properties: {
            actorId: { type: "string" },
            name: { type: "string" },
            type: { type: "string", enum: ["weapon", "feat", "equipment", "consumable", "spell", "tool", "loot", "class", "background", "race", "subclass"] },
            systemData: { type: "object" },
            description: { type: "string" },
            img: { type: "string" },
          },
        },
      },
    },
  },

  // ─── Sync modules (auto-learning) ────────────────────────
  sync_modules: {
    type: "object",
    properties: {},
  },

  // ─── Analyze a specific module ────────────────────────────
  analyze_module: {
    type: "object",
    required: ["moduleId"],
    properties: {
      moduleId: { type: "string" },
    },
  },

  // ─── Index knowledge into RAG ─────────────────────────────
  index_knowledge: {
    type: "object",
    required: ["module", "content"],
    properties: {
      module: { type: "string" },
      content: { type: "string" },
      title: { type: "string" },
    },
  },

  // ─── Play animation via Sequencer ────────────────────────
  play_animation: {
    type: "object",
    properties: {
      tokenId: { type: "string" },
      file: { type: "string" },
      scale: { type: "number" },
      tint: { type: "string" },
      persist: { type: "boolean" },
      belowTokens: { type: "boolean" },
      fadeIn: { type: "number" },
      fadeOut: { type: "number" },
      attachTo: { type: "boolean" },
      stretchToTokenId: { type: "string" },
      delay: { type: "number" },
      name: { type: "string" },
      stop: { type: "boolean" },
    },
  },

  // ─── Set animation as Active Effect ────────────────────
  set_animation_effect: {
    type: "object",
    required: ["actorId", "name"],
    properties: {
      actorId: { type: "string" },
      name: { type: "string" },
      icon: { type: "string" },
      disabled: { type: "boolean" },
      // Array of animations
      animations: {
        type: "array",
        items: {
          type: "object",
          required: ["file"],
          properties: {
            file: { type: "string" },
            tint: { type: "string" },
            scale: { type: "number" },
            persist: { type: "boolean" },
            attachTo: { type: "boolean" },
            belowTokens: { type: "boolean" },
          },
        },
      },
      // Single-animation shorthand
      file: { type: "string" },
      tint: { type: "string" },
      scale: { type: "number" },
      persist: { type: "boolean" },
      attachTo: { type: "boolean" },
      belowTokens: { type: "boolean" },
    },
  },

  // ─── Crear aura effect (ActiveAuras + MidiQOL OverTime) ───
  create_aura_effect: {
    type: "object",
    required: ["actorId", "name", "radius"],
    properties: {
      actorId: { type: "string" },
      name: { type: "string" },
      radius: { type: "number" },
      targets: { type: "string" }, // Enemy|Allies|All
      saveAbility: { type: "string" }, // int|dex|con|str|wis|cha
      saveDC: { type: "number" },
      damageRoll: { type: "string" },
      damageType: { type: "string" },
      saveCount: { type: "number" },
      turn: { type: "string" }, // start|end
      changes: {
        type: "array",
        items: {
          type: "object",
          properties: {
            key: { type: "string" },
            value: { type: "string" },
            mode: { type: "number" },
            priority: { type: "number" },
          },
        },
      },
      ignoreSelf: { type: "boolean" },
      wallsBlock: { type: "boolean" },
      description: { type: "string" },
      icon: { type: "string" },
      // Animation shorthand
      file: { type: "string" },
      tint: { type: "string" },
      scale: { type: "number" },
      persist: { type: "boolean" },
      attachTo: { type: "boolean" },
      belowTokens: { type: "boolean" },
    },
  },

  // ─── Añadir efecto on-hit (MidiQOL onUseMacros) ────────────
  add_on_hit_effect: {
    type: "object",
    required: ["actorId", "saveAbility", "saveDC", "condition"],
    properties: {
      actorId: { type: "string" },
      itemName: { type: "string" },
      itemId: { type: "string" },
      saveAbility: { type: "string" },
      saveDC: { type: "number" },
      condition: { type: "string" },
      durationRounds: { type: "number" },
      macroName: { type: "string" },
      damageRoll: { type: "string" },
      damageType: { type: "string" },
      pass: { type: "string" },
    },
  },

  // ─── Crear items a nivel mundo ─────────────────────────────
  create_world_items: {
    type: "object",
    required: ["items"],
    properties: {
      items: {
        type: "array",
        items: {
          type: "object",
          required: ["name", "type"],
          properties: {
            name: { type: "string" },
            type: { type: "string" },
            systemData: { type: "object" },
            description: { type: "string" },
            img: { type: "string" },
            quantity: { type: "number" },
            weight: { type: "number" },
            price: { type: "number" },
            rarity: { type: "string" },
            effects: {
              type: "array",
              items: {
                type: "object",
                required: ["name", "changes"],
                properties: {
                  name: { type: "string" },
                  icon: { type: "string" },
                  transfer: { type: "boolean" },
                  changes: {
                    type: "array",
                    items: {
                      type: "object",
                      required: ["key", "value"],
                      properties: {
                        key: { type: "string" },
                        value: { type: "string" },
                        mode: { type: "number" },
                        priority: { type: "number" },
                      },
                    },
                  },
                },
              },
            },
            castActivities: {
              type: "array",
              items: {
                type: "object",
                required: ["name", "spellName"],
                properties: {
                  name: { type: "string" },
                  spellName: { type: "string" },
                  saveDC: { type: "number" },
                  level: { type: "number" },
                  uses: { type: "number" },
                  recovery: { type: "string" },
                },
              },
            },
          },
        },
      },
      folder: { type: "string" },
    },
  },

  // ─── Unsafe eval (escape hatch, deshabilitado por defecto) ───
  "unsafe.eval": {
    type: "object",
    required: ["code"],
    properties: {
      code: { type: "string" },
    },
  },
};
