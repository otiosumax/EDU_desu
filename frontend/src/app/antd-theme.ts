import type { ThemeConfig } from 'antd'
import { antdSeed } from './antd-seed.generated'

// Ant не читает oklch(): семена выводятся из tokens.css (scripts/gen-antd-tokens.mjs).
// Всё, что здесь, — значения токенов; собственных цветов не заводим.
// Предупреждение в Cobalt — нейтральный текст, а не тёплый акцент, поэтому colorWarning = ink-2.
export const antdTheme: ThemeConfig = {
  token: {
    colorPrimary: antdSeed.accent,
    colorInfo: antdSeed.accent,
    colorLink: antdSeed.accent,
    colorSuccess: antdSeed.success,
    colorError: antdSeed.error,
    colorWarning: antdSeed.ink2,
    colorTextBase: antdSeed.ink,
    colorBgBase: antdSeed.paper,
    colorBgContainer: antdSeed.paper,
    colorBgElevated: antdSeed.paper,
    colorBgLayout: antdSeed.paper2,
    colorBorder: antdSeed.rule2,
    colorBorderSecondary: antdSeed.rule,
    colorText: antdSeed.ink,
    colorTextSecondary: antdSeed.ink2,
    colorTextTertiary: antdSeed.muted,
    colorTextQuaternary: antdSeed.muted,
    fontFamily: 'IBM Plex Sans, system-ui, sans-serif',
    fontFamilyCode: 'JetBrains Mono, ui-monospace, monospace',
    fontSize: 14,
    borderRadius: 6,
    borderRadiusLG: 8,
    borderRadiusSM: 4,
    controlHeight: 36,
    controlHeightLG: 40,
    controlHeightSM: 28,
    boxShadow: 'none',
    boxShadowSecondary: 'none',
    wireframe: false,
  },
  components: {
    Table: {
      headerBg: antdSeed.paper,
      headerColor: antdSeed.muted,
      headerSplitColor: 'transparent',
      headerBorderRadius: 0,
      borderColor: antdSeed.rule,
      rowHoverBg: antdSeed.paper2,
      rowSelectedBg: antdSeed.accentWash,
      rowSelectedHoverBg: antdSeed.accentWash,
      cellPaddingBlock: 10,
      cellPaddingBlockSM: 6,
      cellPaddingInline: 12,
    },
    Button: {
      defaultBg: antdSeed.keyFace,
      defaultBorderColor: antdSeed.rule2,
      defaultShadow: 'none',
      primaryShadow: 'none',
      fontWeight: 500,
    },
    Input: {
      activeShadow: 'none',
      hoverBorderColor: antdSeed.ink2,
      activeBorderColor: antdSeed.accent,
      paddingInline: 12,
    },
    Select: {
      optionSelectedBg: antdSeed.accentWash,
      optionActiveBg: antdSeed.paper2,
    },
    Segmented: {
      trackBg: antdSeed.paper3,
      itemSelectedBg: antdSeed.paper,
      itemColor: antdSeed.ink2,
      itemSelectedColor: antdSeed.ink,
    },
    Tabs: {
      inkBarColor: antdSeed.accent,
      itemColor: antdSeed.ink2,
      itemSelectedColor: antdSeed.ink,
      horizontalItemGutter: 24,
    },
    Modal: {
      contentBg: antdSeed.paper,
      headerBg: antdSeed.paper,
      titleColor: antdSeed.ink,
    },
    Form: {
      labelColor: antdSeed.ink2,
      labelFontSize: 14,
    },
  },
}
