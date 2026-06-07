$ProjectRoot = Split-Path -Parent $PSScriptRoot
$Mongosh = Join-Path $ProjectRoot "tools\mongosh-2.8.3-win32-x64\bin\mongosh.exe"
$Seed = Join-Path $ProjectRoot "database\mongodb-seed.js"

& $Mongosh "mongodb://127.0.0.1:27017/rappi" $Seed
