/**
 * Plugin-side constants.
 *
 * Shared values live in `@base-board/board-core` (single source of truth —
 * the Electron app consumes the same config keys). This module re-exports
 * them so existing `./constants` imports keep working, and defines only the
 * plugin-specific ones (Bases view registration).
 */
import {
  CONFIG_KEY_COLUMNS,
  CONFIG_KEY_TAG_COLORS,
  CONFIG_KEY_BOARD_OPEN_BEHAVIOR,
  CONFIG_KEY_COLUMN_COLORS,
  CONFIG_KEY_WIP_LIMITS,
  CONFIG_KEY_BOARD_COVER_PROPERTY,
  CONFIG_KEY_CHIP_PROPERTIES,
  CONFIG_KEY_BORDER_PROPERTY,
} from "@base-board/board-core";

/** Serialized Bases view-type id. Namespaced to this plugin so it never
 * collides with Obsidian's native Bases views (native "kanban" arrived in
 * Obsidian 1.14 — upstream #62). The displayed name is "Base Board". */
export const VIEW_TYPE = "base-board";

/** Legacy view-type id used before the #62 rename. Existing boards created by
 * older Base Board versions serialize this as their view `type`. */
export const LEGACY_VIEW_TYPE = "kanban";

/** The Base Board-specific view-config keys. A `.base` view carrying any of
 * these was configured by Base Board, which lets the migration auto-identify
 * legacy `type: kanban` views that are really Base Board boards. */
export const BASE_BOARD_CONFIG_KEYS = [
  CONFIG_KEY_COLUMNS,
  CONFIG_KEY_TAG_COLORS,
  CONFIG_KEY_BOARD_OPEN_BEHAVIOR,
  CONFIG_KEY_COLUMN_COLORS,
  CONFIG_KEY_WIP_LIMITS,
  CONFIG_KEY_BOARD_COVER_PROPERTY,
  CONFIG_KEY_CHIP_PROPERTIES,
  CONFIG_KEY_BORDER_PROPERTY,
];

export {
  NO_VALUE_COLUMN,
  ORDER_PROPERTY,
  CONFIG_KEY_COLUMNS,
  CONFIG_KEY_TAG_COLORS,
  CONFIG_KEY_BOARD_OPEN_BEHAVIOR,
  CONFIG_KEY_CARD_TITLE_PROPERTY,
  CONFIG_KEY_COLUMN_COLORS,
  CONFIG_KEY_WIP_LIMITS,
  CONFIG_KEY_BOARD_COVER_PROPERTY,
  CONFIG_KEY_BOARD_USE_FIRST_EMBED,
  CONFIG_KEY_CHIP_PROPERTIES,
  CONFIG_KEY_CHIP_COLORS,
  CONFIG_KEY_CHIP_FIXED_COLORS,
  CONFIG_KEY_CHIP_SHOW_LABELS,
  CONFIG_KEY_CHIP_ICON_SHOW_LABELS,
  CONFIG_KEY_CHIP_ICONS,
  CONFIG_KEY_CHIP_STYLERULES,
  CONFIG_KEY_BORDER_PROPERTY,
  CONFIG_KEY_CHIP_PROPERTY_MODES,
  CONFIG_KEY_CHIP_NEWLINE_POSITIONS,
  DEFAULT_CHIP_COLOR,
  CHIP_NEWLINE_SENTINEL,
  UNSAFE_FILENAME_CHARS,
  sanitizeFilename,
} from "@base-board/board-core";
