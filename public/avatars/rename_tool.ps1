$folderName = Split-Path -Leaf $PSScriptRoot
$images = Get-ChildItem -File | Where-Object { $_.Extension -match "\.(jpg|jpeg|png|webp|bmp)$" }
if ($images.Count -gt 0) {
    foreach ($img in $images) {
        $ext = $img.Extension
        $newName = "$folderName$ext"
        if ($img.Name -ne $newName) {
            Rename-Item -Path $img.FullName -NewName $newName
            Write-Host "Renamed $($img.Name) to $newName"
        }
    }
} else {
    Write-Host "No images found in $folderName"
}
Pause
