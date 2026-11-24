// Roda o CLI do Expo com um perfil próprio do Expo (~/.expo-pessoal), separado de qualquer outra conta
// logada no ~/.expo do computador. Funciona em macOS, Linux e Windows (cmd, PowerShell), porque não usa
// a sintaxe "VAR=valor comando" do bash/zsh.
// Uso: node scripts/expo.mjs <comando do expo> [opções]   (ex.: node scripts/expo.mjs start --clear)
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const cli = require.resolve('expo/bin/cli');

const env = {
  ...process.env,
  __UNSAFE_EXPO_HOME_DIRECTORY: process.env.__UNSAFE_EXPO_HOME_DIRECTORY || path.join(os.homedir(), '.expo-pessoal'),
};

const result = spawnSync(process.execPath, [cli, ...process.argv.slice(2)], { stdio: 'inherit', env });
if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}
process.exit(result.status ?? 1);
