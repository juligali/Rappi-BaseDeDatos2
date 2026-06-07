$ProjectRoot = Split-Path -Parent $PSScriptRoot
$Mongosh = Join-Path $ProjectRoot "tools\mongosh-2.8.3-win32-x64\bin\mongosh.exe"
$Query = "JSON.stringify({ubicaciones: db.ubicaciones_tiempo_real.countDocuments(), historial: db.historial_seguimiento.countDocuments(), recomendaciones: db.recomendaciones_personalizadas.countDocuments()})"

& $Mongosh "mongodb://127.0.0.1:27017/rappi" --quiet --eval $Query
