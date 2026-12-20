#!/bin/zsh
cd "${0:A:h}"
export PATH="$HOME/.npm-global/bin:/usr/local/bin:/opt/homebrew/bin:$PATH"
node serve.mjs --open
