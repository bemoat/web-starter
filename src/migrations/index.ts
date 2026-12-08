import * as migration_20260918_151419_initial from './20260918_151419_initial'
import * as migration_20261208_104521_seo_settings from './20261208_104521_seo_settings'

export const migrations = [
  {
    up: migration_20260918_151419_initial.up,
    down: migration_20260918_151419_initial.down,
    name: '20260918_151419_initial',
  },
  {
    up: migration_20261208_104521_seo_settings.up,
    down: migration_20261208_104521_seo_settings.down,
    name: '20261208_104521_seo_settings',
  },
]
