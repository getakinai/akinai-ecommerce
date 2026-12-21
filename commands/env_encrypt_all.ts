import { BaseCommand, flags } from '@adonisjs/core/ace'
import { CryptPublicKey, EnvFile } from '@foadonis/crypt'
import {
  ENV_CRYPT_COMPOSE_PLAINTEXT_KEYS,
  ENV_CRYPT_ENCRYPT_KEYS,
} from '#constants/env_crypt'
import type { CommandOptions } from '@adonisjs/core/types/ace'

function envFilename(envName: string) {
  return envName === 'development' ? '.env' : `.env.${envName}`
}

function shouldSkipEncrypting(key: string, value: string) {
  if (key.startsWith('CRYPT_')) {
    return true
  }
  if (value === '') {
    return true
  }
  if (value.startsWith('encrypted:')) {
    return true
  }
  if (ENV_CRYPT_COMPOSE_PLAINTEXT_KEYS.has(key)) {
    return true
  }
  if (!ENV_CRYPT_ENCRYPT_KEYS.has(key)) {
    return true
  }
  return false
}

export default class EnvEncryptAll extends BaseCommand {
  static commandName = 'env:encrypt-all'
  static description =
    'Encrypt secret environment variables (skips ports and Docker Compose keys)'

  static options: CommandOptions = {
    startApp: false,
  }

  @flags.string({
    description: 'Environment name (default: NODE_ENV or development)',
    alias: 'e',
  })
  declare env?: string

  async run() {
    const envName = this.env ?? process.env.NODE_ENV ?? 'development'
    process.env.NODE_ENV = envName

    const filename = envFilename(envName)
    const filePath = this.app.makePath(filename)

    let envFile = await EnvFile.load(filePath)
    let publicKey = await CryptPublicKey.load(this.app.appRoot)

    if (!publicKey) {
      const initArgs = envName === 'development' ? [] : ['-e', envName]
      await this.kernel.exec('crypt:init', initArgs)
      publicKey = await CryptPublicKey.load(this.app.appRoot)
      if (!publicKey) {
        this.logger.error('Could not load a public key. Run node ace crypt:init and try again.')
        this.exitCode = 1
        return
      }
      envFile = await EnvFile.load(filePath)
    }

    let encrypted = 0
    let skipped = 0

    for (const [key, value] of Object.entries(envFile.parsed)) {
      if (shouldSkipEncrypting(key, value)) {
        skipped++
        continue
      }

      await envFile.set(key, `encrypted:${publicKey.encrypt(value)}`)
      encrypted++
      this.logger.success(`[${filename}] encrypted "${key}"`)
    }

    await envFile.save()
    this.logger.success(`[${filename}] ${encrypted} encrypted, ${skipped} skipped`)
  }
}