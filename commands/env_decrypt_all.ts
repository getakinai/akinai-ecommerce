import { BaseCommand, flags } from '@adonisjs/core/ace'
import { CryptPrivateKey, EnvFile } from '@foadonis/crypt'
import type { CommandOptions } from '@adonisjs/core/types/ace'

function envFilename(envName: string) {
  return envName === 'development' ? '.env' : `.env.${envName}`
}

function encryptedPayload(value: string) {
  if (!value.startsWith('encrypted:')) {
    return null
  }
  return value.slice('encrypted:'.length)
}

export default class EnvDecryptAll extends BaseCommand {
  static commandName = 'env:decrypt-all'
  static description = 'Replace encrypted values in the environment file with plaintext'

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

    const privateKey = await CryptPrivateKey.load(this.app.appRoot)
    if (!privateKey) {
      this.logger.error('Missing .env.keys or CRYPT_PRIVATE_KEY.')
      this.exitCode = 1
      return
    }

    const envFile = await EnvFile.load(filePath)
    let decrypted = 0
    let skipped = 0

    for (const [key, value] of Object.entries(envFile.parsed)) {
      const payload = encryptedPayload(value)
      if (!payload) {
        skipped++
        continue
      }

      const plain = privateKey.decrypt(payload)
      await envFile.set(key, plain)
      decrypted++
      this.logger.success(`[${filename}] decrypted "${key}"`)
    }

    await envFile.save()
    this.logger.success(`[${filename}] ${decrypted} decrypted, ${skipped} unchanged`)
  }
}