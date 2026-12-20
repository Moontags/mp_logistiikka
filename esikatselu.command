#!/bin/zsh
# Käynnistää MP-Logistiikan kehityspalvelimen esikatselua varten (http://localhost:3006).
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
[ -s "$HOME/.nvm/nvm.sh" ] && source "$HOME/.nvm/nvm.sh"
npm run dev -- -p 3006
